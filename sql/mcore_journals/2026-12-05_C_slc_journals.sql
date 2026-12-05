-- Selera Lemuni Cafe -> M-CORE journals (FIX C): SLC sales + expenses posted to journal_entries / journal_lines.
-- STATUS: NOT APPLIED. Apply only after the owner replies "OK SQL".
-- Why: M-CORE Revenue / Expenses / Net Profit come only from journals; the SLC tenant had none.
-- What:
--   * Payment (slc_owner_confirm_payment, + backfill): Dr bank (1100 Maybank) or cash (1000) / Cr sales_revenue (4000)
--     = FOOD portion only (food-first allocation, same as SLC moneyInParts). Rider fee is pass-through: never journaled.
--     An all-fee payment posts nothing. entry_date = payments.payment_date.
--     Key: source ('invoices', invoice_id) = mcore's own key -> mcore Backfill Journals skips these invoices;
--     per-payment idempotency via the line tag [pay:<payment id>].
--   * Expense (deferred triggers on slc_expenses / slc_expense_lines -> covers save, edit, recurring, delete):
--     Dr slc_exp_<category> account (fallback general_expense) / Cr cash; split -> one Dr per line category.
--     Edit = reversal + new entry, delete = reversal. Key ('slc_expenses', expense id), tag [exp:<id>].
--   * Delete order (payments soft-deleted) -> reversal of that payment's entry. Cancel keeps the entry (SLC Jualan still counts it).
--   * Never blocks Kak Nur: no fiscal year / books locked / missing mapping / any error -> no journal (see the GAPS query).
--   * Entries are dated inside an existing fiscal year only (FY2026); fiscal_year_id + period_month/year set; ref_no via generate_ref_no(tid,'JNL',YYMM).
--   * trg_notify_fin_je gets WHEN (slc.journal_quiet <> '1'): only these SLC auto entries skip the finance notification.
--   * Mappings upserted (existing accounts only, no COA change): bank->1100, slc_exp_bahan_mentah->5050, slc_exp_pembungkusan->5010,
--     slc_exp_gas_utiliti->6400, slc_exp_gaji->6100, slc_exp_sewa->6300, slc_exp_lain_lain->5000. Old values backed up in slc_backup.
-- The guard aborts (nothing changed) if the live base / schema / accounts are not as expected.
BEGIN;

-- ---------- 0) guard: expected live base + required schema (aborts, nothing changed) ----------
DO $guard$
declare
  v_tid constant uuid := '299d7a89-abe9-45bf-9368-b0a91d96b8cc';
  d text; v_cnt int; r record; v_missing text := '';
