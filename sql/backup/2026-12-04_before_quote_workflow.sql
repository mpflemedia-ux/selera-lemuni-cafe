-- RAW BACKUP — pg_get_functiondef() as returned by production (project wjqhhnjlgoigoagsnsen)
-- Taken 2026-12-04, before the "Sebut Harga" (awaiting_quote) workflow change.
-- Restore: run the CREATE OR REPLACE block of the function to roll it back. CREATE OR REPLACE keeps existing GRANTs.
--
-- GRANT EXECUTE at backup time:
--   slc_submit_order           : anon, authenticated, service_role, postgres
--   slc_track_order            : anon, authenticated, service_role, postgres
--   slc_owner_set_status       : authenticated, service_role, postgres
--   slc_owner_confirm_payment  : authenticated, service_role, postgres
--   slc_owner_reject_proof     : authenticated, service_role, postgres
--   (cancel_booking / _booking_sync_planner included for reference only — not changed)
-- Constraints: slc_orders.status no CHECK; slc_orders.delivery_fee NOT NULL DEFAULT 0;
--   invoices only CHECK(channel IN ('retail','event','platform')).
-- Status counts at backup: invoices draft 6, paid 39, partial 4, sent 3, unpaid 32;
--   bookings cancelled 11, confirmed 11, expired 12, hold 1.

-- ============================================================
-- slc_submit_order(p_token text, p_payload jsonb)
-- ============================================================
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
  select count(*) into v_recent from public.slc_submit_log
    where tenant_id = s.tenant_id and phone_hash = v_phone_hash and created_at > now() - interval '6 hours';
  if v_recent >= 8 then raise exception 'Too many orders from this number. Please try later.'; end if;
  select count(*) into v_hour_count from public.slc_submit_log
    where tenant_id = s.tenant_id and created_at > now() - interval '1 hour';
  if v_hour_count >= 40 then raise exception 'Cafe is busy. Please try later.'; end if;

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

  -- Fee and location logic (identical to original)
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
    if v_lat is null or v_lng is null then
      raise exception 'Delivery location required';
    end if;
    if v_lat < -90 or v_lat > 90 or v_lng < -180 or v_lng > 180 then
      raise exception 'Invalid delivery location';
    end if;
    begin
      v_origin_lat := coalesce(nullif(s.payload->>'cafeLat', '')::numeric, 5.603254);
      v_origin_lng := coalesce(nullif(s.payload->>'cafeLng', '')::numeric, 100.484691);
    exception when others then
      v_origin_lat := 5.603254;
      v_origin_lng := 100.484691;
    end;
    v_bound := public.slc_haversine_km(v_origin_lat, v_origin_lng, v_lat, v_lng) * 1.3;
    if v_bound < 0 then v_bound := 0; end if;
    if v_bound > 200 then v_bound := 200; end if;
    if v_dist is null then v_dist := 0; end if;
    if v_dist < 0 then v_dist := 0; end if;
    if v_dist > 200 then v_dist := 200; end if;
    if v_dsrc = 'osrm' and v_dist + 0.0005 >= (v_bound / 1.3) * 0.85 and v_dist <= v_bound + 0.0005 then
      v_dsrc := 'osrm';
    else
      v_dsrc := 'haversine';
      v_dist := v_bound;
    end if;
    v_dist := round(v_dist, 3);
    if v_dist > 200 then v_dist := 200; end if;

    v_fee_cfg := case when jsonb_typeof(s.payload->'deliveryFee') = 'object' then s.payload->'deliveryFee' else '{}'::jsonb end;
    begin
      v_max_km := coalesce(nullif(v_fee_cfg->>'maxKm', '')::numeric, nullif(s.payload->>'deliveryMaxKm', '')::numeric, 0);
    exception when others then
      v_max_km := 0;
    end;
    if v_max_km > 0 and v_dist > v_max_km then
      raise exception 'Delivery distance is too far';
    end if;

    v_fee := public.slc_calc_delivery_fee(s.payload, v_dist);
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
    'awaiting_payment', v_type, v_mode, v_slot, v_date, v_fee, v_addr,
    v_lat, v_lng, v_dist, v_dsrc,
    v_name, v_phone, v_built_items, coalesce(v_days, '[]'::jsonb), v_notes, 'none', false,
    p_payload
  ) returning id into v_order;

  insert into public.slc_order_events (tenant_id, order_id, status, note)
  values (s.tenant_id, v_order, 'awaiting_payment', 'submitted');

  insert into public.slc_submit_log (tenant_id, phone_hash) values (s.tenant_id, v_phone_hash);

  return jsonb_build_object(
    'order_id', v_order,
    'tracking_token', v_track,
    'receipt_no', v_receipt,
    'invoice_id', v_inv,
    'invoice_ref', v_inv_ref,
    'total', v_total,
    'delivery_fee', v_fee,
    'distance_km', v_dist,
    'status', 'awaiting_payment'
  );
