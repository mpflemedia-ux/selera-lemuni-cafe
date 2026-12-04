-- slc_submit_order rate limit — dry run. Everything below runs in ONE transaction and is rolled back: nothing is kept.
-- Run the whole file in the Supabase SQL Editor. The results appear in the ERROR panel as
-- "TEST RESULTS (all rolled back): ..." — that error is intentional (it forces the rollback).
BEGIN;

create temp table _t (n serial, step text, ok boolean, detail text) on commit drop;

-- 0) the live definition is the expected base (old limits 8 / 40, unconditional log insert)
insert into _t(step, ok, detail)
select 'base: live slc_submit_order has old limits (8 / 40)',
       d like '%v_recent >= 8 then%' and d like '%v_hour_count >= 40 then%' and d not like '%if not v_owner_manual then%',
       md5(d)
  from (select pg_get_functiondef('public.slc_submit_order(text,jsonb)'::regprocedure) d) x;
-- 0b) dependency: the 20-second double-tap guard trigger exists and is enabled (left unchanged by this migration)
insert into _t(step, ok, detail)
select 'base: trigger slc_orders_prevent_dup_submit exists + enabled',
       count(*) = 1 and bool_and(tg.tgenabled::text <> 'D'),
       coalesce(string_agg(tg.tgname::text || ' tgenabled=' || tg.tgenabled::text, ', '), '(missing)')
  from pg_trigger tg
 where tg.tgrelid = 'public.slc_orders'::regclass and tg.tgname = 'slc_orders_prevent_dup_submit' and not tg.tgisinternal;

