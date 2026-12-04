-- GATE D — dry run. Everything below runs in ONE transaction and is rolled back: nothing is kept.
-- Run the whole file in the Supabase SQL Editor. The results appear in the ERROR panel as
-- "TEST RESULTS (all rolled back): ..." — that error is intentional (it forces the rollback).
BEGIN;

-- ---------- slc_submit_order ----------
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

  insert into public.slc_submit_log (tenant_id, phone_hash) values (s.tenant_id, v_phone_hash);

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

-- ---------- slc_track_order ----------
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
  v_food numeric;
  v_inv public.invoices;
  v_pay jsonb;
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

  select coalesce(sum(coalesce((it->>'line_total')::numeric, 0)), 0)
    into v_food from jsonb_array_elements(coalesce(o.items, '[]'::jsonb)) it;

  if o.invoice_id is not null then
    select * into v_inv from public.invoices where id = o.invoice_id and tenant_id = o.tenant_id;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'amount', pa.amount, 'method', py.payment_method, 'pay_channel', py.pay_channel,
    'payment_date', py.payment_date, 'ref_no', py.ref_no
  ) order by py.created_at), '[]'::jsonb)
    into v_pay
    from public.payment_allocations pa
    join public.payments py on py.id = pa.payment_id and py.tenant_id = o.tenant_id
    where o.invoice_id is not null and pa.invoice_id = o.invoice_id and pa.tenant_id = o.tenant_id;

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
    'created_at', o.created_at,
    'address_parts', o.payload->'address_parts',
    'room', o.payload->>'room',
    'cancel_reason', o.payload->>'cancel_reason',
    'food_total', v_food,
    'grand_total', v_food + coalesce(o.delivery_fee, 0),
    'invoice_ref', v_inv.ref_no,
    'paid_date', v_inv.paid_date,
    'payments', coalesce(v_pay, '[]'::jsonb)
  );
end;
$function$;

-- ---------- slc_owner_set_status ----------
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
    'awaiting_quote','awaiting_payment','proof_submitted','payment_confirmed','in_calendar',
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
  if o.status = 'cancelled' then raise exception 'Order is cancelled'; end if;
  if p_status = 'cancelled' then raise exception 'Use slc_owner_cancel_order to cancel'; end if;
  if p_status is not null and p_status <> o.status then
    if not (p_status = any(allowed)) then raise exception 'Invalid status'; end if;
    if o.status = 'awaiting_quote' and p_status <> 'awaiting_payment' then
      raise exception 'Send the quote first';
    end if;
    if p_status = 'awaiting_quote' and (o.paid is true or exists (
         select 1 from public.slc_payment_proofs pp where pp.order_id = o.id and pp.status = 'pending')) then
      raise exception 'Cannot revert to quote after payment/proof';
    end if;
    if o.status = 'awaiting_quote' and o.order_type = 'delivery' and p_delivery_fee is null then
      raise exception 'Delivery fee required';
    end if;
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

-- ---------- slc_owner_confirm_payment ----------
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
  if o.status = 'awaiting_quote' then raise exception 'Send the quote first'; end if;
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

