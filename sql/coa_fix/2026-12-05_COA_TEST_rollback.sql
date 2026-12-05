-- COA fix — dry run: the real migration AND the real rollback in ONE transaction, then everything is rolled back.
-- Run the whole file in the SQL Editor. Results appear in the ERROR panel as "TEST RESULTS (all rolled back): ..." (intentional).
BEGIN;

create temp table _t (n serial, step text, ok boolean, detail text) on commit drop;
create temp table _cfg on commit drop as select '299d7a89-abe9-45bf-9368-b0a91d96b8cc'::uuid as tid;

-- SLC payments exactly like the owner app (food-first per invoice, live payments of live orders)
create temp view _slc_pay as
select p.id, p.payment_date, p.amount, lower(coalesce(p.payment_method, '')) as method,
       least(greatest(x.cum, x.fc), x.fc + x.dc) - least(greatest(x.cum - p.amount, x.fc), x.fc + x.dc) as fee
  from (select p2.id, coalesce(i2.subtotal, 0) as fc, coalesce(o2.delivery_fee, 0) as dc,
               sum(p2.amount) over (partition by i2.id order by p2.created_at, p2.id) as cum
          from _cfg c join public.payments p2 on p2.tenant_id = c.tid and p2.deleted_at is null
          join public.payment_allocations pa2 on pa2.payment_id = p2.id and pa2.tenant_id = c.tid
          join public.invoices i2 on i2.id = pa2.invoice_id and i2.tenant_id = c.tid
          join public.slc_orders o2 on o2.invoice_id = i2.id and o2.tenant_id = c.tid and o2.deleted_at is null) x
  join public.payments p on p.id = x.id;
create temp view _pnl as
select to_char(je.entry_date, 'YYYY-MM') m,
       round(coalesce(sum(jl.credit_amt - jl.debit_amt) filter (where ca.account_type = 'revenue'), 0), 2) rev,
       round(coalesce(sum(jl.debit_amt - jl.credit_amt) filter (where ca.account_type = 'expense'), 0), 2) exp
  from public.journal_entries je join _cfg c on je.tenant_id = c.tid and je.deleted_at is null
  join public.journal_lines jl on jl.entry_id = je.id
  join public.chart_of_accounts ca on ca.id = jl.account_id and ca.deleted_at is null
 where je.entry_date between '2026-01-01' and '2026-12-31'
 group by 1;
create temp view _bal as
select ca.code, ca.normal_balance, ca.current_balance,
       coalesce((select sum(jl.debit_amt - jl.credit_amt) from public.journal_lines jl where jl.account_id = ca.id), 0) as drcr
  from public.chart_of_accounts ca, _cfg c where ca.tenant_id = c.tid and ca.deleted_at is null;
create temp view _gaps as
select 'pay:' || sp.id::text as tag from _slc_pay sp, _cfg c
 where round(sp.amount - sp.fee, 2) > 0 and public._slc_jnl_active(c.tid, 'pay:' || sp.id::text) is null
union all
select 'exp:' || e.id::text from public.slc_expenses e, _cfg c
 where e.tenant_id = c.tid and coalesce(e.total, 0) > 0 and public._slc_jnl_active(c.tid, 'exp:' || e.id::text) is null;