begin
  if to_regprocedure('public._slc_journal_post_payment(uuid)') is not null then
    raise exception 'Fix C already applied (_slc_journal_post_payment exists)';
  end if;
  d := pg_get_functiondef('public.slc_owner_confirm_payment(uuid,numeric,text,date)'::regprocedure);
  v_cnt := (length(d) - length(replace(d, $q$  insert into public.payment_allocations (tenant_id, payment_id, invoice_id, amount)
  values (tid, v_pay, o.invoice_id, v_amt);
$q$, ''))) / length($q$  insert into public.payment_allocations (tenant_id, payment_id, invoice_id, amount)
  values (tid, v_pay, o.invoice_id, v_amt);
$q$);
  if v_cnt <> 1 or d not like '%v_pay_date%' then
    raise exception 'slc_owner_confirm_payment is not the expected fix-B base';
  end if;
  for r in select * from (values
      ('journal_entries','fiscal_year_id'),('journal_entries','ref_no'),('journal_entries','entry_date'),('journal_entries','entry_type'),
      ('journal_entries','description'),('journal_entries','total_debit'),('journal_entries','total_credit'),('journal_entries','status'),
      ('journal_entries','period_month'),('journal_entries','period_year'),('journal_entries','source_table'),('journal_entries','source_id'),
      ('journal_entries','created_by'),('journal_entries','deleted_at'),
      ('journal_lines','tenant_id'),('journal_lines','entry_id'),('journal_lines','account_id'),('journal_lines','line_no'),
      ('journal_lines','description'),('journal_lines','debit_amt'),('journal_lines','credit_amt'),
      ('fiscal_years','start_date'),('fiscal_years','end_date'),('payments','deleted_at'),
      ('chart_of_accounts','code'),('chart_of_accounts','account_type'),('chart_of_accounts','deleted_at'),
      ('slc_expenses','expense_date'),('slc_expenses','total'),('slc_expenses','category'),('slc_expenses','is_split'),
      ('slc_expense_lines','expense_id'),('slc_expense_lines','amount'),('slc_expense_lines','category')) x(t, c)
  loop
    if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = r.t and column_name = r.c) then
      v_missing := v_missing || r.t || '.' || r.c || ' ';
    end if;
  end loop;
  if v_missing <> '' then raise exception 'Missing columns: %', v_missing; end if;
  select count(*) into v_cnt from pg_trigger tg
   where tg.tgrelid = 'public.journal_entries'::regclass and tg.tgname = 'trg_notify_fin_je' and not tg.tgisinternal
     and pg_get_triggerdef(tg.oid) ~ '^CREATE TRIGGER trg_notify_fin_je AFTER INSERT ON public\.journal_entries FOR EACH ROW EXECUTE FUNCTION '
     and position(' WHEN ' in pg_get_triggerdef(tg.oid)) = 0;
  if v_cnt <> 1 then raise exception 'trg_notify_fin_je is not the expected AFTER INSERT FOR EACH ROW trigger without WHEN'; end if;
  for r in select * from (values ('1000','asset'),('1100','asset'),('4000','revenue'),('5000','expense'),('5010','expense'),
                                 ('5050','expense'),('6100','expense'),('6300','expense'),('6400','expense')) x(code, typ)
  loop
    if not exists (select 1 from public.chart_of_accounts c where c.tenant_id = v_tid and c.code = r.code and c.account_type = r.typ and c.deleted_at is null) then
      v_missing := v_missing || r.code || '(' || r.typ || ') ';
    end if;
  end loop;
  if v_missing <> '' then raise exception 'SLC chart_of_accounts missing: %', v_missing; end if;
  if (select count(*) from public.default_account_mappings where tenant_id = v_tid and mapping_key in ('cash','sales_revenue','general_expense')) <> 3 then
    raise exception 'SLC default_account_mappings cash / sales_revenue / general_expense required';
  end if;
end $guard$;

-- ---------- 1) backup of the mappings this migration upserts (schema slc_backup, no API access) ----------
create schema if not exists slc_backup;
revoke all on schema slc_backup from public, anon, authenticated;
create table slc_backup.mcj_20261205_mappings as
  select d.*, now() as backed_up_at from public.default_account_mappings d
   where d.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc'
     and d.mapping_key in ('bank','slc_exp_bahan_mentah','slc_exp_pembungkusan','slc_exp_gas_utiliti','slc_exp_gaji','slc_exp_sewa','slc_exp_lain_lain');
revoke all on slc_backup.mcj_20261205_mappings from public, anon, authenticated;

-- ---------- 2) account mappings (existing accounts only; no COA change) ----------
insert into public.default_account_mappings (tenant_id, mapping_key, account_id)
select '299d7a89-abe9-45bf-9368-b0a91d96b8cc'::uuid, v.k, c.id
  from (values ('bank','1100'),('slc_exp_bahan_mentah','5050'),('slc_exp_pembungkusan','5010'),('slc_exp_gas_utiliti','6400'),
               ('slc_exp_gaji','6100'),('slc_exp_sewa','6300'),('slc_exp_lain_lain','5000')) v(k, code)
  join public.chart_of_accounts c on c.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and c.code = v.code and c.deleted_at is null
on conflict (tenant_id, mapping_key) do update set account_id = excluded.account_id;

