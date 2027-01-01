import '@fontsource/inter/300.css'; import '@fontsource/inter/400.css'; import '@fontsource/inter/500.css'; import '@fontsource/inter/600.css'; import '@fontsource/inter/700.css';
import '@fontsource/lora/400.css'; import '@fontsource/lora/600.css';
import ReactDOM from 'react-dom/client';
import '../../src/i18n'; import i18n from '../../src/i18n'; import '../../src/styles/motion.css';
import App from '../../src/App';
import LookPhone from '../../src/site/LookPhone';
import { ToastProvider } from '../../src/components/ToastProvider';
import { MerchantDashboard } from '../../src/components/MerchantDashboard';
import { AppleCard } from '../../src/components/WalletLivePreview';
import { DEMO_CATEGORIES } from '../../src/lib/demoCategories';
import { parseMenuText } from '../../src/lib/demoPages';
import { sampleDeals } from '../../src/lib/deals';
import { PRINTER_TRIAL_SHOPS } from '../../src/lib/receiptPrinters';
import type { ActivityItem, Campaign, UserCard } from '../../src/types';

const de = localStorage.getItem('lang') === 'de';
const L = <T,>(e: T, d: T): T => (de ? d : e);
const now = Date.now(); const H = 3600e3, D = 24 * H;
const iso = (t: number) => new Date(t).toISOString();
const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const CID = uid(1), MID = uid(2);
// The Printer button is only shown to trial shops for now; the sample shop is one of them here.
PRINTER_TRIAL_SHOPS.push(CID);
const NAME = 'Koko Cafe';
const OFFER = L('A free coffee', 'Ein Kaffee gratis');
let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

const row = { id: CID, merchant_id: MID, business_name: NAME, offer_title: OFFER, description: L('Collect 8 stamps and the next coffee is on us.', 'Sammle 8 Stempel und der nächste Kaffee geht aufs Haus.'),
  max_stamps: 8, max_stamps_per_day: 1, stamping_mode: 'scanner', self_serve_radius: 100, stamp_code: '4821', primary_color: '#637BEC', background_color: '#637BEC', logo_text: NAME,
  card_pattern: 'solid', logo_mode: 'none', custom_icon: '☕️', logo_image: null, poster_color: null, social_links: { instagram: 'https://instagram.com/kokocafe', website: 'https://kokocafe.example', googleReview: 'https://g.page/r/koko' },
  customer_privacy_notice: null, card_text_color: '#FFFFFF', logo_color: null, approval_status: 'approved', approval_banner_seen: true };
const campaign: Campaign = { id: CID, merchantId: MID, businessName: NAME, offerTitle: OFFER, description: row.description, maxStamps: 8, maxStampsPerDay: 1, stampingMode: 'scanner', selfServeRadius: 100, stampCode: '4821',
  primaryColor: '#373942', backgroundColor: '#637BEC', logoText: NAME, cardPattern: 'solid', logoMode: 'stampfix', customIcon: '☕️', logoImage: null, posterColor: null, socialLinks: row.social_links, cardTextColor: '#FFFFFF', approvalStatus: 'approved', approvalBannerSeen: true };

