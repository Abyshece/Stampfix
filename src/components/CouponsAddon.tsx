import { PanelSkeleton } from '../lib/motion';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronRight, Loader2, Plus } from 'lucide-react';
import { useToast } from './ToastProvider';
import { parsePrice } from './addonsUi';
import { BackLink, BigSwitch, EasyAsk, EasyField, EasyList, EasyMore, EasyPills, EasyTitle, bigDark, bigInput } from './easyUi';
import {
  listCoupons, createCoupon, updateCoupon, deleteCoupon, couponUsage,
  menuMoney, menuCurrency, couponValueLabel, cleanCouponCode, randomCouponCode, COUPON_CODE,
  type Coupon, type CouponInput, type CouponKind, type CouponUse, type CouponSaveError,
} from '../lib/ordering';

// Coupons add-on (dashboard). A shop creates discount codes; guests use them
// on the digital menu (tap one shown on the menu, or type the code at
// checkout). There is no online payment: the order shows the code and the
// discount, and staff charge the lower total at the counter.

/** Today in the shop's time zone (YYYY-MM-DD). Coupon days are inclusive, like on the server. */
export function shopToday(country: string | null): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: country === 'CA' ? 'America/Toronto' : 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export type CouponState = 'live' | 'scheduled' | 'paused' | 'expired' | 'used_up';
export function couponState(c: Pick<Coupon, 'active' | 'startsOn' | 'endsOn' | 'maxUses'>, uses: number, today: string): CouponState {
  if (!c.active) return 'paused';
  if (c.endsOn && today > c.endsOn) return 'expired';
  if (c.maxUses != null && uses >= c.maxUses) return 'used_up';
  if (c.startsOn && today < c.startsOn) return 'scheduled';
  return 'live';
}

/** My page > Menu > Coupons: codes customers use when they order from the menu. */
export function CouponsAddon({ campaignId, country, back, onBack }: {
  campaignId: string; country: string | null; back: string; onBack: () => void;
}) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const label = (c: { kind: CouponKind; value: number }) => couponValueLabel(c, country, i18n.language);
  const [coupons, setCoupons] = useState<Coupon[] | null>(null);
  const [usage, setUsage] = useState<Record<string, CouponUse>>({});
  const [loadError, setLoadError] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [form, setForm] = useState<{ coupon?: Coupon } | null>(null);
  const today = shopToday(country);

  const reload = useCallback(async () => {
    const [list, use] = await Promise.all([listCoupons(campaignId), couponUsage(campaignId).catch(() => ({} as Record<string, CouponUse>))]);
    setCoupons(list);
    setUsage(use);
  }, [campaignId]);

  useEffect(() => {
    let live = true;
    reload().catch(() => { if (live) setLoadError(true); });
    return () => { live = false; };
  }, [campaignId, reload]);

  const saveErr = () => toast.error(t('dash.addons.saveErr', { defaultValue: "Couldn't save. Please try again." }));

  const save = async (input: CouponInput, id?: string): Promise<CouponSaveError | null> => {
    try {
      if (id) await updateCoupon(id, input);
      else await createCoupon(campaignId, input);
    } catch (e) {
      return (e as { code?: CouponSaveError }).code ?? 'unknown';
    }
    await reload().catch(() => { /* the list refreshes next time */ });
    toast.success(id ? t('dash.coupons.saved', { defaultValue: 'Coupon saved' }) : t('dash.coupons.created', { defaultValue: 'Coupon created' }));
    return null;
  };

  const patch = async (c: Coupon, p: Partial<CouponInput>) => {
    setBusyId(c.id);
    setCoupons((list) => list?.map((x) => (x.id === c.id ? { ...x, ...p } : x)) ?? list);
    try {
      await updateCoupon(c.id, p);
    } catch {
      saveErr();
    } finally {
      await reload().catch(() => { /* keep what we have */ });
      setBusyId(null);
    }
  };

  const remove = async (c: Coupon) => {
    setBusyId(c.id);
    try {
      await deleteCoupon(c.id);
      await reload().catch(() => { /* keep what we have */ });
      toast.success(t('dash.coupons.deleted', { defaultValue: 'Coupon deleted' }));
      setForm(null);
    } catch {
      saveErr();
    } finally {
      setBusyId(null);
    }
  };

  if (loadError) {
    return <div><p className="text-sm text-red-600">{t('dash.coupons.loadErr', { defaultValue: "Couldn't load your coupons. Please refresh the page." })}</p></div>;
  }
  if (!coupons) {
    return <PanelSkeleton />;
  }

  const title = t('dash.coupons.title', { defaultValue: 'Coupons' });
  if (form) return (
    <CouponForm key={form.coupon?.id ?? 'new'} coupon={form.coupon} country={country} today={today} back={title} onClose={() => setForm(null)}
      takenCodes={coupons.filter((c) => c.id !== form.coupon?.id).map((c) => c.code)}
      onSave={(input) => save(input, form.coupon?.id)} onDelete={form.coupon ? () => void remove(form.coupon!) : undefined} />
  );

  const states: Partial<Record<CouponState, string>> = {
    scheduled: t('dash.coupons.stScheduled', { defaultValue: 'Scheduled' }), expired: t('dash.coupons.stExpired', { defaultValue: 'Expired' }), used_up: t('dash.coupons.stUsedUp', { defaultValue: 'Used up' }),
  };
  return (
    <div className="max-w-xl" data-coupons-tab>
      <BackLink label={back} onClick={onBack} />
      <EasyTitle>{title}</EasyTitle>
      <p className="-mt-2 mb-5 text-[15px] leading-snug text-gray-600">{t('dash.coupon.sub', { defaultValue: 'Customers type the code when they order, and pay less.' })}</p>
      <div className="space-y-5">
        <button type="button" onClick={() => setForm({})} className={bigDark} data-coupon-new><Plus className="w-5 h-5" />{t('dash.coupon.add', { defaultValue: 'Add a coupon' })}</button>
        {coupons.length > 0 && (
          <EasyList>
            {coupons.map((c) => {
              const uses = usage[c.id]?.uses ?? 0;
              const state = states[couponState(c, uses, today)];
              return (
                <div key={c.id} className="flex items-center gap-3 pr-4" data-coupon-card={c.code}>
                  <button type="button" onClick={() => setForm({ coupon: c })} data-coupon-edit className="flex-1 min-w-0 flex items-center gap-2 pl-4 py-3 text-left">
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-medium leading-snug break-words">{label(c)} · {c.code}</span>
                      <span className="block mt-0.5 text-sm text-gray-600">{state ? `${state} · ` : ''}{t('dash.coupon.used', { n: uses, defaultValue: 'Used {{n}} times' })}</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
                  </button>
                  <BigSwitch on={c.active} disabled={busyId === c.id} onChange={() => void patch(c, { active: !c.active })} label={c.code} testId="coupon" />
                </div>
              );
            })}
          </EasyList>
        )}
      </div>
    </div>
  );
}