end;
$function$;

-- ============================================================
-- slc_track_order(p_track_token text)
-- ============================================================
CREATE OR REPLACE FUNCTION public.slc_track_order(p_track_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  o public.slc_orders;
  ev jsonb;
  pr jsonb;
begin
  if p_track_token is null or length(trim(p_track_token)) < 16 then
    raise exception 'Invalid tracking token';
  end if;
  select * into o from public.slc_orders
    where tracking_token = trim(p_track_token) and deleted_at is null;
  if not found then raise exception 'Order not found'; end if;

  select coalesce(jsonb_agg(jsonb_build_object('status', e.status, 'at', e.at, 'note', e.note) order by e.at), '[]'::jsonb)
    into ev from public.slc_order_events e where e.order_id = o.id;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', p.id, 'filename', p.filename, 'mime', p.mime, 'size', p.size_bytes,
    'status', p.status, 'reject_reason', p.reject_reason, 'created_at', p.created_at
  ) order by p.created_at), '[]'::jsonb)
    into pr from public.slc_payment_proofs p
    where p.order_id = o.id and p.status <> 'uploading';

  return jsonb_build_object(
    'id', o.id,
    'receipt_no', o.receipt_no,
    'status', o.status,
    'order_type', o.order_type,
    'mode', o.mode,
    'slot', o.slot,
    'primary_date', o.primary_date,
    'delivery_fee', o.delivery_fee,
    'delivery_address', o.delivery_address,
    'delivery_lat', o.delivery_lat,
    'delivery_lng', o.delivery_lng,
    'distance_km', o.distance_km,
    'distance_source', o.distance_source,
    'customer_name', o.customer_name,
    'items', o.items,
    'days', o.days,
    'paid', o.paid,
    'payment_review', o.payment_review,
    'proof_reject_reason', o.proof_reject_reason,
    'events', ev,
    'proofs', pr,
    'created_at', o.created_at
  );
end;
$function$;

-- ============================================================
-- slc_owner_set_status(p_order_id uuid, p_status text, p_delivery_fee numeric)
-- ============================================================
CREATE OR REPLACE FUNCTION public.slc_owner_set_status(p_order_id uuid, p_status text, p_delivery_fee numeric DEFAULT NULL::numeric)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  tid uuid;
  o public.slc_orders;
  allowed text[] := array[
    'awaiting_payment','proof_submitted','payment_confirmed','in_calendar',
    'cooking','ready','rider_booked','rider_collect','on_the_way','done'
  ];
  v_fee numeric;
  v_food numeric;
  v_total numeric;
  v_label text;
begin
  tid := public.slc_require_owner_tenant();
  select * into o from public.slc_orders where id = p_order_id and tenant_id = tid and deleted_at is null;
  if not found then raise exception 'Order not found'; end if;
  if p_status is not null and p_status <> o.status then
    if not (p_status = any(allowed)) then raise exception 'Invalid status'; end if;
    if p_status in ('on_the_way', 'done') and o.paid is distinct from true then
      raise exception 'Cannot mark as on the way or done while unpaid';
    end if;
    update public.slc_orders set status = p_status where id = o.id;
    insert into public.slc_order_events (tenant_id, order_id, status) values (tid, o.id, p_status);
  end if;
  if p_delivery_fee is not null then
    if p_delivery_fee < 0 or p_delivery_fee > 500 then raise exception 'Invalid delivery fee'; end if;
    v_fee := round(p_delivery_fee, 2);
    update public.slc_orders set delivery_fee = v_fee where id = o.id;
    if o.invoice_id is not null then
      delete from public.invoice_items
        where invoice_id = o.invoice_id and tenant_id = tid and code = 'SLC-DELIVERY';
      if v_fee > 0 then
        v_label := 'Caj hantar';
        if o.distance_km is not null then
          v_label := v_label || ' (' || trim(to_char(round(o.distance_km, 1), 'FM999990.0')) || ' km)';
        end if;
        insert into public.invoice_items (tenant_id, invoice_id, line_no, code, description, qty, unit, unit_price, tax_rate, tax_amt, line_total)
        values (tid, o.invoice_id, 90, 'SLC-DELIVERY', v_label, 1, 'trip', v_fee, 0, 0, v_fee);
      end if;
      select coalesce(sum(line_total), 0) into v_food
        from public.invoice_items
        where invoice_id = o.invoice_id and coalesce(code, '') <> 'SLC-DELIVERY';
      v_total := v_food + coalesce(v_fee, 0);
      update public.invoices
        set subtotal = v_food, total = v_total, balance = v_total - coalesce(paid_amt, 0)
        where id = o.invoice_id and tenant_id = tid;
    end if;
  end if;
  select * into o from public.slc_orders where id = p_order_id;
  return jsonb_build_object('ok', true, 'status', o.status, 'delivery_fee', o.delivery_fee);
