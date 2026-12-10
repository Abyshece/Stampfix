// Admin > Finances: cost items, plan inputs and the maths behind the page.
// Everything is shown in Canadian dollars (the company is in BC).

import { supabase } from './supabase';

export type Payer = 'Abhishek' | 'Mohit' | 'Split' | 'Company' | 'Unassigned';
export type Billing = 'monthly' | 'yearly' | 'one_time' | 'usage';
export type Currency = 'CAD' | 'USD' | 'EUR';

export interface CostItem {
  id: string;
  name: string;
  vendor: string | null;
  category: string;
  plan: string | null;
  paid_by: Payer;
  billing: Billing;
  amount: number;
  currency: Currency;
  start_month: string; // YYYY-MM-DD: date of the first payment (its day is the billing day)
  end_month: string | null;
  status: 'verified' | 'estimate';
  notes: string | null;
  url: string | null;
  sort: number;
}

export interface FinanceSettings {
  usd_cad: number;
  eur_cad: number;
  fx_date: string;
  price: number;          // Pro price per month, CAD
  promo_price: number;    // promo price per month, CAD
  promo_months: number;
  stripe_pct: number;
  stripe_fixed: number;   // CAD per payment
  var_cost: number;       // CAD per paying customer per month (email, database, wallet)
  churn_pct: number;      // % of paying customers who cancel each month
  new_per_month: number;  // new paying customers per month in the plan
  promo_share_pct: number; // % of new customers who join on the promo code
  revenue_to_date: number; // CAD received from shops so far (Stripe balance + payouts)
}

export const DEFAULT_SETTINGS: FinanceSettings = {
  usd_cad: 1.4288, eur_cad: 1.5536, fx_date: '2026-12-09',
  price: 29.99, promo_price: 4.99, promo_months: 3,
  stripe_pct: 2.9, stripe_fixed: 0.3,
  var_cost: 0.5, churn_pct: 4, new_per_month: 3, promo_share_pct: 100, revenue_to_date: 0,
};

export interface FinanceData {
  costs: CostItem[];
  settings: FinanceSettings;
  paying_customers: number;
  pro_merchants: number;
  all_merchants: number;
}

export async function loadFinances(): Promise<FinanceData> {
  const { data, error } = await supabase.rpc('admin_finance_get');
  if (error) throw error;
  const d = data as Omit<FinanceData, 'settings'> & { settings: Partial<FinanceSettings> };
  return {
    ...d,
    costs: d.costs.map((c) => ({ ...c, amount: Number(c.amount) })),
    settings: { ...DEFAULT_SETTINGS, ...d.settings },
  };
}

export async function saveCost(c: Partial<CostItem>): Promise<void> {
  const { error } = await supabase.rpc('admin_finance_save_cost', { p: c });
  if (error) throw error;
}

export async function deleteCost(id: string): Promise<void> {
  const { error } = await supabase.rpc('admin_finance_delete_cost', { p_id: id });
  if (error) throw error;
}

export async function saveSettings(s: FinanceSettings): Promise<void> {
  const { error } = await supabase.rpc('admin_finance_save_settings', { p: s });
  if (error) throw error;
}

// ---------------------------------------------------------------- months

/** Month index: years * 12 + month (0-based), so months can be compared and counted. */
export const monthIndex = (iso: string) => Number(iso.slice(0, 4)) * 12 + Number(iso.slice(5, 7)) - 1;
export const monthIso = (idx: number) => `${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, '0')}-01`;
export const monthLabel = (idx: number, long = false) =>
  new Date(Date.UTC(Math.floor(idx / 12), idx % 12, 1)).toLocaleString('en-CA', { month: long ? 'long' : 'short', year: 'numeric', timeZone: 'UTC' });
export const currentMonthIndex = () => { const d = new Date(); return d.getFullYear() * 12 + d.getMonth(); };

export const toCad = (amount: number, currency: Currency, s: FinanceSettings) =>
  currency === 'USD' ? amount * s.usd_cad : currency === 'EUR' ? amount * s.eur_cad : amount;

/** What this item costs in a given month, in CAD (0 if nothing is paid that month).
 *  In the current month a payment only counts once its billing day has passed. */
