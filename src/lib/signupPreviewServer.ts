// The made-up database behind the sign-up preview (see signupPreview.ts): one new
// shop, kept in memory. It knows what sign-up, the setup steps and the everyday
// screens need; anything else answers with an error, like a failed connection.

import { previewPhotos } from './signupPreview';

type Row = Record<string, unknown>;
type Tables = Record<string, Row[]>;

const now = () => new Date().toISOString();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'content-range': '0-0/0' } });
const fail = (message: string, status = 400) => json({ message, msg: message, code: 'preview' }, status);

let user: Row | null = null;
let password = '';
let tables: Tables = {};
const table = (name: string) => (tables[name] ??= []);

/** What the database fills in by itself. */
const DEFAULTS: Record<string, () => Row> = {
  campaigns: () => ({ approval_status: 'pending', approval_banner_seen: false, max_stamps_per_day: 1, stamping_mode: 'scanner', self_serve_radius: 100, logo_mode: 'stampfix', social_links: {} }),
  locations: () => ({ archived: false }),
  cards: () => ({ current_stamps: 0, rewards_redeemed: 0, status: 'ACTIVE', joined_at: now(), customer_code: `SF${String(table('cards').length + 1).padStart(5, '0')}` }),
  menu_items: () => ({ available: true, spice: 0, labels: [], allergens: [] }),
};

function log(card: Row, type: string, extra: Row = {}) {
  table('activities').unshift({ id: crypto.randomUUID(), campaign_id: card.campaign_id, card_id: card.id, customer_name: card.customer_name, type, created_at: now(), location_id: null, source: null, actor_user_id: null, ...extra });
}

// ---- Sign-up and sign-in -----------------------------------------------------
const session = () => ({ access_token: 'preview.preview.preview', refresh_token: 'preview', token_type: 'bearer', expires_in: 86400, user });

function auth(path: string, method: string, q: URLSearchParams, b: Row): Response {
  if (path === 'signup') {
    const meta = (b.data ?? {}) as Row;
    tables = {};
    password = String(b.password);
    user = { id: crypto.randomUUID(), aud: 'authenticated', role: 'authenticated', email: b.email, email_confirmed_at: now(), created_at: now(), app_metadata: { provider: 'email', providers: ['email'] }, user_metadata: meta, identities: [] };
    table('merchants').push({ id: user.id, email: b.email, business_name: meta.business_name, country: meta.country, plan: 'free', status: 'active', onboarding_state: {}, created_at: now() });
    return json(session());
  }
  if (path === 'token') {
    if (q.get('grant_type') === 'refresh_token' && user) return json(session());
    if (q.get('grant_type') === 'password' && user && b.email === user.email && b.password === password) return json(session());
    return fail(q.get('grant_type') === 'password' ? 'Invalid login credentials' : 'Google sign-in is not part of this preview. Use an email instead.');
  }
  if (path === 'logout') return new Response(null, { status: 204 });
  if (path === 'user' && method === 'GET' && user) return json(user);
  return fail('Not part of this preview');
}

// ---- Tables ------------------------------------------------------------------
function rest(name: string, req: Request, q: URLSearchParams, body: unknown): Response {
  const rows = table(name);
  const eq = [...q].filter(([, v]) => v.startsWith('eq.')).map(([k, v]) => [k, v.slice(3)] as const);
  const hit = (r: Row) => eq.every(([k, v]) => String(r[k]) === v);
  let out: Row[] = [];
  if (req.method === 'POST') {
    const upsert = req.headers.get('prefer')?.includes('merge-duplicates');
    for (const b of (Array.isArray(body) ? body : [body]) as Row[]) {
      const old = upsert ? rows.find((r) => (b.id ? r.id === b.id : r.campaign_id === b.campaign_id)) : undefined;
      const row = old ? Object.assign(old, b) : { id: crypto.randomUUID(), created_at: now(), ...DEFAULTS[name]?.(), ...b };
      if (!old) rows.push(row);
      if (!old && name === 'cards') log(row, 'JOIN');
      out.push(row);
    }
  } else {
    out = rows.filter(hit);
    if (req.method === 'PATCH') out.forEach((r) => Object.assign(r, body));
    if (req.method === 'DELETE') tables[name] = rows.filter((r) => !hit(r));
  }
  if (req.method === 'HEAD') return new Response(null, { headers: { 'content-range': `*/${out.length}` } });
  if (!req.headers.get('accept')?.includes('vnd.pgrst.object')) return json(out);
  return out[0] ? json(out[0]) : json({ code: 'PGRST116', message: 'no rows', details: '0 rows' }, 406);
}

// ---- Database functions --------------------------------------------------------
function page(campaign: unknown): Row {
  const old = table('business_pages').find((p) => p.campaign_id === campaign);
  if (old) return old;
  const name = String(table('campaigns').find((c) => c.id === campaign)?.business_name ?? '');
  const slug = name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'my-shop';
  const made: Row = { campaign_id: campaign, slug, about: null, enabled: false, cover_path: null, avatar_path: null, accent_color: null, background: 'cream', heading_style: 'serif', theme: null, theme_colors: null,
    wifi_ssid: null, wifi_password: null, feedback_enabled: true, game_enabled: true, features_off: [], features_hidden: [] };
  table('business_pages').push(made);
  return made;
}

