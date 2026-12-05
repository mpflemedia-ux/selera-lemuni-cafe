-- FIX C — dry run. Runs the real migration (incl. backfill) AND the real rollback inside ONE transaction, then rolls everything back.
-- Run the whole file in the Supabase SQL Editor. Results appear in the ERROR panel as
-- "TEST RESULTS (all rolled back): ..." — that error is intentional (it forces the rollback).
-- If the migration's own guard trips you see that error instead: do not apply.
BEGIN;

create temp table _t (n serial, step text, ok boolean, detail text) on commit drop;
create temp table _cfg on commit drop as select '299d7a89-abe9-45bf-9368-b0a91d96b8cc'::uuid as tid;

-- SLC figures exactly like the owner app: food-first per invoice over live payments of live orders, by payment_date
create temp view _slc_pay as
select p.id, p.payment_date, p.amount, i.id as inv_id,
       least(greatest(x.cum, x.fc), x.fc + x.dc) - least(greatest(x.cum - p.amount, x.fc), x.fc + x.dc) as fee
  from (select p2.id, coalesce(i2.subtotal, 0) as fc, coalesce(o2.delivery_fee, 0) as dc,
               sum(p2.amount) over (partition by i2.id order by p2.created_at, p2.id) as cum
          from _cfg c join public.payments p2 on p2.tenant_id = c.tid and p2.deleted_at is null
          join public.payment_allocations pa2 on pa2.payment_id = p2.id and pa2.tenant_id = c.tid
          join public.invoices i2 on i2.id = pa2.invoice_id and i2.tenant_id = c.tid
          join public.slc_orders o2 on o2.invoice_id = i2.id and o2.tenant_id = c.tid and o2.deleted_at is null) x
  join public.payments p on p.id = x.id
  join public.payment_allocations pa on pa.payment_id = p.id
  join public.invoices i on i.id = pa.invoice_id;
create temp view _cmp as
with fy as (select f.start_date, f.end_date from public.fiscal_years f, _cfg c where f.tenant_id = c.tid and (to_jsonb(f)->>'deleted_at') is null),
sales as (select to_char(payment_date, 'YYYY-MM') m, round(sum(amount - fee), 2) food from _slc_pay
           where exists (select 1 from fy where payment_date between fy.start_date and fy.end_date) group by 1),
spent as (select to_char(e.expense_date, 'YYYY-MM') m, round(sum(e.total), 2) total from public.slc_expenses e, _cfg c
           where e.tenant_id = c.tid and exists (select 1 from fy where e.expense_date between fy.start_date and fy.end_date) group by 1),
jnl as (select to_char(je.entry_date, 'YYYY-MM') m,
               round(coalesce(sum(jl.credit_amt - jl.debit_amt) filter (where ca.account_type = 'revenue'), 0), 2) rev,
               round(coalesce(sum(jl.debit_amt - jl.credit_amt) filter (where ca.account_type = 'expense'), 0), 2) exp
          from public.journal_entries je join _cfg c on je.tenant_id = c.tid and je.deleted_at is null
          join public.journal_lines jl on jl.entry_id = je.id
          join public.chart_of_accounts ca on ca.id = jl.account_id and ca.deleted_at is null and ca.account_type in ('revenue', 'expense')
         group by 1)
select m, coalesce(s.food, 0) slc_jualan, coalesce(x.total, 0) slc_belanja, coalesce(j.rev, 0) j_rev, coalesce(j.exp, 0) j_exp
  from (select m from sales union select m from spent union select m from jnl) mm
  left join sales s using (m) left join spent x using (m) left join jnl j using (m);

