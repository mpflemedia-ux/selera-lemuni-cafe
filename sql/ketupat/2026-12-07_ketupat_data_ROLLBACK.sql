-- Rollback of 2026-12-07_ketupat_data.sql: restore payload from backup, soft-delete the 2 products and the category.
update public.slc_settings s set payload = b.payload, updated_at = now()
  from slc_backup.settings_20261207_ketupat b where s.tenant_id = b.tenant_id;
update public.products set deleted_at = now(), is_active = false
  where tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and code in ('SLC-ITEM-08', 'SLC-ITEM-09') and deleted_at is null;
update public.product_categories set deleted_at = now(), is_active = false
  where tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and code = 'SLC-FROZEN' and deleted_at is null;
