import { PopNumber } from '../lib/motion';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowUp, ArrowDown, Minus, ShoppingBag, Star, Globe, Wallet, Stamp, UtensilsCrossed, Wifi, MessageSquareHeart,
  Gamepad2, CirclePlay, Bike, Instagram, Facebook, Music2, Linkedin, Ticket, ChevronRight, Info, Clock, Repeat,
  ScanLine, Keyboard, Smartphone,
} from 'lucide-react';
import type { ShopInsights, StampChannels } from '../lib/insights';
import { fillDays } from '../lib/insights';
import type { ProgramResults } from '../lib/results';

// The newer parts of the Insights tab: orders and sales, the Business page,
// guest feedback, how stamps were given and repeat visits. Each section only
// shows for a shop that uses the feature.

const card = 'bg-white border notion-border rounded-lg p-5 md:p-6';
const ORDERS = '#EA580C';
const PAGE = '#4F46E5';
const STARS = '#F59E0B';

export const localeOf = (lang: string | undefined) => (lang?.startsWith('de') ? 'de-DE' : 'en-CA');

/** The dashboard's ink colour; the Dark look turns it light (dashboardThemes.css). */
export const INK = 'var(--sf-ink, #37352F)';
/** A tint's soft background: 10% of the colour (also works for INK). */
const soft = (c: string) => (c.startsWith('var(') ? `color-mix(in srgb, ${c} 10%, transparent)` : `${c}1A`);

/** A headline number with its change against the period before. */
export function TrendMetric({
  label, value, previousValue, icon, color, display, hint,
}: {
  label: string;
  value: number;
  previousValue?: number | null;
  icon: ReactNode;
  color: string;
  /** Shown instead of the plain number (money, a rating). */
  display?: string;
  hint?: string;
}) {
  let trend: 'up' | 'down' | 'flat' | null = null;
  let pct = 0;
  if (previousValue !== undefined && previousValue !== null) {
    if (previousValue === 0) {
      trend = value > 0 ? 'up' : 'flat';
      pct = value > 0 ? 100 : 0;
    } else {
      pct = ((value - previousValue) / previousValue) * 100;
      trend = pct > 2 ? 'up' : pct < -2 ? 'down' : 'flat';
    }
  }
  return (
    <div className="bg-white border notion-border rounded-lg p-4">
      <div className="flex items-center justify-between mb-2">
        <div className={`w-8 h-8 rounded-md ${color} flex items-center justify-center`}>
          {icon}
        </div>
        {trend && (
          <div className={`flex items-center gap-0.5 text-xs font-medium ${
            trend === 'up' ? 'text-green-600' : trend === 'down' ? 'text-red-600' : 'text-gray-400'
          }`}>
            {trend === 'up' ? <ArrowUp className="w-3 h-3" />
              : trend === 'down' ? <ArrowDown className="w-3 h-3" />
              : <Minus className="w-3 h-3" />}
            {Math.abs(pct).toFixed(0)}%
          </div>
        )}
      </div>
      <div className="text-xl sm:text-2xl font-bold mb-0.5 break-words">{display ?? value.toLocaleString()}</div>
      <div className="text-xs text-gray-500">{label}</div>
      {hint && <div className="text-[11px] text-gray-400 mt-0.5">{hint}</div>}
    </div>
  );
}