-- ---------- 3) finance notification stays quiet for SLC auto journals (explicit, transaction-local flag) ----------
DO $quiet$
declare r record; d text;
begin
  select tg.oid, tg.tgenabled::text as en, pg_get_triggerdef(tg.oid) as def into r
    from pg_trigger tg where tg.tgrelid = 'public.journal_entries'::regclass and tg.tgname = 'trg_notify_fin_je';
  d := replace(r.def, ' FOR EACH ROW EXECUTE FUNCTION ',
               ' FOR EACH ROW WHEN ((current_setting(''slc.journal_quiet''::text, true) IS DISTINCT FROM ''1''::text)) EXECUTE FUNCTION ');
  execute 'drop trigger trg_notify_fin_je on public.journal_entries';
  execute d;
  if r.en = 'D' then execute 'alter table public.journal_entries disable trigger trg_notify_fin_je';
  elsif r.en = 'A' then execute 'alter table public.journal_entries enable always trigger trg_notify_fin_je';
  elsif r.en = 'R' then execute 'alter table public.journal_entries enable replica trigger trg_notify_fin_je';
  end if;
end $quiet$;
-- ---------- 4) internal journal helpers (SECURITY DEFINER, no API grants) ----------
-- Payment entries : source ('invoices', invoice_id) — mcore's own key for invoice payments; each line tagged [pay:<payment id>]
-- Expense entries : source ('slc_expenses', expense id); lines tagged [exp:<expense id>]
-- Reversal entries: same source as the entry they reverse; lines tagged [rev:<reversed entry id>]
-- "Active" entry  = tagged entry, not soft-deleted, with no reversal pointing at it.

create or replace function public._slc_jnl_locked(p_tid uuid, p_date date)
 returns boolean language plpgsql stable security definer set search_path to 'public', 'pg_temp' as $f$
declare v_raw text; v_lock date;
begin
  select t.config->>'books_lock_date' into v_raw from public.tenants t where t.id = p_tid;
  begin v_lock := v_raw::date; exception when others then v_lock := null; end;
  return v_lock is not null and p_date <= v_lock;
end $f$;

create or replace function public._slc_jnl_fy(p_tid uuid, p_date date)
 returns uuid language sql stable security definer set search_path to 'public', 'pg_temp' as $f$
  select f.id from public.fiscal_years f
   where f.tenant_id = p_tid and p_date between f.start_date and f.end_date and (to_jsonb(f)->>'deleted_at') is null
   order by f.start_date desc limit 1
$f$;

create or replace function public._slc_jnl_acct(p_tid uuid, p_key text, p_fallback text)
 returns uuid language sql stable security definer set search_path to 'public', 'pg_temp' as $f$
  select coalesce(
    (select d.account_id from public.default_account_mappings d join public.chart_of_accounts c on c.id = d.account_id and c.deleted_at is null
      where d.tenant_id = p_tid and d.mapping_key = p_key),
    (select d.account_id from public.default_account_mappings d join public.chart_of_accounts c on c.id = d.account_id and c.deleted_at is null
      where d.tenant_id = p_tid and d.mapping_key = p_fallback))
$f$;

-- inserts one balanced entry + lines; p_lines = [{account_id, debit, credit, description}]
create or replace function public._slc_jnl_insert(p_tid uuid, p_date date, p_desc text, p_source_table text, p_source_id uuid, p_lines jsonb)
 returns uuid language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare v_fy uuid; v_id uuid := gen_random_uuid(); v_dr numeric; v_cr numeric; l jsonb; n int := 0;
