import { PanelSkeleton } from '../lib/motion';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronRight, ExternalLink, Loader2, Plus } from 'lucide-react';
import type { Campaign, Location } from '../types';
import { useToast } from './ToastProvider';
import { BackLink, BigSwitch, EasyAsk, EasyField, EasyList, EasyMore, EasyTitle, bigDark, bigInput, bigLine, pillCls } from './easyUi';
import { DealCard } from './DealCard';
import {
  DEAL_CATEGORIES, listMyDeals, saveDeal, setDealStatus, deleteDeal, dealErrorCode, dateRange,
  minutesToTime, toLocalInput, cityFromAddress, browserTimeZone,
  type Deal, type DealDraft, type DealCurrency, type DealState,
} from '../lib/deals';

const defaultCurrency = (country: string | null): DealCurrency => (country === 'DE' ? 'EUR' : country === 'CA' ? 'CAD' : 'USD');
const endOfDay = (d: Date) => { const x = new Date(d); x.setHours(23, 59, 0, 0); return x; };
const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

/**
 * Dashboard > Deals. The shop's deals, and a form to add or change one.
 * Deals show on stampfix.app/deals from their start until their end.
 */
export function DealsPanel({ campaign, country, locations, back, onBack }: { campaign: Campaign; country: string | null; locations: Location[]; back?: string; onBack: () => void }) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const lang = i18n.language?.startsWith('de') ? 'de-DE' : 'en-GB';
  const [deals, setDeals] = useState<Deal[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [draft, setDraft] = useState<DealDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const activeLocations = useMemo(() => locations.filter((l) => !l.archived), [locations]);

  const load = async () => {
    setLoadError(false);
    try { setDeals(await listMyDeals(campaign.id)); } catch { setLoadError(true); setDeals([]); }
  };
  useEffect(() => { void load(); }, [campaign.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const newDraft = (): DealDraft => {
    const last = deals?.[0];
    const now = new Date();
    return {
      title: '', deal_type: 'percent', value: '', currency: defaultCurrency(country), description: '', code: '', terms: '',
      category: last?.category ?? '', city: last?.city ?? cityFromAddress(activeLocations[0]?.address), location_id: '',
      starts_at: toLocalInput(now), ends_at: toLocalInput(endOfDay(addDays(now, 14))), days: [], hours: false,
      start_time: '15:00', end_time: '18:00', status: 'active',
    };
  };
  const fromDeal = (d: Deal): DealDraft => ({
    id: d.id, title: d.title, deal_type: d.deal_type, value: d.value == null ? '' : String(Number(d.value)),
    currency: d.currency ?? defaultCurrency(country), description: d.description ?? '', code: d.code ?? '', terms: d.terms ?? '',
    category: d.category, city: d.city, location_id: d.location_id ?? '',
    starts_at: toLocalInput(new Date(d.starts_at)), ends_at: toLocalInput(new Date(d.ends_at)), days: d.days ?? [],
    hours: d.start_minute != null, start_time: minutesToTime(d.start_minute) || '15:00', end_time: minutesToTime(d.end_minute) || '18:00',
    status: d.status ?? 'active',
  });

  const errorText = (code: string | null): string => {
    switch (code) {
      case 'deal_title': return t('deals.err.title', { defaultValue: 'Give the deal a title (3 to 80 characters).' });
      case 'deal_value': return t('deals.err.value', { defaultValue: 'Enter the value: 1 to 100 for a percentage, or an amount above 0.' });
      case 'deal_code': return t('deals.err.code', { defaultValue: 'A code uses letters, numbers, - or _ (2 to 30 characters).' });
      case 'deal_category': return t('deals.err.category', { defaultValue: 'Pick your business type.' });
      case 'deal_city': return t('deals.err.city', { defaultValue: 'Enter the city the deal is in.' });
      case 'deal_dates': return t('deals.err.dates', { defaultValue: 'Check the dates: the end must be after the start, in the future, and within a year.' });
      case 'deal_days': return t('deals.err.days', { defaultValue: 'Pick the days again.' });
      case 'deal_hours': return t('deals.err.hours', { defaultValue: 'Check the hours: "from" and "until" must be different times.' });
      case 'deal_location': return t('deals.err.location', { defaultValue: 'Pick the branch again.' });
      case 'deal_limit': return t('deals.err.limit', { defaultValue: 'You can have up to 25 deals that have not ended. Delete or end one first.' });
      case 'deal_description': return t('deals.err.description', { defaultValue: 'The description can be up to 500 characters.' });
      case 'deal_terms': return t('deals.err.terms', { defaultValue: 'The fine print can be up to 300 characters.' });
      default: return t('deals.err.save', { defaultValue: 'Could not save the deal. Try again.' });
    }
  };

  const submit = async () => {
    if (!draft) return;
    setSaving(true); setFormError(null);
    try {
      const saved = await saveDeal(campaign.id, draft);
      setDeals((list) => [saved, ...(list ?? []).filter((d) => d.id !== saved.id)]);
      toast.success(draft.id ? t('deals.toast.saved', { defaultValue: 'Deal saved.' }) : t('deals.toast.created', { defaultValue: 'Deal created.' }));
      setDraft(null);
      void load();
    } catch (e) {
      setFormError(errorText(dealErrorCode(e)));
    } finally { setSaving(false); }
  };

  const toggle = async (d: Deal) => {
    setBusy(d.id);
    try {
      const next = await setDealStatus(d.id, d.status === 'paused' ? 'active' : 'paused');
      setDeals((list) => (list ?? []).map((x) => (x.id === next.id ? next : x)));
    } catch { toast.error(t('deals.err.save', { defaultValue: 'Could not save the deal. Try again.' })); }
    finally { setBusy(null); }
  };

  const remove = async (id: string) => {
    setSaving(true);
    try { await deleteDeal(id); setDeals((list) => (list ?? []).filter((x) => x.id !== id)); toast.success(t('deals.toast.deleted', { defaultValue: 'Deal deleted.' })); setDraft(null); }
    catch { toast.error(t('deals.err.delete', { defaultValue: 'Could not delete the deal. Try again.' })); }
    finally { setSaving(false); }
  };

  if (draft) {
    return <DealForm draft={draft} setDraft={(d) => { setDraft(d); setFormError(null); }} campaign={campaign} country={country} locations={activeLocations}
      saving={saving} error={formError} onCancel={() => { setDraft(null); setFormError(null); }} onSave={() => void submit()} onDelete={(id) => void remove(id)} />;
  }

  const current = (deals ?? []).filter((d) => d.state !== 'ended');
  const ended = (deals ?? []).filter((d) => d.state === 'ended');
  const stateLabel = (s: DealState) => t(`deals.state.${s}`, { defaultValue: { live: 'Live', scheduled: 'Scheduled', paused: 'Paused', ended: 'Ended', hidden: 'Hidden by Stampfix' }[s] });

  const row = (d: Deal) => {
    const { from, to } = dateRange(d.starts_at, d.ends_at, lang);
    return (
      <div key={d.id} className="flex items-center gap-3 pr-4" data-deal-row={d.title}>
        <button type="button" onClick={() => setDraft(fromDeal(d))} data-deal-edit className="flex-1 min-w-0 px-4 py-3 text-left hover:bg-[#F4F5F9] transition">
          <span className="block text-[15px] font-medium leading-snug break-words">{d.title}</span>
          <span className="block mt-0.5 text-sm text-gray-600" data-deal-state={d.state}>
            {d.state === 'live' ? t('deals.card.dates', { defaultValue: '{{from}} to {{to}}', from, to }) : <>{stateLabel(d.state ?? 'live')} · {t('deals.card.dates', { defaultValue: '{{from}} to {{to}}', from, to })}</>}
          </span>
          {d.state === 'hidden' && (
            <span className="block mt-1 text-sm text-red-700">{t('deals.hiddenNote', { defaultValue: 'Stampfix took this deal off the deals page.' })}{d.hidden_reason ? ` ${d.hidden_reason}` : ''} {t('deals.hiddenContact', { defaultValue: 'Questions? Email hello@stampfix.app.' })}</span>
          )}
        </button>
        {d.state === 'ended' || d.state === 'hidden' ? <ChevronRight className="w-5 h-5 text-gray-400 shrink-0" />
          : <BigSwitch on={d.status !== 'paused'} disabled={busy === d.id} label={d.title} testId="deal" onChange={() => void toggle(d)} />}
      </div>
    );
  };

  return (
    <div className="max-w-xl" data-deals-panel>
      {back && <BackLink label={back} onClick={onBack} />}
      <EasyTitle>{t('deals.title', { defaultValue: 'Deals' })}</EasyTitle>
      <p className="-mt-2 mb-5 text-[15px] leading-snug text-gray-600">{t('dash.deal.sub', { defaultValue: 'New customers near you find your deals on our website. It’s free.' })}</p>
      <div className="space-y-5">
        {campaign.approvalStatus && campaign.approvalStatus !== 'approved' && (
          <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm leading-snug text-amber-900">{t('dash.deal.waiting', { defaultValue: 'Your deals show as soon as we have checked your shop.' })}</p>
        )}
        {loadError && <p role="alert" className="text-sm text-red-700">{t('deals.err.load', { defaultValue: 'Could not load your deals.' })} <button type="button" className="font-medium underline" onClick={() => void load()}>{t('deals.retry', { defaultValue: 'Try again' })}</button></p>}
        <button type="button" className={bigDark} onClick={() => setDraft(newDraft())} data-deal-new><Plus className="w-5 h-5" />{t('dash.deal.new', { defaultValue: 'Add a deal' })}</button>
        {deals === null ? <PanelSkeleton /> : <>
          {current.length > 0 && <EasyList>{current.map(row)}</EasyList>}
          {ended.length > 0 && <EasyMore label={t('dash.deal.ended', { n: ended.length, defaultValue: 'Finished ({{n}})' })}><div className="-m-4 divide-y divide-[#ECEDF2]">{ended.map(row)}</div></EasyMore>}
        </>}
        <a href="/deals" target="_blank" rel="noopener noreferrer" className={bigLine}><ExternalLink className="w-5 h-5" />{t('dash.deal.see', { defaultValue: 'See the deals page' })}</a>
      </div>
    </div>
  );
}

// ---- The form: what it is, the details, check it ------------------------------------

function DealForm({ draft, setDraft, campaign, country, locations, saving, error, onCancel, onSave, onDelete }: {
  draft: DealDraft; setDraft: (d: DealDraft) => void; campaign: Campaign; country: string | null; locations: Location[];
  saving: boolean; error: string | null; onCancel: () => void; onSave: () => void; onDelete: (id: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.startsWith('de') ? 'de-DE' : 'en-GB';
  const [step, setStep] = useState(draft.id ? 2 : 1);
  const [asking, setAsking] = useState(false);
  const set = <K extends keyof DealDraft>(k: K, v: DealDraft[K]) => setDraft({ ...draft, [k]: v });
  const placeholder: Record<string, string> = {
    percent: t('deals.ph.percent', { defaultValue: '20% off every haircut' }), amount: t('deals.ph.amount', { defaultValue: '10 off your first visit' }),
    free: t('deals.ph.free', { defaultValue: 'Free coffee with any pastry' }), bogo: t('deals.ph.bogo', { defaultValue: '2 for 1 on all smoothies' }), other: t('deals.ph.other', { defaultValue: 'Happy hour every Friday' }),
  };
  const weekday = new Intl.DateTimeFormat(lang, { weekday: 'short' });
  const endAfter = (days: number) => {
    const start = new Date(draft.starts_at || Date.now());
    const end = new Date(start); end.setDate(end.getDate() + days); end.setHours(23, 59, 0, 0);
    return toLocalInput(end);
  };
  const hasValue = draft.deal_type === 'percent' || draft.deal_type === 'amount';

  // What the card will look like on the deals page.
  const preview: Deal = {
    id: 'preview', title: draft.title.trim() || placeholder[draft.deal_type], deal_type: draft.deal_type,
    value: hasValue && draft.value ? Number(draft.value.replace(',', '.')) || null : null, currency: draft.deal_type === 'amount' ? draft.currency : null,
    description: draft.description.trim() || null, code: draft.code.trim().toUpperCase().replace(/\s+/g, '') || null, terms: draft.terms.trim() || null,
    category: (draft.category || 'other') as Deal['category'], city: draft.city.trim() || t('deals.form.cityPh', { defaultValue: 'Your city' }), country,
    starts_at: new Date(draft.starts_at || Date.now()).toISOString(), ends_at: new Date(draft.ends_at || Date.now()).toISOString(),
    days: draft.days, start_minute: null, end_minute: null, timezone: browserTimeZone(), live_now: false,
    location: draft.location_id ? (() => { const l = locations.find((x) => x.id === draft.location_id); return l ? { id: l.id, name: l.name, address: l.address ?? null } : null; })() : null,
    business: { name: campaign.businessName, logo_image: campaign.logoImage ?? null, logo_text: campaign.logoText, color: campaign.primaryColor, text_color: campaign.cardTextColor ?? null, link: '#' },
  };
  if (draft.hours) {
    const [sh, sm] = draft.start_time.split(':').map(Number), [eh, em] = draft.end_time.split(':').map(Number);
    preview.start_minute = sh * 60 + sm; preview.end_minute = eh * 60 + em;
  }

  const kinds: Array<[DealDraft['deal_type'], string]> = [
    ['percent', t('dash.deal.kPercent', { defaultValue: 'Percent off' })], ['amount', t('dash.deal.kAmount', { defaultValue: 'Money off' })],
    ['free', t('dash.deal.kFree', { defaultValue: 'Something free' })], ['bogo', t('dash.deal.kBogo', { defaultValue: '2 for 1' })], ['other', t('dash.deal.kOther', { defaultValue: 'Something else' })],
  ];
  const lengths: Array<[number, string]> = [[7, t('deals.form.week1', { defaultValue: '1 week' })], [14, t('deals.form.week2', { defaultValue: '2 weeks' })], [30, t('deals.form.month1', { defaultValue: '1 month' })], [90, t('deals.form.month3', { defaultValue: '3 months' })]];
  const ready = draft.title.trim().length >= 3 && (!hasValue || Number(draft.value.replace(',', '.')) > 0) && !!draft.category && !!draft.city.trim();

  return (
    <div className={step === 3 ? 'max-w-md' : 'max-w-xl'} data-deal-form={step}>
      <BackLink label={step === 1 || (step === 2 && draft.id) ? t('deals.title', { defaultValue: 'Deals' }) : t('dash.tour.back', { defaultValue: 'Back' })} onClick={() => (step === 1 || (step === 2 && draft.id) ? onCancel() : setStep(step - 1))} />
      {!draft.id && <>
        <div className="flex gap-1.5" aria-hidden="true">{[1, 2, 3].map((i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-[#637BEC]' : 'bg-[#E1E3EA]'}`} />)}</div>
        <p className="mt-2.5 mb-1 text-sm text-gray-600">{t('dash.tour.count', { n: step, total: 3, defaultValue: 'Step {{n}} of {{total}}' })}</p>
      </>}

      {step === 1 && <>
        <EasyTitle>{t('dash.deal.q1', { defaultValue: 'What is your deal?' })}</EasyTitle>
        <EasyList>
          {kinds.map(([k, label]) => (
            <button key={k} type="button" data-deal-type={k} onClick={() => { set('deal_type', k); setStep(2); }} className="w-full flex items-center gap-3 px-4 min-h-[60px] py-3 text-left hover:bg-[#F4F5F9] transition">
              <span className="flex-1 min-w-0"><span className="block text-[15px] font-medium">{label}</span><span className="block mt-0.5 text-sm text-gray-600">{placeholder[k]}</span></span>
              <ChevronRight className="w-5 h-5 text-gray-400 shrink-0" />
            </button>
          ))}
        </EasyList>
      </>}

      {step === 2 && (
        <form onSubmit={(e) => { e.preventDefault(); setStep(3); }}>
          <EasyTitle>{draft.id ? t('dash.deal.edit', { defaultValue: 'Change the deal' }) : t('dash.deal.q2', { defaultValue: 'Tell us more' })}</EasyTitle>
          <div className="space-y-5">
            {hasValue && (
              <EasyField label={draft.deal_type === 'percent' ? t('dash.deal.howPercent', { defaultValue: 'How many percent?' }) : t('dash.deal.howMuch', { currency: draft.currency, defaultValue: 'How much? ({{currency}})' })}>
                <input id="deal-value" className={`${bigInput} max-w-[9rem]`} inputMode="decimal" value={draft.value} onChange={(e) => set('value', e.target.value)} placeholder={draft.deal_type === 'percent' ? '20' : '10'} />
              </EasyField>
            )}
            <EasyField label={t('dash.deal.title', { defaultValue: 'The deal in a few words' })}>
              <input id="deal-title" className={bigInput} maxLength={80} value={draft.title} onChange={(e) => set('title', e.target.value)} placeholder={placeholder[draft.deal_type]} />
            </EasyField>
            <div>
              <p className="mb-1.5 text-sm font-semibold">{t('dash.deal.howLong', { defaultValue: 'How long?' })}</p>
              <div className="flex flex-wrap gap-2" role="radiogroup">
                {lengths.map(([n, label]) => { const at = endAfter(n), on = at === draft.ends_at; return <button key={n} type="button" role="radio" aria-checked={on} data-deal-length={n} onClick={() => set('ends_at', at)} className={pillCls(on)}>{label}</button>; })}
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-5">
              <EasyField label={t('dash.deal.kind', { defaultValue: 'My kind of shop' })}>
                <select id="deal-cat" className={bigInput} value={draft.category} onChange={(e) => set('category', e.target.value as DealDraft['category'])}>
                  <option value="">{t('deals.form.pick', { defaultValue: 'Pick one' })}</option>
                  {DEAL_CATEGORIES.map((c) => <option key={c} value={c}>{t(`industries.${c}`, { defaultValue: c === 'other' ? 'Other' : c })}</option>)}
                </select>
              </EasyField>
              <EasyField label={t('deals.form.city', { defaultValue: 'City' })}><input id="deal-city" className={bigInput} maxLength={60} value={draft.city} onChange={(e) => set('city', e.target.value)} placeholder={t('deals.form.cityPh', { defaultValue: 'Your city' })} /></EasyField>
            </div>
            <EasyMore label={t('dash.easy.moreOptions', { defaultValue: 'More options' })} testId="deal">
              <div className="grid sm:grid-cols-2 gap-5">
                <EasyField label={t('deals.form.starts', { defaultValue: 'Starts' })}><input id="deal-starts" type="datetime-local" className={bigInput} value={draft.starts_at} onChange={(e) => set('starts_at', e.target.value)} /></EasyField>
                <EasyField label={t('deals.form.ends', { defaultValue: 'Ends' })}><input id="deal-ends" type="datetime-local" className={bigInput} value={draft.ends_at} onChange={(e) => set('ends_at', e.target.value)} /></EasyField>
              </div>
              <div>
                <p className="mb-1.5 text-sm font-semibold">{t('dash.deal.days', { defaultValue: 'Only on these days' })}</p>
                <div className="flex flex-wrap gap-2">
                  {[1, 2, 3, 4, 5, 6, 7].map((n) => { const on = draft.days.includes(n); return (
                    <button key={n} type="button" aria-pressed={on} data-deal-day={n} onClick={() => set('days', on ? draft.days.filter((x) => x !== n) : [...draft.days, n].sort((a, b) => a - b))} className={`${pillCls(on)} !px-0 w-12`}>{weekday.format(new Date(Date.UTC(2024, 0, n, 12)))}</button>
                  ); })}
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-sm font-semibold">{t('dash.deal.hours', { defaultValue: 'Only at certain hours' })}</span>
                  <BigSwitch on={draft.hours} label={t('dash.deal.hours', { defaultValue: 'Only at certain hours' })} testId="deal-hours" onChange={() => set('hours', !draft.hours)} />
                </div>
                {draft.hours && (
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <input type="time" className={bigInput} value={draft.start_time} onChange={(e) => set('start_time', e.target.value)} aria-label={t('deals.form.from', { defaultValue: 'From' })} />
                    <input type="time" className={bigInput} value={draft.end_time} onChange={(e) => set('end_time', e.target.value)} aria-label={t('deals.form.until', { defaultValue: 'until' })} />
                  </div>
                )}
              </div>
              {locations.length > 0 && (
                <EasyField label={t('dash.deal.branch', { defaultValue: 'Address to show' })}>
                  <select id="deal-branch" className={bigInput} value={draft.location_id} onChange={(e) => set('location_id', e.target.value)}>
                    <option value="">{locations.length > 1 ? t('deals.form.allBranches', { defaultValue: 'All branches' }) : t('deals.form.noAddress', { defaultValue: 'Do not show an address' })}</option>
                    {locations.map((l) => <option key={l.id} value={l.id}>{l.name}{l.address ? ` · ${l.address}` : ''}</option>)}
                  </select>
                </EasyField>
              )}
              <EasyField label={t('dash.deal.code', { defaultValue: 'Code to show at the counter' })}><input id="deal-code" className={`${bigInput} uppercase`} maxLength={30} value={draft.code} onChange={(e) => set('code', e.target.value.toUpperCase())} placeholder="WINTER20" /></EasyField>
              <EasyField label={t('dash.deal.desc', { defaultValue: 'More about it' })}><textarea id="deal-desc" className={`${bigInput} resize-none`} rows={3} maxLength={500} value={draft.description} onChange={(e) => set('description', e.target.value)} /></EasyField>
              <EasyField label={t('dash.deal.rules', { defaultValue: 'Rules' })}><textarea id="deal-terms" className={`${bigInput} resize-none`} rows={2} maxLength={300} value={draft.terms} onChange={(e) => set('terms', e.target.value)} placeholder={t('deals.form.termsPh', { defaultValue: 'One per customer. Not with other offers.' })} /></EasyField>
            </EasyMore>
            <button type="submit" disabled={!ready} data-deal-next className={bigDark}>{t('dash.deal.next', { defaultValue: 'Next' })}</button>
            {draft.id && (asking
              ? <EasyAsk testId="deal" busy={saving} title={t('deals.deleteTitle', { defaultValue: 'Delete this deal?' })} text={t('dash.deal.askText', { defaultValue: 'It’s gone from the deals page right away.' })} yes={t('deals.delete', { defaultValue: 'Delete' })} no={t('dash.easy.no', { defaultValue: 'No' })} onNo={() => setAsking(false)} onYes={() => onDelete(draft.id!)} />
              : <button type="button" onClick={() => setAsking(true)} data-deal-delete className="text-sm font-medium text-red-600">{t('dash.deal.delete', { defaultValue: 'Delete this deal' })}</button>)}
          </div>
        </form>
      )}

      {step === 3 && <>
        <EasyTitle>{t('dash.deal.q3', { defaultValue: 'This is what people see' })}</EasyTitle>
        <DealCard deal={preview} preview />
        {error && <p role="alert" className="mt-4 text-sm text-red-700" data-deal-error>{error}</p>}
        <button type="button" onClick={onSave} disabled={saving} data-deal-save className={`${bigDark} mt-5`}>{saving && <Loader2 className="w-5 h-5 animate-spin" />}{draft.id ? t('dash.easy.save', { defaultValue: 'Save' }) : t('dash.deal.publish', { defaultValue: 'Show my deal' })}</button>
      </>}
    </div>
  );
}
