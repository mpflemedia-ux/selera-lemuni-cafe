-- Rollback of 2026-12-07_addons_rpc.sql: restore the backed-up definitions (grants are kept by CREATE OR REPLACE).
-- Run only if the add-on pricing must be removed. Ketupat menu items with add-ons would then be priced at base price.
do $do$
declare r record;
begin
  for r in select proname, md5, def from slc_backup.fn_defs_20261207_ketupat loop
    if md5(r.def) <> r.md5 then raise exception 'backup corrupt for %', r.proname; end if;
    execute r.def;
  end loop;
end;
$do$;
drop function if exists public._slc_line_addons(jsonb, text, jsonb);
select p.proname, md5(pg_get_functiondef(p.oid)) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.proname in ('slc_submit_order', 'slc_owner_update_items') order by 1;
