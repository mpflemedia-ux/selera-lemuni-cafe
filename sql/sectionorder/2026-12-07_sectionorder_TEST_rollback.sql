-- TEST (always rolls back): apply the data change twice, check the result, then raise to undo everything.
do $$
declare
  T constant uuid := '299d7a89-abe9-45bf-9368-b0a91d96b8cc';
  b jsonb; p1 jsonb; p2 jsonb; r text := ''; ok int := 0; n int := 0;
  v_cats text; v_codes text; v_exp text; v_same int; v_cnt int;
begin
  select payload into b from slc_backup.settings_20261207_sectionorder where tenant_id = T;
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
  select payload into p1 from public.slc_settings where tenant_id = T;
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
  select payload into p2 from public.slc_settings where tenant_id = T;

  select string_agg(c->>'id', ',' order by o) into v_cats from jsonb_array_elements(p1->'categories') with ordinality x(c, o);
  n := n + 1; if v_cats = 'semua,set,grill,lauk,tambahan,frozen' then ok := ok + 1; r := r || ' PASS1'; else r := r || ' FAIL1:' || v_cats; end if;

  select string_agg(e->>'code', ',' order by o) into v_codes from jsonb_array_elements(p1->'menu') with ordinality x(e, o);
  select string_agg(e->>'code', ',' order by (e->>'code') in ('SLC-ITEM-08','SLC-ITEM-09'), o) into v_exp from jsonb_array_elements(b->'menu') with ordinality x(e, o);
  n := n + 1; if v_codes = v_exp and v_codes like '%SLC-ADD-05,SLC-ITEM-08,SLC-ITEM-09' then ok := ok + 1; r := r || ' PASS2'; else r := r || ' FAIL2:' || v_codes; end if;

  select count(*) into v_cnt from jsonb_array_elements(p1->'menu');
  n := n + 1; if v_cnt = jsonb_array_length(b->'menu') and v_cnt = 22 then ok := ok + 1; r := r || ' PASS3'; else r := r || ' FAIL3:' || v_cnt; end if;

  select count(*) into v_same from jsonb_array_elements(p1->'menu') x(e)
   join jsonb_array_elements(b->'menu') y(f) on f->>'code' = e->>'code' and md5(f::text) = md5(e::text);
  n := n + 1; if v_same = 22 then ok := ok + 1; r := r || ' PASS4'; else r := r || ' FAIL4:' || v_same; end if;

  select count(*) into v_same from jsonb_array_elements(p1->'categories') x(e)
   join jsonb_array_elements(b->'categories') y(f) on md5(f::text) = md5(e::text);
  n := n + 1; if v_same = jsonb_array_length(b->'categories') and v_same = jsonb_array_length(p1->'categories') then ok := ok + 1; r := r || ' PASS5'; else r := r || ' FAIL5:' || v_same; end if;

  n := n + 1; if (p1 - 'menu' - 'categories') = (b - 'menu' - 'categories') then ok := ok + 1; r := r || ' PASS6'; else r := r || ' FAIL6'; end if;
  n := n + 1; if p1 = p2 then ok := ok + 1; r := r || ' PASS7'; else r := r || ' FAIL7'; end if;

  raise exception 'TEST %/% :%', ok, n, r;
end $$;