const FIRST = L(['Emma', 'Noah', 'Olivia', 'Liam', 'Mia', 'Lucas', 'Sofia', 'Ethan', 'Chloe', 'Jack', 'Ava', 'Leo', 'Grace', 'Owen', 'Ruby', 'Daniel', 'Hannah', 'Max', 'Priya', 'Tom'], ['Emma', 'Noah', 'Lena', 'Paul', 'Mia', 'Felix', 'Sofia', 'Jonas', 'Clara', 'Ben', 'Hannah', 'Leon', 'Marie', 'Emil', 'Lea', 'Daniel', 'Johanna', 'Max', 'Elif', 'Tim']);
const LAST = L(['Martin', 'Chen', 'Walker', 'Singh', 'Brown', 'Roy', 'Wilson', 'Clark', 'Nguyen', 'Taylor', 'Morgan', 'Reid', 'Scott'], ['Weber', 'Koch', 'Schulz', 'Yilmaz', 'Braun', 'Vogel', 'Wagner', 'Klein', 'Hoffmann', 'Fischer', 'Lange', 'Krause', 'Beck']);
const cards: UserCard[] = []; const activities: ActivityItem[] = [];
const HOURS = [8, 8, 9, 9, 9, 10, 10, 11, 12, 12, 13, 14, 15, 15, 16, 17];
const today0 = new Date(now); today0.setHours(0, 0, 0, 0);
for (let i = 0; i < 148; i++) {
  const name = `${FIRST[i % 20]} ${LAST[(i * 7) % 13]}`;
  const joinedD = Math.floor(Math.pow(rnd(), 1.5) * 88); const keen = rnd(); const quiet = rnd() < 0.17 && joinedD > 34;
  const id = uid(1000 + i); let stamps = 0, rewards = 0;
  const at = (d: number) => { const t = today0.getTime() - d * D + (HOURS[Math.floor(rnd() * 16)] + rnd()) * H; return Math.min(t, now - 9 * 60e3 - rnd() * 3 * H * (d === 0 ? 1 : 0)); };
  const joinT = at(joinedD);
  activities.push({ id: `j${i}`, campaignId: CID, cardId: id, customerName: name, type: 'JOIN', timestamp: new Date(joinT), source: 'qr' });
  for (let d = joinedD; d >= (quiet ? 32 : 0); d--) {
    const wd = new Date(today0.getTime() - d * D).getDay();
    if (d !== joinedD && rnd() > (0.05 + keen * 0.2) * (wd === 6 || wd === 5 ? 1.5 : wd === 0 ? 0.5 : 1)) continue;
    const t = d === joinedD ? joinT + 60e3 : at(d);
    const redeem = stamps >= 8;
    activities.push({ id: `a${i}-${d}`, campaignId: CID, cardId: id, customerName: name, type: redeem ? 'REDEEM' : 'STAMP', timestamp: new Date(t), source: rnd() < 0.72 ? 'qr' : rnd() < 0.6 ? 'self_serve' : 'manual_dashboard' });
    if (redeem) { stamps = 0; rewards++; } else stamps++;
  }
  cards.push({ id, campaignId: CID, customerName: name, email: `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@example.com`, currentStamps: stamps, rewardsRedeemed: rewards, status: 'ACTIVE', joinedAt: new Date(joinT), offerTitleSnapshot: OFFER, maxStampsSnapshot: 8, customIconSnapshot: '☕️', customerCode: `SF${String(412 + i).padStart(5, '0')}`, marketingOptIn: rnd() < 0.8 });
}
activities.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
cards.sort((a, b) => (a.id.charCodeAt(35) * 7 + a.currentStamps * 5) % 11 - (b.id.charCodeAt(35) * 7 + b.currentStamps * 5) % 11);

