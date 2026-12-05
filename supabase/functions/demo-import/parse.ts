// Pure helpers for demo-import (no Deno or network): reading a Google Maps
// link, picking the matching map listing, and reading a shop's website.
// No AI: everything comes from the link itself, OpenStreetMap data and the
// website's own HTML.

// ---- Web addresses ---------------------------------------------------------------

/** Only public web addresses: no local or private network hosts. (Same rule as outreach-tools.) */
export function isPublicUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
    const h = u.hostname.toLowerCase();
    if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal') || h.endsWith('.localhost')) return false;
    if (/^\[?[0-9a-f:]+\]?$/.test(h) && h.includes(':')) return false; // IPv6 literal
    const ip = h.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
    if (ip) {
      const [a, b] = [Number(ip[1]), Number(ip[2])];
      if (a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127)) return false;
    }
    return h.includes('.');
  } catch {
    return false;
  }
}

export function cleanWebsite(raw: string | null | undefined): string | null {
  let s = (raw ?? '').trim().split(/[;\s]/)[0];
  if (!s) return null;
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s.replace(/^\/+/, '');
  try {
    const u = new URL(s);
    if (!/^https?:$/.test(u.protocol) || !u.hostname.includes('.')) return null;
    return u.toString().slice(0, 500);
  } catch {
    return null;
  }
}

// ---- Google Maps links -------------------------------------------------------------

const GOOGLE_HOST = /^(?:www\.|maps\.)?google\.[a-z.]{2,6}$/;

/** A Google Maps link (share link, short link or a maps page), or Google's consent page in between. */
export function isGoogleMapsUrl(raw: string): boolean {
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
    const h = u.hostname.toLowerCase();
    if (h === 'maps.app.goo.gl') return true;
    if (h === 'goo.gl') return u.pathname.startsWith('/maps');
    if (/^consent\.google\.[a-z.]{2,6}$/.test(h)) return true;
    if (!GOOGLE_HOST.test(h)) return false;
    return h.startsWith('maps.') || u.pathname.startsWith('/maps') || u.pathname === '/search' || u.pathname === '/';
  } catch {
    return false;
  }
}

/** Google's consent page wraps the real address in ?continue=. */
export function unwrapConsent(raw: string): string {
  try {
    const u = new URL(raw);
    if (/^consent\.google\./.test(u.hostname)) return u.searchParams.get('continue') ?? raw;
  } catch { /* not a URL */ }
  return raw;
}

export interface MapsPlace {
  name: string | null;
  /** The address after the name, when the link has one ("Street 5, 12345 City, Country"). */
  address: string | null;
  lat: number | null;
  lon: number | null;
}

const num = (s: string | undefined) => (s != null && Number.isFinite(Number(s)) ? Number(s) : null);
const plus = (s: string) => {
  try { return decodeURIComponent(s.replace(/\+/g, ' ')).trim(); } catch { return s.replace(/\+/g, ' ').trim(); }
};
const looksLikeCoords = (s: string) => /^-?\d{1,3}\.\d+\s*,\s*-?\d{1,3}\.\d+$/.test(s);

/**
 * What a Google Maps address says about the place: its name (and address)
 * from /maps/place/<name> or ?q=Name, Address, and the place's own
 * coordinates (!3d…!4d…, else the map centre @lat,lng or q=lat,lng).
 */
