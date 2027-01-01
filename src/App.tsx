import { useEffect, useState, lazy, Suspense } from 'react';
import { NotFound } from './components/NotFound';
import { useAuth, signOut } from './lib/auth';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import { LandingPage } from './components/LandingPage';
import { HomePage } from './site/HomePage';
import { TryDemoPage } from './site/TryDemoPage';
import { NEW_SITE } from './site/siteDesign';
import { PlainFrame } from './site/PageFrames';
const MerchantApp = lazy(() => import('./components/MerchantApp').then((m) => ({ default: m.MerchantApp })));
import { CustomerApp } from './components/CustomerApp';
import { EmailConfirmed } from './components/EmailConfirmed';
import { PrivacyPolicy } from './components/legal/PrivacyPolicy';
import { TermsOfService } from './components/legal/TermsOfService';
import { CardholderTerms } from './components/legal/CardholderTerms';
import { Countries } from './components/legal/Countries';
import { DataProcessingAgreement } from './components/legal/DataProcessingAgreement';
import { Impressum } from './components/legal/Impressum';
import { Subprocessors } from './components/legal/Subprocessors';
import { IndiaPrivacy } from './components/legal/IndiaPrivacy';
import { CardholderPrivacy } from './components/legal/CardholderPrivacy';
import { CookiePolicy } from './components/legal/CookiePolicy';
import { AccessibilityStatement } from './components/legal/AccessibilityStatement';
import { Unsubscribe } from './components/Unsubscribe';
import { StopEmails } from './components/StopEmails';
import { Faq } from './components/Faq';
import { AppleWalletGuide } from './components/AppleWalletGuide';
const AboutPage = lazy(() => import('./components/marketing/AboutPage').then((m) => ({ default: m.AboutPage })));
const FeaturesPage = lazy(() => import('./components/marketing/FeaturesPage').then((m) => ({ default: m.FeaturesPage })));
const PricingPage = lazy(() => import('./components/marketing/PricingPage').then((m) => ({ default: m.PricingPage })));
const DealsPage = lazy(() => import('./components/marketing/DealsPage').then((m) => ({ default: m.DealsPage })));
const StampPage = lazy(() => import('./components/StampPage').then((m) => ({ default: m.StampPage })));
const UseCasesPage = lazy(() => import('./components/marketing/UseCasesPage').then((m) => ({ default: m.UseCasesPage })));
const BlogPage = lazy(() => import('./components/marketing/BlogPage').then((m) => ({ default: m.BlogPage })));
const PartnersPage = lazy(() => import('./site/PartnersPage').then((m) => ({ default: m.PartnersPage })));
const CreatorRewardsPage = lazy(() => import('./site/CreatorRewardsPage').then((m) => ({ default: m.CreatorRewardsPage })));
const ComparePage = lazy(() => import('./site/ComparePage').then((m) => ({ default: m.ComparePage })));
const ProductPage = lazy(() => import('./site/ProductPage').then((m) => ({ default: m.ProductPage })));
const PaybackCalculatorPage = lazy(() => import('./components/marketing/PaybackCalculatorPage').then((m) => ({ default: m.PaybackCalculatorPage })));
const CardRecovery = lazy(() => import('./components/CardRecovery').then((m) => ({ default: m.CardRecovery })));
const OrderPage = lazy(() => import('./components/OrderPage').then((m) => ({ default: m.OrderPage })));
const BusinessPage = lazy(() => import('./components/BusinessPage').then((m) => ({ default: m.BusinessPage })));
const DemoPage = lazy(() => import('./components/DemoPage').then((m) => ({ default: m.DemoPage })));
import { MyCardPage } from './components/MyCardPage';
const AdminPanel = lazy(() => import('./components/AdminPanel').then((m) => ({ default: m.AdminPanel })));
import { BrandLoading } from './components/BrandLoading';
import { captureReferralFromUrl } from './lib/referrals';
import { capturePartnerFromUrl } from './lib/partners';
import { PRODUCTS } from './site/products';
import { isGoogleUser, readGoogleIntent, clearGoogleIntent } from './lib/googleAuth';

