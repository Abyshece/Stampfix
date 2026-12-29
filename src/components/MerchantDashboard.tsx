import { PanelSkeleton, PopNumber } from '../lib/motion';
import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Campaign, UserCard, ActivityItem, Location, OnboardingState, MerchantBilling } from '../types';
import { FREE_TIER_CARD_LIMIT, FREE_TIER_WARNING_THRESHOLD } from '../types';
import { House, ScanLine, Users, X, Menu, BarChart3, Ban, CheckCircle2, MapPin, AlertTriangle, ClipboardList, Store, ChevronDown, ChevronRight, Footprints, Gift, Repeat, UserPlus, type LucideIcon } from 'lucide-react';
import { SendOffer } from './SendOffer';
import { DealsPanel } from './DealsPanel';
import { MerchantDashboardBanner } from './MerchantBannerBar';
import { useAuth } from '../lib/auth';
import { NotificationBell } from './NotificationBell';
import { QuickTableQr } from './QuickTableQr';
import { QuickCounterPoster } from './QuickCounterPoster';
import { QuickPrinter } from './QuickPrinter';
import { PRINTER_TRIAL_SHOPS } from '../lib/receiptPrinters';
import { SupportModal } from './SupportModal';
import { SignupPreview } from './SignupPreview';
import { SIGNUP_PREVIEW } from '../lib/signupPreview';
import { markApprovalBannerSeen, logMerchantActivity } from '../lib/db';
import type { ScanOutcome } from '../lib/scanOutcome';
import { useTranslation } from 'react-i18next';
import { QRScanner, parseCardQRPayload } from './QRScanner';
import { ReferralPill } from './ReferralPill';
import { ScanCelebration } from './ScanCelebration';
import { playScanSound } from '../lib/scanSounds';
import { ScanRejection } from './ScanRejection';
import { BusinessPagePanel, type PageSection } from './BusinessPagePanel';
import { NumbersPanel } from './NumbersPanel';
import { MorePanel, type MoreItem } from './MorePanel';
import { BackLink, Chip, EasyTitle, bigInput, bigLine } from './easyUi';
import { computeResults } from '../lib/results';
import { featuresOff, shownLinks, shownPage } from '../lib/pageFeatures';
import { ThemeSwitch } from './ThemeSwitch';
import { applyDashTheme, readDashTheme, saveDashTheme, type DashTheme } from '../lib/dashboardTheme';
import '../styles/dashboardThemes.css';
import { getMyBusinessPage, countUnreadFeedback, type MyBusinessPage } from '../lib/businessPage';
import { OrdersPanel } from './OrdersPanel';
import { getOrderingSettings, countNewOrders, listOrders } from '../lib/ordering';
import { GetPro, SettingsPanel, type SettingsSection } from './SettingsPanel';

import { StaffGate } from './StaffGate';
import { listStaff, getStaffSession, clearStaffSession, type StaffMember } from '../services/staff';
import { UpgradeBanner } from './UpgradeBanner';
import { UpgradeModal } from './UpgradeModal';
import { CustomersPanel } from './CustomersPanel';
import { AllNumbersPanel, Box, Latest, Rows } from './AllNumbersPanel';
import { GetHelpPanel } from './GetHelpPanel';
import { SetupTour, SetupTourPill } from './SetupTour';
import type { GuideTarget } from '../lib/guideContent';
// The Guide is long text: loaded when it is opened.
const GuidePanel = lazy(() => import('./GuidePanel').then((m) => ({ default: m.GuidePanel })));
import { useToast } from './ToastProvider';

interface MerchantDashboardProps {
  campaign: Campaign;
  cards: UserCard[];
  activities: ActivityItem[];
  locations: Location[];
  activeLocationId: string | null;
  onboarding: OnboardingState;
  /** Merchant's current plan + Stripe state. Used to decide whether to show
   *  upgrade banners (free plan only) and which CTA to render. */
  billing: MerchantBilling;
  /** Merchant country, used for currency-aware pricing copy. */
  country?: 'DE' | 'CA' | null;
  onSetActiveLocation: (id: string | null) => void;
  onAddLocation: (name: string, address?: string, latitude?: number | null, longitude?: number | null) => Promise<void>;
  onUpdateLocation: (locationId: string, patch: { name?: string; address?: string; latitude?: number | null; longitude?: number | null; archived?: boolean }) => Promise<void>;
  /** Stamp / redeem / scan a card. Each resolves with what actually happened
   *  (after any daily-limit prompt), so the UI only celebrates real stamps. */
  onStampCard: (cardId: string) => Promise<ScanOutcome>;
  onResetCard: (cardId: string) => Promise<ScanOutcome>;
  /** Wallet-QR scan or typed code: stamps, or redeems when the card is full. */
  onScanCard: (cardId: string, source: 'qr' | 'manual_dashboard') => Promise<ScanOutcome>;
  /** Redeems a scanned signed token server-side. */
  onRedeemToken: (token: string) => Promise<ScanOutcome>;
  /** Resolves true when the change was saved. */
  onUpdateCampaign: (patch: Partial<Campaign>) => Promise<boolean>;
  onAddCustomer: (data: { firstName: string; surname: string; email: string }) => void;
  onDeleteCustomer: (cardId: string) => void;
  onBlockCustomer: (cardId: string) => void;
  onMarkOnboardingStep: (patch: Partial<OnboardingState>) => Promise<void>;
  onLogout: () => void;
}

// Links & socials and Posters & print moved to the Business page.
// 'SHARE' (the former Share & Promote) is only an old name: it opens the Business page's QR codes.
type Tab = 'DASHBOARD' | 'ORDERS' | 'PAGE' | 'CUSTOMERS' | 'ACTIVITY' | 'ANALYTICS' | 'OFFERS' | 'DEALS' | 'VALUE' | 'STAFF' | 'PREVIEW' | 'SETTINGS' | 'SHARE' | 'HELP' | 'GUIDE' | 'NUMBERS' | 'MORE';