/** How a coupon looks to guests at the top of the menu (the dashboard's small copy of it). */
function TicketPreview({ value, title, code, note, applied, compact, notch = '#FAF7F2' }: {
  value: string; title: string; code: string; note?: string | null; applied?: boolean; notch?: string;
  /** Narrow version for the small phone drawing: code and button stacked. */
  compact?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div aria-hidden className="flex items-stretch rounded-xl bg-white overflow-hidden text-left" style={{ boxShadow: '0 1px 2px rgba(0,0,0,0.06), 0 4px 14px rgba(0,0,0,0.06)' }} data-theme-keep>
      <div className={`${compact ? 'w-[54px]' : 'w-[72px]'} shrink-0 flex flex-col items-center justify-center py-3 px-1 bg-[#2F2A26] text-white`}>
        <span className={`${compact ? 'text-base' : value.length > 5 ? 'text-sm' : 'text-xl'} font-extrabold leading-none`}>{value}</span>
        <span className="text-[9px] font-bold uppercase tracking-[0.16em] mt-1 opacity-80">{t('order.cOff', { defaultValue: 'off' })}</span>
      </div>
      <div className="relative w-0 border-l-2 border-dashed border-black/10">
        <i className="absolute -left-[7px] -top-1.5 w-3 h-3 rounded-full" style={{ background: notch }} />
        <i className="absolute -left-[7px] -bottom-1.5 w-3 h-3 rounded-full" style={{ background: notch }} />
      </div>
      <div className={`min-w-0 flex-1 ${compact ? 'px-2.5 py-2' : 'px-3 py-2.5'}`}>
        <div className={`${compact ? 'text-[11px]' : 'text-[13px]'} font-semibold text-[#2F2A26] truncate`}>{title}</div>
        {note && <div className="text-[11px] text-gray-500 truncate">{note}</div>}
        <div className={compact ? 'flex flex-col items-start gap-1 mt-1' : 'flex items-center justify-between gap-2 mt-1.5'}>
          <span className="font-mono text-[11px] font-bold tracking-wider text-[#2F2A26] truncate">{code}</span>
          <span className={`shrink-0 text-[10px] font-semibold rounded-full px-2 py-0.5 ${applied ? 'bg-[#2F2A26] text-white' : 'bg-[#FAF7F2] text-[#2F2A26]'}`}>
            {applied ? t('order.cApplied', { defaultValue: 'Applied' }) : t('order.cUse', { defaultValue: 'Use coupon' })}
          </span>
        </div>
      </div>
    </div>
  );
}