export function parseMapsUrl(raw: string): MapsPlace | null {
  let u: URL;
  try { u = new URL(unwrapConsent(raw)); } catch { return null; }
  let name: string | null = null;
  let address: string | null = null;
  let lat: number | null = null;
  let lon: number | null = null;

  const place = /\/maps\/place\/([^/@]+)/.exec(u.pathname);
  if (place) name = plus(place[1]);

  const q = u.searchParams.get('q') ?? u.searchParams.get('query') ?? u.searchParams.get('destination');
  if (q && !name) {
    const t = q.trim();
    if (looksLikeCoords(t)) {
      const [a, b] = t.split(',');
      lat = num(a.trim()); lon = num(b.trim());
    } else {
      const parts = t.split(',').map((p) => p.trim()).filter(Boolean);
      name = parts[0] ?? null;
      address = parts.slice(1).join(', ') || null;
    }
  }
  // "Name, Street 5, City" can also be the /place/ segment.
  if (name && name.includes(',') && !address) {
    const parts = name.split(',').map((p) => p.trim()).filter(Boolean);
    name = parts[0];
    address = parts.slice(1).join(', ') || null;
  }

  const full = u.pathname + u.search;
  const exact = /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/.exec(full);
  const centre = /@(-?\d+\.\d+),(-?\d+\.\d+)/.exec(full);
  const ll = u.searchParams.get('ll') ?? u.searchParams.get('center');
  if (exact) { lat = num(exact[1]); lon = num(exact[2]); }
  else if (lat == null && centre) { lat = num(centre[1]); lon = num(centre[2]); }
  else if (lat == null && ll && looksLikeCoords(ll)) { const [a, b] = ll.split(','); lat = num(a); lon = num(b); }
  if (lat != null && (Math.abs(lat) > 90 || lon == null || Math.abs(lon) > 180)) { lat = null; lon = null; }

  if (name && /^(?:-?\d+(?:\.\d+)?\s*,?\s*)+$/.test(name)) name = null; // only numbers: not a name
  if (!name && lat == null) return null;
  return { name: name ? name.slice(0, 120) : null, address: address ? address.slice(0, 200) : null, lat, lon };
}

/** "Street 5, 10115 Berlin, Germany" → city "Berlin", country code if it names one we know. */
export function splitAddress(address: string | null): { city: string | null; country: string | null } {
  if (!address) return { city: null, country: null };
  const parts = address.split(',').map((p) => p.trim()).filter(Boolean);
  const COUNTRY: Record<string, string> = {
    germany: 'DE', deutschland: 'DE', austria: 'AT', österreich: 'AT', switzerland: 'CH', schweiz: 'CH', canada: 'CA', kanada: 'CA',
  };
  let country: string | null = null;
  const last = parts[parts.length - 1]?.toLowerCase();
  if (last && COUNTRY[last]) { country = COUNTRY[last]; parts.pop(); }
  // Canadian addresses end in "City, ON A1B 2C3".
  if (parts.length >= 2 && /^[A-Z]{2}(?:\s+[A-Z]\d[A-Z]\s?\d[A-Z]\d)?$/.test(parts[parts.length - 1])) {
    country = country ?? 'CA';
    return { city: parts[parts.length - 2], country };
  }
  const withPostcode = parts.map((p) => /^(?:[A-Z]{1,2}-)?\d{4,5}\s+(.+)$/.exec(p)).find(Boolean);
  if (withPostcode) return { city: withPostcode[1].trim(), country };
  return { city: parts.length >= 2 ? parts[parts.length - 1] : null, country };
}

// ---- Picking the map listing ---------------------------------------------------------

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ß/g, 'ss');
const words = (s: string) => fold(s).split(/[^a-z0-9]+/).filter((w) => w.length > 1);

/** 0 to 1: how well two shop names match (shared words, or one inside the other). */
export function nameScore(a: string, b: string): number {
  const fa = words(a).join(' ');
  const fb = words(b).join(' ');
  if (!fa || !fb) return 0;
  if (fa === fb) return 1;
  if (fa.includes(fb) || fb.includes(fa)) return 0.9;
  const wa = new Set(fa.split(' '));
  const wb = new Set(fb.split(' '));
  const shared = [...wa].filter((w) => wb.has(w)).length;
  return shared / Math.max(wa.size, wb.size);
}

export function distanceM(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const r = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * r * Math.asin(Math.sqrt(x));
}

export interface ListedShop {
  name: string;
  address: string | null;
  city: string | null;
  country: string | null;
  website: string | null;
  phone: string | null;
  instagram: string | null;
  facebook: string | null;
  distance: number | null;
}

type Raw = Record<string, unknown>;
const firstText = (v: unknown): string | null => {
  if (typeof v === 'string') return v;
  if (Array.isArray(v)) return v.map(firstText).find(Boolean) ?? null;
  return null;
};