-- 0) live state before
create temp table _pre on commit drop as select
  md5(pg_get_functiondef('public.slc_owner_confirm_payment(uuid,numeric,text,date)'::regprocedure)) as cp_md5,
  (select array_to_string(proacl, ',') from pg_proc where oid = 'public.slc_owner_confirm_payment(uuid,numeric,text,date)'::regprocedure) as cp_acl,
  (select pg_get_triggerdef(oid) from pg_trigger where tgrelid = 'public.journal_entries'::regclass and tgname = 'trg_notify_fin_je') as notif_trg,
  (select count(*) from public.journal_entries je, _cfg c where je.tenant_id = c.tid) as slc_je,
  (select count(*) from public.journal_entries je, _cfg c where je.tenant_id <> c.tid) as other_je,
  (select count(*) from public.journal_lines jl, _cfg c where jl.tenant_id <> c.tid) as other_jl,
  (select md5(coalesce(string_agg(je.id::text || je.entry_date || coalesce(je.description, ''), ',' order by je.id), '')) from public.journal_entries je, _cfg c where je.tenant_id <> c.tid) as other_hash,
  (select count(*) from public.notifications) as notif_n,
  (select jsonb_object_agg(ca.code, to_jsonb(ca)->'current_balance') from public.chart_of_accounts ca, _cfg c where ca.tenant_id = c.tid and ca.deleted_at is null) as bal,
  (select jsonb_object_agg(d.mapping_key, d.account_id) from public.default_account_mappings d, _cfg c where d.tenant_id = c.tid) as maps;

insert into _t(step, ok, detail)
select 'base: SLC journals before = 0', slc_je = 0, slc_je::text from _pre
union all
select 'info: fiscal years', true, string_agg(coalesce(to_jsonb(f)->>'name', '') || ' ' || f.start_date || '..' || f.end_date, ', ') from public.fiscal_years f, _cfg c where f.tenant_id = c.tid
union all
select 'info: trg_notify_fin_je', true, notif_trg from _pre
union all
select 'info: trg_notify_finance() inserts notification', true,
       coalesce(substring(pr.prosrc from '(?i)insert\s+into\s+[a-z_.]*notif[a-z_]*'), '(no notifications insert found)') || ' | md5 ' || md5(pr.prosrc)
  from pg_trigger tg join pg_proc pr on pr.oid = tg.tgfoid where tg.tgrelid = 'public.journal_entries'::regclass and tg.tgname = 'trg_notify_fin_je'
union all
select 'info: journal_lines balance trigger ' || tg.tgname, true, pg_get_triggerdef(tg.oid) || ' | ' || left(regexp_replace(pr.prosrc, '\s+', ' ', 'g'), 300)
  from pg_trigger tg join pg_proc pr on pr.oid = tg.tgfoid where tg.tgrelid = 'public.journal_lines'::regclass and not tg.tgisinternal;

-- ======================= MIGRATION BODY (verbatim from 2026-12-05_C_slc_journals.sql, without BEGIN/COMMIT) =======================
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

-- ======================= CHECKS AFTER THE MIGRATION + BACKFILL =======================
insert into _t(step, ok, detail)
select 'month ' || m || ': journal Revenue = SLC Jualan', j_rev = slc_jualan, 'journal ' || j_rev || ' vs SLC ' || slc_jualan from _cmp
union all
select 'month ' || m || ': journal Expenses = SLC Belanja (FY only)', j_exp = slc_belanja, 'journal ' || j_exp || ' vs SLC ' || slc_belanja from _cmp
union all
select 'month ' || m || ': Net = Jualan - Belanja', (j_rev - j_exp) = (slc_jualan - slc_belanja), 'net ' || (j_rev - j_exp) from _cmp;
insert into _t(step, ok, detail)
select 'every SLC entry balanced (header totals = line sums, Dr = Cr)', coalesce(bool_and(ok), false), count(*) || ' entries'
  from (select je.id, je.total_debit = sum(jl.debit_amt) and je.total_credit = sum(jl.credit_amt) and sum(jl.debit_amt) = sum(jl.credit_amt) and sum(jl.debit_amt) > 0 as ok
          from public.journal_entries je join _cfg c on je.tenant_id = c.tid join public.journal_lines jl on jl.entry_id = je.id group by je.id) z
union all
select 'every SLC entry: fiscal_year_id + period set, dated inside its fiscal year, entry_type auto', coalesce(bool_and(f.id is not null and je.period_month = extract(month from je.entry_date)
         and je.period_year = extract(year from je.entry_date) and je.entry_type = 'auto' and je.entry_date between f.start_date and f.end_date), false), count(*)::text
  from public.journal_entries je join _cfg c on je.tenant_id = c.tid left join public.fiscal_years f on f.id = je.fiscal_year_id
