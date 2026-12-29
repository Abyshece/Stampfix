// "Continue with Google" for shops (sign-up step 1 and log in) and for guests
// joining a shop's stamp card. Google sends the person back to Stampfix signed
// in; the intent saved here says which second step to show them.

import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { SIGNUP_PREVIEW } from './signupPreview';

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
  if (SIGNUP_PREVIEW) throw new Error('Google sign-in is not part of this preview. Use an email instead.');
  saveIntent(intent);
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}${returnPath}`,
      queryParams: { prompt: 'select_account' },
    },
  });
  if (error) { clearGoogleIntent(); throw error; }
}

function saveIntent(intent: GoogleIntent): void {
  try { localStorage.setItem(KEY, JSON.stringify({ ...intent, at: Date.now() })); } catch { /* ignore */ }
}

/** The OAuth client id for Google's own button (VITE_GOOGLE_CLIENT_ID, public). */
export function googleClientId(): string | null {
  const id = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim();
  return id ? id : null;
}

/** Signs in on the page with the ID token from Google's button. */
export async function signInWithGoogleCredential(intent: GoogleIntent, idToken: string, nonce: string): Promise<void> {
  saveIntent(intent);
  const { error } = await supabase.auth.signInWithIdToken({ provider: 'google', token: idToken, nonce });
  if (error) { clearGoogleIntent(); throw error; }
}

/** A random nonce for Supabase, and its SHA-256 (hex) for Google. */
export async function makeNonce(): Promise<{ nonce: string; hashed: string }> {
  const nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(nonce));
  const hashed = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
  return { nonce, hashed };
}

// Google Identity Services. Loaded only where a Google button is shown.
interface GoogleIdentity {
  initialize: (config: Record<string, unknown>) => void;
  renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void;
  prompt: () => void;
  cancel: () => void;
}
let gisPromise: Promise<GoogleIdentity> | null = null;
export function loadGoogleIdentity(): Promise<GoogleIdentity> {
  const ready = () => (window as unknown as { google?: { accounts?: { id?: GoogleIdentity } } }).google?.accounts?.id;
  if (!gisPromise) {
    gisPromise = new Promise<GoogleIdentity>((resolve, reject) => {
      if (ready()) { resolve(ready()!); return; }
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true;
      const timer = setTimeout(() => reject(new Error('timeout')), 8000);
      s.onload = () => { clearTimeout(timer); const g = ready(); if (g) resolve(g); else reject(new Error('no gis')); };
      s.onerror = () => { clearTimeout(timer); reject(new Error('load failed')); };
      document.head.appendChild(s);
    }).catch((e) => { gisPromise = null; throw e; });
  }
  return gisPromise;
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