/** The Geoapify listing that is this shop: a good name match, nearest first. Null when none is close enough. */
export function pickListing(json: unknown, name: string, lat: number, lon: number): ListedShop | null {
  const features = (json as { features?: unknown[] } | null)?.features;
  if (!Array.isArray(features)) return null;
  let best: { s: ListedShop; score: number } | null = null;
  for (const f of features) {
    const { properties } = (f ?? {}) as { properties?: Raw };
    const pr = properties ?? {};
    const raw = ((pr.datasource as { raw?: Raw } | undefined)?.raw ?? {}) as Raw;
    const n = String(pr.name ?? raw.name ?? '').trim();
    if (!n) continue;
    const score = nameScore(n, name);
    if (score < 0.5) continue;
    const plat = typeof pr.lat === 'number' ? pr.lat : null;
    const plon = typeof pr.lon === 'number' ? pr.lon : null;
    const distance = plat != null && plon != null ? distanceM(lat, lon, plat, plon) : null;
    const contact = (pr.contact ?? {}) as Raw;
    const street = [pr.street, pr.housenumber].filter((x) => typeof x === 'string' && x).join(' ');
    const country = String(pr.country_code ?? '').toUpperCase();
    const s: ListedShop = {
      name: n.slice(0, 120),
      address: [street, [pr.postcode, pr.city].filter((x) => typeof x === 'string' && x).join(' ')].filter(Boolean).join(', ').slice(0, 200) || null,
      city: typeof pr.city === 'string' ? pr.city : null,
      country: /^[A-Z]{2}$/.test(country) ? country : null,
      website: cleanWebsite(firstText(pr.website) ?? firstText(raw.website) ?? firstText(raw['contact:website']) ?? firstText(raw.url)),
      phone: (firstText(contact.phone) ?? firstText(raw.phone) ?? firstText(raw['contact:phone']) ?? '').split(';')[0].trim().slice(0, 60) || null,
      instagram: socialUrl('instagram', firstText(raw['contact:instagram']) ?? firstText(raw.instagram)),
      facebook: socialUrl('facebook', firstText(raw['contact:facebook']) ?? firstText(raw.facebook)),
      distance,
    };
    // Better name first; between equal names, the nearer one.
    const rank = score - (distance ?? 500) / 5000;
    if (!best || rank > best.score) best = { s, score: rank };
  }
  return best?.s ?? null;
}

// ---- Social and ordering links --------------------------------------------------------

const IG_RESERVED = new Set(['p', 'reel', 'reels', 'explore', 'accounts', 'stories', 'tv', 'direct', 'about', 'developer',
  'legal', 'web', 'share', 'sharer', 'tags', 'locations', 'help', 'privacy', 'terms', 'instagram', 'ar', 'challenge']);
const FB_RESERVED = new Set(['sharer', 'sharer.php', 'share.php', 'share', 'dialog', 'plugins', 'tr', 'login', 'login.php', 'policies',
  'privacy', 'help', 'events', 'groups', 'watch', 'marketplace', 'gaming', 'pages', 'hashtag', 'photo.php', 'photo', 'l.php', 'profile.php']);

/** A tidy profile address for Instagram, Facebook or TikTok, from a link or "@name"; null for share buttons and the like. */
export function socialUrl(kind: 'instagram' | 'facebook' | 'tiktok', raw: string | null | undefined): string | null {
  let s = (raw ?? '').trim();
  if (!s) return null;
  if (kind === 'instagram') {
    s = s.replace(/^.*instagram\.com\//i, '').replace(/^@/, '');
    const m = /^[A-Za-z0-9._]{1,30}/.exec(s);
    const h = m ? m[0].replace(/\.+$/, '') : '';
    return h && !IG_RESERVED.has(h.toLowerCase()) ? `https://www.instagram.com/${h}/` : null;
  }
  if (kind === 'tiktok') {
    const m = /(?:tiktok\.com\/)?@([A-Za-z0-9._]{2,24})/.exec(s);
    return m ? `https://www.tiktok.com/@${m[1]}` : null;
  }
  if (!/facebook\.com|fb\.com/i.test(s)) s = `https://www.facebook.com/${s.replace(/^@/, '')}`;
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    if (!/(^|\.)(facebook|fb)\.com$/i.test(u.hostname)) return null;
    const first = u.pathname.split('/').filter(Boolean)[0] ?? '';
    if (!first || FB_RESERVED.has(first.toLowerCase())) return null;
    if (first === 'p' || first === 'people') {
      const second = u.pathname.split('/').filter(Boolean).slice(0, 3).join('/');
      return `https://www.facebook.com/${second}`;
    }
    return `https://www.facebook.com/${first}`;
  } catch {
    return null;
  }
}