function CouponForm({ coupon, country, today, takenCodes, back, onSave, onDelete, onClose }: {
  coupon?: Coupon; country: string | null; today: string; takenCodes: string[]; back: string;
  onSave: (input: CouponInput) => Promise<CouponSaveError | null>; onDelete?: () => void; onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const init: Partial<CouponInput> = coupon ?? { kind: 'percent', value: 10, code: takenCodes.includes('WELCOME10') ? randomCouponCode() : t('dash.coupons.tWelcomeCode', { defaultValue: 'WELCOME10' }) };
  const currency = menuCurrency(country);
  const money = useMemo(() => menuMoney(country, i18n.language), [country, i18n.language]);
  const [code, setCode] = useState(init.code ?? '');
  const [title, setTitle] = useState(init.title ?? '');
  const [kind, setKind] = useState<CouponKind>(init.kind ?? 'percent');
  const [value, setValue] = useState(init.value != null ? (Number.isInteger(init.value) ? String(init.value) : init.value.toFixed(2)) : '');
  const [minOrder, setMinOrder] = useState(init.minOrder != null ? init.minOrder.toFixed(2) : '');
  const [startsOn, setStartsOn] = useState(init.startsOn ?? '');
  const [endsOn, setEndsOn] = useState(init.endsOn ?? '');
  const [maxUses, setMaxUses] = useState(init.maxUses != null ? String(init.maxUses) : '');
  const [showOnMenu, setShowOnMenu] = useState(init.showOnMenu ?? true);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const v = parsePrice(value);
  const valueOk = !Number.isNaN(v) && v > 0 && (kind !== 'percent' || v <= 100);
  const m = minOrder.trim() ? parsePrice(minOrder) : null;
  const minOk = m === null || !Number.isNaN(m);
  const datesOk = !startsOn || !endsOn || endsOn >= startsOn;
  const mu = maxUses.trim() ? Number(maxUses.trim()) : null;
  const usesOk = mu === null || (Number.isInteger(mu) && mu >= 1 && mu <= 1000000);
  const codeOk = COUPON_CODE.test(code);
  const taken = takenCodes.includes(code);
  const valid = codeOk && !taken && valueOk && minOk && datesOk && usesOk;
  const pastEnd = !!endsOn && endsOn < today;
  const valueLabel = valueOk ? couponValueLabel({ kind, value: v }, country, i18n.language) : (kind === 'percent' ? '10%' : `${currency}2`);

  const submit = async () => {
    if (!valid || busy) return;
    setBusy(true);
    setError(null);
    const r = await onSave({
      code, title: title.trim() || null, kind, value: v, minOrder: m && m > 0 ? m : null,
      startsOn: startsOn || null, endsOn: endsOn || null, maxUses: mu, active: init.active ?? true, showOnMenu,
    });
    setBusy(false);
    if (r === null) onClose();
    else if (r === 'duplicate') setCodeError(t('dash.coupons.codeTaken', { defaultValue: 'You already have a coupon with this code.' }));
    else setError(t('dash.addons.saveErr', { defaultValue: "Couldn't save. Please try again." }));
  };

  const bad = (text: string) => <p className="mt-1.5 text-sm text-red-600" role="alert">{text}</p>;
  return (
    <form className="max-w-xl" onSubmit={(e) => { e.preventDefault(); void submit(); }} data-coupon-form>
      <BackLink label={back} onClick={onClose} />
      <EasyTitle>{coupon ? t('dash.coupon.change', { defaultValue: 'Change the coupon' }) : t('dash.coupon.add', { defaultValue: 'Add a coupon' })}</EasyTitle>
      <div className="space-y-5">
        <div>
          <p className="mb-1.5 text-sm font-semibold">{t('dash.coupon.howMuch', { defaultValue: 'How much off?' })}</p>
          <div className="flex items-center gap-3">
            <input id="cp-value" aria-label={t('dash.coupon.howMuch', { defaultValue: 'How much off?' })} value={value} inputMode="decimal" onChange={(e) => setValue(e.target.value)} className={`${bigInput} max-w-[7rem]`} placeholder={kind === 'percent' ? '10' : '2.00'} />
            <EasyPills value={kind} onChange={setKind} label={t('dash.coupons.discount', { defaultValue: 'Discount' })} options={[['percent', '%'], ['amount', currency]]} testId="coupon-kind" />
          </div>
          {value.trim() !== '' && !valueOk && bad(kind === 'percent' ? t('dash.coupons.percentBad', { defaultValue: 'Enter a percentage up to 100.' }) : t('dash.coupons.amountBad', { defaultValue: 'Enter an amount like 2.50' }))}
        </div>
        <div>
          <EasyField label={t('dash.coupons.code', { defaultValue: 'Code' })}>
            <input id="cp-code" value={code} maxLength={20} autoComplete="off" spellCheck={false} autoCapitalize="characters" onChange={(e) => { setCode(cleanCouponCode(e.target.value)); setCodeError(null); }} className={`${bigInput} uppercase`} placeholder="WELCOME10" />
          </EasyField>
          {(codeError || taken) && bad(codeError ?? t('dash.coupons.codeTaken', { defaultValue: 'You already have a coupon with this code.' }))}
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-sm font-semibold leading-snug">{t('dash.coupon.show', { defaultValue: 'Everyone sees it on the menu' })}</span>
          <BigSwitch on={showOnMenu} onChange={() => setShowOnMenu((x) => !x)} label={t('dash.coupon.show', { defaultValue: 'Everyone sees it on the menu' })} testId="coupon-show" />
        </div>
        {showOnMenu && (
          <div className="rounded-2xl p-3" style={{ background: '#FAF7F2' }} data-theme-keep>
            <TicketPreview value={valueLabel} code={code || 'WELCOME10'}
              title={title.trim() || t('order.cDefaultTitle', { value: valueLabel, defaultValue: '{{value}} off your order' })}
              note={m && m > 0 ? t('order.cMin', { amount: money(m), defaultValue: 'On orders from {{amount}}' }) : null} />
          </div>
        )}
        <EasyMore label={t('dash.easy.moreOptions', { defaultValue: 'More options' })} testId="coupon">
          <EasyField label={t('dash.coupon.name', { defaultValue: 'Name' })}><input id="cp-title" value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} className={bigInput} placeholder={t('dash.coupons.titlePh', { defaultValue: 'e.g. Welcome offer' })} /></EasyField>
          <div>
            <EasyField label={t('dash.coupon.min', { currency, defaultValue: 'Only for orders from ({{currency}})' })}><input id="cp-min" value={minOrder} inputMode="decimal" onChange={(e) => setMinOrder(e.target.value)} className={bigInput} placeholder="15.00" /></EasyField>
            {!minOk && bad(t('dash.addons.priceInvalid', { defaultValue: 'Enter a price like 4.50' }))}
          </div>
          <EasyField label={t('dash.coupon.max', { defaultValue: 'How often can it be used?' })}>
            <input id="cp-uses" value={maxUses} inputMode="numeric" onChange={(e) => setMaxUses(e.target.value.replace(/[^0-9]/g, '').slice(0, 7))} className={bigInput} placeholder={t('dash.coupons.maxUsesPh', { defaultValue: 'No limit' })} />
          </EasyField>
          <div className="grid sm:grid-cols-2 gap-5">
            <EasyField label={t('dash.coupon.from', { defaultValue: 'First day' })}><input id="cp-from" type="date" value={startsOn} onChange={(e) => setStartsOn(e.target.value)} className={bigInput} /></EasyField>
            <EasyField label={t('dash.coupon.to', { defaultValue: 'Last day' })}><input id="cp-to" type="date" value={endsOn} min={startsOn || undefined} onChange={(e) => setEndsOn(e.target.value)} className={bigInput} /></EasyField>
          </div>
          {!usesOk && bad(t('dash.coupons.maxUsesBad', { defaultValue: 'Enter a number from 1.' }))}
          {!datesOk && bad(t('dash.coupons.datesBad', { defaultValue: 'The end date is before the start date.' }))}
          {datesOk && pastEnd && bad(t('dash.coupons.pastEnd', { defaultValue: 'This end date has passed, so guests can’t use the coupon.' }))}
        </EasyMore>
        {error && bad(error)}
        <button className={bigDark} disabled={busy || !valid} data-coupon-save>{busy && <Loader2 className="w-5 h-5 animate-spin" />}{t('dash.easy.save', { defaultValue: 'Save' })}</button>
        {onDelete && (asking
          ? <EasyAsk testId="coupon" title={t('dash.coupon.askDelete', { defaultValue: 'Delete this coupon?' })} yes={t('dash.addons.delete', { defaultValue: 'Delete' })} no={t('dash.easy.no', { defaultValue: 'No' })} onNo={() => setAsking(false)} onYes={onDelete} />
          : <button type="button" onClick={() => setAsking(true)} data-coupon-delete className="text-sm font-medium text-red-600">{t('dash.coupon.delete', { defaultValue: 'Delete this coupon' })}</button>)}
      </div>
    </form>
  );
}
