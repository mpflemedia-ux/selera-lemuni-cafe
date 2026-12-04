-- FIX A — dry run. Runs the real fix AND the real rollback inside ONE transaction, then rolls everything back.
-- Run the whole file in the Supabase SQL Editor. Results appear in the ERROR panel as
-- "TEST RESULTS (all rolled back): ..." — that error is intentional (it forces the rollback).
-- If the fix's own guard trips (books lock / target count / already applied) you see that error instead: do not apply.
BEGIN;

create temp table _t (n serial, step text, ok boolean, detail text) on commit drop;
create temp table _cfg on commit drop as select
  '299d7a89-abe9-45bf-9368-b0a91d96b8cc'::uuid as tid,
  71 as exp_targets, 2 as exp_oct_t, 61 as exp_nov_t, 8 as exp_dec_t,
  2 as exp_oct_n, 89.00::numeric as exp_oct_s, 61 as exp_nov_n, 1939.00::numeric as exp_nov_s, 20 as exp_dec_n, 781.00::numeric as exp_dec_s;

-- SLC-linked, non-deleted payments with their order month (dashboard-equivalent rows)
create temp view _linked as
select p.id as payment_id, p.amount, p.payment_date, i.id as invoice_id, o.primary_date, o.created_at as order_created,
       exists (select 1 from public.slc_payment_proofs pp where pp.order_id = o.id) as has_proof
  from _cfg c
  join public.payments p on p.tenant_id = c.tid and (to_jsonb(p)->>'deleted_at') is null
  join public.payment_allocations pa on pa.payment_id = p.id and pa.tenant_id = c.tid
  join public.invoices i on i.id = pa.invoice_id and i.tenant_id = c.tid
  join public.slc_orders o on o.invoice_id = i.id and o.tenant_id = c.tid and o.deleted_at is null;

-- snapshots of EVERY payment / invoice row (all tenants), updated_at ignored
create temp table _snap_p on commit drop as select p.id, to_jsonb(p) - 'updated_at' as j from public.payments p;
create temp table _snap_i on commit drop as select i.id, to_jsonb(i) - 'updated_at' as j from public.invoices i;
create temp table _pre_tgt on commit drop as
  select payment_id, invoice_id, primary_date from _linked
   where (order_created at time zone 'Asia/Kuala_Lumpur')::date > primary_date and payment_date > primary_date and not has_proof;

-- side-effect counters (tables may not exist: dynamic)
create temp table _side (name text primary key, n0 bigint, n1 bigint) on commit drop;
do $s$
declare r record; v bigint;
begin
  for r in select x.name from (values ('journal_entries'), ('journal_lines'), ('notifications'), ('audit_logs')) x(name)
           where to_regclass('public.' || x.name) is not null loop
    execute format('select count(*) from public.%I', r.name) into v;
    insert into _side values (r.name, v, null);
  end loop;
end $s$;

-- 1) books lock
insert into _t(step, ok, detail)
select 'lock: tenants.config books_lock_date null or < 2026-10-31',
       (t.config->>'books_lock_date') is null or (t.config->>'books_lock_date')::date < date '2026-10-31',
       coalesce(t.config->>'books_lock_date', 'null')
  from public.tenants t, _cfg c where t.id = c.tid;

-- 2) triggers on public.invoices (report all; FAIL if an UPDATE trigger posts journals / notifications / http)
insert into _t(step, ok, detail)
select 'invoices trigger ' || tg.tgname,
       not ((tg.tgtype & 16) <> 0 and pr.prosrc ~* '(journal|notif|pg_notify|net\.http|http_post|insert\s+into)'),
       pg_get_triggerdef(tg.oid) || ' | fn ' || tg.tgfoid::regprocedure::text
  from pg_trigger tg join pg_proc pr on pr.oid = tg.tgfoid
 where tg.tgrelid = 'public.invoices'::regclass and not tg.tgisinternal;
insert into _t(step, ok, detail)
select 'invoices triggers: count', true, count(*)::text
  from pg_trigger tg where tg.tgrelid = 'public.invoices'::regclass and not tg.tgisinternal;