/** Delivery and online ordering services shops link to. */
const DELIVERY = [/(^|\.)lieferando\.(de|at)$/, /(^|\.)ubereats\.com$/, /(^|\.)skipthedishes\.com$/, /(^|\.)just-eat\.(ca|ch)$/, /(^|\.)foodora\.(de|at)$/, /(^|\.)deliveroo\./];
const ORDERING = [/(^|\.)wolt\.com$/, /(^|\.)doordash\.com$/];

// ---- Reading a website ---------------------------------------------------------------

export interface SiteRead {
  title: string | null;
  description: string | null;
  logos: string[];
  images: string[];
  videos: string[];
  links: { instagram: string | null; facebook: string | null; tiktok: string | null; order: string | null; delivery: string | null };
  /** Their menu or price list (a page or a PDF), for copying by hand. */
  menu: string | null;
}

type Tag = { name: string; attrs: Record<string, string>; text: string };

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', auml: 'ä', ouml: 'ö', uuml: 'ü', Auml: 'Ä', Ouml: 'Ö', Uuml: 'Ü', szlig: 'ß', eacute: 'é', egrave: 'è' };
export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e] ?? m;
  });
}

function tags(html: string, names: string[]): Tag[] {
  const out: Tag[] = [];
  const re = new RegExp(`<(${names.join('|')})\\b([^>]*)>`, 'gi');
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const attrs: Record<string, string> = {};
    const ar = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'>]+))/g;
    let a: RegExpExecArray | null;
    while ((a = ar.exec(m[2]))) attrs[a[1].toLowerCase()] = decodeEntities(a[3] ?? a[4] ?? a[5] ?? '');
    let text = '';
    if (m[1].toLowerCase() === 'a') {
      const end = html.indexOf('</a', re.lastIndex);
      if (end > 0 && end - re.lastIndex < 600) text = decodeEntities(html.slice(re.lastIndex, end).replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
    }
    out.push({ name: m[1].toLowerCase(), attrs, text });
  }
  return out;
}

const abs = (href: string | undefined, base: string): string | null => {
  if (!href) return null;
  const h = href.trim();
  if (!h || h.startsWith('data:') || h.startsWith('javascript:') || h.startsWith('mailto:') || h.startsWith('tel:') || h.startsWith('#')) return null;
  try {
    const u = new URL(h, base);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null;
  } catch {
    return null;
  }
};

/** The largest picture in a srcset ("a.jpg 480w, b.jpg 1080w"). */
function largestFromSrcset(srcset: string | undefined): string | undefined {
  if (!srcset) return undefined;
  let best: { url: string; w: number } | null = null;
  for (const part of srcset.split(/,\s+(?=\S)/)) {
    const [url, size] = part.trim().split(/\s+/);
    const w = size ? parseFloat(size) * (size.endsWith('x') ? 1000 : 1) : 1;
    if (url && (!best || w > best.w)) best = { url, w };
  }
  return best?.url;
}

const shortText = (s: string | null | undefined, max: number) => {
  const t = decodeEntities(s ?? '').replace(/\s+/g, ' ').trim();
  if (!t) return null;
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const stop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '));
  return (stop > max * 0.5 ? cut.slice(0, stop + 1) : cut.slice(0, cut.lastIndexOf(' ')) + '…').trim();
};

/** Logos of partners, clients or sponsors, not the shop's own. */
const OTHERS_LOGO = /partner|client|sponsor|award|certif|zertifik|siegel|press|presse/i;
/** The icons website builders and frameworks put on every new site. */
const PLACEHOLDER_ICON = /\/(?:vite|react|next|vercel|favicon)\.(?:svg|ico)(\?|$)|wp-includes|wordpress-logo|\/default[-_]?(?:logo|icon)/i;

