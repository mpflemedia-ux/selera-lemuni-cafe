-- TEST ONLY: everything is rolled back by the final exception (run via MCP 2026-12-07: FAIL=0, 26 PASS).
-- Contents: addons_rpc x2 + ketupat_data x2 + numeric scenarios.
begin;
-- Ketupat Palas Frozen (v93): menu item add-ons priced on the SERVER.
-- unit = products.unit_price + sum(add-on price from slc_settings.payload.menu[code].addons)
-- Items without add-ons, and the package path, are priced exactly as before.
-- Idempotent: safe to run twice. Rollback: 2026-12-07_addons_rpc_ROLLBACK.sql

-- 1) backup of the live definitions (postgres only)
create schema if not exists slc_backup;
revoke all on schema slc_backup from public, anon, authenticated;
create table if not exists slc_backup.fn_defs_20261207_ketupat (
  proname text primary key, md5 text not null, def text not null, saved_at timestamptz not null default now()
);
revoke all on slc_backup.fn_defs_20261207_ketupat from public, anon, authenticated;
insert into slc_backup.fn_defs_20261207_ketupat (proname, md5, def)
select p.proname, md5(pg_get_functiondef(p.oid)), pg_get_functiondef(p.oid)
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.proname in ('slc_submit_order', 'slc_owner_update_items')
  and md5(pg_get_functiondef(p.oid)) in ('b0b4b0e6540820e7b9169c297aa06f1c', '64c86c6215745fabdaeaa9a863678332')
on conflict (proname) do nothing;

-- 2) helper: validates opts.addons against THAT item's addons and returns {n, price, label}
create or replace function public._slc_line_addons(p_menu jsonb, p_code text, p_opts jsonb)
returns jsonb
language plpgsql
stable
set search_path = public, pg_temp
as $f$
declare
  v_keys jsonb;
  v_mi jsonb;
  v_list jsonb;
  v_e jsonb;
  v_k text;
  v_ad jsonb;
  v_p numeric;
  v_sum numeric := 0;
  v_lbl text := '';
  v_seen text[] := '{}';
  v_n int := 0;
begin
  if p_opts is null or jsonb_typeof(p_opts) <> 'object' then
    return jsonb_build_object('n', 0, 'price', 0, 'label', '');
  end if;
  v_keys := p_opts->'addons';
  if v_keys is null or jsonb_typeof(v_keys) = 'null' then
    return jsonb_build_object('n', 0, 'price', 0, 'label', '');
  end if;
  if jsonb_typeof(v_keys) <> 'array' or jsonb_array_length(v_keys) > 5 then
    raise exception 'Invalid option';
  end if;
  if jsonb_array_length(v_keys) = 0 then
    return jsonb_build_object('n', 0, 'price', 0, 'label', '');
  end if;
  select m into v_mi
    from jsonb_array_elements(case when jsonb_typeof(p_menu) = 'array' then p_menu else '[]'::jsonb end) m
    where jsonb_typeof(m) = 'object' and m->>'code' = p_code
    limit 1;
  v_list := case when v_mi is not null and jsonb_typeof(v_mi->'addons') = 'array' then v_mi->'addons' else '[]'::jsonb end;
  for v_e in select value from jsonb_array_elements(v_keys)
  loop
    if jsonb_typeof(v_e) <> 'string' then raise exception 'Invalid option'; end if;
    v_k := v_e #>> '{}';
    if v_k is null or v_k = '' or v_k = any(v_seen) then raise exception 'Invalid option'; end if;
    v_seen := v_seen || v_k;
    v_ad := null;
    select a into v_ad from jsonb_array_elements(v_list) a
      where jsonb_typeof(a) = 'object' and a->>'key' = v_k
      limit 1;
    if v_ad is null then raise exception 'Invalid option'; end if;
    begin
      v_p := (v_ad->>'price')::numeric;
    exception when others then
      raise exception 'Invalid option';
    end;
    if v_p is null or v_p < 0 or v_p > 1000 then raise exception 'Invalid option'; end if;
    v_sum := v_sum + v_p;
    v_n := v_n + 1;
    v_lbl := v_lbl || ' · ' || coalesce(nullif(btrim(v_ad->>'name'), ''), v_k);
  end loop;
  return jsonb_build_object('n', v_n, 'price', round(v_sum, 2), 'label', v_lbl);