// A shop's invite link (stampfix.app/r/CODE or ?ref=CODE): remember the code
// and open the sign-up form. Runs once, before App reads the address bar.
captureReferralFromUrl();
// A partner's link (stampfix.app/p/CODE or ?partner=CODE): remember the code for the sign-up.
capturePartnerFromUrl();

// Came from the "Set up my page" button of an outreach email (?r= is that email's
// click code): count it like a demo pill, so Admin > Outreach shows the shop clicked it.
{
  const p = new URLSearchParams(window.location.search);
  const ref = p.get('r');
  if (p.get('signup') === '1' && ref && /^[0-9a-f]{10}$/.test(ref)) {
    try {
      if (!sessionStorage.getItem(`sf_signup_click_${ref}`)) {
        sessionStorage.setItem(`sf_signup_click_${ref}`, '1');
        supabase.rpc('track_demo_click', { p_ref: ref, p_page: 'signup' }).then(() => {}, () => {});
      }
    } catch { /* not counted */ }
  }
}

/**
 * Top-level routing.
 *
 * View precedence (first match wins):
 *  1. ?confirmed=1 in URL   -> EmailConfirmed success page (post email-verify)
 *  2. ?campaign=<id> in URL -> CustomerApp (customer signup/wallet)
 *  3. view === 'merchant'   -> MerchantApp (signup form or dashboard)
 *  4. otherwise             -> LandingPage
 */
type View = 'landing' | 'merchant';

/**
 * Admin > Website insights shows public pages in a frame for its heatmap
 * (?heatmap=1). Show them as a signed-out visitor sees them, not the signed-in
 * owner's dashboard.
 */
const HEATMAP_PREVIEW = new URLSearchParams(window.location.search).get('heatmap') === '1' && window.top !== window;

/** Merchant dashboard pages that open the merchant flow on a deep link / refresh. */
const MERCHANT_PATHS = ['/scan', '/orders', '/business-page', '/addons', '/customers', '/activity', '/insights', '/campaigns', '/offers', '/my-deals', '/payback', '/staff', '/preview-card', '/settings', '/promote', '/help', '/guide', '/numbers', '/more'];

const DEFAULT_TITLE = 'Stampfix | All-in-one Marketing and Retention for Local Businesses';
const PAGE_TITLES: Record<string, string> = {
  '/pricing': 'Pricing | Stampfix',
  '/features': 'Features | Stampfix',
  '/deals': 'Deals from local businesses | Stampfix',
  '/about': 'About | Stampfix',
  '/use-cases': 'Use cases | Stampfix',
  '/faq': 'FAQ | Stampfix',
  '/wallet-guide': 'Apple & Google Wallet guide | Stampfix',
  '/savings': 'Savings calculator | Stampfix',
  '/compare/paper-punch-cards': 'Stampfix vs paper punch cards | Stampfix',
  '/compare/loopy-loyalty': 'Stampfix vs Loopy Loyalty | Stampfix',
  '/compare/boomerangme': 'Stampfix vs Boomerangme | Stampfix',
  '/compare/candour': 'Stampfix vs Candour | Stampfix',
  '/products/stamp-cards': 'Digital stamp cards in Apple and Google Wallet | Stampfix',
  '/products/campaigns': 'Campaigns: messages on your customers’ lock screen | Stampfix',
  '/products/business-page': 'Business page: your shop behind one QR code | Stampfix',
  '/products/deals': 'Deals: offers that new customers can find | Stampfix',
  '/products/insights': 'Insights: see who comes back | Stampfix',
  '/products/table-ordering': 'Table ordering with a QR code | Stampfix',
  '/creator-rewards': 'Creator rewards: get paid for videos about Stampfix | Stampfix',
  '/partners': 'Partner program: earn 30% for every shop you bring | Stampfix',
  '/find-card': 'Find my card | Stampfix',
  '/privacy': 'Privacy policy | Stampfix',
  '/terms': 'Terms of service | Stampfix',
  '/cardholder-terms': 'Cardholder terms | Stampfix',
  '/countries': 'Where Stampfix is available | Stampfix',
  '/impressum': 'Impressum | Stampfix',
  '/dpa': 'Data processing agreement | Stampfix',
  '/subprocessors': 'Sub-processors | Stampfix',
  '/cardholder-privacy': 'Cardholder privacy | Stampfix',
  '/india-privacy': 'Your data in India | Stampfix',
  '/cookies': 'Cookie policy | Stampfix',
  '/accessibility': 'Accessibility | Stampfix',
};

