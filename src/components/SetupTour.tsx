import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, CakeSlice, Camera, Check, Coffee, Download, Gift, LayoutGrid, Loader2, Pencil, Percent, Printer, QrCode, Rocket, ScanLine, Stamp, UtensilsCrossed, X, type LucideIcon } from 'lucide-react';
import type { Campaign } from '../types';
import { businessPageUrl, pageIsOn, pagePhotoUrl, setBusinessPageEnabled, type MyBusinessPage, type PublicBusinessPage } from '../lib/businessPage';
import { listMenu, listMenuUploads } from '../lib/ordering';
import { featuresOff, onlyStampCard, setPageFeature, shownLinks, shownPage, withFeature } from '../lib/pageFeatures';
import { COUNTER_POSTER_DESIGNS, type CounterPosterDesign } from '../lib/db';
import { availableStickerItems, buildStickerHtml, downloadStickerPng, prefetchStickerFonts, stickerItemsShown } from '../services/tableSticker';
import { AddPagePhoto } from './AddPagePhoto';
import { EasyLink, EasyList, EasyPills, bigDark, bigInput, bigLine } from './easyUi';
import { BusinessPageView } from './BusinessPage';
import { StampCounts } from './BusinessPagePanel';
import { LoyaltyPosterCard } from './LoyaltyPosterCard';
import { MenuFilePicker, useMenuFiles } from './MenuFilePicker';
import { StickerPreview, useStickerDesign } from './stickerShared';

// The setup a shop sees on first sign-in (and existing shops once). It asks what
// they came for (a stamp card, a menu or both) and sets up just that: the
// reward, the menu, the shop's photo, the poster to print, and how to start.
// The menu, the photo and the printing can wait: what was skipped is listed at the end, and the
// "Continue setup" button on Home stays for it. Everything is done right here.
// The Business page is switched on on the way to the poster.

/** The reward a shop gets at sign-up (MerchantOnboarding), so not chosen yet. */
const SIGNUP_OFFER = 'Buy 6, get 1 free';
/** The posters that don't mention a stamp card, for a shop that only wants the menu. */
const NO_CARD_POSTERS: CounterPosterDesign[] = ['page', 'hello'];
type Goal = 'card' | 'menu' | 'both';
type Step = 'goal' | 'reward' | 'menu' | 'photo' | 'print' | 'start';