-- 0) state before
create temp table _pre_pnl on commit drop as select * from _pnl;
create temp table _pre_gaps on commit drop as select * from _gaps;
create temp table _pre_lines on commit drop as select jl.id, jl.account_id from public.journal_lines jl, _cfg c where jl.tenant_id = c.tid;
create temp table _pre on commit drop as select
  (select count(*) from public.journal_entries je, _cfg c where je.tenant_id = c.tid) as slc_je,
  (select count(*) from public.journal_lines jl, _cfg c where jl.tenant_id = c.tid) as slc_jl,
  (select md5(coalesce(string_agg(jl.id::text || jl.account_id || jl.debit_amt || jl.credit_amt, ',' order by jl.id), '')) from public.journal_lines jl, _cfg c where jl.tenant_id <> c.tid) as oth_lines,
  (select md5(coalesce(string_agg(ca.id::text || ca.normal_balance || ca.current_balance, ',' order by ca.id), '')) from public.chart_of_accounts ca, _cfg c where ca.tenant_id is distinct from c.tid) as oth_coa,
  (select md5(coalesce(string_agg(d.tenant_id::text || d.mapping_key || d.account_id, ',' order by d.tenant_id, d.mapping_key), '')) from public.default_account_mappings d, _cfg c where d.tenant_id <> c.tid) as oth_map,
  (select md5(coalesce(string_agg(jl.id::text || jl.account_id, ',' order by jl.id), '')) from public.journal_lines jl, _cfg c where jl.tenant_id = c.tid) as slc_lines,
  (select jsonb_object_agg(ca.id, jsonb_build_array(ca.normal_balance, ca.current_balance)) from public.chart_of_accounts ca, _cfg c where ca.tenant_id = c.tid) as slc_coa,
  (select jsonb_object_agg(d.mapping_key, d.account_id) from public.default_account_mappings d, _cfg c where d.tenant_id = c.tid) as slc_map,
  md5(pg_get_functiondef('public._slc_journal_sync_expense(uuid,uuid)'::regprocedure)) as fn_md5,
  (select count(*) from public.notifications) as notif_n;
insert into _t(step, ok, detail)
select 'info: SLC balances before (code nb cur)', true, string_agg(code || ' ' || normal_balance || ' ' || current_balance, ', ' order by code)
  from _bal where current_balance <> 0 or drcr <> 0
union all
select 'info: SLC expense/reversal lines on 1000 before', true, count(*) || ' lines' from public.journal_lines jl
  join public.journal_entries je on je.id = jl.entry_id join public.chart_of_accounts ca on ca.id = jl.account_id, _cfg c
 where je.tenant_id = c.tid and je.source_table = 'slc_expenses' and ca.code = '1000';

-- ======================= MIGRATION BODY (verbatim from 2026-12-05_COA_fix.sql, without BEGIN/COMMIT) =======================
-- ---------- 0) guard: expected live state (aborts, nothing changed) ----------
DO $guard$
declare
  v_tid constant uuid := '299d7a89-abe9-45bf-9368-b0a91d96b8cc';
  d text; v_cnt int;
begin
  if to_regclass('slc_backup.coa_20261205_lines') is not null
     or exists (select 1 from public.default_account_mappings where tenant_id = v_tid and mapping_key = 'slc_exp_paid_from') then
    raise exception 'COA fix already applied (slc_exp_paid_from / slc_backup.coa_20261205_lines exists)';
  end if;
  if to_regprocedure('public._slc_journal_sync_expense(uuid,uuid)') is null then
    raise exception 'Fix C (SLC journals) is not applied';
  end if;
  d := pg_get_functiondef('public._slc_journal_sync_expense(uuid,uuid)'::regprocedure);
  v_cnt := (length(d) - length(replace(d, $q$v_cash := public._slc_jnl_acct(p_tid, 'cash', 'cash');$q$, '')))
           / length($q$v_cash := public._slc_jnl_acct(p_tid, 'cash', 'cash');$q$);
  if v_cnt <> 1 then raise exception '_slc_journal_sync_expense is not the expected fix-C version'; end if;
  -- balance trigger must be the audited one: AFTER INSERT OR DELETE, sign from normal_balance (UPDATE does not move balances)
  if (select count(*) from pg_trigger tg join pg_proc pr on pr.oid = tg.tgfoid
       where tg.tgrelid = 'public.journal_lines'::regclass and not tg.tgisinternal and tg.tgname = 'trg_update_account_balance'
         and pg_get_triggerdef(tg.oid) like '%AFTER INSERT OR DELETE ON public.journal_lines FOR EACH ROW EXECUTE FUNCTION update_account_balance()'
         and pr.prosrc ~* 'normal_balance\s*=\s*''debit''' and pr.prosrc ~* 'current_balance\s*=\s*current_balance\s*\+\s*v_net'
         and pr.prosrc ~* 'current_balance\s*=\s*current_balance\s*-\s*v_net') <> 1 then
    raise exception 'trg_update_account_balance / update_account_balance() differ from the audited definition';
  end if;
  if (select count(*) from pg_trigger tg where tg.tgrelid = 'public.journal_lines'::regclass and not tg.tgisinternal) <> 1 then
    raise exception 'journal_lines has triggers other than trg_update_account_balance';
  end if;
  if (select count(*) from public.chart_of_accounts c where c.tenant_id = v_tid and c.deleted_at is null and c.account_type = 'asset' and c.code in ('1000', '1100')) <> 2 then
    raise exception 'SLC accounts 1000 / 1100 (asset) required';
  end if;
