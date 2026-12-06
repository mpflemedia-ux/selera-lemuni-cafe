-- Selera Lemuni Cafe — Stok: ROLLBACK. DESTRUCTIVE (drops the 3 stock tables and all counts/recipes). Run only with Mike's OK.
BEGIN;
drop table if exists public.slc_stock_counts;
drop table if exists public.slc_menu_recipes;
drop table if exists public.slc_stock_items;
drop function if exists public.slc_stock_touch();
COMMIT;