end;
$f$;
revoke all on function public._slc_line_addons(jsonb, text, jsonb) from public, anon, authenticated;

-- 3) minimal patch of both RPCs (exact anchors on the live text; guarded by md5)
create or replace function pg_temp.slc_rep(s text, a text, b text) returns text
language plpgsql as $f$
begin
  if (length(s) - length(replace(s, a, ''))) / greatest(length(a), 1) <> 1 then
    raise exception 'patch anchor not found exactly once: %', left(a, 80);
  end if;
  return replace(s, a, b);
end;
$f$;

create or replace function pg_temp.slc_patch() returns void language plpgsql as $do$
declare
  d text;
begin
  -- slc_submit_order
  d := pg_get_functiondef('public.slc_submit_order(text,jsonb)'::regprocedure);
  if position('_slc_line_addons' in d) > 0 then
    raise notice 'slc_submit_order already patched';
  elsif md5(d) <> 'b0b4b0e6540820e7b9169c297aa06f1c' then
    raise exception 'slc_submit_order changed since audit (md5 %), not patched', md5(d);
  else
    d := pg_temp.slc_rep(d, $a$  v_inv_date date;
begin$a$, $a$  v_inv_date date;
  v_add jsonb;
  v_unit numeric;
begin$a$);
    d := pg_temp.slc_rep(d, $a$      v_line := round(v_qty * coalesce(v_prod.unit_price, 0), 2);
      v_food_total := v_food_total + v_line;$a$, $a$      v_add := public._slc_line_addons(s.payload->'menu', v_prod.code, v_item->'opts');
      if (v_add->>'n')::int > 0 then
        v_unit := round(coalesce(v_prod.unit_price, 0) + (v_add->>'price')::numeric, 2);
      else
        v_unit := v_prod.unit_price;
      end if;
      v_line := round(v_qty * coalesce(v_unit, 0), 2);
      v_food_total := v_food_total + v_line;$a$);
    d := pg_temp.slc_rep(d, $a$'qty', v_qty, 'unit_price', v_prod.unit_price, 'line_total', v_line,$a$,
                            $a$'qty', v_qty, 'unit_price', v_unit, 'line_total', v_line,$a$);
    d := pg_temp.slc_rep(d, $a$        'note', nullif(v_item->>'note', '')
      ));$a$, $a$        'note', nullif(v_item->>'note', '')
      ) || case when (v_add->>'n')::int > 0
           then jsonb_build_object('description', coalesce(nullif(btrim(v_prod.name_bm), ''), v_prod.name_en) || (v_add->>'label'))
           else '{}'::jsonb end);$a$);
    d := pg_temp.slc_rep(d, $a$        v_item->>'code',
        v_item->>'name',$a$, $a$        v_item->>'code',
        coalesce(v_item->>'description', v_item->>'name'),$a$);
    execute d;
  end if;

  -- slc_owner_update_items
  d := pg_get_functiondef('public.slc_owner_update_items(uuid,jsonb)'::regprocedure);
  if position('_slc_line_addons' in d) > 0 then
    raise notice 'slc_owner_update_items already patched';
  elsif md5(d) <> '64c86c6215745fabdaeaa9a863678332' then
    raise exception 'slc_owner_update_items changed since audit (md5 %), not patched', md5(d);
  else
    d := pg_temp.slc_rep(d, $a$  v_line_no int := 0;
begin
  tid := public.slc_require_owner_tenant();$a$, $a$  v_line_no int := 0;
  v_menu jsonb;
  v_add jsonb;
  v_unit numeric;
begin
  tid := public.slc_require_owner_tenant();
  select payload->'menu' into v_menu from public.slc_settings where tenant_id = tid limit 1;$a$);
    d := pg_temp.slc_rep(d, $a$    v_line := round(v_qty * coalesce(v_prod.unit_price, 0), 2);
    v_food := v_food + v_line;$a$, $a$    v_add := public._slc_line_addons(v_menu, v_prod.code, v_item->'opts');
    if (v_add->>'n')::int > 0 then
      v_unit := round(coalesce(v_prod.unit_price, 0) + (v_add->>'price')::numeric, 2);
    else
      v_unit := v_prod.unit_price;
    end if;
    v_line := round(v_qty * coalesce(v_unit, 0), 2);
    v_food := v_food + v_line;$a$);
    d := pg_temp.slc_rep(d, $a$'qty', v_qty, 'unit_price', v_prod.unit_price, 'line_total', v_line,$a$,
                            $a$'qty', v_qty, 'unit_price', v_unit, 'line_total', v_line,$a$);
    d := pg_temp.slc_rep(d, $a$      'note', nullif(v_item->>'note', '')
    ));$a$, $a$      'note', nullif(v_item->>'note', '')
    ) || case when (v_add->>'n')::int > 0
         then jsonb_build_object('description', coalesce(nullif(btrim(v_prod.name_bm), ''), v_prod.name_en) || (v_add->>'label'))
         else '{}'::jsonb end);$a$);
    d := pg_temp.slc_rep(d, $a$      v_item->>'code',
      v_item->>'name',$a$, $a$      v_item->>'code',
      coalesce(v_item->>'description', v_item->>'name'),$a$);
    execute d;
  end if;