end $guard$;

-- ---------- 1) backups (schema slc_backup, no API access) ----------
create schema if not exists slc_backup;
revoke all on schema slc_backup from public, anon, authenticated;

-- expense / reversal lines currently on 1000 (Cr for expenses, Dr for reversals) -> moved to 1100 below
create table slc_backup.coa_20261205_lines as
  select jl.id as line_id, jl.entry_id, jl.account_id as old_account_id, jl.debit_amt, jl.credit_amt, jl.description, now() as backed_up_at
    from public.journal_lines jl
    join public.journal_entries je on je.id = jl.entry_id
    join public.chart_of_accounts ca on ca.id = jl.account_id
   where je.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and jl.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc'
     and je.source_table = 'slc_expenses' and ca.code = '1000'
     and jl.description ~ '\[(exp|rev):[0-9a-f-]{36}\]$';
create table slc_backup.coa_20261205_accounts as
  select c.id, c.code, c.account_type, c.normal_balance, c.current_balance, now() as backed_up_at
    from public.chart_of_accounts c where c.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and c.code in ('1000', '1100');
create table slc_backup.coa_20261205_fn as
  select 'public._slc_journal_sync_expense(uuid,uuid)'::text as fn,
         pg_get_functiondef('public._slc_journal_sync_expense(uuid,uuid)'::regprocedure) as def, now() as backed_up_at;
revoke all on slc_backup.coa_20261205_lines, slc_backup.coa_20261205_accounts, slc_backup.coa_20261205_fn from public, anon, authenticated;

-- ---------- 2) mapping: SLC expenses are paid from Maybank (customer cash payments keep 'cash' -> 1000) ----------
insert into public.default_account_mappings (tenant_id, mapping_key, account_id)
select c.tenant_id, 'slc_exp_paid_from', c.id from public.chart_of_accounts c
 where c.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and c.code = '1100' and c.deleted_at is null
on conflict (tenant_id, mapping_key) do update set account_id = excluded.account_id;

-- ---------- 3) expense journal credits the 'slc_exp_paid_from' account (fallback 'cash') ----------
DO $fn$
declare d text;
begin
  d := pg_get_functiondef('public._slc_journal_sync_expense(uuid,uuid)'::regprocedure);
  d := replace(d, $q$v_cash := public._slc_jnl_acct(p_tid, 'cash', 'cash');$q$,
                  $q$v_cash := public._slc_jnl_acct(p_tid, 'slc_exp_paid_from', 'cash');   -- 2026-12-05: paid from Maybank$q$);
  execute d;
end $fn$;

-- ---------- 4) existing expense / reversal lines: account 1000 -> 1100 (same entry, ref, amounts, tags) ----------
update public.journal_lines jl set account_id = (select c.id from public.chart_of_accounts c
                                                  where c.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and c.code = '1100' and c.deleted_at is null)
  from slc_backup.coa_20261205_lines b
 where jl.id = b.line_id and jl.account_id = b.old_account_id;

-- ---------- 5) recompute current_balance of 1000 + 1100 (trg_update_account_balance is INSERT/DELETE only) ----------
-- same rule as update_account_balance(): every line of the account, existing normal_balance (not changed here)
update public.chart_of_accounts c
   set current_balance = x.bal
  from (select c2.id, coalesce(sum(case when c2.normal_balance = 'debit' then jl.debit_amt - jl.credit_amt
                                        else jl.credit_amt - jl.debit_amt end), 0) as bal
          from public.chart_of_accounts c2 left join public.journal_lines jl on jl.account_id = c2.id
         where c2.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and c2.code in ('1000', '1100') group by c2.id) x
 where c.id = x.id and c.current_balance is distinct from x.bal;

