// supabase/functions/social-post/index.ts
//
// Admin > Social posting: posts one video to YouTube, TikTok and Instagram
// through each platform's official API. Platform admins only.
//
//   GET  ?code=...&state=...           the platforms' OAuth redirect (signed state)
//   POST { action: 'connect', provider }     -> { url } to the platform's consent page
//   POST { action: 'disconnect', provider }
//   POST { action: 'tiktok_creator' }        -> TikTok's creator info (nickname, privacy options)
//   POST { action: 'create', ... }           -> { id }; a post and its targets
//   POST { action: 'advance' }               moves due targets along (the admin page calls it)
//   POST { action: 'retry', target_id }
//   POST { action: 'delete', post_id }
//   POST { action: 'tick' } with x-social-secret: the same as advance, from the database every 5 minutes
//
// Tokens are stored encrypted (AES-GCM, key from SOCIAL_TOKEN_KEY) and never leave this function.
//
// Secrets: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, SOCIAL_TOKEN_KEY
//          GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET          (YouTube)
//          TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET         (TikTok)
//          INSTAGRAM_APP_ID, INSTAGRAM_APP_SECRET          (Instagram)
// Optional: SOCIAL_RETURN_URL (default https://stampfix.app/admin)
// Redirect URI to register with every platform: <SUPABASE_URL>/functions/v1/social-post
// Deploy:  supabase functions deploy social-post

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

const env = (k: string) => Deno.env.get(k) ?? '';
const SUPABASE_URL = env('SUPABASE_URL');
const TOKEN_KEY = env('SOCIAL_TOKEN_KEY');
const RETURN_URL = env('SOCIAL_RETURN_URL') || 'https://stampfix.app/admin';
const REDIRECT_URI = `${SUPABASE_URL}/functions/v1/social-post`;
const BUCKET = 'social-posts';
const IG = 'https://graph.instagram.com/v23.0';
const TT = 'https://open.tiktokapis.com/v2';

type Provider = 'youtube' | 'tiktok' | 'instagram';
const PROVIDERS: Provider[] = ['youtube', 'tiktok', 'instagram'];
const NAMES: Record<Provider, string> = { youtube: 'YouTube', tiktok: 'TikTok', instagram: 'Instagram' };
const CREDS: Record<Provider, [string, string]> = {
  youtube: [env('GOOGLE_CLIENT_ID'), env('GOOGLE_CLIENT_SECRET')],
  tiktok: [env('TIKTOK_CLIENT_KEY'), env('TIKTOK_CLIENT_SECRET')],
  instagram: [env('INSTAGRAM_APP_ID'), env('INSTAGRAM_APP_SECRET')],
};

const db = createClient(SUPABASE_URL, env('SUPABASE_SERVICE_ROLE_KEY'));

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-social-secret',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const back = (q: Record<string, string>) =>
  new Response(null, { status: 302, headers: { Location: `${RETURN_URL}?${new URLSearchParams(q)}` } });

// ---- Encryption and the signed OAuth state ---------------------------------------
const te = new TextEncoder();
const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const keyBytes = (label: string) => crypto.subtle.digest('SHA-256', te.encode(`${label}:${TOKEN_KEY}`));
const aesKey = async () => crypto.subtle.importKey('raw', await keyBytes('aes'), 'AES-GCM', false, ['encrypt', 'decrypt']);
const hmacKey = async () =>
  crypto.subtle.importKey('raw', await keyBytes('state'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);

async function seal(s: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aesKey(), te.encode(s)));
  return `${b64(iv)}.${b64(ct)}`;
}
async function unseal(s: string): Promise<string> {
  const [iv, ct] = s.split('.').map(unb64);
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await aesKey(), ct));
}
async function signState(o: { p: Provider; u: string; x: number }): Promise<string> {
  const body = te.encode(JSON.stringify(o));
  return `${b64(body)}.${b64(new Uint8Array(await crypto.subtle.sign('HMAC', await hmacKey(), body)))}`;
}
async function readState(s: string): Promise<{ p: Provider; u: string; x: number } | null> {
  try {
    const [body, sig] = s.split('.').map(unb64);
    if (!(await crypto.subtle.verify('HMAC', await hmacKey(), sig, body))) return null;
    const o = JSON.parse(new TextDecoder().decode(body));
    return PROVIDERS.includes(o.p) && o.x > Date.now() ? o : null;
  } catch { return null; }
}

