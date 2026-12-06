-- Selera Lemuni Cafe — Stok (kiraan malam + perlu beli). Idempotent; safe to run again.
-- 3 tables (tenant_id, RLS owner-only, soft delete) + seed for the SLC tenant:
--   9 ingredients (safety 0), recipes by LIVE menu code, cooking-style rules (Stim Limau / Stim Lemon = 2 hiris).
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

COMMIT;