-- ---------- 6) check: backfill finds every SLC journal already correct (0 new entries), else abort ----------
DO $check$
declare v_tid constant uuid := '299d7a89-abe9-45bf-9368-b0a91d96b8cc'; n0 bigint; n1 bigint; r jsonb;
begin
  select count(*) into n0 from public.journal_entries where tenant_id = v_tid;
  r := public._slc_journal_backfill(v_tid);
  select count(*) into n1 from public.journal_entries where tenant_id = v_tid;
  if n1 <> n0 or (r->'expenses') ? 'posted' or (r->'expenses') ? 'reposted' or (r->'expenses') ? 'reversed'
     or (r->'payments') ? 'posted' or exists (select 1 from jsonb_object_keys(coalesce(r->'expenses', '{}'::jsonb) || coalesce(r->'payments', '{}'::jsonb)) k where k = 'error') then
    raise exception 'COA fix check failed: backfill changed journals (% -> % entries): %', n0, n1, r;
  end if;
  raise notice 'COA fix: backfill check OK, 0 new entries: %', r;
end $check$;

-- ======================= CHECKS =======================
insert into _t(step, ok, detail)
select 'P&L ' || coalesce(a.m, b.m) || ': revenue / expenses / net unchanged', a.rev is not distinct from b.rev and a.exp is not distinct from b.exp,
       'rev ' || coalesce(b.rev::text, '-') || ' -> ' || coalesce(a.rev::text, '-') || ', exp ' || coalesce(b.exp::text, '-') || ' -> ' || coalesce(a.exp::text, '-') || ', net ' || coalesce((a.rev - a.exp)::text, '-')
  from _pnl a full join _pre_pnl b on a.m = b.m;
insert into _t(step, ok, detail)
select '0 SLC expense journal lines on 1000', count(*) = 0, count(*)::text from public.journal_lines jl
  join public.journal_entries je on je.id = jl.entry_id join public.chart_of_accounts ca on ca.id = jl.account_id, _cfg c
 where je.tenant_id = c.tid and je.source_table = 'slc_expenses' and ca.code = '1000'
union all
select '1000 Cash in Hand = cash payments (food) >= 0 and = its lines', b.current_balance = x.cash and b.drcr = x.cash and x.cash >= 0,
       'cur ' || b.current_balance || ' / lines ' || b.drcr || ' / cash payments ' || x.cash
  from _bal b, (select coalesce(round(sum(sp.amount - sp.fee), 2), 0) cash from _slc_pay sp, _cfg c
                 where sp.method = 'cash' and public._slc_jnl_active(c.tid, 'pay:' || sp.id::text) is not null) x where b.code = '1000'
union all
select '1100 Maybank = non-cash payments (food) - expenses', b.current_balance = x.v and b.drcr = x.v,
       'cur ' || b.current_balance || ' / expected ' || x.v || ' (sales on 1100 ' || x.s || ' − expenses ' || x.e || ')'
  from _bal b, (select s, e, s - e v from (select (select coalesce(round(sum(sp.amount - sp.fee), 2), 0) from _slc_pay sp, _cfg c
                         where sp.method <> 'cash' and public._slc_jnl_active(c.tid, 'pay:' || sp.id::text) is not null) s,
                     (select coalesce(round(sum(e.total), 2), 0) from public.slc_expenses e, _cfg c
                         where e.tenant_id = c.tid and public._slc_jnl_active(c.tid, 'exp:' || e.id::text) is not null) e) q) x where b.code = '1100'
union all
select '1000 / 1100 current_balance = their journal lines (normal_balance ' || string_agg(distinct normal_balance, '/') || ')', bool_and(current_balance = case when normal_balance = 'debit' then drcr else -drcr end),
       string_agg(code || ' cur ' || current_balance || ' lines ' || drcr, ', ' order by code) from _bal where code in ('1000', '1100')
union all
select 'normal_balance unchanged; other SLC accounts unchanged (current_balance)', not exists (select 1 from public.chart_of_accounts ca, _cfg c, _pre p
        where ca.tenant_id = c.tid and (p.slc_coa->(ca.id::text)->>0 is distinct from ca.normal_balance
           or (ca.code not in ('1000', '1100') and (p.slc_coa->(ca.id::text)->>1)::numeric is distinct from ca.current_balance))), ''
