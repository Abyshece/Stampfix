import { DissolveClear } from '../lib/motion';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Loader2, Plus, X, ExternalLink, AlertTriangle, CheckCircle2, Trash2, Table2, BarChart3, Search } from 'lucide-react';
import {
  loadFinances, saveCost, deleteCost, saveSettings, DEFAULT_SETTINGS,
  monthIndex, monthLabel, currentMonthIndex, toCad, chargeIn, monthlyEquivalent, spentTo, shareOf,
  perCustomer, buildPlan,
  type CostItem, type FinanceData, type FinanceSettings, type Payer, type Billing, type Currency,
} from '../lib/finances';
import { filterPill } from './adminUi';

// Payer colours (validated categorical slots 1-3; "Unassigned" is neutral grey).
const PAYER_COLOR = { Abhishek: '#637BEC', Mohit: '#B7F535', Company: '#373942', Unassigned: '#C6C9D4' } as const;
type Who = keyof typeof PAYER_COLOR;
const WHO: Who[] = ['Abhishek', 'Mohit', 'Company', 'Unassigned'];
const PAYERS: Payer[] = ['Abhishek', 'Mohit', 'Split', 'Company', 'Unassigned'];
const BILLING_LABEL: Record<Billing, string> = { monthly: 'Monthly', yearly: 'Yearly', one_time: 'One-off', usage: 'Usage (avg / month)' };
const CATEGORIES = ['Hosting & database', 'AI tools', 'Company & legal', 'App stores & wallets', 'Domain & email', 'Monitoring', 'Payments', 'Software', 'Hardware', 'Other'];

