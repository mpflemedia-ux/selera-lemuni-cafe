-- Selera Lemuni Cafe -> M-CORE journals (FIX C) ROLLBACK.
-- Restores slc_owner_confirm_payment (fix-B version), removes the SLC journal triggers / functions, removes every journal
-- entry fix C created (tagged lines, entry_type 'auto'), restores trg_notify_fin_je without WHEN and the account mappings.
BEGIN;

DO $guard$
begin
  if to_regprocedure('public._slc_journal_post_payment(uuid)') is null then
    raise exception 'Fix C is not applied: nothing to roll back';
  end if;
end $guard$;

-- ---------- slc_owner_confirm_payment back to the fix-B version (CREATE OR REPLACE keeps grants) ----------
CREATE OR REPLACE FUNCTION public.slc_owner_confirm_payment(p_order_id uuid, p_amount numeric DEFAULT NULL::numeric, p_method text DEFAULT 'duitnow'::text, p_payment_date date DEFAULT NULL::date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  tid uuid;
  o public.slc_orders;
  v_amt numeric;
  v_pay uuid;
  v_ref text;
  v_method text;
  v_inv public.invoices;
  v_status text;
  v_pay_date date;
begin
  tid := public.slc_require_owner_tenant();
  select * into o from public.slc_orders where id = p_order_id and tenant_id = tid and deleted_at is null;
  if not found then raise exception 'Order not found'; end if;
  -- payment date (2026-12-05): explicit date must be within the last 120 days;
  -- otherwise a back-keyed order (created after its order date) is paid on its order date, else today
  if p_payment_date is not null then
    if p_payment_date > public.slc_today_my() or p_payment_date < public.slc_today_my() - 120 then
      raise exception 'Invalid payment date';
    end if;
    v_pay_date := p_payment_date;
  elsif o.primary_date is not null and (o.created_at at time zone 'Asia/Kuala_Lumpur')::date > o.primary_date then
    v_pay_date := o.primary_date;
  else
    v_pay_date := public.slc_today_my();
  end if;
  if o.status = 'awaiting_quote' then raise exception 'Send the quote first'; end if;
  if o.invoice_id is null then raise exception 'Invoice missing'; end if;
  select * into v_inv from public.invoices where id = o.invoice_id and tenant_id = tid;
  v_status := o.status;

  if o.paid is true or coalesce(v_inv.balance, 0) <= 0.009 then
    update public.slc_payment_proofs
      set status = 'accepted', reviewed_at = now()
      where order_id = o.id and status = 'pending';
    if o.status in ('awaiting_payment', 'proof_submitted') then
      update public.slc_orders
        set paid = true, payment_review = 'accepted', status = 'payment_confirmed'
        where id = o.id;
      update public.bookings
        set status = 'confirmed', updated_at = now()
        where id = any(o.booking_ids) and tenant_id = tid;
      insert into public.slc_order_events (tenant_id, order_id, status, note)
      values (tid, o.id, 'payment_confirmed', 'already paid');
      v_status := 'payment_confirmed';
    else
      update public.slc_orders set paid = true, payment_review = 'accepted' where id = o.id and paid is distinct from true;
    end if;
    return jsonb_build_object('ok', true, 'already_paid', true, 'payment_id', o.payment_id, 'status', v_status);
  end if;

  v_amt := coalesce(nullif(p_amount, 0), v_inv.balance, v_inv.total, 0);
  if v_amt > coalesce(v_inv.balance, v_inv.total, 0) then
    v_amt := coalesce(v_inv.balance, v_inv.total, 0);
  end if;
  if v_amt <= 0 then
    return jsonb_build_object('ok', true, 'already_paid', true, 'payment_id', o.payment_id, 'status', o.status);
  end if;
  v_method := case when lower(coalesce(p_method,'')) in ('duitnow','bank','cash','ewallet') then lower(p_method) else 'duitnow' end;

  v_ref := public.generate_ref_no(tid, 'OR', to_char(now() at time zone 'Asia/Kuala_Lumpur', 'YYMM'));
  insert into public.payments (
    tenant_id, branch_id, ref_no, payment_type, customer_id, customer_name,
    payment_date, payment_method, amount, notes, status, created_by, pay_channel
  ) values (
    tid, v_inv.branch_id, v_ref, 'receipt', o.customer_id, o.customer_name,
    v_pay_date,
    case when v_method = 'cash' then 'cash' when v_method = 'ewallet' then 'ewallet' else 'bank_transfer' end,
    v_amt, 'Online order ' || coalesce(o.receipt_no, ''), 'completed', auth.uid(),
    case when v_method in ('duitnow','ewallet') then v_method else 'duitnow' end
  ) returning id into v_pay;

  insert into public.payment_allocations (tenant_id, payment_id, invoice_id, amount)
  values (tid, v_pay, o.invoice_id, v_amt);

  update public.invoices
    set paid_amt = coalesce(paid_amt, 0) + v_amt,
        balance = greatest(total - (coalesce(paid_amt, 0) + v_amt), 0),
        status = case when (coalesce(paid_amt, 0) + v_amt) >= total - 0.009 then 'paid' else 'partial' end,
        paid_date = case when (coalesce(paid_amt, 0) + v_amt) >= total - 0.009 then v_pay_date else paid_date end
    where id = o.invoice_id and tenant_id = tid;

  update public.slc_payment_proofs
    set status = 'accepted', reviewed_at = now()
    where order_id = o.id and status = 'pending';

  update public.slc_orders
    set paid = true, payment_id = v_pay, payment_review = 'accepted', status = 'payment_confirmed'
    where id = o.id;

  update public.bookings
    set status = 'confirmed', updated_at = now()
    where id = any(o.booking_ids) and tenant_id = tid;

  insert into public.slc_order_events (tenant_id, order_id, status, note)
  values (tid, o.id, 'payment_confirmed', 'payment ' || v_ref);

  return jsonb_build_object('ok', true, 'payment_id', v_pay, 'payment_ref', v_ref, 'status', 'payment_confirmed');
end;
$function$;

-- ---------- triggers off first (so the clean-up below does not re-post) ----------
drop trigger if exists slc_payments_journal on public.payments;
drop trigger if exists slc_expenses_journal on public.slc_expenses;
drop trigger if exists slc_expense_lines_journal on public.slc_expense_lines;

-- ---------- journals created by fix C (tagged lines), removed the way mcore clears invoice payment journals ----------
create temp table _c_rb_entries on commit drop as
  select distinct je.id from public.journal_entries je join public.journal_lines jl on jl.entry_id = je.id
   where je.source_table in ('invoices', 'slc_expenses')
     and jl.description ~ '\[(pay|exp|rev):[0-9a-f-]{36}\]$'
     and je.entry_type = 'auto';
delete from public.journal_lines where entry_id in (select id from _c_rb_entries);
delete from public.journal_entries where id in (select id from _c_rb_entries);

-- ---------- finance notification trigger back without the WHEN ----------
DO $quiet$
declare r record; d text;
begin
  select tg.oid, tg.tgenabled::text as en, pg_get_triggerdef(tg.oid) as def into r
    from pg_trigger tg where tg.tgrelid = 'public.journal_entries'::regclass and tg.tgname = 'trg_notify_fin_je';
  if r.def is not null and position('slc.journal_quiet' in r.def) > 0 then
    d := replace(r.def, ' FOR EACH ROW WHEN ((current_setting(''slc.journal_quiet''::text, true) IS DISTINCT FROM ''1''::text)) EXECUTE FUNCTION ',
                 ' FOR EACH ROW EXECUTE FUNCTION ');
    if position('slc.journal_quiet' in d) > 0 then raise exception 'Unexpected trg_notify_fin_je definition: %', r.def; end if;
    execute 'drop trigger trg_notify_fin_je on public.journal_entries';
    execute d;
    if r.en = 'D' then execute 'alter table public.journal_entries disable trigger trg_notify_fin_je';
    elsif r.en = 'A' then execute 'alter table public.journal_entries enable always trigger trg_notify_fin_je';
    elsif r.en = 'R' then execute 'alter table public.journal_entries enable replica trigger trg_notify_fin_je';
    end if;
  end if;
end $quiet$;

-- ---------- account mappings back to their pre-fix state ----------
delete from public.default_account_mappings d
 where d.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc'
   and d.mapping_key in ('bank','slc_exp_bahan_mentah','slc_exp_pembungkusan','slc_exp_gas_utiliti','slc_exp_gaji','slc_exp_sewa','slc_exp_lain_lain')
   and not exists (select 1 from slc_backup.mcj_20261205_mappings b where b.mapping_key = d.mapping_key);
update public.default_account_mappings d set account_id = b.account_id
  from slc_backup.mcj_20261205_mappings b
 where d.tenant_id = b.tenant_id and d.mapping_key = b.mapping_key and d.account_id is distinct from b.account_id;
drop table slc_backup.mcj_20261205_mappings;

-- ---------- functions ----------
drop function public._slc_trg_payment_journal();
drop function public._slc_trg_expense_journal();
drop function public._slc_journal_backfill(uuid);
drop function public._slc_journal_sync_expense(uuid, uuid);
drop function public._slc_journal_unpost_payment(uuid);
drop function public._slc_journal_post_payment(uuid);
drop function public._slc_jnl_reverse(uuid);
drop function public._slc_jnl_active(uuid, text);
drop function public._slc_jnl_insert(uuid, date, text, text, uuid, jsonb);
drop function public._slc_jnl_acct(uuid, text, text);
drop function public._slc_jnl_fy(uuid, date);
drop function public._slc_jnl_locked(uuid, date);

COMMIT;
