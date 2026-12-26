import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Gift, Lock, RefreshCw, Star, Stamp, UserPlus, Ban } from 'lucide-react';
import type { ActivityItem, Location, UserCard } from '../types';
import { getMyInsights, type ShopInsights } from '../lib/insights';
import { computeResults, getAverageSpend, setAverageSpend } from '../lib/results';
import { menuCurrency, menuMoney } from '../lib/ordering';
import { useToast } from './ToastProvider';
import { Chip, EasyTitle, bigDark, bigInput, bigLine } from './easyUi';

type Period = 'week' | 'month' | 'year';
const DAYS: Record<Period, number> = { week: 7, month: 30, year: 365 };
/** What guests can tap on the page, in English (German: dash.insights.tap_…). */
const TAPS: Record<string, string> = {
  join: 'Get or open the loyalty card', stamp: 'Collect a stamp', menu: 'Menu and ordering', review: 'Google review', wifi: 'Wi-Fi', feedback: 'Feedback',
  game: 'Game', story: 'Stories', website: 'Website', order_online: 'Order online', delivery: 'Delivery', instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', linkedin: 'LinkedIn',
};

function Box({ title, id, children }: { title: string; id: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border notion-border bg-white px-5 py-4 min-w-0" data-all={id}>
      <h2 className="text-base font-semibold mb-1">{title}</h2>
      {children}
    </section>
  );
}
/** "New customers … 12" */
function Rows({ rows }: { rows: Array<[string, ReactNode]> }) {
  return (
    <dl className="divide-y divide-[#EFEEEC]">
      {rows.map(([k, v], i) => (
        <div key={`${k}${i}`} className="flex items-baseline justify-between gap-4 py-2.5 text-[15px]"><dt className="min-w-0 break-words text-gray-700">{k}</dt><dd className="shrink-0 font-semibold tabular-nums">{v}</dd></div>
      ))}
    </dl>
  );
}

/**
 * All numbers: one page, one short list per subject. Replaces the former
 * Insights, Results and Activity pages; each keeps its own access rule.
 */
