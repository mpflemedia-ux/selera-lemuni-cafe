BEGIN;
-- ===== 1. events: who did it =====
alter table public.slc_order_events add column if not exists actor text;

-- ===== 2. rider links (one active link per order; only the sha256 of the token is stored) =====
create table if not exists public.slc_rider_links (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  order_id uuid not null references public.slc_orders(id) on delete cascade,
  token_hash text not null unique,
  created_at timestamptz not null default now(),
  created_by uuid,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  started_at timestamptz,
  done_at timestamptz,
  pod_status text check (pod_status in ('uploading', 'saved')),
  pod_path text,
  pod_mime text,
  pod_size integer,
  pod_upload_expires timestamptz,
  pod_at timestamptz,
  pod_lat numeric,
  pod_lng numeric,
  pod_acc_m numeric,
  pod_dist_m integer,
  pod_deleted_at timestamptz
);
create unique index if not exists slc_rider_links_one_active on public.slc_rider_links (order_id) where revoked_at is null;
create index if not exists slc_rider_links_tenant on public.slc_rider_links (tenant_id, order_id);
alter table public.slc_rider_links enable row level security;
revoke all on public.slc_rider_links from anon, authenticated;
grant select on public.slc_rider_links to authenticated;
drop policy if exists slc_rider_links_owner_read on public.slc_rider_links;
create policy slc_rider_links_owner_read on public.slc_rider_links for select to authenticated
  using (tenant_id = public.get_my_tenant_id() and public.slc_is_owner_member());

-- rate-limit hits: key = hashed IP or link id; nothing about the rider is stored; rows older than 1 day are removed
create table if not exists public.slc_rider_hits (key text not null, at timestamptz not null default now());
create index if not exists slc_rider_hits_key_at on public.slc_rider_hits (key, at);
alter table public.slc_rider_hits enable row level security;
revoke all on public.slc_rider_hits from anon, authenticated;

-- ===== 3. private POD bucket (images only, 3 MB) =====
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('slc-delivery-pod', 'slc-delivery-pod', false, 3145728, array['image/jpeg','image/png','image/webp','image/heic','image/heif'])
on conflict (id) do update set public = false, file_size_limit = 3145728,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','image/heic','image/heif'];

-- ===== 4. helpers =====
create or replace function public._slc_rider_ipkey()
returns text language plpgsql stable set search_path to 'public', 'extensions', 'pg_temp' as $$
declare v text;
begin
  begin
    v := split_part(coalesce((current_setting('request.headers', true))::json->>'x-forwarded-for', ''), ',', 1);
  exception when others then v := '';
  end;
  v := trim(coalesce(v, ''));
  if v = '' then return 'ip:none'; end if;
  return 'ip:' || left(encode(extensions.digest(v, 'sha256'), 'hex'), 32);
end;
$$;

-- true = allowed (and counted); false = over the limit
create or replace function public._slc_rider_hit(p_key text, p_max integer, p_window interval)
returns boolean language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare n integer;
begin
  if random() < 0.05 then delete from public.slc_rider_hits where at < now() - interval '1 day'; end if;
  select count(*) into n from public.slc_rider_hits where key = p_key and at > now() - p_window;
  if n >= p_max then return false; end if;
  insert into public.slc_rider_hits (key) values (p_key);
  return true;
end;
$$;

create or replace function public._slc_rider_notify(p_order public.slc_orders, p_event text, p_en text, p_bm text, p_body text, p_prio integer)
returns integer language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare n integer := 0;
begin
  begin
    insert into public.notifications (tenant_id, user_id, actor_id, title, body, category, kind, type, priority, link, ref_table, ref_id, group_key)
    select p_order.tenant_id, u.id, null,
      left(case when u.language = 'bm' then p_bm else p_en end, 200), left(coalesce(p_body, ''), 500),
      'sales', 'for_you', 'slc.rider_' || p_event, coalesce(p_prio, 0),
      jsonb_build_object('url', 'https://mpflemedia-ux.github.io/selera-lemuni-cafe/owner.html?order=' || p_order.id::text),
      'slc_orders', p_order.id, 'slc-rider:' || p_order.id::text || ':' || p_event
    from public.user_profiles u
    where u.tenant_id = p_order.tenant_id and coalesce(u.is_active, true)
      and lower(coalesce(u.role, '')) in ('owner', 'admin');
    get diagnostics n = row_count;
  exception when others then
    raise warning '_slc_rider_notify skipped: %', sqlerrm;
  end;
  return n;
end;
$$;

-- resolve a rider token -> state. Never raises for a bad token (so the rate-limit hit is kept).
-- state: rate | invalid | expired | cancelled | pending | on_the_way | done
create or replace function public._slc_rider_resolve(p_token text, out l public.slc_rider_links, out o public.slc_orders, out state text)
language plpgsql security definer set search_path to 'public', 'extensions', 'pg_temp' as $$
declare v_ip text := public._slc_rider_ipkey();
begin
  if (select count(*) from public.slc_rider_hits where key = 'bad:' || v_ip and at > now() - interval '10 minutes') >= 20 then
    state := 'rate'; return;
  end if;
  if p_token is null or p_token !~ '^[A-Za-z0-9_-]{40,64}$' then
    perform public._slc_rider_hit('bad:' || v_ip, 1000, interval '10 minutes');
    state := 'invalid'; return;
  end if;
  select * into l from public.slc_rider_links where token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex');
  if not found or l.revoked_at is not null then
    perform public._slc_rider_hit('bad:' || v_ip, 1000, interval '10 minutes');
    l := null; state := 'invalid'; return;
  end if;
  select * into o from public.slc_orders where id = l.order_id and tenant_id = l.tenant_id;
  if not found or o.deleted_at is not null or o.status = 'cancelled' then state := 'cancelled'; return; end if;
  if now() > l.expires_at or (l.done_at is not null and now() > l.done_at + interval '6 hours') then state := 'expired'; return; end if;
  if o.status = 'done' then state := 'done';
  elsif o.status = 'on_the_way' or l.started_at is not null then state := 'on_the_way';
  else state := 'pending';
  end if;
