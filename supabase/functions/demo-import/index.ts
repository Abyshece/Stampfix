// supabase/functions/demo-import/index.ts
//
// Admin > Demo pages: fill a demo from the shop's Instagram account, its
// Google Maps link and its website. Platform admins only. No AI: everything
// comes from Instagram (Meta's official API), the link, the OpenStreetMap
// listing (Geoapify) and the website's own HTML.
//
//   { action: 'instagram', handle } -> a business or creator account through Meta's business
//                               discovery: name, bio, website, profile picture, followers and
//                               its latest photos and videos. Instagram keeps the file of videos
//                               with music from its library (and of reels whose owner turned
//                               downloads off): those come with their cover picture only.
//   { action: 'maps', url }  -> the shop from a Google Maps link: name, address, city, country,
//                               and from its map listing the website, phone, Instagram, Facebook.
//                               Only the link is read (redirects are followed, the Maps page
//                               itself is never loaded).
//   { action: 'site', url }  -> what the shop's website offers: logo and photo candidates,
//                               videos, its own description, Instagram/Facebook/TikTok,
//                               ordering and delivery pages, and a link to its menu.
//   { action: 'file', url }  -> one picture (or MP4 video) from those pages, so the browser can
//                               add it to the demo the same way as an upload. Bytes come back as
//                               application/octet-stream with the real type in x-file-type.
// Nothing is saved here; the editor saves what the admin keeps.
//
// Secrets: SUPABASE_URL, SUPABASE_ANON_KEY (always set by Supabase);
//          GEOAPIFY_API_KEY (the same key Outreach uses; without it, 'maps' returns only what
//          the link itself says);
//          IG_USER_ID and IG_ACCESS_TOKEN for 'instagram': the id of Stampfix's own Instagram
//          business account and a Facebook user access token with instagram_basic,
//          instagram_manage_insights and pages_read_engagement. Optional IG_GRAPH_VERSION
//          (e.g. v24.0; without it, the Meta app's default version).
// Deploy:  supabase functions deploy demo-import --no-verify-jwt   (it checks callers itself)

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
import {
  isGoogleMapsUrl, isPublicUrl, unwrapConsent, parseMapsUrl, splitAddress, pickListing, readSite, pageRedirect, cleanWebsite,
  instagramHandle, shapeInstagram, instagramError,
} from './parse.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
const GEOAPIFY_KEY = (Deno.env.get('GEOAPIFY_API_KEY') ?? '').trim();
const IG_USER_ID = (Deno.env.get('IG_USER_ID') ?? '').trim();
const IG_TOKEN = (Deno.env.get('IG_ACCESS_TOKEN') ?? '').trim();
const IG_VERSION = (Deno.env.get('IG_GRAPH_VERSION') ?? '').trim();

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Expose-Headers': 'x-file-type',
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const MB = 1024 * 1024;

/** GET with redirects followed one by one, each address checked before it is asked. */
async function fetchChecked(url: string, check: (u: string) => boolean, opts: { hops: number; ms: number; accept: string; stopAt?: (u: string) => boolean }) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), opts.ms);
  try {
    let current = url;
    for (let hop = 0; hop <= opts.hops; hop++) {
      if (!check(current)) throw new Error('blocked_url');
      if (hop > 0 && opts.stopAt?.(current)) return { res: null, url: current };
      const res = await fetch(current, {
        redirect: 'manual', signal: ctrl.signal,
        headers: { 'User-Agent': UA, Accept: opts.accept, 'Accept-Language': 'de-DE,de;q=0.9,en;q=0.8' },
      });
      if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
        await res.body?.cancel();
        current = new URL(res.headers.get('location')!, current).toString();
        continue;
      }
      return { res, url: current };
    }
    throw new Error('too_many_redirects');
  } finally {
    clearTimeout(timer);
  }
}

/** The body, but never more than max bytes. */
async function readCapped(res: Response, max: number): Promise<Uint8Array> {
  const reader = res.body?.getReader();
  if (!reader) return new Uint8Array();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > max) { await reader.cancel(); throw new Error('too_big'); }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let at = 0;
  for (const c of chunks) { out.set(c, at); at += c.length; }
  return out;
}

