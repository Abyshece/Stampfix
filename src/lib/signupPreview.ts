// "See sign-up as a new shop" (founders only, on the Home tab): the real sign-up
// and dashboard, in a frame, with a made-up database that is gone when it closes.
// This file must load before everything else in that frame (first in index.tsx).
//
// Nothing in the frame can reach the real shop or database:
//  - Supabase points at an address that doesn't exist (lib/supabase.ts), and
//    its calls are answered by signupPreviewServer.ts. A call nobody answers fails.
//  - The browser's storage is replaced by an empty one, so the real sign-in and
//    settings on this device are neither read nor changed.

export const PREVIEW_FRAME = 'stampfix-signup-preview';
/** Sent to the page around the frame when something would open a new tab. */
export const PREVIEW_NEW_TAB = 'stampfix-preview-new-tab';
export const PREVIEW_URL = 'https://preview.invalid';
/** True inside that frame. The name stays when the frame moves to another page. */
export const SIGNUP_PREVIEW = window.top !== window && window.name === PREVIEW_FRAME;

/** Photos added in the preview, by their path in the shop's folder. */
export const previewPhotos = new Map<string, string>();

function emptyStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() { return m.size; },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => m.get(String(k)) ?? null,
    setItem: (k, v) => { m.set(String(k), String(v)); },
    removeItem: (k) => { m.delete(String(k)); },
    clear: () => m.clear(),
  };
}

if (SIGNUP_PREVIEW) {
  const lang = window.localStorage.getItem('lang');
  Object.defineProperty(window, 'localStorage', { value: emptyStorage() });
  Object.defineProperty(window, 'sessionStorage', { value: emptyStorage() });
  if (lang) window.localStorage.setItem('lang', lang);

  const realUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const realKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  const realFetch = window.fetch.bind(window);
  // Two public facts a new shop sees on the sign-up form, read from the real site.
  const ask = (path: string, init?: RequestInit) => realFetch(`${realUrl}${path}`, { ...init, headers: { apikey: realKey ?? '', 'content-type': 'application/json' } });
  window.fetch = async (input, init) => {
    const req = new Request(input, init);
    if (realUrl && req.url === `${realUrl}/auth/v1/settings`) return ask('/auth/v1/settings');
    if (realUrl && req.url === `${PREVIEW_URL}/rest/v1/rpc/founding_offer_status`) return ask('/rest/v1/rpc/founding_offer_status', { method: 'POST', body: '{}' });
    if (realUrl && req.url.startsWith(realUrl)) throw new TypeError('Not in the sign-up preview');
    if (!req.url.startsWith(PREVIEW_URL)) return realFetch(input, init);
    return (await import('./signupPreviewServer')).answer(req);
  };

  // The shop's public page and the like don't exist: say so instead of opening a "not found" tab.
  const realOpen = window.open.bind(window);
  window.open = (url, ...rest) => {
    if (!url) return realOpen(url, ...rest); // an empty window to print from
    window.parent.postMessage(PREVIEW_NEW_TAB, window.location.origin);
    return null;
  };
}