end;
$$;

-- ===== 5. owner RPCs =====
create or replace function public.slc_owner_rider_link(p_order_id uuid)
returns jsonb language plpgsql security definer set search_path to 'public', 'extensions', 'pg_temp' as $$
declare
  tid uuid;
  o public.slc_orders;
  v_token text;
  v_exp timestamptz;
  v_id uuid;
begin
  tid := public.slc_require_owner_tenant();
  select * into o from public.slc_orders where id = p_order_id and tenant_id = tid and deleted_at is null for update;
  if not found then raise exception 'Order not found'; end if;
  if o.status = 'cancelled' then raise exception 'Order is cancelled'; end if;
  if o.status = 'done' then raise exception 'Order is already done'; end if;
  if o.order_type is distinct from 'delivery' then raise exception 'Not a delivery order'; end if;
  if o.paid is distinct from true then raise exception 'Order is not paid'; end if;
  update public.slc_rider_links set revoked_at = now() where order_id = o.id and revoked_at is null;
  v_token := rtrim(translate(encode(extensions.gen_random_bytes(32), 'base64'), '+/', '-_'), '=');
  v_exp := ((coalesce(o.primary_date, public.slc_today_my()) + 2)::timestamp at time zone 'Asia/Kuala_Lumpur');
  if v_exp < now() + interval '12 hours' then v_exp := now() + interval '12 hours'; end if;
  insert into public.slc_rider_links (tenant_id, order_id, token_hash, created_by, expires_at)
  values (tid, o.id, encode(extensions.digest(v_token, 'sha256'), 'hex'), auth.uid(), v_exp)
  returning id into v_id;
  return jsonb_build_object('ok', true, 'token', v_token, 'link_id', v_id, 'expires_at', v_exp);
end;
$$;

create or replace function public.slc_owner_rider_revoke(p_order_id uuid)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare tid uuid; n integer;
begin
  tid := public.slc_require_owner_tenant();
  update public.slc_rider_links set revoked_at = now() where order_id = p_order_id and tenant_id = tid and revoked_at is null;
  get diagnostics n = row_count;
  return jsonb_build_object('ok', true, 'revoked', n);
end;
$$;

-- ===== 6. rider RPCs (anon; token only) =====
create or replace function public.slc_rider_view(p_token text)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare r record;
begin
  select * into r from public._slc_rider_resolve(p_token);
  if r.state in ('rate', 'invalid', 'expired') then return jsonb_build_object('state', r.state); end if;
  if r.state = 'cancelled' then return jsonb_build_object('state', 'cancelled', 'receipt_no', (r.o).receipt_no); end if;
  return jsonb_build_object(
    'state', r.state,
    'receipt_no', (r.o).receipt_no,
    'primary_date', (r.o).primary_date,
    'slot', (r.o).slot,
    'mode', (r.o).mode,
    'items', (select coalesce(jsonb_agg(jsonb_build_object('name', it->>'name', 'code', it->>'code', 'qty', it->'qty', 'opts', it->'opts', 'note', it->>'note')), '[]'::jsonb)
              from jsonb_array_elements(coalesce((r.o).items, '[]'::jsonb)) it),
    'customer_name', (r.o).customer_name,
    'customer_phone', (r.o).customer_phone,
    'delivery_address', (r.o).delivery_address,
    'address_parts', (r.o).payload->'address_parts',
    'room', (r.o).payload->>'room',
    'delivery_lat', (r.o).delivery_lat,
    'delivery_lng', (r.o).delivery_lng,
    'started_at', (r.l).started_at,
    'done_at', coalesce((r.l).done_at, case when r.state = 'done' then (r.o).updated_at end),
    'pod_saved', (r.l).pod_status = 'saved',
    'expires_at', (r.l).expires_at
  );
end;
$$;

create or replace function public.slc_rider_start(p_token text)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare r record; o public.slc_orders;
begin
  select * into r from public._slc_rider_resolve(p_token);
  if r.state not in ('pending', 'on_the_way') then return jsonb_build_object('ok', false, 'error', r.state); end if;
  select * into o from public.slc_orders where id = (r.o).id for update;
  if o.order_type is distinct from 'delivery' then return jsonb_build_object('ok', false, 'error', 'not_delivery'); end if;
  if o.paid is distinct from true then return jsonb_build_object('ok', false, 'error', 'unpaid'); end if;
  if o.status = 'on_the_way' then
    if (r.l).started_at is null then
      update public.slc_rider_links set started_at = now() where id = (r.l).id;
      perform public._slc_rider_notify(o, 'start', 'Rider started delivery · ' || coalesce(o.receipt_no, ''), 'Rider mula hantar · ' || coalesce(o.receipt_no, ''), coalesce(o.customer_name, ''), 1);
    end if;
    return jsonb_build_object('ok', true, 'state', 'on_the_way');
  end if;
  if o.status not in ('payment_confirmed', 'in_calendar', 'cooking', 'ready', 'rider_booked', 'rider_collect', 'proof_submitted', 'awaiting_payment') then
    return jsonb_build_object('ok', false, 'error', 'bad_status');
  end if;
  update public.slc_orders set status = 'on_the_way' where id = o.id;
  insert into public.slc_order_events (tenant_id, order_id, status, note, actor) values (o.tenant_id, o.id, 'on_the_way', null, 'rider');
  update public.slc_rider_links set started_at = coalesce(started_at, now()) where id = (r.l).id;
  perform public._slc_rider_notify(o, 'start', 'Rider started delivery · ' || coalesce(o.receipt_no, ''), 'Rider mula hantar · ' || coalesce(o.receipt_no, ''), coalesce(o.customer_name, ''), 1);
  return jsonb_build_object('ok', true, 'state', 'on_the_way');
