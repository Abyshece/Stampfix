// "Continue with Google" for shops (sign-up step 1 and log in) and for guests
// joining a shop's stamp card. Google sends the person back to Stampfix signed
// in; the intent saved here says which second step to show them.

import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from './supabase';

export type GoogleIntent =
  | { kind: 'merchant' }
  | { kind: 'customer'; campaignId: string; locationId?: string | null }
  | { kind: 'mycard' };

const KEY = 'sf_google_intent';
const MAX_AGE_MS = 60 * 60 * 1000; // a sign-in round trip never takes an hour

export function readGoogleIntent(): GoogleIntent | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as GoogleIntent & { at?: number };
    if (!v.at || Date.now() - v.at > MAX_AGE_MS) { localStorage.removeItem(KEY); return null; }
    return v;
  } catch {
    return null;
  }
}

export function clearGoogleIntent(): void {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}

/** Leaves for Google's sign-in page; Google sends the person back to `returnPath`. */
export async function startGoogleSignIn(intent: GoogleIntent, returnPath: string): Promise<void> {
  try { localStorage.setItem(KEY, JSON.stringify({ ...intent, at: Date.now() })); } catch { /* ignore */ }
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}${returnPath}`,
      queryParams: { prompt: 'select_account' },
    },
  });
  if (error) { clearGoogleIntent(); throw error; }
}

/** Signed in with a Google account (directly, or linked to an email account). */
export function isGoogleUser(user: User | null | undefined): boolean {
  if (!user) return false;
  if (user.identities?.some((i) => i.provider === 'google')) return true;
  const providers = (user.app_metadata as { providers?: unknown } | undefined)?.providers;
  return Array.isArray(providers) && providers.includes('google');
}

/** First name and surname from the Google profile, for prefilling. */
export function googleName(user: User | null | undefined): { firstName: string; surname: string } {
  const m = (user?.user_metadata ?? {}) as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
  const given = str(m.given_name);
  const family = str(m.family_name);
  if (given) return { firstName: given, surname: family };
  const full = str(m.full_name) || str(m.name);
  if (!full) return { firstName: '', surname: '' };
  const i = full.indexOf(' ');
  return i < 0 ? { firstName: full, surname: '' } : { firstName: full.slice(0, i), surname: full.slice(i + 1).trim() };
}

// The Google buttons only show once Google sign-in is switched on in Supabase
// (Authentication > Providers), so the site never offers a button that fails.
let enabledPromise: Promise<boolean> | null = null;
function fetchGoogleEnabled(): Promise<boolean> {
  if (!enabledPromise) {
    const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
    const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
    enabledPromise = !url || !key
      ? Promise.resolve(false)
      : fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } })
        .then((r) => (r.ok ? r.json() : null))
        .then((s: { external?: { google?: boolean } } | null) => s?.external?.google === true)
        .catch(() => false);
  }
  return enabledPromise;
}

export function useGoogleEnabled(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let alive = true;
    fetchGoogleEnabled().then((v) => { if (alive) setOn(v); });
    return () => { alive = false; };
  }, []);
  return on;
}
