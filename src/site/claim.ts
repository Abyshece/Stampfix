import { supabase } from '../lib/supabase';
import { getMyBusinessPage, saveBusinessPage, validSlug } from '../lib/businessPage';

/**
 * "Claim your shop": a visitor picks their page address (stampfix.app/v/<address>) on the website.
 * We remember it in this browser, and when their shop is created at sign-up, the Business page gets
 * that address (if it is still free; otherwise the usual address from the shop name stays).
 */
const KEY = 'sf_claim';
const MAX_AGE = 14 * 864e5;

/** Turns what someone types ("Café Lüneburg!") into an address ("cafe-lueneburg"). */
export function toAddress(input: string): string {
  return input.toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/&/g, '-and-')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/-+/g, '-').replace(/^-/, '')
    .slice(0, 40);
}
/** The address without a dash at the end (people type "cafe-" on the way to "cafe-luna"). */
export const finishAddress = (a: string) => a.replace(/-+$/, '');

export type AddressState = 'free' | 'taken' | 'error';

/** Is this address still free? Uses the same public lookup a guest's phone uses to open a page. */
export async function addressFree(address: string): Promise<AddressState> {
  const { data, error } = await supabase.rpc('business_page', { p_slug: address });
  if (error) return 'error';
  return data ? 'taken' : 'free';
}

export function rememberClaim(address: string) {
  try { localStorage.setItem(KEY, JSON.stringify({ slug: address, at: Date.now() })); } catch { /* fine without */ }
}
export function claimedAddress(): string | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as { slug?: unknown; at?: unknown };
    if (typeof v.slug !== 'string' || typeof v.at !== 'number' || Date.now() - v.at > MAX_AGE || !validSlug(v.slug)) {
      localStorage.removeItem(KEY);
      return null;
    }
    return v.slug;
  } catch { return null; }
}
export function forgetClaim() {
  try { localStorage.removeItem(KEY); } catch { /* fine */ }
}

/**
 * Right after sign-up made the shop: give its Business page the claimed address.
 * Never throws; if the address was taken in the meantime, the page keeps its usual address.
 */
export async function applyClaim(campaignId: string): Promise<void> {
  const slug = claimedAddress();
  if (!slug) return;
  try {
    const page = await getMyBusinessPage(campaignId); // makes the page, with the usual address
    if (page.slug !== slug) await saveBusinessPage(campaignId, slug, page.about);
  } catch { /* keep the usual address */ }
  forgetClaim();
}
