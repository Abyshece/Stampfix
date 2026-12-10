import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { startGoogleSignIn, signInWithGoogleCredential, loadGoogleIdentity, googleClientId, type GoogleIntent } from '../lib/googleAuth';

interface GoogleButtonProps {
  /** Which second step to show once signed in (see lib/googleAuth). */
  intent: GoogleIntent;
  /** Where the redirect fallback brings the person back to, e.g. '/?signup=1'. */
  returnPath: string;
  onError: (message: string) => void;
  /** Signed in without leaving the page (Google's own button). */
  onSignedIn?: () => void;
  className?: string;
  /** Rounded ends, to sit next to pill-shaped buttons. */
  pill?: boolean;
}

/**
 * "Continue with Google".
 *
 * With VITE_GOOGLE_CLIENT_ID set, this is Google's own button: its popup runs
 * on stampfix.app, so Google shows stampfix.app (not the Supabase address),
 * and the person is signed in without leaving the page. Without it, or if
 * Google's script can't load, it falls back to the redirect sign-in.
 */
export function GoogleButton({ intent, returnPath, onError, onSignedIn, className = '', pill }: GoogleButtonProps) {
  const { t, i18n } = useTranslation();
  const box = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<'google' | 'redirect'>(googleClientId() ? 'google' : 'redirect');
  const [busy, setBusy] = useState(false);
  // The latest props, for Google's callback (set up once per mount).
  const latest = useRef({ intent, onError, onSignedIn, t });
  latest.current = { intent, onError, onSignedIn, t };

  useEffect(() => {
    if (mode !== 'google') return;
    let alive = true;
    loadGoogleIdentity()
      .then(async (gis) => {
        if (!alive || !box.current) return;
        const { nonce, hashed } = await makeNonce();
        if (!alive || !box.current) return;
        gis.initialize({
          client_id: googleClientId()!,
          nonce: hashed,
          ux_mode: 'popup',
          context: 'signin',
          callback: async (res: { credential?: string }) => {
            const l = latest.current;
            if (!res.credential) return;
            setBusy(true);
            try {
              await signInWithGoogleCredential(l.intent, res.credential, nonce);
              l.onSignedIn?.();
            } catch (e) {
              l.onError(e instanceof Error ? e.message : l.t('auth.googleFailed', { defaultValue: 'Google sign-in failed. Please try again or use your email.' }));
            } finally {
              if (alive) setBusy(false);
            }
          },
        });
        const width = Math.min(400, Math.max(200, Math.round(box.current.getBoundingClientRect().width)));
        gis.renderButton(box.current, {
          type: 'standard', theme: 'outline', size: 'large', text: 'continue_with',
          shape: pill ? 'pill' : 'rectangular', logo_alignment: 'center', width, locale: i18n.language,
        });
      })
      .catch(() => { if (alive) setMode('redirect'); });
    return () => { alive = false; };
  }, [mode, pill, i18n.language]);

  if (mode === 'google') {
    return (
      <div className={`relative w-full min-h-[44px] flex justify-center ${className}`} data-google-signin="gis">
        <div ref={box} className="w-full flex justify-center" />
        {busy && <div className="absolute inset-0 bg-white/70 flex items-center justify-center"><Loader2 className="w-4 h-4 animate-spin" /></div>}
      </div>
    );
  }

  const redirect = async () => {
    setBusy(true);
    try {
      await startGoogleSignIn(intent, returnPath);
    } catch (e) {
      onError(e instanceof Error ? e.message : t('auth.googleFailed', { defaultValue: 'Google sign-in failed. Please try again or use your email.' }));
      setBusy(false);
    }
  };
  return (
    <button
      type="button"
      onClick={redirect}
      disabled={busy}
      data-google-signin
      className={`w-full bg-white text-[#1F1F1F] border border-[#747775] ${pill ? 'rounded-full py-3' : 'rounded-md py-2.5'} px-4 font-medium text-sm hover:bg-[#F8F9FA] transition disabled:opacity-60 flex items-center justify-center gap-3 ${className}`}
    >
      {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : (
        <svg viewBox="0 0 48 48" className="w-[18px] h-[18px]" aria-hidden="true">
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
          <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
        </svg>
      )}
      <span>{t('auth.google', { defaultValue: 'Continue with Google' })}</span>
    </button>
  );
}

/** A random nonce for Supabase, and its SHA-256 (hex) for Google. */
async function makeNonce(): Promise<{ nonce: string; hashed: string }> {
  const nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(nonce));
  const hashed = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
  return { nonce, hashed };
}

/** The thin "or" line between the Google button and the email form. */
export function OrDivider() {
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-3 text-[11px] uppercase tracking-widest text-gray-400" aria-hidden="true">
      <span className="h-px flex-1 bg-gray-200" />{t('auth.or', { defaultValue: 'or' })}<span className="h-px flex-1 bg-gray-200" />
    </div>
  );
}