end;
$do$;
select pg_temp.slc_patch();

-- verify
select p.proname, md5(pg_get_functiondef(p.oid)) as md5_now,
       position('_slc_line_addons' in pg_get_functiondef(p.oid)) > 0 as patched,
       (select count(*) from slc_backup.fn_defs_20261207_ketupat b where b.proname = p.proname) as backed_up
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.proname in ('slc_submit_order', 'slc_owner_update_items')
order by 1;
-- Ketupat Palas Frozen (v93): menu item add-ons priced on the SERVER.
-- unit = products.unit_price + sum(add-on price from slc_settings.payload.menu[code].addons)
-- Items without add-ons, and the package path, are priced exactly as before.
-- Idempotent: safe to run twice. Rollback: 2026-12-07_addons_rpc_ROLLBACK.sql

-- 1) backup of the live definitions (postgres only)
create schema if not exists slc_backup;
revoke all on schema slc_backup from public, anon, authenticated;
create table if not exists slc_backup.fn_defs_20261207_ketupat (
  proname text primary key, md5 text not null, def text not null, saved_at timestamptz not null default now()
);
revoke all on slc_backup.fn_defs_20261207_ketupat from public, anon, authenticated;
insert into slc_backup.fn_defs_20261207_ketupat (proname, md5, def)
select p.proname, md5(pg_get_functiondef(p.oid)), pg_get_functiondef(p.oid)
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.proname in ('slc_submit_order', 'slc_owner_update_items')
  and md5(pg_get_functiondef(p.oid)) in ('b0b4b0e6540820e7b9169c297aa06f1c', '64c86c6215745fabdaeaa9a863678332')
on conflict (proname) do nothing;

-- 2) helper: validates opts.addons against THAT item's addons and returns {n, price, label}
create or replace function public._slc_line_addons(p_menu jsonb, p_code text, p_opts jsonb)
returns jsonb
language plpgsql
stable
set search_path = public, pg_temp
as $f$
declare
  v_keys jsonb;
  v_mi jsonb;
  v_list jsonb;
  v_e jsonb;
  v_k text;
  v_ad jsonb;
  v_p numeric;
  v_sum numeric := 0;
  v_lbl text := '';
  v_seen text[] := '{}';
  v_n int := 0;
