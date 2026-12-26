import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Ban, Check, ChevronRight, Download, Gift, Loader2, Plus, Search, Stamp, Trash2 } from 'lucide-react';
import type { ActivityItem, Location, UserCard } from '../types';
import { RevealableEmail } from './RevealableEmail';
import { BackLink, EasyAsk, EasyList, EasyTitle, bigDark, bigInput, bigLine } from './easyUi';

type Group = 'all' | 'reward' | 'close' | 'new' | 'gone' | 'blocked';
const DAY = 864e5;
const PAGE = 30;

/** Customers: find someone, open them, then give a stamp or a reward. */
export function CustomersPanel({ cards, activities, locations, maxStamps, busy, onStamp, onReward, onBlock, onDelete, onAdd, back, onBack }: {
  cards: UserCard[]; activities: ActivityItem[]; locations: Location[]; maxStamps: number;
  /** Cards with a stamp or reward on its way. */
  busy: Set<string>; onStamp: (id: string) => void; onReward: (id: string) => void;
  onBlock: (id: string) => void; onDelete: (id: string) => void;
  onAdd: (data: { firstName: string; surname: string; email: string }) => void;
  back?: string; onBack: () => void;
}) {
  const { t, i18n } = useTranslation();
  const [q, setQ] = useState('');
  const [group, setGroup] = useState<Group>('all');
  const [shown, setShown] = useState(PAGE);
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState<{ firstName: string; surname: string; email: string } | null>(null);
  const [asking, setAsking] = useState<'block' | 'delete' | null>(null);

  const goalOf = (c: UserCard) => c.maxStampsSnapshot ?? maxStamps;
  const day = (ms: number) => new Date(ms).toLocaleDateString(i18n.language, { day: 'numeric', month: 'long', year: 'numeric' });

  // Last stamp or reward of each customer.
  const lastVisit = useMemo(() => {
    const m = new Map<string, number>();
    for (const a of activities) {
      if (!a.cardId || (a.type !== 'STAMP' && a.type !== 'REDEEM')) continue;
      const ms = a.timestamp.getTime();
      if (ms > (m.get(a.cardId) ?? 0)) m.set(a.cardId, ms);
    }
    return m;
  }, [activities]);

  const groups = useMemo(() => {
    const now = Date.now();
    const g: Record<Group, UserCard[]> = { all: [], reward: [], close: [], new: [], gone: [], blocked: [] };
    for (const c of cards) {
      if (c.status !== 'ACTIVE' || c.deletionRequestedAt) { g.blocked.push(c); continue; }
      const goal = c.maxStampsSnapshot ?? maxStamps;
      g.all.push(c);
      if (c.currentStamps >= goal) g.reward.push(c);
      if (goal > 1 && c.currentStamps === goal - 1) g.close.push(c);
      if (c.joinedAt.getTime() >= now - 7 * DAY) g.new.push(c);
      // Signing up counts as a visit.
      if (Math.max(lastVisit.get(c.id) ?? 0, c.joinedAt.getTime()) < now - 30 * DAY) g.gone.push(c);
    }
    return g;
  }, [cards, lastVisit, maxStamps]);
  const names: Record<Group, string> = {
    all: t('dash.cust.all', { defaultValue: 'All' }),
    reward: t('dash.cust.reward', { defaultValue: 'Reward ready' }),
    close: t('dash.cust.close', { defaultValue: 'One stamp left' }),
    new: t('dash.cust.new', { defaultValue: 'New' }),
    gone: t('dash.cust.gone', { defaultValue: 'Not here for a month' }),
    blocked: t('dash.cust.blocked', { defaultValue: 'Blocked' }),
  };

  const text = q.trim().toLowerCase();
  const list = groups[group].filter((c) => !text || c.customerName.toLowerCase().includes(text) || (c.customerCode ?? '').toLowerCase().includes(text));

  const downloadList = () => {
    const esc = (v: unknown) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const header = ['Customer ID', 'Name', 'Email', 'Status', 'Joined', 'Stamps', 'Goal', 'Rewards redeemed', 'Last activity', 'Location'];
    const rows = list.map((c) => [
      c.customerCode, c.customerName, c.email, c.deletionRequestedAt ? 'Pending deletion' : c.status, c.joinedAt.toISOString().slice(0, 10),
      c.currentStamps, goalOf(c), c.rewardsRedeemed, lastVisit.has(c.id) ? new Date(lastVisit.get(c.id)!).toISOString().slice(0, 10) : '',
      locations.find((l) => l.id === c.joinedAtLocationId)?.name,
    ].map(esc).join(','));
    // BOM so Excel opens UTF-8 names (Müller) correctly.
    const url = URL.createObjectURL(new Blob(['\ufeff' + [header.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `customers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const title = t('dash.customers.title', { defaultValue: 'Customers' });

  // ---- Add someone ----
  if (adding) {
    const field = (key: 'firstName' | 'surname' | 'email', label: string, type = 'text') => (
      <label className="block">
        <span className="block mb-1.5 text-sm font-medium">{label}</span>
        <input type={type} autoFocus={key === 'firstName'} value={adding[key]} onChange={(e) => setAdding({ ...adding, [key]: e.target.value })} className={bigInput} data-customer-field={key} />
      </label>
    );
    return (
      <form className="max-w-xl" data-customer-add
        onSubmit={(e) => { e.preventDefault(); if (!adding.firstName.trim() || !adding.email.trim()) return; onAdd(adding); setAdding(null); }}>
        <BackLink label={title} onClick={() => setAdding(null)} />
        <EasyTitle>{t('dash.cust.add', { defaultValue: 'Add a customer' })}</EasyTitle>
        <div className="space-y-4">
        {field('firstName', t('dash.cust.firstName', { defaultValue: 'First name' }))}
        {field('surname', t('dash.cust.surname', { defaultValue: 'Last name' }))}
        {field('email', t('dash.cust.email', { defaultValue: 'Email' }), 'email')}
        <button type="submit" disabled={!adding.firstName.trim() || !adding.email.trim()} className={bigDark}>{t('dash.cust.addNow', { defaultValue: 'Add' })}</button>
        </div>
      </form>
    );
  }

  // ---- One customer ----
  const c = openId ? cards.find((x) => x.id === openId) : undefined;
  if (c) {
    const goal = goalOf(c);
    const blocked = c.status === 'BLOCKED';
    const ready = c.currentStamps >= goal;
    const last = lastVisit.get(c.id);
    const where = locations.length > 1 ? locations.find((l) => l.id === c.joinedAtLocationId)?.name : undefined;
    const facts: Array<[string, React.ReactNode]> = [
      [t('dash.cust.email', { defaultValue: 'Email' }), <RevealableEmail key="e" email={c.email || ''} />],
      [t('dash.cust.since', { defaultValue: 'Customer since' }), day(c.joinedAt.getTime())],
      [t('dash.cust.last', { defaultValue: 'Last visit' }), last ? day(last) : t('dash.cust.never', { defaultValue: 'Not yet' })],
      [t('dash.cust.got', { defaultValue: 'Rewards so far' }), c.rewardsRedeemed],
      ...(where ? [[t('dash.cust.where', { defaultValue: 'Joined at' }), where] as [string, React.ReactNode]] : []),
    ];
    return (
      <div className="max-w-xl" data-customer={c.id}>
        <BackLink label={title} onClick={() => { setOpenId(null); setAsking(null); }} />
        <EasyTitle right={c.customerCode ? <span className="text-sm text-gray-500 tabular-nums">{c.customerCode}</span> : undefined}>{c.customerName}</EasyTitle>
        <div className="rounded-2xl border notion-border bg-white px-5 py-5">
          <div className={`text-base font-semibold ${ready && !blocked ? 'text-green-700' : ''}`} data-customer-stamps={c.currentStamps}>
            {blocked ? names.blocked : ready ? names.reward : t('dash.cust.stamps', { n: c.currentStamps, goal, defaultValue: '{{n}} of {{goal}} stamps' })}
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5" aria-hidden="true">
            {Array.from({ length: goal }, (_, i) => (
              <span key={i} className={`w-7 h-7 rounded-full flex items-center justify-center ${i < c.currentStamps ? (blocked ? 'bg-gray-400 text-white' : 'bg-green-600 text-white') : 'border-2 border-[#E3E2DF]'}`}>
                {i < c.currentStamps && <Check className="w-4 h-4" strokeWidth={3} />}
              </span>
            ))}
          </div>
          {!blocked && (
            <button type="button" disabled={busy.has(c.id)} onClick={() => (ready ? onReward(c.id) : onStamp(c.id))} className={`${bigDark} mt-5`} data-customer-give={ready ? 'reward' : 'stamp'}>
              {busy.has(c.id) ? <Loader2 className="w-5 h-5 animate-spin" /> : ready ? <Gift className="w-5 h-5" /> : <Stamp className="w-5 h-5" />}
              {ready ? t('dash.cust.giveReward', { defaultValue: 'Give the reward' }) : t('dash.cust.giveStamp', { defaultValue: 'Give a stamp' })}
            </button>
          )}
        </div>
        {c.deletionRequestedAt && <p className="mt-3 rounded-2xl bg-amber-50 px-5 py-3 text-sm text-amber-900">{t('dash.cust.leaving', { defaultValue: 'This customer asked to be deleted. That happens within 24 hours.' })}</p>}
        <dl className="mt-3 rounded-2xl border notion-border bg-white divide-y divide-[#EFEEEC]">
          {facts.map(([k, v]) => (
            <div key={k} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-0.5 px-5 py-3 text-sm"><dt className="text-gray-600">{k}</dt><dd className="font-medium break-all">{v}</dd></div>
          ))}
        </dl>
        {asking ? (
          <div className="mt-3">
            <EasyAsk testId={asking} no={t('dash.easy.no', { defaultValue: 'No' })} onNo={() => setAsking(null)}
              title={asking === 'delete' ? t('dash.cust.askDelete', { name: c.customerName, defaultValue: 'Delete {{name}} for good?' }) : t('dash.cust.askBlock', { name: c.customerName, defaultValue: 'Block {{name}}?' })}
              text={asking === 'delete' ? t('dash.cust.deleteText', { defaultValue: 'The card and all stamps are gone. You can’t undo this.' }) : t('dash.cust.blockText', { defaultValue: 'They can’t collect stamps until you unblock them.' })}
              yes={asking === 'delete' ? t('dash.cust.yesDelete', { defaultValue: 'Delete' }) : t('dash.cust.yesBlock', { defaultValue: 'Block' })}
              onYes={() => { if (asking === 'delete') { onDelete(c.id); setOpenId(null); } else onBlock(c.id); setAsking(null); }} />
          </div>
        ) : (
          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 px-1">
            <button type="button" onClick={() => (blocked ? onBlock(c.id) : setAsking('block'))} disabled={!!c.deletionRequestedAt} className="inline-flex items-center gap-2 py-2 text-sm font-medium text-gray-600 hover:text-[#37352F] disabled:opacity-40" data-customer-block>
              <Ban className="w-4 h-4" />{blocked ? t('dash.cust.unblock', { defaultValue: 'Unblock' }) : t('dash.cust.yesBlock', { defaultValue: 'Block' })}
            </button>
            <button type="button" onClick={() => setAsking('delete')} className="inline-flex items-center gap-2 py-2 text-sm font-medium text-red-600 hover:text-red-700" data-customer-delete>
              <Trash2 className="w-4 h-4" />{t('dash.cust.yesDelete', { defaultValue: 'Delete' })}
            </button>
          </div>
        )}
      </div>
    );
  }

  // ---- Everyone ----
  return (
    <div className="max-w-3xl" data-customers>
      {back && <BackLink label={back} onClick={onBack} />}
      <EasyTitle right={(
        <button type="button" onClick={() => setAdding({ firstName: '', surname: '', email: '' })} className={`${bigLine} !w-auto !min-h-[44px]`} data-customer-new>
          <Plus className="w-5 h-5" />{t('dash.cust.addNow', { defaultValue: 'Add' })}
        </button>
      )}>{title}</EasyTitle>
      <label className="relative block">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setShown(PAGE); }} placeholder={t('dash.cust.search', { defaultValue: 'Name or number' })}
          className={`${bigInput} pl-12`} data-customer-search />
      </label>
      <div className="mt-3 -mx-6 px-6 md:mx-0 md:px-0 flex md:flex-wrap gap-2 overflow-x-auto no-scrollbar">
        {(Object.keys(names) as Group[]).filter((g) => g === 'all' || groups[g].length > 0).map((g) => (
          <button key={g} type="button" aria-pressed={group === g} onClick={() => { setGroup(g); setShown(PAGE); }} data-customer-group={g}
            className={`shrink-0 whitespace-nowrap rounded-full border px-4 min-h-[40px] text-sm font-medium transition ${group === g ? 'bg-[#37352F] text-white border-[#37352F]' : 'notion-border bg-white text-gray-700'}`}>
            {names[g]} <span className="opacity-60 tabular-nums">{groups[g].length}</span>
          </button>
        ))}
      </div>
      <div className="mt-4">
        {list.length === 0 ? (
          <p className="rounded-2xl bg-[#F7F7F5] px-5 py-6 text-sm text-gray-600">{cards.length === 0 ? t('dash.cust.none', { defaultValue: 'No customers yet. They show up here once they get your card.' }) : t('dash.cust.noMatch', { defaultValue: 'Nobody found.' })}</p>
        ) : (
          <EasyList>
            {list.slice(0, shown).map((x) => {
              const ready = x.currentStamps >= goalOf(x) && x.status === 'ACTIVE';
              return (
                <button key={x.id} type="button" onClick={() => setOpenId(x.id)} data-customer-row={x.id} className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-[#F7F7F5] transition">
                  <span className="flex-1 min-w-0">
                    <span className="block text-[15px] font-medium truncate">{x.customerName}</span>
                    <span className={`block text-sm ${ready ? 'font-medium text-green-700' : 'text-gray-600'}`}>
                      {ready ? names.reward : t('dash.cust.stamps', { n: x.currentStamps, goal: goalOf(x), defaultValue: '{{n}} of {{goal}} stamps' })}
                    </span>
                  </span>
                  <ChevronRight className="w-5 h-5 text-gray-400 shrink-0" />
                </button>
              );
            })}
          </EasyList>
        )}
      </div>
      {list.length > shown && <button type="button" onClick={() => setShown((n) => n + PAGE)} className={`${bigLine} mt-3`} data-customer-more>{t('dash.cust.more', { defaultValue: 'Show more' })}</button>}
      {list.length > 0 && (
        <button type="button" onClick={downloadList} className="mt-3 inline-flex items-center gap-2 px-1 py-2 text-sm font-medium text-gray-600 hover:text-[#37352F]" data-customer-download>
          <Download className="w-4 h-4" />{t('dash.cust.download', { defaultValue: 'Download this list' })}
        </button>
      )}
    </div>
  );
}
