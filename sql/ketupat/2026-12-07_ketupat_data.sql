-- Ketupat Palas Frozen (v93) data: category SLC-FROZEN, products SLC-ITEM-08/09, 2 menu items + category in slc_settings.payload.
-- Apply AFTER 2026-12-07_addons_rpc.sql and after client v93 is live. Idempotent.

-- 1) backups (postgres only; first run only)
do $b$
begin
  if to_regclass('slc_backup.settings_20261207_ketupat') is null then
    create table slc_backup.settings_20261207_ketupat as
      select * from public.slc_settings where tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc';
  end if;
  if to_regclass('slc_backup.products_20261207_ketupat') is null then
    create table slc_backup.products_20261207_ketupat as
      select * from public.products where tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc';
  end if;
  if to_regclass('slc_backup.product_categories_20261207_ketupat') is null then
    create table slc_backup.product_categories_20261207_ketupat as
      select * from public.product_categories where tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc';
  end if;
end;
$b$;
revoke all on slc_backup.settings_20261207_ketupat, slc_backup.products_20261207_ketupat,
  slc_backup.product_categories_20261207_ketupat from public, anon, authenticated;

-- 2) category
insert into public.product_categories (tenant_id, code, name_en, name_bm, description, is_active)
select '299d7a89-abe9-45bf-9368-b0a91d96b8cc', 'SLC-FROZEN', 'Frozen Ketupat Palas', 'Ketupat Palas Frozen', 'Ketupat palas frozen 1 kg / pek', true
where not exists (select 1 from public.product_categories
  where tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and code = 'SLC-FROZEN' and deleted_at is null);

-- 3) products (server price source)
insert into public.products (tenant_id, category_id, code, name_en, name_bm, description, product_type, unit,
  unit_cost, unit_price, min_price, tax_code, tax_rate, track_inventory, is_active, is_pos_item, is_purchasable, is_sellable, category)
select '299d7a89-abe9-45bf-9368-b0a91d96b8cc',
  (select id from public.product_categories where tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and code = 'SLC-FROZEN' and deleted_at is null limit 1),
  v.code, v.name_en, v.name_bm, '1 kg / pek', 'product', 'pcs', 0, v.price, v.price, 'SST', 0, false, true, true, false, true, 'frozen'
from (values
  ('SLC-ITEM-08', 'Plain Ketupat (1 kg)', 'Ketupat Biasa (1 kg)', 26.00::numeric),
  ('SLC-ITEM-09', 'Black Glutinous Rice Ketupat (1 kg)', 'Ketupat Pulut Hitam (1 kg)', 30.00::numeric)
) v(code, name_en, name_bm, price)
where not exists (select 1 from public.products p
  where p.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and p.code = v.code and p.deleted_at is null);

-- 4) settings payload: menu items after Lauk / before Tambahan; category frozen before tambahan
create or replace function pg_temp.slc_data_menu() returns void language plpgsql as $m$
declare
  T constant uuid := '299d7a89-abe9-45bf-9368-b0a91d96b8cc';
  v_p jsonb;
  v_menu jsonb;
  v_cats jsonb;
  v_new jsonb := '[]'::jsonb;
  v_pos int;
  v_id int;
  v_addons constant jsonb := '[{"key":"kukus","name":"Siap kukus","nameEn":"Steamed (ready to eat)","price":5}]';
begin
  select payload into v_p from public.slc_settings where tenant_id = T for update;
  v_menu := coalesce(v_p->'menu', '[]'::jsonb);
  v_cats := coalesce(v_p->'categories', '[]'::jsonb);
  select coalesce(max((e->>'id')::int), 0) into v_id
    from jsonb_array_elements(v_menu) e where (e->>'id') ~ '^\d+$';

  if not exists (select 1 from jsonb_array_elements(v_menu) e where e->>'code' = 'SLC-ITEM-08') then
    v_id := v_id + 1;
    v_new := v_new || jsonb_build_array(jsonb_build_object(
      'id', v_id, 'code', 'SLC-ITEM-08', 'name', 'Ketupat Biasa (1 kg)', 'nameEn', 'Plain Ketupat (1 kg)',
      'price', 26, 'emoji', '🍙', 'category', 'frozen', 'protein', 'lain',
      'desc', '1 kg / pek', 'descEn', '1 kg / pack',
      'hasNB', false, 'hasCook', false, 'hasSayur', false, 'addons', v_addons));
  end if;
  if not exists (select 1 from jsonb_array_elements(v_menu) e where e->>'code' = 'SLC-ITEM-09') then
    v_id := v_id + 1;
    v_new := v_new || jsonb_build_array(jsonb_build_object(
      'id', v_id, 'code', 'SLC-ITEM-09', 'name', 'Ketupat Pulut Hitam (1 kg)', 'nameEn', 'Black Glutinous Rice Ketupat (1 kg)',
      'price', 30, 'emoji', '🍙', 'category', 'frozen', 'protein', 'lain',
      'desc', '1 kg / pek', 'descEn', '1 kg / pack',
      'hasNB', false, 'hasCook', false, 'hasSayur', false, 'addons', v_addons));
  end if;

  if jsonb_array_length(v_new) > 0 then
    select coalesce(min(ord) - 1, jsonb_array_length(v_menu)) into v_pos
      from jsonb_array_elements(v_menu) with ordinality t(e, ord) where e->>'category' = 'tambahan';
    select coalesce(jsonb_agg(e order by ord) filter (where ord <= v_pos), '[]'::jsonb)
           || v_new
           || coalesce(jsonb_agg(e order by ord) filter (where ord > v_pos), '[]'::jsonb)
      into v_menu
      from jsonb_array_elements(v_menu) with ordinality t(e, ord);
  end if;

  if not exists (select 1 from jsonb_array_elements(v_cats) c where c->>'id' = 'frozen') then
    select coalesce(min(ord) - 1, jsonb_array_length(v_cats)) into v_pos
      from jsonb_array_elements(v_cats) with ordinality t(c, ord) where c->>'id' = 'tambahan';
    select coalesce(jsonb_agg(c order by ord) filter (where ord <= v_pos), '[]'::jsonb)
           || jsonb_build_array(jsonb_build_object('id', 'frozen', 'name', 'Ketupat Palas Frozen', 'emoji', '🍙'))
           || coalesce(jsonb_agg(c order by ord) filter (where ord > v_pos), '[]'::jsonb)
      into v_cats
      from jsonb_array_elements(v_cats) with ordinality t(c, ord);
  end if;

  update public.slc_settings
    set payload = jsonb_set(jsonb_set(v_p, '{menu}', v_menu), '{categories}', v_cats), updated_at = now()
    where tenant_id = T;
end;
$m$;
select pg_temp.slc_data_menu();

-- verify
select (select string_agg(e->>'code' || ':' || (e->>'category'), ' , ' order by ord)
          from public.slc_settings s, jsonb_array_elements(s.payload->'menu') with ordinality t(e, ord)
          where s.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc') as menu_order,
       (select string_agg(c->>'id', ',' order by ord)
          from public.slc_settings s, jsonb_array_elements(s.payload->'categories') with ordinality t(c, ord)
          where s.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc') as categories,
       (select string_agg(code || '=' || unit_price || '/' || name_en, ' ; ' order by code) from public.products
          where tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and code in ('SLC-ITEM-08', 'SLC-ITEM-09') and deleted_at is null) as products;
