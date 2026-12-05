-- Selera Lemuni Cafe — M-CORE chart of accounts fix ROLLBACK (SLC tenant only).
-- Restores _slc_journal_sync_expense, removes mapping slc_exp_paid_from, moves SLC expense / reversal lines on 1100 back
-- to 1000 (incl. any posted after the fix), restores normal_balance, recomputes current_balance, drops the backups.
BEGIN;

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

-- 4) normal_balance back
update public.chart_of_accounts c set normal_balance = b.normal_balance
  from slc_backup.coa_20261205_accounts b where c.id = b.id and c.normal_balance is distinct from b.normal_balance;

-- 5) current_balance recomputed with the restored normal_balance (equals the backup when nothing was posted since)
update public.chart_of_accounts c
   set current_balance = x.bal
  from (select c2.id, coalesce(sum(case when c2.normal_balance = 'debit' then jl.debit_amt - jl.credit_amt
                                        else jl.credit_amt - jl.debit_amt end), 0) as bal
          from public.chart_of_accounts c2 left join public.journal_lines jl on jl.account_id = c2.id
         where c2.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' group by c2.id) x
 where c.id = x.id and c.current_balance is distinct from x.bal;

-- 6) backups dropped
drop table slc_backup.coa_20261205_lines;
drop table slc_backup.coa_20261205_accounts;
drop table slc_backup.coa_20261205_fn;

COMMIT;