-- 3) targets before the fix
insert into _t(step, ok, detail)
select 'pre: targets Oct/Nov/Dec = expected',
       count(*) filter (where to_char(primary_date,'YYYY-MM') = '2026-10') = (select exp_oct_t from _cfg)
   and count(*) filter (where to_char(primary_date,'YYYY-MM') = '2026-11') = (select exp_nov_t from _cfg)
   and count(*) filter (where to_char(primary_date,'YYYY-MM') = '2026-12') = (select exp_dec_t from _cfg)
   and count(*) = (select exp_targets from _cfg) and count(distinct invoice_id) = (select exp_targets from _cfg),
       'Oct ' || count(*) filter (where to_char(primary_date,'YYYY-MM') = '2026-10') ||
       ' Nov ' || count(*) filter (where to_char(primary_date,'YYYY-MM') = '2026-11') ||
       ' Dec ' || count(*) filter (where to_char(primary_date,'YYYY-MM') = '2026-12') ||
       ' total ' || count(*) || ' invoices ' || count(distinct invoice_id)
  from _pre_tgt;

-- ======================= the real FIX A (verbatim from 2026-12-05_A_backkeyed_dates.sql) =======================

-- 1) backup schema: not exposed to the API roles
create schema if not exists slc_backup;
revoke all on schema slc_backup from public, anon, authenticated;
create table if not exists slc_backup.fix_20261205_dates (
  tenant_id    uuid not null,
  tbl          text not null check (tbl in ('payments', 'invoices')),
  id           uuid not null,
  order_id     uuid,
  receipt_no   text,
  payment_date date,
  issue_date   date,
  due_date     date,
  paid_date    date,
  new_date     date not null,
  backed_up_at timestamptz not null default now(),
  primary key (tbl, id)
);
revoke all on slc_backup.fix_20261205_dates from public, anon, authenticated;

-- 2) guards + targets
do $fixA$
declare
  v_tid  constant uuid := '299d7a89-abe9-45bf-9368-b0a91d96b8cc';
  v_exp  constant int  := 71;   -- payments (= invoices) from the preview
  v_lock text;
  v_n int; v_ni int; v_up int; v_ui int;
begin
  select t.config->>'books_lock_date' into v_lock from public.tenants t where t.id = v_tid;
  if v_lock is not null and v_lock::date >= date '2026-10-31' then
    raise exception 'Books locked through % for this tenant: fix A not applied', v_lock;
  end if;
  if exists (select 1 from slc_backup.fix_20261205_dates where tenant_id = v_tid) then
    raise exception 'Fix A already applied (backup rows exist)';
  end if;

  create temp table _fix_tgt on commit drop as
  select p.id as payment_id, i.id as invoice_id, o.id as order_id, o.receipt_no, o.primary_date
    from public.payments p
    join public.payment_allocations pa on pa.payment_id = p.id and pa.tenant_id = v_tid
    join public.invoices i on i.id = pa.invoice_id and i.tenant_id = v_tid
    join public.slc_orders o on o.invoice_id = i.id and o.tenant_id = v_tid and o.deleted_at is null
   where p.tenant_id = v_tid
     and (to_jsonb(p)->>'deleted_at') is null
     and (o.created_at at time zone 'Asia/Kuala_Lumpur')::date > o.primary_date
     and p.payment_date > o.primary_date
     and not exists (select 1 from public.slc_payment_proofs pp where pp.order_id = o.id);

  select count(*), count(distinct invoice_id) into v_n, v_ni from _fix_tgt;
  if v_n <> v_exp or v_ni <> v_exp then
    raise exception 'Expected % payments / % invoices, found % / % — re-run the preview first', v_exp, v_exp, v_n, v_ni;
  end if;

  -- 3) backup old values
  insert into slc_backup.fix_20261205_dates (tenant_id, tbl, id, order_id, receipt_no, payment_date, new_date)
  select v_tid, 'payments', p.id, t.order_id, t.receipt_no, p.payment_date, t.primary_date
    from _fix_tgt t join public.payments p on p.id = t.payment_id;
  insert into slc_backup.fix_20261205_dates (tenant_id, tbl, id, order_id, receipt_no, issue_date, due_date, paid_date, new_date)
  select v_tid, 'invoices', i.id, t.order_id, t.receipt_no, i.issue_date, i.due_date, i.paid_date, t.primary_date
    from _fix_tgt t join public.invoices i on i.id = t.invoice_id;

  -- 4) the fix
  update public.payments p set payment_date = t.primary_date
    from _fix_tgt t where p.id = t.payment_id and p.tenant_id = v_tid;
  get diagnostics v_up = row_count;
  update public.invoices i
     set issue_date = t.primary_date,
         due_date   = t.primary_date,
         paid_date  = case when i.paid_date is null then null else t.primary_date end
    from _fix_tgt t where i.id = t.invoice_id and i.tenant_id = v_tid;
  get diagnostics v_ui = row_count;
  if v_up <> v_exp or v_ui <> v_exp then
    raise exception 'Updated % payments / % invoices, expected %', v_up, v_ui, v_exp;
  end if;