export default function App() {
  const { user: signedInUser, loading: authLoading } = useAuth();
  const user = HEATMAP_PREVIEW ? null : signedInUser;
  const [campaignFromUrl, setCampaignFromUrl] = useState<string | null>(null);
  const [locationFromUrl, setLocationFromUrl] = useState<string | null>(null);
  const [showConfirmed, setShowConfirmed] = useState(false);
  const [showUpgraded, setShowUpgraded] = useState(false);
  const [cameFromConfirmation, setCameFromConfirmation] = useState(false);
  const [view, setView] = useState<View>(() => {
    const p = new URLSearchParams(window.location.search);
    if (p.get('signup') === '1') return 'merchant';
    const path = window.location.pathname;
    return MERCHANT_PATHS.some((mp) => path === mp || path.startsWith(mp + '/')) ? 'merchant' : 'landing';
  });
  const [enterOnLogin] = useState<boolean>(
    () => new URLSearchParams(window.location.search).get('login') === '1',
  );
  // Bumped to force a re-render on in-app navigations where the view state
  // doesn't change (e.g. leaving /admin while already on 'merchant').
  const [, setNavTick] = useState(0);

  // Read URL params once on mount.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('confirmed') === '1') {
      setShowConfirmed(true);
      return; // don't also process ?campaign on the same load
    }
    if (params.get('upgraded') === '1') {
      setShowUpgraded(true);
      // Clean the URL so refresh doesn't re-trigger the toast.
      window.history.replaceState({}, '', window.location.pathname);
      // Auto-dismiss the toast after 6 seconds.
      const t = setTimeout(() => setShowUpgraded(false), 6000);
      return () => clearTimeout(t);
    }
    if (params.get('signup') === '1' || params.get('login') === '1') {
      // Keep the #hash: coming back from Google it carries the sign-in.
      window.history.replaceState({}, '', window.location.pathname + window.location.hash);
      return;
    }
    const campaign = params.get('campaign');
    if (campaign) setCampaignFromUrl(campaign);
    const location = params.get('location');
    if (location) setLocationFromUrl(location);
  }, []);

  // If the user signs in, drop them on the merchant view — UNLESS we're
  // showing the post-confirmation success page, which deliberately wants
  // the user to click "Sign in" themselves.
  //
  // Also guard against the "ghost session" case: an auth.users row that
  // no longer has a matching merchants row (e.g. account deleted by SQL).
  // We detect that, sign the orphan session out, and stay on landing so
  // the button correctly shows "Log in" instead of "Go to dashboard".
  const [orphanCheckDone, setOrphanCheckDone] = useState(false);
  // True only after we've confirmed the auth user has a real, non-deleted
  // merchants row. Customers (signed in via /my-card) and orphaned sessions
  // are both `false`. The "Go to dashboard" button gates on this flag so
  // a customer never sees an incorrect "Go to dashboard" CTA that would
  // dump them into the merchant signup flow.
  const [hasMerchantRow, setHasMerchantRow] = useState(false);
  useEffect(() => {
    if (!user) { setOrphanCheckDone(true); setHasMerchantRow(false); return; }

    // Customers must NOT go through the merchant orphan check. A customer
    // legitimately has no merchant row — that's expected, not an orphan.
    // Detect customers two ways: (1) they signed up with role='customer'
    // in their auth metadata, or (2) we're currently in the customer flow
    // (a ?campaign= URL or the /my-card page). In either case, skip
    // straight through without touching the merchants table or signing
    // them out.
    const meta = (user as { user_metadata?: Record<string, unknown> }).user_metadata ?? {};
    const isCustomerPage = Boolean(campaignFromUrl)
      || window.location.pathname === '/my-card' || window.location.pathname.startsWith('/v/');
    // Back from "Continue with Google" on the shop sign-up or log-in: a new
    // shop has no merchants row yet and finishes in "One last step".
    const googleMerchant = !isCustomerPage && isGoogleUser(user) && readGoogleIntent()?.kind === 'merchant';
    // A guest back from Google on the wrong page (Supabase sends unlisted return
    // addresses to the home page): take them back to the shop's join page.
    const intent = readGoogleIntent();
    if (!isCustomerPage && intent?.kind === 'customer' && isGoogleUser(user)) {
      const loc = intent.locationId ? `&location=${encodeURIComponent(intent.locationId)}` : '';
      window.location.replace(`/?campaign=${encodeURIComponent(intent.campaignId)}${loc}`);
      return;
    }
    const isCustomer = !googleMerchant && (meta.role === 'customer' || isCustomerPage);
    if (isCustomer) {
      setHasMerchantRow(false);
      setOrphanCheckDone(true);
      return;
    }

    (async () => {
      const { data } = await supabase
        .from('merchants')
        .select('id, status')
        .eq('id', user.id)
        .maybeSingle();

      if (data && data.status !== 'deleted') {
        // Healthy merchant row — proceed.
        if (googleMerchant) clearGoogleIntent();
        setHasMerchantRow(true);
        setOrphanCheckDone(true);
        return;
      }

      if (googleMerchant && !data) {
        setHasMerchantRow(false);
        setView('merchant');
        setOrphanCheckDone(true);
        return;
      }

      // No merchant row (or soft-deleted). Brand-new merchant signup whose
      // trigger silently failed → heal from auth metadata. (Customers were
      // already handled and returned above.)
      const isMerchantSignup = meta.role === 'merchant';

      if (isMerchantSignup && (!data || data.status !== 'deleted')) {
        const businessName = (typeof meta.business_name === 'string' && meta.business_name)
          || (typeof meta.full_name === 'string' && meta.full_name)
          || (typeof meta.name === 'string' && meta.name)
          || 'My business';
        const country = (typeof meta.country === 'string' ? meta.country : null);
        const { error: insertErr } = await supabase
          .from('merchants')
          .insert({
            id: user.id,
            email: user.email ?? '',
            business_name: businessName,
            country,
          });
        if (!insertErr) {
          setHasMerchantRow(true);
          setOrphanCheckDone(true);
          return;
        }
        console.warn('[orphan-check] failed to heal merchant row:', insertErr);
      }

      // Heal failed → sign out and return to landing.
      await supabase.auth.signOut();
      setHasMerchantRow(false);
      setView('landing');
      setOrphanCheckDone(true);
    })();
  }, [user, campaignFromUrl]);

  useEffect(() => {
    if (user && orphanCheckDone && hasMerchantRow && !showConfirmed) setView('merchant');
  }, [user, orphanCheckDone, hasMerchantRow, showConfirmed]);

  if (!isSupabaseConfigured) return <ConfigError />;

  // Static legal pages — public, no auth needed. Path-based (Vercel SPA
  // rewrites serve index.html for these, then we render the right page).
  const path = window.location.pathname;

  useEffect(() => {
    if (!path.startsWith('/blog') && !path.startsWith('/try/')) document.title = PAGE_TITLES[path] ?? DEFAULT_TITLE;
    let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!link) { link = document.createElement('link'); link.rel = 'canonical'; document.head.appendChild(link); }
    link.setAttribute('href', 'https://stampfix.app' + (path === '/' ? '/' : path));
  }, [path]);

  if (path === '/privacy') return <PrivacyPolicy />;
  if (path === '/terms') return <TermsOfService />;
  if (path === '/cardholder-terms') return <CardholderTerms />;
  if (path === '/countries') return <Countries />;
  if (path === '/dpa') return <DataProcessingAgreement />;
  if (path === '/impressum') return <Impressum />;
  if (path === '/subprocessors') return <Subprocessors />;
  if (path === '/cardholder-privacy') return <CardholderPrivacy />;
  if (path === '/india-privacy') return <IndiaPrivacy />;
  if (path === '/cookies') return <CookiePolicy />;
  if (path === '/accessibility') return <AccessibilityStatement />;
  if (path === '/unsubscribe') return NEW_SITE ? <PlainFrame><Unsubscribe /></PlainFrame> : <Unsubscribe />;
  if (path === '/stop-emails') return NEW_SITE ? <PlainFrame><StopEmails /></PlainFrame> : <StopEmails />;
  if (path === '/faq') return <Faq />;
  if (path === '/wallet-guide') return <AppleWalletGuide />;
  if (path === '/about') return <Suspense fallback={<BrandLoading />}><AboutPage /></Suspense>;
  if (path === '/features') return <Suspense fallback={<BrandLoading />}><FeaturesPage /></Suspense>;
  if (path === '/pricing') return <Suspense fallback={<BrandLoading />}><PricingPage /></Suspense>;
  if (path === '/deals') return <Suspense fallback={<BrandLoading />}><DealsPage /></Suspense>;
  if (path === '/stamp') return <Suspense fallback={<BrandLoading />}><StampPage /></Suspense>;
  if (path === '/use-cases') return <Suspense fallback={<BrandLoading />}><UseCasesPage /></Suspense>;
  if (path === '/blog' || path.startsWith('/blog/')) return <Suspense fallback={<BrandLoading />}><BlogPage /></Suspense>;
  if (['/compare/paper-punch-cards', '/compare/loopy-loyalty', '/compare/boomerangme', '/compare/candour'].includes(path)) return <Suspense fallback={<BrandLoading />}><ComparePage slug={path.slice('/compare/'.length)} /></Suspense>;
  const product = PRODUCTS.find((p) => path === `/products/${p.slug}`);
  if (product) return <Suspense fallback={<BrandLoading />}><ProductPage slug={product.slug} /></Suspense>;
  if (path === '/partners') return <Suspense fallback={<BrandLoading />}><PartnersPage /></Suspense>;
  if (path === '/creator-rewards') return <Suspense fallback={<BrandLoading />}><CreatorRewardsPage /></Suspense>;
  if (path === '/savings') return <Suspense fallback={<BrandLoading />}><PaybackCalculatorPage /></Suspense>;
  if (path === '/find-card') return <Suspense fallback={<BrandLoading />}>{NEW_SITE ? <PlainFrame><CardRecovery /></PlainFrame> : <CardRecovery />}</Suspense>;
  if (path.startsWith('/order/')) return <Suspense fallback={<BrandLoading />}><OrderPage /></Suspense>;
  // A shop's Business page (its one QR code): stampfix.app/v/<address>.
  if (path.startsWith('/v/') && path.length > 3) return <Suspense fallback={<BrandLoading />}><BusinessPage /></Suspense>;
  // A demo page from Admin > Demo pages: stampfix.app/4821 (same pattern as DEMO_PATH in lib/demoPages).
  if (/^\/[1-9][0-9]{3,5}\/?$/.test(path)) return <Suspense fallback={<BrandLoading />}><DemoPage /></Suspense>;
  // A sample demo page for a kind of shop: stampfix.app/demo/cafe (lib/categoryDemos).
  if (/^\/demo\/[a-z-]+\/?$/.test(path)) return <Suspense fallback={<BrandLoading />}><DemoPage /></Suspense>;
  // The same sample page in an iPhone, for computers: stampfix.app/try/cafe.
  const tryKind = /^\/try\/([a-z-]+)\/?$/.exec(path)?.[1];
  if (tryKind) return <TryDemoPage kind={tryKind} />;
  if (path === '/admin') return <Suspense fallback={<BrandLoading />}><AdminPanel onExit={() => { window.history.pushState({}, '', '/'); setView('merchant'); setNavTick((n) => n + 1); }} /></Suspense>;
  if (path === '/my-card') {
    return (
      <MyCardPage
        onExit={() => {
          window.history.replaceState({}, '', '/');
          // Re-render by reloading; cheaper than threading state for one nav.
          window.location.reload();
        }}
      />
    );
  }

  // 1) Post email-confirmation success screen.
  if (showConfirmed) {
    return (
      <EmailConfirmed
        onContinue={async () => {
          // The confirmation link auto-logs-in the user. Sign them out so
          // the "Sign in" button shows a real login form, matching the
          // chosen UX (confirmation is separate from signing in).
          try {
            await signOut();
          } catch {
            /* ignore */
          }
          // Clean the URL so a refresh doesn't re-trigger this screen.
          window.history.replaceState({}, '', window.location.pathname);
          setShowConfirmed(false);
          setCameFromConfirmation(true);
          setView('merchant'); // MerchantApp shows login form when signed out
        }}
      />
    );
  }

  // 2) Customer flow.
  if (campaignFromUrl) {
    return (
      <CustomerApp
        campaignId={campaignFromUrl}
        joinedLocationId={locationFromUrl}
        onExit={() => {
          setCampaignFromUrl(null);
          setLocationFromUrl(null);
          window.history.replaceState({}, '', window.location.pathname);
        }}
      />
    );
  }

  // Resolve auth (and, for a signed-in user, the merchant orphan check)
  // before choosing between the dashboard and the public landing page —
  // otherwise we flash Landing/signup for a beat before settling.
  if (authLoading || (user && !orphanCheckDone)) {
    return <BrandLoading />;
  }

  // A signed-in, healthy merchant is flipped to the dashboard by the effect
  // above, which runs on the next tick. Hold the loader through that tick so
  // the public Landing page doesn't flash for a frame before the dashboard.
  if (user && hasMerchantRow && !showConfirmed && view !== 'merchant') {
    return <BrandLoading />;
  }

  // 3) Merchant flow (login form if signed out, dashboard if signed in).
  if (view === 'merchant') {
    return (
      <>
        <Suspense fallback={<BrandLoading />}><MerchantApp onLogout={() => { window.history.pushState({}, '', '/'); setView('landing'); }} startOnLogin={cameFromConfirmation} /></Suspense>
        {showUpgraded && <UpgradeSuccessToast onClose={() => setShowUpgraded(false)} />}
      </>
    );
  }

  if (path !== '/' && !MERCHANT_PATHS.includes(path)) return NEW_SITE ? <PlainFrame><NotFound /></PlainFrame> : <NotFound />;

  // 4) Landing.
  return (
    <>
      {NEW_SITE ? (
        <HomePage
          isAuthenticated={Boolean(user) && hasMerchantRow}
          onEnterMerchantFlow={() => setView('merchant')}
          onResumeMerchant={() => setView('merchant')}
          autoOpenLoginChoice={enterOnLogin}
        />
      ) : (
        <LandingPage
          isAuthenticated={Boolean(user) && hasMerchantRow}
          onEnterMerchantFlow={() => setView('merchant')}
          onResumeMerchant={() => setView('merchant')}
          autoOpenLoginChoice={enterOnLogin}
        />
      )}
      {showUpgraded && <UpgradeSuccessToast onClose={() => setShowUpgraded(false)} />}
    </>
  );
}

