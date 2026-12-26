import { PanelSkeleton } from '../lib/motion';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Loader2, Check, BellRing, ChevronDown, Ticket } from 'lucide-react';
import type { Location } from '../types';
import { useToast } from './ToastProvider';
import { Dialog } from './addonsUi';
import { EasyChoice, EasyTitle, bigBtn, bigDark, bigLine } from './easyUi';
import { listOrders, setOrderStatus, menuMoney, isTableNumber, type Order, type OrderStatus } from '../lib/ordering';

const POLL_MS = 5000;

/** A short beep for a new order (no sound file to load). Browsers only allow
 *  it after the page has been clicked once, which a working dashboard has. */
function beep() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
    o.start(); o.stop(ctx.currentTime + 0.4);
    o.onended = () => { void ctx.close(); };
  } catch { /* sound is a nice-to-have */ }
}

/**
 * Orders (dashboard): table orders from the digital menu, live. New orders are
 * accepted or rejected, then marked ready, then collected.
 */
export function OrdersPanel({ campaignId, country, locations, orderingEnabled, onOpenMenu, onNewCount }: {
  campaignId: string; country: string | null; locations: Location[]; orderingEnabled: boolean;
  /** Opens the Business page's menu step (not for staff who can't see it). */
  onOpenMenu?: () => void; onNewCount: (n: number) => void;
}) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const money = useMemo(() => menuMoney(country, i18n.language), [country, i18n.language]);
  const tableName = (label: string) => (isTableNumber(label) ? t('dash.orders.table', { table: label, defaultValue: 'Table {{table}}' }) : label);
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<Order | null>(null);
  const [showDone, setShowDone] = useState(false);
  const [, setNow] = useState(Date.now());
  const seen = useRef<Set<string> | null>(null);
  const [fresh, setFresh] = useState<Set<string>>(new Set());

  const load = useCallback(async () => {
    try {
      const list = await listOrders(campaignId);
      setOrders(list);
      setFailed(false);
      onNewCount(list.filter((o) => o.status === 'new').length);
      // Beep and highlight orders that arrived since the last look.
      const ids = new Set(list.map((o) => o.id));
      if (seen.current) {
        const arrived = list.filter((o) => o.status === 'new' && !seen.current!.has(o.id)).map((o) => o.id);
        if (arrived.length) { beep(); setFresh((prev) => new Set([...prev, ...arrived])); }
      }
      seen.current = ids;
    } catch {
      setFailed(true);
    }
  }, [campaignId, onNewCount]);

  useEffect(() => {
    void load();
    const h = setInterval(() => { if (document.visibilityState === 'visible') void load(); }, POLL_MS);
    const tick = setInterval(() => setNow(Date.now()), 30000); // keeps "5 min ago" current
    return () => { clearInterval(h); clearInterval(tick); };
  }, [load]);

  const act = async (o: Order, status: OrderStatus, reason?: string) => {
    setBusyId(o.id);
    try {
      await setOrderStatus(o.id, status, reason);
      setFresh((prev) => { const n = new Set(prev); n.delete(o.id); return n; });
      await load();
    } catch {
      toast.error(t('dash.orders.actErr', { defaultValue: "Couldn't update the order. Please try again." }));
      await load();
    } finally {
      setBusyId(null);
      setRejecting(null);
    }
  };

  const locName = (id: string | null) => (id && locations.length > 1 ? locations.find((l) => l.id === id)?.name ?? null : null);
  const ago = (iso: string) => {
    const min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
    return min < 1 ? t('dash.orders.justNow', { defaultValue: 'just now' }) : t('dash.orders.minAgo', { count: min, defaultValue: '{{count}} min ago' });
  };
  const clock = (iso: string) => new Date(iso).toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit' });

  const cols: Array<{ key: OrderStatus; title: string; empty: string }> = [
    { key: 'new', title: t('dash.orders.colNew', { defaultValue: 'New' }), empty: t('dash.orders.emptyNew', { defaultValue: 'No new orders' }) },
    { key: 'accepted', title: t('dash.orders.colPreparing', { defaultValue: 'Preparing' }), empty: t('dash.orders.emptyPreparing', { defaultValue: 'Nothing being prepared' }) },
    { key: 'ready', title: t('dash.orders.colReady', { defaultValue: 'Ready' }), empty: t('dash.orders.emptyReady', { defaultValue: 'Nothing waiting to be collected' }) },
  ];
  const done = (orders ?? []).filter((o) => o.status === 'completed' || o.status === 'rejected');

  const card = (o: Order) => (
    <div key={o.id} className={`rounded-2xl border bg-white p-4 ${fresh.has(o.id) ? 'border-amber-400 ring-2 ring-amber-200' : 'notion-border'}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-lg font-bold text-[#37352F]">#{o.number}<span className="font-semibold"> · {o.tableLabel ? tableName(o.tableLabel) : t('dash.orders.pickup', { defaultValue: 'Counter pickup' })}</span></div>
          <div className="text-sm text-gray-600 mt-0.5">
            {clock(o.createdAt)} · {ago(o.createdAt)}{locName(o.locationId) ? ` · ${locName(o.locationId)}` : ''}
          </div>
          {o.customerName && <div className="text-sm text-[#37352F] mt-1 break-words">{o.customerName}</div>}
        </div>
        <div className="text-sm font-semibold text-[#37352F] shrink-0">{money(o.total)}</div>
      </div>
      <ul className="mt-3 space-y-1.5">
        {o.items.map((it, i) => (
          <li key={i} className="flex justify-between gap-3 text-[15px]">
            <span className="min-w-0 break-words"><span className="font-semibold">{it.quantity}×</span> {it.name}</span>
            <span className="text-gray-500 shrink-0">{money(it.price * it.quantity)}</span>
          </li>
        ))}
      </ul>
      {o.discount > 0 && (
        // Coupon: the total above already has the discount taken off; that's what to charge.
        <div className="mt-2 pt-2 border-t border-dashed border-gray-200 space-y-1 text-sm">
          <div className="flex justify-between gap-3 text-green-700">
            <span className="inline-flex items-center gap-1.5 min-w-0"><Ticket className="w-3.5 h-3.5 shrink-0" /><span className="truncate">{t('dash.orders.coupon', { code: o.couponCode ?? '', defaultValue: 'Coupon {{code}}' })}</span></span>
            <span className="shrink-0">−{money(o.discount)}</span>
          </div>
          <div className="flex justify-between gap-3 font-semibold text-[#37352F]">
            <span>{t('dash.orders.toCharge', { defaultValue: 'To charge' })}</span><span className="shrink-0">{money(o.total)}</span>
          </div>
        </div>
      )}
      {o.note && <p data-order-note className="mt-2 text-sm bg-amber-50 text-amber-900 rounded-2xl px-4 py-3 break-words">“{o.note}”</p>}
      <div className="flex gap-2 mt-3 flex-wrap">
        {o.status === 'new' && (
          <>
            <button disabled={busyId === o.id} onClick={() => void act(o, 'accepted')}
              className={`${bigDark} flex-1 !w-auto`}>
              {busyId === o.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}{t('dash.ord.yes', { defaultValue: 'Accept' })}
            </button>
            <button disabled={busyId === o.id} onClick={() => setRejecting(o)}
              className={`${bigBtn} !w-auto border border-[#E3E2DF] bg-white text-red-600 hover:bg-red-50`}>
              {t('dash.ord.no', { defaultValue: 'No' })}
            </button>
          </>
        )}
        {o.status === 'accepted' && (
          <>
            <button disabled={busyId === o.id} onClick={() => void act(o, 'ready')}
              className={`${bigBtn} flex-1 !w-auto bg-green-600 text-white hover:bg-green-700`}>
              {busyId === o.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <BellRing className="w-4 h-4" />}{t('dash.ord.ready', { defaultValue: 'It’s ready' })}
            </button>
            <button disabled={busyId === o.id} onClick={() => setRejecting(o)}
              className={`${bigBtn} !w-auto border border-[#E3E2DF] bg-white text-red-600 hover:bg-red-50`}>
              {t('dash.ord.no', { defaultValue: 'No' })}
            </button>
          </>
        )}
        {o.status === 'ready' && (
          <button disabled={busyId === o.id} onClick={() => void act(o, 'completed')}
            className={`${bigLine} flex-1 !w-auto`}>
            {busyId === o.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}{t('dash.ord.done', { defaultValue: 'Done' })}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl">
      <EasyTitle>{t('dash.orders.title', { defaultValue: 'Orders' })}</EasyTitle>

      {!orderingEnabled && (
        <div className="flex items-start sm:items-center justify-between gap-3 flex-wrap rounded-2xl bg-amber-50 text-amber-900 px-4 py-3 mb-6 text-[15px]">
          <span>{t('dash.ord.off', { defaultValue: 'Table orders are off. Guests can’t order right now.' })}</span>
          {onOpenMenu && <button onClick={onOpenMenu} className="inline-flex items-center gap-1.5 font-medium hover:underline">{t('dash.ord.openMenu', { defaultValue: 'Open my menu' })}</button>}
        </div>
      )}

      {orders === null && !failed && <PanelSkeleton />}
      {failed && orders === null && <p className="text-sm text-red-600">{t('dash.orders.loadErr', { defaultValue: "Couldn't load orders. Retrying…" })}</p>}

      {orders !== null && (
        <>
          {done.length === orders.length && (
            <p className="lg:hidden rounded-2xl bg-[#F7F7F5] px-4 py-8 text-center text-[15px] text-gray-600" data-orders-none>{t('dash.ord.none', { defaultValue: 'No orders right now. New ones appear here by themselves, with a sound.' })}</p>
          )}
          <div className="grid gap-6 lg:gap-4 lg:grid-cols-3">
            {cols.map((c) => {
              const list = orders.filter((o) => o.status === c.key).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
              return (
                <section key={c.key} data-orders={c.key} className={`${list.length ? '' : 'hidden lg:block'} lg:rounded-2xl lg:bg-[#F7F7F5] lg:p-4 min-w-0`}>
                  <h2 className="flex items-center gap-2 text-[15px] font-semibold text-[#37352F] mb-3 px-1">
                    {c.title}
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${c.key === 'new' && list.length ? 'bg-amber-500 text-white' : 'bg-[#F1F1EF] lg:bg-white text-gray-600'}`}>{list.length}</span>
                  </h2>
                  <div className="space-y-3">
                    {list.length === 0 ? <p className="text-sm text-gray-500 px-1 py-4">{c.empty}</p> : list.map(card)}
                  </div>
                </section>
              );
            })}
          </div>

          {done.length > 0 && (
            <div className="mt-6">
              <button onClick={() => setShowDone((v) => !v)} className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-[#37352F]">
                <ChevronDown className={`w-4 h-4 transition ${showDone ? 'rotate-180' : ''}`} />
                {t('dash.ord.finished', { n: done.length, defaultValue: 'Finished today ({{n}})' })}
              </button>
              {showDone && (
                <div className="mt-3 divide-y divide-gray-100 border notion-border rounded-2xl bg-white">
                  {done.map((o) => (
                    <div key={o.id} className="flex items-center justify-between gap-3 px-4 py-3 text-[15px]">
                      <span className="min-w-0 truncate">
                        <span className="font-semibold">#{o.number}</span>
                        {o.tableLabel ? ` · ${tableName(o.tableLabel)}` : ''} · {clock(o.createdAt)}
                        {o.status === 'rejected' && o.rejectReason ? <span className="text-gray-500"> · {o.rejectReason}</span> : null}
                      </span>
                      <span className="flex items-center gap-3 shrink-0">
                        {o.couponCode && o.discount > 0 && <span className="hidden sm:inline-flex items-center gap-1 text-xs text-green-700"><Ticket className="w-3 h-3" />{o.couponCode}</span>}
                        <span className="text-gray-600">{money(o.total)}</span>
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${o.status === 'completed' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                          {o.status === 'completed' ? t('dash.orders.stCompleted', { defaultValue: 'Collected' }) : t('dash.orders.stRejected', { defaultValue: 'Rejected' })}
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {rejecting && <RejectDialog order={rejecting} busy={busyId === rejecting.id} onCancel={() => setRejecting(null)} onReject={(r) => void act(rejecting, 'rejected', r)} />}
    </div>
  );
}

function RejectDialog({ order, busy, onCancel, onReject }: { order: Order; busy: boolean; onCancel: () => void; onReject: (reason: string) => void }) {
  const { t } = useTranslation();
  const [reason, setReason] = useState('');
  const quick = [
    t('dash.orders.rSoldOut', { defaultValue: 'Sorry, something is sold out' }),
    t('dash.orders.rClosed', { defaultValue: 'Sorry, the kitchen is closed' }),
    t('dash.orders.rBusy', { defaultValue: 'Sorry, we’re too busy right now' }),
  ];
  return (
    <Dialog title={t('dash.ord.askNo', { n: order.number, defaultValue: 'Say no to order {{n}}?' })} onClose={() => !busy && onCancel()}>
      <div className="px-5 pb-5 space-y-4" data-reject>
        <EasyChoice value={reason} onChange={(r) => setReason(r === reason ? '' : r)} options={quick.map((q) => ({ id: q, label: q }))} />
        <p className="text-sm text-gray-600">{t('dash.ord.sees', { defaultValue: 'The guest sees this on their phone.' })}</p>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={onCancel} disabled={busy} className={bigLine}>{t('dash.orders.cancel', { defaultValue: 'Cancel' })}</button>
          <button type="button" onClick={() => onReject(reason)} disabled={busy} data-reject-yes className={`${bigBtn} bg-red-600 text-white hover:bg-red-700`}>
            {busy && <Loader2 className="w-5 h-5 animate-spin" />}{t('dash.ord.sayNo', { defaultValue: 'Say no' })}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