union all
select 'payments: one active entry per payment with food > 0 (inside FY), none otherwise',
       coalesce(bool_and((public._slc_jnl_active(c.tid, 'pay:' || sp.id::text) is not null) = (round(sp.amount - sp.fee, 2) > 0 and public._slc_jnl_fy(c.tid, sp.payment_date) is not null)), true),
       count(*) || ' payments, ' || count(*) filter (where round(sp.amount - sp.fee, 2) <= 0) || ' all-fee'
  from _slc_pay sp, _cfg c
union all
select 'payments: entry amount = food portion', coalesce(bool_and(je.total_debit = round(sp.amount - sp.fee, 2)), true), count(*)::text
  from _slc_pay sp, _cfg c, public.journal_entries je where je.id = public._slc_jnl_active(c.tid, 'pay:' || sp.id::text)
union all
select 'expenses: one active entry per expense inside FY, none outside', coalesce(bool_and((public._slc_jnl_active(c.tid, 'exp:' || e.id::text) is not null)
         = (coalesce(e.total, 0) > 0 and public._slc_jnl_fy(c.tid, e.expense_date) is not null)), true),
       count(*) || ' expenses, ' || count(*) filter (where public._slc_jnl_fy(c.tid, e.expense_date) is null) || ' outside FY (gaps)'
  from public.slc_expenses e, _cfg c where e.tenant_id = c.tid
union all
select 'other tenants: journal entries / lines untouched', count_e = other_je and count_l = other_jl and h = other_hash, count_e || ' / ' || count_l
  from _pre, (select count(*) count_e, md5(coalesce(string_agg(je.id::text || je.entry_date || coalesce(je.description, ''), ',' order by je.id), '')) h
                from public.journal_entries je, _cfg c where je.tenant_id <> c.tid) a,
             (select count(*) count_l from public.journal_lines jl, _cfg c where jl.tenant_id <> c.tid) b
union all
select 'notifications unchanged by the backfill', n = notif_n, notif_n || ' -> ' || n from _pre, (select count(*) n from public.notifications) x
union all
select 'trg_notify_fin_je now has the slc.journal_quiet WHEN', position('slc.journal_quiet' in d) > 0, d
  from (select pg_get_triggerdef(oid) d from pg_trigger where tgrelid = 'public.journal_entries'::regclass and tgname = 'trg_notify_fin_je') x;

insert into _t(step, ok, detail)
select 'backfill re-run creates 0 new entries', not (r ? 'payments' and ((r->'payments') ? 'posted')) and not ((r->'expenses') ? 'posted') and not ((r->'expenses') ? 'reposted')
       and (select count(*) from public.journal_entries je, _cfg c where je.tenant_id = c.tid) = n0, r::text
  from (select (select count(*) from public.journal_entries je, _cfg c where je.tenant_id = c.tid) n0) a,
       lateral (select public._slc_journal_backfill(c.tid) r from _cfg c) b;

-- mcore Settings -> Backfill Journals, invoice step replayed in SQL (paid_amt > 0, no journal keyed ('invoices', id)), with the new SLC guard
insert into _t(step, ok, detail)
select 'mcore backfill replay: 0 SLC invoice candidates (with the slc_orders guard)', count(*) filter (where not linked) = 0,
       count(*) filter (where not linked) || ' with guard; ' || count(*) || ' without guard (all-fee payments only)'
  from (select i.id, exists (select 1 from public.slc_orders o where o.invoice_id = i.id) linked
          from public.invoices i, _cfg c
         where i.tenant_id = c.tid and (to_jsonb(i)->>'deleted_at') is null and coalesce(i.paid_amt, 0) > 0
           and not exists (select 1 from public.journal_entries je where je.tenant_id = c.tid and je.source_table = 'invoices' and je.source_id = i.id)) z;

insert into _t(step, ok, detail)
select 'info: account current_balance before -> after (trg on journal_lines)', true,
       string_agg(ca.code || ' ' || coalesce(p.bal->>ca.code, 'null') || ' -> ' || coalesce(to_jsonb(ca)->>'current_balance', 'null'), ', ' order by ca.code)
  from public.chart_of_accounts ca, _cfg c, _pre p
 where ca.tenant_id = c.tid and ca.code in ('1000','1100','4000','5000','5010','5050','6100','6300','6400')