function decodeHtml(bytes: Uint8Array, contentType: string | null): string {
  const head = new TextDecoder('latin1').decode(bytes.slice(0, 4000));
  const charset = (/charset=["']?([\w-]+)/i.exec(contentType ?? '')?.[1] ?? /<meta[^>]+charset=["']?([\w-]+)/i.exec(head)?.[1] ?? 'utf-8').toLowerCase();
  try { return new TextDecoder(charset).decode(bytes); } catch { return new TextDecoder('utf-8').decode(bytes); }
}

async function geoapify(url: string): Promise<unknown> {
  const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(`places_${res.status}`);
  return res.json();
}

// ---- maps --------------------------------------------------------------------------------

async function fromMaps(link: string) {
  const start = link.trim();
  if (!isGoogleMapsUrl(start)) return { error: 'not_maps_link' };

  // Read the place from the address itself; short links are followed until it shows.
  let resolved = unwrapConsent(start);
  let place = parseMapsUrl(resolved);
  if (!place) {
    // Links shared from the phone app (…?g_st=ic) open Google's "open in the app?" page;
    // _imcp=1 is what that page's "continue" button adds to get the redirect instead.
    let first = start;
    try {
      const u = new URL(start);
      if (u.hostname === 'maps.app.goo.gl') { u.searchParams.set('_imcp', '1'); first = u.toString(); }
    } catch { /* checked above */ }
    const hop = await fetchChecked(first, (u) => isGoogleMapsUrl(u), {
      hops: 6, ms: 10000, accept: 'text/html', stopAt: (u) => !!parseMapsUrl(unwrapConsent(u)),
    });
    resolved = unwrapConsent(hop.url);
    place = parseMapsUrl(resolved);
    // Some short links answer with a page that carries the address instead of redirecting.
    if (!place && hop.res?.ok) {
      const page = new TextDecoder().decode(await readCapped(hop.res, 300_000).catch(() => new Uint8Array()));
      const found = /https:\/\/(?:www\.|maps\.)?google\.[a-z.]{2,6}\/maps[^"'\s<>\\]+/.exec(page.replace(/\\u0026/g, '&').replace(/&amp;/g, '&'))?.[0];
      if (found && isGoogleMapsUrl(found)) { resolved = found; place = parseMapsUrl(found); }
    } else {
      await hop.res?.body?.cancel();
    }
  }
  if (!place) return { error: 'no_place_in_link', resolved };

  const fromAddress = splitAddress(place.address);
  const out = {
    name: place.name, address: place.address, city: fromAddress.city, country: fromAddress.country,
    lat: place.lat, lon: place.lon, website: null as string | null, phone: null as string | null,
    instagram: null as string | null, facebook: null as string | null, listing: false, resolved,
  };
  if (!GEOAPIFY_KEY || !place.name) return out;

  // No coordinates in the link (app share links): find the address first.
  let lat = place.lat;
  let lon = place.lon;
  if (lat == null || lon == null) {
    const text = [place.name, place.address].filter(Boolean).join(', ');
    const geo = await geoapify(`https://api.geoapify.com/v1/geocode/search?${new URLSearchParams({ text, limit: '1', apiKey: GEOAPIFY_KEY })}`).catch(() => null);
    const f = (geo as { features?: { properties?: { lat?: number; lon?: number } }[] } | null)?.features?.[0]?.properties;
    if (typeof f?.lat === 'number' && typeof f?.lon === 'number') { lat = f.lat; lon = f.lon; out.lat = lat; out.lon = lon; }
  }
  if (lat == null || lon == null) return out;

  const q = new URLSearchParams({
    categories: 'catering,commercial,service,pet,leisure,sport',
    filter: `circle:${lon.toFixed(6)},${lat.toFixed(6)},250`,
    bias: `proximity:${lon.toFixed(6)},${lat.toFixed(6)}`,
    conditions: 'named', limit: '80', lang: 'en', apiKey: GEOAPIFY_KEY,
  });
  const listing = pickListing(await geoapify(`https://api.geoapify.com/v2/places?${q}`).catch(() => null), place.name, lat, lon);
  if (!listing) return out;
  return {
    ...out,
    address: out.address ?? listing.address,
    city: listing.city ?? out.city, // "Würzburg", not the address's "Würzburg-Altstadt"
    country: out.country ?? listing.country,
    website: listing.website, phone: listing.phone, instagram: listing.instagram, facebook: listing.facebook,
    listing: true,
  };
}

// ---- instagram ---------------------------------------------------------------------------

const IG_MEDIA = 'media_type,media_url,thumbnail_url,permalink';

async function fromInstagram(raw: string) {
  const handle = instagramHandle(raw);
  if (!handle) return { error: 'ig_bad_handle' };
  if (!IG_TOKEN || !/^\d+$/.test(IG_USER_ID)) return { error: 'ig_not_setup' };
  const fields = `business_discovery.username(${handle}){username,name,biography,website,profile_picture_url,followers_count,media_count,`
    + `media.limit(24){${IG_MEDIA},children{${IG_MEDIA}}}}`;
  const version = /^v\d+\.\d+$/.test(IG_VERSION) ? `${IG_VERSION}/` : '';
  // The address carries the key: it never goes into an error or the log.
  let res: Response;
  try {
    res = await fetch(`https://graph.facebook.com/${version}${IG_USER_ID}?${new URLSearchParams({ fields, access_token: IG_TOKEN })}`, {
      signal: AbortSignal.timeout(15000),
    });
  } catch (e) {
    throw new Error(e instanceof Error && (e.name === 'AbortError' || e.name === 'TimeoutError') ? 'timeout' : 'ig_unreachable');
  }
  const body = await res.json().catch(() => null);
  const err = (body as { error?: { code?: unknown; error_subcode?: unknown; message?: unknown } } | null)?.error;
  if (!res.ok || !body || err) {
    console.error('[demo-import] instagram', res.status, err?.code, err?.error_subcode, String(err?.message ?? '').slice(0, 200));
    return { error: instagramError(body) };
  }
  return shapeInstagram(handle, body) ?? { error: 'ig_not_found' };
}

// ---- site --------------------------------------------------------------------------------

async function fromSite(raw: string) {
  const start = cleanWebsite(raw);
  if (!start || !isPublicUrl(start)) return { error: 'bad_url' };
  let target = start;
  for (let round = 0; round < 2; round++) {
    const { res, url } = await fetchChecked(target, isPublicUrl, { hops: 5, ms: 12000, accept: 'text/html,application/xhtml+xml' });
    if (!res) return { error: 'unreachable' };
    const type = res.headers.get('content-type');
    if (type && !/html|xml|text\/plain/i.test(type)) { await res.body?.cancel(); return { error: 'not_a_page', url }; }
    const html = decodeHtml(await readCapped(res, 3 * MB).catch(() => new Uint8Array()), type);
    // A page that only sends visitors on: follow it once.
    const next = round === 0 ? pageRedirect(html, url) : null;
    if (next && next !== url && isPublicUrl(next)) { target = next; continue; }
    const read = readSite(html, url);
    const blocked = res.status === 403 || res.status === 429 || res.status === 503 || /just a moment|verifying your connection|attention required/i.test(read.title ?? '');
    const empty = !blocked && read.images.length === 0 && read.logos.length === 0 && !read.description;
    return { url, status: res.status, blocked, empty, ...read };
  }
  return { error: 'unreachable' };
}

// ---- file --------------------------------------------------------------------------------

async function fileFrom(raw: string): Promise<Response> {
  if (!isPublicUrl(raw)) return json({ error: 'bad_url' }, 400);
  const { res } = await fetchChecked(raw, isPublicUrl, { hops: 4, ms: 25000, accept: 'image/*,video/mp4' });
  if (!res || !res.ok) { await res?.body?.cancel(); return json({ error: 'unreachable' }, 502); }
  const type = (res.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
  const video = type === 'video/mp4';
  if (!video && !/^image\/(jpeg|png|webp|gif|svg\+xml|avif)$/.test(type)) { await res.body?.cancel(); return json({ error: 'not_a_picture', type }, 415); }
  const bytes = await readCapped(res, video ? 40 * MB : 15 * MB).catch(() => null);
  if (!bytes) return json({ error: 'too_big' }, 413);
  return new Response(bytes, { headers: { ...cors, 'Content-Type': 'application/octet-stream', 'x-file-type': type } });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  try {
    const userClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
    });
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) return json({ error: 'Not authenticated' }, 401);
    const { data: isAdmin } = await userClient.rpc('is_platform_admin');
    if (isAdmin !== true) return json({ error: 'Forbidden' }, 403);

    const body = await req.json().catch(() => ({}));
    const url = String(body.url ?? '').slice(0, 2000);
    if (body.action === 'instagram') return json(await fromInstagram(String(body.handle ?? '').slice(0, 200)));
    if (body.action === 'maps') return json(await fromMaps(url));
    if (body.action === 'site') return json(await fromSite(url));
    if (body.action === 'file') return await fileFrom(url);
    return json({ error: 'unknown_action' }, 400);
  } catch (e) {
    const msg = e instanceof Error ? (e.name === 'AbortError' || e.name === 'TimeoutError' ? 'timeout' : e.message) : 'error';
    console.error('[demo-import]', msg);
    return json({ error: msg }, /^(blocked_url|bad_url)$/.test(msg) ? 400 : 502);
  }
});