const cat = DEMO_CATEGORIES.find((c) => c.id === 'cafes')!;
const extra = L(`\nIced latte; 4.40; Over ice, any milk; veg\n`, `\nEiskaffee; 4,40; Mit Vanilleeis und Sahne; veg\n`);
const text = cat.text[de ? 'de' : 'en'].menu; const cut = text.indexOf('\n\n');
const menu = parseMenuText(text.slice(0, cut) + extra + text.slice(cut)).menu;
const cats = menu.map((c, i) => ({ id: uid(50 + i), name: c.name, position: i }));
const items = menu.flatMap((c, i) => c.items.map((x, j) => ({ id: uid(100 + i * 10 + j), category_id: cats[i].id, available: true, position: j, name: x.name, description: x.description, price: x.price, diet: x.diet, spice: x.spice, labels: x.labels, allergens: x.allergens })));
const it = (n: number, q: number) => ({ name: items[n].name, quantity: q, price: items[n].price });
const mkOrder = (n: number, status: string, table: string, min: number, name: string | null, note: string | null, its: ReturnType<typeof it>[], x = {}) => ({ id: uid(200 + n), campaign_id: CID, order_number: n, status, table_label: table, customer_name: name, note, reject_reason: null, location_id: null, created_at: iso(now - min * 60e3), discount: 0, coupon_code: null, total: its.reduce((a, b) => a + b.price * b.quantity, 0), order_items: its, ...x });
const orders = [
  mkOrder(48, 'new', '4', 1, 'Emma', L('Oat milk in both, please', 'Beide mit Hafermilch, bitte'), [it(0, 2), it(5, 1)]),
  mkOrder(47, 'new', '9', 3, 'Lucas', null, [it(3, 1), it(6, 1)]),
  mkOrder(46, 'accepted', '2', 7, 'Mia', null, [it(4, 2), it(1, 2)]),
  mkOrder(45, 'accepted', '7', 9, null, L('No chilli on the toast', 'Avocado-Brot ohne Chili'), [it(4, 1), it(2, 1)]),
  mkOrder(44, 'ready', '11', 12, 'Leo', null, [it(0, 1), it(1, 1), it(6, 2)]),
  ...[43, 42, 41, 40, 39, 38].map((n, i) => mkOrder(n, 'completed', String(i + 1), 20 + i * 14, null, null, [it(i % 7, 2)])),
];
const LOOK = { theme: 'bold', theme_colors: { bg: '#B7F535' }, accent_color: null, background: 'cream', heading_style: 'serif' };
const story = (n: number, f: string, label: string) => ({ id: uid(300 + n), kind: 'photo', media_path: `${f}.webp`, poster_path: `${f}.webp`, label, duration_ms: null, has_sound: false, hidden: false });
const stories = [story(1, 'baker-oven', L('Fresh', 'Frisch')), story(2, 'woman-pizza', L('Lunch', 'Mittags')), story(3, 'friends-phone', L('Guests', 'Gäste')), story(4, 'chef', 'Team')];
// ?only: a shop that wants nothing but the stamp card.
const q0 = new URLSearchParams(location.search);
const extras = { wifi_ssid: L('Koko-Guests', 'Koko-Gäste'), wifi_password: 'flatwhite', feedback_enabled: true, game_enabled: true };
const page = { slug: 'koko-cafe', about: cat.text[de ? 'de' : 'en'].about, enabled: true, cover_path: 'barista.webp', avatar_path: 'owner-serving.webp', ...LOOK, ...extras, features_off: q0.has('only') ? ['orders', 'wifi', 'review', 'website', 'instagram', 'stories'] : [] as string[], features_hidden: [] as string[] };
const publicPage = { ...row, offer_title: L('a free coffee', 'einen Kaffee gratis'), campaign_id: CID, merchant_id: MID, slug: page.slug, about: page.about, card_color: '#637BEC', links: row.social_links, approved: true, available: true, self_serve: true, ordering_open: true, menu_open: true, card_on: true, locations: [],
  look: LOOK, stories, wifi: { ssid: extras.wifi_ssid, password: 'flatwhite' }, feedback_on: true, game_on: true, enabled: true, cover_path: 'barista.webp', avatar_path: 'owner-serving.webp' };
const feedback = [
  [5, L('Best cappuccino in town and lovely staff.', 'Der beste Cappuccino der Stadt und super nettes Team.'), '4', 0.05, false], [4, L('Great food. The wait was a little long though.', 'Tolles Essen. Die Wartezeit war nur etwas lang.'), '9', 0.8, false],
  [5, L('The banana bread is so good. Back on Saturday!', 'Das Bananenbrot ist so gut. Bis Samstag!'), null, 1.2, true], [3, L('Music was a bit loud near the window.', 'Am Fenster war die Musik etwas laut.'), '2', 2.1, true], [5, L('Lovely breakfast, very friendly.', 'Schönes Frühstück, sehr freundlich.'), '7', 3.3, true],
].map(([rating, message, table_label, d, read], i) => ({ id: uid(400 + i), rating, message, table_label, location_name: null, created_at: iso(now - (d as number) * D), read_at: read ? iso(now) : null, has_photo: false }));
// One without stars, with a photo.
Object.assign(feedback[1], { rating: null, has_photo: true });

