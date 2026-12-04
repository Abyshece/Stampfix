import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft, ArrowRight, BadgePercent, BookOpen, Check, ExternalLink, Loader2, Megaphone, QrCode, Rocket, ScanLine,
  Smartphone, Store, Users, UtensilsCrossed, Wallet, X, type LucideIcon,
} from 'lucide-react';
import type { Campaign } from '../types';
import type { GuideTarget } from '../lib/guideContent';

// The setup steps a shop sees on first sign-in (and existing shops once):
// what to do before the first guest arrives. "Do it now" opens the right
// page and keeps a small "Continue setup" button; the Guide can open the
// steps again. Ticks come from what the shop has really done.

/** The reward a shop gets at sign-up (MerchantOnboarding), so not chosen yet. */
const SIGNUP_OFFER = 'Buy 6, get 1 free';

export type TourTarget = GuideTarget | { tab: 'GUIDE' };

export type TourStepId = 'welcome' | 'reward' | 'page' | 'qr' | 'stamps' | 'test' | 'extras';
export const TOUR_STEPS: TourStepId[] = ['welcome', 'reward', 'page', 'qr', 'stamps', 'test', 'extras'];

export interface TourFacts {
  pageOn: boolean;
  qrDownloaded: boolean;
  firstStamp: boolean;
  /** The guest-facing address to try: the Business page, or the sign-up link while it's off. */
  tryUrl: string;
}

export function tourStepDone(id: TourStepId, campaign: Campaign, f: TourFacts): boolean | null {
  switch (id) {
    case 'reward': return campaign.offerTitle.trim() !== SIGNUP_OFFER;
    case 'page': return f.pageOn;
    case 'qr': return f.qrDownloaded;
    case 'test': return f.firstStamp;
    default: return null; // nothing to tick
  }
}