union all
select 'info: lines moved 1000 -> 1100', true, coalesce(string_agg(k || ' ' || n || ' lines / RM ' || amt, ', '), 'none')
  from (select case when description ~ '\[rev:' then 'reversal' else 'expense' end k, count(*) n, sum(credit_amt - debit_amt) amt
          from slc_backup.coa_20261205_lines group by 1) z
union all
select 'trial balance: total debit = total credit', sum(jl.debit_amt) = sum(jl.credit_amt), sum(jl.debit_amt) || ' / ' || sum(jl.credit_amt)
  from public.journal_lines jl, _cfg c where jl.tenant_id = c.tid
union all
select 'trial balance by account nets to 0', sum(drcr) = 0, sum(drcr)::text from _bal
union all
select 'no journal added / duplicated (entries + lines same count)', (select count(*) from public.journal_entries je, _cfg c where je.tenant_id = c.tid) = slc_je
       and (select count(*) from public.journal_lines jl, _cfg c where jl.tenant_id = c.tid) = slc_jl, slc_je || ' entries / ' || slc_jl || ' lines' from _pre
union all
select 'one active entry per journaled expense (none doubled)', coalesce(bool_and(n = 1), true), count(*) || ' expenses'
  from (select e.id, (select count(*) from public.journal_entries je where je.tenant_id = c.tid and je.deleted_at is null
           and exists (select 1 from public.journal_lines jl where jl.entry_id = je.id and jl.description like '%[exp:' || e.id::text || ']')
           and not exists (select 1 from public.journal_lines rl join public.journal_entries r on r.id = rl.entry_id
                            where r.deleted_at is null and rl.description like '%[rev:' || je.id::text || ']')) n
          from public.slc_expenses e, _cfg c where e.tenant_id = c.tid and public._slc_jnl_fy(c.tid, e.expense_date) is not null and coalesce(e.total, 0) > 0) z
union all
select 'GAPS logic unchanged (no new gap; only no-fiscal-year items)', not exists (select tag from _gaps except select tag from _pre_gaps)
       and not exists (select 1 from _gaps g, _cfg c, public.slc_expenses e where g.tag = 'exp:' || e.id::text and public._slc_jnl_fy(c.tid, e.expense_date) is not null)
       and not exists (select 1 from _gaps g where g.tag like 'pay:%'), (select count(*) from _gaps) || ' gaps (no fiscal year)'
union all
select 'other tenants: 0 rows changed (journal lines, accounts, mappings)', (select md5(coalesce(string_agg(jl.id::text || jl.account_id || jl.debit_amt || jl.credit_amt, ',' order by jl.id), '')) from public.journal_lines jl, _cfg c where jl.tenant_id <> c.tid) = oth_lines
       and (select md5(coalesce(string_agg(ca.id::text || ca.normal_balance || ca.current_balance, ',' order by ca.id), '')) from public.chart_of_accounts ca, _cfg c where ca.tenant_id is distinct from c.tid) = oth_coa
       and (select md5(coalesce(string_agg(d.tenant_id::text || d.mapping_key || d.account_id, ',' order by d.tenant_id, d.mapping_key), '')) from public.default_account_mappings d, _cfg c where d.tenant_id <> c.tid) = oth_map, '' from _pre
union all
select '0 new notifications during the correction', (select count(*) from public.notifications) = notif_n, notif_n || ' -> ' || (select count(*) from public.notifications) from _pre
union all
select 'mapping slc_exp_paid_from -> 1100; cash still 1000', (select ca.code from public.default_account_mappings d join public.chart_of_accounts ca on ca.id = d.account_id, _cfg c where d.tenant_id = c.tid and d.mapping_key = 'slc_exp_paid_from') = '1100'
       and (select ca.code from public.default_account_mappings d join public.chart_of_accounts ca on ca.id = d.account_id, _cfg c where d.tenant_id = c.tid and d.mapping_key = 'cash') = '1000', ''
union all
select 'backups present + not reachable by anon / authenticated', (select count(*) from slc_backup.coa_20261205_accounts) > 0
       and not has_table_privilege('authenticated', 'slc_backup.coa_20261205_lines', 'SELECT') and not has_table_privilege('anon', 'slc_backup.coa_20261205_accounts', 'SELECT'),
       (select count(*) from slc_backup.coa_20261205_lines) || ' lines backed up';