/** A section of the page: a coloured icon, a title and what it shows. */
export function InsightsSection({ id, icon, tint, title, sub, note, children }: {
  id: string; icon: ReactNode; tint: string; title: string; sub: string; note?: ReactNode; children: ReactNode;
}) {
  return (
    <section id={`insights-${id}`} data-insights-section={id} className="space-y-4 scroll-mt-6">
      <div className="flex items-start gap-3 pt-2">
        <span className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" style={{ background: soft(tint), color: tint }}>{icon}</span>
        <div className="min-w-0">
          <h2 className="text-xl font-serif-display font-semibold leading-tight">{title}</h2>
          <p className="text-xs text-gray-500 mt-0.5">{sub}</p>
          {note && <p className="text-[11px] text-gray-400 mt-1 flex items-center gap-1"><Info className="w-3 h-3 shrink-0" />{note}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

/** Bars with a hover label; the highest bar in full colour. Labels are
 *  spaced evenly back from the last bar, so the last one is always named. */
function Bars({ bars, color, height = 'h-32', labelEvery = 1 }: {
  bars: Array<{ label: string; value: number; tip: string }>;
  color: string;
  height?: string;
  labelEvery?: number;
}) {
  const max = Math.max(1, ...bars.map((b) => b.value));
  const peak = Math.max(...bars.map((b) => b.value));
  return (
    <div className="space-y-1.5">
      <div className={`flex items-stretch gap-[2px] ${height}`}>
        {bars.map((b, i) => (
          <div key={i} className="flex-1 min-w-0 flex flex-col justify-end group relative" data-insights-bar={b.value}>
            <div className="rounded-t-[4px] transition-opacity"
              style={{ height: `${(b.value / max) * 100}%`, minHeight: b.value > 0 ? 3 : 0, background: color, opacity: b.value === peak && peak > 0 ? 1 : 0.45 }} />
            <div className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover:block whitespace-nowrap rounded-md bg-[#37352F] text-white text-[11px] px-2 py-1 z-10 shadow">
              {b.tip}
            </div>
          </div>
        ))}
      </div>
      <div className="flex gap-[2px] text-[9px] text-gray-400 font-medium">
        {bars.map((b, i) => (
          <div key={i} className="flex-1 min-w-0 text-center overflow-visible whitespace-nowrap">
            {(bars.length - 1 - i) % labelEvery === 0 ? b.label : ''}
          </div>
        ))}
      </div>
    </div>
  );
}

/** One bar per day of the period. */
function DayBars({ from, to, values, color, tip, locale, metric }: {
  from: Date; to: Date; values: ShopInsights['orders']['byDay']; color: string;
  tip: (d: { date: Date; n: number; sales: number }) => string; locale: string;
  /** What the bar height shows: the count, or the sales. */
  metric: 'n' | 'sales';
}) {
  const days = fillDays(from, to, values);
  const every = days.length <= 14 ? 1 : Math.ceil(days.length / 8);
  return (
    <Bars color={color} labelEvery={every}
      bars={days.map((d) => ({
        // Same short date as the activity chart above (11/4, or 4.11. in German).
        label: d.date.toLocaleDateString(locale === 'de-DE' ? 'de-DE' : 'en-US', { day: 'numeric', month: 'numeric' }),
        value: metric === 'sales' ? d.sales : d.n,
        tip: tip(d),
      }))} />
  );
}

/** Hours of the day that have anything, with a little room either side. */
export function HourBars({ counts, color, unit }: { counts: number[]; color: string; unit: (n: number) => string }) {
  const first = counts.findIndex((n) => n > 0);
  const last = 23 - [...counts].reverse().findIndex((n) => n > 0);
  let a = first < 0 ? 8 : Math.max(0, first - 1);
  let b = first < 0 ? 20 : Math.min(23, last + 1);
  while (b - a < 9) { if (a > 0) a--; if (b - a < 9 && b < 23) b++; if (a === 0 && b === 23) break; }
  const hours = Array.from({ length: b - a + 1 }, (_, i) => a + i);
  return (
    <Bars color={color} height="h-28" labelEvery={hours.length > 12 ? 3 : 2}
      bars={hours.map((h) => ({ label: String(h), value: counts[h], tip: `${String(h).padStart(2, '0')}:00 · ${unit(counts[h])}` }))} />
  );
}

/** Rows with a bar each, longest first. */
function BarRows({ rows, color }: {
  rows: Array<{ key: string; label: ReactNode; value: number; right: string; icon?: ReactNode; tint?: string }>;
  color: string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="space-y-2.5">
      {rows.map((r) => (
        <div key={r.key} className="space-y-1" data-insights-row={r.key}>
          <div className="flex items-center gap-2 text-sm">
            {r.icon && <span className="w-6 h-6 rounded-md flex items-center justify-center shrink-0" style={{ background: soft(r.tint ?? color), color: r.tint ?? color }}>{r.icon}</span>}
            <span className="flex-1 min-w-0 break-words font-medium">{r.label}</span>
            <span className="text-xs text-gray-500 whitespace-nowrap tabular-nums">{r.right}</span>
          </div>
          <div className="h-2 bg-[#F1F1EF] rounded-full overflow-hidden">
            <div className="h-full rounded-full" style={{ width: `${(r.value / max) * 100}%`, background: r.tint ?? color }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <div className="text-sm text-gray-400 text-center py-6">{children}</div>;
}

export function SectionSkeleton() {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" data-insights-loading>
      {[0, 1, 2, 3].map((i) => <div key={i} className="h-[104px] rounded-lg bg-[#F1F1EF] animate-pulse" />)}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Loyalty extras
// ---------------------------------------------------------------------------

/** How the stamps in the period were given: by staff or by the guests. */
export function StampChannelsCard({ channels, selfServeShop }: { channels: StampChannels; selfServeShop: boolean }) {
  const { t } = useTranslation();
  const total = channels.staffScan + channels.staffTyped + channels.selfServe + channels.other;
  const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0);
  const rows = [
    { key: 'scan', n: channels.staffScan, color: '#2563EB', icon: <ScanLine className="w-3.5 h-3.5" />, label: t('dash.insights.chScan', { defaultValue: 'Scanned by staff' }) },
    { key: 'typed', n: channels.staffTyped, color: '#64748B', icon: <Keyboard className="w-3.5 h-3.5" />, label: t('dash.insights.chTyped', { defaultValue: 'Typed in by staff' }) },
    { key: 'self', n: channels.selfServe, color: '#059669', icon: <Smartphone className="w-3.5 h-3.5" />, label: t('dash.insights.chSelf', { defaultValue: 'Guests stamped themselves' }) },
    ...(channels.other > 0 ? [{ key: 'other', n: channels.other, color: '#CBD5E1', icon: null, label: t('dash.insights.chOther', { defaultValue: 'Other (added by Stampfix)' }) }] : []),
  ];
  return (
    <div className={`${card} space-y-4`} data-insights-channels>
      <div>
        <h3 className="font-semibold text-lg">{t('dash.insights.channels', { defaultValue: 'How stamps were given' })}</h3>
        <p className="text-xs text-gray-500">{selfServeShop
          ? t('dash.insights.channelsSubSelf', { defaultValue: 'By your staff, or by guests with the stamp QR code or your Business page.' })
          : t('dash.insights.channelsSub', { defaultValue: 'Scanned with the scanner, or typed in by hand.' })}</p>
      </div>
      {total === 0 ? <Empty>{t('dash.insights.noStamps', { defaultValue: 'No stamps in this period.' })}</Empty> : (
        <>
          <div className="h-3 rounded-full overflow-hidden flex gap-[2px] bg-white" role="img"
            aria-label={rows.map((r) => `${r.label}: ${r.n}`).join(', ')}>
            {rows.filter((r) => r.n > 0).map((r) => <div key={r.key} style={{ width: `${(r.n / total) * 100}%`, background: r.color }} />)}
          </div>
          <div className="space-y-2">
            {rows.map((r) => (
              <div key={r.key} className="flex items-center gap-2 text-sm" data-insights-channel={r.key}>
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: r.color }} />
                {r.icon && <span className="text-gray-400">{r.icon}</span>}
                <span className="flex-1 min-w-0 leading-snug">{r.label}</span>
                <span className="font-semibold tabular-nums">{r.n.toLocaleString()}</span>
                <span className="text-xs text-gray-400 w-10 text-right tabular-nums">{pct(r.n)}%</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/** Visits, and how many of them were repeat visits. */
export function RepeatVisitsCard({ r }: { r: ProgramResults }) {
  const { t } = useTranslation();
  const share = r.visits ? Math.round((r.repeatVisits / r.visits) * 100) : 0;
  return (
    <div className={`${card} space-y-4`} data-insights-repeat>
      <div>
        <h3 className="font-semibold text-lg flex items-center gap-2"><Repeat className="w-4 h-4 text-gray-500" />{t('dash.insights.repeat', { defaultValue: 'Repeat visits' })}</h3>
        <p className="text-xs text-gray-500">{t('dash.insights.repeatSub', { defaultValue: 'A visit is a day a member got a stamp or a reward. Repeat visits are the ones after their first.' })}</p>
      </div>
      <div className="flex items-baseline justify-between">
        <div>
          <div className="text-3xl font-bold" data-insights-repeat-share><PopNumber value={`${share}%`} /></div>
          <div className="text-xs text-gray-500">{t('dash.insights.repeatShare', { defaultValue: 'of visits were repeat visits' })}</div>
        </div>
        <div className="text-xs text-gray-400 text-right">{r.repeatVisits.toLocaleString()} {t('dash.insights.of', { defaultValue: 'of' })} {r.visits.toLocaleString()}</div>
      </div>
      <div className="h-3 bg-[#F1F1EF] rounded-full overflow-hidden"><div className="h-full bg-[#37352F] rounded-full" style={{ width: `${share}%` }} /></div>
      <div className="grid grid-cols-2 gap-3 pt-1">
        <div className="rounded-lg bg-[#F7F7F5] p-3">
          <div className="text-xl font-bold">{r.visits.toLocaleString()}</div>
          <div className="text-xs text-gray-500">{t('dash.insights.visits', { defaultValue: 'Visits' })}</div>
        </div>
        <div className="rounded-lg bg-[#F7F7F5] p-3">
          <div className="text-xl font-bold" data-insights-returning>{r.returningCustomers.toLocaleString()}</div>
          <div className="text-xs text-gray-500">{t('dash.insights.returning', { defaultValue: 'Members who came back' })}</div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Orders and sales
// ---------------------------------------------------------------------------

export function OrdersSection({ data, from, to, money, branchNote }: {
  data: ShopInsights['orders']; from: Date; to: Date; money: (n: number) => string; branchNote: boolean;
}) {
  const { t, i18n } = useTranslation();
  const locale = localeOf(i18n.language);
  const avg = data.count ? data.sales / data.count : 0;
  const ordersWord = (n: number) => t('dash.insights.nOrders', { count: n, defaultValue: n === 1 ? '{{count}} order' : '{{count}} orders' });
  return (
    <InsightsSection id="orders" icon={<ShoppingBag className="w-5 h-5" />} tint={ORDERS}
      title={t('dash.insights.ordersTitle', { defaultValue: 'Orders and sales' })}
      sub={t('dash.insights.ordersSub', { defaultValue: 'Table and online orders from your menu. Declined orders are not counted.' })}
      note={branchNote ? t('dash.insights.ordersBranch', { defaultValue: 'Orders placed without a branch are only in "All locations".' }) : undefined}>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <TrendMetric label={t('dash.insights.avgOrder', { defaultValue: 'Average order' })} value={avg} display={money(avg)}
          icon={<ShoppingBag className="w-4 h-4" />} color="text-orange-600 bg-orange-50" />
        <TrendMetric label={t('dash.insights.itemsSold', { defaultValue: 'Items sold' })} value={data.items}
          icon={<UtensilsCrossed className="w-4 h-4" />} color="text-amber-700 bg-amber-50" />
        <TrendMetric label={t('dash.insights.atTable', { defaultValue: 'Ordered at a table' })} value={data.atTable}
          hint={data.count ? t('dash.insights.pctOfOrders', { pct: Math.round((data.atTable / data.count) * 100), defaultValue: '{{pct}}% of orders' }) : undefined}
          icon={<Clock className="w-4 h-4" />} color="text-sky-700 bg-sky-50" />
        <TrendMetric label={t('dash.insights.couponDiscount', { defaultValue: 'Given in coupons' })} value={data.discount} display={money(data.discount)}
          icon={<Ticket className="w-4 h-4" />} color="text-pink-600 bg-pink-50" />
      </div>

      <div className={card}>
        <div className="flex items-center justify-between mb-1 gap-2">
          <h3 className="font-semibold text-lg">{t('dash.insights.salesPerDay', { defaultValue: 'Sales per day' })}</h3>
          <span className="text-xs text-gray-400 whitespace-nowrap">{ordersWord(data.count)} · {money(data.sales)}</span>
        </div>
        <p className="text-xs text-gray-500 mb-5">
          {t('dash.insights.orderStatus', { completed: data.completed, rejected: data.rejected, open: data.open, defaultValue: '{{completed}} collected · {{rejected}} declined · {{open}} still open' })}
        </p>
        {data.count === 0 ? <Empty>{t('dash.insights.noOrders', { defaultValue: 'No orders in this period.' })}</Empty> : (
          <DayBars from={from} to={to} values={data.byDay} color={ORDERS} locale={locale} metric="sales"
            tip={(d) => `${d.date.toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' })} · ${money(d.sales)} · ${ordersWord(d.n)}`} />
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className={card} data-insights-order-hours>
          <h3 className="font-semibold text-lg flex items-center gap-2"><Clock className="w-4 h-4 text-gray-500" />{t('dash.insights.orderHours', { defaultValue: 'Busiest hours for orders' })}</h3>
          <p className="text-xs text-gray-500 mb-5">{t('dash.insights.orderHoursSub', { defaultValue: 'When guests order. Plan the kitchen and staff around it.' })}</p>
          {data.count === 0 ? <Empty>{t('dash.insights.noOrders', { defaultValue: 'No orders in this period.' })}</Empty>
            : <HourBars counts={data.byHour} color={ORDERS} unit={ordersWord} />}
        </div>
        <div className={card} data-insights-top-items>
          <h3 className="font-semibold text-lg">{t('dash.insights.topItems', { defaultValue: 'Best sellers' })}</h3>
          <p className="text-xs text-gray-500 mb-4">{t('dash.insights.topItemsSub', { defaultValue: 'Your most ordered items.' })}</p>
          {data.topItems.length === 0 ? <Empty>{t('dash.insights.noOrders', { defaultValue: 'No orders in this period.' })}</Empty> : (
            <BarRows color={ORDERS} rows={data.topItems.map((x, i) => ({
              key: `${i}-${x.name}`, label: x.name, value: x.qty,
              right: `${t('dash.insights.qty', { count: x.qty, defaultValue: '{{count}} sold' })} · ${money(x.sales)}`,
            }))} />
          )}
        </div>
      </div>

      {data.coupons.length > 0 && (
        <div className={card} data-insights-coupons>
          <h3 className="font-semibold text-lg flex items-center gap-2"><Ticket className="w-4 h-4 text-gray-500" />{t('dash.insights.coupons', { defaultValue: 'Coupons used' })}</h3>
          <p className="text-xs text-gray-500 mb-4">{t('dash.insights.couponsSub', { defaultValue: 'Which codes guests used on their orders, and the discount they got.' })}</p>
          <BarRows color="#DB2777" rows={data.coupons.map((c) => ({
            key: c.code, label: <span className="font-mono">{c.code}</span>, value: c.uses,
            right: `${t('dash.insights.uses', { count: c.uses, defaultValue: c.uses === 1 ? '{{count}} use' : '{{count}} uses' })} · ${money(c.discount)}`,
          }))} />
        </div>
      )}
    </InsightsSection>
  );
}

// ---------------------------------------------------------------------------
// Business page
// ---------------------------------------------------------------------------

const TAP_LOOK: Record<string, { icon: typeof Globe; tint: string; en: string }> = {
  join: { icon: Wallet, tint: INK, en: 'Get or open the loyalty card' },
  stamp: { icon: Stamp, tint: '#0EA5E9', en: 'Collect a stamp' },
  menu: { icon: UtensilsCrossed, tint: '#EA580C', en: 'Menu and ordering' },
  review: { icon: Star, tint: '#F59E0B', en: 'Google review' },
  wifi: { icon: Wifi, tint: '#16A34A', en: 'Wi-Fi' },
  feedback: { icon: MessageSquareHeart, tint: '#2563EB', en: 'Feedback' },
  game: { icon: Gamepad2, tint: '#7C3AED', en: 'Game' },
  story: { icon: CirclePlay, tint: '#EC4899', en: 'Stories' },
  website: { icon: Globe, tint: '#4F46E5', en: 'Website' },
  order_online: { icon: ShoppingBag, tint: '#EA580C', en: 'Order online' },
  delivery: { icon: Bike, tint: '#059669', en: 'Delivery' },
  instagram: { icon: Instagram, tint: '#DD2A7B', en: 'Instagram' },
  facebook: { icon: Facebook, tint: '#1877F2', en: 'Facebook' },
  tiktok: { icon: Music2, tint: '#111111', en: 'TikTok' },
  linkedin: { icon: Linkedin, tint: '#0A66C2', en: 'LinkedIn' },
};

export function PageSection({ data, from, to, pageOn, branchNote, onOpenPage }: {
  data: ShopInsights['page']; from: Date; to: Date; pageOn: boolean; branchNote: boolean; onOpenPage?: () => void;
}) {
  const { t, i18n } = useTranslation();
  const locale = localeOf(i18n.language);
  const since = data.since ? new Date(data.since) : null;
  const taps = Object.entries(data.taps).filter(([k, n]) => n > 0 && TAP_LOOK[k]).sort((a, b) => b[1] - a[1]);
  const tapTotal = taps.reduce((a, [, n]) => a + n, 0);
  const visitsWord = (n: number) => t('dash.insights.nVisits', { count: n, defaultValue: n === 1 ? '{{count}} visit' : '{{count}} visits' });
  const notes: string[] = [];
  if (since && since > from) notes.push(t('dash.insights.countedSince', { date: since.toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' }), defaultValue: 'Counted since {{date}}.' }));
  if (branchNote) notes.push(t('dash.insights.pageWholeShop', { defaultValue: 'For the whole shop, not one branch.' }));
  return (
    <InsightsSection id="page" icon={<Globe className="w-5 h-5" />} tint={PAGE}
      title={t('dash.insights.pageTitle', { defaultValue: 'Business page' })}
      sub={t('dash.insights.pageSub', { defaultValue: 'How many guests open your page, and what they tap. Counted without cookies; nothing about the guest is stored.' })}
      note={notes.length ? notes.join(' ') : undefined}>
      {!since ? (
        <div className={`${card} flex flex-col sm:flex-row sm:items-center gap-3`} data-insights-page-empty>
          <p className="text-sm text-gray-600 flex-1">{pageOn
            ? t('dash.insights.pageCounting', { defaultValue: 'Counting has started. Visits and taps show here as soon as guests open your page.' })
            : t('dash.insights.pageOff', { defaultValue: 'Your Business page is off. Turn it on to see how many guests open it and what they tap.' })}</p>
          {!pageOn && onOpenPage && (
            <button type="button" onClick={onOpenPage} className="inline-flex items-center gap-1 text-sm font-semibold text-[#37352F] whitespace-nowrap" data-insights-open-page>
              {t('dash.insights.openPage', { defaultValue: 'Open Business page' })}<ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className={`${card} md:col-span-2`}>
              <div className="flex items-center justify-between mb-1 gap-2">
                <h3 className="font-semibold text-lg">{t('dash.insights.visitsPerDay', { defaultValue: 'Visits per day' })}</h3>
                <span className="text-xs text-gray-400 whitespace-nowrap" data-insights-page-views={data.views}>{visitsWord(data.views)}</span>
              </div>
              <p className="text-xs text-gray-500 mb-5">{t('dash.insights.visitsSub', { defaultValue: 'Each time someone opens your page (your own visits are not counted).' })}</p>
              {data.views === 0 ? <Empty>{t('dash.insights.noVisits', { defaultValue: 'No visits in this period.' })}</Empty> : (
                <DayBars from={from} to={to} values={data.byDay} color={PAGE} locale={locale} metric="n"
                  tip={(d) => `${d.date.toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' })} · ${visitsWord(d.n)}`} />
              )}
            </div>
            <div className={`${card} flex flex-col justify-center gap-4`}>
              <div>
                <div className="text-3xl font-bold">{data.views ? `${Math.min(100, Math.round(((data.taps.join ?? 0) / data.views) * 100))}%` : '0%'}</div>
                <div className="text-xs text-gray-500">{t('dash.insights.joinRate', { defaultValue: 'of visits tapped your loyalty card' })}</div>
              </div>
              <div className="border-t notion-border pt-4">
                <div className="text-3xl font-bold"><PopNumber value={tapTotal.toLocaleString()} /></div>
                <div className="text-xs text-gray-500">{t('dash.insights.tapsTotal', { defaultValue: 'button taps' })}</div>
              </div>
            </div>
          </div>
          <div className={card} data-insights-taps>
            <h3 className="font-semibold text-lg">{t('dash.insights.tapsTitle', { defaultValue: 'What guests tapped' })}</h3>
            <p className="text-xs text-gray-500 mb-4">{t('dash.insights.tapsSub', { defaultValue: 'Each button counts once per visit, so you see how many visits used it.' })}</p>
            {taps.length === 0 ? <Empty>{t('dash.insights.noTaps', { defaultValue: 'No taps in this period.' })}</Empty> : (
              <BarRows color={PAGE} rows={taps.map(([k, n]) => {
                const look = TAP_LOOK[k];
                const Icon = look.icon;
                return {
                  key: k, value: n, tint: look.tint, icon: <Icon className="w-3.5 h-3.5" />,
                  label: t(`dash.insights.tap_${k}`, { defaultValue: look.en }),
                  right: data.views ? `${n.toLocaleString()} · ${Math.min(100, Math.round((n / data.views) * 100))}%` : n.toLocaleString(),
                };
              })} />
            )}
          </div>
        </>
      )}
    </InsightsSection>
  );
}

// ---------------------------------------------------------------------------
// Guest feedback
// ---------------------------------------------------------------------------

function StarsRow({ value, size = 'w-4 h-4' }: { value: number; size?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={size} style={{ color: STARS, fill: i <= Math.round(value) ? STARS : 'transparent' }} />
      ))}
    </span>
  );
}

export function FeedbackSection({ data, onOpenInbox }: { data: ShopInsights['feedback']; onOpenInbox?: () => void }) {
  const { t, i18n } = useTranslation();
  const locale = localeOf(i18n.language);
  const fmt = (n: number) => n.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return (
    <InsightsSection id="feedback" icon={<MessageSquareHeart className="w-5 h-5" />} tint={STARS}
      title={t('dash.insights.feedbackTitle', { defaultValue: 'Guest feedback' })}
      sub={t('dash.insights.feedbackSub', { defaultValue: 'Anonymous ratings from your Business page.' })}>
      {data.count === 0 ? (
        <div className={card}><Empty>{t('dash.insights.noFeedback', { defaultValue: 'No feedback in this period.' })}</Empty></div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className={`${card} space-y-4`} data-insights-rating>
            <div className="flex items-end gap-3">
              <div className="text-4xl font-bold leading-none" data-insights-avg>{data.avg !== null ? fmt(data.avg) : '-'}</div>
              <div className="pb-0.5">
                <StarsRow value={data.avg ?? 0} />
                <div className="text-xs text-gray-500 mt-0.5">
                  {t('dash.insights.nRatings', { count: data.count, defaultValue: data.count === 1 ? '{{count}} rating' : '{{count}} ratings' })}
                  {data.prevAvg !== null && data.avg !== null && (
                    <span className="text-gray-400"> · {t('dash.insights.prevAvg', { avg: fmt(data.prevAvg), defaultValue: 'before: {{avg}}' })}</span>
                  )}
                </div>
              </div>
            </div>
            <div className="space-y-1.5">
              {[5, 4, 3, 2, 1].map((s) => {
                const n = data.stars[s - 1];
                return (
                  <div key={s} className="flex items-center gap-2 text-xs" data-insights-stars={s}>
                    <span className="w-8 text-gray-500 tabular-nums flex items-center gap-0.5">{s}<Star className="w-3 h-3" style={{ color: STARS, fill: STARS }} /></span>
                    <div className="flex-1 h-2 bg-[#F1F1EF] rounded-full overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${data.count ? (n / data.count) * 100 : 0}%`, background: STARS }} />
                    </div>
                    <span className="w-8 text-right text-gray-500 tabular-nums">{n}</span>
                  </div>
                );
              })}
            </div>
          </div>
          <div className={`${card} flex flex-col`} data-insights-comments>
            <h3 className="font-semibold text-lg">{t('dash.insights.latestComments', { defaultValue: 'Latest comments' })}</h3>
            <p className="text-xs text-gray-500 mb-3">{t('dash.insights.withMessage', { count: data.withMessage, defaultValue: '{{count}} with a message in this period' })}</p>
            {data.recent.length === 0 ? <Empty>{t('dash.insights.noComments', { defaultValue: 'Only star ratings so far.' })}</Empty> : (
              <ul className="space-y-3 flex-1">
                {data.recent.map((c, i) => (
                  <li key={i} className="rounded-lg bg-[#F7F7F5] p-3">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <StarsRow value={c.rating} size="w-3 h-3" />
                      <span className="text-[11px] text-gray-400">{new Date(c.createdAt).toLocaleDateString(locale, { day: 'numeric', month: 'short' })}</span>
                    </div>
                    <p className="text-sm text-[#37352F] line-clamp-3 break-words">{c.message}</p>
                  </li>
                ))}
              </ul>
            )}
            {onOpenInbox && (
              <button type="button" onClick={onOpenInbox} className="mt-4 self-start inline-flex items-center gap-1 text-sm font-semibold text-[#37352F]" data-insights-open-inbox>
                {t('dash.insights.openInbox', { defaultValue: 'Open the feedback inbox' })}<ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </InsightsSection>
  );
}
