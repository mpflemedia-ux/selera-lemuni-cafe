-- Phase B — read-only. Run in the Supabase SQL Editor BEFORE applying anything and paste the result back.
-- 1) Confirms slc_owner_update_items does not exist yet (B6 is a new function → no prod definition to back up).
-- 2) Current definition of slc_is_orderable_date (needed before any server-side B8 cut-off diff).
-- 3) Any CHECK constraint on slc_order_events.status (B6 writes status = current status, note = 'items_edited').
select 'exists: slc_owner_update_items' as what,
       coalesce(string_agg(p.oid::regprocedure::text, ', '), 'NO (expected)') as result
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and p.proname = 'slc_owner_update_items'
union all
select 'definition: ' || p.oid::regprocedure::text, pg_get_functiondef(p.oid)
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and p.proname = 'slc_is_orderable_date'
union all
select 'check: slc_order_events ' || c.conname, pg_get_constraintdef(c.oid)
  from pg_constraint c
 where c.conrelid = 'public.slc_order_events'::regclass and c.contype = 'c';