insert into _t(step, ok, detail)
select 'backfill re-run: 0 posted / reposted (journals already match)', not ((r->'expenses') ? 'posted') and not ((r->'expenses') ? 'reposted')
       and not ((r->'payments') ? 'posted') and (select count(*) from public.journal_entries je, _cfg c where je.tenant_id = c.tid) = (select slc_je from _pre), r::text
  from (select public._slc_journal_backfill(c.tid) r from _cfg c) z;
insert into _t(step, ok, detail)
select 'info: SLC balances after (code nb cur)', true, string_agg(code || ' ' || normal_balance || ' ' || current_balance, ', ' order by code)
  from _bal where current_balance <> 0 or drcr <> 0;

-- live: new expense -> Cr 1100; delete -> reversal on 1100; balances follow; no notification
do $live$
declare v_tid uuid := '299d7a89-abe9-45bf-9368-b0a91d96b8cc'; v_e uuid; v_n0 bigint; v_b0 numeric; v_b1 numeric; v_b2 numeric; v_lines text; v_rev text; v_c0 numeric; v_c2 numeric;
begin
  select count(*) into v_n0 from public.notifications;
  select current_balance into v_b0 from public.chart_of_accounts where tenant_id = v_tid and code = '1100';
  select current_balance into v_c0 from public.chart_of_accounts where tenant_id = v_tid and code = '1000';
  insert into public.slc_expenses (tenant_id, expense_date, vendor, total, category, is_split)
  values (v_tid, public.slc_today_my(), 'TEST COA FIX', 12.34, 'bahan_mentah', false) returning id into v_e;
  set constraints all immediate; set constraints all deferred;
  select string_agg(ca.code || ':' || jl.debit_amt || '/' || jl.credit_amt, ' ' order by ca.code) into v_lines
    from public.journal_lines jl join public.chart_of_accounts ca on ca.id = jl.account_id
   where jl.entry_id = public._slc_jnl_active(v_tid, 'exp:' || v_e::text);
  select current_balance into v_b1 from public.chart_of_accounts where tenant_id = v_tid and code = '1100';
  insert into _t(step, ok, detail) values ('new expense -> Dr 5050 / Cr 1100; 1100 balance -12.34',
    v_lines = '1100:0.00/12.34 5050:12.34/0.00' and v_b1 = v_b0 - 12.34, coalesce(v_lines, 'none') || ' | 1100 ' || v_b0 || ' -> ' || v_b1);
  delete from public.slc_expenses where id = v_e;
  set constraints all immediate; set constraints all deferred;
  select string_agg(ca.code || ':' || jl.debit_amt || '/' || jl.credit_amt, ' ' order by ca.code) into v_rev
    from public.journal_entries je join public.journal_lines jl on jl.entry_id = je.id join public.chart_of_accounts ca on ca.id = jl.account_id
   where je.tenant_id = v_tid and je.source_table = 'slc_expenses' and je.source_id = v_e and jl.description like '%[rev:%';
  select current_balance into v_b2 from public.chart_of_accounts where tenant_id = v_tid and code = '1100';
  select current_balance into v_c2 from public.chart_of_accounts where tenant_id = v_tid and code = '1000';
  insert into _t(step, ok, detail) values ('delete that expense -> reversal Dr 1100 / Cr 5050; balances back; 1000 untouched',
    v_rev = '1100:12.34/0.00 5050:0.00/12.34' and v_b2 = v_b0 and v_c2 = v_c0 and public._slc_jnl_active(v_tid, 'exp:' || v_e::text) is null,
    coalesce(v_rev, 'none') || ' | 1100 ' || v_b2 || ' | 1000 ' || v_c0 || ' -> ' || v_c2);
  insert into _t(step, ok, detail) values ('0 notifications from the test expense journals', (select count(*) from public.notifications) = v_n0, '');
exception when others then
  insert into _t(step, ok, detail) values ('live expense test', false, sqlerrm);
end $live$;

-- ======================= ROLLBACK BODY (verbatim from 2026-12-05_COA_ROLLBACK.sql, without BEGIN/COMMIT) =======================
DO $guard$
begin
  if to_regclass('slc_backup.coa_20261205_lines') is null or to_regclass('slc_backup.coa_20261205_accounts') is null
     or to_regclass('slc_backup.coa_20261205_fn') is null then
    raise exception 'COA fix is not applied (slc_backup.coa_20261205_* missing): nothing to roll back';
  end if;
