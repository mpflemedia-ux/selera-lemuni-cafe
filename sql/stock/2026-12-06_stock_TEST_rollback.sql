-- Stok — dry run: migration (twice, idempotency) + checks + RLS as owner/stranger + real Monday demand + rollback,
-- all in ONE transaction that always ends in an exception => nothing is kept. Results come back as the error text.
BEGIN;


create or replace function public.slc_stock_touch() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin new.updated_at := now(); return new; end $$;

create table if not exists public.slc_stock_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  code text,
  name_bm text not null check (length(btrim(name_bm)) > 0),
  name_en text,
  unit text not null check (length(btrim(unit)) > 0),
  use_unit text,
  per_unit numeric,
  safety_qty numeric not null default 0 check (safety_qty >= 0),
  sort_order integer not null default 0,
  active boolean not null default true,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint slc_stock_items_use_unit_pair check ((use_unit is null) = (per_unit is null)),
  constraint slc_stock_items_per_unit_pos check (per_unit is null or per_unit > 0),
  constraint slc_stock_items_use_unit_nonblank check (use_unit is null or length(btrim(use_unit)) > 0)
);
create unique index if not exists slc_stock_items_code_uq on public.slc_stock_items (tenant_id, code) where code is not null and deleted_at is null;
create index if not exists slc_stock_items_tenant_idx on public.slc_stock_items (tenant_id, sort_order) where deleted_at is null;

create table if not exists public.slc_menu_recipes (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  rule_type text not null check (rule_type in ('menu', 'cook')),
  menu_code text,
  cook_option text,
  item_id uuid not null references public.slc_stock_items(id) on delete cascade,
  qty numeric not null check (qty > 0),           -- in the item's use_unit when set, else its count unit
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint slc_menu_recipes_target check (
    (rule_type = 'menu' and menu_code is not null and cook_option is null) or
    (rule_type = 'cook' and cook_option is not null and menu_code is null))
);
create unique index if not exists slc_menu_recipes_uq on public.slc_menu_recipes
  (tenant_id, rule_type, coalesce(menu_code, cook_option), item_id) where deleted_at is null;

create table if not exists public.slc_stock_counts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  count_date date not null,
  item_id uuid not null references public.slc_stock_items(id) on delete cascade,
  qty integer not null check (qty >= 0),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint slc_stock_counts_uq unique (tenant_id, count_date, item_id)
);
create index if not exists slc_stock_counts_date_idx on public.slc_stock_counts (tenant_id, count_date desc);