begin
  if p_opts is null or jsonb_typeof(p_opts) <> 'object' then
    return jsonb_build_object('n', 0, 'price', 0, 'label', '');
  end if;
  v_keys := p_opts->'addons';
  if v_keys is null or jsonb_typeof(v_keys) = 'null' then
    return jsonb_build_object('n', 0, 'price', 0, 'label', '');
  end if;
  if jsonb_typeof(v_keys) <> 'array' or jsonb_array_length(v_keys) > 5 then
    raise exception 'Invalid option';
  end if;
  if jsonb_array_length(v_keys) = 0 then
    return jsonb_build_object('n', 0, 'price', 0, 'label', '');
  end if;
  select m into v_mi
    from jsonb_array_elements(case when jsonb_typeof(p_menu) = 'array' then p_menu else '[]'::jsonb end) m
    where jsonb_typeof(m) = 'object' and m->>'code' = p_code
    limit 1;
  v_list := case when v_mi is not null and jsonb_typeof(v_mi->'addons') = 'array' then v_mi->'addons' else '[]'::jsonb end;
  for v_e in select value from jsonb_array_elements(v_keys)
  loop
    if jsonb_typeof(v_e) <> 'string' then raise exception 'Invalid option'; end if;
    v_k := v_e #>> '{}';
    if v_k is null or v_k = '' or v_k = any(v_seen) then raise exception 'Invalid option'; end if;
    v_seen := v_seen || v_k;
    v_ad := null;
    select a into v_ad from jsonb_array_elements(v_list) a
      where jsonb_typeof(a) = 'object' and a->>'key' = v_k
      limit 1;
    if v_ad is null then raise exception 'Invalid option'; end if;
    begin
      v_p := (v_ad->>'price')::numeric;
    exception when others then
      raise exception 'Invalid option';
    end;
    if v_p is null or v_p < 0 or v_p > 1000 then raise exception 'Invalid option'; end if;
    v_sum := v_sum + v_p;
    v_n := v_n + 1;
    v_lbl := v_lbl || ' · ' || coalesce(nullif(btrim(v_ad->>'name'), ''), v_k);
  end loop;
  return jsonb_build_object('n', v_n, 'price', round(v_sum, 2), 'label', v_lbl);
end;
$f$;
revoke all on function public._slc_line_addons(jsonb, text, jsonb) from public, anon, authenticated;

-- 3) minimal patch of both RPCs (exact anchors on the live text; guarded by md5)
create or replace function pg_temp.slc_rep(s text, a text, b text) returns text
language plpgsql as $f$
begin
  if (length(s) - length(replace(s, a, ''))) / greatest(length(a), 1) <> 1 then
    raise exception 'patch anchor not found exactly once: %', left(a, 80);
  end if;
  return replace(s, a, b);
end;
$f$;

create or replace function pg_temp.slc_patch() returns void language plpgsql as $do$
declare
  d text;
