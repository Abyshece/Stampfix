// "See the onboarding as a new shop" (founders only, on the Home tab): the real
// dashboard with its setup steps, as a shop sees it right after signing up, in a
// frame, with a made-up database that is gone when it closes.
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

export const PREVIEW_SHOP = 'Bella Bakery';
/** The new shop's account. */
export const PREVIEW_USER = {
  id: '00000000-0000-4000-8000-000000000001', aud: 'authenticated', role: 'authenticated', email: 'new@example.com', email_confirmed_at: new Date().toISOString(), created_at: new Date().toISOString(),
  app_metadata: { provider: 'email', providers: ['email'] }, user_metadata: { role: 'merchant' }, identities: [],
};
export const previewSession = () => ({
  access_token: 'preview.preview.preview', refresh_token: 'preview', token_type: 'bearer', expires_in: 86400, expires_at: Math.floor(Date.now() / 1000) + 86400, user: PREVIEW_USER,
});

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
  // Just signed up: signed in, and the shop's details waiting for the dashboard (see MerchantOnboarding).
  window.localStorage.setItem('sb-preview-auth-token', JSON.stringify(previewSession()));
  window.sessionStorage.setItem('pending_campaign', JSON.stringify({
    busName: PREVIEW_SHOP, offerTitle: 'Buy 6, get 1 free', maxStamps: 6, selectedColor: '#37352F', selectedIcon: '☕️', primaryLocationName: PREVIEW_SHOP,
  }));

  const realUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const req = new Request(input, init);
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