// ---- Platform calls ---------------------------------------------------------------
async function apiError(res: Response): Promise<string> {
  const text = await res.text();
  let msg = text;
  try {
    const j = JSON.parse(text);
    msg = j.error?.message ?? j.error_description ?? j.error?.error_user_msg ?? j.error_message ?? j.message ?? text;
    if (typeof msg !== 'string') msg = JSON.stringify(msg);
  } catch { /* plain text */ }
  return `${res.status}: ${msg}`.slice(0, 500);
}
async function call(url: string, init: RequestInit = {}): Promise<any> {
  const res = await fetch(url, init);
  if (!res.ok) throw new Error(await apiError(res));
  const j = await res.json();
  // TikTok answers 200 with an error code in the body.
  if (j?.error?.code && j.error.code !== 'ok') throw new Error(`${j.error.code}: ${j.error.message ?? ''}`);
  return j;
}
const form = (o: Record<string, string>) => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams(o),
});
const bearer = (token: string, extra: Record<string, string> = {}) => ({ Authorization: `Bearer ${token}`, ...extra });

type Tokens = { access_token: string; refresh_token?: string; expires_in?: number; refresh_expires_in?: number };

function connectUrl(p: Provider, state: string): string {
  const [id] = CREDS[p];
  if (p === 'youtube') {
    return 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
      client_id: id, redirect_uri: REDIRECT_URI, response_type: 'code', state,
      scope: 'https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly',
      access_type: 'offline', prompt: 'consent',
    });
  }
  if (p === 'tiktok') {
    return 'https://www.tiktok.com/v2/auth/authorize/?' + new URLSearchParams({
      client_key: id, redirect_uri: REDIRECT_URI, response_type: 'code', state,
      scope: 'user.info.basic,video.publish',
    });
  }
  return 'https://www.instagram.com/oauth/authorize?' + new URLSearchParams({
    client_id: id, redirect_uri: REDIRECT_URI, response_type: 'code', state,
    scope: 'instagram_business_basic,instagram_business_content_publish',
  });
}

/** Swaps the code from the consent page for tokens, and reads the account's name. */
async function exchange(p: Provider, code: string): Promise<{ tokens: Tokens; id: string; name: string }> {
  const [id, secret] = CREDS[p];
  if (p === 'youtube') {
    const tokens = await call('https://oauth2.googleapis.com/token', form({
      code, client_id: id, client_secret: secret, redirect_uri: REDIRECT_URI, grant_type: 'authorization_code',
    }));
    const ch = await call('https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true', { headers: bearer(tokens.access_token) });
    const c = ch.items?.[0];
    if (!c) throw new Error('This Google account has no YouTube channel');
    return { tokens, id: c.id, name: c.snippet?.title ?? '' };
  }
  if (p === 'tiktok') {
    const tokens = await call(`${TT}/oauth/token/`, form({
      client_key: id, client_secret: secret, code, grant_type: 'authorization_code', redirect_uri: REDIRECT_URI,
    }));
    const me = await call(`${TT}/user/info/?fields=open_id,display_name`, { headers: bearer(tokens.access_token) });
    return { tokens, id: tokens.open_id, name: me.data?.user?.display_name ?? '' };
  }
  const short = await call('https://api.instagram.com/oauth/access_token', form({
    client_id: id, client_secret: secret, grant_type: 'authorization_code', redirect_uri: REDIRECT_URI, code,
  }));
  const shortToken = short.access_token ?? short.data?.[0]?.access_token;
  const tokens = await call('https://graph.instagram.com/access_token?' + new URLSearchParams({
    grant_type: 'ig_exchange_token', client_secret: secret, access_token: shortToken,
  }));
  const me = await call(`${IG}/me?fields=user_id,username&access_token=${encodeURIComponent(tokens.access_token)}`);
  return { tokens, id: String(me.user_id ?? me.id), name: me.username ?? '' };
}

const expiry = (s?: number) => (s ? new Date(Date.now() + s * 1000).toISOString() : null);