export function AllNumbersPanel({ campaignId, cards, activities, locations, country, show, isPro, onUpgrade, onOpenFeedback }: {
  campaignId: string; cards: UserCard[]; activities: ActivityItem[]; locations: Location[]; country: string | null;
  /** What this person may see. */
  show: { numbers: boolean; money: boolean; latest: boolean };
  isPro: boolean; onUpgrade: () => void; onOpenFeedback?: () => void;
}) {
  const { t, i18n } = useTranslation();
  const [period, setPeriod] = useState<Period>('month');
  const [branch, setBranch] = useState('');
  const branches = locations.filter((l) => !l.archived);
  const loc = branches.length > 1 && branch ? branch : null;
  const money = useMemo(() => menuMoney(country, i18n.language ?? 'en'), [country, i18n.language]);
  const numbers = show.numbers && isPro;

  const range = useMemo(() => {
    const to = new Date();
    const from = new Date(to.getFullYear(), to.getMonth(), to.getDate() - (DAYS[period] - 1));
    const back = (d: Date) => { const x = new Date(d); x.setDate(x.getDate() - DAYS[period]); return x; };
    return { from, to, prevFrom: back(from), prevTo: back(to) };
  }, [period]);

  // Orders, page visits and feedback come from the server.
  const [server, setServer] = useState<ShopInsights | null>(null);
  const [failed, setFailed] = useState(false);
  const [tick, setTick] = useState(0);
  const req = useRef(0);
  useEffect(() => {
    if (!numbers) return;
    const id = ++req.current;
    setFailed(false);
    getMyInsights(campaignId, range, loc)
      .then((r) => { if (id !== req.current) return; if (r.ok) setServer(r.data); else if (r.error === 'failed') setFailed(true); })
      .catch(() => { if (id === req.current) setFailed(true); });
  }, [campaignId, range, loc, numbers, tick]);

  const r = useMemo(() => computeResults(activities, range.from, range.to, loc), [activities, range, loc]);
  const inRange = useMemo(() => activities.filter((a) => a.timestamp >= range.from && a.timestamp <= range.to && (!loc || a.locationId === loc)), [activities, range, loc]);
  const stamps = inRange.filter((a) => a.type === 'STAMP');
  const total = cards.filter((c) => !loc || c.joinedAtLocationId === loc).length;

  // Busiest day and hour. 1 Jan 2024 was a Monday.
  const most = (n: number[]) => { const top = Math.max(...n); return top > 0 ? n.indexOf(top) : null; };
  const perDay = [0, 0, 0, 0, 0, 0, 0]; const perHour = new Array(24).fill(0) as number[];
  for (const a of stamps) { perDay[(a.timestamp.getDay() + 6) % 7]++; perHour[a.timestamp.getHours()]++; }
  const bestDay = most(perDay); const bestHour = most(perHour);
  const orderHour = server ? most(server.orders.byHour) : null;
  const dayName = (i: number) => new Date(2024, 0, 1 + i).toLocaleDateString(i18n.language, { weekday: 'long' });
  const hours = (h: number) => t('dash.all.hours', { from: h, to: (h + 1) % 24, defaultValue: '{{from}}:00 to {{to}}:00' });

  const orders = server?.orders;
  const page = server?.page;
  const feedback = server?.feedback;
  const taps = Object.entries(page?.taps ?? {}).filter(([k, n]) => n > 0 && TAPS[k]).sort((a, b) => b[1] - a[1]).slice(0, 5);

  return (
    <div className="max-w-3xl" data-all-page>
      <EasyTitle right={(numbers || show.money) && (
        <div className="flex w-full sm:w-auto rounded-2xl bg-[#F1F1EF] p-1" role="tablist">
          {([['week', t('dash.easy.week', { defaultValue: 'Week' })], ['month', t('dash.easy.month', { defaultValue: 'Month' })], ['year', t('dash.all.year', { defaultValue: 'Year' })]] as const).map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={period === id} onClick={() => setPeriod(id)} data-period={id}
              className={`flex-1 sm:flex-none sm:px-6 min-h-[44px] rounded-xl text-sm font-semibold transition ${period === id ? 'bg-white shadow-sm text-[#37352F]' : 'text-gray-600'}`}>{label}</button>
          ))}
        </div>
      )}>{t('dash.all.title', { defaultValue: 'All numbers' })}</EasyTitle>

      {branches.length > 1 && (numbers || show.money) && (
        <select value={branch} onChange={(e) => setBranch(e.target.value)} aria-label={t('dash.all.branch', { defaultValue: 'Branch' })} className={`${bigInput} mb-3`} data-all-branch>
          <option value="">{t('dash.all.allBranches', { defaultValue: 'All branches' })}</option>
          {branches.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
      )}

      <div className="space-y-3">
        {show.numbers && !isPro && (
          <button type="button" onClick={onUpgrade} className="w-full flex items-center gap-3.5 rounded-2xl border notion-border bg-white px-5 py-4 text-left" data-all-upgrade>
            <Lock className="w-5 h-5 text-amber-600 shrink-0" />
            <span className="text-[15px] font-medium">{t('dash.all.pro', { defaultValue: 'More numbers come with Pro. See the plans.' })}</span>
          </button>
        )}
        {numbers && (
          <div className="grid md:grid-cols-2 gap-3 items-start">
            <Box id="card" title={t('dash.all.card', { defaultValue: 'Stamp card' })}>
              <Rows rows={[
                [t('dash.all.newCustomers', { defaultValue: 'New customers' }), r.newMembers],
                [t('dash.all.cameBack', { defaultValue: 'Came back' }), r.returningCustomers],
                [t('dash.all.visits', { defaultValue: 'Visits' }), r.visits],
                [t('dash.all.stamps', { defaultValue: 'Stamps given' }), stamps.length],
                [t('dash.all.rewards', { defaultValue: 'Rewards given' }), r.rewardsRedeemed],
                [t('dash.all.total', { defaultValue: 'All customers' }), total],
              ]} />
            </Box>
            <div className="space-y-3 min-w-0">
              {bestDay !== null && bestHour !== null && (
                <Box id="busy" title={t('dash.all.busy', { defaultValue: 'When it’s busy' })}>
                  <Rows rows={[
                    [t('dash.all.bestDay', { defaultValue: 'Best day' }), dayName(bestDay)],
                    [t('dash.all.bestTime', { defaultValue: 'Best time' }), hours(bestHour)],
                  ]} />
                </Box>
              )}
              {!!feedback?.count && feedback.avg !== null && (
                <Box id="feedback" title={t('dash.all.feedback', { defaultValue: 'Feedback' })}>
                  <Rows rows={[
                    [t('dash.all.stars', { defaultValue: 'Stars' }), <span key="s" className="inline-flex items-center gap-1">{feedback.avg.toLocaleString(i18n.language, { maximumFractionDigits: 1 })}<Star className="w-4 h-4 text-amber-500 fill-current" /></span>],
                    [t('dash.all.ratings', { defaultValue: 'Ratings' }), feedback.count],
                  ]} />
                  {onOpenFeedback && <button type="button" onClick={onOpenFeedback} className="py-1 text-sm font-semibold text-[#2F5BD8] hover:underline">{t('dash.easy.readAll', { defaultValue: 'Read all' })}</button>}
                </Box>
              )}
            </div>
            {orders?.ever && (
              <Box id="orders" title={t('dash.all.orders', { defaultValue: 'Orders' })}>
                <Rows rows={[
                  [t('dash.all.orders', { defaultValue: 'Orders' }), orders.count],
                  [t('dash.all.sales', { defaultValue: 'Sales' }), money(orders.sales)],
                  ...(orders.count > 0 ? [[t('dash.all.avgOrder', { defaultValue: 'One order, on average' }), money(orders.sales / orders.count)] as [string, ReactNode]] : []),
                  ...(orders.discount > 0 ? [[t('dash.all.coupons', { defaultValue: 'Given in coupons' }), money(orders.discount)] as [string, ReactNode]] : []),
                  ...(orderHour !== null ? [[t('dash.all.bestTime', { defaultValue: 'Best time' }), hours(orderHour)] as [string, ReactNode]] : []),
                ]} />
              </Box>
            )}
            {!!orders?.topItems.length && (
              <Box id="top" title={t('dash.all.top', { defaultValue: 'Ordered most' })}>
                <Rows rows={orders.topItems.slice(0, 5).map((x) => [x.name, x.qty])} />
              </Box>
            )}
            {page?.since && (
              <Box id="page" title={t('dash.easy.myPage', { defaultValue: 'My page' })}>
                <Rows rows={[
                  [t('dash.all.opened', { defaultValue: 'Times opened' }), page.views],
                  ...taps.map(([k, n]) => [t(`dash.insights.tap_${k}`, { defaultValue: TAPS[k] }), n] as [string, ReactNode]),
                ]} />
              </Box>
            )}
            {branches.length > 1 && !loc && (
              <Box id="branches" title={t('dash.all.perBranch', { defaultValue: 'Stamps per branch' })}>
                <Rows rows={branches.map((l) => [l.name, stamps.filter((a) => a.locationId === l.id).length])} />
              </Box>
            )}
          </div>
        )}
        {failed && (
          <button type="button" onClick={() => setTick((n) => n + 1)} className={bigLine} role="alert"><RefreshCw className="w-5 h-5" />{t('dash.all.retry', { defaultValue: 'Some numbers didn’t load. Try again' })}</button>
        )}
        {show.money && <ExtraSales campaignId={campaignId} country={country} visits={r.repeatVisits} money={money} />}
        {show.latest && <Latest activities={activities} />}
      </div>
    </div>
  );
}

