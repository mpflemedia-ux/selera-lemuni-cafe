-- ROLLBACK for FIX A: restores payment/invoice dates from slc_backup.fix_20261205_dates (by id).
-- Only rows still holding the fixed value are restored; aborts if any row changed since the fix.
-- The backup table is kept (drop it manually later if wanted).
BEGIN;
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
COMMIT;