async function saveTokens(p: Provider, t: Tokens, account?: { id: string; name: string; by: string }) {
  const row: Record<string, unknown> = {
    provider: p,
    access_token: await seal(t.access_token),
    expires_at: expiry(t.expires_in),
    updated_at: new Date().toISOString(),
  };
  if (t.refresh_token) row.refresh_token = await seal(t.refresh_token);
  if (t.refresh_expires_in) row.refresh_expires_at = expiry(t.refresh_expires_in);
  if (account) {
    Object.assign(row, { account_id: account.id, account_name: account.name, connected_by: account.by, connected_at: row.updated_at });
    if (!t.refresh_token) row.refresh_token = null;
  }
  const { error } = await db.from('social_connections').upsert(row);
  if (error) throw new Error(error.message);
}

/** A working access token, refreshed first when it's about to run out. */
async function getToken(p: Provider): Promise<string> {
  const { data: c } = await db.from('social_connections').select('*').eq('provider', p).maybeSingle();
  if (!c) throw new Error(`${NAMES[p]} is not connected`);
  const margin = p === 'instagram' ? 10 * 86400e3 : 5 * 60e3;
  if (!c.expires_at || new Date(c.expires_at).getTime() - Date.now() > margin) return unseal(c.access_token);

  const [id, secret] = CREDS[p];
  let t: Tokens;
  if (p === 'instagram') {
    t = await call('https://graph.instagram.com/refresh_access_token?' + new URLSearchParams({
      grant_type: 'ig_refresh_token', access_token: await unseal(c.access_token),
    }));
  } else {
    if (!c.refresh_token) throw new Error(`${NAMES[p]} needs connecting again`);
    const refresh_token = await unseal(c.refresh_token);
    t = p === 'youtube'
      ? await call('https://oauth2.googleapis.com/token', form({ client_id: id, client_secret: secret, refresh_token, grant_type: 'refresh_token' }))
      : await call(`${TT}/oauth/token/`, form({ client_key: id, client_secret: secret, refresh_token, grant_type: 'refresh_token' }));
  }
  await saveTokens(p, t);
  return t.access_token;
}

// ---- Posting ------------------------------------------------------------------------
type Post = {
  id: string; video_path: string; video_size: number; thumb_path: string | null; title: string;
  description: string; tiktok_caption: string; instagram_caption: string; tags: string[];
  made_for_kids: boolean; ai_label: boolean; run_at: string;
};
type Target = { id: string; post_id: string; provider: Provider; options: Record<string, unknown>; state: string; external_id: string | null; updated_at: string };
type Patch = { state: string; external_id?: string | null; url?: string | null; error?: string | null };

const files = new Map<string, Promise<Blob>>();
function file(path: string): Promise<Blob> {
  if (!files.has(path)) {
    files.set(path, db.storage.from(BUCKET).download(path).then(({ data, error }) => {
      if (error || !data) throw new Error(`Could not read ${path}: ${error?.message ?? 'missing'}`);
      return data;
    }));
  }
  return files.get(path)!;
}
const signedUrl = async (path: string) => {
  const { data, error } = await db.storage.from(BUCKET).createSignedUrl(path, 6 * 3600);
  if (error || !data) throw new Error(error?.message ?? 'no signed url');
  return data.signedUrl;
};

async function startYouTube(t: Target, post: Post): Promise<Patch> {
  const token = await getToken('youtube');
  const video = await file(post.video_path);
  const init = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
    method: 'POST',
    headers: bearer(token, {
      'Content-Type': 'application/json; charset=UTF-8',
      'X-Upload-Content-Length': String(video.size),
      'X-Upload-Content-Type': video.type || 'video/mp4',
    }),
    body: JSON.stringify({
      snippet: { title: post.title.slice(0, 100), description: post.description.slice(0, 5000), tags: post.tags, categoryId: '27' },
      status: {
        privacyStatus: (t.options.privacy as string) ?? 'public',
        selfDeclaredMadeForKids: post.made_for_kids,
        containsSyntheticMedia: post.ai_label,
      },
    }),
  });
  if (!init.ok) throw new Error(await apiError(init));
  const v = await call(init.headers.get('Location')!, { method: 'PUT', headers: { 'Content-Type': video.type || 'video/mp4' }, body: video });

  let note: string | null = null;
  if (post.thumb_path) {
    try {
      const img = await file(post.thumb_path);
      await call(`https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${v.id}`, {
        method: 'POST', headers: bearer(token, { 'Content-Type': img.type || 'image/jpeg' }), body: img,
      });
    } catch (e) {
      note = `Posted, but the thumbnail was not set (${(e as Error).message}). Custom thumbnails need a phone-verified channel.`;
    }
  }
  return { state: 'published', external_id: v.id, url: `https://youtube.com/shorts/${v.id}`, error: note };
}

