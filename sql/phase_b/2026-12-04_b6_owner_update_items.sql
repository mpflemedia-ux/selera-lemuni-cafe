-- Selera Lemuni Cafe — Phase B / B6: owner edits items while the order is still "awaiting_quote".
-- STATUS: NOT APPLIED. Apply only after the owner replies "OK SQL".
-- New function only. No existing function, table, policy or grant is changed.
-- Item validation is copied from the slc_submit_order "set" item loop.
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

COMMIT;