const RPC: Record<string, (b: Row) => unknown> = {
  my_business_page: (b) => page(b.p_campaign),
  set_business_page_enabled: (b) => { page(b.p_campaign).enabled = b.p_on; return { ok: true, enabled: b.p_on }; },
  save_business_page: (b) => { const p = Object.assign(page(b.p_campaign), { slug: b.p_slug, about: b.p_about || null }); return { ok: true, slug: p.slug, about: p.about }; },
  save_page_extras: (b) => ({ ok: true, ...Object.assign(page(b.p_campaign), { wifi_ssid: b.p_wifi_ssid || null, wifi_password: b.p_wifi_password || null, feedback_enabled: b.p_feedback, game_enabled: b.p_game }) }),
  set_page_feature: (b) => {
    const p = page(b.p_campaign); const key = String(b.p_key);
    if (key === 'menu') {
      const s = table('ordering_settings');
      if (s[0]) s[0].enabled = b.p_on; else s.push({ campaign_id: b.p_campaign, enabled: b.p_on, tables: [], note: null });
    } else if (key === 'feedback' || key === 'game') p[`${key}_enabled`] = b.p_on;
    else p.features_off = [...(p.features_off as string[]).filter((k) => k !== key), ...(b.p_on ? [] : [key])];
    return { ok: true, features_off: p.features_off };
  },
  merchant_scan: (b) => {
    const card = table('cards').find((c) => c.id === b.p_card_id);
    if (!card) return { ok: false, error: 'not_found' };
    const max = Number(card.max_stamps_snapshot); const stamps = Number(card.current_stamps);
    const view = () => ({ id: card.id, customerName: card.customer_name, currentStamps: card.current_stamps, rewardsRedeemed: card.rewards_redeemed, status: card.status, maxStamps: max });
    if (card.status === 'BLOCKED') return { ok: false, error: 'blocked', card: view() };
    const redeem = b.p_action === 'redeem' || (b.p_action === 'auto' && stamps >= max);
    if (redeem && stamps < max) return { ok: false, error: 'not_full', card: view() };
    if (!redeem && stamps >= max) return { ok: false, error: 'card_full', card: view() };
    const cap = Number(table('campaigns')[0]?.max_stamps_per_day ?? 1);
    const today = table('activities').filter((a) => a.card_id === card.id && a.type === 'STAMP').length;
    if (!redeem && !b.p_override && cap > 0 && today >= cap) return { ok: false, error: 'daily_cap', card: view(), stampsToday: today, cap };
    Object.assign(card, redeem ? { current_stamps: 0, rewards_redeemed: Number(card.rewards_redeemed) + 1 } : { current_stamps: stamps + 1 });
    log(card, redeem ? 'REDEEM' : 'STAMP', { source: b.p_source, location_id: b.p_location_id });
    return { ok: true, action: redeem ? 'REDEEM' : 'STAMP', override: b.p_override === true, card: view() };
  },
  campaign_private: (b) => [{ stamp_code: table('campaigns').find((c) => c.id === b.p_campaign)?.stamp_code ?? null }],
  my_insights: () => ({}),
  set_page_photo: (b) => { page(b.p_campaign)[`${b.p_kind}_path`] = b.p_path; return { ok: true, old_path: null }; },
  submit_menu_upload: (b) => { table('menu_uploads').unshift({ id: crypto.randomUUID(), campaign_id: b.p_campaign, files: b.p_files, note: b.p_note, admin_note: null, status: 'new', created_at: now() }); return null; },
};
/** Asked for by the screens of a shop with nothing in it yet, or only counted on the real site. */
const EMPTY_LIST = ['my_dashboard_banners', 'my_page_stories', 'my_page_feedback', 'my_deals', 'marketing_delivery_summary', 'marketing_campaign_returns', 'marketing_campaign_recipients', 'marketing_recipient_returns', 'coupon_usage'];
const NOTHING = ['signup_track', 'log_consent', 'log_merchant_activity', 'my_page_sticker', 'campaign_average_spend', 'my_page_story_items'];

export async function answer(req: Request): Promise<Response> {
  const { pathname, searchParams } = new URL(req.url);
  const photo = /^\/storage\/v1\/object\/page-photos\/(.+)$/.exec(pathname)?.[1];
  if (photo && req.method === 'POST') {
    const file = [...(await req.formData()).values()].find((x) => x instanceof Blob) as Blob;
    // A data address, because the poster's download can't read a blob one.
    previewPhotos.set(photo, await new Promise<string>((done) => { const r = new FileReader(); r.onload = () => done(String(r.result)); r.readAsDataURL(file); }));
    return json({ Id: crypto.randomUUID(), Key: pathname });
  }
  const text = req.method === 'GET' || req.method === 'HEAD' ? '' : await req.text();
  let body: unknown = {};
  try { body = text ? JSON.parse(text) : {}; } catch { /* a file */ }
  if (pathname.startsWith('/auth/v1/')) return auth(pathname.slice(9), req.method, searchParams, body as Row);
  if (pathname === '/functions/v1/verify-turnstile') return json({ ok: true });
  // Menu photos: taken, but not kept (so no picture of them on the menu page).
  if (pathname.startsWith('/storage/v1/object/menu-uploads/')) return json({ Id: crypto.randomUUID(), Key: pathname });
  if (pathname === '/storage/v1/object/sign/menu-uploads') return json([]);
  const rpc = /^\/rest\/v1\/rpc\/(\w+)$/.exec(pathname)?.[1];
  if (rpc) {
    if (RPC[rpc]) return json(RPC[rpc](body as Row));
    if (EMPTY_LIST.includes(rpc)) return json([]);
    if (NOTHING.includes(rpc)) return json(null);
    if (rpc === 'page_feedback_unread' || rpc === 'marketing_estimate') return json(0);
    return fail('Not part of this preview');
  }
  const name = /^\/rest\/v1\/(\w+)$/.exec(pathname)?.[1];
  return name ? rest(name, req, searchParams, body) : fail('Not part of this preview');
}
