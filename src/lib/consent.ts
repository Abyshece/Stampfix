import { supabase } from './supabase';

export type ConsentDoc =
  | 'terms'
  | 'cardholder_terms'
  | 'privacy'
  | 'dpa'
  | 'withdrawal_waiver'
  | 'marketing_consent';

/**
 * Append an immutable consent record to `legal_consents` via the `log_consent`
 * RPC. The RPC captures the client IP + user-agent server-side (from request
 * headers) and bypasses RLS (SECURITY DEFINER), so the client only supplies the
 * metadata. Fire-and-forget: never blocks the UX, and a failure is swallowed so
 * it can never break signup.
 */
export async function logConsent(opts: {
  subjectType: 'merchant' | 'cardholder';
  document: ConsentDoc;
  version: string;
  userId?: string | null;
  cardId?: string | null;
  granted?: boolean;
  locale?: string | null;
}): Promise<void> {
  try {
    await supabase.rpc('log_consent', {
      p_subject_type: opts.subjectType,
      p_document: opts.document,
      p_version: opts.version,
      p_user_id: opts.userId ?? null,
      p_card_id: opts.cardId ?? null,
      p_granted: opts.granted ?? true,
      p_locale: opts.locale ?? (typeof navigator !== 'undefined' ? navigator.language : null),
    });
  } catch (e) {
    console.warn('[consent] log failed (non-blocking):', e);
  }
}

/** Current document versions — bump these when the wording changes. */
export const CONSENT_VERSIONS = {
  // v2.2: the free plan covers 5 Cardholders (was 10).
  // v2.3: Business page content (stories, Wi-Fi details, guest feedback).
  // v2.4: the free plan covers 50 Cardholders (was 5).
  // v2.6: Stripe's company Link sells the paid plans and handles the tax.
  terms: 'ToS_v2.6_2027-01',
  // v3 (both) and DPA v2: adults only in India, India's data law (DPDP Act).
  cardholder_terms: 'CardholderTerms_v3_2027-01',
  privacy: 'Privacy_v3_2027-01',
  // DPA v3: data of customers in India is kept one year after deletion.
  dpa: 'DPA_v3_2027-01',
  // The notice customers in India agree to (IndiaNotice.tsx), logged as 'privacy'. Keep the
  // "IndiaNotice" start: the database knows customers in India by it. v2: kept one year.
  india_notice: 'IndiaNotice_v2_2027-01',
  // v2: covers offers by email AND as wallet-card notifications (v1 named emails only).
  marketing: 'MarketingConsent_v2_2026-11',
} as const;
