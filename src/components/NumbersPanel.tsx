import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowDown, ArrowUp, BarChart3, CalendarDays, ClipboardList, Gift, Repeat, Star, UserPlus, type LucideIcon } from 'lucide-react';
import type { ActivityItem } from '../types';
import { computeResults } from '../lib/results';
import { getMyInsights, type ShopInsights } from '../lib/insights';
import { Chip, EasyTitle, bigLine } from './easyUi';

type Period = 'today' | 'week' | 'month';

/** The period up to now, and the one before it (today: yesterday up to the same time). */
function rangeOf(period: Period) {
  const to = new Date();
  const from = new Date(to.getFullYear(), to.getMonth(), to.getDate());
  const days = period === 'today' ? 1 : period === 'week' ? 7 : 30;
  from.setDate(from.getDate() - (days - 1));
  const prevFrom = new Date(from); prevFrom.setDate(prevFrom.getDate() - days);
  const prevTo = new Date(to); prevTo.setDate(prevTo.getDate() - days);
  return { from, to, prevFrom, prevTo };
}

/** Numbers: how the shop is doing, in four numbers and one sentence. Everything else is behind "See all numbers". */
export function NumbersPanel({ campaignId, activities, showOrders, onOpenFeedback, onSeeAll }: {
  campaignId: string; activities: ActivityItem[]; showOrders: boolean; onOpenFeedback?: () => void; onSeeAll: () => void;
}) {
  const { t, i18n } = useTranslation();
  const [period, setPeriod] = useState<Period>('month');
  const range = useMemo(() => rangeOf(period), [period]);
  // Orders and feedback come from the server; without them the rest still shows.
  const [server, setServer] = useState<ShopInsights | null>(null);
  useEffect(() => {
    let live = true;
    setServer(null);
    getMyInsights(campaignId, range, null).then((r) => { if (live && r.ok) setServer(r.data); }).catch(() => {});
    return () => { live = false; };
  }, [campaignId, range]);

  const now = useMemo(() => computeResults(activities, range.from, range.to), [activities, range]);
  const before = useMemo(() => computeResults(activities, range.prevFrom, range.prevTo), [activities, range]);
  const tiles: Array<{ key: string; icon: LucideIcon; tint: string; label: string; n: number | null; prev: number }> = [
    { key: 'new', icon: UserPlus, tint: '#7C3AED', label: t('dash.easy.newCustomers', { defaultValue: 'new customers' }), n: now.newMembers, prev: before.newMembers },
    { key: 'back', icon: Repeat, tint: '#16A34A', label: t('dash.easy.cameBack', { defaultValue: 'came back' }), n: now.returningCustomers, prev: before.returningCustomers },
    { key: 'rewards', icon: Gift, tint: '#DB2777', label: t('dash.easy.rewardsGiven', { defaultValue: 'rewards given' }), n: now.rewardsRedeemed, prev: before.rewardsRedeemed },
    ...(showOrders ? [{ key: 'orders', icon: ClipboardList, tint: '#D97706', label: t('dash.easy.orders', { defaultValue: 'orders' }), n: server?.orders.count ?? null, prev: server?.orders.prevCount ?? 0 }] : []),
  ];

  // One sentence: the best news first, never a scolding.
  const empty = now.visits === 0 && now.newMembers === 0 && !server?.orders.count;
  const better = now.returningCustomers > before.returningCustomers ? 'back' : now.newMembers > before.newMembers ? 'new' : null;
  const good = {
    today: t('dash.easy.goodToday', { defaultValue: 'A good day!' }),
    week: t('dash.easy.goodWeek', { defaultValue: 'A good week!' }),
    month: t('dash.easy.goodMonth', { defaultValue: 'A good month!' }),
  }[period];
  const why = better === 'back' ? {
    today: t('dash.easy.moreBackToday', { defaultValue: 'More customers came back than yesterday.' }),
    week: t('dash.easy.moreBackWeek', { defaultValue: 'More customers came back than the week before.' }),
    month: t('dash.easy.moreBackMonth', { defaultValue: 'More customers came back than the month before.' }),
  }[period] : {
    today: t('dash.easy.moreNewToday', { defaultValue: 'You have more new customers than yesterday.' }),
    week: t('dash.easy.moreNewWeek', { defaultValue: 'You have more new customers than the week before.' }),
    month: t('dash.easy.moreNewMonth', { defaultValue: 'You have more new customers than the month before.' }),
  }[period];

  // Visits per weekday, Monday first.
  const days = useMemo(() => {
    const seen = new Set<string>();
    const n = [0, 0, 0, 0, 0, 0, 0];
    for (const a of activities) {
      const d = new Date(a.timestamp);
      if ((a.type !== 'STAMP' && a.type !== 'REDEEM') || d < range.from || d > range.to) continue;
      const key = `${a.cardId}|${d.toDateString()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      n[(d.getDay() + 6) % 7]++;
    }
    return n;
  }, [activities, range]);
  const top = Math.max(...days);
  const best = days.indexOf(top);
  // 1 Jan 2024 was a Monday.
  const dayName = (i: number, weekday: 'long' | 'short') => new Date(2024, 0, 1 + i).toLocaleDateString(i18n.language, { weekday });

  const feedback = server?.feedback;
  const comment = feedback?.recent.find((x) => x.message.trim());

  return (
    <div className="max-w-3xl" data-numbers>
      <EasyTitle right={(
        <div className="flex w-full sm:w-auto rounded-2xl bg-[#F1F1EF] p-1" role="tablist">
          {([['today', t('dash.easy.today', { defaultValue: 'Today' })], ['week', t('dash.easy.week', { defaultValue: 'Week' })], ['month', t('dash.easy.month', { defaultValue: 'Month' })]] as const).map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={period === id} onClick={() => setPeriod(id)} data-period={id}
              className={`flex-1 sm:flex-none sm:px-6 min-h-[44px] rounded-xl text-sm font-semibold transition ${period === id ? 'bg-white shadow-sm text-[#37352F]' : 'text-gray-600'}`}>{label}</button>
          ))}
        </div>
      )}>{t('dash.easy.myNumbers', { defaultValue: 'My numbers' })}</EasyTitle>

      {(empty || better) && (
        <div className={`rounded-2xl px-5 py-4 mb-3 ${empty ? 'bg-[#F7F7F5]' : 'bg-green-50'}`} data-numbers-says={empty ? 'empty' : better}>
          <div className="text-base font-semibold">{empty ? t('dash.easy.quiet', { defaultValue: 'Nothing here yet' }) : good}</div>
          <p className="mt-0.5 text-sm leading-snug text-gray-700">{empty ? t('dash.easy.quietText', { defaultValue: 'Give a stamp, and your numbers show up here.' }) : why}</p>
        </div>
      )}

      <div className={`grid grid-cols-2 gap-3 ${tiles.length === 4 ? 'lg:grid-cols-4' : 'md:grid-cols-3'}`}>
        {tiles.map((x) => {
          const diff = (x.n ?? 0) - x.prev;
          return (
            <div key={x.key} className="rounded-2xl border notion-border bg-white px-4 py-4" data-number={x.key}>
              <div className="flex items-start justify-between gap-2">
                <div className="text-[28px] leading-none font-bold tabular-nums">{x.n ?? '–'}</div>
                <Chip small icon={x.icon} tint={x.tint} />
              </div>
              <div className="mt-2 text-sm leading-snug">{x.label}</div>
              {x.n !== null && diff !== 0 && (
                <div className={`mt-1.5 inline-flex items-center gap-1 text-sm font-semibold ${diff > 0 ? 'text-green-700' : 'text-gray-600'}`}>
                  {diff > 0 ? <ArrowUp className="w-4 h-4" /> : <ArrowDown className="w-4 h-4" />}
                  {diff > 0 ? t('dash.easy.nMore', { n: diff, defaultValue: '{{n}} more' }) : t('dash.easy.nLess', { n: -diff, defaultValue: '{{n}} fewer' })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="grid md:grid-cols-2 gap-3 mt-3">
        {period !== 'today' && top > 0 && (
          <div className="rounded-2xl border notion-border bg-white px-5 py-4" data-busiest>
            <h2 className="flex items-center gap-3 text-[15px] font-semibold"><Chip small icon={CalendarDays} tint="#DB2777" />{t('dash.easy.busiest', { day: dayName(best, 'long'), defaultValue: '{{day}} is your busiest day' })}</h2>
            <div className="mt-4 flex items-end gap-2 h-28" aria-hidden="true">
              {days.map((n, i) => (
                <div key={i} className="flex-1 h-full flex flex-col justify-end items-center gap-2">
                  <div className={`w-full rounded-lg ${i === best ? 'bg-green-600' : 'bg-[#DAD9D5]'}`} style={{ height: `${Math.max(6, (n / top) * 100)}%` }} />
                  <span className={`text-sm ${i === best ? 'font-bold' : 'text-gray-600'}`}>{dayName(i, 'short').slice(0, 2)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
        {!!feedback?.count && feedback.avg !== null && (
          <div className="rounded-2xl border notion-border bg-white px-5 py-4" data-rating>
            <h2 className="text-[15px] font-semibold">
              {t('dash.easy.rating', { avg: feedback.avg.toLocaleString(i18n.language, { maximumFractionDigits: 1 }), defaultValue: '{{avg}} out of 5 stars' })}
              <Star className="inline w-5 h-5 ml-2 -mt-1 text-amber-500 fill-current" />
            </h2>
            {comment && <p className="mt-2 text-sm leading-snug text-gray-700 line-clamp-3">“{comment.message}”</p>}
            {onOpenFeedback && <button type="button" onClick={onOpenFeedback} className="mt-2 py-1 text-sm font-semibold text-[#2F5BD8] hover:underline">{t('dash.easy.readAll', { defaultValue: 'Read all' })}</button>}
          </div>
        )}
      </div>
      <button type="button" onClick={onSeeAll} className={`${bigLine} mt-3`} data-all-numbers><BarChart3 className="w-5 h-5" />{t('dash.easy.allNumbers', { defaultValue: 'See all numbers' })}</button>
    </div>
  );
}