end;
$$;

create or replace function public.slc_rider_begin_pod(p_token text, p_mime text, p_size integer)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare r record; v_mime text := lower(coalesce(p_mime, '')); v_ext text; v_path text;
begin
  select * into r from public._slc_rider_resolve(p_token);
  if not (r.state = 'on_the_way' or (r.state = 'done' and coalesce((r.l).pod_status, '') <> 'saved')) then
    return jsonb_build_object('ok', false, 'error', r.state);
  end if;
  if coalesce((r.l).pod_status, '') = 'saved' then return jsonb_build_object('ok', false, 'error', 'pod_saved'); end if;
  if v_mime not in ('image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif') then return jsonb_build_object('ok', false, 'error', 'type'); end if;
  if p_size is null or p_size <= 0 or p_size > 3145728 then return jsonb_build_object('ok', false, 'error', 'size'); end if;
  if not public._slc_rider_hit('pod:' || (r.l).id::text, 10, interval '1 hour') then return jsonb_build_object('ok', false, 'error', 'rate'); end if;
  v_ext := case v_mime when 'image/png' then 'png' when 'image/webp' then 'webp' when 'image/jpeg' then 'jpg' else 'heic' end;
  v_path := (r.l).tenant_id::text || '/' || (r.l).order_id::text || '/' || (r.l).id::text || '/' || gen_random_uuid()::text || '.' || v_ext;
  update public.slc_rider_links
    set pod_status = 'uploading', pod_path = v_path, pod_mime = v_mime, pod_size = p_size, pod_upload_expires = now() + interval '20 minutes'
    where id = (r.l).id;
  return jsonb_build_object('ok', true, 'bucket', 'slc-delivery-pod', 'path', v_path);
end;
$$;

create or replace function public.slc_pod_can_upload(p_name text)
returns boolean language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select exists (
    select 1 from public.slc_rider_links l
    where l.pod_path = p_name and l.pod_status = 'uploading' and l.revoked_at is null
      and l.pod_upload_expires > now() and l.expires_at > now()
  );
$$;

create or replace function public.slc_rider_finish(p_token text, p_lat numeric, p_lng numeric, p_acc numeric)
returns jsonb language plpgsql security definer set search_path to 'public', 'storage', 'pg_temp' as $$
declare
  r record; o public.slc_orders; l public.slc_rider_links;
  v_lat numeric := p_lat; v_lng numeric := p_lng; v_dist integer;
begin
  select * into r from public._slc_rider_resolve(p_token);
  if r.state not in ('on_the_way', 'done') then return jsonb_build_object('ok', false, 'error', r.state); end if;
  select * into l from public.slc_rider_links where id = (r.l).id for update;
  if l.pod_status = 'saved' and r.state = 'done' then return jsonb_build_object('ok', true, 'state', 'done'); end if;
  if l.pod_status is distinct from 'uploading' or l.pod_path is null then return jsonb_build_object('ok', false, 'error', 'no_pod'); end if;
  if not exists (select 1 from storage.objects where bucket_id = 'slc-delivery-pod' and name = l.pod_path) then
    return jsonb_build_object('ok', false, 'error', 'no_pod');
  end if;
  if v_lat is null or v_lng is null or v_lat < -90 or v_lat > 90 or v_lng < -180 or v_lng > 180 then v_lat := null; v_lng := null; end if;
  select * into o from public.slc_orders where id = l.order_id for update;
  if o.paid is distinct from true then return jsonb_build_object('ok', false, 'error', 'unpaid'); end if;
  if v_lat is not null and o.delivery_lat is not null and o.delivery_lng is not null then
    v_dist := round(public.slc_haversine_km(o.delivery_lat, o.delivery_lng, v_lat, v_lng) * 1000);
  end if;
  update public.slc_rider_links
    set pod_status = 'saved', pod_upload_expires = null, pod_at = now(), pod_lat = v_lat, pod_lng = v_lng,
        pod_acc_m = case when v_lat is null or p_acc is null or p_acc < 0 then null else round(least(p_acc, 100000)) end,
        pod_dist_m = v_dist, done_at = now(), started_at = coalesce(started_at, now())
    where id = l.id;
  if o.status <> 'done' then
    update public.slc_orders set status = 'done' where id = o.id;
    insert into public.slc_order_events (tenant_id, order_id, status, note, actor) values (o.tenant_id, o.id, 'done', null, 'rider');
  end if;
  perform public._slc_rider_notify(o, 'done', 'Delivered with POD · ' || coalesce(o.receipt_no, '') || coalesce(' (' || v_dist || ' m)', ''),
    'Selesai dengan POD · ' || coalesce(o.receipt_no, '') || coalesce(' (' || v_dist || ' m)', ''), coalesce(o.customer_name, ''), 1);
  return jsonb_build_object('ok', true, 'state', 'done', 'dist_m', v_dist);
end;
$$;

