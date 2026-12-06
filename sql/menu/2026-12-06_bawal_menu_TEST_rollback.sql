-- Menu Bawal — dry run: apply twice (idempotency) + checks + rollback + checks, in ONE transaction that always ends
-- in an exception => nothing is kept. Results come back as the error text.
BEGIN;
create temp table _t (n serial, step text, ok boolean, detail text) on commit drop;
create temp table _before on commit drop as
  select payload, (select count(*) from public.slc_menu_recipes where tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and deleted_at is null) as rcp
  from public.slc_settings where tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc';
-- Menu Bawal (SLC) — run AFTER v92 is live. Idempotent; safe to run twice.
-- 1) Backup slc_settings.payload -> slc_backup.settings_20261206_menu (postgres only, like the other slc_backup tables)
-- 2) Menu order by code: Bawal right under Tenggiri in Set + Lauk Sahaja; Tambahan unchanged
-- 3) SLC-ITEM-07 protein -> "ikan"; cookGroup "cookBawal" on SLC-ITEM-06 + SLC-ITEM-07; options.cookBawal (added only if missing)
-- 4) Stok: code 'bawal' on the existing "Ikan Bawal" row (same id); recipes ITEM-06 = 1 bawal + 1 oren, ITEM-07 = 1 bawal
-- Names, prices and public.products are NOT touched.

create table if not exists slc_backup.settings_20261206_menu (
  tenant_id uuid primary key,
  payload jsonb not null,
  settings_updated_at timestamptz,
  backed_up_at timestamptz not null default now()
);
revoke all on slc_backup.settings_20261206_menu from public;
revoke all on slc_backup.settings_20261206_menu from anon;
revoke all on slc_backup.settings_20261206_menu from authenticated;

insert into slc_backup.settings_20261206_menu (tenant_id, payload, settings_updated_at)
select tenant_id, payload, updated_at from public.slc_settings
where tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc'
on conflict (tenant_id) do nothing;

DO $menu$
declare
  t constant uuid := '299d7a89-abe9-45bf-9368-b0a91d96b8cc';
  ord constant text[] := array[
    'SLC-SET-01','SLC-SET-02','SLC-SET-03','SLC-ITEM-06','SLC-SET-04','SLC-SET-05','SLC-GRILL-01','SLC-GRILL-02','SLC-ITEM-05',
    'SLC-LAUK-01','SLC-LAUK-02','SLC-LAUK-03','SLC-ITEM-07','SLC-LAUK-05','SLC-ITEM-01',
    'SLC-ADD-01','SLC-ADD-02','SLC-ADD-03','SLC-ADD-04','SLC-ADD-05'];
  bawal constant jsonb := '{"label":"Cara masak","keys":["Bakar","Stim Halia","Stim Limau","Masak Halia","Masak Lada Hitam"],"defaults":"Bakar"}';
  cur jsonb; nm jsonb; n int; nd int;
begin
  if not exists (select 1 from slc_backup.settings_20261206_menu where tenant_id = t) then
    raise exception 'No backup row — stop';
  end if;
  select payload->'menu' into cur from public.slc_settings where tenant_id = t for update;
  select count(*), count(distinct m->>'code') into n, nd from jsonb_array_elements(cur) m;
  if n <> array_length(ord, 1) or nd <> n
     or exists (select 1 from jsonb_array_elements(cur) m where not ((m->>'code') = any (ord)))
  then
    raise exception 'Menu codes differ from the plan (n=%, distinct=%) — stop, nothing changed', n, nd;
  end if;
  select jsonb_agg(
           case when m->>'code' = 'SLC-ITEM-07' then m || '{"protein":"ikan","cookGroup":"cookBawal"}'::jsonb
                when m->>'code' = 'SLC-ITEM-06' then m || '{"cookGroup":"cookBawal"}'::jsonb
                else m end
           order by array_position(ord, m->>'code'))
    into nm from jsonb_array_elements(cur) m;
  update public.slc_settings s
     set payload = jsonb_set(
                     jsonb_set(s.payload, '{menu}', nm),
                     '{options}',
                     case when coalesce(s.payload->'options', '{}'::jsonb) ? 'cookBawal' then coalesce(s.payload->'options', '{}'::jsonb)
                          else coalesce(s.payload->'options', '{}'::jsonb) || jsonb_build_object('cookBawal', bawal) end),
         updated_at = now()
   where s.tenant_id = t;
