import { createClient } from '@supabase/supabase-js';
import { PREVIEW_URL, SIGNUP_PREVIEW } from './signupPreview';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

if (!url || !anonKey) {
  // Surface a clear error in the console rather than a cryptic auth failure later.
  // eslint-disable-next-line no-console
  console.error(
    'Missing Supabase environment variables. ' +
      'Copy .env.example to .env.local and fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
  );
}

export const supabase = createClient(SIGNUP_PREVIEW ? PREVIEW_URL : url ?? 'http://localhost', SIGNUP_PREVIEW ? 'preview' : anonKey ?? 'placeholder', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export const isSupabaseConfigured = Boolean(url && anonKey);
