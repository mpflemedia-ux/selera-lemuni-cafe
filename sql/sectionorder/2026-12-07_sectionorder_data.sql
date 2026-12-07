-- v95 data: Ketupat Palas Frozen below Tambahan (SLC tenant only).
-- categories: frozen moved to the end; menu: SLC-ITEM-08/09 moved to just after SLC-ADD-05; every other item unchanged.
-- Backup: slc_backup.settings_20261207_sectionorder (made before apply). Idempotent: re-running gives the same payload.
update public.slc_settings s
set payload = jsonb_set(jsonb_set(s.payload,
      '{categories}', (
        select jsonb_agg(c order by (c->>'id') = 'frozen', o)
        from jsonb_array_elements(s.payload->'categories') with ordinality x(c, o))),
      '{menu}', (
        with m as (select e, o from jsonb_array_elements(s.payload->'menu') with ordinality x(e, o)),
             a as (select o from m where e->>'code' = 'SLC-ADD-05')
        select jsonb_agg(e order by case when e->>'code' in ('SLC-ITEM-08', 'SLC-ITEM-09')
                                         then (select o from a) * 10 + (case e->>'code' when 'SLC-ITEM-08' then 1 else 2 end)
                                         else o * 10 end)
        from m)),
    updated_at = now()
where s.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc'
  and exists (select 1 from jsonb_array_elements(s.payload->'menu') e where e->>'code' = 'SLC-ADD-05');