end
$fixA$;

-- ======================= end of FIX A =======================

-- 4) after-fix dashboard-equivalent totals by month(payment_date)
insert into _t(step, ok, detail)
select 'after: ' || m || ' rows/sum',
       case m when '2026-10' then n = c.exp_oct_n and s = c.exp_oct_s
              when '2026-11' then n = c.exp_nov_n and s = c.exp_nov_s
              when '2026-12' then n = c.exp_dec_n and s = c.exp_dec_s end,
       n || ' rows · RM' || s
  from (select v.m, count(l.payment_id) n, coalesce(sum(l.amount), 0) s
          from (values ('2026-10'), ('2026-11'), ('2026-12')) v(m)
          left join _linked l on to_char(l.payment_date, 'YYYY-MM') = v.m group by v.m) x, _cfg c;

-- 5) exactly the targets changed, and only the intended columns
insert into _t(step, ok, detail)
select 'after: payments changed = targets only (payment_date only)',
       count(*) = (select exp_targets from _cfg)
         and count(*) filter (where s.id in (select payment_id from _pre_tgt)) = (select exp_targets from _cfg)
         and coalesce(bool_and((to_jsonb(p) - 'updated_at' - 'payment_date') = (s.j - 'payment_date')), false)
         and coalesce(bool_and(p.payment_date = t.primary_date), false),
       count(*) || ' changed'
  from _snap_p s join public.payments p on p.id = s.id left join _pre_tgt t on t.payment_id = p.id
 where (to_jsonb(p) - 'updated_at') is distinct from s.j;
insert into _t(step, ok, detail)
select 'after: invoices changed = targets only (issue/due/paid_date only)',
       count(*) = (select exp_targets from _cfg)
         and count(*) filter (where s.id in (select invoice_id from _pre_tgt)) = (select exp_targets from _cfg)
         and coalesce(bool_and((to_jsonb(i) - 'updated_at' - 'issue_date' - 'due_date' - 'paid_date') = (s.j - 'issue_date' - 'due_date' - 'paid_date')), false)
         and coalesce(bool_and(i.issue_date = t.primary_date and i.due_date = t.primary_date
                      and (i.paid_date is null or i.paid_date = t.primary_date)), false),
       count(*) || ' changed'
  from _snap_i s join public.invoices i on i.id = s.id left join _pre_tgt t on t.invoice_id = i.id
 where (to_jsonb(i) - 'updated_at') is distinct from s.j;
insert into _t(step, ok, detail)
select 'after: no row count change in payments / invoices',
       (select count(*) from public.payments) = (select count(*) from _snap_p)
   and (select count(*) from public.invoices) = (select count(*) from _snap_i), '';

-- 6) side effects: no journals / notifications / audit rows written by the UPDATEs
do $s2$
declare r record; v bigint;
begin
  for r in select name from _side loop
    execute format('select count(*) from public.%I', r.name) into v;
    update _side set n1 = v where name = r.name;
  end loop;
