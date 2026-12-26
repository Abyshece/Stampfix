import { supabase } from './supabase';
import { DEFAULT_LOOK, PAGE_BACKGROUNDS, STORIES_MAX, STORY_DISHES_MAX, type StoryDish, type PageLook, type PageStory, type PublicBusinessPage } from './businessPage';
import { toLookId } from '../pageLooks/looks';
import { toLookColours } from '../pageLooks/lookColours';
import { ALLERGENS, MAX_SPICE, type Allergen, type ItemDetails, type ItemDiet, type ItemLabel, type PublicMenu } from './ordering';

// Demo pages (Admin > Demo pages): a Business page the team builds for a shop
// it is reaching out to, at stampfix.app/<number>. Photos and videos live in
// the demo-pages bucket, one folder per demo. See
// supabase/migrations/20261215000000_demo_pages.sql.

export const DEMO_BUCKET = 'demo-pages';
/** stampfix.app/4821: four to six digits, never starting with 0. */
export const DEMO_PATH = /^\/([1-9][0-9]{3,5})\/?$/;
export const DEMO_ORIGIN = 'https://stampfix.app';
export const DEMO_MAX_STORIES = STORIES_MAX;
/** The database takes up to 64 KB of details per demo. */
export const DEMO_DATA_MAX = 60000;

export const demoUrl = (code: string) => `${DEMO_ORIGIN}/${code}`;
export const demoShortUrl = (code: string) => `stampfix.app/${code}`;

export interface DemoMenuItem extends ItemDetails {
  name: string;
  price: number;
  description: string | null;
  /** Sold out: kept in the editor, not shown to guests. */
  soldOut?: boolean;
}
export interface DemoMenuCategory { name: string; items: DemoMenuItem[] }

/** A demo's story: hidden ones stay in the editor; dishes are names from the demo's menu. */
export interface DemoStory extends PageStory { hidden?: boolean; dishes?: string[] }

/** Everything on a demo page apart from its name and language. */
export interface DemoData {
  /** The demo's folder in the bucket. */
  folder: string;
  /** For prices: 'DE' shows euros, 'CA' Canadian dollars. */
  country: string;
  about: string;
  offerTitle: string;
  maxStamps: number;
  cardColor: string;
  /** Null: picked for contrast. */
  cardTextColor: string | null;
  logo: string | null;
  /** An emoji in the logo tile when there is no logo or profile photo. */
  icon: string | null;
  cover: string | null;
  avatar: string | null;
  look: PageLook;
  stories: DemoStory[];
  links: Record<string, string>;
  wifi: { ssid: string; password: string | null } | null;
  feedbackOn: boolean;
  gameOn: boolean;
  /** The "Collect a stamp" button. */
  stampOn: boolean;
  /** A price list, not ordering (salons and other service shops): guests see the prices but can't order. */
  services: boolean;
  menu: DemoMenuCategory[];
  /** Message at the top of the menu. */
  note: string | null;
}

export interface DemoPageRow {
  id: string;
  code: string;
  lead_id: string | null;
  business_name: string;
  lang: 'de' | 'en';
  data: Partial<DemoData>;
  created_at: string;
  updated_at: string;
  expires_at: string;
  expired: boolean;
  views: number;
  first_viewed_at: string | null;
  last_viewed_at: string | null;
  lead: { business_name: string; city: string | null; email: string | null; email_status: string } | null;
}

/** What anyone with the number gets. */
export interface PublicDemo { code: string; business_name: string; lang: 'de' | 'en'; data: Partial<DemoData> }

const rpc = async <T>(fn: string, args?: Record<string, unknown>): Promise<T> => {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
};

export const listDemoPages = async () => (await rpc<DemoPageRow[] | null>('admin_demo_pages')) ?? [];
export const saveDemoPage = (id: string | null, name: string, lang: 'de' | 'en', leadId: string | null, data: DemoData) =>
  rpc<DemoPageRow>('admin_save_demo_page', { p_id: id, p_business_name: name, p_lang: lang, p_lead: leadId, p_data: data });
export const extendDemoPage = (id: string) => rpc<DemoPageRow>('admin_extend_demo_page', { p_id: id });
export const deleteDemoPage = (id: string) => rpc<void>('admin_delete_demo_page', { p_id: id });