export function SetupTour({ campaign, page, pageError, menuOn, step: at, onStep, onUpdateCampaign, onPageSaved, onMenuOn, country, isPro, alreadyPrinted, onDownloaded, onClose }: {
  campaign: Campaign;
  /** null while it loads (or when it can't). */
  page: MyBusinessPage | null;
  /** It couldn't be loaded: the steps go on without it. */
  pageError: boolean;
  menuOn: boolean;
  step: number;
  onStep: (n: number) => void;
  onUpdateCampaign: (patch: Partial<Campaign>) => Promise<unknown>;
  onPageSaved: (p: MyBusinessPage) => void;
  onMenuOn: (on: boolean) => void;
  country: string | null;
  isPro: boolean;
  /** They have downloaded a poster or sticker before. */
  alreadyPrinted: boolean;
  onDownloaded: () => void;
  /** All done: not shown again (the Guide can open it). Else a "Continue setup" button stays, for the given step. */
  onClose: (continueAt: number | null) => void;
}) {
  const { t, i18n } = useTranslation();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const saveError = t('dash.tour.saveError', { defaultValue: 'Couldn’t save. Please try again.' });

  // ---- What they came for ----
  const saved = campaign.offerTitle.trim();
  const off = featuresOff(page);
  const hidden = page?.featuresHidden ?? [];
  /** What the page is set to now. */
  const current: Goal = off.includes('card') ? 'menu' : !menuOn && page?.extras && !page.extras.feedbackOn && !page.extras.gameOn ? 'card' : 'both';
  const [picked, setPicked] = useState<Goal | null>(null);
  // Chosen before: in an earlier step, in the home page builder, or by a shop that is set up already.
  const goal = picked ?? (at > 0 || saved !== SIGNUP_OFFER ? current : null);
  const steps: Step[] = [
    ...(hidden.includes('card') || hidden.includes('menu') ? [] : ['goal' as const]),
    ...(goal === 'menu' || hidden.includes('card') ? [] : ['reward' as const]),
    ...(goal === 'card' || hidden.includes('menu') ? [] : ['menu' as const]),
    'photo', 'print', 'start',
  ];
  const index = Math.min(at, steps.length - 1);
  const step = steps[index];

  // ---- The reward ----
  const presets: Array<[string, LucideIcon, string, string]> = [
    ['coffee', Coffee, t('dash.tour.aCoffee', { defaultValue: 'A coffee' }), t('dash.tour.freeCoffee', { defaultValue: 'a free coffee' })],
    ['dessert', CakeSlice, t('dash.tour.aDessert', { defaultValue: 'A dessert' }), t('dash.tour.freeDessert', { defaultValue: 'a free dessert' })],
    ['percent', Percent, t('dash.tour.tenOff', { defaultValue: '10% off' }), t('dash.tour.tenOffOffer', { defaultValue: '10% off' })],
  ];
  const [offer, setOffer] = useState(saved === SIGNUP_OFFER ? '' : saved);
  const [own, setOwn] = useState(saved !== SIGNUP_OFFER && !presets.some(([, , , text]) => text === saved));
  const [stamps, setStamps] = useState(campaign.maxStamps);

  // ---- The menu ----
  const menuFiles = useMenuFiles(campaign.id);
  /** We have their photos and are typing the menu in. */
  const [menuSent, setMenuSent] = useState(false);
  /** Dishes are on it already. */
  const [menuThere, setMenuThere] = useState(false);
  useEffect(() => {
    let live = true;
    listMenu(campaign.id).then((m) => { if (live) setMenuThere(m.items.length > 0); }).catch(() => { /* asked for again */ });
    listMenuUploads(campaign.id).then(([u]) => { if (live && u && u.status !== 'done') setMenuSent(true); }).catch(() => { /* they can send it again */ });
    return () => { live = false; };
  }, [campaign.id]);
  const hasMenu = menuThere || menuSent;

  // ---- The page as customers will see it, and what gets printed ----
  const menuShown = goal !== 'card' && !off.includes('menu') && (hasMenu || goal === 'menu');
  const view: PublicBusinessPage | null = page && {
    campaignId: campaign.id, merchantId: campaign.merchantId, slug: page.slug, businessName: campaign.businessName,
    offerTitle: campaign.offerTitle, maxStamps: campaign.maxStamps, logoImage: campaign.logoImage ?? null, logoMode: campaign.logoMode ?? null,
    customIcon: campaign.customIcon || null, primaryColor: campaign.primaryColor || null, cardColor: null, cardTextColor: campaign.cardTextColor ?? null,
    about: page.about, links: shownLinks(campaign.socialLinks, off), approved: true, available: true, selfServe: false,
    orderingOpen: menuShown && !off.includes('orders'), menuOnly: menuShown && off.includes('orders'), cardOn: !off.includes('card'), locations: [], look: isPro ? page.look ?? null : null, stories: [], wifi: null,
    feedbackOn: !!page.extras?.feedbackOn, gameOn: !!page.extras?.gameOn, enabled: true,
    coverImage: page.coverPath ? pagePhotoUrl(page.coverPath) : null, avatarImage: page.avatarPath ? pagePhotoUrl(page.avatarPath) : null,
  };
  const [print, setPrint] = useState<'poster' | 'sticker'>('poster');
  const [printed, setPrinted] = useState(alreadyPrinted);
  const wasPrinted = () => { setPrinted(true); onDownloaded(); };
  const { design, loaded } = useStickerDesign(campaign.id, step === 'print');
  useEffect(() => { if (step === 'print') prefetchStickerFonts(); }, [step]);
  const shown = shownPage(page);
  const sticker = {
    url: page ? businessPageUrl(page.slug) : '', design, cardColor: campaign.primaryColor, businessName: campaign.businessName, icon: campaign.customIcon,
    logoUrl: page?.avatarPath ? pagePhotoUrl(page.avatarPath) : (campaign.logoImage || null),
    items: stickerItemsShown(design.items, availableStickerItems({
      cardOn: !off.includes('card'), orderingOn: menuShown, links: shownLinks(campaign.socialLinks, off), wifiSsid: shown?.extras?.wifiSsid,
      feedbackOn: shown?.extras?.feedbackOn ?? true, gameOn: shown?.extras?.gameOn ?? true,
    })),
    lang: i18n.language?.startsWith('de') ? 'de' as const : 'en' as const,
  };
  const key = JSON.stringify(sticker);
  const html = useMemo(() => (page && loaded ? buildStickerHtml(sticker) : ''), [key, loaded]); // eslint-disable-line react-hooks/exhaustive-deps
  const download = async () => {
    setSaving(true);
    await downloadStickerPng(sticker, 'sheet', t('dash.sticker.pngError', { defaultValue: "Couldn't make the image. Please try again." }));
    setSaving(false);
    wasPrinted();
  };

  /** The page shows what they came for: only the card, only the menu, or both. */
  const saveGoal = async (p: MyBusinessPage): Promise<boolean> => {
    if (goal === 'card') {
      const r = await onlyStampCard(campaign.id, p, menuOn);
      onPageSaved(r.page);
      if (r.ok) onMenuOn(false);
      return r.ok;
    }
    const card = goal === 'both';
    if (off.includes('card') === !card) return true;
    const list = await setPageFeature(campaign.id, 'card', card);
    if (list) onPageSaved(withFeature(p, 'card', card, list));
    return !!list;
  };
  /** Saves this step; false when it failed (the menu says why by itself). */
  const save = async (): Promise<boolean> => {
    if (step === 'goal') return !page || goal === current || saveGoal(page);
    if (step === 'reward' && (offer.trim() !== saved || stamps !== campaign.maxStamps)
      && (await onUpdateCampaign({ offerTitle: offer.trim(), maxStamps: stamps })) === false) return false;
    if (step === 'menu' && menuFiles.files.length > 0) {
      if (!(await menuFiles.send(''))) return false;
      setMenuSent(true);
    }
    // The QR code comes next: the page it opens goes on.
    if (steps[index + 1] === 'print' && page && !pageIsOn(page)) {
      if (!(await setBusinessPageEnabled(campaign.id, true))) return false;
      onPageSaved({ ...page, enabled: true });
    }
    return true;
  };
  const next = async () => {
    setSaving(true); setError(null);
    const ok = await save().catch(() => false);
    setSaving(false);
    if (ok) onStep(index + 1); else if (step !== 'menu' || menuFiles.files.length === 0) setError(saveError);
  };
  const ready = step === 'goal' ? !!goal && (!!page || pageError) : step !== 'reward' || !!offer.trim();

  const tile = (key: string, Icon: LucideIcon, label: string, picked: boolean, pick: () => void, wide = false) => (
    <button key={key} type="button" aria-pressed={picked} onClick={pick} data-tour-pick={key}
      className={`${wide ? 'col-span-2 ' : ''}relative rounded-2xl border min-h-[92px] px-2 py-4 flex flex-col items-center justify-center gap-2.5 text-[15px] leading-snug font-medium text-center transition ${picked ? 'border-[#637BEC] bg-[#EEF1FE]' : 'border-[#E1E3EA] bg-white'}`}>
      <Icon className="w-7 h-7" />{label}
      {picked && <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#637BEC] text-white flex items-center justify-center"><Check className="w-4 h-4" strokeWidth={3} /></span>}
    </button>
  );

  /** Nothing picked or downloaded: it can come later. */
  const skip = (step === 'menu' && !hasMenu && menuFiles.files.length === 0) || (step === 'photo' && !page?.coverPath) || (step === 'print' && !printed);
  // What was skipped, to do later.
  const later: Array<[LucideIcon, string, Step]> = [];
  if (steps.includes('menu') && !hasMenu) later.push([UtensilsCrossed, t('dash.tour.menuTitle', { defaultValue: 'Add your menu' }), 'menu']);
  if (page && !page.coverPath) later.push([Camera, t('dash.loyaltyPoster.addPhoto', { defaultValue: 'Add your photo' }), 'photo']);
  if (!printed) later.push([Printer, t('dash.tour.printTitle', { defaultValue: 'Print your poster' }), 'print']);
  const close = () => onClose(step !== 'start' ? index : later.length > 0 ? steps.indexOf(later[0][2]) : null);

  let title = '';
  let body: ReactNode = null;
  if (step === 'goal') {
    title = t('dash.tour.goal', { defaultValue: 'What do you want to set up?' });
    body = (
      <div className="grid grid-cols-2 gap-3">
        {tile('goal-card', Stamp, t('dash.easy.f.card', { defaultValue: 'Stamp card' }), goal === 'card', () => setPicked('card'))}
        {tile('goal-menu', UtensilsCrossed, t('dash.easy.f.menu', { defaultValue: 'Menu' }), goal === 'menu', () => setPicked('menu'))}
        {tile('goal-both', LayoutGrid, t('dash.tour.both', { defaultValue: 'Both' }), goal === 'both', () => setPicked('both'), true)}
      </div>
    );
  } else if (step === 'reward') {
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
          <div className="rounded-2xl bg-[#F4F5F9] px-4 py-3.5 flex items-start gap-3 text-[15px] leading-snug" data-tour-says>
            <Gift className="w-6 h-6 shrink-0" />{t('dash.tour.cardText', { n: stamps, reward: offer.trim(), defaultValue: '{{n}} stamps, then: {{reward}}' })}
          </div>
        )}
      </>
    );
  } else if (step === 'menu') {
    title = t('dash.tour.menuTitle', { defaultValue: 'Add your menu' });
    body = hasMenu ? (
      <p className="rounded-2xl bg-green-50 px-4 py-3.5 flex items-start gap-3 text-[15px] leading-snug" data-tour-menu-there>
        <Check className="w-6 h-6 shrink-0 text-green-600" strokeWidth={2.6} />
        {menuThere ? t('dash.tour.menuThere', { defaultValue: 'You have a menu already.' }) : t('dash.tour.menuSent', { defaultValue: 'We got your menu. We type it in for you.' })}
      </p>
    ) : (
      <>
        <p className="text-[15px] leading-snug text-gray-600">{t('dash.tour.menuText', { defaultValue: 'Take a photo of every page. We type it in for you.' })}</p>
        <MenuFilePicker menu={menuFiles} />
      </>
    );
  } else if (step === 'photo') {
    title = t('dash.tour.photoTitle', { defaultValue: 'Add a photo of your shop' });
    body = (
      <>
        <p className="text-[15px] leading-snug text-gray-600">{t('dash.tour.photoText', { defaultValue: 'It goes on your page and your poster. This is your page:' })}</p>
        {page && view && <>
          <div className="mx-auto max-w-[340px] h-[290px] overflow-hidden rounded-[24px] border-[6px] border-[#121016] pointer-events-none" aria-hidden="true" data-theme-keep data-tour-page><BusinessPageView page={view} preview /></div>
          <AddPagePhoto campaignId={campaign.id} page={page} onPageSaved={onPageSaved} />
        </>}
      </>
    );
  } else if (step === 'print') {
    title = t('dash.tour.printTitle', { defaultValue: 'Print your poster' });
    body = (
      <>
        <EasyPills value={print} onChange={setPrint} label={title} testId="tour-print"
          options={[['poster', t('dash.qr.poster', { defaultValue: 'Poster' })], ['sticker', t('dash.tour.stickers', { defaultValue: 'Table stickers' })]]} />
        {print === 'poster' ? (
          <LoyaltyPosterCard simple={goal === 'menu' ? NO_CARD_POSTERS : COUNTER_POSTER_DESIGNS} campaign={campaign} country={country} locations={[]} canEdit isPro={isPro} onUpgrade={() => {}} page={view} own={page}
            urlFor={() => (page ? businessPageUrl(page.slug) : undefined)} onDownloaded={wasPrinted} />
        ) : (
          <div className="space-y-4">
            <div className="rounded-2xl bg-[#EEF0F6] p-3 sm:p-4"><StickerPreview html={html} maxWidth={340} /></div>
            <button type="button" className={bigLine} onClick={() => void download()} disabled={saving || !html} data-tour-download>
              {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}{t('dash.sticker.downloadSheet', { defaultValue: 'A4 sheet (5 stickers)' })}
            </button>
          </div>
        )}
      </>
    );
  } else {
    title = t('dash.tour.startTitle', { defaultValue: 'You are ready' });
    const card = goal !== 'menu';
    const todo: Array<[LucideIcon, string, string]> = [
      [Printer, t('dash.tour.s1', { defaultValue: 'Put up your poster' }), t('dash.tour.s1Text', { defaultValue: 'At the door, at the counter or on your tables.' })],
      [QrCode, t('dash.tour.s2', { defaultValue: 'Customers scan it' }), card
        ? t('dash.tour.s2Card', { defaultValue: 'They get your stamp card on their phone. No app needed.' }) : t('dash.tour.s2Menu', { defaultValue: 'They see your menu on their phone. No app needed.' })],
      ...(card ? [
        [ScanLine, t('dash.tour.s3', { defaultValue: 'You give a stamp' }), t('dash.tour.s3Text', { defaultValue: 'Tap “Give a stamp” on Home and scan their card.' })],
        [Gift, t('dash.tour.s4', { defaultValue: 'Card full? Hand over the reward' }), t('dash.tour.s4Text', { defaultValue: 'Scan the card the same way. It starts again by itself.' })],
      ] as Array<[LucideIcon, string, string]> : []),
    ];
    body = (
      <>
        <ol className="space-y-4" data-tour-start>
          {todo.map(([Icon, head, line]) => (
            <li key={head} className="flex items-start gap-3.5">
              <span className="w-11 h-11 shrink-0 rounded-2xl bg-green-50 text-green-700 flex items-center justify-center"><Icon className="w-5 h-5" /></span>
              <span className="min-w-0"><span className="block text-[15px] font-semibold leading-snug">{head}</span><span className="block mt-0.5 text-sm leading-snug text-gray-600">{line}</span></span>
            </li>
          ))}
        </ol>
        {later.length > 0 && (
          <div data-tour-later>
            <p className="mb-2.5 text-[15px] font-semibold">{t('dash.tour.laterTitle', { defaultValue: 'You can do this later' })}</p>
            <EasyList>{later.map(([icon, label, to]) => <EasyLink key={label} icon={icon} tint="#475569" label={label} onClick={() => onStep(steps.indexOf(to))} testId={`tour-later-${to}`} />)}</EasyList>
          </div>
        )}
        {menuSent && !menuOn && <p className="rounded-2xl bg-[#F4F5F9] px-4 py-3.5 text-sm leading-snug">{t('dash.tour.menuSoon', { defaultValue: 'We are typing in your menu. Then switch it on under My page.' })}</p>}
        {campaign.approvalStatus === 'pending' && (
          <p className="rounded-2xl bg-blue-50 px-4 py-3.5 text-sm leading-snug text-blue-900" data-tour-pending>
            {t('dash.tour.pending', { defaultValue: 'We are checking your account, usually within 6 to 12 hours. You can try everything now. Customers can join once you are approved.' })}
          </p>
        )}
      </>
    );
  }

  return (
    <div className="fixed inset-0 z-[95] bg-black/40 flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="setup-tour-title" data-setup-tour={step}>
      <div className="w-full sm:max-w-lg h-[100dvh] sm:h-auto sm:max-h-[92vh] flex flex-col bg-white sm:rounded-[24px] shadow-xl">
        <div className="px-5 pt-5">
          <div className="flex gap-1.5" aria-hidden="true">
            {steps.map((x, i) => <span key={x} className={`h-1.5 flex-1 rounded-full ${i <= index ? 'bg-[#637BEC]' : 'bg-[#E1E3EA]'}`} />)}
          </div>
          <div className="mt-2.5 flex items-center gap-2 text-sm text-gray-600">
            {index > 0 && (
              <button type="button" onClick={() => { setError(null); onStep(index - 1); }} disabled={saving} aria-label={t('dash.tour.back', { defaultValue: 'Back' })} data-tour-back className="-ml-2 p-2 rounded-lg hover:bg-[#ECEEF4]"><ArrowLeft className="w-5 h-5" /></button>
            )}
            <span data-tour-count>{t('dash.tour.count', { n: index + 1, total: steps.length, defaultValue: 'Step {{n}} of {{total}}' })}</span>
            <button type="button" onClick={close} aria-label={t('dash.tour.close', { defaultValue: 'Close' })} data-tour-close className="ml-auto -mr-2 p-2 rounded-lg hover:bg-[#ECEEF4]"><X className="w-5 h-5" /></button>
          </div>
        </div>
        <div className="px-5 pt-1 pb-5 flex-1 overflow-y-auto space-y-5">
          <h2 id="setup-tour-title" className="text-2xl leading-tight font-serif-display font-semibold">{title}</h2>
          {body}
        </div>
        <div className="px-5 pt-3 border-t notion-border space-y-2.5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
          {step !== 'start' ? (
            <button type="button" className={skip ? bigLine : bigDark} onClick={() => void next()} disabled={saving || !ready} data-tour-next>
              {menuFiles.progress ? t('dash.addons.upSending', { done: menuFiles.progress.done, total: menuFiles.progress.total, defaultValue: 'Uploading {{done}} of {{total}}…' })
                : skip ? t('dash.tour.skip', { defaultValue: 'Skip for now' })
                : step === 'menu' && menuFiles.files.length > 0 ? t('dash.addons.upSend', { defaultValue: 'Send menu' })
                : t('dash.tour.next', { defaultValue: 'Next' })}
              {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <ArrowRight className="w-5 h-5" />}
            </button>
          ) : (
            <button type="button" className={bigDark} onClick={close} data-tour-done>{t('dash.tour.go', { defaultValue: 'Go to my dashboard' })}</button>
          )}
        </div>
      </div>
    </div>
  );
}

/** The slim bar at the top of the page that brings the setup back after closing it halfway
 *  (in the page, not floating, so it never covers a button). */
export function SetupTourPill({ onOpen, onDismiss }: { onOpen: () => void; onDismiss: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="mb-6 flex items-center rounded-xl bg-[#373942] text-white" data-setup-pill>
      <button type="button" onClick={onOpen} className="flex-1 min-w-0 flex items-center gap-2 pl-4 pr-2 py-2.5 text-left text-sm font-medium" data-setup-pill-open>
        <Rocket className="w-4 h-4 shrink-0" />
        <span className="truncate">{t('dash.tour.pill', { defaultValue: 'Continue setup' })}</span>
        <ArrowRight className="w-4 h-4 shrink-0" />
      </button>
      <button type="button" onClick={onDismiss} aria-label={t('dash.tour.pillClose', { defaultValue: 'Hide the setup steps' })} data-setup-pill-close
        className="p-2 mr-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
