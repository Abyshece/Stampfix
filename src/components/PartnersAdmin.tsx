import { TableSkeleton } from '../lib/motion';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Handshake, Loader2, Plus, Copy, ChevronDown, ChevronRight } from 'lucide-react';
import { useToast } from './ToastProvider';
import { Dialog, inputCls, btnDark, btnLight } from './addonsUi';
import { Pill } from './outreach/common';
import {
  adminPartnersOverview, adminSavePartner, adminRejectPartnerApplication, adminLinkPartnerShop, adminSetPartnerShop,
  adminPartnerPayout, partnerLink, PARTNER_KINDS, PARTNER_PCT,
  type PartnersOverview, type Partner, type PartnerApplication, type PartnerDraft, type PartnerShop,
} from '../lib/partners';

const KIND: Record<string, string> = {
  pos: 'POS / payments', web: 'Web / agency', accounting: 'Accounting', roaster: 'Coffee roaster',
  supplier: 'Supplier', agency: 'Marketing / print', other: 'Other',
};
const SHOP_STATUS: Record<PartnerShop['status'], [string, string]> = {
  active: ['Counts', 'bg-green-50 text-green-700'],
  flagged: ['Needs a look', 'bg-amber-50 text-amber-800'],
  rejected: ['Rejected', 'bg-red-50 text-red-700'],
};

const money = (cents: number, cur: string) => {
  try { return new Intl.NumberFormat('en', { style: 'currency', currency: cur.toUpperCase() }).format(cents / 100); }
  catch { return `${(cents / 100).toFixed(2)} ${cur.toUpperCase()}`; }
};
const moneys = (m: Record<string, number>) => Object.entries(m).filter(([, v]) => v !== 0).map(([c, v]) => money(v, c)).join(' + ');
const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const sumBy = (partners: Partner[], key: 'ready' | 'held' | 'paid') =>
  partners.reduce<Record<string, number>>((acc, p) => {
    Object.entries(p.balances).forEach(([c, b]) => { acc[c] = (acc[c] ?? 0) + b[key]; });
    return acc;
  }, {});

/** A code from the company or name: letters and digits, 4 to 12 of them. */
const suggestCode = (s: string) => {
  const c = s.normalize('NFKD').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 12);
  return c.length >= 4 ? c : (c + 'PARTNER').slice(0, 8);
};

const words = (e: unknown) => {
  const m = e instanceof Error ? e.message : String(e ?? '');
  if (/Not authorised|Forbidden/i.test(m)) return 'Only full admins can do this.';
  if (/code_invalid/.test(m)) return 'The code needs 4 to 16 letters or digits.';
  if (/code_taken/.test(m)) return 'Another partner has that code.';
  if (/name_email_required/.test(m)) return 'Add a name and an email.';
  if (/shop_not_found/.test(m)) return 'No shop with that email.';
  if (/already_linked/.test(m)) return 'That shop already belongs to a partner.';
  if (/has_shop_referral/.test(m)) return 'That shop was invited by another shop (Referrals).';
  if (/nothing_ready/.test(m)) return 'Nothing is ready to pay yet.';
  return m || 'Something went wrong. Please try again.';
};

/**
 * Admin > Partners: applications from stampfix.app/partners, approved partners and their links,
 * the shops they brought, and what they have earned. Money is sent by hand; "Mark paid" records it.
 */
