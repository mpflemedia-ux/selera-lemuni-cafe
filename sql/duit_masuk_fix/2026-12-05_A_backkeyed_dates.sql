-- Selera Lemuni Cafe — FIX A: correct payment/invoice dates of BACK-KEYED owner orders.
-- STATUS: NOT APPLIED. Apply only after the owner replies "OK SQL".
-- Back-keyed = SLC order created (KL date) after its primary_date, payment_date after primary_date, no payment proof.
-- For those rows: payments.payment_date = primary_date; invoices.issue_date = due_date = primary_date;
-- invoices.paid_date = primary_date (only where paid_date is set). Old values are kept in slc_backup.fix_20261205_dates.
-- Expected (preview 05/12/2026 00:22): 71 payments + 71 invoices (Oct 2 · Nov 61 · Dec 8). Aborts if the count differs.
-- Aborts if tenants.config->>'books_lock_date' >= 2026-10-31 (never bypass a books lock).
BEGIN;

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

COMMIT;