/**
 * Small banner that flashes when Stripe redirects back after a
 * successful upgrade. Auto-dismisses; user can close early.
 */
function UpgradeSuccessToast({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed top-4 inset-x-4 sm:left-auto sm:right-4 sm:w-96 z-[100] animate-in slide-in-from-top duration-300">
      <div className="bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-200 rounded-lg p-4 shadow-xl flex items-start gap-3">
        <div className="text-2xl">🎉</div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-green-900">You're on Pro!</h3>
          <p className="text-sm text-green-800 mt-0.5">
            Unlimited customers unlocked. Your subscription is active.
          </p>
        </div>
        <button onClick={onClose} className="text-green-700/60 hover:text-green-900 p-1">
          ×
        </button>
      </div>
    </div>
  );
}

function ConfigError() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-white p-8 text-[#37352F]">
      <div className="max-w-md space-y-4 text-center">
        <div className="text-4xl">⚙️</div>
        <h1 className="text-2xl font-serif-display font-semibold">Configuration needed</h1>
        <p className="text-gray-500 text-sm leading-relaxed">
          The Supabase environment variables are not set. In the deployment
          settings, add <code className="text-xs">VITE_SUPABASE_URL</code> and{' '}
          <code className="text-xs">VITE_SUPABASE_ANON_KEY</code>, then redeploy
          without using the build cache.
        </p>
      </div>
    </div>
  );
}