const mc = (n: number, o: Record<string, unknown>) => ({ id: uid(500 + n), location_ids: null, segment: null, trigger_type: null, trigger_value: null, timezone: L('America/Vancouver', 'Europe/Berlin'), ends_at: null, created_at: iso(now - n * D), ...o });
const camps = [
  mc(1, { kind: 'automation', name: L('We miss you', 'Wir vermissen dich'), message: L('We miss you! Your next coffee comes with a free cookie this week.', 'Wir vermissen dich! Diese Woche gibt es zum Kaffee einen Cookie gratis.'), trigger_type: 'inactive', trigger_value: 30, starts_at: iso(now - 12 * D), ends_at: iso(now + 16 * D), status: 'active', sent_count: 23 }),
  mc(2, { kind: 'automation', name: L('One stamp to go', 'Nur noch ein Stempel'), message: L('Just one more stamp and your coffee is on us.', 'Nur noch ein Stempel, dann geht dein Kaffee auf uns.'), trigger_type: 'stamps_away', trigger_value: 1, starts_at: iso(now - 10 * D), ends_at: iso(now + 18 * D), status: 'active', sent_count: 31 }),
  mc(3, { kind: 'manual', name: L('New winter menu', 'Neue Winterkarte'), message: L('Our winter menu is here. Come and try the spiced chai latte!', 'Unsere Winterkarte ist da. Komm und probier den Chai Latte!'), segment: 'all', starts_at: iso(now + 1.1 * D), status: 'scheduled', sent_count: 0 }),
  mc(6, { kind: 'manual', name: L('Double stamps on Friday', 'Doppelte Stempel am Freitag'), message: L('This Friday every coffee counts twice.', 'Diesen Freitag zählt jeder Kaffee doppelt.'), segment: 'active', starts_at: iso(now - 6 * D), status: 'sent', sent_count: 84 }),
  mc(14, { kind: 'manual', name: L('Your reward is waiting', 'Deine Belohnung wartet'), message: L('Your free coffee is ready. See you soon?', 'Dein Gratis-Kaffee ist bereit. Bis bald?'), segment: 'reward_ready', starts_at: iso(now - 14 * D), status: 'sent', sent_count: 12 }),
];
const summary = [[1, 23, 22], [2, 31, 30], [6, 84, 81], [14, 12, 12]].map(([n, sent, delivered]) => ({ marketing_campaign_id: uid(500 + n), sent, delivered, failed: 0 }));
const returns = [[1, 9], [2, 24], [6, 47], [14, 10]].map(([n, returned]) => ({ marketing_campaign_id: uid(500 + n), returned }));
const recips = cards.slice(20, 43).map((c, i) => ({ card_id: c.id, customer_name: c.customerName, customer_code: c.customerCode, sent_at: iso(now - (i * 0.4 + 0.3) * D), pushed_at: iso(now - (i * 0.4 + 0.3) * D), delivered_at: i === 5 ? null : iso(now - (i * 0.4 + 0.29) * D), failed_reason: null }));

const TZ = L('America/Vancouver', 'Europe/Berlin'); const city = L('Vancouver', 'Berlin');
const deal = (n: number, o: Record<string, unknown>) => ({ id: uid(600 + n), value: null, currency: null, description: null, code: null, terms: null, category: 'cafe', city, country: L('CA', 'DE'), starts_at: iso(now - 3 * D), ends_at: iso(now + 18 * D), days: [], start_minute: null, end_minute: null, timezone: TZ, live_now: true, location: null, location_id: null, status: 'active', state: 'live', hidden: false, created_at: iso(now - n * D), updated_at: iso(now), campaign_id: CID,
  business: { name: NAME, logo_image: null, logo_text: null, color: '#637BEC', text_color: '#FFFFFF', link: '#' }, ...o });
