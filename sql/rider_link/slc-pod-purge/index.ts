// Selera Lemuni Cafe — slc-pod-purge (v98 Link Rider).
// Deletes delivery POD photos older than 3 days from the private bucket slc-delivery-pod through the Storage API
// (direct SQL deletes are blocked by storage.protect_objects_delete), then clears pod_path via slc_pod_mark_deleted.
// POD time, location and distance stay in slc_rider_links. Called hourly by pg_cron with header x-push-secret
// (vault push_cron_secret == edge secret PUSH_CRON_SECRET). Deploy with verify_jwt = false (secret checked here).
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const env = (k: string) => Deno.env.get(k) || '';
const clean = (v: string | null | undefined) => String(v || '').trim().replace(/^(['"])(.*)\1$/, '$2').trim();
const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const BUCKET = 'slc-delivery-pod';

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return json(405, { ok: false, error: 'method' });
  const secret = clean(env('PUSH_CRON_SECRET'));
  if (!secret || clean(req.headers.get('x-push-secret')) !== secret) return json(401, { ok: false, error: 'secret' });
  const sb = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });
  const { data: due, error } = await sb.rpc('slc_pod_purge_due', { p_limit: 50 });
  if (error) return json(500, { ok: false, error: 'due', detail: error.message });
  const marked: string[] = [];
  let files = 0, errors = 0;
  for (const d of (due || []) as { link_id: string; prefix: string }[]) {
    const prefix = String(d.prefix || '');
    if (!/^[0-9a-f-]{36}\/[0-9a-f-]{36}\/[0-9a-f-]{36}\/$/.test(prefix)) { errors++; continue; }
    const { data: list, error: le } = await sb.storage.from(BUCKET).list(prefix.slice(0, -1), { limit: 100 });
    if (le) { errors++; continue; }
    const paths = (list || []).filter((f) => f && f.name).map((f) => prefix + f.name);
    if (paths.length) {
      const { error: re } = await sb.storage.from(BUCKET).remove(paths);
      if (re) { errors++; continue; }
      files += paths.length;
    }
    marked.push(d.link_id);
  }
  if (marked.length) {
    const { error: me } = await sb.rpc('slc_pod_mark_deleted', { p_ids: marked });
    if (me) return json(500, { ok: false, error: 'mark', detail: me.message, files });
  }
  return json(200, { ok: true, due: (due || []).length, marked: marked.length, files, errors });
});