union all
select 'mappings: bank + slc_exp_* -> 1100/5050/5010/6400/6100/6300/5000', string_agg(d.mapping_key || ':' || ca.code, ',' order by d.mapping_key)
         = 'bank:1100,slc_exp_bahan_mentah:5050,slc_exp_gaji:6100,slc_exp_gas_utiliti:6400,slc_exp_lain_lain:5000,slc_exp_pembungkusan:5010,slc_exp_sewa:6300',
       string_agg(d.mapping_key || ':' || ca.code, ',' order by d.mapping_key)
  from public.default_account_mappings d join public.chart_of_accounts ca on ca.id = d.account_id, _cfg c
 where d.tenant_id = c.tid and (d.mapping_key = 'bank' or d.mapping_key like 'slc\_exp\_%')
union all
select 'grants: internal journal functions not executable by anon / authenticated',
       coalesce(bool_and(not has_function_privilege('anon', p.oid, 'EXECUTE') and not has_function_privilege('authenticated', p.oid, 'EXECUTE')), false), count(*)::text
  from pg_proc p where p.pronamespace = 'public'::regnamespace and (p.proname like '\_slc\_jnl\_%' or p.proname like '\_slc\_journal\_%' or p.proname like '\_slc\_trg\_%')
union all
select 'confirm_payment grants unchanged', a is not distinct from cp_acl, a
  from _pre, (select array_to_string(proacl, ',') a from pg_proc where oid = 'public.slc_owner_confirm_payment(uuid,numeric,text,date)'::regprocedure) x
union all
select 'backup table not reachable by anon / authenticated', not has_table_privilege('anon', 'slc_backup.mcj_20261205_mappings', 'SELECT')
       and not has_table_privilege('authenticated', 'slc_backup.mcj_20261205_mappings', 'SELECT'), '';

-- live flows on fixtures (owner session)
do $live$
declare
  v_tid uuid := '299d7a89-abe9-45bf-9368-b0a91d96b8cc'; v_token text := 'f64a25a2c0f998b22c9e973e9d22d06c51bc5ccfeed1800e';
  v_owner uuid; v_email text; v_c1 text; v_price numeric; r jsonb; v_o uuid; v_pay uuid; v_e uuid; v_n0 bigint; v_n1 bigint;
  v_today date := public.slc_today_my(); v_rev numeric; v_cnt int; v_exp public.slc_expenses; v_amt numeric;
