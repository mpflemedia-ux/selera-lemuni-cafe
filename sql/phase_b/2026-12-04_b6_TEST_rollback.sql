-- Phase B / B6 — dry run. Everything below runs in ONE transaction and is rolled back: nothing is kept.
-- Run the whole file in the Supabase SQL Editor. The results appear in the ERROR panel as
-- "TEST RESULTS (all rolled back): ..." — that error is intentional (it forces the rollback).
BEGIN;

CREATE OR REPLACE FUNCTION public.slc_owner_update_items(p_order_id uuid, p_items jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  tid uuid;
  o public.slc_orders;
  v_item jsonb;
  v_code text;
  v_qty numeric;
  v_prod public.products%rowtype;
  v_line numeric;
  v_food numeric := 0;
  v_fee numeric;
  v_total numeric;
  v_built jsonb := '[]'::jsonb;
  v_line_no int := 0;
begin
  tid := public.slc_require_owner_tenant();
  select * into o from public.slc_orders
    where id = p_order_id and tenant_id = tid and deleted_at is null
    for update;
  if not found then raise exception 'Order not found'; end if;
  if o.status is distinct from 'awaiting_quote' then
    raise exception 'Items can only be edited while awaiting quote';
  end if;
  if coalesce(o.mode, 'set') <> 'set' then raise exception 'Only set orders can be edited'; end if;
  if o.paid is true then raise exception 'Order already paid'; end if;
  if o.invoice_id is null then raise exception 'Invoice missing'; end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) < 1 then
    raise exception 'Cart is empty';
  end if;
  if jsonb_array_length(p_items) > 30 then raise exception 'Too many items'; end if;

  -- same checks as slc_submit_order (set mode)
  for v_item in select value from jsonb_array_elements(p_items)
  loop
    v_code := trim(both from coalesce(v_item->>'code', ''));
    begin
      v_qty := coalesce((v_item->>'qty')::numeric, 0);
    exception when others then
      v_qty := 0;
    end;
    if v_qty <= 0 or v_qty > 50 or v_qty <> trunc(v_qty) then
      raise exception 'Invalid quantity';
    end if;
    if v_code is null or v_code = '' or v_code not like 'SLC-%' or v_code = 'SLC-DELIVERY' then
      raise exception 'Invalid item';
    end if;
    select * into v_prod from public.products
      where tenant_id = tid and code = v_code and deleted_at is null
        and is_active is distinct from false and is_sellable is distinct from false;
    if not found then raise exception 'Item not available: %', v_code; end if;
    v_line := round(v_qty * coalesce(v_prod.unit_price, 0), 2);
    v_food := v_food + v_line;
    v_built := v_built || jsonb_build_array(jsonb_build_object(
      'id', v_prod.id, 'code', v_prod.code, 'name', coalesce(nullif(btrim(v_prod.name_bm), ''), v_prod.name_en),
      'qty', v_qty, 'unit_price', v_prod.unit_price, 'line_total', v_line,
      'opts', coalesce(v_item->'opts', '{}'::jsonb),
      'note', nullif(v_item->>'note', '')
    ));
  end loop;

  update public.slc_orders set items = v_built where id = o.id;

  -- invoice food lines rebuilt; the delivery line (if any) is left as it is
  delete from public.invoice_items
    where invoice_id = o.invoice_id and tenant_id = tid and coalesce(code, '') <> 'SLC-DELIVERY';
  for v_item in select value from jsonb_array_elements(v_built)
  loop
    v_line_no := v_line_no + 1;
    insert into public.invoice_items (tenant_id, invoice_id, line_no, product_id, code, description, qty, unit, unit_price, tax_rate, tax_amt, line_total)
    values (
      tid, o.invoice_id, v_line_no,
      nullif(v_item->>'id', '')::uuid,
      v_item->>'code',
      v_item->>'name',
      (v_item->>'qty')::numeric,
      'set',
      (v_item->>'unit_price')::numeric,
      0, 0,
      (v_item->>'line_total')::numeric
    );
  end loop;

  v_fee := coalesce(o.delivery_fee, 0);   -- 0 while awaiting_quote
  v_total := v_food + v_fee;
  update public.invoices
    set subtotal = v_food, total = v_total, balance = v_total - coalesce(paid_amt, 0)
    where id = o.invoice_id and tenant_id = tid;

  -- status unchanged; the event is marked by its note
  insert into public.slc_order_events (tenant_id, order_id, status, note)
  values (tid, o.id, o.status, 'items_edited');

  return jsonb_build_object('ok', true, 'status', o.status, 'items', v_built,
    'food_total', v_food, 'delivery_fee', v_fee, 'total', v_total);