end;
$function$;

-- ============================================================
-- slc_owner_confirm_payment(p_order_id uuid, p_amount numeric, p_method text)
-- ============================================================
CREATE OR REPLACE FUNCTION public.slc_owner_confirm_payment(p_order_id uuid, p_amount numeric DEFAULT NULL::numeric, p_method text DEFAULT 'duitnow'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  tid uuid;
  o public.slc_orders;
  v_amt numeric;
  v_pay uuid;
  v_ref text;
  v_method text;
  v_inv public.invoices;
  v_status text;
begin
  tid := public.slc_require_owner_tenant();
  select * into o from public.slc_orders where id = p_order_id and tenant_id = tid and deleted_at is null;
  if not found then raise exception 'Order not found'; end if;
  if o.invoice_id is null then raise exception 'Invoice missing'; end if;
  select * into v_inv from public.invoices where id = o.invoice_id and tenant_id = tid;
  v_status := o.status;

  if o.paid is true or coalesce(v_inv.balance, 0) <= 0.009 then
    update public.slc_payment_proofs
      set status = 'accepted', reviewed_at = now()
      where order_id = o.id and status = 'pending';
    if o.status in ('awaiting_payment', 'proof_submitted') then
      update public.slc_orders
        set paid = true, payment_review = 'accepted', status = 'payment_confirmed'
        where id = o.id;
      update public.bookings
        set status = 'confirmed', updated_at = now()
        where id = any(o.booking_ids) and tenant_id = tid;
      insert into public.slc_order_events (tenant_id, order_id, status, note)
      values (tid, o.id, 'payment_confirmed', 'already paid');
      v_status := 'payment_confirmed';
    else
      update public.slc_orders set paid = true, payment_review = 'accepted' where id = o.id and paid is distinct from true;
    end if;
    return jsonb_build_object('ok', true, 'already_paid', true, 'payment_id', o.payment_id, 'status', v_status);
  end if;

  v_amt := coalesce(nullif(p_amount, 0), v_inv.balance, v_inv.total, 0);
  if v_amt > coalesce(v_inv.balance, v_inv.total, 0) then
    v_amt := coalesce(v_inv.balance, v_inv.total, 0);
  end if;
  if v_amt <= 0 then
    return jsonb_build_object('ok', true, 'already_paid', true, 'payment_id', o.payment_id, 'status', o.status);
  end if;
  v_method := case when lower(coalesce(p_method,'')) in ('duitnow','bank','cash','ewallet') then lower(p_method) else 'duitnow' end;

  v_ref := public.generate_ref_no(tid, 'OR', to_char(now() at time zone 'Asia/Kuala_Lumpur', 'YYMM'));
  insert into public.payments (
    tenant_id, branch_id, ref_no, payment_type, customer_id, customer_name,
    payment_date, payment_method, amount, notes, status, created_by, pay_channel
  ) values (
    tid, v_inv.branch_id, v_ref, 'receipt', o.customer_id, o.customer_name,
    public.slc_today_my(),
    case when v_method = 'cash' then 'cash' when v_method = 'ewallet' then 'ewallet' else 'bank_transfer' end,
    v_amt, 'Online order ' || coalesce(o.receipt_no, ''), 'completed', auth.uid(),
    case when v_method in ('duitnow','ewallet') then v_method else 'duitnow' end
  ) returning id into v_pay;

  insert into public.payment_allocations (tenant_id, payment_id, invoice_id, amount)
  values (tid, v_pay, o.invoice_id, v_amt);

  update public.invoices
    set paid_amt = coalesce(paid_amt, 0) + v_amt,
        balance = greatest(total - (coalesce(paid_amt, 0) + v_amt), 0),
        status = case when (coalesce(paid_amt, 0) + v_amt) >= total - 0.009 then 'paid' else 'partial' end,
        paid_date = case when (coalesce(paid_amt, 0) + v_amt) >= total - 0.009 then public.slc_today_my() else paid_date end
    where id = o.invoice_id and tenant_id = tid;

  update public.slc_payment_proofs
    set status = 'accepted', reviewed_at = now()
    where order_id = o.id and status = 'pending';

  update public.slc_orders
    set paid = true, payment_id = v_pay, payment_review = 'accepted', status = 'payment_confirmed'
    where id = o.id;

  update public.bookings
    set status = 'confirmed', updated_at = now()
    where id = any(o.booking_ids) and tenant_id = tid;

  insert into public.slc_order_events (tenant_id, order_id, status, note)
  values (tid, o.id, 'payment_confirmed', 'payment ' || v_ref);

  return jsonb_build_object('ok', true, 'payment_id', v_pay, 'payment_ref', v_ref, 'status', 'payment_confirmed');
end;
$function$;

-- ============================================================
-- slc_owner_reject_proof(p_order_id uuid, p_reason text)
-- ============================================================
CREATE OR REPLACE FUNCTION public.slc_owner_reject_proof(p_order_id uuid, p_reason text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  tid uuid;
  o public.slc_orders;
  v_reason text;
begin
  tid := public.slc_require_owner_tenant();
  select * into o from public.slc_orders where id = p_order_id and tenant_id = tid and deleted_at is null;
  if not found then raise exception 'Order not found'; end if;
  v_reason := trim(both from coalesce(p_reason, ''));
  if length(v_reason) < 2 then raise exception 'Reason required'; end if;

  update public.slc_payment_proofs
    set status = 'rejected', reject_reason = v_reason, reviewed_at = now()
    where order_id = o.id and status in ('pending', 'uploading');

  update public.slc_orders
    set status = 'awaiting_payment', payment_review = 'rejected', proof_reject_reason = v_reason
    where id = o.id;

  insert into public.slc_order_events (tenant_id, order_id, status, note)
  values (tid, o.id, 'awaiting_payment', 'proof rejected: ' || v_reason);

  return jsonb_build_object('ok', true, 'status', 'awaiting_payment', 'reason', v_reason);
end;
$function$;

-- ============================================================
-- cancel_booking(p_booking_id uuid)
-- ============================================================
CREATE OR REPLACE FUNCTION public.cancel_booking(p_booking_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  tid uuid;
  b public.bookings%ROWTYPE;
BEGIN
  tid := public.get_my_tenant_id();
  IF tid IS NULL THEN RAISE EXCEPTION 'No tenant'; END IF;
  SELECT * INTO b FROM public.bookings WHERE id = p_booking_id AND tenant_id = tid;
  IF NOT FOUND THEN RAISE EXCEPTION 'Booking not found'; END IF;
  IF b.status IN ('cancelled') THEN
    RETURN jsonb_build_object('booking_id', b.id, 'status', 'cancelled');
  END IF;
  UPDATE public.bookings
  SET status = 'cancelled', expired_at = now(), updated_at = now()
  WHERE id = b.id;
  PERFORM public._booking_sync_planner(b.id);
  RETURN jsonb_build_object('booking_id', b.id, 'status', 'cancelled');
END;
$function$;

-- ============================================================
-- _booking_sync_planner(p_booking_id uuid)
-- ============================================================
CREATE OR REPLACE FUNCTION public._booking_sync_planner(p_booking_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  b public.bookings%ROWTYPE;
  svc_name text;
  owner_id uuid;
  act_id uuid;
  ttl text;
BEGIN
  SELECT * INTO b FROM public.bookings WHERE id = p_booking_id;
  IF NOT FOUND THEN RETURN NULL; END IF;
  SELECT name INTO svc_name FROM public.booking_services WHERE id = b.service_id;
  svc_name := coalesce(svc_name, 'Booking');
  ttl := 'Booking ' || coalesce(b.quote_ref, '') || ': ' || svc_name || ' -- ' || coalesce(b.customer_name, '');

  IF b.status IS DISTINCT FROM 'confirmed' THEN
    IF b.activity_id IS NOT NULL THEN
      UPDATE public.platform_activities
      SET status = 'cancelled', updated_at = now()
      WHERE id = b.activity_id AND status IS DISTINCT FROM 'cancelled';
    END IF;
    RETURN b.activity_id;
  END IF;

  IF b.activity_id IS NOT NULL THEN
    UPDATE public.platform_activities
    SET title = ttl,
        starts_at = b.starts_at,
        ends_at = b.ends_at,
        notes = 'booking:' || b.id::text,
        status = 'open',
        updated_at = now()
    WHERE id = b.activity_id;
    RETURN b.activity_id;
  END IF;

  SELECT id INTO owner_id
  FROM public.user_profiles
  WHERE tenant_id = b.tenant_id
    AND lower(coalesce(role, '')) IN ('owner', 'admin')
  LIMIT 1;
  IF owner_id IS NULL THEN
    SELECT id INTO owner_id
    FROM public.user_profiles
    WHERE tenant_id = b.tenant_id
    LIMIT 1;
  END IF;
  IF owner_id IS NULL THEN RETURN NULL; END IF;

  INSERT INTO public.platform_activities (
    owner_user_id, tenant_id, title, activity_type, starts_at, ends_at, notes, status
  ) VALUES (
    owner_id, b.tenant_id, ttl, 'appointment', b.starts_at, b.ends_at, 'booking:' || b.id::text, 'open'
  ) RETURNING id INTO act_id;

  UPDATE public.bookings SET activity_id = act_id WHERE id = b.id;
  RETURN act_id;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'planner sync failed for %: %', p_booking_id, SQLERRM;
  RETURN NULL;
END;
$function$;