const deals = [
  deal(1, { title: L('2 for 1 on all lattes', '2 für 1 auf alle Lattes'), deal_type: 'bogo', days: [1, 2, 3, 4, 5], start_minute: 840, end_minute: 1020, description: L('Bring a friend in the afternoon: two lattes for the price of one.', 'Bring nachmittags jemanden mit: zwei Lattes zum Preis von einem.') }),
  deal(2, { title: L('20% off your first breakfast', '20 % auf dein erstes Frühstück'), deal_type: 'percent', value: 20, code: 'WELCOME20', terms: L('New guests only.', 'Nur für neue Gäste.') }),
  deal(3, { title: L('Free cookie with every hot chocolate', 'Cookie gratis zu jeder heißen Schokolade'), deal_type: 'free', starts_at: iso(now + 5 * D), ends_at: iso(now + 30 * D), state: 'scheduled', live_now: false }),
];
const publicDeals = [deals[0], deals[1], ...sampleDeals((k, o) => i18n.t(k, o) as string).slice(1).map((d, i) => ({ ...d, id: uid(650 + i), city, currency: d.currency ? L('CAD', 'EUR') : null }))].map((d) => ({ ...d }));

const dk = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const days = Array.from({ length: 30 }, (_, i) => new Date(today0.getTime() - (29 - i) * D + 12 * H));
const byDay = days.map((d) => { const w = d.getDay(); const n = Math.round((w === 6 ? 19 : w === 5 ? 16 : w === 0 ? 8 : 11) * (0.8 + rnd() * 0.45)); return { d: dk(d), n, sales: Math.round(n * 12.4 * 100) / 100 }; });
const viewsDay = days.map((d) => ({ d: dk(d), n: Math.round((d.getDay() === 6 ? 62 : d.getDay() === 0 ? 29 : 41) * (0.8 + rnd() * 0.4)) }));
const sum = (a: { n: number }[]) => a.reduce((x, y) => x + y.n, 0);
const insights = {
  orders: { count: sum(byDay), sales: byDay.reduce((a, b) => a + b.sales, 0), discount: 74, items: sum(byDay) * 2, at_table: Math.round(sum(byDay) * 0.86), completed: sum(byDay) - 7, rejected: 4, open: 5, by_day: byDay,
    by_hour: [[8, 34], [9, 58], [10, 52], [11, 38], [12, 49], [13, 41], [14, 30], [15, 44], [16, 31], [17, 12]].map(([h, n]) => ({ h, n })),
    top_items: [[0, 214], [4, 96], [1, 88], [5, 71], [6, 54]].map(([n, q]) => ({ name: items[n].name, qty: q, sales: q * items[n].price })), coupons: [{ code: 'WELCOME20', uses: 19, discount: 74 }], prev_count: Math.round(sum(byDay) * 0.84), prev_sales: sum(byDay) * 10.1, ever: true },
  feedback: { count: 38, avg: 4.6, stars: { 1: 0, 2: 1, 3: 3, 4: 7, 5: 27 }, with_message: 24, recent: feedback.slice(0, 3).map((f) => ({ rating: f.rating, message: f.message, created_at: f.created_at })), prev_count: 29, prev_avg: 4.4, ever: true },
  page: { views: sum(viewsDay), taps: { menu: 512, join: 148, wifi: 203, review: 61, feedback: 38, game: 74, story: 266, instagram: 47, website: 22 }, by_day: viewsDay, prev_views: Math.round(sum(viewsDay) * 0.88), since: iso(now - 90 * D) },
};
const q = new URLSearchParams(location.search);
const RPC: Record<string, unknown> = {
  my_business_page: page, business_page: publicPage, my_page_stories: stories, my_page_feedback: feedback, page_feedback_unread: 2, submit_page_feedback: { ok: true, photo_saved: true }, my_page_feedback_photo: '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', my_insights: insights, my_deals: deals, my_page_story_items: {},
  public_deals: { total: publicDeals.length, deals: publicDeals }, public_deal_filters: { total: publicDeals.length, countries: [], cities: [], categories: [], types: [] },
  marketing_estimate: 118, launch_marketing_campaign: 118, save_deal: deals[0], set_deal_status: deals[0], marketing_reach_breakdown: { total: 148, eligible: 118, no_consent: 19, no_wallet: 11, inactive: 0 }, marketing_delivery_summary: summary, marketing_campaign_returns: returns,
  marketing_campaign_recipients: recips, marketing_recipient_returns: recips.slice(6, 15).map((r, i) => ({ card_id: r.card_id, returned_at: iso(now - i * 0.35 * D) })),
  my_dashboard_banners: [], my_page_sticker: null, my_referral: null, page_story_dishes: null, mark_page_feedback_read: null, track_page_event: null,
  public_menu: { business_name: NAME, logo_image: null, primary_color: '#637BEC', country: L('CA', 'DE'), open: true, note: L('We bring everything to your table.', 'Wir bringen alles an deinen Tisch.'), categories: cats, items, coupons_on: true, coupons: [], custom_icon: '☕️', card_color: '#637BEC', page: { slug: page.slug, look: { ...LOOK, theme: null, accent_color: '#637BEC', background: 'white', heading_style: 'sans' }, cover_path: 'barista.webp', avatar_path: 'owner-serving.webp' } },
  founding_offer_status: q.has('offer') ? { open: true, spots: 50, left: 48 } : null,
  shop_feature_on: true, set_business_page_enabled: { ok: true, enabled: false },
  place_order: { token: 'tok', number: 48, total: 11 },
  order_status: { number: 48, status: 'accepted', reject_reason: null, table: '4', table_label: '4', total: items[0].price * 2 + items[5].price, subtotal: items[0].price * 2 + items[5].price, discount: 0, coupon_code: null, created_at: iso(now - 2 * 60e3), business_name: NAME, country: L('CA', 'DE'), items: [it(0, 2), it(5, 1)] },
};
if (q.has('only')) { Object.assign(page, { feedback_enabled: false, game_enabled: false }); Object.assign(publicPage, { ordering_open: false, menu_open: false, wifi: null, links: {}, stories: [], feedback_on: false, game_on: false }); }
if (q.has('classic')) (publicPage as { look: unknown }).look = { ...LOOK, theme: null, theme_colors: null };
if (q.has('theme')) (publicPage as { look: unknown }).look = { ...LOOK, theme: q.get('theme'), theme_colors: null };
const TABLE: Record<string, unknown[]> = { notifications: [], notification_reads: [], staff: q0.has('team') ? [{ id: uid(700), name: 'Lena', active: true, last_login_at: iso(now - 0.2 * D), created_at: iso(now - 60 * D), hidden_sections: [] }] : [], promo_banners: [], menu_uploads: [], campaigns: [row], marketing_campaigns: camps, menu_categories: cats, menu_items: items, orders, ordering_settings: [{ enabled: !q.has('only'), tables: Array.from({ length: 12 }, (_, i) => String(i + 1)), note: RPC.public_menu && (RPC.public_menu as { note: string }).note }] };
const real = window.fetch.bind(window);
window.fetch = async (input, init) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  if (!url.includes('mock.supabase.co')) return real(input, init);
  const u = new URL(url); const json = (b: unknown, h = {}) => new Response(JSON.stringify(b), { status: 200, headers: { 'content-type': 'application/json', ...h } });
  if (u.pathname === '/auth/v1/settings') return json({ external: { google: true } });
  const rpc = /\/rpc\/(\w+)/.exec(u.pathname)?.[1];
  if (rpc === 'set_page_feature') { // remembers it, like the database
    const { p_key, p_on } = JSON.parse(String(init?.body)) as { p_key: string; p_on: boolean };
    if (!['menu', 'feedback', 'game'].includes(p_key)) page.features_off = [...page.features_off.filter((k) => k !== p_key), ...(p_on ? [] : [p_key])];
    return json({ ok: true, features_off: page.features_off });
  }
  if (rpc) { if (!(rpc in RPC)) console.log('MISSING rpc', rpc); return json(RPC[rpc] ?? null); }
  const tb = /\/rest\/v1\/(\w+)/.exec(u.pathname)?.[1];
  if (tb) {
    const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
    const rows = TABLE[tb] ?? []; if (!(tb in TABLE)) console.log('MISSING table', tb);
    if ((init?.method ?? '') === 'HEAD') return new Response(null, { status: 200, headers: { 'content-range': '0-1/2' } });
    return json(headers.get('accept')?.includes('vnd.pgrst.object') ? rows[0] ?? null : rows);
  }
  return json({});
};