/** Each dashboard tab has a real URL so refresh, back/forward and deep links work. */
const TAB_PATH: Record<Tab, string> = {
  DASHBOARD: '/scan',
  ORDERS: '/orders',
  PAGE: '/business-page',
  CUSTOMERS: '/customers',
  ACTIVITY: '/activity',
  ANALYTICS: '/insights',
  OFFERS: '/campaigns',
  DEALS: '/my-deals',
  VALUE: '/payback', // old address of what is now All numbers
  STAFF: '/staff',
  PREVIEW: '/preview-card',
  SETTINGS: '/settings',
  SHARE: '/business-page/qr',
  HELP: '/help',
  GUIDE: '/guide',
  NUMBERS: '/numbers',
  MORE: '/more',
};
const SETTINGS_SECTIONS: SettingsSection[] = ['general', 'wallet', 'stamping', 'locations', 'staff', 'billing', 'account', 'privacy', 'danger'];
/** Former tabs that now live in Settings: Staff, and Preview Card (the card preview is in Wallet & card). */
const SETTINGS_ALIASES: Record<string, SettingsSection> = { '/staff': 'staff', '/preview-card': 'wallet' };
/** "See all numbers": one page (Insights, Results and Activity before), whose parts can be hidden from staff one by one. */
const INSIGHT_TABS: Tab[] = ['ANALYTICS', 'VALUE', 'ACTIVITY'];
/** These show their own way back. */
const OWN_BACK: Tab[] = ['OFFERS', 'CUSTOMERS', 'DEALS', 'SETTINGS', 'GUIDE'];
/** The dashboard's tabs behind the switches in Admin > B2B Clients. */
const SHOP_FEATURE_TABS: Record<string, string[]> = {
  numbers: ['NUMBERS', 'ANALYTICS', 'VALUE', 'ACTIVITY'], offers: ['OFFERS'], deals: ['DEALS'], staff: ['STAFF'], locations: ['LOCATIONS'], menu: ['ORDERS'], orders: ['ORDERS'],
};
const readHidden = (campaignId: string): string[] => {
  try { return JSON.parse(localStorage.getItem(`sf_hidden_${campaignId}`) ?? '[]') as string[]; } catch { return []; }
};
const PAGE_SECTIONS: PageSection[] = ['home', 'profile', 'look', 'stories', 'menu', 'card', 'wifi', 'review', 'website', 'instagram', 'qr', 'feedback'];
/** Old addresses of what is now on the Business page (the menu was under Add-ons). */
const PAGE_ALIASES: Record<string, PageSection> = {
  '/promote': 'qr', '/settings/links': 'website', '/settings/posters': 'qr', '/addons': 'menu', '/business-page/buttons': 'home', '/business-page/links': 'website',
};
function pathToTab(path: string): Tab | null {
  if (PAGE_ALIASES[path] || path === '/business-page' || path.startsWith('/business-page/')) return 'PAGE';
  if (path === '/settings' || path.startsWith('/settings/') || SETTINGS_ALIASES[path]) return 'SETTINGS';
  if (path === '/offers') return 'OFFERS'; // old links to the former Offers tab
  const e = (Object.entries(TAB_PATH) as [Tab, string][]).find(([, p]) => p === path);
  return e ? e[0] : null;
}
function pathToPageSection(path: string): PageSection {
  if (PAGE_ALIASES[path]) return PAGE_ALIASES[path];
  const m = path.match(/^\/business-page\/([a-z]+)$/);
  return m && (PAGE_SECTIONS as string[]).includes(m[1]) ? (m[1] as PageSection) : 'home';
}
const pagePath = (s: PageSection) => (s === 'home' ? '/business-page' : `/business-page/${s}`);
function pathToSection(path: string): SettingsSection | null {
  if (SETTINGS_ALIASES[path]) return SETTINGS_ALIASES[path];
  if (path === '/settings') return 'home';
  const m = path.match(/^\/settings\/([a-z]+)$/);
  return m && (SETTINGS_SECTIONS as string[]).includes(m[1]) ? (m[1] as SettingsSection) : null;
}

const EMOJI_LIST = [
  '☕️', '🍔', '🍕', '🥗', '🍦', '🍩', '🍪', '🥐', '🥪', '🌮',
  '🍣', '🍱', '🍛', '🍜', '🍝', '🍷', '🍺', '🍸', '💇‍♀️', '💅',
  '💆‍♀️', '💈', '🏋️', '🧘', '🚲', '🚗', '📚', '🧸', '🎸', '🎮',
  '🧵', '🧶', '🎨', '📷', '💐', '🪴', '👗', '👠', '👓', '🛍️',
];

