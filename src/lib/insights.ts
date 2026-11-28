import { supabase } from './supabase';
import type { ActivityItem } from '../types';

// More numbers for the Insights tab: orders and sales, coupons, guest
// feedback and Business page visits, from my_insights() (one owner-only
// summary for the chosen period, plus the totals of the period before).
// Loyalty numbers still come from the activity history the dashboard has.

export interface DayValue { d: string; n: number; sales?: number }

export interface OrderInsights {
  /** Orders that weren't declined. */
  count: number;
  sales: number;
  discount: number;
  items: number;
  atTable: number;
  completed: number;
  rejected: number;
  open: number;
  byDay: DayValue[];
  /** Orders per hour of the day (0 to 23), in the browser's time zone. */
  byHour: number[];
  topItems: Array<{ name: string; qty: number; sales: number }>;
  coupons: Array<{ code: string; uses: number; discount: number }>;
  prevCount: number | null;
  prevSales: number | null;
  /** The shop has ever had an order. */
  ever: boolean;
}

export interface FeedbackInsights {
  count: number;
  avg: number | null;
  /** How many of each star rating, [1 star .. 5 stars]. */
  stars: [number, number, number, number, number];
  withMessage: number;
  recent: Array<{ rating: number; message: string; createdAt: string }>;
  prevCount: number | null;
  prevAvg: number | null;
  ever: boolean;
}

export interface PageInsights {
  views: number;
  taps: Record<string, number>;
  byDay: DayValue[];
  prevViews: number | null;
  /** When counting started for this shop; null when nothing was counted yet. */
  since: string | null;
}

export interface ShopInsights {
  orders: OrderInsights;
  feedback: FeedbackInsights;
  page: PageInsights;
}

const num = (v: unknown): number => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const numOrNull = (v: unknown): number | null => (v === null || v === undefined ? null : num(v));
const list = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') as Record<string, unknown>[] : []);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {});

export function parseInsights(raw: unknown): ShopInsights {
  const r = obj(raw);
  const o = obj(r.orders);
  const f = obj(r.feedback);
  const p = obj(r.page);
  const byHour = new Array(24).fill(0) as number[];
  for (const x of list(o.by_hour)) { const h = num(x.h); if (h >= 0 && h < 24) byHour[h] = num(x.n); }
  const stars = obj(f.stars);
  return {
    orders: {
      count: num(o.count), sales: num(o.sales), discount: num(o.discount), items: num(o.items), atTable: num(o.at_table),
      completed: num(o.completed), rejected: num(o.rejected), open: num(o.open),
      byDay: list(o.by_day).map((x) => ({ d: String(x.d), n: num(x.n), sales: num(x.sales) })),
      byHour,
      topItems: list(o.top_items).map((x) => ({ name: String(x.name ?? ''), qty: num(x.qty), sales: num(x.sales) })),
      coupons: list(o.coupons).map((x) => ({ code: String(x.code ?? ''), uses: num(x.uses), discount: num(x.discount) })),
      prevCount: numOrNull(o.prev_count), prevSales: numOrNull(o.prev_sales), ever: o.ever === true,
    },
    feedback: {
      count: num(f.count), avg: numOrNull(f.avg),
      stars: [num(stars['1']), num(stars['2']), num(stars['3']), num(stars['4']), num(stars['5'])],
      withMessage: num(f.with_message),
      recent: list(f.recent).map((x) => ({ rating: num(x.rating), message: String(x.message ?? ''), createdAt: String(x.created_at ?? '') })),
      prevCount: numOrNull(f.prev_count), prevAvg: numOrNull(f.prev_avg), ever: f.ever === true,
    },
    page: {
      views: num(p.views),
      taps: Object.fromEntries(Object.entries(obj(p.taps)).map(([k, v]) => [k, num(v)])),
      byDay: list(p.by_day).map((x) => ({ d: String(x.d), n: num(x.n) })),
      prevViews: numOrNull(p.prev_views),
      since: typeof p.since === 'string' ? p.since : null,
    },
  };
}

/** 'missing': the database doesn't have my_insights() yet. */
export type InsightsError = 'missing' | 'failed';

export async function getMyInsights(campaignId: string, range: { from: Date; to: Date; prevFrom: Date; prevTo: Date }, locationId: string | null)
  : Promise<{ ok: true; data: ShopInsights } | { ok: false; error: InsightsError }> {
  let tz: string | null = null;
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || null; } catch { /* UTC */ }
  const { data, error } = await supabase.rpc('my_insights', {
    p_campaign: campaignId,
    p_from: range.from.toISOString(), p_to: range.to.toISOString(),
    p_prev_from: range.prevFrom.toISOString(), p_prev_to: range.prevTo.toISOString(),
    p_location: locationId, p_tz: tz,
  });
  if (error) {
    const missing = error.code === 'PGRST202' || error.code === '42883' || /could not find the function/i.test(error.message ?? '');
    return { ok: false, error: missing ? 'missing' : 'failed' };
  }
  return { ok: true, data: parseInsights(data) };
}

/** Local calendar day key, the same shape the server sends ('YYYY-MM-DD'). */
export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** One entry per day from `from` to `to` (at most 120), with the values filled in. */
export function fillDays(from: Date, to: Date, values: DayValue[]): Array<{ date: Date; n: number; sales: number }> {
  const byKey = new Map(values.map((v) => [v.d, v]));
  const out: Array<{ date: Date; n: number; sales: number }> = [];
  const cur = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const end = new Date(to.getFullYear(), to.getMonth(), to.getDate());
  while (cur <= end && out.length < 120) {
    const v = byKey.get(dayKey(cur));
    out.push({ date: new Date(cur), n: v?.n ?? 0, sales: v?.sales ?? 0 });
    cur.setDate(cur.getDate() + 1);
  }
  return out;
}

/** How the stamps in a period were given. */
export interface StampChannels { staffScan: number; staffTyped: number; selfServe: number; other: number }

export function stampChannels(activities: ActivityItem[]): StampChannels {
  const c: StampChannels = { staffScan: 0, staffTyped: 0, selfServe: 0, other: 0 };
  for (const a of activities) {
    if (a.type !== 'STAMP') continue;
    if (a.source === 'qr') c.staffScan++;
    else if (a.source === 'manual_dashboard') c.staffTyped++;
    else if (a.source === 'self_serve') c.selfServe++;
    else c.other++;
  }
  return c;
}

/** Stamps per hour of the day (0 to 23), in the browser's time zone. */
export function stampsByHour(activities: ActivityItem[]): number[] {
  const out = new Array(24).fill(0) as number[];
  for (const a of activities) if (a.type === 'STAMP') out[new Date(a.timestamp).getHours()]++;
  return out;
}