async function startTikTok(t: Target, post: Post): Promise<Patch> {
  const token = await getToken('tiktok');
  const bytes = new Uint8Array(await (await file(post.video_path)).arrayBuffer());
  const size = bytes.byteLength;
  // TikTok: one chunk up to 64 MB; above that, equal chunks with the rest in the last one.
  const chunk = size <= 64 * 1024 * 1024 ? size : 32 * 1024 * 1024;
  const count = Math.floor(size / chunk);
  const o = t.options;
  const init = await call(`${TT}/post/publish/video/init/`, {
    method: 'POST',
    headers: bearer(token, { 'Content-Type': 'application/json; charset=UTF-8' }),
    body: JSON.stringify({
      post_info: {
        title: (post.tiktok_caption || post.description).slice(0, 2200),
        privacy_level: o.privacy_level,
        disable_comment: !!o.disable_comment,
        disable_duet: !!o.disable_duet,
        disable_stitch: !!o.disable_stitch,
        brand_content_toggle: !!o.brand_content,
        brand_organic_toggle: !!o.brand_organic,
        is_aigc: post.ai_label,
      },
      source_info: { source: 'FILE_UPLOAD', video_size: size, chunk_size: chunk, total_chunk_count: count },
    }),
  });
  for (let i = 0; i < count; i++) {
    const start = i * chunk;
    const end = i === count - 1 ? size : start + chunk;
    const res = await fetch(init.data.upload_url, {
      method: 'PUT',
      headers: { 'Content-Type': 'video/mp4', 'Content-Range': `bytes ${start}-${end - 1}/${size}` },
      body: bytes.subarray(start, end),
    });
    if (!res.ok) throw new Error(await apiError(res));
  }
  return { state: 'processing', external_id: init.data.publish_id };
}

async function pollTikTok(t: Target): Promise<Patch | null> {
  const token = await getToken('tiktok');
  const j = await call(`${TT}/post/publish/status/fetch/`, {
    method: 'POST',
    headers: bearer(token, { 'Content-Type': 'application/json; charset=UTF-8' }),
    body: JSON.stringify({ publish_id: t.external_id }),
  });
  const s = j.data?.status;
  if (s === 'FAILED') throw new Error(`TikTok: ${j.data?.fail_reason ?? 'failed'}`);
  if (s === 'PUBLISH_COMPLETE') {
    const id = j.data?.publicaly_available_post_id?.[0];
    return { state: 'published', url: id ? `https://www.tiktok.com/video/${id}` : null };
  }
  return null;
}

async function startInstagram(_t: Target, post: Post): Promise<Patch> {
  const token = await getToken('instagram');
  const params: Record<string, string> = {
    media_type: 'REELS',
    video_url: await signedUrl(post.video_path),
    caption: (post.instagram_caption || post.description).slice(0, 2200),
    share_to_feed: 'true',
    access_token: token,
  };
  if (post.thumb_path) params.cover_url = await signedUrl(post.thumb_path);
  const j = await call(`${IG}/me/media`, form(params));
  return { state: 'processing', external_id: j.id };
}

async function pollInstagram(t: Target): Promise<Patch | null> {
  const raw = await getToken('instagram');
  const token = encodeURIComponent(raw);
  const c = await call(`${IG}/${t.external_id}?fields=status_code,status&access_token=${token}`);
  if (c.status_code === 'ERROR' || c.status_code === 'EXPIRED') throw new Error(`Instagram: ${c.status ?? c.status_code}`);
  if (c.status_code !== 'FINISHED') return null;
  const pub = await call(`${IG}/me/media_publish`, form({ creation_id: String(t.external_id), access_token: raw }));
  const m = await call(`${IG}/${pub.id}?fields=permalink&access_token=${token}`).catch(() => null);
  return { state: 'published', external_id: pub.id, url: m?.permalink ?? null };
}

const START = { youtube: startYouTube, tiktok: startTikTok, instagram: startInstagram };
const POLL: Record<Provider, ((t: Target) => Promise<Patch | null>) | null> = { youtube: null, tiktok: pollTikTok, instagram: pollInstagram };

async function setTarget(id: string, patch: Patch) {
  await db.from('social_targets').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', id);
}