end;
$function$;

-- New function: explicit grants (Supabase may auto-grant anon)
REVOKE EXECUTE ON FUNCTION public.slc_owner_update_items(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.slc_owner_update_items(uuid, jsonb) TO authenticated, service_role;

-- ======================= TESTS (all inside this transaction) =======================
create temp table _t (n serial, step text, ok boolean, detail text) on commit drop;

do $test$
declare
  v_tid uuid := '299d7a89-abe9-45bf-9368-b0a91d96b8cc';
  v_token text := 'f64a25a2c0f998b22c9e973e9d22d06c51bc5ccfeed1800e';
  v_owner uuid; v_owner_email text;
  v_c1 text; v_c2 text; v_p1 numeric; v_p2 numeric;
  v_date date; v_set jsonb; v_payload jsonb;
  r jsonb; v_tr jsonb; v_order uuid; v_inv uuid; v_track text;
  v_o public.slc_orders; v_i public.invoices; v_cnt int; v_ok boolean; v_err text;
  v_big jsonb := '[]'::jsonb;
begin
  -- fixtures (as postgres)
  select up.id, au.email into v_owner, v_owner_email
    from public.user_profiles up left join auth.users au on au.id = up.id
    where up.tenant_id = v_tid and lower(coalesce(up.role,'')) in ('owner','admin') limit 1;
  select code, unit_price into v_c1, v_p1 from public.products
    where tenant_id = v_tid and code like 'SLC-%' and code not in ('SLC-PKG-DAY','SLC-DELIVERY')
      and deleted_at is null and is_active is distinct from false and is_sellable is distinct from false
    order by code limit 1;
  select code, unit_price into v_c2, v_p2 from public.products
    where tenant_id = v_tid and code like 'SLC-%' and code not in ('SLC-PKG-DAY','SLC-DELIVERY', v_c1)
      and deleted_at is null and is_active is distinct from false and is_sellable is distinct from false
    order by code limit 1;
  select payload into v_set from public.slc_settings where tenant_id = v_tid;
  select d::date into v_date from generate_series(current_date + 1, current_date + 30, interval '1 day') d
    where public.slc_is_orderable_date(d::date, v_set) order by d limit 1;
  insert into _t(step, ok, detail) values ('fixtures: owner, 2 items, date',
    v_owner is not null and v_c1 is not null and v_c2 is not null and v_date is not null,
    coalesce(v_c1,'-') || ' RM' || coalesce(v_p1::text,'-') || ', ' || coalesce(v_c2,'-') || ' RM' || coalesce(v_p2::text,'-') || ', ' || coalesce(v_date::text,'-'));

  -- customer order (anon) -> awaiting_quote
  v_payload := jsonb_build_object(
    'name', 'TEST B6', 'phone', '0123456789', 'type', 'delivery', 'mode', 'set', 'slot', '1013',
    'date', v_date::text, 'address', '10, Lorong 17, Taman Patani Jaya, 08000 Sungai Petani, Kedah',
    'items', jsonb_build_array(jsonb_build_object('code', v_c1, 'qty', 2, 'opts', '{}'::jsonb)));
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  execute 'set local role anon';
  r := public.slc_submit_order(v_token, v_payload);
  execute 'reset role';
  v_order := (r->>'order_id')::uuid; v_inv := (r->>'invoice_id')::uuid; v_track := r->>'tracking_token';
  insert into _t(step, ok, detail) values ('fixture order awaiting_quote', r->>'status' = 'awaiting_quote', r->>'status');

  -- 1) anon cannot call it
  execute 'set local role anon';
  v_ok := false; v_err := null;
  begin perform public.slc_owner_update_items(v_order, jsonb_build_array(jsonb_build_object('code', v_c2, 'qty', 1)));
  exception when others then v_ok := true; v_err := sqlerrm; end;
  execute 'reset role';
  insert into _t(step, ok, detail) values ('anon rejected', v_ok, coalesce(v_err,'(no error!)'));

  -- 2) non-owner authenticated rejected
  perform set_config('request.jwt.claims', json_build_object('sub', gen_random_uuid(), 'role', 'authenticated', 'email', 'nobody@example.invalid')::text, true);
  execute 'set local role authenticated';
  v_ok := false; v_err := null;
  begin perform public.slc_owner_update_items(v_order, jsonb_build_array(jsonb_build_object('code', v_c2, 'qty', 1)));
  exception when others then v_ok := true; v_err := sqlerrm; end;
  execute 'reset role';
  insert into _t(step, ok, detail) values ('non-owner rejected', v_ok, coalesce(v_err,'(no error!)'));

  -- 3) owner: validation errors
  perform set_config('request.jwt.claims', json_build_object('sub', v_owner, 'role', 'authenticated', 'email', v_owner_email)::text, true);
  for i in 1..31 loop v_big := v_big || jsonb_build_array(jsonb_build_object('code', v_c1, 'qty', 1)); end loop;
  execute 'set local role authenticated';
  v_ok := true; v_err := '';
  begin perform public.slc_owner_update_items(v_order, '[]'::jsonb); v_ok := false; v_err := v_err || 'empty passed; ';
  exception when others then if sqlerrm <> 'Cart is empty' then v_ok := false; v_err := v_err || sqlerrm || '; '; end if; end;
  begin perform public.slc_owner_update_items(v_order, null); v_ok := false; v_err := v_err || 'null passed; ';
  exception when others then if sqlerrm <> 'Cart is empty' then v_ok := false; v_err := v_err || sqlerrm || '; '; end if; end;
  begin perform public.slc_owner_update_items(v_order, v_big); v_ok := false; v_err := v_err || '31 lines passed; ';
  exception when others then if sqlerrm <> 'Too many items' then v_ok := false; v_err := v_err || sqlerrm || '; '; end if; end;
  begin perform public.slc_owner_update_items(v_order, jsonb_build_array(jsonb_build_object('code', v_c1, 'qty', 0))); v_ok := false; v_err := v_err || 'qty 0 passed; ';
  exception when others then if sqlerrm <> 'Invalid quantity' then v_ok := false; v_err := v_err || sqlerrm || '; '; end if; end;
  begin perform public.slc_owner_update_items(v_order, jsonb_build_array(jsonb_build_object('code', v_c1, 'qty', 51))); v_ok := false; v_err := v_err || 'qty 51 passed; ';
  exception when others then if sqlerrm <> 'Invalid quantity' then v_ok := false; v_err := v_err || sqlerrm || '; '; end if; end;
  begin perform public.slc_owner_update_items(v_order, jsonb_build_array(jsonb_build_object('code', v_c1, 'qty', 1.5))); v_ok := false; v_err := v_err || 'qty 1.5 passed; ';
  exception when others then if sqlerrm <> 'Invalid quantity' then v_ok := false; v_err := v_err || sqlerrm || '; '; end if; end;
  begin perform public.slc_owner_update_items(v_order, jsonb_build_array(jsonb_build_object('code', 'ABC-1', 'qty', 1))); v_ok := false; v_err := v_err || 'ABC-1 passed; ';
  exception when others then if sqlerrm <> 'Invalid item' then v_ok := false; v_err := v_err || sqlerrm || '; '; end if; end;
  begin perform public.slc_owner_update_items(v_order, jsonb_build_array(jsonb_build_object('code', 'SLC-DELIVERY', 'qty', 1))); v_ok := false; v_err := v_err || 'SLC-DELIVERY passed; ';
  exception when others then if sqlerrm <> 'Invalid item' then v_ok := false; v_err := v_err || sqlerrm || '; '; end if; end;
  begin perform public.slc_owner_update_items(v_order, jsonb_build_array(jsonb_build_object('code', 'SLC-NOPE-999', 'qty', 1))); v_ok := false; v_err := v_err || 'SLC-NOPE passed; ';
  exception when others then if sqlerrm not like 'Item not available:%' then v_ok := false; v_err := v_err || sqlerrm || '; '; end if; end;
  execute 'reset role';
  select * into v_o from public.slc_orders where id = v_order;
  insert into _t(step, ok, detail) values
    ('validation: empty/null/31/qty 0,51,1.5/bad code/SLC-DELIVERY/unknown', v_ok, nullif(v_err, '')),
    ('validation: order unchanged after errors', jsonb_array_length(v_o.items) = 1 and v_o.items->0->>'code' = v_c1, jsonb_array_length(v_o.items)::text);

  -- 4) owner: valid edit -> c1 x1 + c2 x3 (with opts/note)
  execute 'set local role authenticated';
  r := public.slc_owner_update_items(v_order, jsonb_build_array(
    jsonb_build_object('code', v_c1, 'qty', 1, 'opts', jsonb_build_object('nasi','Nasi Putih'), 'note', 'kurang pedas'),
    jsonb_build_object('code', v_c2, 'qty', 3)));
  execute 'reset role';
  select * into v_o from public.slc_orders where id = v_order;
  select * into v_i from public.invoices where id = v_inv;
  select count(*) into v_cnt from public.invoice_items where invoice_id = v_inv;
  insert into _t(step, ok, detail) values
    ('edit: returns ok + food_total', r->>'ok' = 'true' and (r->>'food_total')::numeric = round(v_p1 + 3*v_p2, 2), r->>'food_total'),
    ('edit: slc_orders.items rebuilt (2 lines, opts/note kept)', jsonb_array_length(v_o.items) = 2 and v_o.items->1->>'code' = v_c2
        and (v_o.items->1->>'qty')::numeric = 3 and v_o.items->0->'opts'->>'nasi' = 'Nasi Putih' and v_o.items->0->>'note' = 'kurang pedas', v_o.items::text),
    ('edit: status still awaiting_quote, fee 0', v_o.status = 'awaiting_quote' and v_o.delivery_fee = 0, v_o.status || ' / ' || v_o.delivery_fee),
    ('edit: invoice_items = 2 lines', v_cnt = 2, v_cnt::text),
    ('edit: invoice subtotal/total/balance', v_i.subtotal = round(v_p1 + 3*v_p2, 2) and v_i.total = v_i.subtotal and v_i.balance = v_i.total,
        v_i.subtotal || ' / ' || v_i.total || ' / ' || v_i.balance),
    ('edit: event items_edited', exists(select 1 from public.slc_order_events where order_id = v_order and note = 'items_edited' and status = 'awaiting_quote'), '');
  execute 'set local role anon';
  v_tr := public.slc_track_order(v_track);
  execute 'reset role';
  insert into _t(step, ok, detail) values ('track: food_total updated', (v_tr->>'food_total')::numeric = round(v_p1 + 3*v_p2, 2), v_tr->>'food_total');

  -- 5) quote sent (fee 7) -> editing blocked, totals intact
  execute 'set local role authenticated';
  perform public.slc_owner_set_status(v_order, 'awaiting_payment', 7);
  v_ok := false; v_err := null;
  begin perform public.slc_owner_update_items(v_order, jsonb_build_array(jsonb_build_object('code', v_c1, 'qty', 5)));
  exception when others then v_ok := sqlerrm = 'Items can only be edited while awaiting quote'; v_err := sqlerrm; end;
  execute 'reset role';
  select * into v_i from public.invoices where id = v_inv;
  insert into _t(step, ok, detail) values
    ('after quote: edit rejected', v_ok, coalesce(v_err,'(no error!)')),
    ('after quote: invoice total = food + 7', v_i.total = round(v_p1 + 3*v_p2, 2) + 7, v_i.total::text);

  -- 6) cancelled order -> rejected; unknown id -> Order not found
  execute 'set local role authenticated';
  perform public.slc_owner_cancel_order(v_order, 'Pelanggan batal');
  v_ok := false;
  begin perform public.slc_owner_update_items(v_order, jsonb_build_array(jsonb_build_object('code', v_c1, 'qty', 1)));
  exception when others then v_ok := sqlerrm = 'Items can only be edited while awaiting quote'; end;
  begin perform public.slc_owner_update_items(gen_random_uuid(), jsonb_build_array(jsonb_build_object('code', v_c1, 'qty', 1))); v_ok := false;
  exception when others then v_ok := v_ok and sqlerrm = 'Order not found'; end;
  execute 'reset role';
  insert into _t(step, ok, detail) values ('cancelled + unknown order rejected', v_ok, '');
end
$test$;

-- 7) grants
insert into _t(step, ok, detail)
select 'grant: NOT executable by anon', not has_function_privilege('anon', 'public.slc_owner_update_items(uuid,jsonb)', 'EXECUTE'), ''
union all
select 'grant: executable by authenticated', has_function_privilege('authenticated', 'public.slc_owner_update_items(uuid,jsonb)', 'EXECUTE'), ''
union all
select 'grant: list', true, string_agg(grantee || ':' || privilege_type, ', ')
  from information_schema.routine_privileges where routine_schema = 'public' and routine_name = 'slc_owner_update_items';

-- Show results as an error (SQL Editor shows only the last statement); the exception also forces the rollback.
DO $$ declare r text; begin
  select string_agg(n || '. ' || case when ok then 'PASS' else 'FAIL' end || ' — ' || step || coalesce(' (' || nullif(detail, '') || ')', ''), E'\n' order by n) into r from _t;
  raise exception E'TEST RESULTS (all rolled back):\n%', r;
end $$;
ROLLBACK;