-- ---------- slc_owner_cancel_order ----------
CREATE OR REPLACE FUNCTION public.slc_owner_cancel_order(p_order_id uuid, p_reason text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  tid uuid;
  o public.slc_orders;
  v_reason text;
  v_book uuid;
begin
  tid := public.slc_require_owner_tenant();
  select * into o from public.slc_orders where id = p_order_id and tenant_id = tid and deleted_at is null;
  if not found then raise exception 'Order not found'; end if;
  v_reason := trim(both from coalesce(p_reason, ''));
  if length(v_reason) < 2 then raise exception 'Reason required'; end if;
  if length(v_reason) > 200 then raise exception 'Reason too long'; end if;
  if o.status = 'cancelled' then
    return jsonb_build_object('ok', true, 'already_cancelled', true, 'status', 'cancelled');
  end if;

  update public.slc_orders
    set status = 'cancelled',
        payload = coalesce(payload, '{}'::jsonb) || jsonb_build_object(
          'cancel_reason', v_reason, 'cancelled_at', now(), 'cancelled_from', o.status, 'cancelled_by', auth.uid())
    where id = o.id;

  -- Invoice: M-CORE value 'cancelled'. Payments/allocations/journals are NOT touched;
  -- a refund for a paid order is handled and recorded manually.
  if o.invoice_id is not null then
    update public.invoices set status = 'cancelled'
      where id = o.invoice_id and tenant_id = tid;
  end if;

  -- Bookings: same values as public.cancel_booking
  update public.bookings
    set status = 'cancelled', expired_at = now(), updated_at = now()
    where id = any(o.booking_ids) and tenant_id = tid and status is distinct from 'cancelled';
  foreach v_book in array coalesce(o.booking_ids, '{}'::uuid[])
  loop
    perform public._booking_sync_planner(v_book);
  end loop;

  insert into public.slc_order_events (tenant_id, order_id, status, note)
  values (tid, o.id, 'cancelled', 'cancelled: ' || v_reason);

  return jsonb_build_object('ok', true, 'status', 'cancelled', 'reason', v_reason, 'was_paid', coalesce(o.paid, false));
end;
$function$
;

-- New function: explicit grants (Supabase may auto-grant anon)
REVOKE EXECUTE ON FUNCTION public.slc_owner_cancel_order(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.slc_owner_cancel_order(uuid, text) TO authenticated, service_role;

-- ======================= TESTS (all inside this transaction) =======================
create temp table _t (n serial, step text, ok boolean, detail text) on commit drop;

do $test$
declare
  v_tid uuid := '299d7a89-abe9-45bf-9368-b0a91d96b8cc';
  v_token text := 'f64a25a2c0f998b22c9e973e9d22d06c51bc5ccfeed1800e';
  v_owner uuid; v_owner_email text;
  v_c1 text; v_c2 text; v_p1 numeric; v_p2 numeric;
  v_date date; v_payload jsonb; v_set jsonb;
  r jsonb; v_tr jsonb; v_order uuid; v_inv uuid; v_track text;
  v_o public.slc_orders; v_i public.invoices;
  v_cnt int; v_err text; v_ok boolean;
begin
  -- fixtures (as postgres)
  select up.id, au.email into v_owner, v_owner_email
    from public.user_profiles up left join auth.users au on au.id = up.id
    where up.tenant_id = v_tid and lower(coalesce(up.role,'')) in ('owner','admin') limit 1;
  insert into _t(step, ok, detail) values ('fixture owner found', v_owner is not null, coalesce(v_owner_email,'-'));

  select code, unit_price into v_c1, v_p1 from public.products
    where tenant_id = v_tid and code like 'SLC-%' and code <> 'SLC-PKG-DAY' and code <> 'SLC-DELIVERY'
      and deleted_at is null and is_active is distinct from false and is_sellable is distinct from false
    order by code limit 1;
  select code, unit_price into v_c2, v_p2 from public.products
    where tenant_id = v_tid and code like 'SLC-%' and code not in ('SLC-PKG-DAY','SLC-DELIVERY', v_c1)
      and deleted_at is null and is_active is distinct from false and is_sellable is distinct from false
    order by code limit 1;
  select payload into v_set from public.slc_settings where tenant_id = v_tid;
  select d::date into v_date from generate_series(current_date + 1, current_date + 30, interval '1 day') d
    where public.slc_is_orderable_date(d::date, v_set) order by d limit 1;
  insert into _t(step, ok, detail) values ('fixture 2 items + date', v_c1 is not null and v_c2 is not null and v_date is not null,
    v_c1 || ' RM' || v_p1 || ', ' || v_c2 || ' RM' || v_p2 || ', date ' || v_date);

  v_payload := jsonb_build_object(
    'name', 'TEST Rollback', 'phone', '0123456789', 'type', 'delivery', 'mode', 'set', 'slot', '1013',
    'date', v_date::text, 'notes', 'gate D test',
    'address', '10, Lorong 17, Taman Patani Jaya, 08000 Sungai Petani, Kedah',
    'address_parts', jsonb_build_object('no','10','jalan','Lorong 17','taman','Taman Patani Jaya','poskod','08000','bandar','Sungai Petani','negeri','Kedah','nota',''),
    'room', '3',
    'items', jsonb_build_array(
      jsonb_build_object('code', v_c1, 'qty', 2, 'opts', jsonb_build_object('nasi','Nasi Putih'), 'note', 'kurang pedas'),
      jsonb_build_object('code', v_c2, 'qty', 1, 'opts', '{}'::jsonb)));

  -- 1) submit as anon, NO lat/lng
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  execute 'set local role anon';
  r := public.slc_submit_order(v_token, v_payload);
  execute 'reset role';
  v_order := (r->>'order_id')::uuid; v_track := r->>'tracking_token'; v_inv := (r->>'invoice_id')::uuid;
  select * into v_o from public.slc_orders where id = v_order;
  select * into v_i from public.invoices where id = v_inv;
  select count(*) into v_cnt from public.invoice_items where invoice_id = v_inv;
  insert into _t(step, ok, detail) values
    ('submit: status awaiting_quote', v_o.status = 'awaiting_quote' and r->>'status' = 'awaiting_quote', v_o.status),
    ('submit: items not empty (2)', jsonb_array_length(v_o.items) = 2, jsonb_array_length(v_o.items)::text),
    ('submit: food_total = 2*p1 + p2', (r->>'food_total')::numeric = round(2*v_p1 + v_p2, 2), r->>'food_total'),
    ('submit: delivery_fee = 0', v_o.delivery_fee = 0, v_o.delivery_fee::text),
    ('submit: invoice total = food, 2 lines', v_i.total = round(2*v_p1 + v_p2, 2) and v_cnt = 2, v_i.total || ' / lines ' || v_cnt),
    ('submit: address_parts in payload', v_o.payload->'address_parts'->>'taman' = 'Taman Patani Jaya', v_o.payload->'address_parts'->>'taman'),
    ('submit: bookings created', coalesce(array_length(v_o.booking_ids,1),0) = 1, coalesce(array_length(v_o.booking_ids,1),0)::text),
    ('submit: event awaiting_quote', exists(select 1 from public.slc_order_events where order_id = v_order and status = 'awaiting_quote'), '');

  -- 2) track as anon: old keys kept + new keys
  execute 'set local role anon';
  v_tr := public.slc_track_order(v_track);
  execute 'reset role';
  insert into _t(step, ok, detail) values
    ('track: all old keys present',
      v_tr ?& array['id','receipt_no','status','order_type','mode','slot','primary_date','delivery_fee','delivery_address','delivery_lat','delivery_lng','distance_km','distance_source','customer_name','items','days','paid','payment_review','proof_reject_reason','events','proofs','created_at'], ''),
    ('track: new keys', v_tr ?& array['address_parts','room','cancel_reason','food_total','grand_total','invoice_ref','paid_date','payments'], ''),
    ('track: food_total / grand_total', (v_tr->>'food_total')::numeric = round(2*v_p1 + v_p2, 2) and (v_tr->>'grand_total')::numeric = round(2*v_p1 + v_p2, 2),
      (v_tr->>'food_total') || ' / ' || (v_tr->>'grand_total'));

  -- 3) non-owner rejected (random authenticated user)
  perform set_config('request.jwt.claims', json_build_object('sub', gen_random_uuid(), 'role', 'authenticated', 'email', 'nobody@example.invalid')::text, true);
  execute 'set local role authenticated';
  v_ok := false;
  begin
    perform public.slc_owner_set_status(v_order, 'awaiting_payment', 7);
  exception when others then v_ok := true; v_err := sqlerrm;
  end;
  begin
    perform public.slc_owner_cancel_order(v_order, 'test');
    v_ok := false;
  exception when others then null;
  end;
  execute 'reset role';
  insert into _t(step, ok, detail) values ('non-owner rejected (set_status + cancel)', v_ok, coalesce(v_err,'-'));

  -- 4) owner: quote without fee -> must fail
  perform set_config('request.jwt.claims', json_build_object('sub', v_owner, 'role', 'authenticated', 'email', v_owner_email)::text, true);
  execute 'set local role authenticated';
  v_ok := false; v_err := null;
  begin
    perform public.slc_owner_set_status(v_order, 'awaiting_payment', null);
  exception when others then v_ok := sqlerrm = 'Delivery fee required'; v_err := sqlerrm;
  end;
  execute 'reset role';
  insert into _t(step, ok, detail) values ('quote without fee -> Delivery fee required', v_ok, coalesce(v_err,'(no error!)'));

  -- 4b) owner: confirm_payment while awaiting_quote -> must fail
  execute 'set local role authenticated';
  v_ok := false; v_err := null;
  begin
    perform public.slc_owner_confirm_payment(v_order, null, 'duitnow');
  exception when others then v_ok := sqlerrm = 'Send the quote first'; v_err := sqlerrm;
  end;
  execute 'reset role';
  insert into _t(step, ok, detail) values ('confirm_payment in awaiting_quote -> Send the quote first', v_ok, coalesce(v_err,'(no error!)'));

  -- 5) owner: quote with fee 7
  execute 'set local role authenticated';
  r := public.slc_owner_set_status(v_order, 'awaiting_payment', 7);
  execute 'reset role';
  select * into v_o from public.slc_orders where id = v_order;
  select * into v_i from public.invoices where id = v_inv;
  insert into _t(step, ok, detail) values
    ('set_status: awaiting_payment + fee 7', v_o.status = 'awaiting_payment' and v_o.delivery_fee = 7, v_o.status || ' / ' || v_o.delivery_fee),
    ('set_status: invoice subtotal/total/balance', v_i.subtotal = round(2*v_p1 + v_p2, 2) and v_i.total = round(2*v_p1 + v_p2, 2) + 7 and v_i.balance = v_i.total,
      v_i.subtotal || ' / ' || v_i.total || ' / ' || v_i.balance),
    ('set_status: SLC-DELIVERY line', exists(select 1 from public.invoice_items where invoice_id = v_inv and code = 'SLC-DELIVERY' and line_total = 7), '');
  execute 'set local role anon';
  v_tr := public.slc_track_order(v_track);
  execute 'reset role';
  insert into _t(step, ok, detail) values ('track: grand_total = food + 7', (v_tr->>'grand_total')::numeric = round(2*v_p1 + v_p2, 2) + 7, v_tr->>'grand_total');

  -- 6) owner: cancel (reason required, max 200)
  execute 'set local role authenticated';
  v_ok := false;
  begin perform public.slc_owner_cancel_order(v_order, ' '); exception when others then v_ok := sqlerrm = 'Reason required'; end;
  begin perform public.slc_owner_cancel_order(v_order, repeat('x', 201)); v_ok := false; exception when others then v_ok := v_ok and sqlerrm = 'Reason too long'; end;
  r := public.slc_owner_cancel_order(v_order, 'Pelanggan batal');
  execute 'reset role';
  insert into _t(step, ok, detail) values ('cancel: reason validation', v_ok, '');
  select * into v_o from public.slc_orders where id = v_order;
  select * into v_i from public.invoices where id = v_inv;
  insert into _t(step, ok, detail) values
    ('cancel: order cancelled + reason', v_o.status = 'cancelled' and v_o.payload->>'cancel_reason' = 'Pelanggan batal', v_o.status),
    ('cancel: invoice cancelled', v_i.status = 'cancelled', v_i.status),
    ('cancel: bookings cancelled', not exists(select 1 from public.bookings where id = any(v_o.booking_ids) and status <> 'cancelled'), ''),
    ('cancel: event', exists(select 1 from public.slc_order_events where order_id = v_order and status = 'cancelled'), '');

  -- 7) set_status on cancelled -> fails
  execute 'set local role authenticated';
  v_ok := false;
  begin perform public.slc_owner_set_status(v_order, 'ready', null); exception when others then v_ok := sqlerrm = 'Order is cancelled'; end;
  execute 'reset role';
  insert into _t(step, ok, detail) values ('set_status on cancelled rejected', v_ok, '');

  execute 'set local role anon';
  v_tr := public.slc_track_order(v_track);
  execute 'reset role';
  insert into _t(step, ok, detail) values ('track: cancel_reason', v_tr->>'cancel_reason' = 'Pelanggan batal' and v_tr->>'status' = 'cancelled', v_tr->>'cancel_reason');