export function MerchantDashboard({
  campaign, cards, activities, locations, activeLocationId, onboarding, billing, country,
  onSetActiveLocation, onAddLocation, onUpdateLocation,
  onStampCard, onResetCard, onScanCard, onRedeemToken, onUpdateCampaign,
  onAddCustomer, onDeleteCustomer, onBlockCustomer, onMarkOnboardingStep, onLogout,
}: MerchantDashboardProps) {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<Tab>(
    () => {
      const t = pathToTab(window.location.pathname) || (sessionStorage.getItem('sf_active_tab') as Tab) || 'DASHBOARD';
      if (t === 'STAFF' || t === 'PREVIEW') return 'SETTINGS';
      return t === 'SHARE' ? 'PAGE' : t;
    },
  );
  const [pageSection, setPageSection] = useState<PageSection>(() => {
    const p = window.location.pathname;
    if (pathToTab(p) === 'PAGE') return pathToPageSection(p);
    return sessionStorage.getItem('sf_active_tab') === 'SHARE' ? 'qr' : 'home';
  });
  // Keep the open tab sticky so opening a poster (or any re-render) never
  // bounces the merchant back to the dashboard.
  useEffect(() => {
    sessionStorage.setItem('sf_active_tab', activeTab);
  }, [activeTab]);
  const toast = useToast();
  // White / Dark, saved on this device. Applied before paint so a
  // saved Dark doesn't flash white, and removed when the dashboard closes.
  const [dashTheme, setDashTheme] = useState<DashTheme>(readDashTheme);
  useLayoutEffect(() => { applyDashTheme(dashTheme); }, [dashTheme]);
  useLayoutEffect(() => () => applyDashTheme(null), []);
  const changeDashTheme = (next: DashTheme) => { setDashTheme(next); saveDashTheme(next); };
  // "Who's on shift?" — ask once per browser session, only if staff exist.
  const [showStaffGate, setShowStaffGate] = useState(false);
  const [staffRoster, setStaffRoster] = useState<StaffMember[]>([]);
  const [gateTarget, setGateTarget] = useState<{ id: string; name: string } | null>(null);
  const [activeStaff, setActiveStaff] = useState(() => getStaffSession(campaign.id));
  // Sections the on-shift staff member is not allowed to see (owner-controlled).
  // Empty when the owner is using the dashboard directly (no staff session).
  // Also what Stampfix hid from this shop (kept on this device, so it doesn't flash up while loading).
  const [bizPage, setBizPage] = useState<MyBusinessPage | null>(null);
  const [shopHidden, setShopHidden] = useState<string[]>(() => readHidden(campaign.id));
  useEffect(() => {
    const list = bizPage?.featuresHidden;
    if (!list) return;
    setShopHidden(list);
    try { localStorage.setItem(`sf_hidden_${campaign.id}`, JSON.stringify(list)); } catch { /* ignore */ }
  }, [bizPage?.featuresHidden, campaign.id]);
  const staffHidden = useMemo(() => {
    const list: string[] = activeStaff ? [...(staffRoster.find((r) => r.id === activeStaff.id)?.hiddenSections ?? [])] : [];
    // Saved as 'SHARE' (the former Share & Promote): it now hides the Business page.
    if (list.includes('SHARE')) list.push('PAGE');
    if (list.includes('ANALYTICS')) list.push('NUMBERS');
    return [...list, ...shopHidden.flatMap((k) => SHOP_FEATURE_TABS[k] ?? [])];
  }, [activeStaff, staffRoster, shopHidden]);
  useEffect(() => {
    if (staffHidden.includes(activeTab)) { setActiveTab('DASHBOARD'); window.history.replaceState({}, '', TAB_PATH.DASHBOARD); }
  }, [staffHidden, activeTab]);
  // The Insights pages this person may open (Overview, Results, Activity).
  const insightTabs = INSIGHT_TABS.filter((x) => x !== 'VALUE' && !staffHidden.includes(x));
  // The menu (free on every plan): whether it's on, and how many orders wait.
  const [orderingEnabled, setOrderingEnabled] = useState(false);
  const [orderingKnown, setOrderingKnown] = useState(false);
  const [newOrders, setNewOrders] = useState(0);
  useEffect(() => {
    let live = true;
    let again: ReturnType<typeof setTimeout>;
    // A bad connection must not look like "the menu is off": keep trying.
    const load = () => getOrderingSettings(campaign.id)
      .then((s) => { if (live) { setOrderingEnabled(s.enabled); setOrderingKnown(true); } })
      .catch(() => { if (live) again = setTimeout(load, 5000); });
    void load();
    return () => { live = false; clearTimeout(again); };
  }, [campaign.id]);
  // The Business page (one page and one QR code). Made on first use. When it
  // can't load, posters and table codes keep using the direct links.
  const [bizPageError, setBizPageError] = useState(false);
  const [bizPageTick, setBizPageTick] = useState(0);
  useEffect(() => {
    let live = true;
    setBizPageError(false);
    getMyBusinessPage(campaign.id)
      .then((p) => { if (live) setBizPage(p); })
      .catch(() => { if (live) setBizPageError(true); });
    return () => { live = false; };
  }, [campaign.id, bizPageTick]);
  /** Guests can order from the menu (it can also be only for reading). */
  const offFeatures = featuresOff(bizPage);
  const ordersOn = orderingEnabled && !offFeatures.includes('menu') && !offFeatures.includes('orders');
  // Switched off with orders still open: the button stays until they are finished.
  const [openOrders, setOpenOrders] = useState(false);
  const menuHidden = !!bizPage?.featuresHidden?.some((k) => k === 'menu' || k === 'orders');
  useEffect(() => {
    if (!orderingKnown || ordersOn || menuHidden || activeTab !== 'DASHBOARD') { setOpenOrders(false); return; }
    let live = true;
    listOrders(campaign.id).then((l) => { if (live) setOpenOrders(l.some((o) => o.status !== 'completed' && o.status !== 'rejected')); }).catch(() => {});
    return () => { live = false; };
  }, [campaign.id, orderingKnown, ordersOn, menuHidden, activeTab]);
  const ordersButton = (ordersOn || openOrders) && !staffHidden.includes('ORDERS');
  /** Without the links that are off (for the printed sticker). */
  const shownCampaign = { ...campaign, socialLinks: shownLinks(campaign.socialLinks, offFeatures) };
  // Feedback guests sent from the page that the owner hasn't read (badge on "My page").
  const [unreadFeedback, setUnreadFeedback] = useState(0);
  const feedbackShown = !!bizPage?.extras?.feedbackOn && !bizPage.featuresHidden?.includes('feedback');
  useEffect(() => {
    if (!feedbackShown) { setUnreadFeedback(0); return; }
    let live = true;
    const check = () => { countUnreadFeedback(campaign.id).then((n) => { if (live) setUnreadFeedback(n); }).catch(() => {}); };
    check();
    const h = setInterval(() => { if (document.visibilityState === 'visible') check(); }, 120000);
    return () => { live = false; clearInterval(h); };
  }, [campaign.id, feedbackShown]);
  useEffect(() => {
    // The Orders page keeps the count itself; elsewhere check every 15 s.
    if (!ordersOn || activeTab === 'ORDERS') return;
    let live = true;
    const check = () => { countNewOrders(campaign.id).then((n) => { if (live) setNewOrders(n); }).catch(() => {}); };
    check();
    const h = setInterval(() => { if (document.visibilityState === 'visible') check(); }, 15000);
    return () => { live = false; clearInterval(h); };
  }, [ordersOn, activeTab, campaign.id]);
  useEffect(() => {
    if (activeTab === 'OFFERS' && !onboarding.campaigns_opened) void onMarkOnboardingStep({ campaigns_opened: true });
  }, [activeTab, onboarding.campaigns_opened, onMarkOnboardingStep]);
  useEffect(() => {
    let cancelled = false;
    listStaff(campaign.id)
      .then((rows) => {
        if (cancelled) return;
        const active = rows.filter((r) => r.active);
        setStaffRoster(active);
        if (active.length > 0 && !getStaffSession(campaign.id)) setShowStaffGate(true);
      })
      .catch(() => { /* staff is optional — never block the dashboard */ });
    return () => { cancelled = true; };
  }, [campaign.id]);
  // Show the Admin shortcut only for the platform owners' accounts (same list
  // as the database's is_stampfix_admin()).
  const { user } = useAuth();
  const [showSupport, setShowSupport] = useState(false);
  const [showSignupPreview, setShowSignupPreview] = useState(false);
  const isStampfixAdmin = !SIGNUP_PREVIEW && ['abyshece@gmail.com', 'ai4miketomar@gmail.com'].includes((user?.email ?? '').toLowerCase());

  // Buffered settings
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  // Scanner state
  const [manualId, setManualId] = useState('');
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [scanResult, setScanResult] = useState<{
    status: 'success' | 'error';
    card?: UserCard;
    message: string;
  } | null>(null);
  // Party celebration overlay after a successful scan. Kept separate from
  // scanResult so it can run a full 5s regardless of scanResult's own shorter
  // auto-clear (which drives the inline error state).
  const [celebration, setCelebration] = useState<{
    customerName: string; currentStamps: number; maxStamps: number; offerTitle: string; redeemed: boolean;
  } | null>(null);
  // Wrong-card overlay: a card that belongs to a different business.
  const [rejection, setRejection] = useState<{ businessName: string } | null>(null);
  useEffect(() => {
    if (scanResult?.status === 'success' && scanResult.card) {
      const c = scanResult.card;
      setCelebration({
        customerName: c.customerName,
        currentStamps: c.currentStamps,
        maxStamps: c.maxStampsSnapshot ?? campaign.maxStamps,
        offerTitle: campaign.offerTitle,
        redeemed: /redeem/i.test(scanResult.message),
      });
    }
  }, [scanResult, campaign.maxStamps, campaign.offerTitle]);
  // Subtle tone per successful scan: stamp / reward-unlocked / redeem.
  useEffect(() => {
    if (scanResult?.status !== 'success') return;
    const msg = scanResult.message || '';
    playScanSound(/redeem/i.test(msg) ? 'redeem' : /unlock/i.test(msg) ? 'last' : 'stamp');
  }, [scanResult]);
  // A scanned card that belongs to a different business: show the firm
  // rejection overlay + a negative tone so staff instantly see what went wrong.
  useEffect(() => {
    if (scanResult?.status !== 'error') return;
    const msg = scanResult.message || '';
    if (/different caf|not from this|isn.?t from|another (caf|shop|store|business)|belongs to another/i.test(msg)) {
      setRejection({ businessName: campaign.businessName || 'this café' });
      playScanSound('error');
    }
  }, [scanResult, campaign.businessName]);

  // Derived: non-archived locations, and the currently active one.
  const activeLocations = useMemo(() => locations.filter((l) => !l.archived), [locations]);

  // Upgrade UI state. The warning-state banner is dismissible per-session
  // (sessionStorage so it pops back if they refresh — they should see it
  // at least once per visit until they upgrade). The "at limit" banner
  // can NOT be dismissed because it reflects a real, ongoing block.
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [warningDismissed, setWarningDismissed] = useState(() =>
    sessionStorage.getItem('stampfix_upgrade_warning_dismissed') === '1',
  );
  const dismissWarning = () => {
    setWarningDismissed(true);
    sessionStorage.setItem('stampfix_upgrade_warning_dismissed', '1');
  };

  // Show banner only for free-plan merchants. Pro is unlimited so no nudges.
  const showBanner = billing.plan === 'free';
  const isPro = billing.plan === 'pro';

  // Preview
  // Whether the merchant dismissed the green "approved" banner. Persisted
  // per-campaign so it doesn't reappear after they close it.
  const [approvalSeen, setApprovalSeen] = useState(() => {
    if (campaign.approvalBannerSeen) return true;
    try { return localStorage.getItem(`sf_approval_seen_${campaign.id}`) === '1'; } catch { return false; }
  });

  // -------------------- Handlers --------------------

  const handleTabChange = (to: Tab) => {
    // Staff and Preview Card now live in Settings.
    if (to === 'STAFF') { openSettingsSection('staff'); return; }
    if (to === 'PREVIEW') { openSettingsSection('wallet'); return; }
    // The old Share & Promote (banners, saved links) opens the Business page's QR codes.
    const tab: Tab = to === 'SHARE' ? 'PAGE' : to;
    if (tab === 'SETTINGS') setSettingsSection('home');
    if (tab === 'PAGE') setPageSection(to === 'SHARE' ? 'qr' : 'home');
    setActiveTab(tab);
    if (tab === 'PAGE') {
      const path = pagePath(to === 'SHARE' ? 'qr' : 'home');
      if (window.location.pathname !== path) window.history.pushState({}, '', path);
    } else if (pathToTab(window.location.pathname) !== tab) {
      window.history.pushState({}, '', TAB_PATH[tab]);
    }
  };
  const openPageSection = (s: PageSection) => {
    setPageSection(s);
    setActiveTab('PAGE');
    if (window.location.pathname !== pagePath(s)) window.history.pushState({}, '', pagePath(s));
  };
  const openSettingsSection = (sec: SettingsSection) => {
    setSettingsSection(sec);
    setActiveTab('SETTINGS');
    const path = sec === 'home' ? '/settings' : `/settings/${sec}`;
    if (window.location.pathname !== path) window.history.pushState({}, '', path);
  };
  /** A page named by the Guide. */
  const openTarget = (to: GuideTarget) => {
    if ('page' in to) openPageSection(to.page);
    else if ('settings' in to) openSettingsSection(to.settings);
    else handleTabChange(to.tab);
  };

  // Setup steps: shown once to the owner, on a new shop's first sign-in (and
  // to shops from before, once). Closing them with something left keeps a
  // "Continue setup" button; the Guide opens them again.
  const [tourOpen, setTourOpen] = useState(false);
  const [tourStep, setTourStep] = useState(() => onboarding.setup_tour_step ?? 0);
  useEffect(() => {
    if (!activeStaff && !onboarding.setup_tour_done && onboarding.setup_tour_step === undefined) setTourOpen(true);
  }, [activeStaff, onboarding.setup_tour_done, onboarding.setup_tour_step]);
  const tourClose = (continueAt: number | null) => {
    setTourOpen(false);
    if (continueAt !== null) setTourStep(continueAt);
    if (!onboarding.setup_tour_done) void onMarkOnboardingStep(continueAt === null ? { setup_tour_done: true } : { setup_tour_step: continueAt });
  };
  const showTour = () => { setTourStep(0); setTourOpen(true); };

  /** Shows the outcome of a stamp / redeem in the scan banner (and, for a
   *  success, the celebration). Nothing is shown before the server answers. */
  const showScanOutcome = (out: ScanOutcome) => {
    if (out.cancelled) return;
    if (out.ok && out.card) {
      const local = cards.find((c) => c.id === out.card!.id);
      setScanResult({
        status: 'success',
        card: {
          id: out.card.id,
          campaignId: campaign.id,
          customerName: out.card.customerName || local?.customerName || '',
          email: local?.email ?? '',
          currentStamps: out.card.currentStamps,
          rewardsRedeemed: out.card.rewardsRedeemed ?? local?.rewardsRedeemed ?? 0,
          status: out.card.status ?? 'ACTIVE',
          maxStampsSnapshot: out.card.maxStamps || local?.maxStampsSnapshot || null,
          joinedAt: local?.joinedAt ?? new Date(),
        },
        message: out.message,
      });
    } else {
      setScanResult({ status: 'error', message: out.message });
    }
    setTimeout(() => setScanResult(null), 2500);
  };

  // One scan / stamp at a time, so a double tap can't fire two requests.
  const scanBusy = useRef(false);
  const [busyCards, setBusyCards] = useState<Set<string>>(() => new Set());
  const runCardAction = async (cardId: string, fn: () => Promise<ScanOutcome>) => {
    if (busyCards.has(cardId)) return;
    setBusyCards((prev) => new Set(prev).add(cardId));
    try {
      const out = await fn();
      if (!out.ok && !out.cancelled) toast.error(out.message);
    } finally {
      setBusyCards((prev) => { const next = new Set(prev); next.delete(cardId); return next; });
    }
  };

  const handleManualStamp = async () => {
    const q = manualId.trim().toLowerCase();
    if (!q || scanBusy.current) return;
    const target = cards.find(
      (c) =>
        (c.customerCode ?? '').toLowerCase() === q ||
        c.id.toLowerCase() === q ||
        (c.email ?? '').toLowerCase() === q ||
        c.id.toLowerCase().startsWith(q),
    );
    if (!target) {
      setScanResult({ status: 'error', message: 'Customer not found' });
      setTimeout(() => setScanResult(null), 2500);
      return;
    }
    scanBusy.current = true;
    try {
      const out = await onScanCard(target.id, 'manual_dashboard');
      if (out.ok) setManualId('');
      showScanOutcome(out);
    } finally {
      scanBusy.current = false;
    }
  };

  /**
   * Handles a decoded QR payload from the live scanner. We deliberately do
   * NOT close the scanner after a successful scan — a merchant stamping a
   * busy queue should be able to scan one customer after another without
   * tapping anything between.
   *
   * Two QR formats are supported, both applied server-side:
   *  - Signed token (web card, rotates every 30s): verified for expiry and
   *    replay, then stamped.
   *  - Plain card id (Apple / Google Wallet passes).
   * Either way the server decides stamp vs. redeem from the card's real
   * count, enforces the daily limit and the shop's ownership of the card.
   */
  const handleScan = async (payload: string) => {
    if (scanBusy.current) return;
    const parsed = parseCardQRPayload(payload);
    if (!parsed) {
      setScanResult({ status: 'error', message: "That doesn't look like a Stampfix card" });
      setTimeout(() => setScanResult(null), 2500);
      return;
    }
    scanBusy.current = true;
    try {
      const out = parsed.kind === 'token'
        ? await onRedeemToken(parsed.token)
        : await onScanCard(parsed.cardId, 'qr');
      showScanOutcome(out);
    } finally {
      scanBusy.current = false;
    }
  };

  const [settingsSection, setSettingsSection] = useState<SettingsSection>(() => {
    const fromPath = pathToSection(window.location.pathname);
    if (fromPath) return fromPath;
    const saved = sessionStorage.getItem('sf_active_tab');
    return saved === 'STAFF' ? 'staff' : saved === 'PREVIEW' ? 'wallet' : 'home';
  });
  // Someone on shift who may not see Staff does not get the staff section either.
  useEffect(() => {
    if ((settingsSection === 'staff' && staffHidden.includes('STAFF')) || (settingsSection === 'locations' && staffHidden.includes('LOCATIONS'))) {
      setSettingsSection('home');
      if (window.location.pathname === `/settings/${settingsSection}`) window.history.replaceState({}, '', '/settings');
    }
  }, [settingsSection, staffHidden]);
  // Keep the browser URL and the active tab in sync: normalize an unknown path
  // (e.g. "/") to the current tab on mount, and follow back/forward navigation.
  useEffect(() => {
    const p = window.location.pathname;
    if (pathToTab(p) === null) {
      window.history.replaceState({}, '', activeTab === 'SETTINGS' ? (settingsSection === 'home' ? '/settings' : `/settings/${settingsSection}`) : activeTab === 'PAGE' ? pagePath(pageSection) : TAB_PATH[activeTab]);
    } else if (PAGE_ALIASES[p]) {
      // An old address (Share & Promote, Settings links or posters): show the new one.
      window.history.replaceState({}, '', pagePath(PAGE_ALIASES[p]));
    } else if (SETTINGS_ALIASES[p]) {
      // Staff and Preview Card moved into Settings.
      window.history.replaceState({}, '', `/settings/${SETTINGS_ALIASES[p]}`);
    }
    const onPop = () => {
      const t = pathToTab(window.location.pathname);
      if (t) setActiveTab(t);
      if (t === 'PAGE') setPageSection(pathToPageSection(window.location.pathname));
      const sec = pathToSection(window.location.pathname);
      if (sec) setSettingsSection(sec);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  /** Per-location signup URL. The customer signup page reads ?location= and
   *  records it on their new card. The base ?campaign= alone still works
   *  and creates location-less signups. */
  const joinUrlForLocation = (locationId: string | null) =>
    locationId
      ? `${window.location.origin}/?campaign=${campaign.id}&location=${locationId}`
      : `${window.location.origin}/?campaign=${campaign.id}`;

  const stampUrlForLocation = (locationId: string | null) =>
    locationId
      ? `${window.location.origin}/stamp?campaign=${campaign.id}&location=${locationId}`
      : `${window.location.origin}/stamp?campaign=${campaign.id}`;

  // -------------------- Render --------------------

  const today = useMemo(() => { const now = new Date(); return computeResults(activities, new Date(now.getFullYear(), now.getMonth(), now.getDate()), now); }, [activities]);

  // ---- The menu: the same four items on the left (computer) and at the bottom (phone) ----
  const canSee = (id: string) => !staffHidden.includes(id);
  const section: Tab = activeTab === 'DASHBOARD' || activeTab === 'ORDERS' ? 'DASHBOARD'
    : activeTab === 'PAGE' && pageSection !== 'qr' ? 'PAGE'
      : activeTab === 'NUMBERS' || INSIGHT_TABS.includes(activeTab) ? 'NUMBERS' : 'MORE';
  const navItems = ([
    ['DASHBOARD', House, t('dash.easy.home', { defaultValue: 'Home' }), ordersOn ? newOrders : 0],
    ['PAGE', Store, t('dash.easy.myPage', { defaultValue: 'My page' }), unreadFeedback],
    ['NUMBERS', BarChart3, t('dash.easy.numbers', { defaultValue: 'Numbers' }), 0],
    ['MORE', Menu, t('dash.easy.more', { defaultValue: 'More' }), 0],
  ] as Array<[Tab, typeof House, string, number]>).filter(([id]) => id === 'DASHBOARD' || canSee(id));
  const moreItems = ([
    ['CUSTOMERS', canSee('CUSTOMERS')], ['OFFERS', canSee('OFFERS')], ['DEALS', canSee('DEALS')], ['QR', canSee('PAGE')],
    ['SETTINGS', canSee('SETTINGS')], ['GUIDE', canSee('GUIDE')], ['ADMIN', isStampfixAdmin], ['SIGNUP', isStampfixAdmin],
  ] as Array<[MoreItem, boolean]>).filter(([, show]) => show).map(([id]) => id);
  const openMore = (id: MoreItem) => {
    if (id === 'ADMIN') window.location.href = '/admin';
    else if (id === 'SIGNUP') setShowSignupPreview(true);
    else if (id === 'QR') openPageSection('qr');
    else handleTabChange(id);
  };
  // Every screen that isn't in the menu has one way back.
  const backTo: [Tab, string] | null = activeTab === 'ORDERS' ? ['DASHBOARD', t('dash.easy.home', { defaultValue: 'Home' })]
    : INSIGHT_TABS.includes(activeTab) ? (canSee('NUMBERS') ? ['NUMBERS', t('dash.easy.myNumbers', { defaultValue: 'My numbers' })] : null)
      : activeTab === 'DASHBOARD' || activeTab === 'PAGE' || activeTab === 'NUMBERS' || activeTab === 'MORE' ? null
        : ['MORE', t('dash.easy.more', { defaultValue: 'More' })];


  return (
    <div className="flex min-h-screen bg-white text-[#37352F] font-sans" data-dash-shell>
      {/* Sidebar */}
      <aside className="w-56 bg-[#F7F7F5] border-r notion-border hidden md:flex flex-col fixed inset-y-0 left-0 z-40" data-dash-sidebar>
        <div className="p-4 flex items-center gap-2 font-semibold text-sm border-b notion-border h-[60px]">
          <svg viewBox="0 0 282 90" className="h-4 w-auto min-w-[20px] text-[#37352F]" fill="currentColor" role="img" aria-label="Stampfix"><rect x="8" y="12" width="66" height="66" rx="4"/><circle cx="140" cy="45" r="34"/><rect x="195" y="36" width="90" height="18" rx="9" transform="rotate(45 240 45)"/><rect x="195" y="36" width="90" height="18" rx="9" transform="rotate(-45 240 45)"/></svg>
          <button type="button" onClick={() => handleTabChange('DASHBOARD')} className="truncate text-left hover:underline focus:outline-none focus-visible:underline" title="Go to scanner">{campaign.businessName}</button>
        </div>
        <nav className="flex-1 overflow-y-auto p-2.5 space-y-0.5" data-sidebar>
          {navItems.map(([id, Icon, label, n]) => (
            <button key={id} onClick={() => handleTabChange(id)} aria-current={section === id ? 'page' : undefined} data-nav={id}
              className={`w-full flex items-center gap-2.5 px-2.5 min-h-[36px] rounded-lg text-sm text-left transition ${section === id ? 'bg-[#EFEFEE] font-medium text-[#37352F]' : 'hover:bg-[#EFEFEE] text-gray-600'}`}>
              <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.75} />
              <span className="flex-1 min-w-0">{label}</span>
              {n > 0 && <span className="text-[11px] font-semibold bg-amber-500 text-white min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center shrink-0" data-nav-count>{n}</span>}
            </button>
          ))}
        </nav>

        {/* Pro upgrade CTA — free plan only. At the bottom, so it's
         *  always visible without being intrusive. Single click opens
         *  the same UpgradeModal used elsewhere. */}
        {billing.plan === 'free' && (
          <div className="px-2.5 pb-3">
            <button type="button" onClick={() => setShowUpgradeModal(true)} className={`${bigLine} !min-h-[36px] !rounded-lg !text-sm`}>{t('dash.nav.upgradeTitle', { defaultValue: 'Get Pro' })}</button>
          </div>
        )}

      </aside>

      <main className={`flex-1 p-6 md:p-12 md:pl-64 ${activeTab === 'DASHBOARD' ? 'pb-20' : 'pb-24'} md:pb-12 max-w-7xl mx-auto w-full min-w-0`}>
        {/* Mobile header */}
        {activeTab !== 'DASHBOARD' && <div className="md:hidden sticky top-0 z-10 bg-white/80 backdrop-blur-md flex justify-between items-center mb-6 py-4 border-b notion-border -mx-6 px-6" data-dash-topbar>
          <div className="flex items-center gap-2">
            <svg viewBox="0 0 282 90" className="h-5 w-auto text-[#37352F]" fill="currentColor" role="img" aria-label="Stampfix"><rect x="8" y="12" width="66" height="66" rx="4"/><circle cx="140" cy="45" r="34"/><rect x="195" y="36" width="90" height="18" rx="9" transform="rotate(45 240 45)"/><rect x="195" y="36" width="90" height="18" rx="9" transform="rotate(-45 240 45)"/></svg>
            <button type="button" onClick={() => handleTabChange('DASHBOARD')} className="font-semibold text-sm truncate max-w-[150px] text-left hover:underline focus:outline-none" title="Go to scanner">{campaign.businessName}</button>
          </div>
        </div>}

        {/* Not while the camera is on: the Scanner page fits one screen. */}
        {!tourOpen && !activeStaff && !isScannerOpen && !onboarding.setup_tour_done && onboarding.setup_tour_step !== undefined && (
          <SetupTourPill onOpen={() => setTourOpen(true)} onDismiss={() => tourClose(null)} />
        )}
        {backTo && !OWN_BACK.includes(activeTab) && <BackLink label={backTo[1]} onClick={() => handleTabChange(backTo[0])} />}

        {/* Account approval status banner */}
        {campaign.approvalStatus === 'pending' && (
          <div className="mb-6 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
            <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-amber-800 m-0">
              {t('dash.tour.pending', { defaultValue: 'We are checking your account, usually within 6 to 12 hours. You can try everything now. Customers can join once you are approved.' })}
            </p>
          </div>
        )}
        {campaign.approvalStatus === 'rejected' && (
          <div className="mb-6 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3">
            <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-800 m-0">
              <span className="font-semibold">{t('dash.approval.no', { defaultValue: 'Your account wasn’t approved.' })}</span> {t('dash.approval.noText', { defaultValue: 'Is this a mistake? Please write to us.' })}
            </p>
            <button onClick={() => setShowSupport(true)} className="ml-auto self-center whitespace-nowrap text-xs font-medium px-3 py-1.5 rounded-md bg-[#37352F] text-white hover:bg-[#2F2D28] transition">{t('dash.approval.contact', { defaultValue: 'Contact us' })}</button>
          </div>
        )}
        {showSupport && (
          <SupportModal defaultEmail={user?.email ?? undefined} businessName={campaign.businessName} onClose={() => setShowSupport(false)} />
        )}
        {campaign.approvalStatus === 'approved' && !approvalSeen && (
          <div className="mb-6 flex items-start gap-3 rounded-lg border border-green-200 bg-green-50 px-4 py-3">
            <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-green-800 m-0 flex-1">
              <span className="font-semibold">{t('dash.approval.yes', { defaultValue: 'You are approved.' })}</span> {t('dash.approval.yesText', { defaultValue: 'Customers can join now.' })}
            </p>
            <button
              onClick={() => { markApprovalBannerSeen(campaign.id); try { localStorage.setItem(`sf_approval_seen_${campaign.id}`, '1'); } catch { /* ignore */ } setApprovalSeen(true); }}
              className="text-green-600 hover:text-green-800 flex-shrink-0"
              aria-label={t('dash.tour.close', { defaultValue: 'Close' })}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Announcements from Stampfix (Admin → Merchant Banners): owner only,
            never on the scanner screen. */}
        <MerchantDashboardBanner visible={!activeStaff && activeTab !== 'DASHBOARD'} onOpenTab={handleTabChange} />

        {/* Each tab fades and rises in when you switch to it. */}
        <div key={activeTab} className="mo-tab-in">
        {/* --- DASHBOARD / SCANNER --- */}
        {activeTab === 'DASHBOARD' && (
          /* The buttons keep their own size; only the camera fills the screen. */
          <div className={`flex flex-col ${isScannerOpen ? 'scan-h' : ''} max-w-4xl relative`}>
            {/* Who and where on the left, news on the right. Everything else is below or in More. */}
            <div className="flex items-start justify-between gap-3 mb-4 md:mb-6 flex-shrink-0">
              <div className="min-w-0">
                <h1 className="text-2xl md:text-3xl font-serif-display font-semibold truncate pb-0.5">{t('dash.scan.hi', { defaultValue: 'Hi,' })} {campaign.businessName || t('dash.scan.there', { defaultValue: 'there' })}</h1>
                <div className="flex flex-wrap gap-x-4">
                  {activeLocations.length > 0 && (
                    <HomePick icon={MapPin} label={t('dash.all.branch', { defaultValue: 'Branch' })} value={activeLocationId ?? ''} onChange={(id) => onSetActiveLocation(id || null)}
                      options={activeLocations.map((l) => [l.id, l.name])} />
                  )}
                  {staffRoster.length > 0 && (
                    <HomePick icon={Users} label={t('dash.scan.staffOpt', { defaultValue: 'Staff…' })} value={activeStaff?.id ?? ''}
                      onChange={(id) => {
                        if (!id) { clearStaffSession(); setActiveStaff(null); return; }
                        const m = staffRoster.find((r) => r.id === id);
                        if (m) { setGateTarget({ id: m.id, name: m.name }); setShowStaffGate(true); }
                      }}
                      options={[['', t('dash.scan.staffOpt', { defaultValue: 'Staff…' })], ...staffRoster.map((r): [string, string] => [r.id, r.name])]} />
                  )}
                </div>
              </div>
              <NotificationBell />
            </div>

            <div className="flex-1 min-h-0 flex flex-col w-full">
              {/* Upgrade banner — sits above the scanner so it's seen the
               *  moment the merchant lands on Dashboard. Free plan only;
               *  hidden under the warning threshold; a warning from there up
               *  to the limit (dismissible per session); hard block at the
               *  limit (not dismissible). */}
              {showBanner && cards.length >= FREE_TIER_WARNING_THRESHOLD &&
               !(cards.length < FREE_TIER_CARD_LIMIT && warningDismissed) && (
                <div className="hidden md:block mb-4 flex-shrink-0">
                  <UpgradeBanner
                    customerCount={cards.length}
                    country={country}
                    onUpgrade={() => setShowUpgradeModal(true)}
                    onDismiss={cards.length < FREE_TIER_CARD_LIMIT ? dismissWarning : undefined}
                  />
                </div>
              )}
              <div className={`relative ${isScannerOpen ? 'flex-1 min-h-0 flex flex-col max-w-2xl' : 'grid gap-3 lg:gap-4 lg:grid-cols-[3fr_2fr]'}`}>
                {celebration && <ScanCelebration data={celebration} onClose={() => setCelebration(null)} />}
                {rejection && <ScanRejection data={rejection} onClose={() => setRejection(null)} />}
                {scanResult && scanResult.status === 'error' && (
                  <div className="absolute inset-0 z-20 bg-white/90 backdrop-blur-sm flex flex-col items-center justify-center animate-in fade-in zoom-in-95 duration-300">
                    <div className="w-20 h-20 rounded-full flex items-center justify-center mb-6 shadow-sm border bg-red-50 border-red-100 text-red-500">
                      <Ban className="w-10 h-10" />
                    </div>
                    <h3 className="text-2xl font-serif-display font-semibold mb-2">{scanResult.message}</h3>
                    {scanResult.card && (
                      <div className="text-center space-y-1">
                        <p className="text-gray-900 font-medium">{scanResult.card.customerName}</p>
                        <p className="text-gray-500 text-sm">{scanResult.card.currentStamps} / {scanResult.card.maxStampsSnapshot ?? campaign.maxStamps} {t('dash.scan.stamps', { defaultValue: 'Stamps' })}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Stamping: the camera, or the customer's ID typed in. */}
                <div className={`flex flex-col gap-3 ${isScannerOpen ? 'flex-1 min-h-0' : ''}`}>
                  {isScannerOpen ? (
                    <div className="relative flex-1 min-h-0 rounded-2xl overflow-hidden">
                      <QRScanner onScan={handleScan} onClose={() => setIsScannerOpen(false)} />
                    </div>
                  ) : (
                    <button type="button" onClick={() => setIsScannerOpen(true)} data-give-stamp
                      className="h-[26dvh] min-h-[140px] max-h-[220px] md:h-52 rounded-2xl bg-[#37352F] text-white flex flex-col items-center justify-center text-center gap-3 p-3 transition touch-manipulation active:scale-[0.98] hover:bg-[#2a2a28]">
                      <span className="w-14 h-14 rounded-full bg-white/15 flex items-center justify-center"><ScanLine className="w-7 h-7" /></span>
                      <span className="text-lg font-semibold leading-tight">{t('dash.easy.giveStamp', { defaultValue: 'Give a stamp' })}</span>
                    </button>
                  )}
                  <div className="relative flex-shrink-0">
                    <input
                      className={`${bigInput} min-h-[52px] !pr-[7rem]`}
                      placeholder={t('dash.scan.manualPlaceholder', { defaultValue: 'Customer ID or email' })}
                      value={manualId}
                      onChange={(e) => setManualId(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleManualStamp()}
                    />
                    <button type="button" onClick={handleManualStamp} disabled={!manualId.trim()}
                      className={`absolute right-1.5 inset-y-1.5 rounded-xl px-4 text-sm font-medium whitespace-nowrap transition active:scale-95 ${manualId.trim() ? 'bg-[#37352F] text-white' : 'bg-[#EFEFEE] text-gray-500'}`}>
                      {t('dash.scan.stampBtn', { defaultValue: 'Stamp' })}
                    </button>
                  </div>
                </div>

                {!isScannerOpen && (
                  <div className="flex flex-col gap-3 lg:gap-4">
                    {ordersButton && (
                      <button type="button" onClick={() => handleTabChange('ORDERS')} data-home-orders
                        className="min-h-[64px] rounded-2xl border notion-border bg-white flex items-center gap-3.5 px-4 lg:flex-1 lg:grid lg:grid-cols-[1fr_auto] lg:content-between lg:p-5 text-left transition touch-manipulation active:scale-[0.98] hover:bg-[#F7F7F5]">
                        <Chip icon={ClipboardList} tint="#EA580C" />
                        <span className="flex-1 min-w-0 text-base lg:text-lg font-semibold leading-tight lg:row-start-2">{t('dash.nav.orders', { defaultValue: 'Orders' })}</span>
                        {newOrders > 0 && <span className="rounded-full bg-amber-500 text-white text-xs font-semibold px-2.5 py-0.5 whitespace-nowrap lg:col-start-2 lg:row-start-1" data-new-orders>{t('dash.easy.nNew', { n: newOrders, defaultValue: '{{n}} new' })}</span>}
                        <ChevronRight className="w-5 h-5 text-gray-400 shrink-0 lg:col-start-2 lg:row-start-2 lg:justify-self-end" />
                      </button>
                    )}
                    <div className={`grid auto-cols-fr grid-flow-col gap-2.5 md:gap-3 ${ordersButton ? '' : 'lg:flex-1'}`} data-quick-prints>
                      <QuickTableQr campaign={shownCampaign} page={shownPage(bizPage)} orderingEnabled={orderingEnabled && !offFeatures.includes('menu')}
                        locations={activeLocations} locationId={activeLocationId ?? null} joinUrlFor={joinUrlForLocation}
                        onEditDesign={staffHidden.includes('PAGE') ? undefined : () => openPageSection('qr')}
                        onDownloaded={() => {
                          if (!onboarding.page_qr_downloaded) void onMarkOnboardingStep({ page_qr_downloaded: true });
                          logMerchantActivity('poster_downloaded', { size: 'quick_table_qr' });
                        }} />
                      <QuickCounterPoster campaign={campaign} page={bizPage} onPageSaved={staffHidden.includes('PAGE') ? undefined : setBizPage} country={country ?? null} isPro={isPro}
                        locations={activeLocations} locationId={activeLocationId ?? null}
                        onEditDesign={staffHidden.includes('PAGE') ? undefined : () => openPageSection('qr')}
                        onDownloaded={() => {
                          if (!onboarding.poster_downloaded) void onMarkOnboardingStep({ poster_downloaded: true });
                        }} />
                      {PRINTER_TRIAL_SHOPS.includes(campaign.id) && (
                        <QuickPrinter campaignId={campaign.id} orderingEnabled={ordersOn} locations={activeLocations}
                          onOpenMenu={staffHidden.includes('ADDONS') || staffHidden.includes('PAGE') ? undefined : () => openPageSection('menu')}
                          onContact={() => setShowSupport(true)} />
                      )}
                    </div>
                  </div>
                )}

                {/* Computer only: what happened, and today in three numbers. On the phone both are in Numbers. */}
                {!isScannerOpen && canSee('ACTIVITY') && <div className="hidden md:grid min-w-0" data-home-latest><Latest activities={activities} brief /></div>}
                {!isScannerOpen && canSee('NUMBERS') && (
                  <div className="hidden md:grid min-w-0" data-home-today>
                    <Box id="today" title={t('dash.easy.today', { defaultValue: 'Today' })}>
                      <Rows rows={[
                        [t('dash.all.newCustomers', { defaultValue: 'New customers' }), today.newMembers, [UserPlus, '#7C3AED']],
                        [t('dash.all.cameBack', { defaultValue: 'Came back' }), today.returningCustomers, [Repeat, '#16A34A']],
                        [t('dash.all.visits', { defaultValue: 'Visits' }), today.visits, [Footprints, '#EA580C']],
                        [t('dash.all.rewards', { defaultValue: 'Rewards given' }), today.rewardsRedeemed, [Gift, '#DB2777']],
                      ]} />
                    </Box>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* --- NUMBERS --- */}
        {activeTab === 'NUMBERS' && (
          <NumbersPanel campaignId={campaign.id} activities={activities} showOrders={ordersOn}
            onOpenFeedback={canSee('PAGE') && !shopHidden.includes('feedback') ? () => openPageSection('feedback') : undefined}
            onSeeAll={() => handleTabChange(insightTabs[0] ?? 'ANALYTICS')} />
        )}

        {/* --- MORE --- */}
        {activeTab === 'MORE' && (
          <MorePanel email={user?.email} items={moreItems} onOpen={openMore} onLogout={onLogout}
            onAsk={() => (isPro ? handleTabChange('HELP') : setShowSupport(true))}>
            <ThemeSwitch value={dashTheme} onChange={changeDashTheme} />
            {/* "Invite a shop, you both get a month free". Owner only, like the banners. */}
            {!activeStaff && <ReferralPill isPro={isPro} onUpgrade={() => setShowUpgradeModal(true)} />}
          </MorePanel>
        )}

        {/* --- CUSTOMERS --- */}
        {activeTab === 'CUSTOMERS' && (
          <CustomersPanel cards={cards} activities={activities} locations={locations} maxStamps={campaign.maxStamps} busy={busyCards}
            onStamp={(id) => void runCardAction(id, () => onStampCard(id))} onReward={(id) => void runCardAction(id, () => onResetCard(id))}
            onBlock={onBlockCustomer} onDelete={onDeleteCustomer} onAdd={onAddCustomer}
            back={backTo?.[1]} onBack={() => handleTabChange(backTo?.[0] ?? 'MORE')} />
        )}

        {/* --- ALL NUMBERS --- */}
        {INSIGHT_TABS.includes(activeTab) && (
          <AllNumbersPanel campaignId={campaign.id} cards={cards} activities={activities} locations={locations} country={country ?? null}
            show={{ numbers: canSee('ANALYTICS'), latest: canSee('ACTIVITY') }}
            isPro={isPro} onUpgrade={() => setShowUpgradeModal(true)}
            onOpenFeedback={canSee('PAGE') && !shopHidden.includes('feedback') ? () => openPageSection('feedback') : undefined} />
        )}

        {/* --- PREVIEW --- */}
        {/* --- BUSINESS PAGE (one page, one QR code; replaces Share & Promote) --- */}
        {activeTab === 'PAGE' && (
          <BusinessPagePanel
            campaign={campaign}
            locations={locations}
            page={bizPage}
            pageError={bizPageError}
            onRetryPage={() => setBizPageTick((n) => n + 1)}
            onPageSaved={setBizPage}
            section={pageSection}
            onSection={openPageSection}
            isPro={isPro}
            canEdit={!staffHidden.includes('SETTINGS')}
            orderingEnabled={orderingEnabled}
            onUpgrade={() => setShowUpgradeModal(true)}
            onUpdateCampaign={onUpdateCampaign}
            onboarding={onboarding}
            onMarkOnboardingStep={onMarkOnboardingStep}
            joinUrlForLocation={joinUrlForLocation}
            stampUrlForLocation={stampUrlForLocation}
            onOpenSettings={openSettingsSection}
            country={country ?? null}
            // Menu & table ordering (staff can be kept out of it, saved as 'ADDONS').
            menu={staffHidden.includes('ADDONS') ? null : { known: orderingKnown, onOrderingChanged: setOrderingEnabled, onOpenOrders: () => handleTabChange('ORDERS') }}
            unreadFeedback={unreadFeedback}
            onFeedbackRead={() => setUnreadFeedback(0)}
            onMore={() => handleTabChange('MORE')}
          />
        )}

        {/* --- SETTINGS --- */}
        {activeTab === 'OFFERS' && (
          <SendOffer
            campaignId={campaign.id}
            onIntroDone={() => void onMarkOnboardingStep({ campaigns_intro_done: true })}
            back={backTo?.[1]} onBack={() => handleTabChange(backTo?.[0] ?? 'MORE')}
          />
        )}
        {activeTab === 'DEALS' && (
          <DealsPanel campaign={campaign} country={country ?? null} locations={locations} back={backTo?.[1]} onBack={() => handleTabChange(backTo?.[0] ?? 'MORE')} />
        )}
        {activeTab === 'ORDERS' && (
          <OrdersPanel campaignId={campaign.id} country={country ?? null} locations={locations}
            orderingEnabled={ordersOn || !orderingKnown} onOpenMenu={staffHidden.includes('ADDONS') || staffHidden.includes('PAGE') ? undefined : () => openPageSection('menu')} onNewCount={setNewOrders} />
        )}

        {activeTab === 'SETTINGS' && (
          <SettingsPanel section={settingsSection} onSection={openSettingsSection} onBack={() => handleTabChange('MORE')} hidden={staffHidden}
            campaign={campaign} onUpdateCampaign={onUpdateCampaign} locations={locations} activeLocationId={activeLocationId}
            onAddLocation={onAddLocation} onUpdateLocation={onUpdateLocation} billing={billing} country={country ?? null} cards={cards} email={user?.email ?? ''}
            onUpgrade={() => setShowUpgradeModal(true)} onSwitchStaff={() => setShowStaffGate(true)} />
        )}

        {activeTab === 'HELP' && (
          billing.plan === 'pro' ? (
            <GetHelpPanel />
          ) : (
            <div className="max-w-xl">
              <EasyTitle>{t('dash.easy.doIt', { defaultValue: 'Do it for me' })}</EasyTitle>
              <GetPro text={t('dash.ask.pro', { defaultValue: 'With Pro, you write to us and we do it for you.' })} onUpgrade={() => setShowUpgradeModal(true)} />
            </div>
          )
        )}

        {activeTab === 'GUIDE' && (
          <Suspense fallback={<PanelSkeleton />}>
            <GuidePanel back={backTo?.[1]} onBack={() => handleTabChange(backTo?.[0] ?? 'MORE')}
              onOpen={openTarget}
              canOpen={(to) => ('page' in to ? canSee('PAGE')
                : 'settings' in to ? canSee('SETTINGS') && !(to.settings === 'staff' && !canSee('STAFF')) && !(to.settings === 'locations' && !canSee('LOCATIONS'))
                  : canSee(to.tab))}
              onShowTour={activeStaff ? undefined : showTour}
            />
          </Suspense>
        )}
        </div>
      </main>

      {/* Mobile Bottom Nav */}
      <div className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t notion-border z-50 pb-safe" data-dash-bottombar>
        <div className="flex justify-around items-center h-16">
          {navItems.map(([id, Icon, label, n]) => (
            <button key={id} onClick={() => handleTabChange(id)} aria-current={section === id ? 'page' : undefined} data-bar={id}
              className={`flex flex-col items-center justify-center w-full h-full gap-1 ${section === id ? 'text-[#37352F]' : 'text-gray-500'}`}>
              <span className="relative">
                <Icon className="w-6 h-6" strokeWidth={section === id ? 2.4 : 2} />
                {n > 0 && <span className="absolute -top-1.5 -right-2.5 text-[11px] font-bold bg-amber-500 text-white min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center" data-bar-count>{n}</span>}
              </span>
              <span className={`text-xs ${section === id ? 'font-bold' : 'font-medium'}`}>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Upgrade modal — rendered at the root so it overlays everything */}
      {showStaffGate && (
        <StaffGate
          campaignId={campaign.id}
          staffId={gateTarget?.id}
          staffName={gateTarget?.name}
          onDone={() => {
            setShowStaffGate(false);
            setGateTarget(null);
            setActiveStaff(getStaffSession(campaign.id));
          }}
          onSkip={() => { setShowStaffGate(false); setGateTarget(null); }}
        />
      )}

      {tourOpen && !activeStaff && !showStaffGate && (
        <SetupTour
          campaign={campaign}
          page={bizPage}
          pageError={bizPageError}
          menuOn={orderingEnabled}
          step={tourStep}
          onStep={setTourStep}
          onUpdateCampaign={onUpdateCampaign}
          onPageSaved={setBizPage}
          onMenuOn={setOrderingEnabled}
          country={country ?? null}
          isPro={isPro}
          alreadyPrinted={!!onboarding.page_qr_downloaded || !!onboarding.poster_downloaded}
          onDownloaded={() => {
            if (!onboarding.page_qr_downloaded) void onMarkOnboardingStep({ page_qr_downloaded: true });
            logMerchantActivity('poster_downloaded', { size: 'setup' });
          }}
          onClose={tourClose}
        />
      )}
      {showSignupPreview && <SignupPreview onClose={() => setShowSignupPreview(false)} />}
      {showUpgradeModal && (
        <UpgradeModal country={country ?? null} onClose={() => setShowUpgradeModal(false)} />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------
// Small subcomponents
// ---------------------------------------------------------------------

/** Branch or person on shift: plain text that opens a list. */
function HomePick({ icon: Icon, label, value, options, onChange }: {
  icon: LucideIcon; label: string; value: string; options: Array<[id: string, name: string]>; onChange: (id: string) => void;
}) {
  return (
    <label className="relative inline-flex items-center gap-1.5 min-h-[32px] max-w-full text-sm font-medium text-gray-600 hover:text-[#37352F]">
      <Icon className="w-4 h-4 shrink-0" />
      <span className="truncate">{(options.find(([id]) => id === value) ?? options[0])[1]}</span>
      <ChevronDown className="w-4 h-4 shrink-0" />
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 w-full opacity-0 cursor-pointer text-base">
        {options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select>
    </label>
  );
}

function MetricCard({ label, value, icon, color }: {
  label: string; value: number; icon: React.ReactNode; color: string;
}) {
  return (
    <div className="p-6 border notion-border rounded-lg bg-white shadow-sm flex items-start justify-between">
      <div>
        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">{label}</p>
        <h3 className="text-3xl font-serif-display font-semibold"><PopNumber value={value} /></h3>
      </div>
      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${color}`}>{icon}</div>
    </div>
  );
}

/**
 * Bucket activities into the last 7 days and show as bars.
 * Today is the rightmost bar.
 */
function ActivityBars({ activities }: { activities: ActivityItem[] }) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days: { label: string; count: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const day = new Date(today);
    day.setDate(today.getDate() - i);
    const next = new Date(day);
    next.setDate(day.getDate() + 1);
    const count = activities.filter(
      (a) => a.timestamp >= day && a.timestamp < next && a.type === 'STAMP',
    ).length;
    days.push({
      label: day.toLocaleDateString('en-US', { weekday: 'short' }).charAt(0),
      count,
    });
  }
  const maxCount = Math.max(1, ...days.map((d) => d.count));
  return (
    <div className="flex items-end justify-between h-48 w-full gap-2">
      {days.map((d, i) => (
        <div key={i} className="flex-1 flex flex-col items-center gap-2 group cursor-default">
          <div className="w-full bg-[#37352F] rounded-t-sm opacity-10 group-hover:opacity-100 transition-all relative"
            style={{ height: `${Math.max(4, (d.count / maxCount) * 100)}%` }}>
            <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-black text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition whitespace-nowrap">
              {d.count} stamps
            </div>
          </div>
          <span className="text-xs text-gray-400 font-medium">{d.label}</span>
        </div>
      ))}
    </div>
  );
}