begin
  -- slc_submit_order
  d := pg_get_functiondef('public.slc_submit_order(text,jsonb)'::regprocedure);
  if position('_slc_line_addons' in d) > 0 then
    raise notice 'slc_submit_order already patched';
  elsif md5(d) <> 'b0b4b0e6540820e7b9169c297aa06f1c' then
    raise exception 'slc_submit_order changed since audit (md5 %), not patched', md5(d);
  else
    d := pg_temp.slc_rep(d, $a$  v_inv_date date;
begin$a$, $a$  v_inv_date date;
  v_add jsonb;
  v_unit numeric;
begin$a$);
    d := pg_temp.slc_rep(d, $a$      v_line := round(v_qty * coalesce(v_prod.unit_price, 0), 2);
      v_food_total := v_food_total + v_line;$a$, $a$      v_add := public._slc_line_addons(s.payload->'menu', v_prod.code, v_item->'opts');
      if (v_add->>'n')::int > 0 then
        v_unit := round(coalesce(v_prod.unit_price, 0) + (v_add->>'price')::numeric, 2);
      else
        v_unit := v_prod.unit_price;
      end if;
      v_line := round(v_qty * coalesce(v_unit, 0), 2);
      v_food_total := v_food_total + v_line;$a$);
    d := pg_temp.slc_rep(d, $a$'qty', v_qty, 'unit_price', v_prod.unit_price, 'line_total', v_line,$a$,
                            $a$'qty', v_qty, 'unit_price', v_unit, 'line_total', v_line,$a$);
    d := pg_temp.slc_rep(d, $a$        'note', nullif(v_item->>'note', '')
      ));$a$, $a$        'note', nullif(v_item->>'note', '')
      ) || case when (v_add->>'n')::int > 0
           then jsonb_build_object('description', coalesce(nullif(btrim(v_prod.name_bm), ''), v_prod.name_en) || (v_add->>'label'))
           else '{}'::jsonb end);$a$);
    d := pg_temp.slc_rep(d, $a$        v_item->>'code',
        v_item->>'name',$a$, $a$        v_item->>'code',
        coalesce(v_item->>'description', v_item->>'name'),$a$);
    execute d;
  end if;

  -- slc_owner_update_items
  d := pg_get_functiondef('public.slc_owner_update_items(uuid,jsonb)'::regprocedure);
  if position('_slc_line_addons' in d) > 0 then
    raise notice 'slc_owner_update_items already patched';
  elsif md5(d) <> '64c86c6215745fabdaeaa9a863678332' then
    raise exception 'slc_owner_update_items changed since audit (md5 %), not patched', md5(d);
  else
    d := pg_temp.slc_rep(d, $a$  v_line_no int := 0;
begin
  tid := public.slc_require_owner_tenant();$a$, $a$  v_line_no int := 0;
  v_menu jsonb;
  v_add jsonb;
  v_unit numeric;
begin
  tid := public.slc_require_owner_tenant();
  select payload->'menu' into v_menu from public.slc_settings where tenant_id = tid limit 1;$a$);
    d := pg_temp.slc_rep(d, $a$    v_line := round(v_qty * coalesce(v_prod.unit_price, 0), 2);
    v_food := v_food + v_line;$a$, $a$    v_add := public._slc_line_addons(v_menu, v_prod.code, v_item->'opts');
    if (v_add->>'n')::int > 0 then
      v_unit := round(coalesce(v_prod.unit_price, 0) + (v_add->>'price')::numeric, 2);
    else
      v_unit := v_prod.unit_price;
    end if;
    v_line := round(v_qty * coalesce(v_unit, 0), 2);
    v_food := v_food + v_line;$a$);
    d := pg_temp.slc_rep(d, $a$'qty', v_qty, 'unit_price', v_prod.unit_price, 'line_total', v_line,$a$,
                            $a$'qty', v_qty, 'unit_price', v_unit, 'line_total', v_line,$a$);
    d := pg_temp.slc_rep(d, $a$      'note', nullif(v_item->>'note', '')
    ));$a$, $a$      'note', nullif(v_item->>'note', '')
    ) || case when (v_add->>'n')::int > 0
         then jsonb_build_object('description', coalesce(nullif(btrim(v_prod.name_bm), ''), v_prod.name_en) || (v_add->>'label'))
         else '{}'::jsonb end);$a$);
    d := pg_temp.slc_rep(d, $a$      v_item->>'code',
      v_item->>'name',$a$, $a$      v_item->>'code',
      coalesce(v_item->>'description', v_item->>'name'),$a$);
    execute d;
  end if;
end;
$do$;
select pg_temp.slc_patch();

-- verify
select p.proname, md5(pg_get_functiondef(p.oid)) as md5_now,
       position('_slc_line_addons' in pg_get_functiondef(p.oid)) > 0 as patched,
       (select count(*) from slc_backup.fn_defs_20261207_ketupat b where b.proname = p.proname) as backed_up
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.proname in ('slc_submit_order', 'slc_owner_update_items')
order by 1;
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
-- ===== scenarios (inside the TEST transaction) =====
create temp table _t (k text primary key, got text, exp text, pass boolean);
create or replace function pg_temp.chk(k text, got text, exp text) returns void language sql as
$f$ insert into _t values (k, coalesce(got, '<null>'), exp, coalesce(got, '<null>') = exp)
    on conflict (k) do update set got = excluded.got, exp = excluded.exp, pass = excluded.pass; $f$;