/** What customers who came back were worth: repeat visits times the usual spend. */
function ExtraSales({ campaignId, country, visits, money }: { campaignId: string; country: string | null; visits: number; money: (n: number) => string }) {
  const { t } = useTranslation();
  const toast = useToast();
  const [spend, setSpend] = useState<number | null>(null);
  const [input, setInput] = useState('');
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    getAverageSpend(campaignId).then((v) => { if (live) { setSpend(v); setInput(v === null ? '' : String(v)); } }).catch(() => {});
    return () => { live = false; };
  }, [campaignId]);
  const amount = Number(input.replace(',', '.').trim());
  const ok = input.trim() !== '' && Number.isFinite(amount) && amount > 0 && amount <= 100000;
  const save = async () => {
    if (!ok) return;
    setBusy(true);
    try { setSpend(await setAverageSpend(campaignId, amount)); setEditing(false); }
    catch { toast.error(t('dash.results.spendErr', { defaultValue: "Couldn't save. Please try again." })); }
    finally { setBusy(false); }
  };
  return (
    <Box id="money" title={t('dash.all.money', { defaultValue: 'Money from customers who came back' })}>
      {spend !== null && !editing ? (
        <>
          <div className="mt-2 text-[28px] leading-none font-bold tabular-nums" data-all-money>{t('dash.all.about', { amount: money(visits * spend), defaultValue: 'about {{amount}}' })}</div>
          <p className="mt-2 text-sm text-gray-600">
            {t('dash.all.how', { n: visits, spend: money(spend), defaultValue: '{{n}} visits, {{spend}} each.' })}{' '}
            <button type="button" onClick={() => setEditing(true)} className="font-semibold text-[#2F5BD8] hover:underline" data-all-spend-edit>{t('dash.all.change', { defaultValue: 'Change' })}</button>
          </p>
        </>
      ) : (
        <>
          <label htmlFor="avg-spend" className="block mt-1 mb-2 text-sm text-gray-700">{t('dash.all.ask', { defaultValue: 'How much does one customer usually spend?' })}</label>
          <div className="flex gap-2">
            <div className="relative flex-1 min-w-0">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500">{menuCurrency(country)}</span>
              <input id="avg-spend" inputMode="decimal" value={input} onChange={(e) => setInput(e.target.value)} placeholder="8.50" className={`${bigInput} !pl-14`} onKeyDown={(e) => { if (e.key === 'Enter') void save(); }} />
            </div>
            <button type="button" disabled={!ok || busy} onClick={() => void save()} className={`${bigDark} !w-auto shrink-0`} data-all-spend-save>{t('dash.easy.save', { defaultValue: 'Save' })}</button>
          </div>
        </>
      )}
    </Box>
  );
}