end
$test$;

-- 7b) owner_manual + revert-to-quote tests
do $test2$
declare
  v_tid uuid := '299d7a89-abe9-45bf-9368-b0a91d96b8cc';
  v_token text := 'f64a25a2c0f998b22c9e973e9d22d06c51bc5ccfeed1800e';
  v_owner uuid; v_owner_email text; v_c1 text; v_set jsonb; v_date date;
  v_payload jsonb; r jsonb; v_m uuid; v_o public.slc_orders; v_ok boolean; v_err text;
  v_j jsonb; v_col record; v_cols text;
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
  v_payload := jsonb_build_object(
    'name', 'TEST Manual', 'phone', '0129876543', 'type', 'delivery', 'mode', 'set', 'slot', '1013',
    'date', v_date::text, 'address', '1, Jalan Test, Taman Test, 08000 Sungai Petani, Kedah', 'owner_manual', true,
    'items', jsonb_build_array(jsonb_build_object('code', v_c1, 'qty', 1, 'opts', '{}'::jsonb)));

  -- owner_manual without owner session (anon) -> rejected
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  execute 'set local role anon';
  v_ok := false; v_err := null;
  begin
    perform public.slc_submit_order(v_token, v_payload);
  exception when others then v_ok := sqlerrm = 'Owner session required'; v_err := sqlerrm;
  end;
  execute 'reset role';
  insert into _t(step, ok, detail) values ('owner_manual without owner session -> rejected', v_ok, coalesce(v_err,'(no error!)'));

  -- owner_manual with owner session -> awaiting_payment
  perform set_config('request.jwt.claims', json_build_object('sub', v_owner, 'role', 'authenticated', 'email', v_owner_email)::text, true);
  execute 'set local role authenticated';
  r := public.slc_submit_order(v_token, v_payload);
  execute 'reset role';
  v_m := (r->>'order_id')::uuid;
  select * into v_o from public.slc_orders where id = v_m;
  insert into _t(step, ok, detail) values ('owner_manual with owner session -> awaiting_payment',
    v_o.status = 'awaiting_payment' and r->>'status' = 'awaiting_payment'
      and exists(select 1 from public.slc_order_events where order_id = v_m and status = 'awaiting_payment'), v_o.status);

  -- revert to quote: allowed when unpaid + no pending proof
  execute 'set local role authenticated';
  perform public.slc_owner_set_status(v_m, 'awaiting_quote', null);
  execute 'reset role';
  select * into v_o from public.slc_orders where id = v_m;
  insert into _t(step, ok, detail) values ('revert to quote (unpaid, no proof) allowed', v_o.status = 'awaiting_quote', v_o.status);
  execute 'set local role authenticated';
  perform public.slc_owner_set_status(v_m, 'awaiting_payment', 5);
  execute 'reset role';

  -- revert blocked with a pending proof
  -- Fill the known proof columns, then any other NOT NULL column without a default (by type),
  -- read from the live table definition so this works whatever extra columns production has.
  v_j := jsonb_build_object(
    'tenant_id', v_tid, 'order_id', v_m, 'filename', 'test.jpg', 'mime', 'image/jpeg',
    'size_bytes', 1024, 'status', 'pending',
    'storage_path', v_tid::text || '/' || v_m::text || '/test.jpg');
  for v_col in
    select c.column_name, c.data_type, c.udt_name from information_schema.columns c
    where c.table_schema = 'public' and c.table_name = 'slc_payment_proofs'
      and c.is_nullable = 'NO' and c.column_default is null and c.is_identity = 'NO'
      and c.is_generated = 'NEVER'
  loop
    if not (v_j ? v_col.column_name) then
      v_j := v_j || jsonb_build_object(v_col.column_name, case
        when v_col.udt_name = 'uuid' then to_jsonb(v_owner)
        when v_col.data_type in ('integer','bigint','smallint','numeric','real','double precision') then to_jsonb(0)
        when v_col.data_type = 'boolean' then to_jsonb(false)
        when v_col.data_type like 'timestamp%' or v_col.data_type = 'date' then to_jsonb(now())
        when v_col.data_type in ('json','jsonb') then '{}'::jsonb
        when v_col.data_type = 'ARRAY' then '[]'::jsonb
        else to_jsonb('test'::text) end);
    end if;
  end loop;
  select string_agg(quote_ident(k), ', ') into v_cols from jsonb_object_keys(v_j) k
    where exists (select 1 from information_schema.columns c
                  where c.table_schema = 'public' and c.table_name = 'slc_payment_proofs' and c.column_name = k);
  begin
    execute format('insert into public.slc_payment_proofs (%s) select %s from jsonb_populate_record(null::public.slc_payment_proofs, $1)', v_cols, v_cols)
      using v_j;
    insert into _t(step, ok, detail) values ('fixture: pending proof inserted', true, v_cols);
  exception when others then
    insert into _t(step, ok, detail) values ('fixture: pending proof inserted', false, sqlstate || ' ' || sqlerrm || ' | cols: ' || v_cols);
  end;
  execute 'set local role authenticated';
  v_ok := false; v_err := null;
  begin perform public.slc_owner_set_status(v_m, 'awaiting_quote', null);
  exception when others then v_ok := sqlerrm = 'Cannot revert to quote after payment/proof'; v_err := sqlerrm; end;
  execute 'reset role';
  insert into _t(step, ok, detail) values ('revert to quote with pending proof -> rejected', v_ok, coalesce(v_err,'(no error!)'));

  -- revert blocked once paid
  execute 'set local role authenticated';
  perform public.slc_owner_confirm_payment(v_m, null, 'duitnow');
  v_ok := false; v_err := null;
  begin perform public.slc_owner_set_status(v_m, 'awaiting_quote', null);
  exception when others then v_ok := sqlerrm = 'Cannot revert to quote after payment/proof'; v_err := sqlerrm; end;
  execute 'reset role';
  select * into v_o from public.slc_orders where id = v_m;
  insert into _t(step, ok, detail) values ('revert to quote after paid -> rejected', v_ok and v_o.paid is true, coalesce(v_err,'(no error!)'));
end
$test2$;

-- 8) grants on the new function
insert into _t(step, ok, detail)
select 'grant: cancel_order NOT executable by anon', not has_function_privilege('anon', 'public.slc_owner_cancel_order(uuid,text)', 'EXECUTE'), ''
union all
select 'grant: cancel_order executable by authenticated', has_function_privilege('authenticated', 'public.slc_owner_cancel_order(uuid,text)', 'EXECUTE'), ''
union all
select 'grant: list', true, string_agg(grantee || ':' || privilege_type, ', ')
  from information_schema.routine_privileges where routine_schema = 'public' and routine_name = 'slc_owner_cancel_order';

-- Show results: the SQL Editor only shows the LAST statement, so raise them as an error.
-- The exception also aborts the transaction (guaranteed rollback).
DO $$ declare r text; begin
  select string_agg(n || '. ' || case when ok then 'PASS' else 'FAIL' end || ' — ' || step || coalesce(' (' || nullif(detail, '') || ')', ''), E'\n' order by n) into r from _t;
  raise exception E'TEST RESULTS (all rolled back):\n%', r;
end $$;
ROLLBACK;