begin
  select up.id, au.email into v_owner, v_email from public.user_profiles up left join auth.users au on au.id = up.id
   where up.tenant_id = v_tid and lower(coalesce(up.role, '')) in ('owner', 'admin') limit 1;
  select code, unit_price into v_c1, v_price from public.products where tenant_id = v_tid and code like 'SLC-%' and code not in ('SLC-PKG-DAY', 'SLC-DELIVERY')
     and deleted_at is null and is_active is distinct from false and is_sellable is distinct from false order by code limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', v_owner, 'role', 'authenticated', 'email', v_email)::text, true);
  begin
  select count(*) into v_n0 from public.notifications;

  -- L1: Terima Bayaran on a delivery order with rider fee 7 -> entry = food only
  r := public.slc_submit_order(v_token, jsonb_build_object('name', 'TEST FIX C', 'phone', '0123456789', 'type', 'delivery', 'mode', 'set', 'slot', '1013',
         'owner_manual', true, 'address', '10, Lorong 17, Taman Patani Jaya, 08000 Sungai Petani, Kedah', 'date', (v_today - 1)::text,
         'items', jsonb_build_array(jsonb_build_object('code', v_c1, 'qty', 1, 'note', 'fixC-l1'))));
  v_o := (r->>'order_id')::uuid;
  perform public.slc_owner_set_status(p_order_id => v_o, p_status => 'awaiting_payment', p_delivery_fee => 7);
  r := public.slc_owner_confirm_payment(p_order_id => v_o, p_amount => null, p_method => 'duitnow');
  v_pay := (r->>'payment_id')::uuid;
  select je.total_debit into v_rev from public.journal_entries je where je.id = public._slc_jnl_active(v_tid, 'pay:' || v_pay::text);
  select amount into v_amt from public.payments where id = v_pay;
  insert into _t(step, ok, detail) values ('L1 Terima Bayaran posts food only (fee 7 excluded), Dr 1100 / Cr 4000',
    v_rev = v_amt - 7 and exists (select 1 from public.journal_lines jl join public.chart_of_accounts ca on ca.id = jl.account_id
      where jl.entry_id = public._slc_jnl_active(v_tid, 'pay:' || v_pay::text) and ca.code = '1100' and jl.debit_amt = v_rev),
    'paid ' || v_amt || ' journal ' || coalesce(v_rev::text, 'none'));
  select count(*) into v_n1 from public.notifications;
  insert into _t(step, ok, detail) values ('info: notifications during Terima Bayaran (payments trigger only, journal quiet)', true, (v_n1 - v_n0)::text);

  -- L2: cancel keeps the entry
  perform public.slc_owner_cancel_order(p_order_id => v_o, p_reason => 'test fix C');
  insert into _t(step, ok, detail) values ('L2 cancel keeps the payment entry', public._slc_jnl_active(v_tid, 'pay:' || v_pay::text) is not null, '');

  -- L3: payment soft-deleted (delete order path) -> reversal; restored -> posted again
  update public.payments set deleted_at = now() where id = v_pay;
  insert into _t(step, ok, detail) values ('L3 payment soft-delete -> entry reversed (same date)',
    public._slc_jnl_active(v_tid, 'pay:' || v_pay::text) is null
    and (select coalesce(sum(jl.credit_amt - jl.debit_amt), 0) from public.journal_entries je join public.journal_lines jl on jl.entry_id = je.id
          join public.chart_of_accounts ca on ca.id = jl.account_id and ca.account_type = 'revenue'
         where je.tenant_id = v_tid and je.source_table = 'invoices' and je.source_id = (r->>'invoice_id')::uuid) = 0, '');
  update public.payments set deleted_at = null where id = v_pay;
  insert into _t(step, ok, detail) values ('L3 payment restored -> posted again', public._slc_jnl_active(v_tid, 'pay:' || v_pay::text) is not null, '');

  -- L4: quiet flag: an SLC auto entry adds no notification
  select count(*) into v_n0 from public.notifications;
  perform public._slc_journal_unpost_payment(v_pay);
  select count(*) into v_n1 from public.notifications;
  insert into _t(step, ok, detail) values ('L4 SLC auto entry adds no notification', v_n1 = v_n0, (v_n1 - v_n0)::text);

exception when others then
  insert into _t(step, ok, detail) values ('L1-L4 payment flows', false, sqlerrm);
end;
begin
  -- L5: expense edit / delete (deferred triggers forced with SET CONSTRAINTS ALL IMMEDIATE)
  select * into v_exp from public.slc_expenses e where e.tenant_id = v_tid and not e.is_split and public._slc_jnl_fy(v_tid, e.expense_date) is not null
     and not exists (select 1 from public.slc_expense_lines l where l.expense_id = e.id) order by e.expense_date desc limit 1;
  if v_exp.id is null then
    insert into _t(step, ok, detail) values ('L5 expense edit / delete', true, 'skipped: no plain FY expense');
  else
    update public.slc_expenses set total = total + 1 where id = v_exp.id;
    set constraints all immediate; set constraints all deferred;
    select count(*) into v_cnt from public.journal_entries je where je.tenant_id = v_tid and je.source_table = 'slc_expenses' and je.source_id = v_exp.id;
    insert into _t(step, ok, detail) values ('L5 expense edit -> reversal + new entry (total + 1)',
      (select total_debit from public.journal_entries where id = public._slc_jnl_active(v_tid, 'exp:' || v_exp.id::text)) = v_exp.total + 1 and v_cnt = 3, v_cnt || ' entries');
    delete from public.slc_expenses where id = v_exp.id;
    set constraints all immediate; set constraints all deferred;
    insert into _t(step, ok, detail) values ('L5 expense delete -> reversed (no active entry, month nets to 0)',
      public._slc_jnl_active(v_tid, 'exp:' || v_exp.id::text) is null
      and (select sum(jl.debit_amt - jl.credit_amt) from public.journal_entries je join public.journal_lines jl on jl.entry_id = je.id
            join public.chart_of_accounts ca on ca.id = jl.account_id and ca.account_type = 'expense'
           where je.source_table = 'slc_expenses' and je.source_id = v_exp.id) = 0, '');
  end if;

exception when others then
  insert into _t(step, ok, detail) values ('L5 expense edit / delete', false, sqlerrm);