insert into _t select '00 menu/cats/products x2 idempotent',
  (select count(*) from public.slc_settings s, jsonb_array_elements(s.payload->'menu') e where s.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and e->>'category' = 'frozen')
  || '/' || (select count(*) from public.slc_settings s, jsonb_array_elements(s.payload->'categories') c where s.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and c->>'id' = 'frozen')
  || '/' || (select count(*) from public.products where tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and code in ('SLC-ITEM-08','SLC-ITEM-09') and deleted_at is null)
  || '/' || (select count(*) from public.product_categories where tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and code = 'SLC-FROZEN' and deleted_at is null),
  '2/1/2/1', null;
update _t set pass = (got = exp);

do $t$
declare
  T constant uuid := '299d7a89-abe9-45bf-9368-b0a91d96b8cc';
  claims constant text := json_build_object('sub', '8e4986b1-82e4-4d16-99b7-1c1a7e5a4fc0', 'role', 'authenticated')::text;
  tok text; d date; r jsonb; o0 uuid; o1 uuid; o2 uuid; i0 uuid; i1 uuid; i2 uuid;
  n int; b_sub int; b_pay int; k_sub int; k_pay int;
  sales uuid; inv_sum_before numeric; inv_sum_after numeric; e text; x text;
  frozen jsonb := '{"addons":[]}'; kukus jsonb := '{"addons":["kukus"]}';