/** The page for a number: null when there is none (or it was switched off), 'rate_limited' after too many tries. */
export async function getDemoPage(code: string): Promise<PublicDemo | null | 'rate_limited'> {
  const d = await rpc<(PublicDemo & { error?: string }) | null>('demo_page', { p_code: code });
  if (d && d.error === 'rate_limited') return 'rate_limited';
  return d && d.code ? d : null;
}
/** Counts an opening (the database ignores the team's own). */
export async function trackDemoView(code: string): Promise<void> {
  await supabase.rpc('track_demo_view', { p_code: code });
}

const HEX = /^#[0-9a-fA-F]{6}$/;
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const url = (v: unknown) => (typeof v === 'string' && /^https:\/\//.test(v) ? v : null);

/** A demo's details with every field filled in (older or partial data included). */
export function normalizeDemo(d: Partial<DemoData> | null | undefined): DemoData {
  const x = (d ?? {}) as Partial<DemoData>;
  const look = (x.look ?? {}) as Partial<PageLook>;
  const stamps = Math.round(Number(x.maxStamps));
  return {
    folder: str(x.folder, 64),
    country: x.country === 'CA' ? 'CA' : 'DE',
    about: str(x.about, 300),
    offerTitle: str(x.offerTitle, 60),
    maxStamps: Number.isFinite(stamps) ? Math.min(12, Math.max(4, stamps)) : 8,
    cardColor: typeof x.cardColor === 'string' && HEX.test(x.cardColor) ? x.cardColor : '#1F2937',
    cardTextColor: typeof x.cardTextColor === 'string' && HEX.test(x.cardTextColor) ? x.cardTextColor : null,
    logo: url(x.logo),
    icon: str(x.icon, 8) || null,
    cover: url(x.cover),
    avatar: url(x.avatar),
    look: {
      accentColor: typeof look.accentColor === 'string' && HEX.test(look.accentColor) ? look.accentColor : null,
      background: PAGE_BACKGROUNDS.includes(look.background as PageLook['background']) ? look.background as PageLook['background'] : DEFAULT_LOOK.background,
      headingStyle: look.headingStyle === 'sans' ? 'sans' : 'serif',
      theme: toLookId(look.theme),
      themeColors: toLookColours(look.themeColors),
    },
    stories: Array.isArray(x.stories)
      ? x.stories.filter((s) => s && url(s.mediaUrl) && url(s.posterUrl)).slice(0, DEMO_MAX_STORIES).map((s) => ({
        id: str(s.id, 64) || Math.random().toString(36).slice(2), kind: s.kind === 'video' ? 'video' : 'photo',
        mediaUrl: s.mediaUrl, posterUrl: s.posterUrl, label: str(s.label, 30) || null,
        durationMs: typeof s.durationMs === 'number' ? s.durationMs : null, hasSound: s.hasSound === true,
        hidden: s.hidden === true,
        dishes: Array.isArray(s.dishes) ? s.dishes.filter((n): n is string => typeof n === 'string').slice(0, STORY_DISHES_MAX) : [],
      }))
      : [],
    links: Object.fromEntries(Object.entries(x.links ?? {}).filter(([k, v]) => LINK_KEYS.includes(k) && typeof v === 'string' && v.trim()).map(([k, v]) => [k, v.trim().slice(0, 300)])),
    wifi: x.wifi && str(x.wifi.ssid, 32) ? { ssid: str(x.wifi.ssid, 32), password: str(x.wifi.password, 63) || null } : null,
    feedbackOn: x.feedbackOn !== false,
    gameOn: x.gameOn === true,
    stampOn: x.stampOn === true,
    services: x.services === true,
    menu: Array.isArray(x.menu) ? x.menu.filter((c) => c && Array.isArray(c.items)) : [],
    note: str(x.note, 200) || null,
  };
}

/** The keys of the page's links, as on the real Business page. */
export const LINK_KEYS = ['website', 'instagram', 'facebook', 'tiktok', 'googleReview', 'order', 'delivery', 'linkedin'];

const campaignIdOf = (code: string) => `demo-${code}`;

/** The demo as a Business page, for the real page view. */
export function demoToPage(code: string, name: string, d: DemoData): PublicBusinessPage {
  const items = demoToMenu(code, name, d)?.items ?? [];
  const byName = new Map([...items].reverse().map((i) => [i.name, i]));
  const stories = d.stories.filter((s) => !s.hidden);
  const dishes = Object.fromEntries(stories.map((s): [string, StoryDish[]] => [s.id, (s.dishes ?? []).flatMap((n) => {
    const i = byName.get(n);
    return i ? [{ id: i.id, name: i.name, price: i.price }] : [];
  })]));
  return {
    campaignId: campaignIdOf(code), merchantId: '', slug: code, businessName: name,
    offerTitle: d.offerTitle || null, maxStamps: d.maxStamps,
    logoImage: d.logo, logoMode: d.logo ? 'custom' : 'none', customIcon: d.icon,
    primaryColor: d.cardColor, cardColor: d.cardColor, cardTextColor: d.cardTextColor,
    about: d.about || null, links: d.links,
    approved: true, available: true, selfServe: d.stampOn, orderingOpen: items.length > 0, priceList: d.services,
    storyDishes: { country: d.country, stories: d.services ? {} : dishes },
    locations: [{ id: 'demo', name }],
    look: d.look, stories, wifi: d.wifi, feedbackOn: d.feedbackOn, gameOn: d.gameOn,
    enabled: true, coverImage: d.cover, avatarImage: d.avatar,
  };
}

/** The demo's menu in the shape the real menu page shows; null without items. */
export function demoToMenu(code: string, name: string, d: DemoData): PublicMenu | null {
  // Items before the first "# category" line have no category ("More" on the menu).
  const categories = d.menu.map((c, i) => ({ id: `c${i}`, name: c.name }));
  const items = d.menu.flatMap((c, i) => c.items.flatMap((it, j) => (it.soldOut ? [] : [{
    id: `c${i}i${j}`, categoryId: c.name ? `c${i}` : null, name: it.name, description: it.description, price: it.price,
    diet: it.diet, spice: it.spice, labels: it.labels, allergens: it.allergens ?? [],
  }])));
  if (items.length === 0) return null;
  return {
    businessName: name, logoImage: d.logo, primaryColor: d.cardColor, country: d.country, open: !d.services, note: d.note,
    categories: categories.filter((c) => c.name && items.some((i) => i.categoryId === c.id)), items, couponsOn: false, coupons: [], customIcon: d.icon, cardColor: d.cardColor,
    page: { slug: code, look: d.look, coverImage: d.cover, avatarImage: d.avatar },
  };
}

// ---- Sample pages (stampfix.app/demo/<kind>) -------------------------------------------------
// Built from code (lib/categoryDemos) until the team changes one in Admin >
// Demo pages; then each language's version is saved. See
// supabase/migrations/20261229000000_demo_samples.sql.

/** The saved version of a sample page, or null while it is still the original. */
export const getDemoSample = (slug: string, lang: 'de' | 'en') =>
  rpc<Pick<PublicDemo, 'business_name' | 'data'> | null>('demo_sample', { p_slug: slug, p_lang: lang });
/** Saves both languages together (they share the look and photos). */
export const saveDemoSample = (slug: string, versions: Record<'de' | 'en', { business_name: string; data: DemoData }>) =>
  rpc<void>('admin_save_demo_sample', { p_slug: slug, p_versions: versions });
export const resetDemoSample = (slug: string) => rpc<void>('admin_reset_demo_sample', { p_slug: slug });

// ---- The menu as text ----------------------------------------------------------------------
//   # Coffee
//   Cappuccino; 3,20; Double shot; veg, popular
//   Chicken wrap; 7,90; hot, nonveg
// A line starting with # is a category. Items: name; price; description;
// details. The description can be left out. Details: veg, vegan, nonveg,
// mild, medium, hot, popular, new, glutenfree, halal, soldout. Allergens go in
// a part of their own: contains milk, eggs.

const DIET_WORDS: Record<string, ItemDiet> = { veg: 'veg', vegetarian: 'veg', vegan: 'vegan', nonveg: 'nonveg', 'non-veg': 'nonveg', meat: 'nonveg' };
const SPICE_WORDS: Record<string, number> = { mild: 1, medium: 2, hot: 3, spicy: 3 };
const LABEL_WORDS: Record<string, ItemLabel> = { popular: 'popular', new: 'new', glutenfree: 'gluten_free', 'gluten-free': 'gluten_free', halal: 'halal' };
const isDetailWord = (w: string) => w in DIET_WORDS || w in SPICE_WORDS || w in LABEL_WORDS || w === 'soldout';
const detailWords = (s: string) => s.toLowerCase().split(/[\s,]+/).filter(Boolean);
/** "contains milk, eggs": the allergens, or null when the text is something else. */
function allergenPart(s: string): Allergen[] | null {
  const m = /^contains:?\s+(.+)$/i.exec(s);
  const words = m ? detailWords(m[1]) : [];
  return words.length > 0 && words.every((w) => ALLERGENS.includes(w as Allergen)) ? ALLERGENS.filter((a) => words.includes(a)) : null;
}
const isDetails = (s: string) => allergenPart(s) !== null || detailWords(s).every(isDetailWord);

function parsePriceText(s: string): number {
  const v = Number(s.replace(/[€$£\s]|CA\$/gi, '').replace(',', '.'));
  return s.trim() !== '' && Number.isFinite(v) && v >= 0 && v <= 100000 ? Math.round(v * 100) / 100 : NaN;
}

/** `all` also has the categories without items yet (for the editor). */
export function parseMenuText(text: string): { menu: DemoMenuCategory[]; all: DemoMenuCategory[]; problems: string[] } {
  const menu: DemoMenuCategory[] = [];
  const problems: string[] = [];
  let cat: DemoMenuCategory | null = null;
  text.split('\n').forEach((raw, i) => {
    const line = raw.trim();
    if (!line) return;
    if (line.startsWith('#')) {
      cat = { name: line.replace(/^#+/, '').trim().slice(0, 60), items: [] };
      menu.push(cat);
      return;
    }
    const parts = line.split(/[;|]/).map((p) => p.trim());
    const name = parts[0].slice(0, 80);
    const price = parsePriceText(parts[1] ?? '');
    if (!name || Number.isNaN(price)) {
      problems.push(`Line ${i + 1}: ${!name ? 'no name' : 'no price'} ("${line.slice(0, 40)}")`);
      return;
    }
    let rest = parts.slice(2).filter(Boolean);
    let description: string | null = null;
    if (rest.length > 0 && !isDetails(rest[0])) {
      description = rest[0].slice(0, 300);
      rest = rest.slice(1);
    }
    const item: DemoMenuItem = { name, price, description, diet: null, spice: 0, labels: [], allergens: [] };
    for (const p of rest) item.allergens.push(...(allergenPart(p) ?? []));
    for (const w of rest.filter((p) => allergenPart(p) === null).flatMap(detailWords)) {
      if (w in DIET_WORDS) item.diet = DIET_WORDS[w];
      else if (w in SPICE_WORDS) item.spice = Math.min(MAX_SPICE, SPICE_WORDS[w]);
      else if (w in LABEL_WORDS && !item.labels.includes(LABEL_WORDS[w])) item.labels.push(LABEL_WORDS[w]);
      else if (w === 'soldout') item.soldOut = true;
      else problems.push(`Line ${i + 1}: "${w}" isn't a detail we know`);
    }
    if (!cat) { cat = { name: '', items: [] }; menu.push(cat); }
    cat.items.push(item);
  });
  return { menu: menu.filter((c) => c.items.length > 0), all: menu, problems };
}

export function menuToText(menu: DemoMenuCategory[]): string {
  const spice = ['', 'mild', 'medium', 'hot'];
  const label: Record<ItemLabel, string> = { popular: 'popular', new: 'new', gluten_free: 'glutenfree', halal: 'halal' };
  /** One part of a line: no separators or line breaks inside it. */
  const part = (s: string) => s.replace(/\s*[;|]\s*/g, ', ').replace(/\s+/g, ' ').trim();
  // Items without a category come first: below a "#" line they would join it.
  return [...menu.filter((c) => !c.name), ...menu.filter((c) => c.name)].map((c) => [
    ...(c.name ? [`# ${c.name}`] : []),
    ...c.items.map((it) => {
      const details = [it.diet ?? '', spice[it.spice] ?? '', ...it.labels.map((l) => label[l]), it.soldOut ? 'soldout' : ''].filter(Boolean).join(', ');
      const text = part(it.description ?? '');
      const allergens = it.allergens?.length ? `contains ${it.allergens.join(', ')}` : '';
      // A description that reads like details ("Hot") gets a full stop, so it stays a description.
      return [part(it.name).replace(/^#+\s*/, ''), it.price.toFixed(2), text && isDetails(text) ? `${text}.` : text, details, allergens].filter((p, i) => i < 2 || p).join('; ');
    }),
  ].join('\n')).join('\n\n');
}

// ---- Photos and videos -----------------------------------------------------------------------

/** Puts a file in the demo's folder; returns its web address. */
export async function uploadDemoFile(folder: string, file: Blob, ext: 'jpg' | 'png' | 'webp' | 'mp4'): Promise<string> {
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const contentType = ext === 'jpg' ? 'image/jpeg' : ext === 'mp4' ? 'video/mp4' : `image/${ext}`;
  const { error } = await supabase.storage.from(DEMO_BUCKET).upload(path, file, { contentType, cacheControl: '31536000', upsert: false });
  if (error) throw new Error(error.message);
  return supabase.storage.from(DEMO_BUCKET).getPublicUrl(path).data.publicUrl;
}

/** The bucket path of a demo file's web address. */
function pathOf(u: string): string | null {
  const m = /\/demo-pages\/([^?#]+)/.exec(u);
  return m ? decodeURIComponent(m[1]) : null;
}

/** The web address of a shared file in the bucket (the stock story videos in library/). */
export const demoLibraryUrl = (path: string) => supabase.storage.from(DEMO_BUCKET).getPublicUrl(path).data.publicUrl;

/** Every file a demo uses. */
export function demoFiles(d: DemoData): string[] {
  return [d.logo, d.cover, d.avatar, ...d.stories.flatMap((s) => [s.mediaUrl, s.posterUrl])]
    .map((u) => (u ? pathOf(u) : null)).filter((p): p is string => !!p);
}

/**
 * Copies the photos and videos added to a template by hand into a new demo's folder, so changing
 * the template later never takes them from the demo. The stock videos in library/ stay shared.
 */
export async function copyDemoFiles<T extends DemoData>(versions: T[], folder: string): Promise<T[]> {
  const done = new Map<string, Promise<string>>();
  const copy = (u: string) => {
    const path = pathOf(u);
    if (!path || path.startsWith('library/')) return Promise.resolve(u);
    if (!done.has(path)) {
      done.set(path, (async () => {
        const r = await fetch(u);
        if (!r.ok) throw new Error("Couldn't copy the template's photos. Please try again.");
        return uploadDemoFile(folder, await r.blob(), (/\.(png|webp|mp4)$/.exec(path)?.[1] ?? 'jpg') as 'jpg' | 'png' | 'webp' | 'mp4');
      })());
    }
    return done.get(path)!;
  };
  const maybe = (u: string | null) => (u ? copy(u) : Promise.resolve(null));
  return Promise.all(versions.map(async (d) => {
    const [logo, cover, avatar] = await Promise.all([d.logo, d.cover, d.avatar].map(maybe));
    const stories = await Promise.all(d.stories.map(async (s) => ({ ...s, mediaUrl: await copy(s.mediaUrl), posterUrl: await copy(s.posterUrl) })));
    return { ...d, folder, logo, cover, avatar, stories };
  }));
}

/** Removes the files in a demo's folder that it no longer uses (all of them when `keep` is empty). */
export async function cleanDemoFolder(folder: string, keep: string[] = []): Promise<void> {
  if (!/^[0-9a-f-]{36}$/.test(folder)) return;
  const { data, error } = await supabase.storage.from(DEMO_BUCKET).list(folder, { limit: 1000 });
  if (error || !data) return;
  const gone = data.map((f) => `${folder}/${f.name}`).filter((p) => !keep.includes(p));
  if (gone.length > 0) await supabase.storage.from(DEMO_BUCKET).remove(gone);
}

/** A logo for the card and the page: a PNG of at most 512 px, transparency kept. */
export async function prepareDemoLogo(file: Blob): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 512 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bmp.width * scale));
  c.height = Math.max(1, Math.round(bmp.height * scale));
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('failed'))), 'image/png'));
}