begin
  v_fy := public._slc_jnl_fy(p_tid, p_date);
  if v_fy is null then raise exception 'slc journal: no fiscal year for %', p_date; end if;
  select coalesce(sum(round((x->>'debit')::numeric, 2)), 0), coalesce(sum(round((x->>'credit')::numeric, 2)), 0)
    into v_dr, v_cr from jsonb_array_elements(p_lines) x;
  if v_dr <> v_cr or v_dr <= 0 then raise exception 'slc journal: unbalanced or empty (% / %)', v_dr, v_cr; end if;
  perform set_config('slc.journal_quiet', '1', true);
  insert into public.journal_entries (id, tenant_id, fiscal_year_id, ref_no, entry_date, entry_type, description,
    total_debit, total_credit, status, period_month, period_year, source_table, source_id, created_by)
  values (v_id, p_tid, v_fy, public.generate_ref_no(p_tid, 'JNL', to_char(now() at time zone 'Asia/Kuala_Lumpur', 'YYMM')),
    p_date, 'auto', left(p_desc, 200), v_dr, v_cr, 'posted', extract(month from p_date)::int, extract(year from p_date)::int,
    p_source_table, p_source_id, auth.uid());
  perform set_config('slc.journal_quiet', '', true);
  for l in select value from jsonb_array_elements(p_lines) loop
    n := n + 1;
    insert into public.journal_lines (tenant_id, entry_id, account_id, line_no, description, debit_amt, credit_amt)
    values (p_tid, v_id, (l->>'account_id')::uuid, n, left(l->>'description', 200),
            round(coalesce((l->>'debit')::numeric, 0), 2), round(coalesce((l->>'credit')::numeric, 0), 2));
  end loop;
  return v_id;
end $f$;

-- active (not reversed, not deleted) entry carrying a tag such as 'pay:<id>' / 'exp:<id>'
create or replace function public._slc_jnl_active(p_tid uuid, p_tag text)
 returns uuid language sql stable security definer set search_path to 'public', 'pg_temp' as $f$
  select je.id from public.journal_entries je
   where je.tenant_id = p_tid and je.deleted_at is null
     and exists (select 1 from public.journal_lines jl where jl.entry_id = je.id and jl.description like '%[' || p_tag || ']')
     and not exists (select 1 from public.journal_entries r join public.journal_lines rl on rl.entry_id = r.id
                      where r.tenant_id = p_tid and r.deleted_at is null and rl.description like '%[rev:' || je.id::text || ']')
   order by je.entry_date desc, je.id limit 1
$f$;

-- reversal dated on the original date (same month nets to zero) unless that date is locked / outside a fiscal year -> today
create or replace function public._slc_jnl_reverse(p_entry uuid)
 returns uuid language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare e public.journal_entries; v_date date; v_lines jsonb;
begin
  select * into e from public.journal_entries where id = p_entry;
  v_date := e.entry_date;
  if public._slc_jnl_locked(e.tenant_id, v_date) or public._slc_jnl_fy(e.tenant_id, v_date) is null then
    v_date := (now() at time zone 'Asia/Kuala_Lumpur')::date;
  end if;
  if public._slc_jnl_locked(e.tenant_id, v_date) then raise exception 'slc journal: cannot reverse, books locked'; end if;
  select jsonb_agg(jsonb_build_object('account_id', jl.account_id, 'debit', jl.credit_amt, 'credit', jl.debit_amt,
                   'description', 'Reversal ' || coalesce(e.ref_no, '') || ' [rev:' || e.id::text || ']') order by jl.line_no)
    into v_lines from public.journal_lines jl where jl.entry_id = e.id;
  return public._slc_jnl_insert(e.tenant_id, v_date, 'Reversal of ' || coalesce(e.ref_no, '') || ' — ' || coalesce(e.description, ''),
                                e.source_table, e.source_id, v_lines);
end $f$;

-- ---------- 5) payment journal: Dr bank|cash / Cr sales revenue = FOOD portion only (rider fee is pass-through) ----------
create or replace function public._slc_journal_post_payment(p_payment_id uuid)
 returns text language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  p public.payments; v_inv uuid; v_receipt text; v_food_cap numeric; v_fee_cap numeric;
  v_cum numeric; v_fee numeric; v_food numeric; v_dr uuid; v_cr uuid; v_desc text;
