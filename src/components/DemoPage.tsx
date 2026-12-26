import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Gift, Loader2, Stamp, Store, Wallet } from 'lucide-react';
import {
  DEMO_PATH, getDemoPage, trackDemoView, normalizeDemo, demoToPage, demoToMenu, type PublicDemo, type DemoData,
} from '../lib/demoPages';
import { CATEGORY_DEMO_PATH, categoryDemo, currentDemo, trackDemoClick } from '../lib/categoryDemos';
import { menuMoney, type PublicMenu } from '../lib/ordering';
import { BusinessPageView, pageTheme, pageAccent } from './BusinessPage';
import { Shell, MenuView } from './OrderPage';
import { OrderBar } from './OrderBar';
import { Sheet } from './PageExtras';
import { AppleCard, GoogleCard } from './WalletLivePreview';

// A demo page: stampfix.app/<number>. The team builds it in Admin > Demo pages
// for a shop it is reaching out to. It is the real Business page, filled with
// that shop's photos, card and menu. Joining the card, collecting a stamp and
// ordering open sheets here instead of creating anything. Search engines are
// told to stay away; the page switches off after 60 days.
// stampfix.app/demo/<kind> is the same page for a sample shop of that kind
// (lib/categoryDemos), in the visitor's language, with the team's changes if any.

type Accent = { bg: string; ink: string };

