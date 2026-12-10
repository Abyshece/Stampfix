// Signup drop-offs (Admin > Signup drop-offs): records how far each signup got.
// 1 = email + password entered, 2 = business details sent, 3 = account created.
// Only the email, the step and an error message are sent, never the password.

import { supabase } from './supabase';

const KEY = 'sf_signup_attempt';
export type SignupStep = 1 | 2 | 3;

function attemptId(): string {
  try {
    const known = sessionStorage.getItem(KEY);
    if (known) return known;
    const id = crypto.randomUUID();
    sessionStorage.setItem(KEY, id);
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

/** Fire and forget: a failure here must never block signup. */
export function trackSignup(step: SignupStep, email: string, error?: string | null, lang?: string | null): void {
  supabase.rpc('signup_track', {
    p_id: attemptId(), p_email: email, p_step: step, p_error: error ?? null, p_lang: lang ?? null,
  }).then(() => {
    if (step === 3) { try { sessionStorage.removeItem(KEY); } catch { /* ignore */ } }
  }, () => {});
}

export interface SignupAttempt {
  email: string;
  step: SignupStep;
  last_error: string | null;
  lang: string | null;
  created_at: string;
  updated_at: string;
  attempts: number;
  business_name: string | null;
  merchant_code: string | null;
  email_confirmed_at: string | null;
  last_login_at: string | null;
}

export async function adminListSignupAttempts(days = 90): Promise<SignupAttempt[]> {
  const { data, error } = await supabase.rpc('admin_signup_attempts', { p_days: days });
  if (error) throw error;
  return (data ?? []) as SignupAttempt[];
}