create or replace function public.slc_rider_report(p_token text, p_reason text, p_note text)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare r record; v_label_en text; v_label_bm text; v_note text;
begin
  select * into r from public._slc_rider_resolve(p_token);
  if r.state not in ('pending', 'on_the_way') then return jsonb_build_object('ok', false, 'error', r.state); end if;
  if p_reason not in ('address', 'no_answer', 'other') then return jsonb_build_object('ok', false, 'error', 'reason'); end if;
  v_note := left(regexp_replace(trim(coalesce(p_note, '')), '\s+', ' ', 'g'), 200);
  if p_reason = 'other' and v_note = '' then return jsonb_build_object('ok', false, 'error', 'note'); end if;
  if not public._slc_rider_hit('rep:' || (r.l).id::text, 5, interval '1 hour') then return jsonb_build_object('ok', false, 'error', 'rate'); end if;
  v_label_en := case p_reason when 'address' then 'Address not found' when 'no_answer' then 'Customer not answering' else 'Other' end;
  v_label_bm := case p_reason when 'address' then 'Alamat tak jumpa' when 'no_answer' then 'Customer tak jawab' else 'Lain-lain' end;
  insert into public.slc_order_events (tenant_id, order_id, status, note, actor)
  values ((r.o).tenant_id, (r.o).id, 'rider_issue', p_reason || case when v_note <> '' then ': ' || v_note else '' end, 'rider');
  perform public._slc_rider_notify(r.o, 'issue_' || to_char(now(), 'HH24MISS'),
    'Rider: ' || v_label_en || ' · ' || coalesce((r.o).receipt_no, ''), 'Rider: ' || v_label_bm || ' · ' || coalesce((r.o).receipt_no, ''),
    coalesce((r.o).customer_name, '') || case when v_note <> '' then ' — ' || v_note else '' end, 2);
  return jsonb_build_object('ok', true);
end;
$$;

-- ===== 7. purge (service role only; called by edge function slc-pod-purge) =====
create or replace function public.slc_pod_purge_due(p_limit integer default 50)
returns table (link_id uuid, prefix text) language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select l.id, l.tenant_id::text || '/' || l.order_id::text || '/' || l.id::text || '/'
  from public.slc_rider_links l
  where l.pod_deleted_at is null and l.pod_path is not null
    and coalesce(l.pod_at, l.pod_upload_expires, l.created_at) < now() - interval '3 days'
  order by coalesce(l.pod_at, l.pod_upload_expires, l.created_at)
  limit greatest(1, least(coalesce(p_limit, 50), 200));
$$;

create or replace function public.slc_pod_mark_deleted(p_ids uuid[])
returns integer language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare n integer;
begin
  update public.slc_rider_links
    set pod_deleted_at = now(), pod_path = null,
        pod_status = case when pod_status = 'saved' then 'saved' else null end, pod_upload_expires = null
    where id = any(p_ids) and pod_deleted_at is null;
  get diagnostics n = row_count;
  return n;
end;
$$;

-- ===== 8. grants =====
revoke all on function public._slc_rider_ipkey() from public, anon, authenticated;
revoke all on function public._slc_rider_hit(text, integer, interval) from public, anon, authenticated;
revoke all on function public._slc_rider_notify(public.slc_orders, text, text, text, text, integer) from public, anon, authenticated;
revoke all on function public._slc_rider_resolve(text) from public, anon, authenticated;
revoke all on function public.slc_owner_rider_link(uuid) from public, anon;
revoke all on function public.slc_owner_rider_revoke(uuid) from public, anon;
grant execute on function public.slc_owner_rider_link(uuid) to authenticated;
grant execute on function public.slc_owner_rider_revoke(uuid) to authenticated;
revoke all on function public.slc_rider_view(text) from public;
revoke all on function public.slc_rider_start(text) from public;
revoke all on function public.slc_rider_begin_pod(text, text, integer) from public;
revoke all on function public.slc_rider_finish(text, numeric, numeric, numeric) from public;
revoke all on function public.slc_rider_report(text, text, text) from public;
revoke all on function public.slc_pod_can_upload(text) from public;
grant execute on function public.slc_rider_view(text) to anon, authenticated;
grant execute on function public.slc_rider_start(text) to anon, authenticated;
grant execute on function public.slc_rider_begin_pod(text, text, integer) to anon, authenticated;
grant execute on function public.slc_rider_finish(text, numeric, numeric, numeric) to anon, authenticated;
grant execute on function public.slc_rider_report(text, text, text) to anon, authenticated;
grant execute on function public.slc_pod_can_upload(text) to anon, authenticated;
revoke all on function public.slc_pod_purge_due(integer) from public, anon, authenticated;
revoke all on function public.slc_pod_mark_deleted(uuid[]) from public, anon, authenticated;
grant execute on function public.slc_pod_purge_due(integer) to service_role;
grant execute on function public.slc_pod_mark_deleted(uuid[]) to service_role;

-- ===== 9. storage policies =====
drop policy if exists slc_pod_rider_insert on storage.objects;
create policy slc_pod_rider_insert on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'slc-delivery-pod' and public.slc_pod_can_upload(name));
drop policy if exists slc_pod_owner_select on storage.objects;
create policy slc_pod_owner_select on storage.objects for select to authenticated
  using (bucket_id = 'slc-delivery-pod' and (storage.foldername(name))[1] = (public.get_my_tenant_id())::text and public.slc_is_owner_member());
drop policy if exists slc_pod_owner_delete on storage.objects;
create policy slc_pod_owner_delete on storage.objects for delete to authenticated
  using (bucket_id = 'slc-delivery-pod' and (storage.foldername(name))[1] = (public.get_my_tenant_id())::text and public.slc_is_owner_member());