export function DemoPage() {
  const { t, i18n } = useTranslation();
  const code = useMemo(() => DEMO_PATH.exec(window.location.pathname)?.[1] ?? '', []);
  const sample = useMemo(() => CATEGORY_DEMO_PATH.exec(window.location.pathname)?.[1] ?? null, []);
  const sampleLang = i18n.language?.startsWith('de') ? 'de' : 'en';
  const [demo, setDemo] = useState<PublicDemo | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'missing' | 'limited' | 'error'>('loading');
  const [retry, setRetry] = useState(0);
  const [joined, setJoined] = useState(false);
  const [stamps, setStamps] = useState(0);
  const [cardOpen, setCardOpen] = useState(false);
  const [stamped, setStamped] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  // Kept for this tab, so the order is still there after a refresh (as on a real page).
  const orderedKey = `sf_demo_ordered_${sample ?? code}`;
  const [ordered, setOrdered] = useState(() => { try { return sessionStorage.getItem(orderedKey) === '1'; } catch { return false; } });
  const markOrdered = () => { setOrdered(true); try { sessionStorage.setItem(orderedKey, '1'); } catch { /* until a refresh then */ } };
  const [orderOpen, setOrderOpen] = useState(false);
  /** The dish tapped in a story, in the order when the menu opens. */
  const [firstDish, setFirstDish] = useState<string | null>(null);
  const pageScroll = useRef(0);

  // Not for search engines.
  useEffect(() => {
    const m = document.createElement('meta');
    m.name = 'robots';
    m.content = 'noindex, nofollow';
    document.head.appendChild(m);
    return () => m.remove();
  }, []);

  useEffect(() => {
    if (!sample) return;
    let live = true;
    const show = (d: PublicDemo | null) => {
      if (!live) return;
      live = false; // the first answer stays
      setDemo(d);
      setState(d ? 'ready' : 'missing');
    };
    // The original when the database is slow or can't be reached: the page always opens.
    const original = () => show(categoryDemo(sample, sampleLang));
    const slow = window.setTimeout(original, 3000);
    currentDemo(sample, sampleLang).then(show, original);
    return () => { live = false; window.clearTimeout(slow); };
  }, [sample, sampleLang]);

  // Opened from an outreach email's pill: tell the team which shop looked (once per visit).
  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get('r');
    if (!sample || !ref || !/^[0-9a-f]{10}$/.test(ref)) return;
    const key = `sf_demo_click_${ref}_${sample}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
    } catch { /* counted once per page load then */ }
    void trackDemoClick(ref, sample).catch(() => { /* not counted */ });
  }, [sample]);

  useEffect(() => {
    if (sample) return;
    let live = true;
    setState('loading');
    getDemoPage(code)
      .then((d) => {
        if (!live) return;
        if (d === 'rate_limited') { setState('limited'); return; }
        if (!d) { setState('missing'); return; }
        // The shop's language (the switch at the bottom changes it).
        if (!i18n.language?.startsWith(d.lang)) void i18n.changeLanguage(d.lang);
        setDemo(d);
        setState('ready');
      })
      .catch(() => { if (live) setState('error'); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, retry]);

  useEffect(() => {
    if (demo) document.title = `${demo.business_name} | Stampfix`;
  }, [demo]);

  // One opening per visit (the team's own don't count).
  useEffect(() => {
    if (!demo || sample) return;
    const key = `sf_demo_opened_${demo.code}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
    } catch { /* counted once per page load then */ }
    void trackDemoView(demo.code).catch(() => { /* not counted */ });
  }, [demo]);

  // The phone's Back button closes the menu.
  useEffect(() => {
    const onPop = () => setMenuOpen(false);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  useEffect(() => {
    if (!menuOpen) window.scrollTo(0, pageScroll.current);
    else window.scrollTo(0, 0);
  }, [menuOpen]);

  const data: DemoData | null = useMemo(() => (demo ? normalizeDemo(demo.data) : null), [demo]);
  const page = useMemo(() => (demo && data ? demoToPage(demo.code, demo.business_name, data) : null), [demo, data]);
  const menu = useMemo(() => (demo && data ? demoToMenu(demo.code, demo.business_name, data) : null), [demo, data]);

  if (state === 'loading') {
    return <Centered><Loader2 className="w-6 h-6 animate-spin text-[#8A8178]" /></Centered>;
  }
  if (state === 'error' || state === 'limited') {
    return (
      <Centered>
        <p className="text-[#5B544D] max-w-xs mb-5">
          {state === 'limited'
            ? t('demo.limited', { defaultValue: 'Too many tries. Please wait a few minutes and try again.' })
            : t('cust.page.loadError', { defaultValue: "We couldn't load this page. Check your connection and try again." })}
        </p>
        <button onClick={() => setRetry((n) => n + 1)} className="rounded-xl px-5 py-3 font-semibold text-white bg-[#2F2A26]">
          {t('cust.page.tryAgain', { defaultValue: 'Try again' })}
        </button>
      </Centered>
    );
  }
  if (state === 'missing' || !demo || !data || !page) {
    return (
      <Centered>
        <Store className="w-8 h-8 text-[#B5ADA4] mb-3" />
        <h1 className="text-xl font-serif-display font-semibold mb-1">{t('demo.goneTitle', { defaultValue: 'This page is no longer available' })}</h1>
        <p className="text-[#5B544D] max-w-xs">
          {t('demo.goneText', { defaultValue: 'Would you like to see it again? Write to us at' })}{' '}
          <a href="mailto:hello@stampfix.app" className="font-semibold underline">hello@stampfix.app</a>
        </p>
        <a href="/" className="mt-6 text-sm font-semibold underline text-[#5B544D]">stampfix.app</a>
      </Centered>
    );
  }

  const theme = pageTheme(page.look?.background);
  const accent = pageAccent(page.look?.accentColor ?? page.primaryColor, theme.dark);

  if (menuOpen && menu) {
    return (
      <DemoMenu menu={menu} code={demo.code} firstDish={firstDish} ordered={ordered} onOrdered={markOrdered} onBack={() => {
        if ((window.history.state as { sfDemoMenu?: number } | null)?.sfDemoMenu) window.history.back();
        else setMenuOpen(false);
      }} />
    );
  }

  const openCard = (stamp: boolean) => {
    if (stamp) {
      setJoined(true);
      setStamps((n) => (n >= data.maxStamps ? 1 : n + 1));
    }
    setStamped(stamp);
    setCardOpen(true);
  };
  const openMenu = (dish: string | null = null) => {
    pageScroll.current = window.scrollY;
    setFirstDish(dish);
    // From a story, the menu takes the story's place in the history, so Back leads to the page.
    const state = { ...(window.history.state ?? {}), sfDemoMenu: 1 };
    try { if (dish) window.history.replaceState(state, ''); else window.history.pushState(state, ''); } catch { /* fine without */ }
    setMenuOpen(true);
  };

  return (
    <div className="min-h-screen" style={{ background: theme.bg }} data-demo-page={demo.code}>
      <BusinessPageView page={page} hasCard={joined}
        demo={{ join: () => openCard(false), stamp: () => openCard(true), order: () => openMenu(), addDish: openMenu }} />
      {ordered && <DemoOrderBar accent={accent} onOpen={() => setOrderOpen(true)} />}
      {orderOpen && <DemoOrderSent accent={accent} onClose={() => setOrderOpen(false)} />}
      {cardOpen && (
        <DemoCardSheet name={demo.business_name} data={data} accent={accent} joined={joined} stamps={stamps} stamped={stamped}
          onJoin={() => setJoined(true)} onStamp={() => { setStamped(false); setStamps((n) => Math.min(data.maxStamps, n + 1)); }}
          onRedeem={() => setStamps(0)} onClose={() => setCardOpen(false)} />
      )}
    </div>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center bg-[#FAF7F2] text-[#2F2A26]">
      {children}
    </div>
  );
}

/** The shop's stamp card as it looks in the wallet: join, collect stamps, get the reward. */
function DemoCardSheet({ name, data, accent, joined, stamps, stamped, onJoin, onStamp, onRedeem, onClose }: {
  name: string; data: DemoData; accent: Accent; joined: boolean; stamps: number; stamped: boolean;
  onJoin: () => void; onStamp: () => void; onRedeem: () => void; onClose: () => void;
}) {
  const { t } = useTranslation();
  const [wallet, setWallet] = useState<'apple' | 'google'>(() => (/android/i.test(navigator.userAgent) ? 'google' : 'apple'));
  const full = stamps >= data.maxStamps;
  const settings = {
    businessName: name, offerTitle: data.offerTitle, maxStamps: data.maxStamps, backgroundColor: data.cardColor,
    cardTextColor: data.cardTextColor, logoImage: data.logo, logoMode: data.logo ? 'custom' as const : 'none' as const, stamps,
  };
  const walletName = wallet === 'apple' ? 'Apple Wallet' : 'Google Wallet';
  const reward = data.offerTitle
    ? t('cust.page.reward', { count: data.maxStamps, reward: data.offerTitle, defaultValue: 'Collect {{count}} stamps, get {{reward}}' })
    : t('cust.page.rewardPlain', { defaultValue: 'Collect stamps and get a reward' });
  const tab = (w: 'apple' | 'google', label: string) => (
    <button type="button" onClick={() => setWallet(w)} aria-pressed={wallet === w} data-demo-wallet={w}
      className={`flex-1 rounded-lg py-1.5 text-sm font-semibold transition ${wallet === w ? 'bg-white shadow-sm text-[#2F2A26]' : 'text-[#8A8178]'}`}>
      {label}
    </button>
  );

  return (
    <Sheet label={t('demo.cardTitle', { name, defaultValue: '{{name}} stamp card' })} onClose={onClose} testId="demo-card">
      <h2 className="text-xl font-semibold pr-10 break-words">{t('demo.cardTitle', { name, defaultValue: '{{name}} stamp card' })}</h2>
      <p className="text-sm text-[#5B544D] mt-1">{reward}</p>

      <div className="mt-4 flex gap-1 rounded-xl bg-[#F4F1EC] p-1">{tab('apple', 'Apple Wallet')}{tab('google', 'Google Wallet')}</div>
      <div className="mt-4 flex justify-center [&>div>div:last-child]:hidden" data-demo-card={wallet} data-demo-stamps={stamps}>
        {wallet === 'apple' ? <AppleCard s={settings} /> : <GoogleCard s={settings} />}
      </div>

      <div className="mt-5 space-y-3">
        {!joined ? (
          <>
            <button type="button" onClick={onJoin} data-demo-add
              className="w-full flex items-center justify-center gap-2 rounded-xl py-3.5 font-semibold bg-black text-white">
              <Wallet className="w-5 h-5" />{t('demo.addTo', { wallet: walletName, defaultValue: 'Add to {{wallet}}' })}
            </button>
            <p className="text-xs text-center text-[#8A8178]">{t('cust.page.noApp', { defaultValue: 'No app needed. It goes in Apple or Google Wallet.' })}</p>
          </>
        ) : full ? (
          <div className="rounded-2xl p-4 text-center" style={{ background: `${accent.bg}14` }} data-demo-reward>
            <Gift className="w-7 h-7 mx-auto" style={{ color: accent.bg === '#F4F1EC' ? '#2F2A26' : accent.bg }} />
            <p className="font-semibold mt-2">{t('demo.rewardReady', { defaultValue: 'Reward unlocked!' })}</p>
            {data.offerTitle && <p className="text-sm text-[#5B544D] mt-0.5 break-words">{data.offerTitle}</p>}
            <button type="button" onClick={onRedeem} data-demo-redeem
              className="mt-3 w-full rounded-xl py-3 font-semibold" style={{ background: accent.bg, color: accent.ink }}>
              {t('demo.redeem', { defaultValue: 'Redeem and start again' })}
            </button>
          </div>
        ) : (
          <>
            {stamped && (
              <p className="flex items-center justify-center gap-1.5 text-sm font-semibold text-green-700" data-demo-stamped>
                <Check className="w-4 h-4" />{t('demo.stamped', { defaultValue: 'Stamp collected' })}
              </p>
            )}
            <p className="text-sm text-center text-[#5B544D]" data-demo-added>
              {t('demo.addedNote', { wallet: walletName, defaultValue: 'On the live page, the card now goes into {{wallet}}. Try collecting stamps:' })}
            </p>
            <button type="button" onClick={onStamp} data-demo-stamp
              className="w-full flex items-center justify-center gap-2 rounded-xl py-3.5 font-semibold" style={{ background: accent.bg, color: accent.ink }}>
              <Stamp className="w-5 h-5" />{t('cust.page.collectStamp', { defaultValue: 'Collect a stamp' })}
            </button>
          </>
        )}
      </div>
    </Sheet>
  );
}

const NO_DEAL = { coupon: null, discount: 0, short: 0 };

/** What the guest sees after ordering on a demo. */
function DemoOrderSent({ accent, onClose }: { accent: Accent; onClose: () => void }) {
  const { t } = useTranslation();
  return (
    <Sheet label={t('order.yourOrder', { defaultValue: 'Your order' })} onClose={onClose} testId="demo-order">
      <div className="text-center py-4" data-demo-order-sent>
        <span className="mx-auto w-14 h-14 rounded-full flex items-center justify-center mb-4" style={{ background: accent.bg, color: accent.ink }}><Check className="w-7 h-7" /></span>
        <h2 className="text-xl font-semibold mb-1">{t('demo.orderSent', { defaultValue: 'Order sent!' })}</h2>
        <p className="text-sm text-[#5B544D]">{t('demo.orderSentSub', { defaultValue: 'On the live page, the order goes straight to the Orders screen at the counter, and the guest sees when it is ready.' })}</p>
        <button type="button" onClick={onClose} className="mt-6 w-full rounded-xl py-3.5 font-semibold" style={{ background: accent.bg, color: accent.ink }}>
          {t('cust.page.done', { defaultValue: 'Done' })}
        </button>
      </div>
    </Sheet>
  );
}

function DemoOrderBar({ accent, onOpen }: { accent: Accent; onOpen: () => void }) {
  const { t } = useTranslation();
  return <OrderBar number={1} status={t('order.stReceived', { defaultValue: 'Received' })} accent={accent} href="#"
    onClick={(e) => { e.preventDefault(); onOpen(); }} />;
}

/** The real menu page, filled with the demo's menu. Sending an order only shows what happens next. */
function DemoMenu({ menu, code, firstDish, ordered, onOrdered, onBack }: {
  menu: PublicMenu; code: string; firstDish: string | null; ordered: boolean; onOrdered: () => void; onBack: () => void;
}) {
  const { t, i18n } = useTranslation();
  const [cart, setCart] = useState<Record<string, number>>(() => (firstDish ? { [firstDish]: 1 } : {}));
  useEffect(() => {
    if (firstDish) document.querySelector(`[data-menu-item="${firstDish}"]`)?.scrollIntoView({ block: 'center' });
  }, [firstDish]);
  const [checkout, setCheckout] = useState(false);
  const [sent, setSent] = useState(false);
  const theme = pageTheme(menu.page?.look?.background);
  const accent = pageAccent(menu.page?.look?.accentColor ?? menu.primaryColor, theme.dark);
  const lang = i18n.language?.startsWith('de') ? 'de' : 'en';
  const money = menuMoney(menu.country, i18n.language);
  const setQty = (id: string, q: number) => setCart((c) => ({ ...c, [id]: Math.max(0, Math.min(20, q)) }));
  const byId = new Map(menu.items.map((i) => [i.id, i]));
  const lines = Object.entries(cart).filter(([id, q]) => q > 0 && byId.has(id));
  const total = lines.reduce((n, [id, q]) => n + byId.get(id)!.price * q, 0);
  const close = () => {
    setCheckout(false);
    if (sent) { setSent(false); setCart({}); }
  };

  return (
    <div onClickCapture={(e) => { if ((e.target as HTMLElement).closest('[data-order-back]')) { e.preventDefault(); onBack(); } }} data-demo-menu={code}>
      <Shell menu={menu} table={null} lang={lang} onLang={(l) => void i18n.changeLanguage(l)} theme={theme} accent={accent} backHref={`/${code}`}>
        <MenuView menu={menu} cart={cart} money={money} accent={accent} dark={theme.dark} banner={null} deal={NO_DEAL} couponLabel={() => ''}
          onCoupon={() => { /* no coupons on demos */ }} onQty={setQty} onOpenCart={() => setCheckout(true)} sheetOpen={checkout} total={total} priceList={!menu.open} />
      </Shell>
      {ordered && lines.length === 0 && !checkout && <DemoOrderBar accent={accent} onOpen={() => { setSent(true); setCheckout(true); }} />}
      {checkout && sent && <DemoOrderSent accent={accent} onClose={close} />}
      {checkout && !sent && (
        <Sheet label={t('order.yourOrder', { defaultValue: 'Your order' })} onClose={close} testId="demo-order">
          <h2 className="text-xl font-semibold pr-10">{t('order.yourOrder', { defaultValue: 'Your order' })}</h2>
          <ul className="mt-4 divide-y divide-black/5">
            {lines.map(([id, q]) => {
              const it = byId.get(id)!;
              return (
                <li key={id} className="flex items-start justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0 break-words"><span className="font-semibold tabular-nums">{q}×</span> {it.name}</span>
                  <span className="shrink-0 tabular-nums">{money(it.price * q)}</span>
                </li>
              );
            })}
          </ul>
          <div className="mt-2 pt-3 border-t border-black/10 flex justify-between font-semibold">
            <span>{t('order.total', { defaultValue: 'Total' })}</span><span className="tabular-nums">{money(total)}</span>
          </div>
          <button type="button" onClick={() => { setSent(true); onOrdered(); }} disabled={lines.length === 0} data-demo-send
            className="mt-5 w-full rounded-xl py-3.5 font-semibold disabled:opacity-40" style={{ background: accent.bg, color: accent.ink }}>
            {t('order.send', { defaultValue: 'Send order' })}
          </button>
          <p className="text-xs text-center text-[#8A8178] mt-3">{t('order.payAtCounter', { defaultValue: 'You pay at the counter, as usual.' })}</p>
        </Sheet>
      )}
    </div>
  );
}
