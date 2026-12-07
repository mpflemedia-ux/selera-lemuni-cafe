-- ROLLBACK v95 data: restore the SLC settings payload from the backup taken before apply.
update public.slc_settings s
set payload = b.payload, updated_at = now()
from slc_backup.settings_20261207_sectionorder b
where s.tenant_id = b.tenant_id and s.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc';
