import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import QRCode from 'react-qr-code';
import { ArrowLeft, ArrowRight, CakeSlice, LayoutGrid, Stamp, Check, ChevronRight, Coffee, Gift, Loader2, Pencil, Percent, Printer, Rocket, X, type LucideIcon } from 'lucide-react';
import type { Campaign } from '../types';
import type { GuideTarget } from '../lib/guideContent';
import { businessPageUrl, pageIsOn, savePageExtras, setBusinessPageEnabled, type MyBusinessPage } from '../lib/businessPage';
import { PAGE_FEATURES, featuresOff, onlyStampCard, setPageFeature, withFeature, type PageFeature } from '../lib/pageFeatures';
import { BigSwitch, Chip, EasyList, bigDark, bigInput, bigLine } from './easyUi';
import { StampCounts } from './BusinessPagePanel';

// The setup a shop sees on first sign-in (and existing shops once): three
// questions, answered by tapping. The reward, what the page shows, and the QR
// code. The page is switched on on the way to the last step. The Guide can
// open it again.

/** The reward a shop gets at sign-up (MerchantOnboarding), so not chosen yet. */
const SIGNUP_OFFER = 'Buy 6, get 1 free';
const STEPS = 3;

export type TourTarget = GuideTarget | { tab: 'GUIDE' };