DO $t$
declare t text;
begin
  foreach t in array array['slc_stock_items', 'slc_menu_recipes', 'slc_stock_counts'] loop
    execute format('drop trigger if exists %I on public.%I', t || '_touch', t);
    execute format('create trigger %I before update on public.%I for each row execute function public.slc_stock_touch()', t || '_touch', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_owner', t);
    execute format('create policy %I on public.%I for all to authenticated using ((tenant_id = get_my_tenant_id()) and slc_is_owner_member()) with check ((tenant_id = get_my_tenant_id()) and slc_is_owner_member())', t || '_owner', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('revoke delete, truncate on public.%I from authenticated', t);
    execute format('grant select, insert, update on public.%I to authenticated', t);
  end loop;
end $t$;

-- Seed (SLC tenant only)
with v(code, name_bm, name_en, unit, use_unit, per_unit, sort_order) as (values
  ('ayam', 'Ayam', 'Chicken', 'ketul', null, null::numeric, 1),
  ('cb', 'Chicken Breast (CB)', 'Chicken Breast (CB)', 'keping', null, null, 2),
  ('siakap', 'Ikan Siakap', 'Barramundi', 'ekor', null, null, 3),
  ('tenggiri', 'Ikan Tenggiri', 'Spanish Mackerel', 'ketul', null, null, 4),
  ('merah', 'Ikan Merah', 'Red Snapper', 'ketul', null, null, 5),
  ('salmon', 'Salmon', 'Salmon', 'keping', null, null, 6),
  ('oren', 'Buah Oren', 'Orange', 'biji', null, null, 7),
  ('limau', 'Limau', 'Lime', 'biji', 'hiris', 5, 8),
  ('lemon', 'Lemon', 'Lemon', 'biji', 'hiris', 5, 9))
insert into public.slc_stock_items (tenant_id, code, name_bm, name_en, unit, use_unit, per_unit, safety_qty, sort_order, created_by)
select '299d7a89-abe9-45bf-9368-b0a91d96b8cc'::uuid, v.code, v.name_bm, v.name_en, v.unit, v.use_unit, v.per_unit, 0, v.sort_order, null
  from v
 where exists (select 1 from public.tenants where id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc')
   and not exists (select 1 from public.slc_stock_items s where s.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and s.code = v.code and s.deleted_at is null);

with r(rule_type, target, item_code, qty) as (values
  ('menu', 'SLC-SET-01', 'ayam', 1::numeric), ('menu', 'SLC-SET-01', 'oren', 1),
  ('menu', 'SLC-SET-02', 'siakap', 1), ('menu', 'SLC-SET-02', 'oren', 1),
  ('menu', 'SLC-SET-03', 'tenggiri', 1), ('menu', 'SLC-SET-03', 'oren', 1),
  ('menu', 'SLC-SET-04', 'merah', 1), ('menu', 'SLC-SET-04', 'oren', 1),
  ('menu', 'SLC-SET-05', 'salmon', 1), ('menu', 'SLC-SET-05', 'oren', 1),
  ('menu', 'SLC-GRILL-01', 'cb', 1), ('menu', 'SLC-GRILL-01', 'oren', 1),
  ('menu', 'SLC-GRILL-02', 'salmon', 1), ('menu', 'SLC-GRILL-02', 'oren', 1),
  ('menu', 'SLC-ITEM-05', 'oren', 1),
  ('menu', 'SLC-LAUK-01', 'ayam', 1),
  ('menu', 'SLC-LAUK-02', 'siakap', 1),
  ('menu', 'SLC-LAUK-03', 'tenggiri', 1),
  ('menu', 'SLC-LAUK-05', 'merah', 1),
  ('menu', 'SLC-ITEM-01', 'salmon', 1),
  ('menu', 'SLC-ADD-05', 'oren', 1),
  ('cook', 'Stim Limau', 'limau', 2),
  ('cook', 'Stim Lemon', 'lemon', 2))
insert into public.slc_menu_recipes (tenant_id, rule_type, menu_code, cook_option, item_id, qty, created_by)
select s.tenant_id, r.rule_type,
       case when r.rule_type = 'menu' then r.target end,
       case when r.rule_type = 'cook' then r.target end,
       s.id, r.qty, null
  from r
  join public.slc_stock_items s on s.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and s.code = r.item_code and s.deleted_at is null
 where not exists (select 1 from public.slc_menu_recipes x
                    where x.tenant_id = s.tenant_id and x.rule_type = r.rule_type and x.item_id = s.id and x.deleted_at is null
                      and coalesce(x.menu_code, x.cook_option) = r.target);



create or replace function public.slc_stock_touch() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin new.updated_at := now(); return new; end $$;

create table if not exists public.slc_stock_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  code text,
  name_bm text not null check (length(btrim(name_bm)) > 0),
  name_en text,
  unit text not null check (length(btrim(unit)) > 0),
  use_unit text,
  per_unit numeric,
  safety_qty numeric not null default 0 check (safety_qty >= 0),
  sort_order integer not null default 0,
  active boolean not null default true,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint slc_stock_items_use_unit_pair check ((use_unit is null) = (per_unit is null)),
  constraint slc_stock_items_per_unit_pos check (per_unit is null or per_unit > 0),
  constraint slc_stock_items_use_unit_nonblank check (use_unit is null or length(btrim(use_unit)) > 0)
);
create unique index if not exists slc_stock_items_code_uq on public.slc_stock_items (tenant_id, code) where code is not null and deleted_at is null;
create index if not exists slc_stock_items_tenant_idx on public.slc_stock_items (tenant_id, sort_order) where deleted_at is null;

create table if not exists public.slc_menu_recipes (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  rule_type text not null check (rule_type in ('menu', 'cook')),
  menu_code text,
  cook_option text,
  item_id uuid not null references public.slc_stock_items(id) on delete cascade,
  qty numeric not null check (qty > 0),           -- in the item's use_unit when set, else its count unit
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint slc_menu_recipes_target check (
    (rule_type = 'menu' and menu_code is not null and cook_option is null) or
    (rule_type = 'cook' and cook_option is not null and menu_code is null))
);
create unique index if not exists slc_menu_recipes_uq on public.slc_menu_recipes
  (tenant_id, rule_type, coalesce(menu_code, cook_option), item_id) where deleted_at is null;

create table if not exists public.slc_stock_counts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  count_date date not null,
  item_id uuid not null references public.slc_stock_items(id) on delete cascade,
  qty integer not null check (qty >= 0),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint slc_stock_counts_uq unique (tenant_id, count_date, item_id)
);
create index if not exists slc_stock_counts_date_idx on public.slc_stock_counts (tenant_id, count_date desc);

DO $t$
declare t text;
begin
  foreach t in array array['slc_stock_items', 'slc_menu_recipes', 'slc_stock_counts'] loop
    execute format('drop trigger if exists %I on public.%I', t || '_touch', t);
    execute format('create trigger %I before update on public.%I for each row execute function public.slc_stock_touch()', t || '_touch', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_owner', t);
    execute format('create policy %I on public.%I for all to authenticated using ((tenant_id = get_my_tenant_id()) and slc_is_owner_member()) with check ((tenant_id = get_my_tenant_id()) and slc_is_owner_member())', t || '_owner', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('revoke delete, truncate on public.%I from authenticated', t);
    execute format('grant select, insert, update on public.%I to authenticated', t);
  end loop;
end $t$;

-- Seed (SLC tenant only)
with v(code, name_bm, name_en, unit, use_unit, per_unit, sort_order) as (values
  ('ayam', 'Ayam', 'Chicken', 'ketul', null, null::numeric, 1),
  ('cb', 'Chicken Breast (CB)', 'Chicken Breast (CB)', 'keping', null, null, 2),
  ('siakap', 'Ikan Siakap', 'Barramundi', 'ekor', null, null, 3),
  ('tenggiri', 'Ikan Tenggiri', 'Spanish Mackerel', 'ketul', null, null, 4),
  ('merah', 'Ikan Merah', 'Red Snapper', 'ketul', null, null, 5),
  ('salmon', 'Salmon', 'Salmon', 'keping', null, null, 6),
  ('oren', 'Buah Oren', 'Orange', 'biji', null, null, 7),
  ('limau', 'Limau', 'Lime', 'biji', 'hiris', 5, 8),
  ('lemon', 'Lemon', 'Lemon', 'biji', 'hiris', 5, 9))
insert into public.slc_stock_items (tenant_id, code, name_bm, name_en, unit, use_unit, per_unit, safety_qty, sort_order, created_by)
select '299d7a89-abe9-45bf-9368-b0a91d96b8cc'::uuid, v.code, v.name_bm, v.name_en, v.unit, v.use_unit, v.per_unit, 0, v.sort_order, null
  from v
 where exists (select 1 from public.tenants where id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc')
   and not exists (select 1 from public.slc_stock_items s where s.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and s.code = v.code and s.deleted_at is null);

with r(rule_type, target, item_code, qty) as (values
  ('menu', 'SLC-SET-01', 'ayam', 1::numeric), ('menu', 'SLC-SET-01', 'oren', 1),
  ('menu', 'SLC-SET-02', 'siakap', 1), ('menu', 'SLC-SET-02', 'oren', 1),
  ('menu', 'SLC-SET-03', 'tenggiri', 1), ('menu', 'SLC-SET-03', 'oren', 1),
  ('menu', 'SLC-SET-04', 'merah', 1), ('menu', 'SLC-SET-04', 'oren', 1),
  ('menu', 'SLC-SET-05', 'salmon', 1), ('menu', 'SLC-SET-05', 'oren', 1),
  ('menu', 'SLC-GRILL-01', 'cb', 1), ('menu', 'SLC-GRILL-01', 'oren', 1),
  ('menu', 'SLC-GRILL-02', 'salmon', 1), ('menu', 'SLC-GRILL-02', 'oren', 1),
  ('menu', 'SLC-ITEM-05', 'oren', 1),
  ('menu', 'SLC-LAUK-01', 'ayam', 1),
  ('menu', 'SLC-LAUK-02', 'siakap', 1),
  ('menu', 'SLC-LAUK-03', 'tenggiri', 1),
  ('menu', 'SLC-LAUK-05', 'merah', 1),
  ('menu', 'SLC-ITEM-01', 'salmon', 1),
  ('menu', 'SLC-ADD-05', 'oren', 1),
  ('cook', 'Stim Limau', 'limau', 2),
  ('cook', 'Stim Lemon', 'lemon', 2))
insert into public.slc_menu_recipes (tenant_id, rule_type, menu_code, cook_option, item_id, qty, created_by)
select s.tenant_id, r.rule_type,
       case when r.rule_type = 'menu' then r.target end,
       case when r.rule_type = 'cook' then r.target end,
       s.id, r.qty, null
  from r
  join public.slc_stock_items s on s.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and s.code = r.item_code and s.deleted_at is null
 where not exists (select 1 from public.slc_menu_recipes x
                    where x.tenant_id = s.tenant_id and x.rule_type = r.rule_type and x.item_id = s.id and x.deleted_at is null
                      and coalesce(x.menu_code, x.cook_option) = r.target);


create temp table _t (n serial, step text, ok boolean, detail text);
grant all on _t to authenticated; grant usage, select on sequence _t_n_seq to authenticated;
DO $chk$
declare tid uuid := '299d7a89-abe9-45bf-9368-b0a91d96b8cc'; owner uuid; c int; d text; it uuid;
begin
  select count(*) into c from pg_class where relname in ('slc_stock_items','slc_menu_recipes','slc_stock_counts') and relrowsecurity and relnamespace = 'public'::regnamespace;
  insert into _t(step, ok, detail) values ('3 tables + RLS on', c = 3, c::text);
  select count(*) into c from pg_policies where tablename in ('slc_stock_items','slc_menu_recipes','slc_stock_counts') and qual like '%slc_is_owner_member()%' and qual like '%get_my_tenant_id()%';
  insert into _t(step, ok, detail) values ('owner policy x3', c = 3, c::text);
  select count(*) into c from information_schema.columns where table_schema='public' and table_name in ('slc_stock_items','slc_menu_recipes','slc_stock_counts') and column_name in ('deleted_at','tenant_id');
  insert into _t(step, ok, detail) values ('tenant_id + deleted_at x3', c = 6, c::text);
  select count(*) into c from information_schema.role_table_grants where table_name in ('slc_stock_items','slc_menu_recipes','slc_stock_counts') and (grantee = 'anon' or (grantee = 'authenticated' and privilege_type in ('DELETE','TRUNCATE')));
  insert into _t(step, ok, detail) values ('no anon / no delete grant', c = 0, c::text);
  select count(*), string_agg(code || ':' || unit || coalesce('/' || use_unit || '/' || per_unit, '') || ':' || safety_qty, ',' order by sort_order) into c, d from slc_stock_items where tenant_id = tid and deleted_at is null;
  insert into _t(step, ok, detail) values ('9 items seeded once', c = 9 and d = 'ayam:ketul:0,cb:keping:0,siakap:ekor:0,tenggiri:ketul:0,merah:ketul:0,salmon:keping:0,oren:biji:0,limau:biji/hiris/5:0,lemon:biji/hiris/5:0', d);
  select count(*) into c from slc_menu_recipes where tenant_id = tid and rule_type = 'menu' and deleted_at is null;
  insert into _t(step, ok, detail) values ('21 menu recipe lines', c = 21, c::text);
  select string_agg(r.cook_option || '=' || r.qty || ' ' || s.use_unit || ' ' || s.code, ',' order by r.cook_option) into d from slc_menu_recipes r join slc_stock_items s on s.id = r.item_id where r.tenant_id = tid and r.rule_type = 'cook';
  insert into _t(step, ok, detail) values ('cook rules', d = 'Stim Lemon=2 hiris lemon,Stim Limau=2 hiris limau', d);
  select count(*) into c from (select 1 from slc_menu_recipes r where r.tenant_id = tid and r.rule_type = 'menu'
     and r.menu_code not in (select m->>'code' from slc_settings st, jsonb_array_elements(st.payload->'menu') m where st.tenant_id = tid)) x;
  insert into _t(step, ok, detail) values ('every recipe code exists in LIVE menu', c = 0, c::text);
  begin
    insert into slc_stock_items (tenant_id, name_bm, unit, use_unit) values (tid, 'X', 'biji', 'hiris');
    insert into _t(step, ok, detail) values ('use_unit without per_unit rejected', false, 'accepted');
  exception when check_violation then insert into _t(step, ok, detail) values ('use_unit without per_unit rejected', true, 'check_violation');
  end;
  select id into it from slc_stock_items where tenant_id = tid and code = 'limau';
  insert into slc_stock_counts (tenant_id, count_date, item_id, qty) values (tid, '2026-12-06', it, 3)
    on conflict (tenant_id, count_date, item_id) do update set qty = excluded.qty, deleted_at = null;
  insert into slc_stock_counts (tenant_id, count_date, item_id, qty) values (tid, '2026-12-06', it, 4)
    on conflict (tenant_id, count_date, item_id) do update set qty = excluded.qty, deleted_at = null;
  select count(*), max(qty) into c, d from slc_stock_counts where tenant_id = tid and item_id = it;
  insert into _t(step, ok, detail) values ('count upsert same date = 1 row', c = 1 and d = '4', c || ' rows qty ' || d);
  -- real demand for Mon 07/12 (cookable statuses, not deleted, set lines x menu recipes)
  select string_agg(code || '=' || q, ',' order by sort_order) into d from (
    select s.code, s.sort_order, sum((l->>'qty')::numeric * r.qty) q
      from slc_orders o cross join jsonb_array_elements(o.items) l
      join slc_menu_recipes r on r.tenant_id = o.tenant_id and r.rule_type = 'menu' and r.menu_code = l->>'code' and r.deleted_at is null
      join slc_stock_items s on s.id = r.item_id
     where o.tenant_id = tid and o.deleted_at is null and o.primary_date = '2026-12-07'
       and o.status in ('payment_confirmed','in_calendar','cooking','ready','rider_booked','rider_collect','on_the_way','done')
     group by s.code, s.sort_order) x;
  insert into _t(step, ok, detail) values ('Mon 07/12 demand (live orders)', d = 'ayam=1,cb=1,siakap=1,oren=1', d);
  -- RLS as the owner and as a stranger
  select id into owner from user_profiles where tenant_id = tid and deleted_at is null and lower(coalesce(role,'')) in ('owner','admin','manager') limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', owner, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into c from slc_stock_items;
  insert into _t(step, ok, detail) values ('owner sees 9 items', c = 9, c::text);
  update slc_stock_counts set qty = 5 where item_id = it;
  get diagnostics c = row_count;
  insert into _t(step, ok, detail) values ('owner can update count', c = 1, c::text);
  begin
    delete from slc_stock_counts where item_id = it;
    insert into _t(step, ok, detail) values ('owner hard delete blocked', false, 'deleted');
  exception when insufficient_privilege then insert into _t(step, ok, detail) values ('owner hard delete blocked', true, 'no DELETE grant');
  end;
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', gen_random_uuid(), 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into c from slc_stock_items;
  insert into _t(step, ok, detail) values ('stranger sees 0', c = 0, c::text);
  begin
    insert into slc_stock_items (tenant_id, name_bm, unit) values (tid, 'Hack', 'biji');
    insert into _t(step, ok, detail) values ('stranger insert blocked', false, 'inserted');
  exception when insufficient_privilege then insert into _t(step, ok, detail) values ('stranger insert blocked', true, 'RLS');
  end;
  reset role;
end $chk$;

drop table if exists public.slc_stock_counts;
drop table if exists public.slc_menu_recipes;
drop table if exists public.slc_stock_items;
drop function if exists public.slc_stock_touch();

DO $fin$
declare r text;
begin
  insert into _t(step, ok, detail) values ('rollback drops tables', to_regclass('public.slc_stock_items') is null and to_regclass('public.slc_stock_counts') is null, '');
  select string_agg(n || '. ' || case when ok then 'PASS' else 'FAIL' end || ' ' || step || ' [' || coalesce(detail,'') || ']', E'\n' order by n) into r from _t;
  raise exception E'TEST RESULTS (all rolled back):\n%', r;
end $fin$;
ROLLBACK;
