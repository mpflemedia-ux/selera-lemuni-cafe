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
