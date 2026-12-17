import { supabase } from './supabase';

// Partner program. Partners (POS installers, web designers, accountants,
// roasters...) share stampfix.app/p/CODE; a shop that signs up through it is
// recorded as theirs, and they earn a share of what the shop pays (see the
// partners migration). Separate from shop referrals in ./referrals.

const KEY = 'stampfix_partner';
const KEEP_DAYS = 90;
const CODE_RE = /^[A-Z0-9]{4,16}$/;

/** The default terms. Each partner's own rate is in the database. */
export const PARTNER_PCT = 30;

const cleanCode = (raw: string | null | undefined): string | null => {
  const c = (raw ?? '').trim().toUpperCase();
  return CODE_RE.test(c) ? c : null;
};

/**
 * Reads a partner code from /p/CODE or ?partner=CODE, remembers it for 90
 * days on this device and tidies the address bar (/p/CODE goes to the home
 * page). Call once, before the app reads the URL.
 */
export function capturePartnerFromUrl(): void {
  try {
    const path = window.location.pathname.match(/^\/p\/([A-Za-z0-9]{4,16})\/?$/);
    const params = new URLSearchParams(window.location.search);
    const code = cleanCode(path?.[1] ?? params.get('partner'));
    if (code) localStorage.setItem(KEY, JSON.stringify({ code, at: Date.now() }));
    if (path) {
      window.history.replaceState({}, '', '/');
    } else if (params.has('partner')) {
      params.delete('partner');
      const q = params.toString();
      window.history.replaceState({}, '', window.location.pathname + (q ? `?${q}` : '') + window.location.hash);
    }
  } catch { /* private mode or no storage: the link simply doesn't count */ }
}

/** The remembered code, if it's from the last 90 days. */
export function storedPartnerCode(): string | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { code?: string; at?: number } | null;
    if (!v || typeof v.at !== 'number' || Date.now() - v.at > KEEP_DAYS * 86_400_000) return null;
    return cleanCode(v.code);
  } catch { return null; }
}

export function forgetPartnerCode(): void {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}

export const partnerLink = (code: string) => `https://stampfix.app/p/${code}`;

// ---- Applying ------------------------------------------------------------------------

export type PartnerKind = 'pos' | 'web' | 'accounting' | 'roaster' | 'supplier' | 'agency' | 'other';
export const PARTNER_KINDS: PartnerKind[] = ['pos', 'web', 'accounting', 'roaster', 'supplier', 'agency', 'other'];

export interface PartnerApplicationInput {
  name: string; email: string; company: string; kind: PartnerKind; country: string; city: string;
  website: string; shops: string; message: string; lang: string;
}

export async function applyAsPartner(a: PartnerApplicationInput): Promise<void> {
  const { error } = await supabase.rpc('partner_apply', {
    p_name: a.name, p_email: a.email, p_company: a.company, p_kind: a.kind, p_country: a.country, p_city: a.city,
    p_website: a.website, p_shops: a.shops, p_message: a.message, p_lang: a.lang,
  });
  if (error) throw new Error(error.message);
}

// ---- Admin ---------------------------------------------------------------------------

export interface PartnerApplication {
  id: string; name: string; email: string; company: string | null; kind: PartnerKind; country: string | null;
  city: string | null; website: string | null; shops: string | null; message: string | null; lang: string | null;
  status: 'new' | 'approved' | 'rejected'; partner_id: string | null; created_at: string;
}
export interface PartnerShop {
  id: string; status: 'active' | 'flagged' | 'rejected'; reason: string | null; source: 'link' | 'admin';
  created_at: string; first_paid_at: string | null; merchant_id: string | null; name: string | null; email: string | null;
  merchant_code: string | null; plan: string | null; earned: Record<string, number>;
}
export interface Partner {
  id: string; code: string; name: string; email: string; company: string | null; kind: PartnerKind; country: string | null;
  commission_pct: number; commission_months: number | null; payout_details: string | null; notes: string | null;
  status: 'active' | 'ended'; created_at: string; shops: PartnerShop[];
  balances: Record<string, { ready: number; held: number; paid: number }>;
  payouts: Array<{ id: string; currency: string; amount_cents: number; method: string | null; reference: string | null; paid_at: string }>;
}
export interface PartnersOverview { applications: PartnerApplication[]; partners: Partner[] }

export async function adminPartnersOverview(): Promise<PartnersOverview> {
  const { data, error } = await supabase.rpc('admin_partners_overview');
  if (error) throw new Error(error.message);
  return data as PartnersOverview;
}

export interface PartnerDraft {
  id: string | null; code: string; name: string; email: string; company: string; kind: PartnerKind; country: string;
  commission_pct: number; commission_months: number | null; payout_details: string; notes: string; status: 'active' | 'ended';
  application: string | null;
}
export async function adminSavePartner(p: PartnerDraft): Promise<string> {
  const { data, error } = await supabase.rpc('admin_partner_save', {
    p_id: p.id, p_code: p.code, p_name: p.name, p_email: p.email, p_company: p.company, p_kind: p.kind, p_country: p.country,
    p_commission_pct: p.commission_pct, p_commission_months: p.commission_months, p_payout_details: p.payout_details,
    p_notes: p.notes, p_status: p.status, p_application: p.application,
  });
  if (error) throw new Error(error.message);
  return data as string;
}
export async function adminRejectPartnerApplication(id: string): Promise<void> {
  const { error } = await supabase.rpc('admin_partner_application_reject', { p_id: id });
  if (error) throw new Error(error.message);
}
export async function adminLinkPartnerShop(partner: string, email: string): Promise<void> {
  const { error } = await supabase.rpc('admin_partner_link', { p_partner: partner, p_email: email });
  if (error) throw new Error(error.message);
}
export async function adminSetPartnerShop(id: string, status: 'active' | 'rejected', reason?: string): Promise<void> {
  const { error } = await supabase.rpc('admin_partner_referral_set', { p_id: id, p_status: status, p_reason: reason ?? null });
  if (error) throw new Error(error.message);
}
export async function adminPartnerPayout(partner: string, currency: string, method: string, reference: string): Promise<number> {
  const { data, error } = await supabase.rpc('admin_partner_payout', { p_partner: partner, p_currency: currency, p_method: method, p_reference: reference });
  if (error) throw new Error(error.message);
  return (data as { amount_cents: number }).amount_cents;
}
