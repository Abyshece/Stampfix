// Business page visits and button taps, for the shop's Insights.
//
// Plain counts only: the page tells the server "opened" or "this button
// was tapped" and the server adds 1 to that hour's total. Nothing about the
// guest is sent or kept (no cookie, no device id, nothing in storage), so
// this needs no consent. Each button counts once per visit. Sent with
// keepalive so a tap that leaves the page still arrives; any failure is
// ignored (it is statistics only, and must never get in a guest's way).

const SUPA_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPA_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const PAGE_TAP_KINDS = [
  'join', 'stamp', 'menu', 'review', 'wifi', 'feedback', 'game', 'story',
  'website', 'order_online', 'delivery', 'instagram', 'facebook', 'tiktok', 'linkedin',
] as const;
export type PageTapKind = typeof PAGE_TAP_KINDS[number];
export type PageEventKind = 'view' | PageTapKind;

export function trackPageEvent(campaignId: string, kind: PageEventKind): void {
  if (!SUPA_URL || !SUPA_KEY || !campaignId) return;
  try {
    void fetch(`${SUPA_URL}/rest/v1/rpc/track_page_event`, {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json', apikey: SUPA_KEY, Authorization: `Bearer ${SUPA_KEY}` },
      body: JSON.stringify({ p_campaign: campaignId, p_kind: kind }),
    }).catch(() => { /* statistics only */ });
  } catch { /* statistics only */ }
}

/** The page's links, by their key in Links & socials, to what they count as. */
const LINK_KIND: Record<string, PageTapKind> = {
  googleReview: 'review', website: 'website', order: 'order_online', delivery: 'delivery',
  instagram: 'instagram', facebook: 'facebook', tiktok: 'tiktok', linkedin: 'linkedin',
};
const TILE_KIND: Record<string, PageTapKind> = { review: 'review', wifi: 'wifi', feedback: 'feedback', game: 'game' };

/** Which button a click on the guest page was on, or null for anything else. */
export function pageTapKind(target: EventTarget | null): PageTapKind | null {
  const el = target instanceof Element ? target : null;
  if (!el) return null;
  const hit = el.closest('[data-page-join],[data-page-stamp],[data-page-order],[data-page-tile],[data-page-link],[data-story-bubble]');
  if (!hit) return null;
  if (hit.hasAttribute('data-page-join')) return 'join';
  if (hit.hasAttribute('data-page-stamp')) return 'stamp';
  if (hit.hasAttribute('data-page-order')) return 'menu';
  if (hit.hasAttribute('data-story-bubble')) return 'story';
  const tile = hit.getAttribute('data-page-tile');
  if (tile !== null) return TILE_KIND[tile] ?? null;
  const link = hit.getAttribute('data-page-link');
  if (link !== null) return LINK_KIND[link] ?? null;
  return null;
}
