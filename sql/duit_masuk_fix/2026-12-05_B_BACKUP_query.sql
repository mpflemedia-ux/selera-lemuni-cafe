-- FIX B — backup of the live definitions + grants BEFORE applying 2026-12-05_B_prevent_backkey.sql (read-only).
-- Run in the Supabase SQL Editor, then "Download CSV" (or copy the def column) and keep the file.
-- Expected md5 if live = repo bases: confirm_payment 3cdbef427c95a2646dd0443237b6bab5, submit_order 2df43123fe975d4a952ea370387fbc1a.
select p.oid::regprocedure::text as function,
       md5(pg_get_functiondef(p.oid)) as def_md5,
       p.proowner::regrole::text as owner,
       coalesce(array_to_string(p.proacl, ','), '(default)') as grants,
       obj_description(p.oid, 'pg_proc') as comment,
       pg_get_functiondef(p.oid) as def
  from pg_proc p
 where p.pronamespace = 'public'::regnamespace
   and p.proname in ('slc_owner_confirm_payment', 'slc_submit_order')
 order by 1;
