-- Selera Lemuni Cafe — DUIT MASUK FIX B: stop back-keyed orders landing in today's Duit Masuk.
-- STATUS: NOT APPLIED. Apply only after the owner replies "OK SQL". Fix A (2026-12-05_A_backkeyed_dates.sql) is already applied.
-- Bases (live): slc_owner_confirm_payment from sql/quote_workflow/2026-12-04_quote_workflow.sql;
--               slc_submit_order from sql/rate_limit/2026-12-04_submit_rate_limit.sql. See 2026-12-05_B_prevent_backkey.diff.
-- Changes:
--   * slc_owner_confirm_payment gets an optional 4th arg p_payment_date date DEFAULT NULL (the 3-arg overload is dropped).
--       - p_payment_date given: must be <= today and >= today - 120 days, else 'Invalid payment date'.
--       - p_payment_date null : order created (KL date) after its order date -> payment dated on the order date; else today.
--       - invoices.paid_date uses the same date. Existing 3-arg calls (data.js, named args) keep working via the default.
--       - Owner, EXECUTE grants and comment are copied from the old function and asserted equal (else it aborts).
--       - The payments BEFORE INSERT books-lock trigger still applies to the (possibly earlier) payment date.
--   * slc_submit_order: owner_manual order with a date before today -> invoice issue_date = due_date = order date.
--       Everything else (customer orders, rate limit, 20s dup guard) unchanged. CREATE OR REPLACE keeps its grants.
-- The guard below aborts (nothing changed) if either live function is not the expected base.
BEGIN;

DO $guard$
declare d text; f text; v_cnt int;
begin
  if to_regprocedure('public.slc_owner_confirm_payment(uuid,numeric,text,date)') is not null then
    raise exception 'Fix B already applied (4-arg slc_owner_confirm_payment exists)';
  end if;
  d := pg_get_functiondef('public.slc_owner_confirm_payment(uuid,numeric,text)'::regprocedure);
  foreach f in array array[$q$p_method text DEFAULT 'duitnow'::text)
 RETURNS jsonb$q$, $q$  v_status text;
begin
$q$, $q$  if not found then raise exception 'Order not found'; end if;
$q$, $q$    public.slc_today_my(),
    case when v_method$q$, $q$then public.slc_today_my() else paid_date end$q$] loop
    v_cnt := (length(d) - length(replace(d, f, ''))) / length(f);
    if v_cnt <> 1 then raise exception 'slc_owner_confirm_payment is not the expected base (fragment found % times): %', v_cnt, left(f, 60); end if;
  end loop;
  d := pg_get_functiondef('public.slc_submit_order(text,jsonb)'::regprocedure);
  foreach f in array array[$q$  v_owner_manual boolean := false;
begin
$q$, $q$  v_inv_ref := public.generate_ref_no(s.tenant_id, 'INV', v_yymm);
$q$, $q$v_inv_ref, 'unpaid', 'invoice', public.slc_today_my(), public.slc_today_my(),$q$] loop
    v_cnt := (length(d) - length(replace(d, f, ''))) / length(f);
    if v_cnt <> 1 then raise exception 'slc_submit_order is not the expected base (fragment found % times): %', v_cnt, left(f, 60); end if;
  end loop;
  if d not like '%if v_recent >= 12 then%' or d not like '%if not v_owner_manual then%' then
    raise exception 'slc_submit_order is not the rate-limit version';
  end if;
end $guard$;

-- cp: capture owner / grants / comment of the live function, then replace it
create or replace function pg_temp.slc_acl(p regprocedure) returns text language sql stable as $f$
  select coalesce(string_agg(x, ', ' order by x), '')
    from (select (case when a.grantee = 0 then 'PUBLIC' else a.grantee::regrole::text end) || ':' || a.privilege_type
                 || case when a.is_grantable then '*' else '' end as x
            from pg_proc pr, aclexplode(coalesce(pr.proacl, acldefault('f', pr.proowner))) a
           where pr.oid = p) s