export function SetupTour({ campaign, page, menuOn, step, onStep, onUpdateCampaign, onPageSaved, onMenuOn, onGo, onClose }: {
  campaign: Campaign;
  /** null while it loads (or when it can't). */
  page: MyBusinessPage | null;
  menuOn: boolean;
  step: number;
  onStep: (n: number) => void;
  onUpdateCampaign: (patch: Partial<Campaign>) => Promise<unknown>;
  onPageSaved: (p: MyBusinessPage) => void;
  onMenuOn: (on: boolean) => void;
  /** Opens a page and keeps the steps for later, at this step. */
  onGo: (to: TourTarget, step: number) => void;
  /** Finished or closed: not shown again (the Guide can open it). */
  onClose: (then?: TourTarget) => void;
}) {
  const { t } = useTranslation();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const saveError = t('dash.tour.saveError', { defaultValue: 'Couldn’t save. Please try again.' });

  // ---- 1: the reward ----
  const presets: Array<[string, LucideIcon, string, string]> = [
    ['coffee', Coffee, t('dash.tour.aCoffee', { defaultValue: 'A coffee' }), t('dash.tour.freeCoffee', { defaultValue: 'a free coffee' })],
    ['dessert', CakeSlice, t('dash.tour.aDessert', { defaultValue: 'A dessert' }), t('dash.tour.freeDessert', { defaultValue: 'a free dessert' })],
    ['percent', Percent, t('dash.tour.tenOff', { defaultValue: '10% off' }), t('dash.tour.tenOffOffer', { defaultValue: '10% off' })],
  ];
  const saved = campaign.offerTitle.trim();
  const [offer, setOffer] = useState(saved === SIGNUP_OFFER ? '' : saved);
  const [own, setOwn] = useState(saved !== SIGNUP_OFFER && !presets.some(([, , , text]) => text === saved));
  const [stamps, setStamps] = useState(campaign.maxStamps);

  // ---- 2: what the page shows ----
  const off = featuresOff(page);
  const hidden = page?.featuresHidden ?? [];
  const [busy, setBusy] = useState<string | null>(null);
  const [wifiOn, setWifiOn] = useState(false);
  const [wifi, setWifi] = useState({ ssid: '', password: '' });
  useEffect(() => {
    setWifi({ ssid: page?.extras?.wifiSsid ?? '', password: page?.extras?.wifiPassword ?? '' });
    setWifiOn(!!page?.extras?.wifiSsid && !featuresOff(page).includes('wifi'));
  }, [page?.slug]); // eslint-disable-line react-hooks/exhaustive-deps
  const on: Partial<Record<PageFeature, boolean>> = {
    card: !off.includes('card'), menu: menuOn && !off.includes('menu'), wifi: wifiOn, feedback: !!page?.extras?.feedbackOn, game: !!page?.extras?.gameOn,
  };
  const text: Partial<Record<PageFeature, string>> = {
    card: t('dash.tour.cardText', { n: campaign.maxStamps, reward: campaign.offerTitle, defaultValue: '{{n}} stamps, then: {{reward}}' }),
    menu: on.menu ? t('dash.tour.menuText', { defaultValue: 'Customers see it on their phone' }) : t('dash.tour.menuLater', { defaultValue: 'Add it now or later' }),
    wifi: t('dash.tour.wifiText', { defaultValue: 'Customers get the password' }),
    feedback: t('dash.tour.feedbackText', { defaultValue: 'Only you can read it' }),
    game: t('dash.tour.gameText', { defaultValue: 'Something to do while waiting' }),
  };
  const flip = async (key: PageFeature) => {
    if (!page) return;
    if (key === 'wifi') { setWifiOn(!wifiOn); return; }
    const next = !on[key];
    setBusy(key); setError(null);
    const list = await setPageFeature(campaign.id, key, next);
    setBusy(null);
    if (!list) { setError(saveError); return; }
    if (key === 'menu') onMenuOn(next);
    onPageSaved(withFeature(page, key, next, list));
  };

  // "Only the stamp card": everything else goes off (and stays saved).
  const others = PAGE_FEATURES.filter((f) => f.key !== 'card' && !hidden.includes(f.key));
  const canAdd = others.some((f) => f.key in text);
  const [more, setMore] = useState<boolean | null>(null);
  const showMore = canAdd && (more ?? others.some((f) => on[f.key]));
  const onlyCard = async () => {
    if (!page) return;
    setBusy('only'); setError(null);
    const { page: p, ok } = await onlyStampCard(campaign.id, page, menuOn);
    setBusy(null);
    onPageSaved(p);
    if (ok) { onMenuOn(false); setWifiOn(false); setMore(false); } else setError(saveError);
  };

  /** Saves this step; false when it failed. */
  const save = async (): Promise<boolean> => {
    if (step === 0) {
      if (!offer.trim() || (offer.trim() === saved && stamps === campaign.maxStamps)) return true;
      return (await onUpdateCampaign({ offerTitle: offer.trim(), maxStamps: stamps })) !== false;
    }
    if (step === 1 && page) {
      let p = page;
      const ssid = wifi.ssid.trim();
      if (p.extras && wifiOn && ssid && (ssid !== p.extras.wifiSsid || (wifi.password || null) !== p.extras.wifiPassword)) {
        const r = await savePageExtras(campaign.id, { ...p.extras, wifiSsid: ssid, wifiPassword: wifi.password || null });
        if (!r.ok) return false;
        p = { ...p, extras: r.extras };
      }
      const wifiShown = !!p.extras?.wifiSsid && !featuresOff(p).includes('wifi');
      if (p.extras?.wifiSsid && !hidden.includes('wifi') && wifiShown !== wifiOn) {
        const list = await setPageFeature(campaign.id, 'wifi', wifiOn);
        if (!list) return false;
        p = withFeature(p, 'wifi', wifiOn, list);
      }
      if (!pageIsOn(p)) {
        if (!(await setBusinessPageEnabled(campaign.id, true))) return false;
        p = { ...p, enabled: true };
      }
      if (p !== page) onPageSaved(p);
    }
    return true;
  };
  const next = async () => {
    setSaving(true); setError(null);
    const ok = await save().catch(() => false);
    setSaving(false);
    if (ok) onStep(step + 1); else setError(saveError);
  };

  const tile = (key: string, Icon: LucideIcon, label: string, picked: boolean, pick: () => void) => (
    <button key={key} type="button" aria-pressed={picked} disabled={busy === 'only'} onClick={pick} data-tour-pick={key}
      className={`relative rounded-[20px] border-2 min-h-[104px] px-2 py-4 flex flex-col items-center justify-center gap-2.5 text-[17px] leading-snug font-semibold text-center transition ${picked ? 'border-green-600 bg-green-50' : 'border-[#E3E2DF] bg-white'}`}>
      {busy === key ? <Loader2 className="w-7 h-7 animate-spin" /> : <Icon className="w-7 h-7" />}{label}
      {picked && <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-green-600 text-white flex items-center justify-center"><Check className="w-4 h-4" strokeWidth={3} /></span>}
    </button>
  );

  let title = '';
  let body: ReactNode = null;
  if (step === 0) {
    title = t('dash.tour.q1', { defaultValue: 'What reward do your customers get?' });
    body = (
      <>
        <div className="grid grid-cols-2 gap-3">
          {presets.map(([key, Icon, label, value]) => tile(key, Icon, label, !own && offer === value, () => { setOwn(false); setOffer(value); }))}
          {tile('own', Pencil, t('dash.tour.ownReward', { defaultValue: 'Something else' }), own, () => { if (!own) { setOwn(true); setOffer(''); } })}
        </div>
        {own && (
          <input value={offer} autoFocus maxLength={60} onChange={(e) => setOffer(e.target.value)} data-tour-offer className={bigInput}
            aria-label={t('dash.tour.rewardLabel', { defaultValue: 'Reward' })} placeholder={t('dash.tour.rewardPh', { defaultValue: 'a free coffee' })} />
        )}
        <StampCounts value={stamps} onChange={setStamps} />
        {offer.trim() && (
          <div className="rounded-2xl bg-[#F7F7F5] px-4 py-3.5 flex items-start gap-3 text-[17px] leading-snug" data-tour-says>
            <Gift className="w-6 h-6 shrink-0" />{t('dash.tour.cardText', { n: stamps, reward: offer.trim(), defaultValue: '{{n}} stamps, then: {{reward}}' })}
          </div>
        )}
      </>
    );
  } else if (step === 1) {
    title = t('dash.tour.q2', { defaultValue: 'What should your page show?' });
    body = (
      <>
        {page && canAdd && !hidden.includes('card') && (
          <div className="grid grid-cols-2 gap-3">
            {tile('only', Stamp, t('dash.tour.onlyCard', { defaultValue: 'Only the stamp card' }), !showMore, () => void onlyCard())}
            {tile('more', LayoutGrid, t('dash.tour.andMore', { defaultValue: 'Stamp card and more' }), showMore, () => setMore(true))}
          </div>
        )}
        {page && (showMore || hidden.includes('card')) && (
          <EasyList>
            {PAGE_FEATURES.filter((f) => f.key in text && !hidden.includes(f.key)).map((f) => {
              const label = (
                <span className="flex-1 min-w-0">
                  <span className="block text-[17px] font-semibold leading-snug">{t(`dash.easy.f.${f.key}`, { defaultValue: f.label })}</span>
                  <span className="block text-[15px] leading-snug text-gray-600">{text[f.key]}</span>
                </span>
              );
              // A menu needs its dishes first, so it opens the menu instead.
              if (f.key === 'menu' && !on.menu) {
                return (
                  <button key={f.key} type="button" onClick={() => onGo({ page: 'menu' }, step)} data-tour-feature="menu" className="w-full flex items-center gap-3.5 px-4 py-3 text-left">
                    <Chip icon={f.icon} tint={f.tint} off />{label}<ChevronRight className="w-5 h-5 text-gray-400 shrink-0" />
                  </button>
                );
              }
              return (
                <div key={f.key} className="px-4 py-3" data-tour-feature={f.key}>
                  <div className="flex items-center gap-3.5">
                    <Chip icon={f.icon} tint={f.tint} off={!on[f.key]} />{label}
                    {busy === f.key ? <span className="w-14 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-gray-400" /></span>
                      : <BigSwitch on={!!on[f.key]} onChange={() => void flip(f.key)} label={t(`dash.easy.f.${f.key}`, { defaultValue: f.label })} testId={`tour-${f.key}`} />}
                  </div>
                  {f.key === 'wifi' && wifiOn && (
                    <div className="mt-3 space-y-2.5">
                      <input value={wifi.ssid} maxLength={32} autoComplete="off" onChange={(e) => setWifi({ ...wifi, ssid: e.target.value })} className={bigInput} data-tour-ssid
                        placeholder={t('dash.easy.wifiName', { defaultValue: 'Wi-Fi name' })} aria-label={t('dash.easy.wifiName', { defaultValue: 'Wi-Fi name' })} />
                      <input value={wifi.password} maxLength={63} autoComplete="off" spellCheck={false} onChange={(e) => setWifi({ ...wifi, password: e.target.value })} className={bigInput}
                        placeholder={t('dash.easy.wifiPassword', { defaultValue: 'Password' })} aria-label={t('dash.easy.wifiPassword', { defaultValue: 'Password' })} />
                    </div>
                  )}
                </div>
              );
            })}
          </EasyList>
        )}
        <p className="text-center text-[15px] text-gray-600">{t('dash.tour.anyTime', { defaultValue: 'You can change this any time.' })}</p>
      </>
    );
  } else {
    title = t('dash.tour.qrTitle', { defaultValue: 'Print your QR code' });
    body = (
      <>
        <p className="text-[17px] leading-snug text-gray-600">{t('dash.tour.qrText', { defaultValue: 'Put it on your tables or at the counter. Customers scan it.' })}</p>
        {page && (
          <div className="rounded-[20px] bg-[#F7F7F5] p-6 flex flex-col items-center gap-4 text-center">
            <span className="rounded-2xl bg-white p-4"><QRCode value={businessPageUrl(page.slug)} size={176} /></span>
            <span className="text-[17px] font-bold">{campaign.businessName}</span>
          </div>
        )}
        {pageIsOn(page) && <p className="flex items-center gap-2.5 text-[17px]" data-tour-page-on><Check className="w-6 h-6 text-green-600" strokeWidth={2.6} />{t('dash.tour.pageOn', { defaultValue: 'Your page is on.' })}</p>}
        {campaign.approvalStatus === 'pending' && (
          <p className="rounded-2xl bg-blue-50 px-4 py-3.5 text-[15px] leading-snug text-blue-900" data-tour-pending>
            {t('dash.tour.pending', { defaultValue: 'We are checking your account, usually within 6 to 12 hours. You can try everything now. Customers can join once you are approved.' })}
          </p>
        )}
      </>
    );
  }

  return (
    <div className="fixed inset-0 z-[95] bg-black/40 flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="setup-tour-title" data-setup-tour={step + 1}>
      <div className="w-full sm:max-w-lg h-[100dvh] sm:h-auto sm:max-h-[92vh] flex flex-col bg-white sm:rounded-[24px] shadow-xl">
        <div className="px-5 pt-5">
          <div className="flex gap-1.5" aria-hidden="true">
            {Array.from({ length: STEPS }, (_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-green-600' : 'bg-[#E3E2DF]'}`} />)}
          </div>
          <div className="mt-2.5 flex items-center gap-2 text-[15px] text-gray-600">
            {step > 0 && (
              <button type="button" onClick={() => onStep(step - 1)} aria-label={t('dash.tour.back', { defaultValue: 'Back' })} data-tour-back className="-ml-2 p-2 rounded-lg hover:bg-[#EFEFEE]"><ArrowLeft className="w-5 h-5" /></button>
            )}
            <span data-tour-count>{t('dash.tour.count', { n: step + 1, total: STEPS, defaultValue: 'Step {{n}} of {{total}}' })}</span>
            <button type="button" onClick={() => onClose()} aria-label={t('dash.tour.close', { defaultValue: 'Close' })} data-tour-close className="ml-auto -mr-2 p-2 rounded-lg hover:bg-[#EFEFEE]"><X className="w-5 h-5" /></button>
          </div>
        </div>
        <div className="px-5 pt-1 pb-5 flex-1 overflow-y-auto space-y-5">
          <h2 id="setup-tour-title" className="text-[28px] leading-tight font-serif-display font-semibold">{title}</h2>
          {body}
        </div>
        <div className="px-5 pt-3 border-t notion-border space-y-2.5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          {error && <p className="text-[15px] text-red-600" role="alert">{error}</p>}
          {step < STEPS - 1 ? (
            <button type="button" className={bigDark} onClick={() => void next()} disabled={saving || busy !== null} data-tour-next>
              {t('dash.tour.next', { defaultValue: 'Next' })}{saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <ArrowRight className="w-5 h-5" />}
            </button>
          ) : (
            <>
              <button type="button" className={bigDark} onClick={() => onClose({ page: 'qr' })} data-tour-print><Printer className="w-5 h-5" />{t('dash.tour.print', { defaultValue: 'Print' })}</button>
              <button type="button" className={bigLine} onClick={() => onClose()} data-tour-later>{t('dash.tour.later', { defaultValue: 'Later' })}</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/** The slim bar at the top of the page that brings the setup back after leaving it for the menu
 *  (in the page, not floating, so it never covers a button). */
export function SetupTourPill({ step, onOpen, onDismiss }: { step: number; onOpen: () => void; onDismiss: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="mb-6 flex items-center rounded-xl bg-[#37352F] text-white" data-setup-pill>
      <button type="button" onClick={onOpen} className="flex-1 min-w-0 flex items-center gap-2 pl-4 pr-2 py-2.5 text-left text-sm font-medium" data-setup-pill-open>
        <Rocket className="w-4 h-4 shrink-0" />
        <span className="truncate">{t('dash.tour.pill', { n: step + 1, total: STEPS, defaultValue: 'Continue setup · {{n}} of {{total}}' })}</span>
        <ArrowRight className="w-4 h-4 shrink-0" />
      </button>
      <button type="button" onClick={onDismiss} aria-label={t('dash.tour.pillClose', { defaultValue: 'Hide the setup steps' })} data-setup-pill-close
        className="p-2 mr-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