async function removeFilesIfDone(post: Post) {
  const { data } = await db.from('social_targets').select('state').eq('post_id', post.id);
  if (!data?.every((r) => r.state === 'published')) return;
  await db.storage.from(BUCKET).remove([post.video_path, post.thumb_path].filter(Boolean) as string[]);
  await db.from('social_posts').update({ files_removed: true }).eq('id', post.id);
}

/** One step for one target: upload a queued one, or check on a processing one. */
async function step(t: Target, post: Post) {
  try {
    let patch: Patch | null;
    if (t.state === 'queued') {
      // Claim it, so a second run at the same time doesn't upload it twice.
      const { data } = await db.from('social_targets')
        .update({ state: 'uploading', error: null, updated_at: new Date().toISOString() })
        .eq('id', t.id).eq('state', 'queued').select('id');
      if (!data?.length) return;
      patch = await START[t.provider](t, post);
    } else {
      if (Date.now() - new Date(t.updated_at).getTime() > 2 * 3600e3) throw new Error(`${NAMES[t.provider]} was still processing after 2 hours`);
      patch = await POLL[t.provider]!(t);
      if (!patch) return;
    }
    await setTarget(t.id, patch);
    if (patch.state === 'published') await removeFilesIfDone(post);
  } catch (e) {
    await setTarget(t.id, { state: 'failed', error: (e as Error).message.slice(0, 500) });
  }
}

async function advance() {
  const started = Date.now();
  const now = new Date(started).toISOString();
  // An upload cut off by a timeout would stay "uploading" forever.
  await db.from('social_targets').update({ state: 'failed', error: 'The upload was cut off. Press Retry.', updated_at: now })
    .eq('state', 'uploading').lt('updated_at', new Date(Date.now() - 15 * 60e3).toISOString());

  // Instagram's token lasts 60 days; refresh it well before then.
  const { data: ig } = await db.from('social_connections').select('provider').eq('provider', 'instagram').maybeSingle();
  if (ig) await getToken('instagram').catch(() => { /* shown when posting */ });

  const { data } = await db.from('social_targets')
    .select('*, post:social_posts(*)')
    .in('state', ['queued', 'processing'])
    .order('created_at');
  let steps = 0;
  for (const row of (data ?? []) as (Target & { post: Post })[]) {
    if (row.state === 'queued' && new Date(row.post.run_at).getTime() > started) continue;
    if (row.state === 'queued' && Date.now() - started > 90e3) break; // leave room before the time limit
    await step(row, row.post);
    steps++;
  }
  return { steps };
}

// ---- Requests -----------------------------------------------------------------------
async function callback(url: URL): Promise<Response> {
  const st = await readState(url.searchParams.get('state') ?? '');
  if (!st) return back({ social_error: 'The connect link expired. Try again.' });
  const code = url.searchParams.get('code');
  if (!code) {
    const why = url.searchParams.get('error_description') ?? url.searchParams.get('error') ?? 'cancelled';
    return back({ social_error: `${NAMES[st.p]}: ${why}` });
  }
  try {
    const { tokens, id, name } = await exchange(st.p, code);
    await saveTokens(st.p, tokens, { id, name, by: st.u });
    return back({ social_connected: st.p });
  } catch (e) {
    return back({ social_error: `${NAMES[st.p]}: ${(e as Error).message}` });
  }
}

const str = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max);
const pathOk = (p: string, uid: string) => p.startsWith(`${uid}/`) && /^[\w\-./]+$/.test(p) && !p.includes('..');

