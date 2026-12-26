import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Loader2, RefreshCw, Lock, Eye, X, Store, Palette } from 'lucide-react';
import type { Campaign, Location } from '../types';
import type { OnboardingState } from '../lib/db';
import {
  businessPageUrl, saveBusinessPage, setBusinessPageEnabled, savePageLook, savePageTheme, savePageExtras, getMyPageStories, validSlug, pageIsOn,
  setPagePhoto, pagePhotoUrl, ABOUT_MAX, DEFAULT_LOOK,
  type MyBusinessPage, type PublicBusinessPage, type SavePageError, type MyPageStory, type PageLook, type PagePhotoKind,
} from '../lib/businessPage';
import { preparePagePhoto, PagePhotoPrepFailed } from '../lib/pagePhoto';
import { BusinessPageView, pageTheme, pageBanner } from './BusinessPage';
import { LookFields, sameColours, sameThemeColours, LOOK_ERRORS, EXTRA_ERRORS } from './BusinessPageLook';
import { StoriesTab } from './BusinessPageStories';
import { FeedbackTab } from './BusinessPageFeedback';
import { LinksSettings, normalizeLink } from './LinksSettings';
import { MyPageList, type FeatureState } from './MyPageHome';
import { BackLink, EasyField, EasyLink, EasyList, EasyMore, bigDark, bigInput, bigLine } from './easyUi';
import { FEATURE_LINKS, PAGE_FEATURES, featuresOff, onlyStampCard, setPageFeature, shownLinks, withFeature, type PageFeature } from '../lib/pageFeatures';
import { listMenu } from '../lib/ordering';
import { useToast } from './ToastProvider';
import { PrintPanel } from './PrintPanel';
import { GetPro } from './SettingsPanel';
import { MenuOrderingPanel, type MenuOrderingTab } from './MenuOrderingPanel';

// My page in the dashboard. The first screen lists what customers get from the
// page, each with an on/off switch; tapping a name opens its own small form.
// Beside it is a live preview (a Preview button on phones for the design).
// Everything is always in the list, on or off, so nothing seems to disappear.
// Only what Stampfix hid from this shop (Admin > B2B Clients) isn't shown.

export type PageSection = 'home' | 'profile' | 'look' | 'stories' | 'menu' | 'card' | 'wifi' | 'review' | 'website' | 'instagram' | 'qr' | 'feedback';

interface Props {
  campaign: Campaign;
  locations: Location[];
  /** The shop's page (null while loading, or when it couldn't be loaded). */
  page: MyBusinessPage | null;
  pageError: boolean;
  onRetryPage: () => void;
  onPageSaved: (p: MyBusinessPage) => void;
  section: PageSection;
  onSection: (s: PageSection) => void;
  isPro: boolean;
  /** False for staff who may not open Settings: they can print, not change. */
  canEdit: boolean;
  orderingEnabled: boolean;
  onUpgrade: () => void;
  onUpdateCampaign: (patch: Partial<Campaign>) => unknown;
  onboarding: OnboardingState;
  onMarkOnboardingStep: (patch: Partial<OnboardingState>) => Promise<void> | void;
  joinUrlForLocation: (locationId: string | null) => string;
  stampUrlForLocation: (locationId: string | null) => string;
  onOpenSettings: (section: 'general' | 'wallet' | 'stamping') => void;
  country: string | null;
  /** Menu & table ordering (null: hidden from this staff member). */
  menu: { /** Whether the menu is on is loaded. */ known: boolean; onOrderingChanged: (enabled: boolean) => void; onOpenOrders: () => void } | null;
  /** Feedback guests sent that the owner hasn't seen (for the badge). */
  unreadFeedback: number;
  onFeedbackRead: () => void;
  /** Back to the More screen (the QR code is opened from there). */
  onMore: () => void;
}

const btnLight = 'inline-flex items-center justify-center gap-1.5 bg-white border notion-border text-[#37352F] px-3.5 py-2 rounded-lg text-sm font-medium hover:bg-[#F7F7F5] transition disabled:opacity-50';

function ReadOnlyNote() {
  const { t } = useTranslation();
  return (
    <div className="rounded-xl border notion-border bg-[#F7F7F5] p-4 text-sm text-gray-600 flex items-center gap-2" data-read-only>
      <Lock className="w-4 h-4 shrink-0" />{t('dash.page.readOnly', { defaultValue: 'Only the owner can change this. You can still print the QR code.' })}
    </div>
  );
}

const SAVE_ERRORS: Record<SavePageError, [string, string]> = {
  bad_slug: ['dash.page.errBadSlug', 'Use 3 to 40 lowercase letters, numbers or dashes (no dash at the start or end).'],
  slug_taken: ['dash.page.errTaken', 'That address is taken. Try another one.'],
  about_too_long: ['dash.page.errAbout', 'Keep the description to 300 characters.'],
  too_many_changes: ['dash.page.errTooMany', "You've changed the address many times. Pick one you used before, or contact us."],
  no_page: ['dash.page.errNoPage', "Your page isn't ready yet. Reload and try again."],
  network: ['dash.page.errNetwork', "Couldn't save. Check your connection and try again."],
};

/** Width of a real phone screen. The preview draws the page at this width and shrinks it to fit. */
const PHONE_W = 390;

/**
 * The preview's screen: the page at a real phone's width, scaled down to the
 * frame, so it looks exactly like it does on a guest's phone. Pop-ups from the
 * page (Wi-Fi, feedback, stories) stay inside the screen.
 */