begin
  begin
    select * into p from public.payments where id = p_payment_id and deleted_at is null;
    if not found then return 'no_payment'; end if;
    select i.id, o.receipt_no, coalesce(i.subtotal, 0), coalesce(o.delivery_fee, 0)
      into v_inv, v_receipt, v_food_cap, v_fee_cap
      from public.payment_allocations pa
      join public.invoices i on i.id = pa.invoice_id and i.tenant_id = p.tenant_id
      join public.slc_orders o on o.invoice_id = i.id and o.tenant_id = p.tenant_id and o.deleted_at is null
     where pa.payment_id = p.id and pa.tenant_id = p.tenant_id
     limit 1;
    if v_inv is null then return 'not_slc'; end if;
    if public._slc_jnl_active(p.tenant_id, 'pay:' || p.id::text) is not null then return 'exists'; end if;
    -- food-first allocation over this invoice's live payments (same rule as SLC moneyInParts)
    select x.cum into v_cum from (
      select p2.id, sum(p2.amount) over (order by p2.created_at, p2.id) as cum
        from public.payments p2 join public.payment_allocations pa2 on pa2.payment_id = p2.id
       where pa2.invoice_id = v_inv and p2.tenant_id = p.tenant_id and p2.deleted_at is null) x
     where x.id = p.id;
    v_fee := least(greatest(v_cum, v_food_cap), v_food_cap + v_fee_cap)
           - least(greatest(v_cum - p.amount, v_food_cap), v_food_cap + v_fee_cap);
    v_food := round(p.amount - v_fee, 2);
    if v_food <= 0 then return 'no_food'; end if;
    if public._slc_jnl_fy(p.tenant_id, p.payment_date) is null then return 'no_fiscal_year'; end if;
    if public._slc_jnl_locked(p.tenant_id, p.payment_date) then return 'locked'; end if;
    v_dr := case when lower(coalesce(p.payment_method, '')) = 'cash' then public._slc_jnl_acct(p.tenant_id, 'cash', 'cash')
                 else public._slc_jnl_acct(p.tenant_id, 'bank', 'cash') end;
    v_cr := public._slc_jnl_acct(p.tenant_id, 'sales_revenue', 'sales_revenue');
    if v_dr is null or v_cr is null then return 'no_mapping'; end if;
    v_desc := 'SLC ' || coalesce(p.ref_no, '') || ' · ' || coalesce(v_receipt, '') || ' [pay:' || p.id::text || ']';
    perform public._slc_jnl_insert(p.tenant_id, p.payment_date, 'SLC payment ' || coalesce(p.ref_no, '') || ' · ' || coalesce(v_receipt, ''),
      'invoices', v_inv, jsonb_build_array(
        jsonb_build_object('account_id', v_dr, 'debit', v_food, 'credit', 0, 'description', v_desc),
        jsonb_build_object('account_id', v_cr, 'debit', 0, 'credit', v_food, 'description', v_desc)));
    return 'posted';
  exception when others then
    return 'error: ' || sqlerrm;   -- never blocks "Terima Bayaran"; shows up in the GAPS query
  end;
end $f$;

create or replace function public._slc_journal_unpost_payment(p_payment_id uuid)
 returns text language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare v_tid uuid; v_entry uuid;
begin
  begin
    select tenant_id into v_tid from public.payments where id = p_payment_id;
    if v_tid is null then return 'no_payment'; end if;
    v_entry := public._slc_jnl_active(v_tid, 'pay:' || p_payment_id::text);
    if v_entry is null then return 'none'; end if;
    perform public._slc_jnl_reverse(v_entry);
    return 'reversed';
  exception when others then
    return 'error: ' || sqlerrm;
  end;
end $f$;

-- ---------- 6) expense journal: Dr category account(s) / Cr cash; edit = reverse + repost, delete = reverse ----------
create or replace function public._slc_journal_sync_expense(p_tid uuid, p_expense_id uuid)
 returns text language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  e public.slc_expenses; v_active uuid; v_want jsonb := null; v_have jsonb; v_have_date date;
  v_cash uuid; v_desc text; v_lines_sum numeric; v_status text := 'none'; v_missing boolean := false;