end;
begin
  -- L6: new split expense in FY -> one Dr line per category
  insert into public.slc_expenses (tenant_id, expense_date, vendor, total, category, is_split)
  values (v_tid, v_today, 'TEST FIX C', 30, 'bahan_mentah', true) returning id into v_e;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'slc_expense_lines' and column_name = 'tenant_id') then
    execute 'insert into public.slc_expense_lines (tenant_id, expense_id, name, amount, category) values ($1, $2, ''a'', 22, ''bahan_mentah''), ($1, $2, ''b'', 8, ''pembungkusan'')' using v_tid, v_e;
  else
    insert into public.slc_expense_lines (expense_id, name, amount, category) values (v_e, 'a', 22, 'bahan_mentah'), (v_e, 'b', 8, 'pembungkusan');
  end if;
  set constraints all immediate; set constraints all deferred;
  insert into _t(step, ok, detail) values ('L6 split expense -> Dr 5050 22 + Dr 5010 8 / Cr 1000 30',
    (select string_agg(ca.code || ':' || jl.debit_amt || '/' || jl.credit_amt, ' ' order by ca.code) from public.journal_lines jl join public.chart_of_accounts ca on ca.id = jl.account_id
      where jl.entry_id = public._slc_jnl_active(v_tid, 'exp:' || v_e::text)) = '1000:0.00/30.00 5010:8.00/0.00 5050:22.00/0.00',
    (select string_agg(ca.code || ':' || jl.debit_amt || '/' || jl.credit_amt, ' ' order by ca.code) from public.journal_lines jl join public.chart_of_accounts ca on ca.id = jl.account_id
      where jl.entry_id = public._slc_jnl_active(v_tid, 'exp:' || v_e::text)));
exception when others then
  insert into _t(step, ok, detail) values ('L6 split expense', false, sqlerrm);
end;
end $live$;

-- ======================= ROLLBACK BODY (verbatim from 2026-12-05_C_ROLLBACK.sql, without BEGIN/COMMIT) =======================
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

insert into _t(step, ok, detail)
select 'rollback: SLC journals back to before', (select count(*) from public.journal_entries je, _cfg c where je.tenant_id = c.tid) = slc_je, slc_je::text from _pre
union all
select 'rollback: confirm_payment definition + grants as before', md5(pg_get_functiondef('public.slc_owner_confirm_payment(uuid,numeric,text,date)'::regprocedure)) = cp_md5
       and (select array_to_string(proacl, ',') from pg_proc where oid = 'public.slc_owner_confirm_payment(uuid,numeric,text,date)'::regprocedure) is not distinct from cp_acl, cp_md5 from _pre
union all
select 'rollback: trg_notify_fin_je as before', (select pg_get_triggerdef(oid) from pg_trigger where tgrelid = 'public.journal_entries'::regclass and tgname = 'trg_notify_fin_je') = notif_trg, '' from _pre
union all
select 'rollback: no fix-C functions / triggers left',
       (select count(*) from pg_proc where pronamespace = 'public'::regnamespace and (proname like '\_slc\_jnl\_%' or proname like '\_slc\_journal\_%' or proname like '\_slc\_trg\_%')) = 0
       and (select count(*) from pg_trigger where tgname in ('slc_expenses_journal', 'slc_expense_lines_journal', 'slc_payments_journal')) = 0, ''
union all
select 'rollback: account mappings as before', (select jsonb_object_agg(d.mapping_key, d.account_id) from public.default_account_mappings d, _cfg c where d.tenant_id = c.tid) = maps, '' from _pre
union all
select 'rollback: account current_balance as before', (select jsonb_object_agg(ca.code, to_jsonb(ca)->'current_balance') from public.chart_of_accounts ca, _cfg c
        where ca.tenant_id = c.tid and ca.deleted_at is null) = bal, '' from _pre;

-- Show results as an error (SQL Editor shows only the last statement); the exception also forces the rollback.
DO $$ declare r text; f int; begin
  select string_agg(n || '. ' || case when ok then 'PASS' else 'FAIL' end || ' — ' || step || coalesce(' (' || nullif(detail, '') || ')', ''), E'\n' order by n),
         count(*) filter (where not ok or ok is null) into r, f from _t;
  raise exception E'TEST RESULTS (all rolled back): % FAIL\n%', f, r;
end $$;
ROLLBACK;
