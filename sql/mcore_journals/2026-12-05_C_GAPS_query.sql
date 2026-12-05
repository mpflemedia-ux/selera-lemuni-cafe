-- FIX C — SLC journal GAPS (read only): SLC payments / expenses with no active M-CORE journal, and why.
-- Run any time (after the backfill, or when M-CORE P&L and the SLC app differ). Empty = fully posted.
with t as (select '299d7a89-abe9-45bf-9368-b0a91d96b8cc'::uuid as tid),
pay as (
  select p.id, p.ref_no, p.payment_date as d, p.amount, o.receipt_no,
         least(greatest(x.cum, x.fc), x.fc + x.dc) - least(greatest(x.cum - p.amount, x.fc), x.fc + x.dc) as fee
    from (select p2.id, coalesce(i2.subtotal, 0) fc, coalesce(o2.delivery_fee, 0) dc,
                 sum(p2.amount) over (partition by i2.id order by p2.created_at, p2.id) cum
            from t join public.payments p2 on p2.tenant_id = t.tid and p2.deleted_at is null
            join public.payment_allocations pa2 on pa2.payment_id = p2.id and pa2.tenant_id = t.tid
            join public.invoices i2 on i2.id = pa2.invoice_id and i2.tenant_id = t.tid
            join public.slc_orders o2 on o2.invoice_id = i2.id and o2.tenant_id = t.tid and o2.deleted_at is null) x
    join public.payments p on p.id = x.id
    join public.payment_allocations pa on pa.payment_id = p.id
    join public.slc_orders o on o.invoice_id = pa.invoice_id),
gap as (
  select 'payment' as kind, pay.ref_no || ' · ' || coalesce(pay.receipt_no, '') as ref, pay.d as date, round(pay.amount - pay.fee, 2) as amount,
         case when public._slc_jnl_fy(t.tid, pay.d) is null then 'no fiscal year'
              when public._slc_jnl_locked(t.tid, pay.d) then 'books locked'
              else 'not posted (missing mapping or error): re-run backfill' end as reason
    from pay, t
   where round(pay.amount - pay.fee, 2) > 0 and public._slc_jnl_active(t.tid, 'pay:' || pay.id::text) is null
  union all
  select 'expense', coalesce(e.vendor, '') || ' · ' || coalesce(e.category, ''), e.expense_date, e.total,
         case when public._slc_jnl_fy(t.tid, e.expense_date) is null then 'no fiscal year (date outside FY)'
              when public._slc_jnl_locked(t.tid, e.expense_date) then 'books locked'
              else 'not posted (missing mapping or error): re-run backfill' end
    from public.slc_expenses e, t
   where e.tenant_id = t.tid and coalesce(e.total, 0) > 0 and public._slc_jnl_active(t.tid, 'exp:' || e.id::text) is null)
select * from gap order by kind, date;
-- Re-run the backfill (as postgres, SQL Editor) after fixing a gap:  select public._slc_journal_backfill('299d7a89-abe9-45bf-9368-b0a91d96b8cc');