async function create(b: Record<string, any>, uid: string): Promise<Response> {
  const targets = (b.targets ?? {}) as Partial<Record<Provider, Record<string, unknown>>>;
  const chosen = PROVIDERS.filter((p) => targets[p]);
  const video = str(b.video_path, 300);
  const thumb = b.thumb_path ? str(b.thumb_path, 300) : null;
  const title = str(b.title, 100);
  if (!chosen.length) return json({ error: 'Pick at least one platform' }, 400);
  if (!pathOk(video, uid) || (thumb && !pathOk(thumb, uid))) return json({ error: 'bad_file' }, 400);
  if (!title) return json({ error: 'A title is needed' }, 400);
  if (targets.tiktok && !targets.tiktok.privacy_level) return json({ error: 'Choose who can see the TikTok post' }, 400);
  const { data: conns } = await db.from('social_connections').select('provider');
  const missing = chosen.filter((p) => !conns?.some((c) => c.provider === p));
  if (missing.length) return json({ error: `Connect ${missing.map((p) => NAMES[p]).join(', ')} first` }, 400);

  const runAt = b.run_at ? new Date(b.run_at) : new Date();
  if (isNaN(runAt.getTime())) return json({ error: 'bad_time' }, 400);
  const { data: post, error } = await db.from('social_posts').insert({
    created_by: uid,
    video_path: video,
    video_size: Number(b.video_size) || 0,
    thumb_path: thumb,
    title,
    description: str(b.description, 5000),
    tiktok_caption: str(b.tiktok_caption, 2200),
    instagram_caption: str(b.instagram_caption, 2200),
    tags: (Array.isArray(b.tags) ? b.tags : []).map((t: unknown) => str(t, 60)).filter(Boolean).slice(0, 30),
    made_for_kids: !!b.made_for_kids,
    ai_label: b.ai_label !== false,
    run_at: runAt.toISOString(),
  }).select('id').single();
  if (error) return json({ error: error.message }, 400);
  const { error: tErr } = await db.from('social_targets')
    .insert(chosen.map((p) => ({ post_id: post.id, provider: p, options: targets[p] })));
  if (tErr) return json({ error: tErr.message }, 400);
  return json({ id: post.id });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (!TOKEN_KEY) return json({ error: 'SOCIAL_TOKEN_KEY not set' }, 500);
  if (req.method === 'GET') return callback(new URL(req.url));
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const b = await req.json().catch(() => ({}));

  const secret = req.headers.get('x-social-secret')?.trim();
  if (secret) {
    const { data: ok } = await db.rpc('social_secret_ok', { p_secret: secret });
    if (!ok) return json({ error: 'Forbidden' }, 403);
    return json(await advance());
  }

  const userClient = createClient(SUPABASE_URL, env('SUPABASE_ANON_KEY'), {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  });
  const { data: { user } } = await userClient.auth.getUser();
  if (!user) return json({ error: 'Not authenticated' }, 401);
  const { data: isAdmin } = await userClient.rpc('is_platform_admin');
  if (isAdmin !== true) return json({ error: 'Forbidden' }, 403);

  const p = b.provider as Provider;
  try {
    switch (b.action) {
      case 'connect':
        if (!PROVIDERS.includes(p)) return json({ error: 'bad_provider' }, 400);
        if (!CREDS[p][0] || !CREDS[p][1]) return json({ error: `${NAMES[p]} app keys are not set yet (see the setup guide)` }, 400);
        return json({ url: connectUrl(p, await signState({ p, u: user.id, x: Date.now() + 15 * 60e3 })) });
      case 'disconnect':
        if (!PROVIDERS.includes(p)) return json({ error: 'bad_provider' }, 400);
        await db.from('social_connections').delete().eq('provider', p);
        return json({ ok: true });
      case 'tiktok_creator': {
        const token = await getToken('tiktok');
        const j = await call(`${TT}/post/publish/creator_info/query/`, {
          method: 'POST', headers: bearer(token, { 'Content-Type': 'application/json; charset=UTF-8' }),
        });
        return json(j.data);
      }
      case 'create':
        return await create(b, user.id);
      case 'advance':
        return json(await advance());
      case 'retry': {
        await db.from('social_targets').update({ state: 'queued', error: null, external_id: null, updated_at: new Date().toISOString() })
          .eq('id', str(b.target_id, 40)).eq('state', 'failed');
        return json({ ok: true });
      }
      case 'delete': {
        const id = str(b.post_id, 40);
        const { data: post } = await db.from('social_posts').select('*').eq('id', id).maybeSingle();
        if (!post) return json({ error: 'not_found' }, 404);
        const { data: busy } = await db.from('social_targets').select('id').eq('post_id', id).in('state', ['uploading', 'processing']);
        if (busy?.length) return json({ error: 'It is uploading right now; try again in a minute' }, 400);
        await db.storage.from(BUCKET).remove([post.video_path, post.thumb_path].filter(Boolean));
        await db.from('social_posts').delete().eq('id', id);
        return json({ ok: true });
      }
      default:
        return json({ error: 'bad_action' }, 400);
    }
  } catch (e) {
    return json({ error: (e as Error).message }, 400);
  }
});
