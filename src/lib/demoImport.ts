import { supabase } from './supabase';

// Admin > Demo pages: filling a demo from the shop's Instagram account, its
// Google Maps link and its website, through supabase/functions/demo-import. No AI.

/** One picture or video from the account. kind 'video' without a video file: Instagram keeps it, only the cover comes. */
export interface InstaItem { kind: 'photo' | 'video'; image: string | null; video: string | null; link: string | null }

export interface InstaShop {
  handle: string;
  name: string | null;
  bio: string | null;
  /** Their website (link-in-bio pages left out). */
  website: string | null;
  picture: string | null;
  followers: number | null;
  posts: number | null;
  items: InstaItem[];
}

export interface MapsShop {
  name: string | null;
  address: string | null;
  city: string | null;
  /** Two-letter country code, when known. */
  country: string | null;
  website: string | null;
  phone: string | null;
  instagram: string | null;
  facebook: string | null;
  /** Found on the open map data (OpenStreetMap): website and the rest come from there. */
  listing: boolean;
}

export interface ShopSite {
  url: string;
  /** The site turned automatic reading away (a bot check). */
  blocked: boolean;
  /** Nothing to read (the page is built by scripts in the browser). */
  empty: boolean;
  title: string | null;
  description: string | null;
  logos: string[];
  images: string[];
  videos: string[];
  links: { instagram: string | null; facebook: string | null; tiktok: string | null; order: string | null; delivery: string | null };
  menu: string | null;
}

const ERRORS: Record<string, string> = {
  ig_bad_handle: "That isn't an Instagram account. Paste @name or a link to their profile.",
  ig_not_setup: "The Instagram import isn't set up yet: save IG_USER_ID and IG_ACCESS_TOKEN as Edge Function secrets in Supabase.",
  ig_token: 'The Instagram key has run out or was taken back. Make a new one and save it as IG_ACCESS_TOKEN in Supabase.',
  ig_limit: 'Instagram is limiting requests right now. Please try again in a few minutes.',
  ig_permission: 'The Instagram key is missing a permission (instagram_basic, instagram_manage_insights, pages_read_engagement).',
  ig_not_found: "Couldn't read that account. Only business and creator accounts can be read (not personal or age-restricted ones). Check the name.",
  ig_failed: "Instagram didn't answer properly. Please try again.",
  ig_unreachable: "Couldn't reach Instagram. Please try again.",
  not_maps_link: "That isn't a Google Maps link. In Google Maps, open the shop, tap Share and copy the link.",
  no_place_in_link: "Couldn't read a shop from that link. Open the shop itself in Google Maps (not a list of results), tap Share and copy the link again.",
  blocked_url: "Couldn't follow that link.",
  bad_url: "That isn't a web address.",
  unreachable: "Couldn't open that website.",
  not_a_page: "That address isn't a web page.",
  timeout: 'That took too long. Please try again.',
  too_big: 'That file is too big.',
  not_a_picture: "That isn't a picture or an MP4 video.",
  Forbidden: 'Only full admins can do this.',
  'Not authenticated': 'Please sign in again.',
};
const say = (code: string) => ERRORS[code] ?? (/^places_/.test(code) ? 'The map data service is busy. Please try again.' : `Something went wrong (${code}).`);

async function call<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke('demo-import', { body });
  if (error) {
    let code = error.message;
    const ctx = (error as { context?: Response }).context;
    if (ctx && typeof ctx.json === 'function') {
      try { code = ((await ctx.json()) as { error?: string }).error ?? code; } catch { /* keep the generic one */ }
    }
    if (/Failed to send a request|FunctionsFetchError|not found/i.test(code)) throw new Error('The import isn\'t switched on yet (the demo-import function is missing).');
    throw new Error(say(code));
  }
  const d = data as T & { error?: string };
  if (d && typeof d === 'object' && 'error' in d && d.error) throw new Error(say(d.error));
  return d;
}

export const shopFromInstagram = (handle: string) => call<InstaShop>({ action: 'instagram', handle });
export const shopFromMaps = (url: string) => call<MapsShop>({ action: 'maps', url });
export const readShopSite = (url: string) => call<ShopSite>({ action: 'site', url });

/** The kind of file from its first bytes (the function sends plain bytes). */
function sniff(b: Uint8Array): { type: string; ext: string } | null {
  const s = (i: number, n: number) => String.fromCharCode(...b.slice(i, i + n));
  if (b[0] === 0xff && b[1] === 0xd8) return { type: 'image/jpeg', ext: 'jpg' };
  if (b[0] === 0x89 && s(1, 3) === 'PNG') return { type: 'image/png', ext: 'png' };
  if (s(0, 4) === 'RIFF' && s(8, 4) === 'WEBP') return { type: 'image/webp', ext: 'webp' };
  if (s(0, 3) === 'GIF') return { type: 'image/gif', ext: 'gif' };
  if (s(4, 4) === 'ftyp') return /avi[fs]/.test(s(8, 4)) ? { type: 'image/avif', ext: 'avif' } : { type: 'video/mp4', ext: 'mp4' };
  if (/<svg|<\?xml/i.test(s(0, 200))) return { type: 'image/svg+xml', ext: 'svg' };
  return null;
}

/** A picture or video from the shop's pages, as a file the editor can add like an upload. */
export async function fileFromShop(url: string): Promise<File> {
  const blob = await call<Blob>({ action: 'file', url });
  if (!(blob instanceof Blob)) throw new Error("Couldn't load that picture.");
  const kind = sniff(new Uint8Array(await blob.slice(0, 256).arrayBuffer()));
  if (!kind) throw new Error("That isn't a picture or an MP4 video.");
  const base = (decodeURIComponent(new URL(url).pathname.split('/').pop() ?? '') || 'picture').replace(/\.[a-z0-9]+$/i, '').slice(0, 60);
  return new File([blob], `${base}.${kind.ext}`, { type: kind.type });
}

/** Same website, ignoring https/www and the path. */
export function sameSite(a: string | null | undefined, b: string | null | undefined): boolean {
  const host = (u: string | null | undefined) => {
    try { return new URL(/^https?:\/\//i.test(u ?? '') ? u! : `https://${u}`).hostname.replace(/^www\./, '').toLowerCase(); } catch { return ''; }
  };
  const ha = host(a);
  return !!ha && ha === host(b);
}

/** Shop names compared without accents, case or punctuation. */
export const sameName = (a: string | null | undefined, b: string | null | undefined) => {
  const f = (s: string | null | undefined) => (s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, ' ').trim();
  return !!f(a) && f(a) === f(b);
};

/** Same city; "Würzburg-Altstadt" (a district, as Google writes it) counts as Würzburg. */
export const sameCity = (lead: string | null | undefined, shop: string | null | undefined) => {
  const f = (s: string | null | undefined) => (s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, ' ').trim();
  const a = f(lead);
  const b = f(shop);
  return !!a && (a === b || b.startsWith(`${a} `));
};