CREATE OR REPLACE FUNCTION public.slc_submit_order(p_token text, p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare
  s public.slc_settings;
  tn public.tenants%rowtype;
  v_name text;
  v_phone text;
  v_phone_norm text;
  v_type text;
  v_addr text;
  v_mode text;
  v_slot text;
  v_date date;
  v_notes text;
  v_items jsonb;
  v_days jsonb;
  v_item jsonb;
  v_day jsonb;
  v_code text;
  v_qty numeric;
  v_prod public.products%rowtype;
  v_pkg public.products%rowtype;
  v_line numeric;
  v_food_total numeric := 0;
  v_fee numeric := 0;
  v_total numeric := 0;
  v_built_items jsonb := '[]'::jsonb;
  v_line_no int := 0;
  v_cust uuid;
  v_cust_code text;
  v_order uuid;
  v_track text;
  v_inv uuid;
  v_inv_ref text;
  v_receipt text;
  v_yymm text;
  v_branch uuid;
  v_book uuid;
  v_book_ids uuid[] := '{}';
  v_starts timestamptz;
  v_ends timestamptz;
  v_svc uuid;
  v_phone_hash text;
  v_recent int;
  v_hour_count int;
  v_day_date date;
  v_pkg_days int := 0;
  v_lat numeric;
  v_lng numeric;
  v_dist numeric;
  v_dsrc text;
  v_max_km numeric := 0;
  v_fee_cfg jsonb;
  v_km_label text;
  v_origin_lat numeric;
  v_origin_lng numeric;
  v_bound numeric;
  v_owner_manual boolean := false;
begin
  s := public.slc_settings_for_token(p_token);
  select * into tn from public.tenants where id = s.tenant_id and deleted_at is null and is_active is distinct from false;
  if not found then raise exception 'Menu not found'; end if;

  if p_payload is null or jsonb_typeof(p_payload) <> 'object' then
    raise exception 'Invalid payload';
  end if;

  v_owner_manual := lower(coalesce(p_payload->>'owner_manual', '')) in ('true', 't', '1', 'yes');
  if v_owner_manual then
    begin
      if public.slc_require_owner_tenant() is distinct from s.tenant_id then
        raise exception 'Owner session required';
      end if;
    exception when others then
      raise exception 'Owner session required';
    end;
  end if;

  v_name := trim(both from coalesce(p_payload->>'name', ''));
  v_phone := trim(both from coalesce(p_payload->>'phone', ''));
  v_phone_norm := public.slc_normalize_phone(v_phone);
  v_addr := nullif(trim(both from coalesce(p_payload->>'address', '')), '');
  v_type := public.slc_normalize_order_type(s.payload, p_payload->>'type', v_addr);
  v_mode := lower(coalesce(p_payload->>'mode', 'set'));
  v_slot := nullif(trim(both from coalesce(p_payload->>'slot', '')), '');
  v_notes := nullif(trim(both from coalesce(p_payload->>'notes', '')), '');
  v_items := coalesce(p_payload->'items', '[]'::jsonb);
  v_days := coalesce(p_payload->'days', '[]'::jsonb);

  if length(v_name) < 2 or length(v_name) > 80 then raise exception 'Name required'; end if;
  if v_phone_norm is null or length(v_phone_norm) < 8 or length(v_phone_norm) > 15 then
    raise exception 'Valid phone required';
  end if;
  if v_mode not in ('set', 'package') then raise exception 'Invalid mode'; end if;
  if v_mode = 'package' and lower(coalesce(nullif(trim(both from s.payload->>'packageEnabled'), ''), 'false')) not in ('true', 't', '1', 'yes') then
    raise exception 'Package orders are not available';
  end if;

  if s.tenant_id = '299d7a89-abe9-45bf-9368-b0a91d96b8cc'::uuid and v_mode = 'set' then
    v_slot := public.slc_canonical_set_slot(s.tenant_id, s.payload, v_slot);
  end if;

  v_phone_hash := encode(sha256(convert_to(s.tenant_id::text || ':' || v_phone_norm, 'UTF8')), 'hex');
  if not v_owner_manual then
    select count(*) into v_recent from public.slc_submit_log
      where tenant_id = s.tenant_id and phone_hash = v_phone_hash and created_at > now() - interval '6 hours';
    if v_recent >= 12 then raise exception 'Too many orders from this number. Please try later.'; end if;
    select count(*) into v_hour_count from public.slc_submit_log
      where tenant_id = s.tenant_id and created_at > now() - interval '1 hour';
    if v_hour_count >= 60 then raise exception 'Cafe is busy. Please try later.'; end if;
  end if;

  if v_mode = 'package' then
    if jsonb_typeof(v_days) <> 'array' or jsonb_array_length(v_days) < 1 then
      raise exception 'Pick at least one package date';
    end if;
    if jsonb_array_length(v_days) > 21 then raise exception 'Too many package days'; end if;
    select * into v_pkg from public.products
      where tenant_id = s.tenant_id and code = 'SLC-PKG-DAY' and deleted_at is null and is_active is distinct from false;
    if not found then raise exception 'Package product not configured'; end if;
    for v_day in select value from jsonb_array_elements(v_days)
    loop
      begin
        v_day_date := (v_day->>'date')::date;
      exception when others then
        raise exception 'Invalid package date';
      end;
      if not v_owner_manual and not public.slc_is_orderable_date(v_day_date, s.payload) then
        raise exception 'Date not available (weekdays only, order one day ahead)';
      end if;
      v_pkg_days := v_pkg_days + 1;
    end loop;
    v_food_total := round(v_pkg_days * coalesce(v_pkg.unit_price, 0), 2);
    v_date := (v_days->0->>'date')::date;
    v_built_items := jsonb_build_array(jsonb_build_object(
      'code', v_pkg.code, 'name', coalesce(nullif(btrim(v_pkg.name_bm), ''), v_pkg.name_en), 'qty', v_pkg_days,
      'unit_price', v_pkg.unit_price, 'line_total', v_food_total
    ));
  else
    begin
      v_date := nullif(p_payload->>'date', '')::date;
    exception when others then
      raise exception 'Invalid date';
    end;
    if not v_owner_manual and not public.slc_is_orderable_date(v_date, s.payload) then
      raise exception 'Date not available (weekdays only, order one day ahead)';
    end if;
    if jsonb_typeof(v_items) <> 'array' or jsonb_array_length(v_items) < 1 then
      raise exception 'Cart is empty';
    end if;
    if jsonb_array_length(v_items) > 30 then raise exception 'Too many items'; end if;
    for v_item in select value from jsonb_array_elements(v_items)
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
      if v_code is null or v_code = '' or v_code not like 'SLC-%' then
        raise exception 'Invalid item';
      end if;
      select * into v_prod from public.products
        where tenant_id = s.tenant_id and code = v_code and deleted_at is null
          and is_active is distinct from false and is_sellable is distinct from false;
      if not found then raise exception 'Item not available: %', v_code; end if;
      v_line := round(v_qty * coalesce(v_prod.unit_price, 0), 2);
      v_food_total := v_food_total + v_line;
      v_built_items := v_built_items || jsonb_build_array(jsonb_build_object(
        'id', v_prod.id, 'code', v_prod.code, 'name', coalesce(nullif(btrim(v_prod.name_bm), ''), v_prod.name_en),
        'qty', v_qty, 'unit_price', v_prod.unit_price, 'line_total', v_line,
        'opts', coalesce(v_item->'opts', '{}'::jsonb),
        'note', nullif(v_item->>'note', '')
      ));
    end loop;
  end if;

  -- Quote workflow (2026-12-04): delivery fee is no longer calculated from distance.
  -- Kak Nur quotes the fee later via slc_owner_set_status; lat/lng are optional.
  v_fee := 0;
  v_lat := null;
  v_lng := null;
  v_dist := null;
  v_dsrc := null;
  if v_type = 'delivery' then
    if v_addr is null or length(v_addr) < 4 then
      raise exception 'Delivery address required';
    end if;
    begin
      v_lat := nullif(trim(both from coalesce(p_payload->>'lat', p_payload->>'deliveryLat', '')), '')::numeric;
      v_lng := nullif(trim(both from coalesce(p_payload->>'lng', p_payload->>'deliveryLng', '')), '')::numeric;
      v_dist := nullif(trim(both from coalesce(p_payload->>'distance_km', p_payload->>'distanceKm', '')), '')::numeric;
    exception when others then
      raise exception 'Invalid delivery location';
    end;
    v_dsrc := lower(nullif(trim(both from coalesce(p_payload->>'distance_source', p_payload->>'distanceSource', '')), ''));
    if v_dsrc is not null and v_dsrc not in ('osrm', 'haversine') then
      v_dsrc := null;
    end if;
    if (v_lat is null) <> (v_lng is null) then
      raise exception 'Invalid delivery location';
    end if;
    if v_lat is not null and (v_lat < -90 or v_lat > 90 or v_lng < -180 or v_lng > 180) then
      raise exception 'Invalid delivery location';
    end if;
    if v_dist is not null and (v_dist < 0 or v_dist > 200) then
      v_dist := null;
    end if;
    if v_dist is null then
      v_dsrc := null;
    end if;
  end if;
  v_total := v_food_total + v_fee;
  v_yymm := to_char(now() at time zone 'Asia/Kuala_Lumpur', 'YYMM');

  select id into v_branch from public.branches
    where tenant_id = s.tenant_id and deleted_at is null
    order by is_hq desc nulls last, created_at
    limit 1;

  select id into v_cust from public.customers
    where tenant_id = s.tenant_id and deleted_at is null
      and public.slc_normalize_phone(phone) = v_phone_norm
    order by created_at desc
    limit 1;
  if v_cust is null then
    v_cust_code := 'SLC-CUS-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    insert into public.customers (tenant_id, code, customer_type, name, phone, address_line1, city, state, source, category, is_active)
    values (s.tenant_id, v_cust_code, 'individual', v_name, v_phone, v_addr, tn.city, tn.state, 'online-menu', 'cafe', true)
    returning id into v_cust;
  else
    update public.customers
      set name = coalesce(nullif(name, ''), v_name),
          address_line1 = coalesce(v_addr, address_line1)
      where id = v_cust;
  end if;

  v_track := encode(gen_random_bytes(24), 'hex');
  v_receipt := public.generate_ref_no(s.tenant_id, 'SLC', v_yymm);
  v_inv_ref := public.generate_ref_no(s.tenant_id, 'INV', v_yymm);

  insert into public.invoices (
    tenant_id, branch_id, customer_id, customer_name, customer_addr,
    ref_no, status, invoice_type, issue_date, due_date,
    subtotal, discount_amt, tax_total, rounding, total, paid_amt, balance,
    notes, currency, terms
  ) values (
    s.tenant_id, v_branch, v_cust, v_name, coalesce(v_addr, tn.city),
    v_inv_ref, 'unpaid', 'invoice', public.slc_today_my(), public.slc_today_my(),
    v_food_total, 0, 0, 0, v_total, 0, v_total,
    'Online order ' || v_receipt, coalesce(tn.currency, 'MYR'), tn.invoice_terms
  ) returning id into v_inv;

  if v_mode = 'package' then
    v_line_no := 1;
    insert into public.invoice_items (tenant_id, invoice_id, line_no, product_id, code, description, qty, unit, unit_price, tax_rate, tax_amt, line_total)
    values (s.tenant_id, v_inv, v_line_no, v_pkg.id, v_pkg.code, coalesce(nullif(btrim(v_pkg.name_bm), ''), v_pkg.name_en) || ' × ' || v_pkg_days || ' hari', v_pkg_days, 'day', v_pkg.unit_price, 0, 0, v_food_total);
  else
    for v_item in select value from jsonb_array_elements(v_built_items)
    loop
      v_line_no := v_line_no + 1;
      insert into public.invoice_items (tenant_id, invoice_id, line_no, product_id, code, description, qty, unit, unit_price, tax_rate, tax_amt, line_total)
      values (
        s.tenant_id, v_inv, v_line_no,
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
  end if;

  if v_fee > 0 then
    v_km_label := 'Caj hantar';
    if v_dist is not null then
      v_km_label := v_km_label || ' (' || trim(to_char(round(v_dist, 1), 'FM999990.0')) || ' km)';
    end if;
    insert into public.invoice_items (tenant_id, invoice_id, line_no, code, description, qty, unit, unit_price, tax_rate, tax_amt, line_total)
    values (s.tenant_id, v_inv, 90, 'SLC-DELIVERY', v_km_label, 1, 'trip', v_fee, 0, 0, v_fee);
  end if;

  select id into v_svc from public.booking_services
    where tenant_id = s.tenant_id and name = 'Tempahan Makanan Berpantang'
    limit 1;

  if v_mode = 'package' then
    for v_day in select value from jsonb_array_elements(v_days)
    loop
      v_day_date := (v_day->>'date')::date;
      v_starts := ((v_day_date::text || ' 09:00')::timestamp at time zone 'Asia/Kuala_Lumpur');
      v_ends := ((v_day_date::text || ' 13:00')::timestamp at time zone 'Asia/Kuala_Lumpur');
      insert into public.bookings (
        tenant_id, service_id, customer_id, customer_name, customer_phone,
        starts_at, ends_at, status, invoice_id, notes
      ) values (
        s.tenant_id, v_svc, v_cust, v_name, v_phone,
        v_starts, v_ends, 'pending_payment', v_inv,
        'slc-order'
      ) returning id into v_book;
      v_book_ids := v_book_ids || v_book;
    end loop;
  else
    v_starts := ((v_date::text || ' 09:00')::timestamp at time zone 'Asia/Kuala_Lumpur');
    v_ends := ((v_date::text || ' 13:00')::timestamp at time zone 'Asia/Kuala_Lumpur');
    insert into public.bookings (
      tenant_id, service_id, customer_id, customer_name, customer_phone,
      starts_at, ends_at, status, invoice_id, notes
    ) values (
      s.tenant_id, v_svc, v_cust, v_name, v_phone,
      v_starts, v_ends, 'pending_payment', v_inv,
      'slc-order'
    ) returning id into v_book;
    v_book_ids := v_book_ids || v_book;
  end if;

  insert into public.slc_orders (
    tenant_id, customer_id, invoice_id, booking_ids, receipt_no, tracking_token,
    status, order_type, mode, slot, primary_date, delivery_fee, delivery_address,
    delivery_lat, delivery_lng, distance_km, distance_source,
    customer_name, customer_phone, items, days, notes, payment_review, paid, payload
  ) values (
    s.tenant_id, v_cust, v_inv, v_book_ids, v_receipt, v_track,
    case when v_type = 'delivery' and not v_owner_manual then 'awaiting_quote' else 'awaiting_payment' end, v_type, v_mode, v_slot, v_date, v_fee, v_addr,
    v_lat, v_lng, v_dist, v_dsrc,
    v_name, v_phone, v_built_items, coalesce(v_days, '[]'::jsonb), v_notes, 'none', false,
    p_payload
  ) returning id into v_order;

  insert into public.slc_order_events (tenant_id, order_id, status, note)
  values (s.tenant_id, v_order, case when v_type = 'delivery' and not v_owner_manual then 'awaiting_quote' else 'awaiting_payment' end, 'submitted');

  if not v_owner_manual then
    insert into public.slc_submit_log (tenant_id, phone_hash) values (s.tenant_id, v_phone_hash);
  end if;

  return jsonb_build_object(
    'order_id', v_order,
    'tracking_token', v_track,
    'receipt_no', v_receipt,
    'invoice_id', v_inv,
    'invoice_ref', v_inv_ref,
    'total', v_total,
    'food_total', v_food_total,
    'delivery_fee', v_fee,
    'distance_km', v_dist,
    'status', case when v_type = 'delivery' and not v_owner_manual then 'awaiting_quote' else 'awaiting_payment' end
  );
end;
$function$;


-- ======================= TESTS (all inside this transaction) =======================
do $test$
declare
  v_tid uuid := '299d7a89-abe9-45bf-9368-b0a91d96b8cc';
  v_token text := 'f64a25a2c0f998b22c9e973e9d22d06c51bc5ccfeed1800e';
  v_owner uuid; v_owner_email text; v_c1 text; v_set jsonb; v_date date;
  v_phone text; v_payload jsonb; r jsonb;
  v_log0 int; v_log1 int; v_hour0 int; v_ok int; v_err text; v_bad text;
begin
  select up.id, au.email into v_owner, v_owner_email
    from public.user_profiles up left join auth.users au on au.id = up.id
    where up.tenant_id = v_tid and lower(coalesce(up.role,'')) in ('owner','admin') limit 1;
  select code into v_c1 from public.products
    where tenant_id = v_tid and code like 'SLC-%' and code not in ('SLC-PKG-DAY','SLC-DELIVERY')
      and deleted_at is null and is_active is distinct from false and is_sellable is distinct from false
    order by code limit 1;
  select payload into v_set from public.slc_settings where tenant_id = v_tid;
  select d::date into v_date from generate_series(current_date + 1, current_date + 30, interval '1 day') d
    where public.slc_is_orderable_date(d::date, v_set) order by d limit 1;
  -- fresh random phone (no history in slc_submit_log)
  v_phone := '011' || lpad((floor(random() * 100000000))::bigint::text, 8, '0');
  select count(*) into v_hour0 from public.slc_submit_log where tenant_id = v_tid and created_at > now() - interval '1 hour';
  insert into _t(step, ok, detail) values ('fixtures: owner, item, date, phone; cafe log last hour < 48',
    v_owner is not null and v_c1 is not null and v_date is not null and v_hour0 < 48,
    coalesce(v_owner_email,'-') || ', ' || coalesce(v_c1,'-') || ', ' || coalesce(v_date::text,'-') || ', ' || v_phone || ', log/hour=' || v_hour0);

  v_payload := jsonb_build_object(
    'name', 'TEST RateLimit', 'phone', v_phone, 'type', 'delivery', 'mode', 'set', 'slot', '1013',
    'date', v_date::text, 'address', '1, Jalan Test, Taman Test, 08000 Sungai Petani, Kedah',
    'items', jsonb_build_array(jsonb_build_object('code', v_c1, 'qty', 1, 'opts', '{}'::jsonb)));

  -- 1) owner session: 15 owner_manual orders for the same phone -> all succeed, log does not grow
  select count(*) into v_log0 from public.slc_submit_log where tenant_id = v_tid;
  perform set_config('request.jwt.claims', json_build_object('sub', v_owner, 'role', 'authenticated', 'email', v_owner_email)::text, true);
  execute 'set local role authenticated';
  v_ok := 0; v_err := null;
  for i in 1..15 loop
    begin
      -- unique item note per call so the 20s dup guard (same phone/date/items) never fires
      r := public.slc_submit_order(v_token, jsonb_set(v_payload, '{items,0,note}', to_jsonb('rl-owner-' || i)) || jsonb_build_object('owner_manual', true));
      if r->>'status' = 'awaiting_payment' then v_ok := v_ok + 1; end if;
    exception when others then v_err := coalesce(v_err, '#' || i || ': ' || sqlerrm);
    end;
  end loop;
  execute 'reset role';
  select count(*) into v_log1 from public.slc_submit_log where tenant_id = v_tid;
  insert into _t(step, ok, detail) values
    ('owner_manual: 15 orders same phone all succeed', v_ok = 15, v_ok || '/15' || coalesce(' ' || v_err, '')),
    ('owner_manual: slc_submit_log not grown', v_log1 = v_log0, v_log0 || ' -> ' || v_log1);

  -- 2) anon customer: orders 1..12 succeed, 13th -> Too many orders
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  execute 'set local role anon';
  v_ok := 0; v_bad := null;
  for i in 1..12 loop
    begin
      r := public.slc_submit_order(v_token, jsonb_set(v_payload, '{items,0,note}', to_jsonb('rl-cust-' || i)));
      if r->>'status' = 'awaiting_quote' then v_ok := v_ok + 1; end if;
    exception when others then v_bad := coalesce(v_bad, '#' || i || ': ' || sqlerrm);
    end;
  end loop;
  v_err := null;
  begin
    perform public.slc_submit_order(v_token, jsonb_set(v_payload, '{items,0,note}', to_jsonb('rl-cust-13'::text)));
  exception when others then v_err := sqlerrm;
  end;
  execute 'reset role';
  select count(*) into v_log1 from public.slc_submit_log where tenant_id = v_tid;
  insert into _t(step, ok, detail) values
    ('customer: orders 1-12 same phone succeed', v_ok = 12, v_ok || '/12' || coalesce(' ' || v_bad, '')),
    ('customer: 13th rejected Too many orders', v_err = 'Too many orders from this number. Please try later.', coalesce(v_err, '(no error!)')),
    ('customer: 12 rows logged', v_log1 = v_log0 + 12, v_log0 || ' -> ' || v_log1);

  -- 3) owner session again: still not blocked even though the customer quota for this phone is full
  perform set_config('request.jwt.claims', json_build_object('sub', v_owner, 'role', 'authenticated', 'email', v_owner_email)::text, true);
  execute 'set local role authenticated';
  v_err := null;
  begin
    r := public.slc_submit_order(v_token, jsonb_set(v_payload, '{items,0,note}', to_jsonb('rl-owner-after'::text)) || jsonb_build_object('owner_manual', true));
  exception when others then v_err := sqlerrm;
  end;
  execute 'reset role';
  insert into _t(step, ok, detail) values ('owner_manual after customer quota full -> still allowed', v_err is null and r->>'status' = 'awaiting_payment', coalesce(v_err, r->>'status'));

  -- 3b) dup guard still active: same payload twice in a row (owner session) -> 2nd rejected
  execute 'set local role authenticated';
  v_bad := null; v_err := null;
  begin
    r := public.slc_submit_order(v_token, jsonb_set(v_payload, '{items,0,note}', to_jsonb('rl-dup'::text)) || jsonb_build_object('owner_manual', true));
  exception when others then v_bad := sqlerrm;
  end;
  begin
    perform public.slc_submit_order(v_token, jsonb_set(v_payload, '{items,0,note}', to_jsonb('rl-dup'::text)) || jsonb_build_object('owner_manual', true));
  exception when others then v_err := sqlerrm;
  end;
  execute 'reset role';
  insert into _t(step, ok, detail) values ('dup guard: same payload twice -> 1st ok, 2nd Order already submitted',
    v_bad is null and v_err = 'Order already submitted. Please wait a moment.',
    '1st: ' || coalesce(v_bad, 'ok') || ' | 2nd: ' || coalesce(v_err, '(no error!)'));

  -- 4) anon with owner_manual=true -> Owner session required
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  execute 'set local role anon';
  v_err := null;
  begin
    perform public.slc_submit_order(v_token, (v_payload - 'phone') || jsonb_build_object('phone', '0129876543', 'owner_manual', true));
  exception when others then v_err := sqlerrm;
  end;
  execute 'reset role';
  insert into _t(step, ok, detail) values ('anon owner_manual=true -> Owner session required', v_err = 'Owner session required', coalesce(v_err, '(no error!)'));
end
$test$;

-- 5) grants unchanged (anon still allowed to submit)
insert into _t(step, ok, detail)
select 'grant: anon can still execute slc_submit_order', has_function_privilege('anon', 'public.slc_submit_order(text,jsonb)', 'EXECUTE'), ''
union all
select 'grant: list', true, string_agg(grantee || ':' || privilege_type, ', ')
  from information_schema.routine_privileges where routine_schema = 'public' and routine_name = 'slc_submit_order';

-- Show results as an error (SQL Editor shows only the last statement); the exception also forces the rollback.
DO $$ declare r text; begin
  select string_agg(n || '. ' || case when ok then 'PASS' else 'FAIL' end || ' — ' || step || coalesce(' (' || nullif(detail, '') || ')', ''), E'\n' order by n) into r from _t;
  raise exception E'TEST RESULTS (all rolled back):\n%', r;
end $$;
ROLLBACK;
