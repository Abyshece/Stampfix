import { useEffect } from 'react';
import { useAuth } from '../lib/auth';
import { googleClientId, loadGoogleIdentity, makeNonce, signInWithGoogleCredential, useGoogleEnabled } from '../lib/googleAuth';

/**
 * Google One Tap: the small "Continue as <name>" card Google shows in the
 * corner for someone already signed in to Google in their browser. One tap
 * makes a shop account; a new shop then finishes in "One last step" on the
 * home page, an existing shop lands in its dashboard (both handled in App via
 * the merchant intent).
 *
 * Shown on the home page and the marketing pages, only to visitors who are not
 * signed in, and only once Google sign-in is fully set up (VITE_GOOGLE_CLIENT_ID
 * and Google switched on in Supabase). Google itself decides whether to show it
 * (signed in to Google, not recently dismissed) and backs off after a close.
 */
export function GoogleOneTap() {
  const { user, loading } = useAuth();
  const enabled = useGoogleEnabled();
  const show = enabled && !loading && !user && googleClientId() !== null && window.top === window;

  useEffect(() => {
    if (!show) return;
    let alive = true;
    let gis: Awaited<ReturnType<typeof loadGoogleIdentity>> | null = null;
    (async () => {
      try {
        gis = await loadGoogleIdentity();
        const { nonce, hashed } = await makeNonce();
        if (!alive) return;
        gis.initialize({
          client_id: googleClientId()!,
          nonce: hashed,
          context: 'signup',
          auto_select: false,
          cancel_on_tap_outside: false,
          itp_support: true,
          use_fedcm_for_prompt: true,
          callback: async (res: { credential?: string }) => {
            if (!res.credential) return;
            try {
              await signInWithGoogleCredential({ kind: 'merchant' }, res.credential, nonce);
              // The home page moves on by itself; other pages hand over to it.
              if (window.location.pathname !== '/') window.location.assign('/');
            } catch (e) {
              console.warn('[one-tap] sign-in failed:', e);
            }
          },
        });
        gis.prompt();
      } catch {
        // Google's script blocked or offline: the normal sign-up still works.
      }
    })();
    return () => { alive = false; gis?.cancel(); };
  }, [show]);

  return null;
}
