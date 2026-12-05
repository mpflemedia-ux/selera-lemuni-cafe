-- COA fix — BACKUP query (read only). Run BEFORE the migration, then "Download CSV" and keep the file.
-- (The migration itself also copies these rows into slc_backup.coa_20261205_* for the ROLLBACK.)
with t as (select '299d7a89-abe9-45bf-9368-b0a91d96b8cc'::uuid tid)
select 'account' as kind, c.id::text as id, c.code || ' ' || c.name_en as item,
       c.account_type || ' nb=' || c.normal_balance || ' cur=' || c.current_balance as detail
  from public.chart_of_accounts c, t where c.tenant_id = t.tid
union all
select 'line on 1000 (slc_expenses)', jl.id::text, je.ref_no || ' ' || to_char(je.entry_date, 'DD/MM/YYYY'),
       'account_id=' || jl.account_id || ' dr=' || jl.debit_amt || ' cr=' || jl.credit_amt || ' ' || jl.description
  from public.journal_lines jl join public.journal_entries je on je.id = jl.entry_id
  join public.chart_of_accounts ca on ca.id = jl.account_id, t
 where je.tenant_id = t.tid and je.source_table = 'slc_expenses' and ca.code = '1000'
union all
select 'mapping', d.mapping_key, ca.code, d.account_id::text
  from public.default_account_mappings d join public.chart_of_accounts ca on ca.id = d.account_id, t where d.tenant_id = t.tid
union all
select 'function', 'public._slc_journal_sync_expense(uuid,uuid)', md5(pg_get_functiondef('public._slc_journal_sync_expense(uuid,uuid)'::regprocedure)),
       pg_get_functiondef('public._slc_journal_sync_expense(uuid,uuid)'::regprocedure)
order by 1, 3;