$f$;
create temp table _swap_cp on commit drop as
  select pr.proowner::regrole::text as owner, pg_temp.slc_acl(pr.oid::regprocedure) as acl,
         coalesce(pr.proacl, acldefault('f', pr.proowner)) as raw_acl, obj_description(pr.oid, 'pg_proc') as cmt
    from pg_proc pr where pr.oid = 'public.slc_owner_confirm_payment(uuid, numeric, text)'::regprocedure;

DROP FUNCTION public.slc_owner_confirm_payment(uuid, numeric, text);

CREATE FUNCTION public.slc_owner_confirm_payment(p_order_id uuid, p_amount numeric DEFAULT NULL::numeric, p_method text DEFAULT 'duitnow'::text, p_payment_date date DEFAULT NULL::date)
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
  v_pay_date date;
begin
  tid := public.slc_require_owner_tenant();
  select * into o from public.slc_orders where id = p_order_id and tenant_id = tid and deleted_at is null;
  if not found then raise exception 'Order not found'; end if;
  -- payment date (2026-12-05): explicit date must be within the last 120 days;
  -- otherwise a back-keyed order (created after its order date) is paid on its order date, else today
  if p_payment_date is not null then
    if p_payment_date > public.slc_today_my() or p_payment_date < public.slc_today_my() - 120 then
      raise exception 'Invalid payment date';
    end if;
    v_pay_date := p_payment_date;
  elsif o.primary_date is not null and (o.created_at at time zone 'Asia/Kuala_Lumpur')::date > o.primary_date then
    v_pay_date := o.primary_date;
  else
    v_pay_date := public.slc_today_my();
  end if;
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
    v_pay_date,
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
        paid_date = case when (coalesce(paid_amt, 0) + v_amt) >= total - 0.009 then v_pay_date else paid_date end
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

DO $swap$
declare b record; a record; v_new regprocedure := 'public.slc_owner_confirm_payment(uuid,numeric,text,date)'::regprocedure; v_acl text;
begin
  select * into b from _swap_cp;
  execute format('alter function %s owner to %I', v_new, b.owner);
  -- start from no grants (default privileges may have added some), then copy the old EXECUTE grants
  execute format('revoke all on function %s from public', v_new);
  for a in select distinct x.grantee from pg_proc pr, aclexplode(coalesce(pr.proacl, acldefault('f', pr.proowner))) x
            where pr.oid = v_new and x.grantee <> 0 and x.grantee <> pr.proowner loop
    execute format('revoke all on function %s from %I', v_new, a.grantee::regrole::text);
  end loop;
  for a in select x.grantee, x.is_grantable from aclexplode(b.raw_acl) x
            where x.privilege_type = 'EXECUTE' and x.grantee <> b.owner::regrole loop
    execute format('grant execute on function %s to %s%s', v_new,
      case when a.grantee = 0 then 'public' else quote_ident(a.grantee::regrole::text) end,
      case when a.is_grantable then ' with grant option' else '' end);
  end loop;
  if b.cmt is not null then execute format('comment on function %s is %L', v_new, b.cmt); end if;
  v_acl := pg_temp.slc_acl(v_new);
  if v_acl is distinct from b.acl then
    raise exception 'Grant copy mismatch: old [%] new [%]', b.acl, v_acl;
  end if;
end $swap$;

-- ---------- slc_submit_order (CREATE OR REPLACE keeps grants) ----------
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
  v_inv_date date;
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
  -- owner_manual back-keyed order (date before today): invoice dated on the order date, not today
  v_inv_date := public.slc_today_my();
  if v_owner_manual and v_date is not null and v_date < v_inv_date then
    v_inv_date := v_date;
  end if;

  insert into public.invoices (
    tenant_id, branch_id, customer_id, customer_name, customer_addr,
    ref_no, status, invoice_type, issue_date, due_date,
    subtotal, discount_amt, tax_total, rounding, total, paid_amt, balance,
    notes, currency, terms
  ) values (
    s.tenant_id, v_branch, v_cust, v_name, coalesce(v_addr, tn.city),
    v_inv_ref, 'unpaid', 'invoice', v_inv_date, v_inv_date,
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


NOTIFY pgrst, 'reload schema';

COMMIT;
