-- Menu Bawal (SLC) — rollback: restore slc_settings.payload from the backup, clear the stock code, soft-delete the 3 recipes.
-- No hard delete. The backup table stays (postgres only).
update public.slc_settings s
   set payload = b.payload, updated_at = now()
  from slc_backup.settings_20261206_menu b
 where s.tenant_id = b.tenant_id and s.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc';
update public.slc_menu_recipes
   set deleted_at = now()
 where tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and rule_type = 'menu'
   and menu_code in ('SLC-ITEM-06', 'SLC-ITEM-07') and deleted_at is null;
update public.slc_stock_items
   set code = null
 where tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc' and id = '74fbcbfe-4b10-4f37-9e65-eacf29005a04' and code = 'bawal';