export function chargeIn(c: CostItem, m: number, s: FinanceSettings): number {
  const start = monthIndex(c.start_month);
  if (m < start || (c.end_month && m > monthIndex(c.end_month))) return 0;
  if (m === currentMonthIndex() && new Date().getDate() < Number(c.start_month.slice(8, 10) || 1)) return 0;
  const cad = toCad(c.amount, c.currency, s);
  if (c.billing === 'one_time') return m === start ? cad : 0;
  if (c.billing === 'yearly') return (m - start) % 12 === 0 ? cad : 0;
  return cad;
}

/** Spread monthly cost in CAD right now (yearly / 12, one-off costs not counted). */
export function monthlyEquivalent(c: CostItem, m: number, s: FinanceSettings): number {
  const start = monthIndex(c.start_month);
  if (m < start || (c.end_month && m > monthIndex(c.end_month))) return 0;
  const cad = toCad(c.amount, c.currency, s);
  if (c.billing === 'one_time') return 0;
  if (c.billing === 'yearly') return cad / 12;
  return cad;
}

/** Everything paid for this item up to and including month `upTo`. */
export function spentTo(c: CostItem, upTo: number, s: FinanceSettings): number {
  let total = 0;
  for (let m = monthIndex(c.start_month); m <= upTo; m++) total += chargeIn(c, m, s);
  return total;
}

/** How a CAD amount is shared between the founders. */
export function shareOf(payer: Payer, cad: number): Record<'Abhishek' | 'Mohit' | 'Company' | 'Unassigned', number> {
  const z = { Abhishek: 0, Mohit: 0, Company: 0, Unassigned: 0 };
  if (payer === 'Split') { z.Abhishek = cad / 2; z.Mohit = cad / 2; } else z[payer] += cad;
  return z;
}

// ---------------------------------------------------------------- unit economics

export function perCustomer(price: number, s: FinanceSettings) {
  const fee = price > 0 ? price * (s.stripe_pct / 100) + s.stripe_fixed : 0;
  const net = price - fee;
  const contribution = net - s.var_cost;
  return { price, fee, net, contribution, margin: price > 0 ? contribution / price : 0 };
}

export interface PlanMonth {
  m: number;
  customers: number;
  onPromo: number;
  revenue: number;
  stripeFees: number;
  varCosts: number;
  fixedCosts: number;
  net: number;
  cumulative: number;
}

/**
 * Month-by-month plan from next month: each month `new_per_month` paying
 * customers join (a share of them on the promo price for `promo_months`),
 * `churn_pct` of everyone cancels, and every cost item keeps billing as entered.
 * `cumulative` starts from minus everything spent so far.
 */
export function buildPlan(costs: CostItem[], s: FinanceSettings, payingNow: number, months: number, spentSoFar: number): PlanMonth[] {
  const now = currentMonthIndex();
  const keep = 1 - s.churn_pct / 100;
  // cohorts[i] = customers still paying from the group that joined in plan month i (-1 = today's customers)
  const cohorts: { start: number; size: number }[] = [{ start: -999, size: payingNow }];
  const out: PlanMonth[] = [];
  let cumulative = -spentSoFar;
  for (let i = 0; i < months; i++) {
    const m = now + 1 + i;
    for (const c of cohorts) c.size *= keep;
    cohorts.push({ start: i, size: s.new_per_month });
    let revenue = 0, fees = 0, customers = 0, onPromo = 0;
    for (const c of cohorts) {
      const promo = i - c.start < s.promo_months ? c.size * (s.promo_share_pct / 100) : 0;
      const full = c.size - promo;
      revenue += promo * s.promo_price + full * s.price;
      fees += (promo * s.promo_price + full * s.price) * (s.stripe_pct / 100) + c.size * s.stripe_fixed;
      customers += c.size;
      onPromo += promo;
    }
    const varCosts = customers * s.var_cost;
    const fixedCosts = costs.reduce((t, c) => t + chargeIn(c, m, s), 0);
    const net = revenue - fees - varCosts - fixedCosts;
    cumulative += net;
    out.push({ m, customers, onPromo, revenue, stripeFees: fees, varCosts, fixedCosts, net, cumulative });
  }
  return out;
}

export const cad = (n: number, digits = 0) =>
  `${n < 0 ? '−' : ''}CA$${Math.abs(n).toLocaleString('en-CA', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