const LOOK = { STAMP: [Stamp, '#0EA5E9'], REDEEM: [Gift, '#16A34A'], JOIN: [UserPlus, '#7C3AED'], BLOCK: [Ban, '#D97706'], UNBLOCK: [Ban, '#64748B'] } as const;

/** The latest stamps, rewards and new customers. */
function Latest({ activities }: { activities: ActivityItem[] }) {
  const { t, i18n } = useTranslation();
  const [shown, setShown] = useState(5);
  const what = (a: ActivityItem) => (a.type === 'STAMP' ? t('dash.all.gotStamp', { defaultValue: 'Got a stamp' })
    : a.type === 'REDEEM' ? t('dash.all.gotReward', { defaultValue: 'Got the reward' })
      : a.type === 'JOIN' ? t('dash.all.joined', { defaultValue: 'New customer' })
        : a.type === 'BLOCK' ? t('dash.all.blocked', { defaultValue: 'Blocked' }) : t('dash.all.unblocked', { defaultValue: 'Unblocked' }));
  return (
    <Box id="latest" title={t('dash.all.latest', { defaultValue: 'What happened' })}>
      {activities.length === 0 && <p className="py-2 text-sm text-gray-600">{t('dash.easy.quiet', { defaultValue: 'Nothing here yet' })}</p>}
      <ul className="divide-y divide-[#EFEEEC]">
        {activities.slice(0, shown).map((a) => {
          const [Icon, tint] = LOOK[a.type as keyof typeof LOOK] ?? LOOK.STAMP;
          return (
            <li key={a.id} className="flex items-center gap-3 py-2.5" data-all-event={a.type}>
              <Chip icon={Icon} tint={tint} />
              <span className="flex-1 min-w-0">
                <span className="block text-[15px] font-medium truncate">{a.customerName || '–'}</span>
                <span className="block text-sm text-gray-600">{what(a)}{a.source === 'manual_dashboard' ? ` (${t('dash.all.byHand', { defaultValue: 'by hand' })})` : ''}{a.locationName ? `, ${a.locationName}` : ''}</span>
              </span>
              <span className="shrink-0 text-right text-sm text-gray-500 tabular-nums">
                {a.timestamp.toLocaleDateString(i18n.language, { day: 'numeric', month: 'short' })}<br />{a.timestamp.toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit' })}
              </span>
            </li>
          );
        })}
      </ul>
      {activities.length > shown && <button type="button" onClick={() => setShown((n) => n + 50)} className={`${bigLine} mt-3 mb-1`} data-all-more>{t('dash.cust.more', { defaultValue: 'Show more' })}</button>}
    </Box>
  );
}