export function PartnersAdmin({ readOnly }: { readOnly: boolean }) {
  const toast = useRef(useToast()).current;
  const [data, setData] = useState<PartnersOverview | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [editing, setEditing] = useState<PartnerDraft | null>(null);
  const [linking, setLinking] = useState<Partner | null>(null);
  const [paying, setPaying] = useState<{ partner: Partner; currency: string } | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [showDone, setShowDone] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(() => {
    adminPartnersOverview().then((d) => { setData(d); setErr(null); }).catch((e) => setErr(e instanceof Error ? e.message : String(e)));
  }, []);
  useEffect(load, [load]);

  if (err && !data) {
    return (
      <div className="max-w-xl">
        <h1 className="text-2xl font-semibold text-[#37352F] mb-2">Partners</h1>
        <p className="text-sm text-red-600">{words(err)}</p>
        <p className="text-sm text-gray-500 mt-2">If this is the first time, the partners database update may not be applied yet.</p>
      </div>
    );
  }
  if (!data) return <TableSkeleton />;

  const fresh = data.applications.filter((a) => a.status === 'new');
  const done = data.applications.filter((a) => a.status !== 'new');
  const shops = data.partners.flatMap((p) => p.shops);
  const fromApp = (a: PartnerApplication): PartnerDraft => ({
    id: null, code: suggestCode(a.company || a.name), name: a.name, email: a.email, company: a.company ?? '', kind: a.kind,
    country: a.country ?? '', commission_pct: PARTNER_PCT, commission_months: null, payout_details: '', notes: a.message ?? '',
    status: 'active', application: a.id,
  });
  const blank: PartnerDraft = {
    id: null, code: '', name: '', email: '', company: '', kind: 'other', country: '', commission_pct: PARTNER_PCT,
    commission_months: null, payout_details: '', notes: '', status: 'active', application: null,
  };
  const fromPartner = (p: Partner): PartnerDraft => ({
    id: p.id, code: p.code, name: p.name, email: p.email, company: p.company ?? '', kind: p.kind, country: p.country ?? '',
    commission_pct: Number(p.commission_pct), commission_months: p.commission_months, payout_details: p.payout_details ?? '',
    notes: p.notes ?? '', status: p.status, application: null,
  });
  const copy = (code: string) => {
    navigator.clipboard?.writeText(partnerLink(code)).then(() => toast.success('Link copied'), () => {});
  };

  return (
    <div className="space-y-6">
      <header className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2"><Handshake className="w-5 h-5 text-[#37352F]" /><h1 className="text-2xl font-semibold text-[#37352F]">Partners</h1></div>
          <p className="text-gray-500 mt-1 text-sm max-w-2xl">
            People outside Stampfix bring shops with their link (stampfix.app/p/CODE) and earn a share of every Pro payment, {PARTNER_PCT}% by default.
            Each payment is held 30 days for refunds, then it is ready to pay. Send the money by PayPal or bank, then press Mark paid.
          </p>
        </div>
        {!readOnly && <button type="button" className={btnDark} onClick={() => setEditing(blank)}><Plus className="w-4 h-4" /> Add partner</button>}
      </header>

      <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {([
          ['New applications', String(fresh.length)],
          ['Partners', String(data.partners.filter((p) => p.status === 'active').length)],
          ['Shops brought', String(shops.length)],
          ['Shops paying', String(shops.filter((s) => s.first_paid_at && s.plan === 'pro' && s.status !== 'rejected').length)],
          ['Ready to pay', moneys(sumBy(data.partners, 'ready')) || '0'],
          ['Paid so far', moneys(sumBy(data.partners, 'paid')) || '0'],
        ] as const).map(([k, v]) => (
          <div key={k} className="bg-white border notion-border rounded-xl px-3 py-2.5 min-w-0">
            <dt className="text-xs text-gray-500">{k}</dt>
            <dd className="text-lg font-semibold text-[#37352F] tabular-nums break-words" data-stat={k}>{v}</dd>
          </div>
        ))}
      </dl>

      {/* Applications */}
      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-[#37352F]">Applications</h2>
        {fresh.length === 0 && <p className="text-sm text-gray-500 bg-white border notion-border rounded-xl px-5 py-6 text-center">No new applications. They come from stampfix.app/partners.</p>}
        <ul className="space-y-2">
          {(showDone ? [...fresh, ...done] : fresh).map((a) => (
            <li key={a.id} className="bg-white border notion-border rounded-xl p-4" data-application={a.email}>
              <div className="flex items-start gap-3 flex-wrap">
                <div className="min-w-0 flex-1">
                  <div className="font-medium text-[#37352F] break-words">{a.name}{a.company ? ` · ${a.company}` : ''}</div>
                  <div className="text-xs text-gray-500 break-all">
                    {[a.email, KIND[a.kind] ?? a.kind, [a.city, a.country].filter(Boolean).join(', '), a.shops ? `${a.shops} shops` : null, a.lang?.toUpperCase()].filter(Boolean).join(' · ')}
                  </div>
                  {a.website && <div className="text-xs text-gray-500 break-all mt-0.5">{a.website}</div>}
                  {a.message && <p className="text-sm text-gray-600 mt-2 whitespace-pre-wrap break-words">{a.message}</p>}
                </div>
                <div className="text-right shrink-0 ml-auto">
                  {a.status !== 'new' && <Pill cls={a.status === 'approved' ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}>{a.status === 'approved' ? 'Approved' : 'Rejected'}</Pill>}
                  <div className="text-[11px] text-gray-400 mt-1">{day(a.created_at)}</div>
                </div>
              </div>
              {!readOnly && a.status === 'new' && (
                <div className="mt-3 flex gap-2 justify-end flex-wrap">
                  <button type="button" className={btnLight} disabled={busy === a.id} onClick={async () => {
                    setBusy(a.id);
                    try { await adminRejectPartnerApplication(a.id); toast.success('Application rejected'); load(); }
                    catch (e) { toast.error(words(e)); }
                    setBusy(null);
                  }}>Reject</button>
                  <button type="button" className={btnDark} onClick={() => setEditing(fromApp(a))}>Approve…</button>
                </div>
              )}
            </li>
          ))}
        </ul>
        {done.length > 0 && <button type="button" className="text-xs text-gray-500 underline" onClick={() => setShowDone((v) => !v)}>{showDone ? 'Hide' : 'Show'} {done.length} answered</button>}
      </section>

      {/* Partners */}
      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-[#37352F]">Partners</h2>
        {data.partners.length === 0 && <p className="text-sm text-gray-500 bg-white border notion-border rounded-xl px-5 py-6 text-center">No partners yet. Approve an application or add one by hand.</p>}
        <ul className="space-y-2">
          {data.partners.map((p) => {
            const isOpen = open === p.id;
            const payingCount = p.shops.filter((s) => s.first_paid_at && s.plan === 'pro' && s.status !== 'rejected').length;
            const flagged = p.shops.filter((s) => s.status === 'flagged').length;
            return (
              <li key={p.id} className="bg-white border notion-border rounded-xl" data-partner={p.code}>
                <div className="p-4 flex items-start gap-3 flex-wrap">
                  <button type="button" className="mt-0.5 text-gray-400" onClick={() => setOpen(isOpen ? null : p.id)} aria-label={isOpen ? 'Hide shops' : 'Show shops'}>
                    {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-[#37352F] break-words">
                      {p.company || p.name} {p.status === 'ended' && <Pill cls="bg-gray-100 text-gray-500">Ended</Pill>} {flagged > 0 && <Pill cls="bg-amber-50 text-amber-800">{flagged} to check</Pill>}
                    </div>
                    <div className="text-xs text-gray-500 break-all">{[p.company ? p.name : null, p.email, KIND[p.kind] ?? p.kind, p.country].filter(Boolean).join(' · ')}</div>
                    <button type="button" className="mt-1.5 inline-flex items-center gap-1 text-xs font-mono text-[#37352F] bg-[#F7F7F5] rounded px-2 py-1" onClick={() => copy(p.code)}>
                      stampfix.app/p/{p.code} <Copy className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="text-right text-xs text-gray-500 space-y-0.5 shrink-0 ml-auto">
                    <div><b className="text-[#37352F]">{Number(p.commission_pct)}%</b> {p.commission_months ? `for ${p.commission_months} months` : 'for life'}</div>
                    <div>{p.shops.length} shops · {payingCount} paying</div>
                    {Object.entries(p.balances).map(([c, b]) => (
                      <div key={c}>
                        <span className="text-green-700 font-medium">{money(b.ready, c)} ready</span>
                        {b.held !== 0 && <> · {money(b.held, c)} held</>}
                        {b.paid !== 0 && <> · {money(b.paid, c)} paid</>}
                      </div>
                    ))}
                  </div>
                </div>
                {!readOnly && (
                  <div className="px-4 pb-4 flex gap-2 justify-end flex-wrap">
                    <button type="button" className={btnLight} onClick={() => setEditing(fromPartner(p))}>Edit</button>
                    <button type="button" className={btnLight} onClick={() => setLinking(p)}>Add a shop by hand</button>
                    {Object.entries(p.balances).filter(([, b]) => b.ready > 0).map(([c, b]) => (
                      <button key={c} type="button" className={btnDark} onClick={() => setPaying({ partner: p, currency: c })}>Mark {money(b.ready, c)} paid</button>
                    ))}
                  </div>
                )}
                {isOpen && (
                  <div className="border-t notion-border px-4 py-3 space-y-3">
                    {p.payout_details && <p className="text-xs text-gray-600"><b>Pay to:</b> {p.payout_details}</p>}
                    {p.notes && <p className="text-xs text-gray-500 whitespace-pre-wrap">{p.notes}</p>}
                    {p.shops.length === 0 ? <p className="text-sm text-gray-500">No shops yet.</p> : (
                      <ul className="divide-y notion-border">
                        {p.shops.map((s) => (
                          <li key={s.id} className="py-2 flex items-start gap-3 flex-wrap text-sm">
                            <div className="min-w-0 flex-1">
                              <div className="text-[#37352F] break-words">{s.name || '(no name)'}</div>
                              <div className="text-xs text-gray-500 break-all">
                                {[s.merchant_code, s.email, s.plan === 'pro' ? 'Pro' : 'Free', `joined ${day(s.created_at)}`, s.source === 'admin' ? 'added by hand' : null,
                                  s.first_paid_at ? `first paid ${day(s.first_paid_at)}` : null].filter(Boolean).join(' · ')}
                              </div>
                              {s.reason && <div className="text-xs text-amber-800 mt-0.5">{s.reason === 'same_email' ? 'Same email as the partner' : s.reason}</div>}
                            </div>
                            <div className="text-right shrink-0 space-y-1">
                              <Pill cls={SHOP_STATUS[s.status][1]}>{SHOP_STATUS[s.status][0]}</Pill>
                              {moneys(s.earned) && <div className="text-xs text-gray-500">earned {moneys(s.earned)}</div>}
                              {!readOnly && s.status !== 'active' && (
                                <button type="button" className="block ml-auto text-xs underline text-gray-600" disabled={busy === s.id} onClick={async () => {
                                  setBusy(s.id);
                                  try { await adminSetPartnerShop(s.id, 'active'); toast.success('It counts now'); load(); } catch (e) { toast.error(words(e)); }
                                  setBusy(null);
                                }}>Let it count</button>
                              )}
                              {!readOnly && s.status !== 'rejected' && (
                                <button type="button" className="block ml-auto text-xs underline text-red-600" disabled={busy === s.id} onClick={async () => {
                                  setBusy(s.id);
                                  try { await adminSetPartnerShop(s.id, 'rejected', 'rejected by admin'); toast.success('Rejected. Unpaid commission cancelled.'); load(); } catch (e) { toast.error(words(e)); }
                                  setBusy(null);
                                }}>Reject</button>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                    {p.payouts.length > 0 && (
                      <div>
                        <div className="text-[11px] uppercase tracking-wide text-gray-400 mb-1">Payouts</div>
                        <ul className="text-xs text-gray-600 space-y-0.5">
                          {p.payouts.map((o) => <li key={o.id}>{day(o.paid_at)} · {money(o.amount_cents, o.currency)}{o.method ? ` · ${o.method}` : ''}{o.reference ? ` · ${o.reference}` : ''}</li>)}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {editing && <PartnerDialog draft={editing} onClose={() => setEditing(null)} onDone={(msg) => { setEditing(null); toast.success(msg); load(); }} />}
      {linking && <LinkDialog partner={linking} onClose={() => setLinking(null)} onDone={() => { setLinking(null); toast.success('Shop added. Its next payments count.'); load(); }} />}
      {paying && <PayDialog partner={paying.partner} currency={paying.currency} onClose={() => setPaying(null)} onDone={(c) => { setPaying(null); toast.success(`Recorded ${money(c, paying.currency)} as paid`); load(); }} />}
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block"><span className="block text-xs font-medium text-gray-600 mb-1">{label}</span>{children}</label>;
}

function PartnerDialog({ draft, onClose, onDone }: { draft: PartnerDraft; onClose: () => void; onDone: (msg: string) => void }) {
  const toast = useRef(useToast()).current;
  const [d, setD] = useState(draft);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof PartnerDraft>(k: K, v: PartnerDraft[K]) => setD((s) => ({ ...s, [k]: v }));
  return (
    <Dialog title={draft.id ? 'Edit partner' : draft.application ? 'Approve partner' : 'Add partner'} onClose={onClose}>
      <div className="px-5 space-y-3">
        <Field label="Code (their link is stampfix.app/p/CODE)">
          <input className={`${inputCls} font-mono uppercase`} value={d.code} maxLength={16} onChange={(e) => set('code', e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Name"><input className={inputCls} value={d.name} onChange={(e) => set('name', e.target.value)} /></Field>
          <Field label="Email"><input className={inputCls} value={d.email} onChange={(e) => set('email', e.target.value)} /></Field>
          <Field label="Company"><input className={inputCls} value={d.company} onChange={(e) => set('company', e.target.value)} /></Field>
          <Field label="Country"><input className={inputCls} value={d.country} onChange={(e) => set('country', e.target.value)} /></Field>
          <Field label="Kind">
            <select className={inputCls} value={d.kind} onChange={(e) => set('kind', e.target.value as PartnerDraft['kind'])}>
              {PARTNER_KINDS.map((k) => <option key={k} value={k}>{KIND[k]}</option>)}
            </select>
          </Field>
          <Field label="Status">
            <select className={inputCls} value={d.status} onChange={(e) => set('status', e.target.value as PartnerDraft['status'])}>
              <option value="active">Active</option><option value="ended">Ended (earns nothing new)</option>
            </select>
          </Field>
          <Field label="Commission %"><input className={inputCls} type="number" min={0} max={100} step={1} value={d.commission_pct} onChange={(e) => set('commission_pct', Number(e.target.value))} /></Field>
          <Field label="For how many months (empty = for life)">
            <input className={inputCls} type="number" min={1} value={d.commission_months ?? ''} onChange={(e) => set('commission_months', e.target.value ? Number(e.target.value) : null)} />
          </Field>
        </div>
        <Field label="Pay to (PayPal email or IBAN)"><input className={inputCls} value={d.payout_details} onChange={(e) => set('payout_details', e.target.value)} /></Field>
        <Field label="Notes (only you see them)"><textarea className={`${inputCls} min-h-[70px]`} value={d.notes} onChange={(e) => set('notes', e.target.value)} /></Field>
        {draft.application && <p className="text-xs text-gray-500">After saving, email them their link: {partnerLink(d.code || 'CODE')}</p>}
      </div>
      <div className="flex justify-end gap-2 px-5 py-4 mt-5 border-t notion-border">
        <button type="button" className={btnLight} onClick={onClose}>Cancel</button>
        <button type="button" className={btnDark} disabled={busy} onClick={async () => {
          setBusy(true);
          try { await adminSavePartner(d); onDone(draft.id ? 'Partner saved' : `Partner added: ${partnerLink(d.code)}`); }
          catch (e) { toast.error(words(e)); setBusy(false); }
        }}>{busy && <Loader2 className="w-4 h-4 animate-spin" />}{draft.application ? 'Approve' : 'Save'}</button>
      </div>
    </Dialog>
  );
}

function LinkDialog({ partner, onClose, onDone }: { partner: Partner; onClose: () => void; onDone: () => void }) {
  const toast = useRef(useToast()).current;
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <Dialog title={`Add a shop to ${partner.company || partner.name}`} onClose={onClose}>
      <div className="px-5 space-y-3">
        <p className="text-sm text-gray-600">For a shop that signed up without the partner’s link. Only payments from now on count.</p>
        <Field label="The shop’s account email"><input className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
      </div>
      <div className="flex justify-end gap-2 px-5 py-4 mt-5 border-t notion-border">
        <button type="button" className={btnLight} onClick={onClose}>Cancel</button>
        <button type="button" className={btnDark} disabled={busy || !email.includes('@')} onClick={async () => {
          setBusy(true);
          try { await adminLinkPartnerShop(partner.id, email.trim()); onDone(); } catch (e) { toast.error(words(e)); setBusy(false); }
        }}>{busy && <Loader2 className="w-4 h-4 animate-spin" />}Add shop</button>
      </div>
    </Dialog>
  );
}

function PayDialog({ partner, currency, onClose, onDone }: { partner: Partner; currency: string; onClose: () => void; onDone: (cents: number) => void }) {
  const toast = useRef(useToast()).current;
  const [method, setMethod] = useState(partner.payout_details?.includes('@') ? 'PayPal' : 'Bank transfer');
  const [ref, setRef] = useState('');
  const [busy, setBusy] = useState(false);
  const ready = partner.balances[currency]?.ready ?? 0;
  return (
    <Dialog title={`Mark ${money(ready, currency)} paid?`} onClose={onClose}>
      <div className="px-5 space-y-3">
        <p className="text-sm text-gray-600">
          Send {money(ready, currency)} to {partner.company || partner.name}{partner.payout_details ? ` (${partner.payout_details})` : ''} first. This only records that you did.
        </p>
        <Field label="How"><input className={inputCls} value={method} onChange={(e) => setMethod(e.target.value)} /></Field>
        <Field label="Reference (optional)"><input className={inputCls} value={ref} onChange={(e) => setRef(e.target.value)} placeholder="PayPal or bank transaction id" /></Field>
      </div>
      <div className="flex justify-end gap-2 px-5 py-4 mt-5 border-t notion-border">
        <button type="button" className={btnLight} onClick={onClose}>Cancel</button>
        <button type="button" className={btnDark} disabled={busy} onClick={async () => {
          setBusy(true);
          try { onDone(await adminPartnerPayout(partner.id, currency, method, ref)); } catch (e) { toast.error(words(e)); setBusy(false); }
        }}>{busy && <Loader2 className="w-4 h-4 animate-spin" />}Mark paid</button>
      </div>
    </Dialog>
  );
}