end $guard$;

-- 1) expense journal back to crediting 'cash'
DO $fn$
begin
  execute (select def from slc_backup.coa_20261205_fn where fn = 'public._slc_journal_sync_expense(uuid,uuid)');
end $fn$;

-- 2) mapping removed
delete from public.default_account_mappings
 where tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and mapping_key = 'slc_exp_paid_from';

-- 3) every SLC expense / reversal line on 1100 back to 1000 (the backed-up lines + any posted after the fix)
update public.journal_lines jl set account_id = c1000.id
  from public.journal_entries je, public.chart_of_accounts c1100, public.chart_of_accounts c1000
 where je.id = jl.entry_id and je.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and je.source_table = 'slc_expenses'
   and jl.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc'
   and c1100.tenant_id = je.tenant_id and c1100.code = '1100' and jl.account_id = c1100.id
   and c1000.tenant_id = je.tenant_id and c1000.code = '1000' and c1000.deleted_at is null
   and jl.description ~ '\[(exp|rev):[0-9a-f-]{36}\]$';

-- 4) current_balance of 1000 + 1100 recomputed (equals the backup when nothing was posted since)
update public.chart_of_accounts c
   set current_balance = x.bal
  from (select c2.id, coalesce(sum(case when c2.normal_balance = 'debit' then jl.debit_amt - jl.credit_amt
                                        else jl.credit_amt - jl.debit_amt end), 0) as bal
          from public.chart_of_accounts c2 left join public.journal_lines jl on jl.account_id = c2.id
         where c2.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and c2.code in ('1000', '1100') group by c2.id) x
 where c.id = x.id and c.current_balance is distinct from x.bal;

-- 5) backups dropped
drop table slc_backup.coa_20261205_lines;
drop table slc_backup.coa_20261205_accounts;
drop table slc_backup.coa_20261205_fn;

insert into _t(step, ok, detail)
select 'rollback: every pre-existing SLC journal line on its original account', not exists (select 1 from _pre_lines p join public.journal_lines jl on jl.id = p.id where jl.account_id is distinct from p.account_id)
       and (select count(*) from _pre_lines p join public.journal_lines jl on jl.id = p.id) = (select count(*) from _pre_lines), (select count(*) from _pre_lines) || ' lines'
union all
select 'rollback: 0 SLC expense lines left on 1100', not exists (select 1 from public.journal_lines jl join public.journal_entries je on je.id = jl.entry_id join public.chart_of_accounts ca on ca.id = jl.account_id, _cfg c
        where je.tenant_id = c.tid and je.source_table = 'slc_expenses' and ca.code = '1100'), ''
union all
select 'rollback: normal_balance + current_balance as before', (select jsonb_object_agg(ca.id, jsonb_build_array(ca.normal_balance, ca.current_balance)) from public.chart_of_accounts ca, _cfg c where ca.tenant_id = c.tid) = slc_coa, '' from _pre
union all
select 'rollback: mappings as before', (select jsonb_object_agg(d.mapping_key, d.account_id) from public.default_account_mappings d, _cfg c where d.tenant_id = c.tid) = slc_map, '' from _pre
union all
select 'rollback: _slc_journal_sync_expense as before', md5(pg_get_functiondef('public._slc_journal_sync_expense(uuid,uuid)'::regprocedure)) = fn_md5, fn_md5 from _pre
union all
select 'rollback: backups dropped', to_regclass('slc_backup.coa_20261205_lines') is null and to_regclass('slc_backup.coa_20261205_accounts') is null and to_regclass('slc_backup.coa_20261205_fn') is null, '';

DO $$ declare r text; f int; begin
  select string_agg(n || '. ' || case when ok then 'PASS' else 'FAIL' end || ' — ' || step || coalesce(' (' || nullif(detail, '') || ')', ''), E'\n' order by n),
         count(*) filter (where not ok or ok is null) into r, f from _t;
  raise exception E'TEST RESULTS (all rolled back): % FAIL\n%', f, r;
end $$;
ROLLBACK;