export function PhoneScreen({ bg, children }: { bg: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 280, h: 608 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => { if (el.clientWidth > 0 && el.clientHeight > 0) setBox({ w: el.clientWidth, h: el.clientHeight }); };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const scale = box.w / PHONE_W;
  return (
    <div ref={ref} className="relative w-full h-full rounded-[30px] overflow-hidden" style={{ background: bg }} data-theme-keep>
      <div className="absolute left-0 top-0" style={{ width: PHONE_W, height: box.h / scale, transform: `scale(${scale})`, transformOrigin: 'top left' }} data-page-preview-screen>
        <div className="w-full h-full overflow-y-auto overflow-x-hidden" style={{ background: bg }}>{children}</div>
      </div>
    </div>
  );
}

export function BusinessPagePanel(props: Props) {
  const {
    campaign, locations, page, pageError, onRetryPage, onPageSaved, section, onSection, isPro, canEdit, orderingEnabled,
    onUpgrade, onUpdateCampaign, onboarding, onMarkOnboardingStep, onOpenSettings,
  } = props;
  const { t } = useTranslation();
  const active = useMemo(() => locations.filter((l) => !l.archived), [locations]);
  const toast = useToast();
  const pageUrl = page ? businessPageUrl(page.slug) : null;
  const on = pageIsOn(page);
  const hasSwitch = page?.enabled !== undefined;
  const hasStories = !!page?.look;

  // The on/off switch.
  const [switching, setSwitching] = useState(false);
  const [switchError, setSwitchError] = useState(false);
  const toggle = async (next = !on) => {
    if (!page) return;
    setSwitching(true); setSwitchError(false);
    const r = await setBusinessPageEnabled(campaign.id, next);
    setSwitching(false);
    if (r === null) { setSwitchError(true); return; }
    onPageSaved({ ...page, enabled: r });
  };

  // Stories (for the Stories step, the preview and the step's tick).
  const [stories, setStories] = useState<MyPageStory[] | null>(null);
  const [storiesError, setStoriesError] = useState(false);
  const [storiesTick, setStoriesTick] = useState(0);
  useEffect(() => {
    if (!hasStories) return;
    let live = true;
    setStoriesError(false);
    getMyPageStories(campaign.id)
      .then((list) => { if (live) setStories(list); })
      .catch(() => { if (live) setStoriesError(true); });
    return () => { live = false; };
  }, [campaign.id, hasStories, storiesTick]);

  // Drafts of every step live here, so the preview follows whatever you change.
  const [slugDraft, setSlugDraft] = useState(page?.slug ?? '');
  useEffect(() => { setSlugDraft(page?.slug ?? ''); }, [page?.slug]);
  const [aboutDraft, setAboutDraft] = useState(page?.about ?? '');
  useEffect(() => { setAboutDraft(page?.about ?? ''); }, [page?.about]);
  const [lookDraft, setLookDraft] = useState<PageLook>(page?.look ?? DEFAULT_LOOK);
  const lookKey = page?.look ? `${page.look.accentColor}|${page.look.background}|${page.look.headingStyle}|${page.look.theme}` : '';
  useEffect(() => { if (page?.look) setLookDraft(page.look); }, [lookKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const [wifiDraft, setWifiDraft] = useState({ ssid: '', password: '' });
  useEffect(() => { setWifiDraft({ ssid: page?.extras?.wifiSsid ?? '', password: page?.extras?.wifiPassword ?? '' }); }, [page?.extras?.wifiSsid, page?.extras?.wifiPassword]);
  const reviewSaved = (campaign.socialLinks?.googleReview ?? '').trim();
  const [reviewDraft, setReviewDraft] = useState(reviewSaved);
  useEffect(() => { setReviewDraft(reviewSaved); }, [reviewSaved]);
  const [rewardDraft, setRewardDraft] = useState({ offer: campaign.offerTitle, stamps: campaign.maxStamps });
  useEffect(() => { setRewardDraft({ offer: campaign.offerTitle, stamps: campaign.maxStamps }); }, [campaign.offerTitle, campaign.maxStamps]);
  const linksSave = useRef<(() => Promise<boolean>) | null>(null);

  // ---- What the page shows, one switch each ----
  const off = featuresOff(page);
  const menuOn = !!props.menu && orderingEnabled;
  const link = (k: keyof typeof FEATURE_LINKS) => FEATURE_LINKS[k].some((x) => (campaign.socialLinks?.[x] ?? '').trim() !== '');
  /** The page has what it needs to show this (Wi-Fi name, a link, a photo). */
  const ready: Record<PageFeature, boolean> = {
    card: true, menu: menuOn, orders: menuOn, wifi: !!page?.extras?.wifiSsid, feedback: !!page?.extras?.feedbackOn, game: !!page?.extras?.gameOn,
    stories: (stories?.length ?? 0) > 0, review: link('review'), website: link('website'), instagram: link('instagram'),
  };
  const features: FeatureState[] = PAGE_FEATURES
    .filter((f) => !page?.featuresHidden?.includes(f.key))
    .filter((f) => (f.key !== 'menu' && f.key !== 'orders') || !!props.menu)
    .filter((f) => f.key !== 'orders' || !page?.featuresHidden?.includes('menu'))
    .map((f) => ({ ...f, name: t(`dash.easy.f.${f.key}`, { defaultValue: f.label }), on: ready[f.key] && !off.includes(f.key), locked: !!f.pro && !isPro,
      loading: f.key === 'stories' ? hasStories && stories === null && !storiesError : (f.key === 'menu' || f.key === 'orders') && !props.menu?.known }));
  const shows = (k: PageFeature) => features.some((f) => f.key === k && f.on);

  // Each switch saves on its own; two quick taps must not undo each other, so
  // every answer is put on top of the newest page.
  const [featureBusy, setFeatureBusy] = useState<string[]>([]);
  const latest = useRef(page);
  latest.current = page;
  const savePage = (next: MyBusinessPage) => { latest.current = next; onPageSaved(next); };
  const saveFailed = () => toast.error(t('dash.page.errNetwork', { defaultValue: "Couldn't save. Check your connection and try again." }));
  const switchFeature = async (key: PageFeature, next: boolean): Promise<boolean> => {
    if (!latest.current) return false;
    setFeatureBusy((b) => [...b, key]);
    const saved = await setPageFeature(campaign.id, key, next).catch(() => null);
    setFeatureBusy((b) => b.filter((k) => k !== key));
    if (!saved) { saveFailed(); return false; }
    if (key === 'menu') props.menu?.onOrderingChanged(next);
    const rest = (latest.current.featuresOff ?? []).filter((k) => k !== key);
    savePage(withFeature(latest.current, key, next, saved.includes(key) ? [...rest, key] : rest));
    return true;
  };
  const onlyCard = async () => {
    if (!latest.current) return;
    setFeatureBusy(['only']);
    const r = await onlyStampCard(campaign.id, latest.current, orderingEnabled);
    setFeatureBusy([]);
    savePage(r.page);
    if (r.ok) props.menu?.onOrderingChanged(false); else saveFailed();
  };
  const openFeature = (key: PageFeature) => {
    if (key === 'orders') { setMenuTab('tables'); onSection('menu'); } else if (key !== 'game') onSection(key);
  };
  /** On: straight away when it has what it needs, else its form first. */
  const flipFeature = async (f: FeatureState, next: boolean) => {
    if (!next) { await switchFeature(f.key, false); return; }
    if (f.locked) { onUpgrade(); return; }
    if ((f.key === 'menu' || f.key === 'orders') && !menuOn) {
      // Orders need the menu, and the menu needs something on it.
      setFeatureBusy((b) => [...b, f.key]);
      const filled = await listMenu(campaign.id).then((m) => m.items.some((i) => i.available)).catch(() => null);
      setFeatureBusy((b) => b.filter((k) => k !== f.key));
      if (filled === null) { saveFailed(); return; }
      if (!filled) { onSection('menu'); return; }
      if (await switchFeature('menu', true) && f.key === 'orders' && off.includes('orders')) await switchFeature('orders', true);
      return;
    }
    if (!ready[f.key] && f.key !== 'feedback' && f.key !== 'game') { openFeature(f.key); return; }
    await switchFeature(f.key, true);
  };

  // Which tab the menu opens on (orders and the QR code link to its table codes).
  const [menuTab, setMenuTab] = useState<MenuOrderingTab>('menu');
  useEffect(() => { if (section !== 'menu') setMenuTab('menu'); }, [section]);
  useEffect(() => { window.scrollTo(0, 0); }, [section]);

  const openPage = () => {
    if (!pageUrl) return;
    window.open(pageUrl, '_blank', 'noopener');
    if (!onboarding.page_previewed) void onMarkOnboardingStep({ page_previewed: true });
  };

  // The preview shows the drafts, as guests would see them.
  const preview: PublicBusinessPage | null = page ? {
    campaignId: campaign.id, merchantId: campaign.merchantId, slug: page.slug, businessName: campaign.businessName,
    offerTitle: rewardDraft.offer.trim() || null, maxStamps: rewardDraft.stamps || null, logoImage: campaign.logoImage ?? null,
    logoMode: campaign.logoMode ?? null, customIcon: campaign.customIcon || null, primaryColor: campaign.primaryColor || null,
    cardColor: null, cardTextColor: campaign.cardTextColor ?? null, about: aboutDraft.trim() || null,
    links: Object.fromEntries(Object.entries(shownLinks({ ...(campaign.socialLinks ?? {}), googleReview: isPro ? reviewDraft.trim() : reviewSaved }, section === 'review' ? off.filter((k) => k !== 'review') : off))
      .filter(([, v]) => typeof v === 'string' && v.trim() !== '')) as Record<string, string>,
    approved: true, available: true, selfServe: campaign.stampingMode === 'self_serve',
    orderingOpen: shows('orders'), menuOnly: shows('menu') && !shows('orders'), cardOn: shows('card'), locations: active.map((l) => ({ id: l.id, name: l.name })),
    look: isPro && page.look ? lookDraft : null,
    stories: isPro && (section === 'stories' || !off.includes('stories')) ? (stories ?? []).filter((s) => !s.hidden) : [],
    wifi: (section === 'wifi' || shows('wifi')) && wifiDraft.ssid.trim() ? { ssid: wifiDraft.ssid.trim(), password: wifiDraft.password || null } : null,
    feedbackOn: shows('feedback'),
    gameOn: shows('game'),
    enabled: true,
    coverImage: page.coverPath ? pagePhotoUrl(page.coverPath) : null,
    avatarImage: page.avatarPath ? pagePhotoUrl(page.avatarPath) : null,
  } : null;
  const [showPreview, setShowPreview] = useState(false);

  // ---- Saving each form, then back to the list ----
  const [busy, setBusy] = useState(false);
  const [stepError, setStepError] = useState<string | null>(null);
  useEffect(() => { setStepError(null); }, [section]);
  const home = () => onSection('home');
  const fail = (pair: [string, string]) => setStepError(t(pair[0], { defaultValue: pair[1] }));

  const slug = slugDraft.trim().toLowerCase();
  const basicsDirty = !!page && (slug !== page.slug || (aboutDraft.trim() || null) !== (page.about ?? null));
  const saveBasics = async () => {
    if (!page) return;
    if (!basicsDirty) { home(); return; }
    if (!validSlug(slug)) { fail(SAVE_ERRORS.bad_slug); return; }
    setBusy(true);
    const r = await saveBusinessPage(campaign.id, slug, aboutDraft.trim() || null);
    setBusy(false);
    if (!r.ok) { fail(SAVE_ERRORS[r.error]); return; }
    onPageSaved({ ...page, slug: r.page.slug, about: r.page.about });
    home();
  };
  const saveLook = async () => {
    if (!page?.look) return;
    setBusy(true);
    // The classic colours and the ready-made look (with its own colours) save separately; each only when it changed.
    let saved = page.look;
    if (!sameColours(lookDraft, saved)) {
      const r = await savePageLook(campaign.id, { ...lookDraft, theme: saved.theme });
      if (!r.ok) { setBusy(false); fail(LOOK_ERRORS[r.error]); return; }
      saved = r.look;
    }
    if (lookDraft.theme !== saved.theme || !sameThemeColours(lookDraft.themeColors, saved.themeColors)) {
      const r = await savePageTheme(campaign.id, lookDraft.theme, lookDraft.themeColors);
      if (!r.ok) { setBusy(false); fail(LOOK_ERRORS[r.error]); return; }
      saved = { ...saved, theme: r.theme, themeColors: r.themeColors };
    }
    setBusy(false);
    onPageSaved({ ...page, look: saved });
    home();
  };
  /** A link or Wi-Fi was just filled in: make sure it shows. */
  const turnOn = async (key: PageFeature) => { if (page?.featuresOff?.includes(key)) await switchFeature(key, true); };
  const saveWifi = async () => {
    if (!page?.extras) return;
    setBusy(true);
    const r = await savePageExtras(campaign.id, { ...page.extras, wifiSsid: wifiDraft.ssid.trim() || null, wifiPassword: wifiDraft.password || null });
    if (!r.ok) { setBusy(false); fail(EXTRA_ERRORS[r.error]); return; }
    const saved = { ...page, extras: r.extras };
    onPageSaved(saved);
    if (r.extras.wifiSsid && page.featuresOff?.includes('wifi')) {
      const list = await setPageFeature(campaign.id, 'wifi', true);
      if (list) onPageSaved({ ...saved, featuresOff: list });
    }
    setBusy(false);
    home();
  };
  const saveReview = async () => {
    setBusy(true);
    const links = { ...(campaign.socialLinks ?? {}) };
    const v = normalizeLink(reviewDraft);
    if (v) links.googleReview = v; else delete links.googleReview;
    const ok = await Promise.resolve(onUpdateCampaign({ socialLinks: links }));
    if (ok !== false && v) await turnOn('review');
    setBusy(false);
    if (ok === false) { fail(SAVE_ERRORS.network); return; }
    home();
  };
  const saveLinks = async (key: 'website' | 'instagram') => {
    setBusy(true);
    const ok = await linksSave.current?.();
    if (ok) await turnOn(key);
    setBusy(false);
    if (ok) home();
  };
  const saveCard = async () => {
    const offer = rewardDraft.offer.trim();
    if (!offer) { setStepError(t('dash.easy.needReward', { defaultValue: 'Write what customers get.' })); return; }
    setBusy(true);
    const ok = await Promise.resolve(onUpdateCampaign({ offerTitle: offer, maxStamps: rewardDraft.stamps }));
    setBusy(false);
    if (ok === false) { fail(SAVE_ERRORS.network); return; }
    home();
  };

  const pro = (key: 'review' | 'website' | 'instagram', fields: ReactNode) => (isPro ? <div data-form={key}>{fields}</div>
    : <GetPro text={t('dash.basic.linksPro', { defaultValue: 'Show your Google reviews, Instagram and website on your page.' })} onUpgrade={onUpgrade} />);
  const linksForm = (key: 'website' | 'instagram') => pro(key, (
    <LinksSettings campaign={campaign} keys={FEATURE_LINKS[key]} disabled={!canEdit || !isPro} saveRef={linksSave}
      onUpdated={(updated) => onUpdateCampaign({ socialLinks: updated.socialLinks })} />
  ));
  const nameOf = (key: PageFeature) => t(`dash.easy.f.${key}`, { defaultValue: PAGE_FEATURES.find((f) => f.key === key)!.label });

  const printProps = {
    campaign: { ...campaign, socialLinks: shownLinks(campaign.socialLinks, off) }, locations: active, country: props.country, canEdit, isPro, orderingEnabled: shows('menu'), switching,
    onTurnOn: () => void toggle(true), onUpgrade, joinUrlForLocation: props.joinUrlForLocation, stampUrlForLocation: props.stampUrlForLocation, onboarding, onMarkOnboardingStep,
    back: t('dash.easy.more', { defaultValue: 'More' }), onBack: props.onMore,
  };

  // Each form: its title, one line on what it does, the fields, and Save (without one it saves by itself).
  let form: { title: string; desc?: string; body: ReactNode; save?: () => Promise<void> } | null = null;
  if (page) {
    switch (section) {
      case 'profile':
        form = { title: t('dash.easy.basics', { defaultValue: 'Name, photo and text' }), save: saveBasics,
          body: <BasicsFields campaign={campaign} page={page} slugDraft={slugDraft} setSlugDraft={(v) => { setSlugDraft(v); setStepError(null); }}
            aboutDraft={aboutDraft} setAboutDraft={(v) => { setAboutDraft(v); setStepError(null); }} canEdit={canEdit} onOpenSettings={onOpenSettings}
            onPageSaved={onPageSaved} /> };
        break;
      case 'look':
        form = { title: t('dash.easy.look', { defaultValue: 'Colours and design' }), save: isPro ? saveLook : undefined,
          body: isPro ? <LookFields campaign={campaign} draft={lookDraft} setDraft={(l) => { setLookDraft(l); setStepError(null); }} disabled={!canEdit} />
            : <GetPro text={t('dash.basic.lookPro', { defaultValue: 'Pick one of many ready designs, or use your own colours.' })} onUpgrade={onUpgrade} /> };
        break;
      case 'card':
        form = { title: nameOf('card'), desc: t('dash.easy.cardDesc', { defaultValue: 'What do customers get, and after how many stamps?' }), save: saveCard,
          body: (
            <div className="space-y-5">
              <label className="block text-[15px] font-semibold">{t('dash.tour.rewardLabel', { defaultValue: 'Reward' })}
                <input value={rewardDraft.offer} disabled={!canEdit} maxLength={60} data-reward placeholder={t('dash.tour.rewardPh', { defaultValue: 'a free coffee' })}
                  className={`${bigInput} mt-2 font-normal`} onChange={(e) => { setRewardDraft({ ...rewardDraft, offer: e.target.value }); setStepError(null); }} />
              </label>
              <StampCounts value={rewardDraft.stamps} disabled={!canEdit} onChange={(stamps) => setRewardDraft({ ...rewardDraft, stamps })} />
              {canEdit && <EasyList><EasyLink icon={Palette} tint="#B45309" label={t('dash.easy.cardLook', { defaultValue: 'Logo and card colours' })} onClick={() => onOpenSettings('wallet')} /></EasyList>}
            </div>
          ) };
        break;
      case 'wifi':
        form = { title: nameOf('wifi'), desc: t('dash.easy.wifiDesc', { defaultValue: 'Customers copy the password with one tap. Use your guest network: anyone with your page link can see it.' }), save: saveWifi,
          body: (
            <div className="space-y-4">
              <label className="block text-sm font-semibold">{t('dash.easy.wifiName', { defaultValue: 'Wi-Fi name' })}
                <input value={wifiDraft.ssid} disabled={!canEdit} maxLength={32} data-wifi-ssid autoComplete="off" className={`${bigInput} mt-1.5 font-normal`}
                  onChange={(e) => { setWifiDraft({ ...wifiDraft, ssid: e.target.value }); setStepError(null); }} />
              </label>
              <label className="block text-sm font-semibold">{t('dash.easy.wifiPassword', { defaultValue: 'Password' })}
                <input value={wifiDraft.password} disabled={!canEdit} maxLength={63} data-wifi-password autoComplete="off" spellCheck={false} className={`${bigInput} mt-1.5 font-normal`}
                  onChange={(e) => { setWifiDraft({ ...wifiDraft, password: e.target.value }); setStepError(null); }} />
              </label>
            </div>
          ) };
        break;
      case 'review':
        form = { title: nameOf('review'), desc: t('dash.easy.reviewDesc', { defaultValue: 'A button that opens your Google reviews.' }), save: isPro ? saveReview : undefined,
          body: pro('review', (
            <label className="block text-sm font-semibold">{t('dash.easy.reviewLink', { defaultValue: 'Your Google review link' })}
              <input value={reviewDraft} disabled={!canEdit || !isPro} inputMode="url" data-review-input className={`${bigInput} mt-1.5 font-normal`}
                onChange={(e) => { setReviewDraft(e.target.value); setStepError(null); }} />
              <span className="block mt-2 text-sm font-normal text-gray-600">{t('dash.page.reviewHow', { defaultValue: 'In your Google Business Profile, tap "Ask for reviews" and copy the link.' })}</span>
            </label>
          )) };
        break;
      case 'website':
        form = { title: nameOf('website'), desc: t('dash.easy.websiteDesc', { defaultValue: 'Your website, online orders and delivery.' }), body: linksForm('website'), save: isPro ? () => saveLinks('website') : undefined };
        break;
      case 'instagram':
        form = { title: nameOf('instagram'), desc: t('dash.easy.instagramDesc', { defaultValue: 'Your Instagram, and Facebook, TikTok or LinkedIn if you use them.' }), body: linksForm('instagram'), save: isPro ? () => saveLinks('instagram') : undefined };
        break;
      case 'stories':
        form = { title: '',
          body: <StoriesTab back={t('dash.easy.myPage', { defaultValue: 'My page' })} onBack={home} campaign={campaign} stories={stories} loadError={storiesError} onReload={() => setStoriesTick((n) => n + 1)}
            onChange={(list) => { setStories(list); if (list.length > (stories?.length ?? 0)) void turnOn('stories'); }} isPro={isPro} canEdit={canEdit} onUpgrade={onUpgrade} /> };
        break;
      case 'menu':
        if (props.menu) form = { title: '', body: (
          <MenuOrderingPanel campaignId={campaign.id} businessName={campaign.businessName} country={props.country} locations={locations}
            onOrderingChanged={props.menu.onOrderingChanged}
            pageSlug={page.slug} startTab={menuTab} back={t('dash.easy.myPage', { defaultValue: 'My page' })} onBack={home} />
        ) };
        break;
      case 'feedback':
        form = { title: nameOf('feedback'), desc: t('dash.fb.sub', { defaultValue: 'Only you can read this. You don’t see who wrote it.' }), body: (
          <FeedbackTab campaign={campaign} feedbackOn={page.extras?.feedbackOn ?? null} canEdit={canEdit}
            onRead={props.onFeedbackRead} onOpenProfile={() => void switchFeature('feedback', true)} />
        ) };
        break;
      case 'qr':
        form = { title: '', body: (
          <PrintPanel {...printProps} page={page} preview={preview} on={on} hasSwitch={hasSwitch}
            onOpenTableCodes={props.menu ? () => { setMenuTab('tables'); onSection('menu'); } : undefined} />
        ) };
        break;
      default:
        break;
    }
  }
  const locked = !!page?.featuresHidden?.includes(section);
  useEffect(() => { if (locked) onSection('home'); }, [locked]); // eslint-disable-line react-hooks/exhaustive-deps
  // Beside these, a picture of the page doesn't help.
  const wide = section === 'menu' || section === 'feedback' || section === 'qr';

  const previewPhone = preview && (
    <div className="mx-auto w-[300px] max-w-full h-[628px] max-h-[calc(100vh-7rem)] rounded-[40px] border-[10px] border-[#1F1F1F] bg-[#1F1F1F] shadow-xl overflow-hidden" data-page-preview>
      <PhoneScreen bg={pageTheme(preview.look?.background).bg}>
        <BusinessPageView page={preview} preview />
      </PhoneScreen>
    </div>
  );

  return (
    <div className="animate-in fade-in duration-500" data-business-panel={section}>
      {pageError && !page && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 mb-5 text-sm text-amber-900 flex flex-wrap items-center gap-3" data-page-error>
          <span className="flex-1 min-w-[200px]">{t('dash.page.loadError', { defaultValue: "We couldn't load your page. Your QR posters still work with your direct join link." })}</span>
          <button type="button" className={btnLight} onClick={onRetryPage}><RefreshCw className="w-4 h-4" />{t('dash.page.retry', { defaultValue: 'Try again' })}</button>
        </div>
      )}
      {!page && !pageError && (
        <div className="flex items-center gap-2 text-sm text-gray-500"><Loader2 className="w-4 h-4 animate-spin" />{t('dash.page.loading', { defaultValue: 'Loading your page…' })}</div>
      )}
      {/* Without the page (it couldn't load) the classic QR codes are still here. */}
      {pageError && !page && <PrintPanel {...printProps} page={null} preview={null} on={false} hasSwitch={false} />}

      {page && (
        <div className={wide ? '' : 'grid lg:grid-cols-[minmax(0,1fr)_300px] gap-10 items-start'}>
          <div className="min-w-0">
            {switchError && <p className="text-sm text-red-600 mb-3" data-switch-error>{t('dash.page.switchError', { defaultValue: "Couldn't switch your page. Try again." })}</p>}
            {form ? (
              <div data-form-page={section}>
                {/* The menu, stories and QR code have screens of their own, with their own way back. */}
                {form.title && <BackLink label={t('dash.easy.myPage', { defaultValue: 'My page' })} onClick={home} />}
                {form.title && <h1 className="text-2xl md:text-3xl font-serif-display font-semibold">{form.title}</h1>}
                {form.desc && <p className="mt-2 text-[15px] leading-snug text-gray-600 max-w-xl">{form.desc}</p>}
                {!canEdit && section !== 'qr' && section !== 'feedback' && <div className="mt-4"><ReadOnlyNote /></div>}
                <div className={form.title ? 'mt-6 max-w-xl' : ''}>{form.body}</div>
                {form.save && canEdit && (
                  <div className={section === 'look' ? 'sticky bottom-[calc(76px+env(safe-area-inset-bottom))] md:bottom-4 z-30 mt-6 max-w-xl' : 'mt-6 max-w-xl'}>
                    {stepError && <p className={`text-sm text-red-600 mb-2 ${section === 'look' ? 'rounded-2xl border border-red-200 bg-white px-4 py-3 shadow-lg' : ''}`} role="alert" data-step-note="error">{stepError}</p>}
                    <div className="flex gap-3">
                      {/* Phones: the preview opens on top while choosing the design. */}
                      {section === 'look' && <button type="button" onClick={() => setShowPreview(true)} data-preview-open className={`${bigLine} lg:hidden shadow-lg`}><Eye className="w-5 h-5" />{t('dash.page.previewBtn', { defaultValue: 'Preview' })}</button>}
                      <button type="button" className={`${bigDark} ${section === 'look' ? 'shadow-lg' : ''}`} disabled={busy} onClick={() => void form.save!()} data-save>
                        {busy && <Loader2 className="w-5 h-5 animate-spin" />}{t('dash.easy.save', { defaultValue: 'Save' })}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <MyPageList items={features} busy={featureBusy} canEdit={canEdit} unread={props.unreadFeedback}
                pageOn={hasSwitch ? on : null} pageBusy={switching} onTogglePage={() => void toggle()}
                onToggle={(f, next) => void flipFeature(f, next)} onOpen={openFeature}
                onOnlyCard={() => void onlyCard()} onSee={openPage}
                onLook={hasStories ? () => onSection('look') : null} onBasics={() => onSection('profile')} />
            )}
          </div>
          {!wide && (
            <aside className="hidden lg:block lg:sticky lg:top-6">
              <div className="text-center text-sm font-semibold mb-3">{t('dash.easy.customersSee', { defaultValue: 'Customers see this' })}</div>
              {previewPhone}
            </aside>
          )}
        </div>
      )}

      {showPreview && (
        <div className="lg:hidden fixed inset-0 z-[90] bg-black/70 flex flex-col items-center justify-center p-4" role="dialog" aria-modal="true" data-preview-modal
          onClick={(e) => { if (e.target === e.currentTarget) setShowPreview(false); }}>
          <button type="button" onClick={() => setShowPreview(false)} aria-label={t('dash.page.closePreview', { defaultValue: 'Close preview' })} data-preview-close
            className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white/15 text-white px-4 py-2 text-sm font-medium">
            <X className="w-4 h-4" />{t('dash.page.closePreview', { defaultValue: 'Close preview' })}
          </button>
          <div className="max-h-[calc(100vh-7rem)] overflow-hidden">{previewPhone}</div>
        </div>
      )}
    </div>
  );
}

const STAMP_COUNTS = [5, 8, 10, 12];

/** After how many stamps: tap a number (also in the setup). */
export function StampCounts({ value, disabled, onChange }: { value: number; disabled?: boolean; onChange: (n: number) => void }) {
  const { t } = useTranslation();
  const counts = STAMP_COUNTS.includes(value) || value < 1 ? STAMP_COUNTS : [...STAMP_COUNTS, value].sort((a, b) => a - b);
  const label = t('dash.easy.howManyStamps', { defaultValue: 'After how many stamps?' });
  return (
    <div>
      <div className="text-[15px] font-semibold mb-2">{label}</div>
      <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label={label}>
        {counts.map((n) => (
          <button key={n} type="button" role="radio" aria-checked={n === value} disabled={disabled} onClick={() => onChange(n)} data-stamps={n}
            className={`flex-1 min-w-[52px] h-12 rounded-2xl border text-base font-bold transition ${n === value ? 'border-green-600 bg-green-50' : 'border-[#E3E2DF] bg-white'}`}>{n}</button>
        ))}
      </div>
    </div>
  );
}

/** Step 1: the address and the few words. */
function BasicsFields({ campaign, page, slugDraft, setSlugDraft, aboutDraft, setAboutDraft, canEdit, onOpenSettings, onPageSaved }: {
  campaign: Campaign; page: MyBusinessPage; slugDraft: string; setSlugDraft: (v: string) => void; aboutDraft: string; setAboutDraft: (v: string) => void;
  canEdit: boolean; onOpenSettings: Props['onOpenSettings']; onPageSaved: Props['onPageSaved'];
}) {
  const { t } = useTranslation();
  const slug = slugDraft.trim().toLowerCase();
  const slugOk = validSlug(slug);
  return (
    <div className="space-y-6">
      {canEdit && (
        <EasyList>
          <EasyLink icon={Store} tint="#7C3AED" label={t('dash.basic.name', { defaultValue: 'Shop name' })} text={campaign.businessName} onClick={() => onOpenSettings('general')} testId="basic-name" />
          <EasyLink icon={Palette} tint="#B45309" label={t('dash.basic.logo', { defaultValue: 'Logo and colours' })} onClick={() => onOpenSettings('wallet')} testId="basic-logo" />
        </EasyList>
      )}
      {page.coverPath !== undefined && <PhotosFields campaign={campaign} page={page} canEdit={canEdit} onPageSaved={onPageSaved} />}
      <EasyField label={t('dash.basic.about', { defaultValue: 'A few words about my shop' })}>
        <textarea id="page-about" data-page-about-input value={aboutDraft} disabled={!canEdit} maxLength={ABOUT_MAX} rows={3} onChange={(e) => setAboutDraft(e.target.value)}
          placeholder={t('dash.page.aboutPh', { defaultValue: 'e.g. Specialty coffee and homemade cakes, right by the park.' })} className={`${bigInput} resize-none`} />
      </EasyField>
      <EasyMore label={t('dash.page.address', { defaultValue: 'Page address' })} testId="address">
        <label className="flex items-center rounded-2xl border border-[#E3E2DF] bg-white overflow-hidden text-base md:text-[15px]">
          <span className="pl-4 text-gray-600 whitespace-nowrap">stampfix.app/v/</span>
          <input id="page-slug" data-page-slug value={slugDraft} disabled={!canEdit} maxLength={40} aria-label={t('dash.page.address', { defaultValue: 'Page address' })}
            onChange={(e) => setSlugDraft(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))} className="flex-1 min-w-0 pr-4 py-2.5 bg-transparent outline-none disabled:text-gray-500" />
        </label>
        {slug && !slugOk
          ? <p className="text-sm text-amber-700">{t(SAVE_ERRORS.bad_slug[0], { defaultValue: SAVE_ERRORS.bad_slug[1] })}</p>
          : <p className="text-sm leading-snug text-gray-600">{t('dash.page.addressChange', { defaultValue: 'Codes you already printed keep working after a change.' })}</p>}
      </EasyMore>
    </div>
  );
}

const PHOTO_ERRORS: Record<string, [string, string]> = {
  unreadable: ['dash.page.photoErrUnreadable', "We couldn't open this photo. Use a JPG or PNG (on iPhone: share it as JPG)."],
  too_big: ['dash.page.photoErrBig', 'This photo is too big. Try another one.'],
  failed: ['dash.page.photoErrFailed', 'Something went wrong with this photo. Try again or use another one.'],
  upload: ['dash.page.photoErrUpload', 'The upload failed. Check your connection and try again.'],
  bad_file: ['dash.page.photoErrUpload', 'The upload failed. Check your connection and try again.'],
  no_page: ['dash.page.photoErrUpload', 'The upload failed. Check your connection and try again.'],
  network: ['dash.page.photoErrUpload', 'The upload failed. Check your connection and try again.'],
};

/** Header photo and profile photo (every plan). They save as soon as they are picked. */
function PhotosFields({ campaign, page, canEdit, onPageSaved }: {
  campaign: Campaign; page: MyBusinessPage; canEdit: boolean; onPageSaved: Props['onPageSaved'];
}) {
  const { t } = useTranslation();
  const coverRef = useRef<HTMLInputElement>(null);
  const avatarRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<PagePhotoKind | null>(null);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(page);
  latest.current = page;
  const fail = (code: string) => { const e = PHOTO_ERRORS[code] ?? PHOTO_ERRORS.failed; setError(t(e[0], { defaultValue: e[1] })); };
  const apply = (kind: PagePhotoKind, path: string | null) =>
    onPageSaved({ ...latest.current, ...(kind === 'cover' ? { coverPath: path } : { avatarPath: path }) });

  const pick = async (kind: PagePhotoKind, file: File) => {
    setError(null);
    setBusy(kind);
    try {
      const photo = await preparePagePhoto(file, kind);
      const r = await setPagePhoto(campaign.id, kind, photo);
      if (r.ok) apply(kind, r.path); else fail(r.error);
    } catch (e) {
      fail(e instanceof PagePhotoPrepFailed ? e.code : 'failed');
    } finally {
      setBusy(null);
    }
  };
  const remove = async (kind: PagePhotoKind) => {
    setError(null);
    setBusy(kind);
    const r = await setPagePhoto(campaign.id, kind, null);
    setBusy(null);
    if (r.ok) apply(kind, null); else fail(r.error);
  };

  const cover = page.coverPath ? pagePhotoUrl(page.coverPath) : null;
  const avatar = page.avatarPath ? pagePhotoUrl(page.avatarPath) : null;
  const spinner = <span className="absolute inset-0 bg-white/60 flex items-center justify-center"><Loader2 className="w-5 h-5 animate-spin text-[#37352F]" /></span>;
  const input = (kind: PagePhotoKind, ref: React.RefObject<HTMLInputElement | null>) => (
    <input ref={ref} type="file" accept="image/*" className="hidden" data-photo-file={kind}
      onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void pick(kind, f); }} />
  );

  const row = (kind: PagePhotoKind, src: string | null, ref: React.RefObject<HTMLInputElement | null>, label: string, picture: ReactNode) => (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3.5" data-photo-slot={kind}>
      <span className="relative w-14 h-14 shrink-0 rounded-2xl overflow-hidden border notion-border bg-white flex items-center justify-center text-2xl">
        {src ? <img src={src} alt="" className="absolute inset-0 w-full h-full object-cover" data-photo-img={kind} /> : picture}
        {busy === kind && spinner}
      </span>
      <span className="flex-1 min-w-[6rem] text-[15px] font-medium leading-snug">{label}
        {canEdit && src && <button type="button" onClick={() => void remove(kind)} disabled={!!busy} data-photo-remove={kind} className="block mt-0.5 text-sm font-normal text-red-600">{t('dash.page.photoRemove', { defaultValue: 'Remove' })}</button>}
      </span>
      {canEdit && <button type="button" disabled={!!busy} onClick={() => ref.current?.click()} data-photo-pick={kind} className="rounded-full border border-[#37352F] px-3.5 min-h-[40px] text-sm font-medium disabled:opacity-50">
        {src ? t('dash.page.photoChange', { defaultValue: 'Change' }) : t('dash.basic.add', { defaultValue: 'Add' })}
      </button>}
      {input(kind, ref)}
    </div>
  );

  return (
    <div data-page-photos>
      <EasyList>
        {row('cover', cover, coverRef, t('dash.basic.cover', { defaultValue: 'Big photo at the top' }), <span className="absolute inset-0" style={{ background: pageBanner(campaign.primaryColor) }} />)}
        {row('avatar', avatar, avatarRef, t('dash.basic.avatar', { defaultValue: 'Small round photo' }), campaign.logoImage ? <img src={campaign.logoImage} alt="" className="w-full h-full object-contain p-2" />
          : campaign.customIcon ? <span aria-hidden="true">{campaign.customIcon}</span> : <Store className="w-6 h-6 text-gray-400" />)}
      </EasyList>
      {error && <p className="text-sm text-red-600 mt-2" role="alert" data-photo-error>{error}</p>}
    </div>
  );
}