end $s2$;
insert into _t(step, ok, detail)
select 'side effects: ' || name || ' unchanged', n0 = n1, n0 || ' -> ' || n1 from _side;

-- 7) backup table: rows + not reachable by API roles
insert into _t(step, ok, detail)
select 'backup: payments + invoices rows = targets',
       count(*) filter (where tbl = 'payments') = (select exp_targets from _cfg) and count(*) filter (where tbl = 'invoices') = (select exp_targets from _cfg),
       count(*) filter (where tbl = 'payments') || ' / ' || count(*) filter (where tbl = 'invoices')
  from slc_backup.fix_20261205_dates b where b.tenant_id = (select tid from _cfg);
insert into _t(step, ok, detail)
select 'backup: schema slc_backup not usable by anon/authenticated',
       not has_schema_privilege('anon', 'slc_backup', 'USAGE') and not has_schema_privilege('authenticated', 'slc_backup', 'USAGE')
   and not has_table_privilege('anon', 'slc_backup.fix_20261205_dates', 'SELECT')
   and not has_table_privilege('authenticated', 'slc_backup.fix_20261205_dates', 'SELECT'), '';

-- 8) idempotency: preview selection now finds nothing
insert into _t(step, ok, detail)
select 'after: no back-keyed rows left', count(*) = 0, count(*)::text
  from _linked where (order_created at time zone 'Asia/Kuala_Lumpur')::date > primary_date and payment_date > primary_date and not has_proof;

-- ======================= the real ROLLBACK A (verbatim from 2026-12-05_A_ROLLBACK.sql) =======================
do $rbA$
declare
  v_tid constant uuid := '299d7a89-abe9-45bf-9368-b0a91d96b8cc';
  v_bp int; v_bi int; v_up int; v_ui int;
begin
  select count(*) filter (where tbl = 'payments'), count(*) filter (where tbl = 'invoices')
    into v_bp, v_bi from slc_backup.fix_20261205_dates where tenant_id = v_tid;
  if v_bp = 0 then raise exception 'No backup rows: nothing to roll back'; end if;

  update public.payments p set payment_date = b.payment_date
    from slc_backup.fix_20261205_dates b
   where b.tenant_id = v_tid and b.tbl = 'payments' and p.id = b.id and p.tenant_id = v_tid
     and p.payment_date = b.new_date;
  get diagnostics v_up = row_count;
  update public.invoices i
     set issue_date = b.issue_date, due_date = b.due_date, paid_date = b.paid_date
    from slc_backup.fix_20261205_dates b
   where b.tenant_id = v_tid and b.tbl = 'invoices' and i.id = b.id and i.tenant_id = v_tid
     and i.issue_date = b.new_date and i.due_date = b.new_date;
  get diagnostics v_ui = row_count;
  if v_up <> v_bp or v_ui <> v_bi then
    raise exception 'Restored % of % payments and % of % invoices — some rows changed since the fix; nothing rolled back', v_up, v_bp, v_ui, v_bi;
  end if;
end
$rbA$;
-- ======================= end of ROLLBACK A =======================

-- 9) rollback restores every row exactly
insert into _t(step, ok, detail)
select 'rollback: all payments back to snapshot', count(*) = 0, count(*) || ' differ'
  from _snap_p s join public.payments p on p.id = s.id where (to_jsonb(p) - 'updated_at') is distinct from s.j;
insert into _t(step, ok, detail)
select 'rollback: all invoices back to snapshot', count(*) = 0, count(*) || ' differ'
  from _snap_i s join public.invoices i on i.id = s.id where (to_jsonb(i) - 'updated_at') is distinct from s.j;

-- Show results as an error (SQL Editor shows only the last statement); the exception also forces the rollback.
DO $$ declare r text; begin
  select string_agg(n || '. ' || case when ok then 'PASS' else 'FAIL' end || ' — ' || step || coalesce(' (' || nullif(detail, '') || ')', ''), E'\n' order by n) into r from _t;
  raise exception E'TEST RESULTS (all rolled back):\n%', r;
end $$;
ROLLBACK;