end $menu$;

update public.slc_stock_items
   set code = 'bawal'
 where tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc'
   and id = '74fbcbfe-4b10-4f37-9e65-eacf29005a04'
   and deleted_at is null
   and code is distinct from 'bawal';

insert into public.slc_menu_recipes (tenant_id, rule_type, menu_code, item_id, qty)
select '299d7a89-abe9-45bf-9368-b0a91d96b8cc', 'menu', r.menu_code, i.id, 1
from (values ('SLC-ITEM-06', 'bawal'), ('SLC-ITEM-06', 'oren'), ('SLC-ITEM-07', 'bawal')) as r(menu_code, item_code)
join public.slc_stock_items i
  on i.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and i.code = r.item_code and i.deleted_at is null
where not exists (
  select 1 from public.slc_menu_recipes x
  where x.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and x.rule_type = 'menu'
    and x.menu_code = r.menu_code and x.item_id = i.id and x.deleted_at is null);
-- Menu Bawal (SLC) — run AFTER v92 is live. Idempotent; safe to run twice.
-- 1) Backup slc_settings.payload -> slc_backup.settings_20261206_menu (postgres only, like the other slc_backup tables)
-- 2) Menu order by code: Bawal right under Tenggiri in Set + Lauk Sahaja; Tambahan unchanged
-- 3) SLC-ITEM-07 protein -> "ikan"; cookGroup "cookBawal" on SLC-ITEM-06 + SLC-ITEM-07; options.cookBawal (added only if missing)
-- 4) Stok: code 'bawal' on the existing "Ikan Bawal" row (same id); recipes ITEM-06 = 1 bawal + 1 oren, ITEM-07 = 1 bawal
-- Names, prices and public.products are NOT touched.

create table if not exists slc_backup.settings_20261206_menu (
  tenant_id uuid primary key,
  payload jsonb not null,
  settings_updated_at timestamptz,
  backed_up_at timestamptz not null default now()
);
revoke all on slc_backup.settings_20261206_menu from public;
revoke all on slc_backup.settings_20261206_menu from anon;
revoke all on slc_backup.settings_20261206_menu from authenticated;

insert into slc_backup.settings_20261206_menu (tenant_id, payload, settings_updated_at)
select tenant_id, payload, updated_at from public.slc_settings
where tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc'
on conflict (tenant_id) do nothing;

DO $menu$
declare
  t constant uuid := '299d7a89-abe9-45bf-9368-b0a91d96b8cc';
  ord constant text[] := array[
    'SLC-SET-01','SLC-SET-02','SLC-SET-03','SLC-ITEM-06','SLC-SET-04','SLC-SET-05','SLC-GRILL-01','SLC-GRILL-02','SLC-ITEM-05',
    'SLC-LAUK-01','SLC-LAUK-02','SLC-LAUK-03','SLC-ITEM-07','SLC-LAUK-05','SLC-ITEM-01',
    'SLC-ADD-01','SLC-ADD-02','SLC-ADD-03','SLC-ADD-04','SLC-ADD-05'];
  bawal constant jsonb := '{"label":"Cara masak","keys":["Bakar","Stim Halia","Stim Limau","Masak Halia","Masak Lada Hitam"],"defaults":"Bakar"}';
  cur jsonb; nm jsonb; n int; nd int;
begin
  if not exists (select 1 from slc_backup.settings_20261206_menu where tenant_id = t) then
    raise exception 'No backup row — stop';
  end if;
  select payload->'menu' into cur from public.slc_settings where tenant_id = t for update;
  select count(*), count(distinct m->>'code') into n, nd from jsonb_array_elements(cur) m;
  if n <> array_length(ord, 1) or nd <> n
     or exists (select 1 from jsonb_array_elements(cur) m where not ((m->>'code') = any (ord)))
  then
    raise exception 'Menu codes differ from the plan (n=%, distinct=%) — stop, nothing changed', n, nd;
  end if;
  select jsonb_agg(
           case when m->>'code' = 'SLC-ITEM-07' then m || '{"protein":"ikan","cookGroup":"cookBawal"}'::jsonb
                when m->>'code' = 'SLC-ITEM-06' then m || '{"cookGroup":"cookBawal"}'::jsonb
                else m end
           order by array_position(ord, m->>'code'))
    into nm from jsonb_array_elements(cur) m;
  update public.slc_settings s
     set payload = jsonb_set(
                     jsonb_set(s.payload, '{menu}', nm),
                     '{options}',
                     case when coalesce(s.payload->'options', '{}'::jsonb) ? 'cookBawal' then coalesce(s.payload->'options', '{}'::jsonb)
                          else coalesce(s.payload->'options', '{}'::jsonb) || jsonb_build_object('cookBawal', bawal) end),
         updated_at = now()
   where s.tenant_id = t;
