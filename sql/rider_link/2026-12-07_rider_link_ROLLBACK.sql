-- ROLLBACK for 2026-12-07_rider_link.sql (do not run unless asked).
BEGIN;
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
drop policy if exists slc_pod_rider_insert on storage.objects;
drop policy if exists slc_pod_owner_select on storage.objects;
drop policy if exists slc_pod_owner_delete on storage.objects;
drop policy if exists slc_proofs_auth_insert on storage.objects;
create policy allow_proof_upload on storage.objects for insert to anon, authenticated with check (bucket_id = 'slc-payment-proofs');
drop function if exists public.slc_rider_view(text), public.slc_rider_start(text), public.slc_rider_begin_pod(text, text, integer),
  public.slc_rider_finish(text, numeric, numeric, numeric), public.slc_rider_report(text, text, text), public.slc_pod_can_upload(text),
  public.slc_owner_rider_link(uuid), public.slc_owner_rider_revoke(uuid), public.slc_pod_purge_due(integer), public.slc_pod_mark_deleted(uuid[]),
  public._slc_rider_resolve(text), public._slc_rider_notify(public.slc_orders, text, text, text, text, integer), public._slc_rider_hit(text, integer, interval), public._slc_rider_ipkey();
drop table if exists public.slc_rider_hits;
drop table if exists public.slc_rider_links;
-- slc_order_events.actor and bucket slc-delivery-pod are left in place (harmless; bucket must be emptied via Storage API first).
COMMIT;
select cron.unschedule('slc-pod-purge');
