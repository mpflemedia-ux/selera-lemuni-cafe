-- Phase B / B6 rollback: removes the new function only. Nothing else was changed by B6.
-- Run only if B6 was applied and must be undone (the B6 owner UI must be reverted first).
BEGIN;
DROP FUNCTION IF EXISTS public.slc_owner_update_items(uuid, jsonb);
COMMIT;