begin
  select public_token into tok from public.slc_settings where tenant_id = T;
  select g::date into d from generate_series(public.slc_today_my() + 1, public.slc_today_my() + 30, interval '1 day') g
    where public.slc_is_orderable_date(g::date, (select payload from public.slc_settings where tenant_id = T)) order by g limit 1;
  sales := public._slc_jnl_acct(T, 'sales_revenue', 'sales_revenue');
  select coalesce(sum(subtotal), 0) into inv_sum_before from public.invoices where tenant_id = T;

  -- baseline: normal order full flow
  select count(*) into n from public.notifications where tenant_id = T;
  r := public.slc_submit_order(tok, jsonb_build_object('name', 'Ujian Biasa', 'phone', '0109990001', 'type', 'delivery',
        'address', 'Alamat ujian satu', 'mode', 'set', 'date', d, 'notes', 'TEST-KTP-0',
        'items', jsonb_build_array(jsonb_build_object('code', 'SLC-SET-01', 'qty', 1, 'opts', '{}'::jsonb))));
  o0 := (r->>'order_id')::uuid; i0 := (r->>'invoice_id')::uuid;
  select count(*) - n into b_sub from public.notifications where tenant_id = T;

  -- ketupat order: 1 frozen + 2 kukus
  select count(*) into n from public.notifications where tenant_id = T;
  r := public.slc_submit_order(tok, jsonb_build_object('name', 'Ujian Ketupat', 'phone', '0109990002', 'type', 'delivery',
        'address', 'Alamat ujian dua', 'mode', 'set', 'date', d, 'notes', 'TEST-KTP-1',
        'items', jsonb_build_array(
          jsonb_build_object('code', 'SLC-ITEM-08', 'qty', 1, 'opts', frozen),
          jsonb_build_object('code', 'SLC-ITEM-08', 'qty', 2, 'opts', kukus))));
  o1 := (r->>'order_id')::uuid; i1 := (r->>'invoice_id')::uuid;
  select count(*) - n into k_sub from public.notifications where tenant_id = T;
  perform pg_temp.chk('01 line1 frozen 1x', (select line_total::numeric(12,2)::text from public.invoice_items where invoice_id = i1 and line_no = 1), '26.00');
  perform pg_temp.chk('02 line2 kukus 2x', (select line_total::numeric(12,2)::text from public.invoice_items where invoice_id = i1 and line_no = 2), '62.00');
  perform pg_temp.chk('03 line2 unit', (select unit_price::numeric(12,2)::text from public.invoice_items where invoice_id = i1 and line_no = 2), '31.00');
  perform pg_temp.chk('04 line1 desc', (select description from public.invoice_items where invoice_id = i1 and line_no = 1), 'Ketupat Biasa (1 kg)');
  perform pg_temp.chk('05 line2 desc', (select description from public.invoice_items where invoice_id = i1 and line_no = 2), 'Ketupat Biasa (1 kg) · Siap kukus');
  perform pg_temp.chk('06 invoice subtotal', (select subtotal::numeric(12,2)::text from public.invoices where id = i1), '88.00');
  perform pg_temp.chk('07 order items total', (select sum((e2->>'line_total')::numeric)::numeric(12,2)::text from public.slc_orders o, jsonb_array_elements(o.items) e2 where o.id = o1), '88.00');
  perform pg_temp.chk('08 notif on submit = normal', k_sub::text, b_sub::text);

  -- owner: quote + confirm (baseline then ketupat)
  perform set_config('request.jwt.claims', claims, true);
  select count(*) into n from public.notifications where tenant_id = T;
  execute 'set local role authenticated';
  perform public.slc_owner_set_status(o0, 'awaiting_payment', 0);
  perform public.slc_owner_confirm_payment(o0, null, 'cash', null);
  execute 'reset role';
  select count(*) - n into b_pay from public.notifications where tenant_id = T;
  select count(*) into n from public.notifications where tenant_id = T;
  execute 'set local role authenticated';
  perform public.slc_owner_set_status(o1, 'awaiting_payment', 0);
  perform public.slc_owner_confirm_payment(o1, null, 'cash', null);
  execute 'reset role';
  select count(*) - n into k_pay from public.notifications where tenant_id = T;
  perform pg_temp.chk('09 notif on quote+pay = normal', k_pay::text, b_pay::text);
  perform pg_temp.chk('10 journal entries for invoice', (select count(*)::text from public.journal_entries where source_table = 'invoices' and source_id = i1), '1');
  perform pg_temp.chk('11 journal Cr sales 4000', (select sum(l.credit_amt)::numeric(12,2)::text from public.journal_lines l join public.journal_entries j on j.id = l.entry_id
        where j.source_table = 'invoices' and j.source_id = i1 and l.account_id = sales), '88.00');
  perform pg_temp.chk('12 journal total Cr = Dr = 88', (select sum(l.credit_amt)::numeric(12,2)::text || '/' || sum(l.debit_amt)::numeric(12,2)::text from public.journal_lines l
        join public.journal_entries j on j.id = l.entry_id where j.source_table = 'invoices' and j.source_id = i1), '88.00/88.00');
  perform pg_temp.chk('13 sales acct code', (select code from public.chart_of_accounts where id = sales), '4000');
  perform pg_temp.chk('14 invoice paid balance', (select status || '/' || balance::numeric(12,2)::text from public.invoices where id = i1), 'paid/0.00');

  -- edit items: kukus 2 -> 1
  r := public.slc_submit_order(tok, jsonb_build_object('name', 'Ujian Edit', 'phone', '0109990003', 'type', 'delivery',
        'address', 'Alamat ujian tiga', 'mode', 'set', 'date', d, 'notes', 'TEST-KTP-2',
        'items', jsonb_build_array(
          jsonb_build_object('code', 'SLC-ITEM-08', 'qty', 1, 'opts', frozen),
          jsonb_build_object('code', 'SLC-ITEM-08', 'qty', 2, 'opts', kukus))));
  o2 := (r->>'order_id')::uuid; i2 := (r->>'invoice_id')::uuid;
  execute 'set local role authenticated';
  perform public.slc_owner_update_items(o2, jsonb_build_array(
    jsonb_build_object('code', 'SLC-ITEM-08', 'qty', 1, 'opts', frozen),
    jsonb_build_object('code', 'SLC-ITEM-08', 'qty', 1, 'opts', kukus)));
  begin
    perform public.slc_owner_update_items(o2, jsonb_build_array(jsonb_build_object('code', 'SLC-SET-01', 'qty', 1, 'opts', kukus)));
    e := 'ACCEPTED';
  exception when others then e := sqlerrm; end;
  execute 'reset role';
  perform pg_temp.chk('15 edit subtotal', (select subtotal::numeric(12,2)::text || '/' || total::numeric(12,2)::text from public.invoices where id = i2), '57.00/57.00');
  perform pg_temp.chk('16 edit line2', (select line_total::numeric(12,2)::text || ' ' || description from public.invoice_items where invoice_id = i2 and line_no = 2), '31.00 Ketupat Biasa (1 kg) · Siap kukus');
  perform pg_temp.chk('17 edit kukus on non-ketupat', e, 'Invalid option');

  -- rejects on submit
  begin
    perform public.slc_submit_order(tok, jsonb_build_object('name', 'Ujian Tolak', 'phone', '0109990004', 'type', 'delivery', 'address', 'Alamat ujian empat', 'mode', 'set', 'date', d,
      'items', jsonb_build_array(jsonb_build_object('code', 'SLC-SET-01', 'qty', 1, 'opts', kukus)))); e := 'ACCEPTED';
  exception when others then e := sqlerrm; end;
  perform pg_temp.chk('18 kukus on non-ketupat', e, 'Invalid option');
  begin
    perform public.slc_submit_order(tok, jsonb_build_object('name', 'Ujian Tolak', 'phone', '0109990005', 'type', 'delivery', 'address', 'Alamat ujian lima', 'mode', 'set', 'date', d,
      'items', jsonb_build_array(jsonb_build_object('code', 'SLC-ITEM-08', 'qty', 1, 'opts', '{"addons":["goreng"]}'::jsonb)))); e := 'ACCEPTED';
  exception when others then e := sqlerrm; end;
  perform pg_temp.chk('19 fake key', e, 'Invalid option');
  begin
    perform public.slc_submit_order(tok, jsonb_build_object('name', 'Ujian Tolak', 'phone', '0109990006', 'type', 'delivery', 'address', 'Alamat ujian enam', 'mode', 'set', 'date', d,
      'items', jsonb_build_array(jsonb_build_object('code', 'SLC-ITEM-08', 'qty', 1, 'opts', '{"addons":["kukus","kukus"]}'::jsonb)))); e := 'ACCEPTED';
  exception when others then e := sqlerrm; end;
  perform pg_temp.chk('20 duplicate key', e, 'Invalid option');
  begin
    perform public.slc_submit_order(tok, jsonb_build_object('name', 'Ujian Tolak', 'phone', '0109990007', 'type', 'delivery', 'address', 'Alamat ujian tujuh', 'mode', 'set', 'date', d,
      'items', jsonb_build_array(jsonb_build_object('code', 'SLC-ITEM-08', 'qty', 1, 'opts', '{"addons":"kukus"}'::jsonb)))); e := 'ACCEPTED';
  exception when others then e := sqlerrm; end;
  perform pg_temp.chk('21 addons not array', e, 'Invalid option');

  -- other items / existing data unchanged
  perform pg_temp.chk('22 normal item price', (select line_total::numeric(12,2)::text || '/' || unit_price::numeric(12,2)::text || ' ' || description
        from public.invoice_items where invoice_id = i0 and line_no = 1),
        (select unit_price::numeric(12,2)::text || '/' || unit_price::numeric(12,2)::text || ' ' || coalesce(nullif(btrim(name_bm), ''), name_en)
           from public.products where tenant_id = T and code = 'SLC-SET-01' and deleted_at is null));
  perform pg_temp.chk('23 normal item json no description', (select (items->0 ? 'description')::text from public.slc_orders where id = o0), 'false');
  perform pg_temp.chk('24 normal item json unit_price = product', (select ((items->0->>'unit_price')::numeric = p.unit_price)::text
        from public.slc_orders o, public.products p where o.id = o0 and p.tenant_id = T and p.code = 'SLC-SET-01' and p.deleted_at is null), 'true');
  select coalesce(sum(subtotal), 0) into inv_sum_after from public.invoices where tenant_id = T and id not in (i0, i1, i2);
  perform pg_temp.chk('25 existing invoices unchanged', inv_sum_after::text, inv_sum_before::text);
end;
$t$;

do $r$
declare m text; f int;
begin
  select string_agg(case when pass then 'PASS ' else 'FAIL ' end || k || ': got=' || got || ' exp=' || exp, E'\n' order by k),
         count(*) filter (where not pass) into m, f from _t;
  raise exception E'TEST RESULT (rolled back) FAIL=%\n%', f, m;
end;
$r$;