end $menu$;

update public.slc_stock_items
   set code = 'bawal'
 where tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc'
   and id = '74fbcbfe-4b10-4f37-9e65-eacf29005a04'
   and deleted_at is null
   and code is distinct from 'bawal';

insert into public.slc_menu_recipes (tenant_id, rule_type, menu_code, item_id, qty)
select '299d7a89-abe9-45bf-9368-b0a91d96b8cc', 'menu', r.menu_code, i.id, 1
from (values ('SLC-ITEM-06', 'bawal'), ('SLC-ITEM-06', 'oren'), ('SLC-ITEM-07', 'bawal')) as r(menu_code, item_code)
join public.slc_stock_items i
  on i.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and i.code = r.item_code and i.deleted_at is null
where not exists (
  select 1 from public.slc_menu_recipes x
  where x.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and x.rule_type = 'menu'
    and x.menu_code = r.menu_code and x.item_id = i.id and x.deleted_at is null);

DO $chk$
declare
  t constant uuid := '299d7a89-abe9-45bf-9368-b0a91d96b8cc';
  p jsonb; b jsonb; codes text; c int; x text;
begin
  select payload into p from public.slc_settings where tenant_id = t;
  select payload into b from _before;
  select string_agg(m->>'code', ',' order by o) into codes from jsonb_array_elements(p->'menu') with ordinality as q(m, o);
  insert into _t(step, ok, detail) values ('backup row = payload before', (select payload from slc_backup.settings_20261206_menu where tenant_id = t) = b, '');
  select count(*) into c from information_schema.role_table_grants where table_schema = 'slc_backup' and table_name = 'settings_20261206_menu' and grantee in ('PUBLIC','anon','authenticated');
  insert into _t(step, ok, detail) values ('backup: no grants for public/anon/authenticated', c = 0, c::text);
  insert into _t(step, ok, detail) values ('menu order', codes = 'SLC-SET-01,SLC-SET-02,SLC-SET-03,SLC-ITEM-06,SLC-SET-04,SLC-SET-05,SLC-GRILL-01,SLC-GRILL-02,SLC-ITEM-05,SLC-LAUK-01,SLC-LAUK-02,SLC-LAUK-03,SLC-ITEM-07,SLC-LAUK-05,SLC-ITEM-01,SLC-ADD-01,SLC-ADD-02,SLC-ADD-03,SLC-ADD-04,SLC-ADD-05', codes);
  insert into _t(step, ok, detail) values ('20 items, same set as before', jsonb_array_length(p->'menu') = 20
    and (select array_agg(m->>'code' order by m->>'code') from jsonb_array_elements(p->'menu') m) = (select array_agg(m->>'code' order by m->>'code') from jsonb_array_elements(b->'menu') m), '');
  select string_agg(m->>'code' || ':' || (m->>'protein') || ':' || coalesce(m->>'cookGroup','-') || ':' || (m->>'price') || ':' || (m->>'name'), ' | ') into x
    from jsonb_array_elements(p->'menu') m where m->>'code' in ('SLC-ITEM-06','SLC-ITEM-07');
  insert into _t(step, ok, detail) values ('ITEM-06/07 protein ikan + cookBawal, name/price unchanged',
    x = 'SLC-ITEM-06:ikan:cookBawal:20:Set Ikan Bawal Emas | SLC-ITEM-07:ikan:cookBawal:14:Ikan Bawal Emas', x);
  select count(*) into c from jsonb_array_elements(p->'menu') m, jsonb_array_elements(b->'menu') o
    where m->>'code' = o->>'code' and m->>'code' not in ('SLC-ITEM-06','SLC-ITEM-07') and m <> o;
  insert into _t(step, ok, detail) values ('other 18 items byte-identical', c = 0, c::text);
  insert into _t(step, ok, detail) values ('options.cookBawal', p->'options'->'cookBawal' = '{"label":"Cara masak","keys":["Bakar","Stim Halia","Stim Limau","Masak Halia","Masak Lada Hitam"],"defaults":"Bakar"}'::jsonb, (p->'options'->'cookBawal')::text);
  insert into _t(step, ok, detail) values ('other option groups unchanged', (p->'options') - 'cookBawal' = (b->'options'), '');
  insert into _t(step, ok, detail) values ('rest of payload unchanged', (p - 'menu' - 'options') = (b - 'menu' - 'options'), '');
  select string_agg(coalesce(code,'NULL') || '/' || name_bm || '/' || unit, ',') into x from public.slc_stock_items where id = '74fbcbfe-4b10-4f37-9e65-eacf29005a04';
  insert into _t(step, ok, detail) values ('stock row code bawal (same id)', x = 'bawal/Ikan Bawal/ekor', x);
  select count(*) into c from public.slc_stock_items where tenant_id = t and deleted_at is null;
  insert into _t(step, ok, detail) values ('still 10 stock items (no seed)', c = 10, c::text);
  select string_agg(r.menu_code || '=' || r.qty || ' ' || i.code, ', ' order by r.menu_code, i.code) into x
    from public.slc_menu_recipes r join public.slc_stock_items i on i.id = r.item_id
    where r.tenant_id = t and r.menu_code in ('SLC-ITEM-06','SLC-ITEM-07') and r.deleted_at is null;
  insert into _t(step, ok, detail) values ('recipes (no duplicates after 2 runs)', x = 'SLC-ITEM-06=1 bawal, SLC-ITEM-06=1 oren, SLC-ITEM-07=1 bawal', x);
  select count(*) into c from public.slc_menu_recipes where tenant_id = t and deleted_at is null;
  insert into _t(step, ok, detail) values ('recipes total +3', c = (select rcp from _before) + 3, c::text);
  select count(*) into c from public.products where tenant_id = t and code in ('SLC-ITEM-06','SLC-ITEM-07') and unit_price in (20, 14) and is_active;
  insert into _t(step, ok, detail) values ('products untouched (RM 20 / RM 14, active)', c = 2, c::text);