export function SetupTour({ campaign, facts, step, onStep, onUpdateCampaign, onGo, onClose }: {
  campaign: Campaign;
  facts: TourFacts;
  step: number;
  onStep: (n: number) => void;
  onUpdateCampaign: (patch: Partial<Campaign>) => Promise<unknown>;
  /** Opens a page and keeps the steps for later, at this step. */
  onGo: (to: TourTarget, step: number) => void;
  /** Finished or closed: not shown again (the Guide can open it). */
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const id = TOUR_STEPS[step] ?? 'welcome';
  const last = step === TOUR_STEPS.length - 1;
  const [offer, setOffer] = useState(campaign.offerTitle.trim() === SIGNUP_OFFER ? '' : campaign.offerTitle);
  const [stamps, setStamps] = useState(campaign.maxStamps);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  const rewardChanged = !!offer.trim() && (offer.trim() !== campaign.offerTitle.trim() || stamps !== campaign.maxStamps);
  const rewardValid = stamps >= 1 && stamps <= 20;

  const next = async () => {
    if (id === 'reward' && rewardChanged) {
      if (!rewardValid) return;
      setSaving(true); setError(false);
      try {
        const ok = await onUpdateCampaign({ offerTitle: offer.trim(), maxStamps: stamps });
        if (ok === false) { setError(true); return; }
      } catch { setError(true); return; } finally { setSaving(false); }
    }
    if (last) onClose(); else onStep(step + 1);
  };

  const done = tourStepDone(id, campaign, facts);
  const doIt = (label: string, to: TourTarget, icon: LucideIcon = ArrowRight) => {
    const Icon = icon;
    return (
      <button type="button" onClick={() => onGo(to, step)} data-tour-go
        className="inline-flex items-center gap-1.5 rounded-lg border notion-border bg-white px-3.5 py-2 text-sm font-medium text-[#37352F] hover:bg-[#F7F7F5] transition">
        {label}<Icon className="w-4 h-4" />
      </button>
    );
  };
  const status = (yes: string, no: string) => done !== null && (
    <div className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${done ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-800'}`} data-tour-status={done ? 'done' : 'todo'}>
      {done ? <Check className="w-3.5 h-3.5" /> : <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />}{done ? yes : no}
    </div>
  );
  const row = (Icon: LucideIcon, text: ReactNode) => (
    <li className="flex items-start gap-3">
      <span className="w-8 h-8 shrink-0 rounded-lg bg-[#EFEFEE] flex items-center justify-center"><Icon className="w-4 h-4 text-[#37352F]" /></span>
      <span className="text-sm text-gray-600 leading-relaxed pt-1.5">{text}</span>
    </li>
  );
  const numbered = (items: string[]) => (
    <ol className="space-y-2">
      {items.map((it, n) => (
        <li key={n} className="flex gap-3 text-sm text-gray-600 leading-relaxed">
          <span className="mt-0.5 w-5 h-5 shrink-0 rounded-full bg-[#37352F] text-white text-[11px] font-semibold flex items-center justify-center">{n + 1}</span>{it}
        </li>
      ))}
    </ol>
  );

  let title = '';
  let body: ReactNode = null;
  switch (id) {
    case 'welcome':
      title = t('dash.tour.welcomeTitle', { name: campaign.businessName, defaultValue: 'Welcome to Stampfix, {{name}}!' });
      body = (
        <>
          <p className="text-sm text-gray-600 leading-relaxed">{t('dash.tour.welcomeBody', { defaultValue: 'Here is how to get your shop ready, step by step. It takes about 10 minutes, and you can stop and continue later.' })}</p>
          <ul className="space-y-3">
            {row(QrCode, t('dash.tour.welcome1', { defaultValue: 'One QR code for your door, your tables and your counter.' }))}
            {row(Wallet, t('dash.tour.welcome2', { defaultValue: 'A digital stamp card in Apple Wallet and Google Wallet. Guests need no app.' }))}
            {row(Store, t('dash.tour.welcome3', { defaultValue: 'A Business page with your menu, table ordering, links, Wi-Fi and reviews.' }))}
          </ul>
          {campaign.approvalStatus === 'pending' && (
            <p className="rounded-lg bg-blue-50 border border-blue-200 px-3 py-2 text-sm text-blue-900" data-tour-pending>
              {t('dash.tour.pending', { defaultValue: 'We are checking your account, usually within 6 to 12 hours. Set up and test everything now. Real guests can join once you are approved.' })}
            </p>
          )}
        </>
      );
      break;
    case 'reward':
      title = t('dash.tour.rewardTitle', { defaultValue: 'Set your reward' });
      body = (
        <>
          <p className="text-sm text-gray-600 leading-relaxed">{t('dash.tour.rewardBody', { defaultValue: 'What do guests get, and after how many stamps? It shows on every card.' })}</p>
          <div className="grid grid-cols-[1fr_96px] gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-gray-500 mb-1">{t('dash.tour.rewardLabel', { defaultValue: 'Reward' })}</span>
              <input value={offer} onChange={(e) => setOffer(e.target.value)} maxLength={60} data-tour-offer
                placeholder={t('dash.tour.rewardPh', { defaultValue: 'a free coffee' })}
                className="w-full rounded-lg border notion-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#37352F]/20" />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-gray-500 mb-1">{t('dash.tour.stampsLabel', { defaultValue: 'Stamps' })}</span>
              <input type="number" min={1} max={20} value={stamps || ''} onChange={(e) => setStamps(Number(e.target.value) || 0)} data-tour-stamps
                className="w-full rounded-lg border notion-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#37352F]/20" />
            </label>
          </div>
          {!rewardValid && <p className="text-xs text-red-600">{t('dash.tour.stampsRange', { defaultValue: 'Choose between 1 and 20 stamps.' })}</p>}
          <p className="text-xs text-gray-500">{t('dash.tour.rewardHint', { defaultValue: 'For example a free coffee after 8 stamps, or 10% off after 5 visits. You can change it later in Settings › General.' })}</p>
          {error && <p className="text-xs text-red-600">{t('dash.tour.saveError', { defaultValue: 'Couldn’t save. Please try again.' })}</p>}
        </>
      );
      break;
    case 'page':
      title = t('dash.tour.pageTitle', { defaultValue: 'Set up your Business page' });
      body = (
        <>
          <p className="text-sm text-gray-600 leading-relaxed">{t('dash.tour.pageBody', { defaultValue: 'This is what guests see when they scan your QR code. Go through the steps there, then switch your page on.' })}</p>
          {numbered([
            t('dash.tour.page1', { defaultValue: 'Basics: a short hello, a header photo and a profile photo.' }),
            t('dash.tour.page2', { defaultValue: 'Buttons and Links: Wi-Fi, feedback, Instagram, your website and more.' }),
            t('dash.tour.page3', { defaultValue: 'Switch the page on with the switch at the top.' }),
          ])}
          {status(t('dash.tour.pageOn', { defaultValue: 'Your page is on' }), t('dash.tour.pageOff', { defaultValue: 'Your page is still off' }))}
          <div>{doIt(t('dash.tour.pageGo', { defaultValue: 'Set up my page' }), { page: 'profile' })}</div>
        </>
      );
      break;
    case 'qr':
      title = t('dash.tour.qrTitle', { defaultValue: 'Print your QR code' });
      body = (
        <>
          <p className="text-sm text-gray-600 leading-relaxed">{t('dash.tour.qrBody', { defaultValue: 'One QR code works everywhere. Download the poster or the table sticker and put it at the door, on the tables and at the counter.' })}</p>
          {status(t('dash.tour.qrDone', { defaultValue: 'Downloaded' }), t('dash.tour.qrTodo', { defaultValue: 'Not downloaded yet' }))}
          <div>{doIt(t('dash.tour.qrGo', { defaultValue: 'Get my QR code' }), { page: 'qr' }, QrCode)}</div>
        </>
      );
      break;
    case 'stamps': {
      const self = campaign.stampingMode === 'self_serve';
      const option = (on: boolean, Icon: LucideIcon, head: string, text: string) => (
        <div className={`rounded-xl border p-3 ${on ? 'border-[#37352F] bg-[#F7F7F5]' : 'notion-border'}`} data-tour-mode={on ? 'current' : undefined}>
          <div className="flex items-center gap-2 text-sm font-semibold text-[#37352F]">
            <Icon className="w-4 h-4" />{head}
            {on && <span className="ml-auto text-[11px] font-medium rounded-full bg-[#37352F] text-white px-2 py-0.5">{t('dash.tour.current', { defaultValue: 'You use this' })}</span>}
          </div>
          <p className="mt-1 text-sm text-gray-600 leading-relaxed">{text}</p>
        </div>
      );
      title = t('dash.tour.stampsTitle', { defaultValue: 'Choose how guests get stamps' });
      body = (
        <>
          <div className="space-y-2">
            {option(!self, ScanLine, t('dash.tour.scannerHead', { defaultValue: 'Scanner' }),
              t('dash.tour.scannerText', { defaultValue: 'Your staff scan the card in the guest’s wallet, in the Scanner. You need a phone or tablet at the counter.' }))}
            {option(self, Smartphone, t('dash.tour.selfHead', { defaultValue: 'Self-serve' }),
              t('dash.tour.selfText', { defaultValue: 'Guests tap “Collect a stamp” on your page and type your counter code. We check they are at your shop. No device needed.' }))}
          </div>
          {self && <p className="text-xs text-gray-500">{t('dash.tour.selfHint', { defaultValue: 'For self-serve, add your street address in Settings › Locations and put the counter card from Business page › QR code at the till.' })}</p>}
          <div>{doIt(t('dash.tour.stampsGo', { defaultValue: 'Stamping settings' }), { settings: 'stamping' })}</div>
        </>
      );
      break;
    }
    case 'test':
      title = t('dash.tour.testTitle', { defaultValue: 'Try it yourself' });
      body = (
        <>
          <p className="text-sm text-gray-600 leading-relaxed">{t('dash.tour.testBody', { defaultValue: 'Be your own first guest. It is the best way to see what your guests will see.' })}</p>
          {numbered([
            t('dash.tour.test1', { defaultValue: 'Scan your QR code with your own phone, or open your page below.' }),
            t('dash.tour.test2', { defaultValue: 'Get the stamp card and save it to Apple Wallet or Google Wallet.' }),
            t('dash.tour.test3', { defaultValue: 'Open the Scanner here and scan the card in your wallet. That is your first stamp.' }),
          ])}
          {status(t('dash.tour.testDone', { defaultValue: 'First stamp given' }), t('dash.tour.testTodo', { defaultValue: 'No stamp given yet' }))}
          <div className="flex flex-wrap gap-2">
            <a href={facts.tryUrl} target="_blank" rel="noopener noreferrer" data-tour-try
              className="inline-flex items-center gap-1.5 rounded-lg border notion-border bg-white px-3.5 py-2 text-sm font-medium text-[#37352F] hover:bg-[#F7F7F5] transition">
              {t('dash.tour.testOpen', { defaultValue: 'Open my page' })}<ExternalLink className="w-4 h-4" />
            </a>
            {doIt(t('dash.tour.testScan', { defaultValue: 'Open the Scanner' }), { tab: 'DASHBOARD' }, ScanLine)}
          </div>
        </>
      );
      break;
    case 'extras': {
      const extra = (Icon: LucideIcon, label: string, text: string, to: TourTarget) => (
        <li>
          <button type="button" onClick={() => onGo(to, step)} data-tour-extra
            className="w-full flex items-start gap-3 rounded-xl border notion-border bg-white p-3 text-left hover:bg-[#F7F7F5] transition">
            <span className="w-8 h-8 shrink-0 rounded-lg bg-[#EFEFEE] flex items-center justify-center"><Icon className="w-4 h-4 text-[#37352F]" /></span>
            <span className="flex-1">
              <span className="block text-sm font-semibold text-[#37352F]">{label}</span>
              <span className="block text-xs text-gray-500 leading-relaxed">{text}</span>
            </span>
            <ArrowRight className="w-4 h-4 text-gray-400 mt-2" />
          </button>
        </li>
      );
      title = t('dash.tour.extrasTitle', { defaultValue: 'You’re ready. When you have time:' });
      body = (
        <ul className="space-y-2">
          {extra(UtensilsCrossed, t('dash.tour.xMenu', { defaultValue: 'Menu & table ordering' }), t('dash.tour.xMenuText', { defaultValue: 'Guests order from their table and pay at the counter.' }), { page: 'menu' })}
          {extra(Megaphone, t('dash.tour.xCampaigns', { defaultValue: 'Campaigns' }), t('dash.tour.xCampaignsText', { defaultValue: 'Bring guests back with a message on their wallet card.' }), { tab: 'OFFERS' })}
          {extra(BadgePercent, t('dash.tour.xDeals', { defaultValue: 'Deals' }), t('dash.tour.xDealsText', { defaultValue: 'Get found by new guests on the Stampfix deals page.' }), { tab: 'DEALS' })}
          {extra(Users, t('dash.tour.xStaff', { defaultValue: 'Staff' }), t('dash.tour.xStaffText', { defaultValue: 'A PIN for each team member, so you see who gave which stamp.' }), { settings: 'staff' })}
          {extra(BookOpen, t('dash.tour.xGuide', { defaultValue: 'The Guide' }), t('dash.tour.xGuideText', { defaultValue: 'Every page explained, with examples. It’s in the sidebar.' }), { tab: 'GUIDE' })}
        </ul>
      );
      break;
    }
  }

  return (
    <div className="fixed inset-0 z-[95] bg-black/40 flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="setup-tour-title" data-setup-tour={id}>
      <div className="w-full sm:max-w-lg max-h-[92vh] flex flex-col bg-white rounded-t-2xl sm:rounded-2xl shadow-xl">
        <div className="px-5 pt-4 pb-3 border-b notion-border">
          <div className="flex items-center gap-2">
            <Rocket className="w-4 h-4 text-[#37352F]" />
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">{t('dash.tour.kicker', { defaultValue: 'Get started' })}</span>
            <span className="text-xs text-gray-400" data-tour-count>{t('dash.tour.count', { n: step + 1, total: TOUR_STEPS.length, defaultValue: 'Step {{n}} of {{total}}' })}</span>
            <button type="button" onClick={onClose} aria-label={t('dash.tour.close', { defaultValue: 'Close' })} data-tour-close
              className="ml-auto -mr-1 p-1.5 rounded-md text-gray-400 hover:text-[#37352F] hover:bg-[#EFEFEE] transition">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-3 flex gap-1" aria-hidden="true">
            {TOUR_STEPS.map((s, i) => {
              const d = tourStepDone(s, campaign, facts);
              return (
                <button key={s} type="button" tabIndex={-1} onClick={() => onStep(i)} title={String(i + 1)} data-tour-dot={s}
                  className={`h-1.5 flex-1 rounded-full transition ${i === step ? 'bg-[#37352F]' : d ? 'bg-green-500' : i < step ? 'bg-gray-400' : 'bg-gray-200'}`} />
              );
            })}
          </div>
        </div>
        <div className="px-5 py-5 overflow-y-auto space-y-4">
          <h2 id="setup-tour-title" className="text-xl font-semibold text-[#37352F]">{title}</h2>
          {body}
        </div>
        <div className="px-5 py-3 border-t notion-border flex items-center gap-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {step > 0 && (
            <button type="button" onClick={() => onStep(step - 1)} data-tour-back
              className="inline-flex items-center gap-1 text-sm font-medium text-gray-600 hover:text-[#37352F] px-1 py-2">
              <ArrowLeft className="w-4 h-4" />{t('dash.tour.back', { defaultValue: 'Back' })}
            </button>
          )}
          {step === 0 && (
            <button type="button" onClick={onClose} data-tour-skip className="text-sm text-gray-500 hover:text-[#37352F] px-1 py-2">
              {t('dash.tour.skip', { defaultValue: 'I’ll look around myself' })}
            </button>
          )}
          <button type="button" onClick={() => void next()} disabled={saving || (id === 'reward' && rewardChanged && !rewardValid)} data-tour-next
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-[#37352F] px-4 py-2 text-sm font-medium text-white hover:bg-[#2a2a28] disabled:opacity-40 transition">
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            {last ? t('dash.tour.finish', { defaultValue: 'Finish' })
              : step === 0 ? t('dash.tour.start', { defaultValue: 'Let’s start' })
                : id === 'reward' && rewardChanged ? t('dash.tour.saveNext', { defaultValue: 'Save and continue' })
                  : t('dash.tour.next', { defaultValue: 'Next' })}
            {!last && !saving && <ArrowRight className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}

/** The slim bar at the top of the page that brings the setup steps back after "Do it now"
 *  (in the page, not floating, so it never covers a button). */
export function SetupTourPill({ step, onOpen, onDismiss }: { step: number; onOpen: () => void; onDismiss: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="mb-6 flex items-center rounded-xl bg-[#37352F] text-white" data-setup-pill>
      <button type="button" onClick={onOpen} className="flex-1 min-w-0 flex items-center gap-2 pl-4 pr-2 py-2.5 text-left text-sm font-medium" data-setup-pill-open>
        <Rocket className="w-4 h-4 shrink-0" />
        <span className="truncate">{t('dash.tour.pill', { n: step + 1, total: TOUR_STEPS.length, defaultValue: 'Continue setup · {{n}} of {{total}}' })}</span>
        <ArrowRight className="w-4 h-4 shrink-0" />
      </button>
      <button type="button" onClick={onDismiss} aria-label={t('dash.tour.pillClose', { defaultValue: 'Hide the setup steps' })} data-setup-pill-close
        className="p-2 mr-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