// Display currency for the whole page. All maths stays in CAD; amounts are
// converted only when shown.
type Show = 'CAD' | 'EUR';
const fmt = (n: number, digits: number, sym: string) =>
  `${n < 0 ? '−' : ''}${sym}${Math.abs(n).toLocaleString('en-CA', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
const MoneyCtx = createContext<(n: number, digits?: number) => string>((n, d = 0) => fmt(n, d, 'CA$'));
/** Formats a CAD amount in the currency picked at the top of the page. */
const useMoney = () => useContext(MoneyCtx);
function moneyFormatter(show: Show, eurCad: number) {
  return (n: number, digits = 0) => {
    const eur = fmt(n / eurCad, digits, '€');
    if (show === 'EUR') return eur;
    return fmt(n, digits, 'CA$');
  };
}

/** Which tool a row belongs to, for the filter: the first word of its name ("Claude", "Supabase" …). */
const toolOf = (c: CostItem) => c.name.split(/[\s(]/)[0];

const money = (amount: number, currency: Currency) =>
  `${currency === 'CAD' ? 'CA$' : currency === 'USD' ? 'US$' : '€'}${amount.toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/**
 * Admin > Finances: what the founders have spent, per tool, per month and per
 * person; what it takes to break even; and a month-by-month plan.
 */
export function FinancesAdmin({ readOnly }: { readOnly: boolean }) {
  const [data, setData] = useState<FinanceData | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [openCost, setOpenCost] = useState<Partial<CostItem> | null>(null);
  const [openMonth, setOpenMonth] = useState<number | null>(null);
  const [show, setShow] = useState<Show>(() => (localStorage.getItem('sf_fin_currency') === 'EUR' ? 'EUR' : 'CAD'));
  const pickShow = (v: Show) => { setShow(v); try { localStorage.setItem('sf_fin_currency', v); } catch { /* ignore */ } };

  const load = useCallback(() => {
    loadFinances().then((d) => { setData(d); setErr(null); })
      .catch((e) => { setErr((e as { message?: string })?.message || String(e)); setData(null); });
  }, []);
  useEffect(load, [load]);

  if (err) {
    return (
      <div>
        <Title />
        <div className="text-sm text-red-600 bg-red-50 border border-red-100 p-3 rounded-2xl">
          {/admin_finance_get|does not exist/i.test(err)
            ? 'The Finances SQL hasn’t been run yet (supabase/migrations/20261222000000_finances.sql). Paste it into the Supabase SQL Editor, then reload.'
            : err}
        </div>
      </div>
    );
  }
  if (!data) return <div><Title /><div className="flex items-center gap-2 text-gray-500 text-sm"><Loader2 className="w-4 h-4 animate-spin" /> Loading&hellip;</div></div>;

  return (
    <MoneyCtx.Provider value={moneyFormatter(show, data.settings.eur_cad)}>
    <div>
      <div className="flex flex-wrap items-start justify-between gap-x-6">
        <Title />
        <div className="flex rounded-full bg-[#F0F1F6] p-1" role="group" aria-label="Currency">
          {([['CAD', 'CA$'], ['EUR', '€']] as const).map(([v, label]) => (
            <button key={v} onClick={() => pickShow(v)}
              className={`rounded-full px-3.5 min-h-[32px] text-[13px] font-semibold transition ${show === v ? 'bg-[#373942] text-white' : 'text-gray-600 hover:text-[#373942]'}`}>{label}</button>
          ))}
        </div>
      </div>
      <Overview data={data} onOpenCost={setOpenCost} onOpenMonth={setOpenMonth} readOnly={readOnly} />
      {openCost && (
        <CostModal item={openCost} s={data.settings} readOnly={readOnly}
          onClose={() => setOpenCost(null)} onSaved={() => { setOpenCost(null); load(); }} />
      )}
      {openMonth !== null && (
        <MonthModal m={openMonth} data={data} onClose={() => setOpenMonth(null)}
          onOpenCost={(c) => { setOpenMonth(null); setOpenCost(c); }} />
      )}
    </div>
    </MoneyCtx.Provider>
  );
}

function Title() {
  return (
    <div className="min-w-0 flex-1">
      <h1 className="text-2xl md:text-3xl font-serif-display font-semibold mb-1">Finances</h1>
      <p className="text-gray-500 text-sm mb-6">What we’ve spent building Stampfix, who paid, and how many paying shops we need. Amounts are in Canadian dollars or euros (switch on the right).</p>
    </div>
  );
}

function Overview({ data, onOpenCost, onOpenMonth, readOnly }: {
  data: FinanceData; onOpenCost: (c: Partial<CostItem>) => void; onOpenMonth: (m: number) => void; readOnly: boolean;
}) {
  const cad = useMoney();
  const { costs } = data;
  const [s, setS] = useState<FinanceSettings>(data.settings);
  useEffect(() => setS(data.settings), [data.settings]);
  const now = currentMonthIndex();
  const first = costs.length ? Math.min(...costs.map((c) => monthIndex(c.start_month))) : now;
  const months = useMemo(() => Array.from({ length: Math.max(1, now - first + 1) }, (_, i) => first + i), [first, now]);

  const rows = useMemo(() => costs.map((c) => ({
    c, monthly: monthlyEquivalent(c, now, s), total: spentTo(c, now, s),
  })), [costs, s, now]);
  const totalSpent = rows.reduce((t, r) => t + r.total, 0);
  const burn = rows.reduce((t, r) => t + r.monthly, 0);

  // Filters for "What we pay for". Picking a founder shows their share: half of a "Split" cost.
  const [payerF, setPayerF] = useState<Payer | 'all'>('all');
  const [toolF, setToolF] = useState('all');
  const [catF, setCatF] = useState('all');
  const [q, setQ] = useState('');
  const [hideZero, setHideZero] = useState(false);
  const tools = useMemo(() => [...new Set(costs.map(toolOf))].sort(), [costs]);
  const cats = useMemo(() => [...new Set(costs.map((c) => c.category))].sort(), [costs]);
  const founderF = payerF === 'Abhishek' || payerF === 'Mohit';
  const shown = rows
    .filter(({ c }) => payerF === 'all' || c.paid_by === payerF || (founderF && c.paid_by === 'Split'))
    .filter(({ c }) => toolF === 'all' || toolOf(c) === toolF)
    .filter(({ c }) => catF === 'all' || c.category === catF)
    .filter(({ c }) => !q.trim() || `${c.name} ${c.vendor ?? ''} ${c.plan ?? ''} ${c.notes ?? ''}`.toLowerCase().includes(q.trim().toLowerCase()))
    .map((r) => (founderF && r.c.paid_by === 'Split' ? { ...r, monthly: r.monthly / 2, total: r.total / 2 } : r))
    .filter((r) => !hideZero || r.total > 0 || r.monthly > 0);
  const filtered = payerF !== 'all' || toolF !== 'all' || catF !== 'all' || q.trim() !== '' || hideZero;
  const shownSpent = shown.reduce((t, r) => t + r.total, 0);
  const shownMonthly = shown.reduce((t, r) => t + r.monthly, 0);
  const clearFilters = () => { setPayerF('all'); setToolF('all'); setCatF('all'); setQ(''); setHideZero(false); };
  const sel = 'px-3 py-1.5 text-sm border border-[#E1E3EA] rounded-full bg-white';
  const estimates = costs.filter((c) => c.status === 'estimate').length;

  const byMonth = useMemo(() => months.map((m) => {
    const parts = { Abhishek: 0, Mohit: 0, Company: 0, Unassigned: 0 };
    for (const c of costs) {
      const sh = shareOf(c.paid_by, chargeIn(c, m, s));
      for (const w of WHO) parts[w] += sh[w];
    }
    return { m, parts, total: WHO.reduce((t, w) => t + parts[w], 0) };
  }), [months, costs, s]);

  const perFounder = WHO.map((w) => ({
    w,
    total: costs.reduce((t, c) => t + shareOf(c.paid_by, spentTo(c, now, s))[w], 0),
    monthly: costs.reduce((t, c) => t + shareOf(c.paid_by, monthlyEquivalent(c, now, s))[w], 0),
  }));

  const full = perCustomer(s.price, s);
  const promo = perCustomer(s.promo_price, s);
  const breakEven = full.contribution > 0 ? Math.ceil(burn / full.contribution) : Infinity;
  const repayIn12 = full.contribution > 0 ? Math.ceil((burn + totalSpent / 12) / full.contribution) : Infinity;

  return (
    <>
      {estimates > 0 && (
        <div className="mb-5 flex items-start gap-2 text-sm text-amber-800 bg-amber-50 border border-amber-200 p-3 rounded-2xl">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{estimates} of {costs.length} costs are estimates. Click a row to put in the real amount, start month and who pays.</span>
        </div>
      )}

      {/* Headline numbers */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 mb-8">
        <Tile label="Spent so far" value={cad(totalSpent)} sub={`${months.length} months, since ${monthLabel(first)}`} />
        <Tile label="Received from shops" value={cad(s.revenue_to_date)} sub={`${fmt(s.revenue_to_date, 2, 'CA$')} in Stripe so far`} />
        <Tile label="Net spent" value={cad(totalSpent - s.revenue_to_date)} sub="spent minus received" />
        <Tile label="Spending per month now" value={cad(burn)} sub="yearly costs spread over 12 months" />
        <Tile label="Paying shops now" value={String(data.paying_customers)}
          sub={`${data.all_merchants} shops · ${data.pro_merchants} on Pro`} />
        <Tile label="Break-even" value={Number.isFinite(breakEven) ? `${breakEven} shops` : '—'}
          sub={`paying ${cad(s.price, 2)}/month`} strong />
      </div>

      {/* Per founder */}
      <Section title="Who has paid">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {perFounder.map(({ w, total, monthly }) => (
            <div key={w} className="rounded-2xl border notion-border bg-white p-3">
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: PAYER_COLOR[w] }} />{w === 'Company' ? 'Company account' : w}
              </div>
              <div className="text-xl font-semibold mt-1">{cad(total)}</div>
              <div className="text-[11px] text-gray-500">{cad(monthly)} / month now · {totalSpent ? Math.round((total / totalSpent) * 100) : 0}% of total</div>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-gray-500 mt-2">“Split” costs count half to each founder.</p>
      </Section>

      {/* Costs table */}
      <Section title="What we pay for" action={!readOnly && (
        <button onClick={() => onOpenCost({ billing: 'monthly', currency: 'USD', paid_by: 'Unassigned', status: 'estimate', category: 'Software', start_month: new Date().toISOString().slice(0, 10), amount: 0 })}
          className="flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-full bg-[#373942] text-white hover:bg-black">
          <Plus className="w-4 h-4" /> Add cost
        </button>
      )}>
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <label className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
<DissolveClear value={q} onClear={() => setQ('')} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search tools, plans, notes"
              className={`${sel} pl-8 w-56`} aria-label="Search costs" />
          </label>
          <select value={payerF} onChange={(e) => setPayerF(e.target.value as Payer | 'all')} className={sel} aria-label="Paid by">
            <option value="all">Everyone</option>
            {PAYERS.map((p) => <option key={p} value={p}>{p === 'Unassigned' ? 'Payer not set' : p === 'Split' ? 'Split 50/50' : `Paid by ${p}`}</option>)}
          </select>
          <select value={toolF} onChange={(e) => setToolF(e.target.value)} className={sel} aria-label="Tool">
            <option value="all">All tools</option>
            {tools.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select value={catF} onChange={(e) => setCatF(e.target.value)} className={sel} aria-label="Category">
            <option value="all">All categories</option>
            {cats.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <label className="flex items-center gap-1.5 text-sm text-gray-600">
            <input type="checkbox" className="mo-cb" checked={hideZero} onChange={(e) => setHideZero(e.target.checked)} /> Hide free tools
          </label>
          {filtered && <button onClick={clearFilters} className="text-xs text-gray-500 underline">Clear filters</button>}
        </div>
        {filtered && (
          <div className="mb-3 rounded-2xl bg-[#F4F5F9] border notion-border px-3 py-2 text-sm">
            <b>{cad(shownSpent, 2)}</b> spent so far on {shown.length} {shown.length === 1 ? 'item' : 'items'}
            {payerF !== 'all' && <> paid by <b>{payerF === 'Unassigned' ? 'nobody yet' : payerF}</b></>}
            {toolF !== 'all' && <> for <b>{toolF}</b></>}
            {catF !== 'all' && <> in <b>{catF}</b></>}
            {' · '}{cad(shownMonthly, 2)} a month now
            {founderF && <span className="text-gray-500"> (half of “Split” costs)</span>}
          </div>
        )}
        <div className="overflow-x-auto border notion-border rounded-2xl bg-white">
          <table className="w-full text-sm">
            <thead className="bg-[#F4F5F9] text-xs text-gray-500">
              <tr>
                <th className="px-3 py-2 text-left">Tool</th>
                <th className="hidden md:table-cell px-3 py-2 text-left">Paid by</th>
                <th className="hidden md:table-cell px-3 py-2 text-left">Billing</th>
                <th className="px-3 py-2 text-right">Per month</th>
                <th className="hidden md:table-cell px-3 py-2 text-left">Since</th>
                <th className="px-3 py-2 text-right">Spent so far</th>
                <th className="hidden md:table-cell px-3 py-2 text-left">Checked</th>
              </tr>
            </thead>
            <tbody>
              {shown.length === 0 && (
                <tr><td colSpan={7} className="px-3 py-6 text-center text-gray-500">Nothing matches these filters.</td></tr>
              )}
              {shown.map(({ c, monthly, total }) => (
                <tr key={c.id} onClick={() => onOpenCost(c)} className="border-t notion-border cursor-pointer hover:bg-[#FBFBFD]">
                  <td className="px-3 py-2.5">
                    <div className="font-medium">{c.name}</div>
                    <div className="text-[11px] text-gray-500">{c.category}{c.plan ? ` · ${c.plan}` : ''}{c.end_month ? ` · ended ${monthLabel(monthIndex(c.end_month))}` : ''}</div>
                  </td>
                  <td className="hidden md:table-cell px-3 py-2.5 text-xs"><PayerChip p={c.paid_by} /></td>
                  <td className="hidden md:table-cell px-3 py-2.5 text-xs text-gray-600">
                    {money(c.amount, c.currency)} <span className="text-gray-500">{BILLING_LABEL[c.billing].toLowerCase()}</span>
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{c.billing === 'one_time' ? <span className="text-gray-500">one-off</span> : cad(monthly, 2)}</td>
                  <td className="hidden md:table-cell px-3 py-2.5 text-xs text-gray-500 whitespace-nowrap">{monthLabel(monthIndex(c.start_month))}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums font-medium">{cad(total, 2)}</td>
                  <td className="hidden md:table-cell px-3 py-2.5"><StatusChip status={c.status} /></td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t-2 notion-border bg-[#FBFBFD] font-semibold">
              <tr>
                <td className="px-3 py-2.5">{filtered ? 'Total (filtered)' : 'Total'}</td>
                <td className="hidden md:table-cell" /><td className="hidden md:table-cell" />
                <td className="px-3 py-2.5 text-right tabular-nums">{cad(shownMonthly, 2)}</td>
                <td className="hidden md:table-cell" />
                <td className="px-3 py-2.5 text-right tabular-nums">{cad(shownSpent, 2)}</td>
                <td className="hidden md:table-cell" />
              </tr>
            </tfoot>
          </table>
        </div>
        <p className="text-[11px] text-gray-500 mt-2">US$ and € converted at {s.usd_cad} and {s.eur_cad} CAD (Bank of Canada, {s.fx_date}). Click a row for details or to edit.</p>
      </Section>

      <MonthlyChart byMonth={byMonth} onOpenMonth={onOpenMonth} />

      <UnitEconomics s={s} full={full} promo={promo} burn={burn} totalSpent={totalSpent} breakEven={breakEven} repayIn12={repayIn12} />

      <Plan costs={costs} s={s} setS={setS} payingNow={data.paying_customers} totalSpent={totalSpent - s.revenue_to_date} readOnly={readOnly} saved={data.settings} />
    </>
  );
}

function Section({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="mb-10">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-serif-display font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Tile({ label, value, sub, strong }: { label: string; value: string; sub?: string; strong?: boolean }) {
  return (
    <div className={`rounded-2xl border p-3 ${strong ? 'border-[#373942] bg-[#F4F5F9]' : 'notion-border bg-white'}`}>
      <div className="text-xs text-gray-500">{label}</div>
      <div className="text-2xl font-serif-display font-semibold tabular-nums">{value}</div>
      {sub && <div className="text-[11px] text-gray-500">{sub}</div>}
    </div>
  );
}

function PayerChip({ p }: { p: Payer }) {
  if (p === 'Split') {
    return <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full" style={{ background: PAYER_COLOR.Abhishek }} /><span className="w-2 h-2 rounded-full -ml-1" style={{ background: PAYER_COLOR.Mohit }} />Split</span>;
  }
  return <span className={`inline-flex items-center gap-1.5 ${p === 'Unassigned' ? 'text-gray-500' : ''}`}><span className="w-2 h-2 rounded-full" style={{ background: PAYER_COLOR[p] }} />{p === 'Unassigned' ? 'Not set' : p}</span>;
}

function StatusChip({ status }: { status: CostItem['status'] }) {
  return status === 'verified'
    ? <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-green-50 text-green-700"><CheckCircle2 className="w-3 h-3" />Verified</span>
    : <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-800"><AlertTriangle className="w-3 h-3" />Estimate</span>;
}

// ------------------------------------------------------------------ monthly chart

function MonthlyChart({ byMonth, onOpenMonth }: {
  byMonth: { m: number; parts: Record<Who, number>; total: number }[]; onOpenMonth: (m: number) => void;
}) {
  const cad = useMoney();
  const [asTable, setAsTable] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...byMonth.map((b) => b.total));
  const used = WHO.filter((w) => byMonth.some((b) => b.parts[w] > 0));
  const H = 180;

  return (
    <Section title="Spending by month" action={
      <button onClick={() => setAsTable(!asTable)} className="flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-full border notion-border bg-white text-gray-600 hover:bg-[#F4F5F9]">
        {asTable ? <><BarChart3 className="w-3.5 h-3.5" /> Chart</> : <><Table2 className="w-3.5 h-3.5" /> Table</>}
      </button>
    }>
      <div className="flex flex-wrap gap-4 mb-3 text-xs text-gray-600">
        {used.map((w) => <span key={w} className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full" style={{ background: PAYER_COLOR[w] }} />{w === 'Unassigned' ? 'Payer not set' : w}</span>)}
      </div>
      {asTable ? (
        <div className="overflow-x-auto border notion-border rounded-2xl bg-white">
          <table className="w-full text-sm">
            <thead className="bg-[#F4F5F9] text-xs text-gray-500">
              <tr><th className="px-3 py-2 text-left">Month</th>{used.map((w) => <th key={w} className="px-3 py-2 text-right">{w === 'Unassigned' ? 'Not set' : w}</th>)}<th className="px-3 py-2 text-right">Total</th></tr>
            </thead>
            <tbody>
              {byMonth.map((b) => (
                <tr key={b.m} onClick={() => onOpenMonth(b.m)} className="border-t notion-border cursor-pointer hover:bg-[#FBFBFD]">
                  <td className="px-3 py-2">{monthLabel(b.m, true)}</td>
                  {used.map((w) => <td key={w} className="px-3 py-2 text-right tabular-nums">{cad(b.parts[w], 2)}</td>)}
                  <td className="px-3 py-2 text-right tabular-nums font-medium">{cad(b.total, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="border notion-border rounded-3xl bg-white p-4">
          <div className="relative flex items-end gap-1.5" style={{ height: H + 24 }}>
            {/* recessive gridline at the top value */}
            <div className="absolute left-0 right-0 border-t border-dashed border-[#E1E3EA]" style={{ bottom: 24 + H }} />
            <div className="absolute right-0 text-[11px] text-gray-500 -translate-y-full" style={{ bottom: 24 + H }}>{cad(max)}</div>
            {byMonth.map((b) => (
              <button key={b.m} onClick={() => onOpenMonth(b.m)} onMouseEnter={() => setHover(b.m)} onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(b.m)} onBlur={() => setHover(null)}
                className="relative flex-1 h-full flex flex-col justify-end items-stretch min-w-[18px] group" aria-label={`${monthLabel(b.m, true)}: ${cad(b.total, 2)}`}>
                <div className="flex flex-col-reverse gap-[2px]" style={{ height: (b.total / max) * H }}>
                  {used.filter((w) => b.parts[w] > 0).map((w, i, arr) => (
                    <div key={w} style={{ flexGrow: b.parts[w], background: PAYER_COLOR[w], minHeight: 2, borderRadius: i === arr.length - 1 ? '4px 4px 0 0' : 0 }}
                      className={hover !== null && hover !== b.m ? 'opacity-60' : ''} />
                  ))}
                </div>
                <div className="h-6 pt-1.5 text-[11px] text-gray-500 text-center whitespace-nowrap">{monthLabel(b.m).replace(/ \d{4}$/, (y) => (b.m % 12 === 0 || b === byMonth[0] ? ` '${y.slice(-2)}` : ''))}</div>
                {hover === b.m && (
                  <div className="absolute z-10 bottom-full mb-1 left-1/2 -translate-x-1/2 bg-white border notion-border shadow-lg rounded-2xl p-2 text-left text-xs w-44 pointer-events-none">
                    <div className="font-medium mb-1">{monthLabel(b.m, true)}</div>
                    {used.filter((w) => b.parts[w] > 0).map((w) => (
                      <div key={w} className="flex justify-between gap-2"><span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full" style={{ background: PAYER_COLOR[w] }} />{w === 'Unassigned' ? 'Not set' : w}</span><span className="tabular-nums">{cad(b.parts[w], 2)}</span></div>
                    ))}
                    <div className="flex justify-between border-t notion-border mt-1 pt-1 font-medium"><span>Total</span><span className="tabular-nums">{cad(b.total, 2)}</span></div>
                  </div>
                )}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-gray-500 mt-2">Click a month to see what was paid. Yearly and one-off costs land in the month they were paid.</p>
        </div>
      )}
    </Section>
  );
}

// ------------------------------------------------------------------ unit economics

function UnitEconomics({ s, full, promo, burn, totalSpent, breakEven, repayIn12 }: {
  s: FinanceSettings; full: ReturnType<typeof perCustomer>; promo: ReturnType<typeof perCustomer>;
  burn: number; totalSpent: number; breakEven: number; repayIn12: number;
}) {
  const cad = useMoney();
  const life = s.churn_pct > 0 ? 100 / s.churn_pct : Infinity;
  const promoMonths = Math.min(s.promo_months, life);
  const ltv = Number.isFinite(life)
    ? promo.contribution * promoMonths + full.contribution * Math.max(0, life - promoMonths)
    : Infinity;
  const line = (label: string, a: string, b: string, hint?: string, bold?: boolean) => (
    <tr className={`border-t notion-border ${bold ? 'font-semibold' : ''}`}>
      <td className="px-3 py-2">{label}{hint && <div className="text-[11px] text-gray-500 font-normal">{hint}</div>}</td>
      <td className="px-3 py-2 text-right tabular-nums">{a}</td>
      <td className="px-3 py-2 text-right tabular-nums">{b}</td>
    </tr>
  );
  return (
    <Section title="Unit economics (one paying shop, per month)">
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="overflow-x-auto border notion-border rounded-2xl bg-white">
          <table className="w-full text-sm">
            <thead className="bg-[#F4F5F9] text-xs text-gray-500">
              <tr><th className="px-3 py-2 text-left" /><th className="px-3 py-2 text-right">Pro</th><th className="px-3 py-2 text-right">Promo (MYSTAMPFIX)</th></tr>
            </thead>
            <tbody>
              {line('Price the shop pays', cad(full.price, 2), cad(promo.price, 2), `promo lasts ${s.promo_months} months`)}
              {line('Stripe fee', cad(-full.fee, 2), cad(-promo.fee, 2), `${s.stripe_pct}% + ${cad(s.stripe_fixed, 2)} per payment`)}
              {line('We receive', cad(full.net, 2), cad(promo.net, 2))}
              {line('Running cost per shop', cad(-s.var_cost, 2), cad(-s.var_cost, 2), 'estimate: emails, database, wallet updates')}
              {line('Contribution per shop', cad(full.contribution, 2), cad(promo.contribution, 2), 'what is left to pay the fixed costs', true)}
              {line('Margin', `${Math.round(full.margin * 100)}%`, `${Math.round(promo.margin * 100)}%`)}
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-2 gap-3 content-start">
          <Tile strong label="Break-even (fixed costs covered)" value={Number.isFinite(breakEven) ? `${breakEven} shops` : '—'}
            sub={`${cad(burn)} a month ÷ ${cad(full.contribution, 2)} per shop`} />
          <Tile label="Also pay back what we spent, in 12 months" value={Number.isFinite(repayIn12) ? `${repayIn12} shops` : '—'}
            sub={`${cad(burn)} + ${cad(totalSpent)} ÷ 12, per month`} />
          <Tile label="While everyone is on the promo" value={promo.contribution > 0 ? `${Math.ceil(burn / promo.contribution)} shops` : '—'}
            sub={`at ${cad(promo.contribution, 2)} per shop`} />
          <Tile label="Lifetime value of a shop" value={Number.isFinite(ltv) ? cad(ltv) : '—'}
            sub={Number.isFinite(life) ? `stays ~${Math.round(life)} months at ${s.churn_pct}% cancelling a month` : 'no cancellations assumed'} />
        </div>
      </div>
      <p className="text-[11px] text-gray-500 mt-2">
        No marketing spend, so getting a shop costs us nothing extra today (payback is immediate). The Free plan (up to 50 customers) brings in no money; its cost is inside the fixed costs above.
        German shops pay €19.99 incl. VAT; this page uses the Canadian price.
      </p>
    </Section>
  );
}

// ------------------------------------------------------------------ plan

function Plan({ costs, s, setS, payingNow, totalSpent, readOnly, saved }: {
  costs: CostItem[]; s: FinanceSettings; setS: (s: FinanceSettings) => void; payingNow: number; totalSpent: number; readOnly: boolean; saved: FinanceSettings;
}) {
  const cad = useMoney();
  const [horizon, setHorizon] = useState(12);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const long = useMemo(() => buildPlan(costs, s, payingNow, 60, totalSpent), [costs, s, payingNow, totalSpent]);
  const plan = long.slice(0, horizon);
  const profitable = long.find((p) => p.net >= 0);
  const paidBack = long.find((p) => p.cumulative >= 0);
  const dirty = JSON.stringify(s) !== JSON.stringify(saved);

  const num = (k: keyof FinanceSettings, label: string, step = 1, suffix?: string) => (
    <label className="block">
      <span className="text-[11px] text-gray-500">{label}</span>
      <div className="flex items-center gap-1">
        <input type="number" step={step} value={s[k] as number} disabled={readOnly}
          onChange={(e) => setS({ ...s, [k]: e.target.value === '' ? 0 : Number(e.target.value) })}
          className="w-full px-2 py-1.5 text-sm border notion-border rounded-xl bg-white tabular-nums" />
        {suffix && <span className="text-xs text-gray-500">{suffix}</span>}
      </div>
    </label>
  );

  return (
    <Section title="Plan: the next months">
      <div className="border notion-border rounded-3xl bg-white p-4 mb-4">
        <div className="text-xs font-medium text-gray-500 mb-2">What we assume (change these to see the plan move)</div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {num('new_per_month', 'New paying shops a month', 1)}
          {num('churn_pct', 'Shops cancelling a month', 0.5, '%')}
          {num('promo_share_pct', 'New shops on the promo code', 5, '%')}
          {num('var_cost', 'Running cost per shop', 0.1, 'CA$')}
          {num('price', 'Pro price', 0.01, 'CA$')}
          {num('promo_price', 'Promo price', 0.01, 'CA$')}
          {num('promo_months', 'Promo months', 1)}
          {num('stripe_pct', 'Stripe fee', 0.1, '%')}
          {num('stripe_fixed', 'Stripe fee per payment', 0.01, 'CA$')}
          {num('usd_cad', 'US$ → CA$', 0.0001)}
          {num('eur_cad', '€ → CA$', 0.0001)}
          {num('revenue_to_date', 'Received from shops so far', 1, 'CA$')}
        </div>
        {!readOnly && (
          <div className="flex items-center gap-3 mt-3">
            <button disabled={!dirty || saving}
              onClick={() => { setSaving(true); setMsg(null); saveSettings(s).then(() => setMsg('Saved')).catch((e) => setMsg(e.message || String(e))).finally(() => setSaving(false)); }}
              className="text-sm px-3 py-1.5 rounded-full bg-[#373942] text-white disabled:opacity-40">{saving ? 'Saving…' : 'Save assumptions'}</button>
            {dirty && <button onClick={() => setS(saved)} className="text-xs text-gray-500 underline">Undo changes</button>}
            <button onClick={() => setS({ ...DEFAULT_SETTINGS, fx_date: s.fx_date, usd_cad: s.usd_cad, eur_cad: s.eur_cad })} className="text-xs text-gray-500 underline">Reset to defaults</button>
            {msg && <span className="text-xs text-gray-500">{msg}</span>}
          </div>
        )}
      </div>

      <div className="rounded-2xl bg-[#F4F5F9] border notion-border p-4 mb-4 text-sm leading-relaxed">
        Starting from <b>{payingNow}</b> paying shop{payingNow === 1 ? '' : 's'} and adding <b>{s.new_per_month}</b> a month:
        {' '}{profitable
          ? <>we stop losing money each month in <b>{monthLabel(profitable.m, true)}</b>, with about <b>{Math.round(profitable.customers)}</b> paying shops.</>
          : <>we don’t cover our monthly costs within 5 years. Try more shops a month or fewer cancellations.</>}
        {' '}{paidBack
          ? <>What we’ve spent so far, minus what shops have paid us ({cad(totalSpent)}), is paid back by <b>{monthLabel(paidBack.m, true)}</b>.</>
          : profitable ? <>What we’ve spent so far, minus what shops have paid us ({cad(totalSpent)}), isn’t paid back within 5 years.</> : null}
      </div>

      <div className="flex gap-2 mb-2">
        {[12, 24, 36].map((h) => (
          <button key={h} onClick={() => setHorizon(h)}
            className={filterPill(horizon === h)}>{h} months</button>
        ))}
      </div>
      <div className="overflow-x-auto border notion-border rounded-2xl bg-white">
        <table className="w-full text-sm">
          <thead className="bg-[#F4F5F9] text-xs text-gray-500">
            <tr>
              <th className="px-3 py-2 text-left">Month</th>
              <th className="px-3 py-2 text-right">Paying shops</th>
              <th className="px-3 py-2 text-right">Revenue</th>
              <th className="hidden md:table-cell px-3 py-2 text-right">Stripe fees</th>
              <th className="hidden md:table-cell px-3 py-2 text-right">Running costs</th>
              <th className="px-3 py-2 text-right">Tools & fees</th>
              <th className="px-3 py-2 text-right">Profit / loss</th>
              <th className="hidden md:table-cell px-3 py-2 text-right">Total since start</th>
            </tr>
          </thead>
          <tbody>
            {plan.map((p) => (
              <tr key={p.m} className="border-t notion-border">
                <td className="px-3 py-2 whitespace-nowrap">{monthLabel(p.m)}</td>
                <td className="px-3 py-2 text-right tabular-nums">{Math.round(p.customers)}{p.onPromo >= 0.5 && <span className="text-[11px] text-gray-500"> ({Math.round(p.onPromo)} promo)</span>}</td>
                <td className="px-3 py-2 text-right tabular-nums">{cad(p.revenue)}</td>
                <td className="hidden md:table-cell px-3 py-2 text-right tabular-nums text-gray-500">{cad(-p.stripeFees)}</td>
                <td className="hidden md:table-cell px-3 py-2 text-right tabular-nums text-gray-500">{cad(-p.varCosts)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-gray-500">{cad(-p.fixedCosts)}</td>
                <td className={`px-3 py-2 text-right tabular-nums font-medium ${p.net >= 0 ? 'text-green-700' : 'text-red-600'}`}>{cad(p.net)}</td>
                <td className={`hidden md:table-cell px-3 py-2 text-right tabular-nums ${p.cumulative >= 0 ? 'text-green-700' : 'text-gray-500'}`}>{cad(p.cumulative)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-gray-500 mt-2">
        A forecast, not a promise: it uses today’s cost list as it is (yearly renewals included), no salaries, no marketing, and no tax.
        “Total since start” begins at minus what we’ve spent so far, less what shops have already paid us.
      </p>
    </Section>
  );
}

// ------------------------------------------------------------------ pop-ups

function Modal({ title, onClose, children }: { title: React.ReactNode; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 bg-white border-b notion-border px-5 py-3 flex items-center justify-between">
          <div className="font-semibold">{title}</div>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-[#F0F1F6]" aria-label="Close"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

function CostModal({ item, s, readOnly, onClose, onSaved }: {
  item: Partial<CostItem>; s: FinanceSettings; readOnly: boolean; onClose: () => void; onSaved: () => void;
}) {
  const cad = useMoney();
  const isNew = !item.id;
  const [edit, setEdit] = useState(isNew);
  const [f, setF] = useState<Partial<CostItem>>(item);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const now = currentMonthIndex();
  const c = item as CostItem;

  const set = <K extends keyof CostItem>(k: K, v: CostItem[K]) => setF({ ...f, [k]: v });
  const run = (p: Promise<void>) => { setBusy(true); setError(null); p.then(onSaved).catch((e) => setError(e.message || String(e))).finally(() => setBusy(false)); };

  if (!edit && !isNew) {
    const history = Array.from({ length: Math.max(0, now - monthIndex(c.start_month) + 1) }, (_, i) => monthIndex(c.start_month) + i)
      .map((m) => ({ m, v: chargeIn(c, m, s) })).filter((h) => h.v > 0);
    const total = spentTo(c, now, s);
    return (
      <Modal title={c.name} onClose={onClose}>
        <div className="flex flex-wrap gap-2 mb-4"><StatusChip status={c.status} /><span className="text-[11px] px-2 py-0.5 rounded-full bg-[#F0F1F6] text-gray-600">{c.category}</span></div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm mb-5">
          <Def k="Vendor" v={c.vendor || '—'} />
          <Def k="Plan" v={c.plan || '—'} />
          <Def k="Paid by" v={<PayerChip p={c.paid_by} />} />
          <Def k="Price" v={`${money(c.amount, c.currency)} · ${BILLING_LABEL[c.billing]}`} />
          <Def k="Converted" v={cad(toCad(c.amount, c.currency, s), 2)} />
          <Def k="Per month now" v={c.billing === 'one_time' ? 'one-off' : cad(monthlyEquivalent(c, now, s), 2)} />
          <Def k="First payment" v={new Date(c.start_month + 'T00:00:00').toLocaleDateString('en-CA', { day: 'numeric', month: 'long', year: 'numeric' })} />
          <Def k="Ended" v={c.end_month ? monthLabel(monthIndex(c.end_month), true) : 'Still paying'} />
          <Def k="Spent so far" v={<b>{cad(total, 2)}</b>} />
          <Def k="Payments so far" v={String(history.length)} />
        </dl>
        {c.notes && <p className="text-sm text-gray-600 bg-[#F4F5F9] rounded-2xl p-3 mb-4 whitespace-pre-line">{c.notes}</p>}
        {c.url && <a href={c.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-[#4058C8] hover:underline mb-4">Open billing page <ExternalLink className="w-3.5 h-3.5" /></a>}
        {history.length > 0 && (
          <div className="border notion-border rounded-2xl overflow-hidden mb-4">
            <table className="w-full text-sm">
              <thead className="bg-[#F4F5F9] text-xs text-gray-500"><tr><th className="px-3 py-1.5 text-left">Month</th><th className="px-3 py-1.5 text-right">Paid</th></tr></thead>
              <tbody>{history.map((h) => <tr key={h.m} className="border-t notion-border"><td className="px-3 py-1.5">{monthLabel(h.m, true)}</td><td className="px-3 py-1.5 text-right tabular-nums">{cad(h.v, 2)}</td></tr>)}</tbody>
            </table>
          </div>
        )}
        {!readOnly && <button onClick={() => setEdit(true)} className="text-sm px-3 py-1.5 rounded-full bg-[#373942] text-white">Edit</button>}
      </Modal>
    );
  }

  const input = 'w-full px-3 py-2 text-sm border border-[#E1E3EA] rounded-2xl bg-white';
  return (
    <Modal title={isNew ? 'Add a cost' : `Edit ${c.name}`} onClose={onClose}>
      <div className="grid grid-cols-2 gap-3 text-sm">
        <Field label="Name" wide><input className={input} value={f.name ?? ''} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Figma" /></Field>
        <Field label="Vendor"><input className={input} value={f.vendor ?? ''} onChange={(e) => set('vendor', e.target.value)} /></Field>
        <Field label="Plan"><input className={input} value={f.plan ?? ''} onChange={(e) => set('plan', e.target.value)} /></Field>
        <Field label="Category">
          <select className={input} value={f.category} onChange={(e) => set('category', e.target.value)}>
            {[...new Set([...CATEGORIES, f.category ?? 'Other'])].map((x) => <option key={x}>{x}</option>)}
          </select>
        </Field>
        <Field label="Paid by">
          <select className={input} value={f.paid_by} onChange={(e) => set('paid_by', e.target.value as Payer)}>
            {PAYERS.map((p) => <option key={p} value={p}>{p === 'Unassigned' ? 'Not set' : p === 'Split' ? 'Split 50/50' : p}</option>)}
          </select>
        </Field>
        <Field label="Amount">
          <div className="flex gap-1.5">
            <input type="number" step="0.01" min="0" className={input} value={f.amount ?? 0} onChange={(e) => set('amount', Number(e.target.value))} />
            <select className={`${input} w-24`} value={f.currency} onChange={(e) => set('currency', e.target.value as Currency)}>
              <option>CAD</option><option>USD</option><option>EUR</option>
            </select>
          </div>
        </Field>
        <Field label="Billing">
          <select className={input} value={f.billing} onChange={(e) => set('billing', e.target.value as Billing)}>
            {(Object.keys(BILLING_LABEL) as Billing[]).map((b) => <option key={b} value={b}>{BILLING_LABEL[b]}</option>)}
          </select>
        </Field>
        <Field label="First payment date"><input type="date" className={input} value={(f.start_month ?? '').slice(0, 10)} onChange={(e) => set('start_month', e.target.value)} /></Field>
        <Field label="End month (blank = still paying)"><input type="month" className={input} value={(f.end_month ?? '').slice(0, 7)} onChange={(e) => set('end_month', e.target.value ? `${e.target.value}-01` : null)} /></Field>
        <Field label="Checked?">
          <select className={input} value={f.status} onChange={(e) => set('status', e.target.value as CostItem['status'])}>
            <option value="estimate">Estimate</option><option value="verified">Verified (matches the invoice)</option>
          </select>
        </Field>
        <Field label="Billing page link"><input className={input} value={f.url ?? ''} onChange={(e) => set('url', e.target.value)} placeholder="https://" /></Field>
        <Field label="Notes" wide><textarea rows={3} className={input} value={f.notes ?? ''} onChange={(e) => set('notes', e.target.value)} /></Field>
      </div>
      <p className="text-[11px] text-gray-500 mt-2">Price went up or plan changed? Set an end month here and add a new row from the new month, so past months keep the old price.</p>
      {error && <div className="mt-3 text-sm text-red-600">{error}</div>}
      <div className="flex items-center gap-2 mt-4">
        <button disabled={busy || !f.name || !f.start_month} onClick={() => run(saveCost(f))}
          className="text-sm px-3 py-1.5 rounded-full bg-[#373942] text-white disabled:opacity-40">{busy ? 'Saving…' : 'Save'}</button>
        <button onClick={() => (isNew ? onClose() : (setF(item), setEdit(false)))} className="text-sm px-3 py-1.5 rounded-full border notion-border">Cancel</button>
        {!isNew && (
          <button disabled={busy} onClick={() => { if (window.confirm(`Delete ${c.name}?`)) run(deleteCost(c.id)); }}
            className="ml-auto flex items-center gap-1 text-sm px-3 py-1.5 rounded-full text-red-600 hover:bg-red-50"><Trash2 className="w-4 h-4" /> Delete</button>
        )}
      </div>
    </Modal>
  );
}

function MonthModal({ m, data, onClose, onOpenCost }: { m: number; data: FinanceData; onClose: () => void; onOpenCost: (c: CostItem) => void }) {
  const cad = useMoney();
  const s = data.settings;
  const items = data.costs.map((c) => ({ c, v: chargeIn(c, m, s) })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  const total = items.reduce((t, x) => t + x.v, 0);
  return (
    <Modal title={`Paid in ${monthLabel(m, true)}`} onClose={onClose}>
      {items.length === 0 ? <p className="text-sm text-gray-500">Nothing paid this month.</p> : (
        <div className="border notion-border rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-[#F4F5F9] text-xs text-gray-500"><tr><th className="px-3 py-2 text-left">Tool</th><th className="px-3 py-2 text-left">Paid by</th><th className="px-3 py-2 text-right">Amount</th></tr></thead>
            <tbody>
              {items.map(({ c, v }) => (
                <tr key={c.id} onClick={() => onOpenCost(c)} className="border-t notion-border cursor-pointer hover:bg-[#FBFBFD]">
                  <td className="px-3 py-2">{c.name} <span className="text-[11px] text-gray-500">{BILLING_LABEL[c.billing].toLowerCase()}</span></td>
                  <td className="px-3 py-2 text-xs"><PayerChip p={c.paid_by} /></td>
                  <td className="px-3 py-2 text-right tabular-nums">{cad(v, 2)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t-2 notion-border font-semibold"><tr><td className="px-3 py-2" colSpan={2}>Total</td><td className="px-3 py-2 text-right tabular-nums">{cad(total, 2)}</td></tr></tfoot>
          </table>
        </div>
      )}
    </Modal>
  );
}

function Def({ k, v }: { k: string; v: React.ReactNode }) {
  return <div><dt className="text-[11px] text-gray-500">{k}</dt><dd>{v}</dd></div>;
}

function Field({ label, wide, children }: { label: string; wide?: boolean; children: React.ReactNode }) {
  return <label className={`block ${wide ? 'col-span-2' : ''}`}><span className="text-[11px] text-gray-500">{label}</span>{children}</label>;
}