end $chk$;
-- Menu Bawal (SLC) — rollback: restore slc_settings.payload from the backup, clear the stock code, soft-delete the 3 recipes.
-- No hard delete. The backup table stays (postgres only).
update public.slc_settings s
   set payload = b.payload, updated_at = now()
  from slc_backup.settings_20261206_menu b
 where s.tenant_id = b.tenant_id and s.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc';
update public.slc_menu_recipes
   set deleted_at = now()
 where tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and rule_type = 'menu'
   and menu_code in ('SLC-ITEM-06', 'SLC-ITEM-07') and deleted_at is null;
update public.slc_stock_items
   set code = null
 where tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and id = '74fbcbfe-4b10-4f37-9e65-eacf29005a04' and code = 'bawal';

DO $fin$
declare r text; t constant uuid := '299d7a89-abe9-45bf-9368-b0a91d96b8cc';
begin
  insert into _t(step, ok, detail) values ('rollback restores payload', (select payload from public.slc_settings where tenant_id = t) = (select payload from _before), '');
  insert into _t(step, ok, detail) values ('rollback: recipes back to before', (select count(*) from public.slc_menu_recipes where tenant_id = t and deleted_at is null) = (select rcp from _before), '');
  insert into _t(step, ok, detail) values ('rollback: stock code null', (select code from public.slc_stock_items where id = '74fbcbfe-4b10-4f37-9e65-eacf29005a04') is null, '');
  select string_agg(n || '. ' || case when ok then 'PASS' else 'FAIL' end || ' ' || step || ' [' || coalesce(detail,'') || ']', E'\n' order by n) into r from _t;
  raise exception E'TEST RESULTS (all rolled back):\n%', r;
end $fin$;
ROLLBACK;