const NOT_A_PHOTO = /(\.svg|\.gif|\.ico)(\?|$)|sprite|icon|emoji|spinner|loader|placeholder|blank\.|pixel|tracking|badge|flag|payment|paypal|visa|mastercard|cookie|captcha|gravatar|facebook\.com\/tr|google-analytics|doubleclick|\/wp-includes\/|app-?store|google-?play|1x1/i;

/** Everything a demo can use from a shop's home page: photos, logo, videos, text and links. */
export function readSite(html: string, pageUrl: string): SiteRead {
  const head = html.slice(0, 400_000);
  const all = tags(head, ['meta', 'link', 'img', 'source', 'video', 'a']);
  const meta = (key: string) => all.find((t) => t.name === 'meta' && ((t.attrs.property ?? t.attrs.name ?? t.attrs.itemprop ?? '').toLowerCase() === key))?.attrs.content;

  const title = shortText(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(head)?.[1], 120);
  const description = shortText(meta('description') ?? meta('og:description') ?? meta('twitter:description'), 300);

  // JSON-LD: logo, images and the shop's own profiles (sameAs).
  // (JSON may write "https:\/\/…".)
  const ld = [...head.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]).join('\n').replace(/\\\//g, '/');
  const ldUrls = (key: string) => [...ld.matchAll(new RegExp(`"${key}"\\s*:\\s*(\\[[^\\]]*\\]|\\{[^}]*\\}|"[^"]*")`, 'g'))]
    .flatMap((m) => [...m[1].matchAll(/"(https?:\/\/[^"]+)"/g)].map((x) => x[1]));

  // Logo: the shop's own marks first, then the icons the browser uses.
  const logos: string[] = [];
  const addLogo = (u: string | null | undefined) => {
    const a = abs(u ?? undefined, pageUrl);
    if (a && !PLACEHOLDER_ICON.test(a) && !logos.includes(a)) logos.push(a);
  };
  ldUrls('logo').forEach(addLogo);
  all.filter((t) => t.name === 'img' && /logo/i.test(`${t.attrs.class ?? ''} ${t.attrs.id ?? ''} ${t.attrs.alt ?? ''} ${t.attrs.src ?? ''}`)
      && !OTHERS_LOGO.test(`${t.attrs.class ?? ''} ${t.attrs.src ?? ''}`))
    .slice(0, 3).forEach((t) => addLogo(t.attrs.src ?? t.attrs['data-src'] ?? largestFromSrcset(t.attrs.srcset)));
  addLogo(meta('og:logo'));
  const icons = all.filter((t) => t.name === 'link' && /(^|\s)(apple-touch-icon|icon)(\s|$)/i.test(t.attrs.rel ?? '') && t.attrs.href)
    .map((t) => ({ href: t.attrs.href, size: parseInt((t.attrs.sizes ?? '').split('x')[0], 10) || (/apple/i.test(t.attrs.rel) ? 180 : 32) }))
    .filter((i) => i.size >= 96 || /\.svg(\?|$)/i.test(i.href))
    .sort((a, b) => b.size - a.size);
  icons.forEach((i) => addLogo(i.href));

  // Photos: what the site shows when shared, then its pictures.
  const images: string[] = [];
  const bare = (u: string) => u.split(/[?#]/)[0];
  const addImage = (u: string | null | undefined) => {
    const a = abs(u ?? undefined, pageUrl);
    if (!a || NOT_A_PHOTO.test(a) || /logo/i.test(bare(a)) || OTHERS_LOGO.test(a)) return;
    if (!images.some((x) => bare(x) === bare(a)) && !logos.some((x) => bare(x) === bare(a))) images.push(a);
  };
  addImage(meta('og:image') ?? meta('og:image:url'));
  addImage(meta('twitter:image'));
  ldUrls('image').forEach(addImage);
  for (const t of all) {
    if (t.name !== 'img') continue;
    const w = parseInt(t.attrs.width ?? '', 10);
    const h = parseInt(t.attrs.height ?? '', 10);
    if ((w && w < 150) || (h && h < 150)) continue;
    if (/logo/i.test(`${t.attrs.class ?? ''} ${t.attrs.id ?? ''} ${t.attrs.alt ?? ''}`)) continue;
    addImage(largestFromSrcset(t.attrs.srcset ?? t.attrs['data-srcset']) ?? t.attrs['data-src'] ?? t.attrs['data-lazy-src'] ?? t.attrs.src);
  }
  // Pictures set as backgrounds (common on builders' templates).
  for (const m of head.matchAll(/background(?:-image)?\s*:\s*url\(\s*['"]?([^'")]+\.(?:jpe?g|png|webp)(?:\?[^'")]*)?)['"]?\s*\)/gi)) addImage(m[1]);

  const videos: string[] = [];
  for (const t of all) {
    if (t.name !== 'video' && t.name !== 'source') continue;
    const src = t.attrs.src ?? t.attrs['data-src'];
    const a = abs(src, pageUrl);
    if (a && (/\.mp4(\?|$)/i.test(a) || /video\/mp4/i.test(t.attrs.type ?? '')) && !videos.includes(a)) videos.push(a);
  }

  // Links: the shop's own profiles and ordering pages.
  const anchors = all.filter((t) => t.name === 'a' && t.attrs.href);
  const hrefs = [...anchors.map((t) => abs(t.attrs.href, pageUrl)).filter((x): x is string => !!x), ...ldUrls('sameAs')];
  const host = (u: string) => { try { return new URL(u).hostname.toLowerCase(); } catch { return ''; } };
  const firstSocial = (kind: 'instagram' | 'facebook' | 'tiktok', re: RegExp) => {
    for (const h of hrefs) if (re.test(host(h))) { const s = socialUrl(kind, h); if (s) return s; }
    return null;
  };
  const platform = (list: RegExp[]) => {
    for (const re of list) for (const h of hrefs) if (re.test(host(h))) return h.split('#')[0];
    return null;
  };
  const delivery = platform(DELIVERY) ?? null;
  let order = platform(ORDERING);
  if (!order) {
    const own = anchors.find((t) => /online\s*bestell|order\s*online|jetzt\s*bestellen|order\s*now|online-?shop/i.test(t.text) && abs(t.attrs.href, pageUrl));
    order = own ? abs(own.attrs.href, pageUrl) : null;
  }
  if (order && order === delivery) order = null;

  const menuLink = anchors.find((t) => {
    const a = abs(t.attrs.href, pageUrl);
    if (!a) return false;
    const label = `${t.text} ${t.attrs.title ?? ''} ${a}`;
    return /speisekarte|men[uü]|getr[äa]nkekarte|preisliste|preise|prices|price-?list|leistungen|services|treatments|behandlungen/i.test(label)
      && !/instagram|facebook|tiktok|lieferando|wolt|ubereats|doordash/i.test(a);
  });

  return {
    title,
    description,
    logos: logos.slice(0, 6),
    images: images.slice(0, 16),
    videos: videos.slice(0, 4),
    links: {
      instagram: firstSocial('instagram', /(^|\.)instagram\.com$/),
      facebook: firstSocial('facebook', /(^|\.)(facebook|fb)\.com$/),
      tiktok: firstSocial('tiktok', /(^|\.)tiktok\.com$/),
      order,
      delivery,
    },
    menu: menuLink ? abs(menuLink.attrs.href, pageUrl) : null,
  };
}

/** A page that only sends the visitor on (meta refresh or a one-line script): where to. */
export function pageRedirect(html: string, pageUrl: string): string | null {
  if (html.length > 4000) return null;
  const meta = /<meta[^>]+http-equiv\s*=\s*["']?refresh["']?[^>]*content\s*=\s*["'][^"']*url\s*=\s*([^"'>\s]+)/i.exec(html);
  const script = /(?:window\.)?location(?:\.href)?\s*=\s*["']([^"']+)["']|location\.replace\(\s*["']([^"']+)["']/i.exec(html);
  const to = meta?.[1] ?? script?.[1] ?? script?.[2];
  return to ? abs(decodeEntities(to), pageUrl) : null;
}

// ---- Instagram (Meta's business discovery) ------------------------------------------

/** "@cafeluna", "cafeluna" or a link to the profile: the account name, or null. */
export function instagramHandle(raw: string): string | null {
  let s = raw.trim();
  const link = /^(?:https?:\/\/)?(?:www\.|m\.)?(?:instagram\.com|instagr\.am)\/([^/?#]+)/i.exec(s);
  if (link) s = link[1];
  else if (/[/:\s]/.test(s)) return null;
  s = s.replace(/^@/, '').toLowerCase();
  return /^[a-z0-9._]{1,30}$/.test(s) && !IG_RESERVED.has(s) ? s : null;
}

/** One picture or video from the account. A video Instagram keeps the file of has only its cover. */
export interface IgItem { kind: 'photo' | 'video'; image: string | null; video: string | null; link: string | null }
export interface IgProfile {
  handle: string;
  name: string | null;
  bio: string | null;
  /** Their website; link-in-bio pages (Linktree and the like) are left out. */
  website: string | null;
  picture: string | null;
  followers: number | null;
  posts: number | null;
  items: IgItem[];
}

const LINK_IN_BIO = /(^|\.)(linktr\.ee|linkin\.bio|beacons\.ai|lnk\.bio|taplink\.(cc|at)|bio\.link|campsite\.bio|solo\.to|msha\.ke|linkr\.bio|bio\.site|hoo\.be|allmylinks\.com)$/i;
const igText = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
const igHttps = (v: unknown) => { const s = igText(v, 2000); return s && /^https:\/\//i.test(s) ? s : null; };
const igCount = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.round(v) : null);
type Raw = Record<string, unknown>;
const igList = (v: unknown): Raw[] => {
  const data = (v as { data?: unknown } | null | undefined)?.data;
  return Array.isArray(data) ? data.filter((x): x is Raw => !!x && typeof x === 'object') : [];
};

/** The business discovery answer as the editor needs it; null when it holds no account. */
export function shapeInstagram(handle: string, raw: unknown): IgProfile | null {
  const bd = (raw as { business_discovery?: unknown } | null)?.business_discovery;
  if (!bd || typeof bd !== 'object') return null;
  const p = bd as Raw;
  const items: IgItem[] = [];
  const seen = new Set<string>();
  const add = (m: Raw, link: string | null) => {
    const video = m.media_type === 'VIDEO';
    const item: IgItem = { kind: video ? 'video' : 'photo', image: igHttps(video ? m.thumbnail_url : m.media_url), video: video ? igHttps(m.media_url) : null, link };
    const key = item.video ?? item.image;
    if (!key || seen.has(key)) return;
    seen.add(key);
    items.push(item);
  };
  for (const m of igList(p.media)) {
    const link = igHttps(m.permalink);
    const children = igList(m.children);
    if (m.media_type === 'CAROUSEL_ALBUM' && children.length) children.forEach((c) => add(c, link));
    else add(m, link);
    if (items.length >= 30) break;
  }
  const site = cleanWebsite(igText(p.website, 500));
  let host = '';
  try { host = site ? new URL(site).hostname : ''; } catch { /* cleanWebsite checked it */ }
  return {
    handle: igText(p.username, 30)?.toLowerCase() ?? handle,
    name: igText(p.name, 80),
    bio: igText(p.biography, 600),
    website: site && !LINK_IN_BIO.test(host) && !/(^|\.)instagram\.com$/i.test(host) ? site : null,
    picture: igHttps(p.profile_picture_url),
    followers: igCount(p.followers_count),
    posts: igCount(p.media_count),
    items: items.slice(0, 30),
  };
}

/** A Graph API error as one of the editor's messages. Codes: 190 the key, 4/17/32/613/80002 limits, 10/2xx permissions. */
export function instagramError(raw: unknown): string {
  const code = Number((raw as { error?: { code?: unknown } } | null)?.error?.code);
  if (code === 190) return 'ig_token';
  if ([4, 17, 32, 613, 80002].includes(code)) return 'ig_limit';
  if (code === 10 || (code >= 200 && code < 300)) return 'ig_permission';
  if (code === 100 || code === 110) return 'ig_not_found';
  return 'ig_failed';
}
