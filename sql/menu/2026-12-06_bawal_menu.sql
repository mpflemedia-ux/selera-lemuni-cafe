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