begin
  begin
    select * into e from public.slc_expenses where id = p_expense_id and tenant_id = p_tid;
    if found and coalesce(e.total, 0) > 0 then
      v_cash := public._slc_jnl_acct(p_tid, 'cash', 'cash');
      v_desc := 'SLC belanja ' || coalesce(nullif(btrim(e.vendor), ''), coalesce(e.category, '')) || ' [exp:' || e.id::text || ']';
      select coalesce(sum(l.amount), 0) into v_lines_sum from public.slc_expense_lines l where l.expense_id = e.id;
      if e.is_split and abs(v_lines_sum - e.total) < 0.01 then
        select jsonb_agg(jsonb_build_object('account_id', a, 'debit', s, 'credit', 0, 'description', v_desc) order by a::text), bool_or(a is null)
          into v_want, v_missing
          from (select public._slc_jnl_acct(p_tid, 'slc_exp_' || coalesce(l.category, e.category, 'lain_lain'), 'general_expense') as a,
                       round(sum(l.amount), 2) as s
                  from public.slc_expense_lines l where l.expense_id = e.id group by 1 having round(sum(l.amount), 2) <> 0) z;
      else
        v_want := jsonb_build_array(jsonb_build_object('account_id', public._slc_jnl_acct(p_tid, 'slc_exp_' || coalesce(e.category, 'lain_lain'), 'general_expense'),
                                                       'debit', round(e.total, 2), 'credit', 0, 'description', v_desc));
        v_missing := (v_want->0->>'account_id') is null;
      end if;
      v_want := v_want || jsonb_build_array(jsonb_build_object('account_id', v_cash, 'debit', 0, 'credit', round(e.total, 2), 'description', v_desc));
      if v_cash is null or v_missing then v_status := 'no_mapping'; v_want := null;
      elsif public._slc_jnl_fy(p_tid, e.expense_date) is null then v_status := 'no_fiscal_year'; v_want := null;
      elsif public._slc_jnl_locked(p_tid, e.expense_date) then v_status := 'locked'; v_want := null;
      end if;
    end if;

    v_active := public._slc_jnl_active(p_tid, 'exp:' || p_expense_id::text);
    if v_active is not null then
      select je.entry_date, jsonb_agg(jsonb_build_array(jl.account_id, jl.debit_amt, jl.credit_amt) order by jl.account_id::text, jl.debit_amt, jl.credit_amt)
        into v_have_date, v_have
        from public.journal_entries je join public.journal_lines jl on jl.entry_id = je.id where je.id = v_active group by je.entry_date;
      if v_want is not null and v_have_date = e.expense_date and v_have = (
           select jsonb_agg(jsonb_build_array((x->>'account_id')::uuid, round((x->>'debit')::numeric, 2), round((x->>'credit')::numeric, 2))
                            order by x->>'account_id', round((x->>'debit')::numeric, 2), round((x->>'credit')::numeric, 2))
             from jsonb_array_elements(v_want) x) then
        return 'unchanged';
      end if;
      perform public._slc_jnl_reverse(v_active);
      v_status := case when v_want is null then 'reversed' || case when v_status <> 'none' then '+' || v_status else '' end else v_status end;
    end if;
    if v_want is not null then
      perform public._slc_jnl_insert(p_tid, e.expense_date, left(v_desc, position(' [exp:' in v_desc) - 1), 'slc_expenses', e.id, v_want);
      v_status := case when v_active is not null then 'reposted' else 'posted' end;
    end if;
    return v_status;
  exception when others then
    return 'error: ' || sqlerrm;   -- never blocks saving an expense; shows up in the GAPS query
  end;
end $f$;

-- ---------- 7) triggers (deferred to commit, so an expense is posted once from its final header + lines) ----------
create or replace function public._slc_trg_expense_journal()
 returns trigger language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare v_tid uuid; v_id uuid;
begin
  if tg_table_name = 'slc_expenses' then
    if tg_op = 'DELETE' then v_tid := old.tenant_id; v_id := old.id; else v_tid := new.tenant_id; v_id := new.id; end if;
    perform public._slc_journal_sync_expense(v_tid, v_id);
    if tg_op = 'UPDATE' then
      if old.tenant_id is distinct from new.tenant_id then perform public._slc_journal_sync_expense(old.tenant_id, old.id); end if;
    end if;
  else
    if tg_op = 'DELETE' then v_id := old.expense_id; else v_id := new.expense_id; end if;
    if tg_op = 'UPDATE' then
      if old.expense_id is distinct from new.expense_id then
        select tenant_id into v_tid from public.slc_expenses where id = old.expense_id;
        if v_tid is not null then perform public._slc_journal_sync_expense(v_tid, old.expense_id); end if;
        v_tid := null;
      end if;
    end if;
    select tenant_id into v_tid from public.slc_expenses where id = v_id;
    if v_tid is not null then perform public._slc_journal_sync_expense(v_tid, v_id); end if;
  end if;
  return null;
