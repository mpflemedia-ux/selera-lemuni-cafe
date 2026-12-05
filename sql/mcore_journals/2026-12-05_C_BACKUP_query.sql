-- FIX C — backup BEFORE applying 2026-12-05_C_slc_journals.sql (read only). Run, then "Download CSV" and keep the file.
select 'function ' || p.oid::regprocedure::text as item, md5(pg_get_functiondef(p.oid)) as md5,
       coalesce(array_to_string(p.proacl, ','), '(default)') as grants, pg_get_functiondef(p.oid) as def
  from pg_proc p where p.oid = 'public.slc_owner_confirm_payment(uuid,numeric,text,date)'::regprocedure
union all
select 'trigger ' || tg.tgname, md5(pg_get_triggerdef(tg.oid)), tg.tgenabled::text, pg_get_triggerdef(tg.oid)
  from pg_trigger tg where tg.tgrelid = 'public.journal_entries'::regclass and not tg.tgisinternal
union all
select 'mapping ' || d.mapping_key, null, to_jsonb(ca)->>'code', d.account_id::text
  from public.default_account_mappings d left join public.chart_of_accounts ca on ca.id = d.account_id
 where d.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc'
union all
select 'slc journals (expected 0)', null, count(*)::text, null from public.journal_entries where tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc'
order by 1;