// ?team: a shop with one more person; ?team=owner: past the PIN.
if (q.get('team') === 'owner') sessionStorage.setItem('sf_staff_session', JSON.stringify({ id: 'owner', name: 'Owner', campaignId: CID }));
const noop = async () => {};
// ?stamps=N: how many the customer has after a stamp (0: got the reward).
const ok = async (id: string) => { const c = cards.find((x) => x.id === id) ?? cards[0]; return { ok: true, message: q.get('stamps') === '0' ? 'Reward redeemed' : L('Stamp added', 'Stempel hinzugefügt'), card: { id: c.id, customerName: c.customerName, currentStamps: Number(q.get('stamps') ?? Math.min(8, c.currentStamps + 1)), maxStamps: 8, rewardsRedeemed: c.rewardsRedeemed, status: 'ACTIVE' } } as never; };
const p = location.pathname;
const guest = !/^\/(scan|orders|business-page|customers|activity|insights|campaigns|my-deals|payback|settings|help|guide|numbers|more)(\/|$)/.test(p);
const HERO = { bg: '#B7F535' };
const el = q.has('look') ? <LookPhone look={q.get('look') as never} colours={q.has('hero') ? HERO : undefined} /> : q.has('applecard') ? (
  <div style={{ padding: 20, width: 380 }} id="card"><AppleCard s={{ ...campaign, businessName: NAME, stamps: 5 } as never} /></div>
) : guest ? <App /> : (
  <MerchantDashboard campaign={campaign} cards={cards} activities={activities} locations={[{ id: uid(9), campaignId: CID, name: L('Main Street', 'Hauptstraße'), archived: false }]} activeLocationId={null} billing={{ plan: q.has('free') ? 'free' : 'pro' }} country={de ? 'DE' : 'CA'}
    onboarding={{ campaigns_opened: true, campaigns_intro_done: true, page_opened: true, deals_opened: true, results_opened: true, addons_opened: true, setup_tour_done: !q.has('tour'), ...(q.has('tour') ? { setup_tour_step: Number(q.get('tour')) } : {}), wizard_dismissed: true, checklist_dismissed: true, poster_downloaded: true, test_signup_done: true, first_stamp_given: true, page_previewed: true, page_qr_downloaded: true }}
    onSetActiveLocation={() => {}} onAddLocation={noop} onUpdateLocation={noop} onStampCard={ok} onResetCard={ok} onScanCard={ok} onRedeemToken={ok} onUpdateCampaign={async () => true} onAddCustomer={() => {}} onDeleteCustomer={() => {}} onBlockCustomer={() => {}} onMarkOnboardingStep={noop} onLogout={() => {}} />
);
ReactDOM.createRoot(document.getElementById('root')!).render(<ToastProvider>{el}</ToastProvider>);