-- C. payment proofs: replace the bucket-only policy with a token-checked one for signed-in users
drop policy if exists slc_proofs_auth_insert on storage.objects;
create policy slc_proofs_auth_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'slc-payment-proofs' and (storage.foldername(name))[1] = (public.get_my_tenant_id())::text and public.slc_proof_can_upload(name));
drop policy if exists allow_proof_upload on storage.objects;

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
    into ev from public.slc_order_events e where e.order_id = o.id and e.status <> 'rider_issue';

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

-- TEST block: runs after body.sql inside the same transaction, then raises with the results (everything rolls back).
do $test$
declare
  T uuid := '299d7a89-abe9-45bf-9368-b0a91d96b8cc';
  res text[] := '{}';
  fails int := 0;
  v_owner uuid;
  O public.slc_orders; O2 public.slc_orders; U public.slc_orders;
  j jsonb; t1 text; t2 text; t3 text; p text; pid uuid; n int; n2 int; ok boolean; e text;
  lk public.slc_rider_links;
  procedure_dummy int;
begin
  -- helpers via local functions are not possible in DO; use inline blocks
  select id into v_owner from public.user_profiles where tenant_id = T and role = 'owner' and coalesce(is_active, true) limit 1;
  select * into O from public.slc_orders where tenant_id = T and deleted_at is null and order_type = 'delivery' and paid and status = 'payment_confirmed' and delivery_lat is not null order by created_at desc limit 1;
  select * into O2 from public.slc_orders where tenant_id = T and deleted_at is null and order_type = 'delivery' and paid and status = 'payment_confirmed' and id <> O.id order by created_at desc limit 1;
  -- all unpaid orders are soft-deleted live: restore one inside this rolled-back transaction
  update public.slc_orders set deleted_at = null where id = (select id from public.slc_orders where tenant_id = T and paid is not true and status = 'awaiting_payment' and tracking_token is not null order by created_at desc limit 1);
  select * into U from public.slc_orders where tenant_id = T and deleted_at is null and paid is not true and status = 'awaiting_payment' and tracking_token is not null order by created_at desc limit 1;
  if v_owner is null or O.id is null or O2.id is null or U.id is null then raise exception 'TEST SETUP missing data owner=% O=% O2=% U=%', v_owner is not null, O.id is not null, O2.id is not null, U.id is not null; end if;
  perform set_config('request.headers', '{"x-forwarded-for":"203.0.113.9, 10.0.0.1"}', true);

  -- 1. owner creates link
  perform set_config('request.jwt.claims', json_build_object('sub', v_owner, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  j := public.slc_owner_rider_link(O.id); t1 := j->>'token';
  perform set_config('role', 'postgres', true);
  select * into lk from public.slc_rider_links where id = (j->>'link_id')::uuid;
  ok := length(t1) = 43 and lk.token_hash <> t1 and lk.token_hash = encode(extensions.digest(t1, 'sha256'), 'hex') and lk.expires_at > now();
  res := res || ((case when ok then 'PASS' else 'FAIL' end) || ' 1 owner link: 43-char token, only sha256 stored, expires ' || lk.expires_at); if not ok then fails := fails + 1; end if;

  -- unpaid order -> refused
  perform set_config('role', 'authenticated', true);
  begin perform public.slc_owner_rider_link(U.id); e := 'no error'; exception when others then e := sqlerrm; end;
  perform set_config('role', 'postgres', true);
  ok := e ilike '%not paid%'; res := res || ((case when ok then 'PASS' else 'FAIL' end) || ' 1b link for unpaid order refused: ' || e); if not ok then fails := fails + 1; end if;

  -- anon cannot create links
  perform set_config('request.jwt.claims', '', true);
  perform set_config('role', 'anon', true);
  begin perform public.slc_owner_rider_link(O.id); e := 'no error'; exception when others then e := sqlerrm; end;
  perform set_config('role', 'postgres', true);
  ok := e ilike '%permission denied%'; res := res || ((case when ok then 'PASS' else 'FAIL' end) || ' 1c anon cannot call slc_owner_rider_link: ' || e); if not ok then fails := fails + 1; end if;

  -- 2. anon view: data without prices
  perform set_config('role', 'anon', true);
  j := public.slc_rider_view(t1);
  perform set_config('role', 'postgres', true);
  ok := j->>'state' = 'pending' and j->>'receipt_no' = O.receipt_no and not (j ? 'delivery_fee') and not (j ? 'paid') and not (j ? 'payments') and not (j ? 'grand_total')
        and not exists (select 1 from jsonb_array_elements(j->'items') it where it ? 'unit_price' or it ? 'line_total' or it ? 'price')
        and not (j ? 'tracking_token') and not (j ? 'id');
  res := res || ((case when ok then 'PASS' else 'FAIL' end) || ' 2 view pending; no price/payment/token/order id keys: ' || (select string_agg(k, ',') from jsonb_object_keys(j) k)); if not ok then fails := fails + 1; end if;

  -- 3. wrong / tracking token / altered token
  perform set_config('role', 'anon', true);
  j := jsonb_build_object('a', public.slc_rider_view('garbage')->>'state', 'b', public.slc_rider_view(O.tracking_token)->>'state',
        'c', public.slc_rider_view(left(t1, 42) || case when right(t1, 1) = 'A' then 'B' else 'A' end)->>'state',
        'd', public.slc_rider_start(O.tracking_token)->>'error');
  perform set_config('role', 'postgres', true);
  ok := j->>'a' = 'invalid' and j->>'b' = 'invalid' and j->>'c' = 'invalid' and j->>'d' = 'invalid';
  res := res || ((case when ok then 'PASS' else 'FAIL' end) || ' 3 wrong token / tracking_token / altered token -> invalid ' || j::text); if not ok then fails := fails + 1; end if;

  -- 4. anon has no direct table access
  perform set_config('role', 'anon', true);
  begin select count(*) into n from public.slc_rider_links; e := 'rows ' || n; exception when others then e := sqlerrm; end;
  begin select count(*) into n from public.slc_rider_hits; e := e || ' | rows ' || n; exception when others then e := e || ' | ' || sqlerrm; end;
  perform set_config('role', 'postgres', true);
  ok := e ilike '%permission denied%permission denied%'; res := res || ((case when ok then 'PASS' else 'FAIL' end) || ' 4 anon cannot read slc_rider_links / slc_rider_hits: ' || e); if not ok then fails := fails + 1; end if;

  -- 5. finish before start / without POD
  perform set_config('role', 'anon', true);
  j := public.slc_rider_finish(t1, 3.1, 101.6, 10);
  perform set_config('role', 'postgres', true);
  ok := j->>'ok' = 'false' and (select status from public.slc_orders where id = O.id) = 'payment_confirmed';
  res := res || ((case when ok then 'PASS' else 'FAIL' end) || ' 5 finish before start refused ' || j::text); if not ok then fails := fails + 1; end if;

  -- 6. regenerate -> old dead
  perform set_config('request.jwt.claims', json_build_object('sub', v_owner, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  t2 := public.slc_owner_rider_link(O.id)->>'token';
  perform set_config('request.jwt.claims', '', true);
  perform set_config('role', 'anon', true);
  j := jsonb_build_object('old', public.slc_rider_view(t1)->>'state', 'oldStart', public.slc_rider_start(t1)->>'error', 'new', public.slc_rider_view(t2)->>'state');
  perform set_config('role', 'postgres', true);
  select count(*) into n from public.slc_rider_links where order_id = O.id and revoked_at is null;
  ok := j->>'old' = 'invalid' and j->>'oldStart' = 'invalid' and j->>'new' = 'pending' and n = 1;
  res := res || ((case when ok then 'PASS' else 'FAIL' end) || ' 6 regenerate: old link dead, new pending, 1 active ' || j::text); if not ok then fails := fails + 1; end if;

  -- 7. start
  select count(*) into n2 from public.notifications where ref_id = O.id and type = 'slc.rider_start';
  perform set_config('role', 'anon', true);
  j := public.slc_rider_start(t2);
  perform set_config('role', 'postgres', true);
  select count(*) into n from public.notifications where ref_id = O.id and type = 'slc.rider_start';
  ok := j->>'ok' = 'true' and (select status from public.slc_orders where id = O.id) = 'on_the_way'
        and exists (select 1 from public.slc_order_events where order_id = O.id and status = 'on_the_way' and actor = 'rider') and n > n2
        and not exists (select 1 from public.notifications where ref_id = O.id and type = 'slc.rider_start' and (title ~ 'RM' or body ~ 'RM'))
        and exists (select 1 from public.notifications where ref_id = O.id and type = 'slc.rider_start' and link->>'url' = 'https://mpflemedia-ux.github.io/selera-lemuni-cafe/owner.html?order=' || O.id);
  res := res || ((case when ok then 'PASS' else 'FAIL' end) || ' 7 start -> on_the_way, event actor rider, ' || (n - n2) || ' owner notification(s), deep link url, no RM'); if not ok then fails := fails + 1; end if;
  perform set_config('role', 'anon', true);
  j := public.slc_rider_start(t2);
  perform set_config('role', 'postgres', true);
  select count(*) into n2 from public.notifications where ref_id = O.id and type = 'slc.rider_start';
  ok := j->>'ok' = 'true' and n2 = n; res := res || ((case when ok then 'PASS' else 'FAIL' end) || ' 7b second start: idempotent, no extra notification'); if not ok then fails := fails + 1; end if;

  -- 8. done without POD refused
  perform set_config('role', 'anon', true);
  j := public.slc_rider_finish(t2, 3.1, 101.6, 10);
  perform set_config('role', 'postgres', true);
  ok := j->>'error' = 'no_pod' and (select status from public.slc_orders where id = O.id) = 'on_the_way';
  res := res || ((case when ok then 'PASS' else 'FAIL' end) || ' 8 done without POD refused ' || j::text); if not ok then fails := fails + 1; end if;

  -- 9. begin POD: type/size checks
  perform set_config('role', 'anon', true);
  j := jsonb_build_object('pdf', public.slc_rider_begin_pod(t2, 'application/pdf', 1000)->>'error', 'big', public.slc_rider_begin_pod(t2, 'image/jpeg', 5000000)->>'error');
  p := public.slc_rider_begin_pod(t2, 'image/jpeg', 200000)->>'path';
  perform set_config('role', 'postgres', true);
  ok := j->>'pdf' = 'type' and j->>'big' = 'size' and p like T::text || '/' || O.id::text || '/%.jpg';
  res := res || ((case when ok then 'PASS' else 'FAIL' end) || ' 9 begin POD: pdf/5MB refused, jpeg ok ' || j::text); if not ok then fails := fails + 1; end if;

  -- 10. storage: anon upload only to the issued path
  perform set_config('role', 'anon', true);
  begin insert into storage.objects (bucket_id, name) values ('slc-delivery-pod', T::text || '/' || O.id::text || '/x/evil.jpg'); e := 'inserted'; exception when others then e := sqlerrm; end;
  begin insert into storage.objects (bucket_id, name) values ('slc-delivery-pod', p); e := e || ' | ok'; exception when others then e := e || ' | ' || sqlerrm; end;
  perform set_config('role', 'postgres', true);
  ok := e ilike '%row-level security%| ok'; res := res || ((case when ok then 'PASS' else 'FAIL' end) || ' 10 POD upload: random path refused, issued path allowed: ' || e); if not ok then fails := fails + 1; end if;

  -- 11. finish with POD + location
  perform set_config('role', 'anon', true);
  j := public.slc_rider_finish(t2, O.delivery_lat + 0.00027, O.delivery_lng, 12);
  perform set_config('role', 'postgres', true);
  select * into lk from public.slc_rider_links where order_id = O.id and revoked_at is null;
  ok := j->>'ok' = 'true' and (select status from public.slc_orders where id = O.id) = 'done' and lk.pod_status = 'saved' and lk.pod_dist_m between 25 and 35
        and lk.pod_at is not null and exists (select 1 from public.slc_order_events where order_id = O.id and status = 'done' and actor = 'rider')
        and exists (select 1 from public.notifications where ref_id = O.id and type = 'slc.rider_done');
  res := res || ((case when ok then 'PASS' else 'FAIL' end) || ' 11 finish: done + POD saved, ' || coalesce(lk.pod_dist_m::text, 'null') || ' m from customer, event + notification'); if not ok then fails := fails + 1; end if;

  -- 11b. after done: view done, report refused, start refused
  perform set_config('role', 'anon', true);
  j := jsonb_build_object('v', public.slc_rider_view(t2)->>'state', 'pod', public.slc_rider_view(t2)->>'pod_saved', 'r', public.slc_rider_report(t2, 'address', '')->>'error', 's', public.slc_rider_start(t2)->>'error');
  perform set_config('role', 'postgres', true);
  ok := j->>'v' = 'done' and j->>'pod' = 'true' and j->>'r' = 'done' and j->>'s' = 'done';
  res := res || ((case when ok then 'PASS' else 'FAIL' end) || ' 11b after done: read-only ' || j::text); if not ok then fails := fails + 1; end if;

  -- 12. POD read: anon none, owner yes
  perform set_config('role', 'anon', true);
  select count(*) into n from storage.objects where bucket_id = 'slc-delivery-pod';
  perform set_config('request.jwt.claims', json_build_object('sub', v_owner, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  select count(*) into n2 from storage.objects where bucket_id = 'slc-delivery-pod' and name = p;
  perform set_config('request.jwt.claims', '', true);
  perform set_config('role', 'postgres', true);
  ok := n = 0 and n2 = 1; res := res || ((case when ok then 'PASS' else 'FAIL' end) || ' 12 POD object: anon sees ' || n || ', owner sees ' || n2); if not ok then fails := fails + 1; end if;

  -- 13. track customer does not expose POD or rider issues; report on O2
  perform set_config('request.jwt.claims', json_build_object('sub', v_owner, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  t3 := public.slc_owner_rider_link(O2.id)->>'token';
  perform set_config('request.jwt.claims', '', true);
  perform set_config('role', 'anon', true);
  j := jsonb_build_object('r1', public.slc_rider_report(t3, 'address', 'blok C tiada')->>'ok', 'bad', public.slc_rider_report(t3, 'zzz', '')->>'error', 'other', public.slc_rider_report(t3, 'other', '')->>'error');
  perform set_config('role', 'postgres', true);
  ok := j->>'r1' = 'true' and j->>'bad' = 'reason' and j->>'other' = 'note'
        and exists (select 1 from public.slc_order_events where order_id = O2.id and status = 'rider_issue' and actor = 'rider' and note = 'address: blok C tiada')
        and exists (select 1 from public.notifications where ref_id = O2.id and type like 'slc.rider_issue%' and priority = 2)
        and (select status from public.slc_orders where id = O2.id) = 'payment_confirmed';
  res := res || ((case when ok then 'PASS' else 'FAIL' end) || ' 13 report: event rider_issue (actor rider), prio-2 notification, status unchanged ' || j::text); if not ok then fails := fails + 1; end if;
  perform set_config('role', 'anon', true);
  j := public.slc_track_order(O2.tracking_token);
  e := (public.slc_track_order(O.tracking_token))::text;
  perform set_config('role', 'postgres', true);
  ok := not exists (select 1 from jsonb_array_elements(j->'events') x where x->>'status' = 'rider_issue') and e !~* '(pod_(path|at|lat|lng|status|dist)|slc-delivery-pod|\mPOD\M)';
  res := res || ((case when ok then 'PASS' else 'FAIL' end) || ' 13b track customer: no rider_issue events, no POD data'); if not ok then fails := fails + 1; end if;

  -- 14. report rate limit 5/hour per link
  perform set_config('role', 'anon', true);
  for n in 1..5 loop j := public.slc_rider_report(t3, 'no_answer', ''); end loop;
  perform set_config('role', 'postgres', true);
  ok := j->>'error' = 'rate'; res := res || ((case when ok then 'PASS' else 'FAIL' end) || ' 14 6th report within an hour -> rate ' || j::text); if not ok then fails := fails + 1; end if;

  -- 15. expired link
  update public.slc_rider_links set expires_at = now() - interval '1 minute' where order_id = O2.id and revoked_at is null;
  perform set_config('role', 'anon', true);
  j := jsonb_build_object('v', public.slc_rider_view(t3)->>'state', 's', public.slc_rider_start(t3)->>'error');
  perform set_config('role', 'postgres', true);
  ok := j->>'v' = 'expired' and j->>'s' = 'expired' and (select status from public.slc_orders where id = O2.id) = 'payment_confirmed';
  res := res || ((case when ok then 'PASS' else 'FAIL' end) || ' 15 expired link: view expired, start refused ' || j::text); if not ok then fails := fails + 1; end if;

  -- 16. cancelled order
  update public.slc_rider_links set expires_at = now() + interval '1 day' where order_id = O2.id and revoked_at is null;
  update public.slc_orders set status = 'cancelled' where id = O2.id;
  perform set_config('role', 'anon', true);
  j := jsonb_build_object('v', public.slc_rider_view(t3), 's', public.slc_rider_start(t3)->>'error');
  perform set_config('role', 'postgres', true);
  ok := j->'v'->>'state' = 'cancelled' and not (j->'v' ? 'customer_phone') and j->>'s' = 'cancelled';
  res := res || ((case when ok then 'PASS' else 'FAIL' end) || ' 16 cancelled order: state cancelled, no customer data, start refused'); if not ok then fails := fails + 1; end if;

  -- 17. purge after 3 days keeps time + location
  update public.slc_rider_links set pod_at = now() - interval '4 days' where order_id = O.id and revoked_at is null;
  perform set_config('role', 'anon', true);
  begin perform public.slc_pod_purge_due(10); e := 'allowed'; exception when others then e := sqlerrm; end;
  perform set_config('role', 'service_role', true);
  select count(*) into n from public.slc_pod_purge_due(50) d join public.slc_rider_links l on l.id = d.link_id where l.order_id = O.id;
  select l.id into pid from public.slc_rider_links l where l.order_id = O.id and l.revoked_at is null;
  perform public.slc_pod_mark_deleted(array[pid]);
  perform set_config('role', 'postgres', true);
  select * into lk from public.slc_rider_links where id = pid;
  ok := e ilike '%permission denied%' and n = 1 and lk.pod_path is null and lk.pod_deleted_at is not null and lk.pod_at is not null and lk.pod_lat is not null and lk.pod_dist_m is not null and lk.pod_status = 'saved';
  res := res || ((case when ok then 'PASS' else 'FAIL' end) || ' 17 purge: anon refused, due list has POD > 3 days, path cleared, time/location/distance kept'); if not ok then fails := fails + 1; end if;

  -- 18. C. payment proof uploads
  perform set_config('role', 'anon', true);
  begin insert into storage.objects (bucket_id, name) values ('slc-payment-proofs', T::text || '/no-token/evil.jpg'); e := 'inserted'; exception when others then e := sqlerrm; end;
  j := public.slc_begin_proof_upload(U.tracking_token, 'bukti.jpg', 'image/jpeg', 120000);
  begin insert into storage.objects (bucket_id, name) values ('slc-payment-proofs', j->>'path'); e := e || ' | ok'; exception when others then e := e || ' | ' || sqlerrm; end;
  j := public.slc_finalize_proof_upload(U.tracking_token, (j->>'proof_id')::uuid);
  perform set_config('role', 'postgres', true);
  ok := e ilike '%row-level security%| ok' and j->>'ok' = 'true';
  res := res || ((case when ok then 'PASS' else 'FAIL' end) || ' 18 customer proof: no-token upload refused; begin -> upload -> finalize ok: ' || e || ' ' || j::text); if not ok then fails := fails + 1; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', v_owner, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  begin insert into storage.objects (bucket_id, name) values ('slc-payment-proofs', T::text || '/owner/random.jpg'); e := 'inserted'; exception when others then e := sqlerrm; end;
  j := public.slc_begin_proof_upload(U.tracking_token, 'bukti2.jpg', 'image/jpeg', 120000);
  begin insert into storage.objects (bucket_id, name) values ('slc-payment-proofs', j->>'path'); e := e || ' | ok'; exception when others then e := e || ' | ' || sqlerrm; end;
  perform set_config('request.jwt.claims', '', true);
  perform set_config('role', 'postgres', true);
  ok := e ilike '%row-level security%| ok'; res := res || ((case when ok then 'PASS' else 'FAIL' end) || ' 18b owner proof: random path refused, token flow ok: ' || e); if not ok then fails := fails + 1; end if;
  ok := not exists (select 1 from pg_policies where schemaname = 'storage' and policyname = 'allow_proof_upload');
  res := res || ((case when ok then 'PASS' else 'FAIL' end) || ' 18c allow_proof_upload dropped'); if not ok then fails := fails + 1; end if;

  -- 19. bad-token rate limit per IP (20 / 10 min)
  perform set_config('role', 'anon', true);
  for n in 1..25 loop j := public.slc_rider_view('x' || n); end loop;
  e := public.slc_rider_view(t2)->>'state';
  perform set_config('request.headers', '{"x-forwarded-for":"198.51.100.7"}', true);
  j := j || jsonb_build_object('other_ip', public.slc_rider_view(t2)->>'state');
  perform set_config('role', 'postgres', true);
  ok := j->>'state' = 'rate' and e = 'rate' and j->>'other_ip' = 'done' and not exists (select 1 from public.slc_rider_hits where key like '%203.0.113%');
  res := res || ((case when ok then 'PASS' else 'FAIL' end) || ' 19 >20 bad tokens from one IP -> rate (even valid token); other IP fine; raw IP not stored ' || j::text); if not ok then fails := fails + 1; end if;

  raise exception E'TEST RESULTS (rolled back) fails=%\n%', fails, array_to_string(res, E'\n');
end;
$test$;
ROLLBACK;