exception when others then
  return null;
end $f$;

create or replace function public._slc_trg_payment_journal()
 returns trigger language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
begin
  if new.deleted_at is not null then perform public._slc_journal_unpost_payment(new.id);
  else perform public._slc_journal_post_payment(new.id); end if;
  return null;
exception when others then
  return null;
end $f$;

create constraint trigger slc_expenses_journal after insert or update or delete on public.slc_expenses
  deferrable initially deferred for each row execute function public._slc_trg_expense_journal();
create constraint trigger slc_expense_lines_journal after insert or update or delete on public.slc_expense_lines
  deferrable initially deferred for each row execute function public._slc_trg_expense_journal();
create trigger slc_payments_journal after update of deleted_at on public.payments
  for each row when (old.deleted_at is distinct from new.deleted_at) execute function public._slc_trg_payment_journal();

-- ---------- 8) backfill (idempotent: re-run posts nothing new) ----------
create or replace function public._slc_journal_backfill(p_tid uuid)
 returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare r record; s text; v_pay jsonb := '{}'::jsonb; v_exp jsonb := '{}'::jsonb;
begin
  for r in select distinct p.id, p.payment_date, p.created_at
             from public.payments p
             join public.payment_allocations pa on pa.payment_id = p.id and pa.tenant_id = p_tid
             join public.slc_orders o on o.invoice_id = pa.invoice_id and o.tenant_id = p_tid and o.deleted_at is null
            where p.tenant_id = p_tid and p.deleted_at is null
            order by p.payment_date, p.created_at, p.id loop
    s := split_part(public._slc_journal_post_payment(r.id), ':', 1);
    v_pay := jsonb_set(v_pay, array[s], to_jsonb(coalesce((v_pay->>s)::int, 0) + 1));
  end loop;
  for r in select e.id from public.slc_expenses e where e.tenant_id = p_tid order by e.expense_date, e.id loop
    s := split_part(public._slc_journal_sync_expense(p_tid, r.id), ':', 1);
    v_exp := jsonb_set(v_exp, array[s], to_jsonb(coalesce((v_exp->>s)::int, 0) + 1));
  end loop;
  return jsonb_build_object('payments', v_pay, 'expenses', v_exp);
end $f$;

DO $grants$
declare f text;
begin
  foreach f in array array['public._slc_jnl_locked(uuid,date)','public._slc_jnl_fy(uuid,date)','public._slc_jnl_acct(uuid,text,text)',
    'public._slc_jnl_insert(uuid,date,text,text,uuid,jsonb)','public._slc_jnl_active(uuid,text)','public._slc_jnl_reverse(uuid)',
    'public._slc_journal_post_payment(uuid)','public._slc_journal_unpost_payment(uuid)','public._slc_journal_sync_expense(uuid,uuid)',
    'public._slc_trg_expense_journal()','public._slc_trg_payment_journal()','public._slc_journal_backfill(uuid)'] loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $grants$;

-- ---------- 9) slc_owner_confirm_payment: one PERFORM after the allocation (CREATE OR REPLACE keeps grants) ----------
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
  -- M-CORE journal (2026-12-05): food portion only, best-effort — never blocks this payment
  perform public._slc_journal_post_payment(v_pay);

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

-- ---------- 10) backfill existing SLC payments + expenses ----------
DO $bf$
declare r jsonb;
begin
  r := public._slc_journal_backfill('299d7a89-abe9-45bf-9368-b0a91d96b8cc');
  raise notice 'SLC journal backfill: %', r;
end $bf$;

COMMIT;
