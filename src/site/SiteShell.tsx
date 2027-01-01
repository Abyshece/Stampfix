import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, ChevronDown, Instagram, Linkedin } from 'lucide-react';
import { LiveLogo } from './LiveLogo';
import { SpotsLeft } from '../components/FoundingNote';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { MobileNav } from '../components/MobileNav';
import { PromoBannerBar } from '../components/PromoBannerBar';
import { christmasOn, Snowfall, StringLights, SantaHat } from '../components/ChristmasDecor';
import { reopenCookieBanner } from '../lib/cookieConsent';
import { useFoundingOffer } from '../lib/foundingOffer';
import { useSiteInsightsPage } from '../lib/siteInsights';
import { PRODUCTS } from './products';
import './site.css';

export const BOOK_DEMO_URL = 'https://calendar.app.google/WCPgkaPjeoUbkQJq7';

/** The logo's three marks, in the text colour. */
export function Marks({ size = 14, gap = 6 }: { size?: number; gap?: number }) {
  return (
    <span style={{ display: 'inline-flex', gap, alignItems: 'center' }} aria-hidden="true">
      <i className="sq" style={{ ['--s' as string]: `${size}px` }} /><i className="ci" style={{ ['--s' as string]: `${size}px` }} /><i className="cr" style={{ ['--s' as string]: `${size}px` }} />
    </span>
  );
}

/** What the nav's buttons do. On the home page they open the log-in dialog and the sign-up flow in place;
 *  everywhere else they link back home, where both live. */
export interface NavActions {
  onLogin?: () => void;
  onStart?: () => void;
  /** Signed-in shop owner: the button goes to the dashboard instead. */
  onDashboard?: () => void;
}

export function SiteBar() {
  const { t } = useTranslation();
  const offer = useFoundingOffer();
  return (
    <>
      <PromoBannerBar />
      <div className={offer ? 'bar deal' : 'bar'}>
        {offer ? (
          <>
            {t('site.bar.founding', { spots: offer.spots, defaultValue: 'First {{spots}} businesses: Pro for CA$9.99 or €9.99 a month.' })}{' '}
            <SpotsLeft offer={offer} />
            <a href="/?signup=1">{t('site.bar.grab', { defaultValue: 'Grab the deal today' })} <span aria-hidden="true">→</span></a>
          </>
        ) : (
          <>
            {t('site.bar.a', { defaultValue: 'Free until you have your first 50 customers.' })}{' '}
            <b>{t('site.bar.b', { defaultValue: 'No app. No hardware. Just one QR code.' })}</b>
          </>
        )}
      </div>
    </>
  );
}

const NAV = [
  { href: '/pricing', key: 'nav.pricing', en: 'Pricing' },
  { href: '/use-cases', key: 'footer.useCases', en: 'Use cases' },
  { href: '/deals', key: 'nav.deals', en: 'Deals' },
];

/** "Our products" in the nav: opens on hover with a mouse, and on click, tap or Enter. */
function ProductsMenu({ active }: { active: boolean }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const hovered = useRef(false); // opened by hovering: the click that often follows must not close it
  const timer = useRef(0);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (box.current?.contains(document.activeElement)) box.current.querySelector('button')?.focus();
      setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', esc); };
  }, [open]);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <div
      ref={box}
      className="products"
      onPointerEnter={(e) => { if (e.pointerType !== 'mouse') return; clearTimeout(timer.current); if (!open) { hovered.current = true; setOpen(true); } }}
      onPointerLeave={(e) => { if (e.pointerType === 'mouse') timer.current = window.setTimeout(() => setOpen(false), 180); }}
      onBlur={(e) => { if (e.relatedTarget && !box.current?.contains(e.relatedTarget as Node)) setOpen(false); }}
    >
      <button type="button" className={active ? 'on' : ''} aria-expanded={open} onClick={() => { setOpen(hovered.current || !open); hovered.current = false; }}>
        {t('nav.products', { defaultValue: 'Our products' })} <ChevronDown size={16} aria-hidden="true" />
      </button>
      {open && (
        <div className="products-panel">
          {PRODUCTS.map((p) => (
            <a key={p.slug} href={`/products/${p.slug}`}>
              <i><p.icon size={20} aria-hidden="true" /></i>
              <span><b>{t(`products.${p.key}.name`, { defaultValue: p.name })}</b>{t(`products.${p.key}.line`, { defaultValue: p.line })}</span>
            </a>
          ))}
          <a className="all" href="/features">{t('nav.allFeatures', { defaultValue: 'See all features' })} <ArrowRight size={16} aria-hidden="true" /></a>
        </div>
      )}
    </div>
  );
}

/** The top nav. */
export function SiteNav({ active, actions, xmas }: { active?: string; actions?: NavActions; xmas?: boolean }) {
  const { t } = useTranslation();
  const start = t('nav.startFreeShort', { defaultValue: 'Start free' });
  const login = t('nav.login', { defaultValue: 'Log in' });
  return (
    <nav className="top">
      <a className="logo" href="/" aria-label="Stampfix home">
        <span className="mark"><LiveLogo hat={xmas && <SantaHat className="xmas-hat" />} /></span><span className="word">stampfix</span>
      </a>
      <div className="links nav-wide">
        <ProductsMenu active={active === '/products' || active === '/features'} />
        {NAV.map((l) => (
          <a key={l.href} href={l.href} className={active === l.href ? 'on' : ''}>{t(l.key, { defaultValue: l.en })}</a>
        ))}
        <a href="/creator-rewards" className={`cr-link${active === '/creator-rewards' ? ' on' : ''}`}>{t('nav.creators', { defaultValue: 'Creators' })} <em>{t('nav.creatorsPill', { defaultValue: '€100' })}</em></a>
      </div>
      <div className="right">
        <span className="sf-lang"><LanguageSwitcher compact /></span>
        {actions?.onDashboard ? (
          <button type="button" className="btn b-ink" onClick={actions.onDashboard}>{t('nav.dashboard', { defaultValue: 'Go to dashboard' })}</button>
        ) : (
          <>
            {/* Phones have room for one button: Log in, so nobody has to look for it in the menu. */}
            {actions?.onLogin
              ? <><button type="button" className="login hide-s" onClick={actions.onLogin}>{login}</button><button type="button" className="btn b-ink show-s" onClick={actions.onLogin}>{login}</button></>
              : <><a className="hide-s" href="/?login=1">{login}</a><a className="btn b-ink show-s" href="/?login=1">{login}</a></>}
            {actions?.onStart
              ? <button type="button" className="btn b-ink hide-s" onClick={actions.onStart}>{start}</button>
              : <a className="btn b-ink hide-s" href="/?signup=1">{start}</a>}
          </>
        )}
        <span className="nav-burger">
          <MobileNav
            hideFrom="min-[1201px]:hidden"
            links={[
              { href: '/find-card', label: t('nav.myCard', { defaultValue: 'My loyalty card' }) },
              ...PRODUCTS.map((p) => ({ href: `/products/${p.slug}`, label: t(`products.${p.key}.name`, { defaultValue: p.name }), group: t('nav.products', { defaultValue: 'Our products' }) })),
              { href: '/creator-rewards', label: t('nav.creatorRewardsMobile', { defaultValue: 'Creator rewards: up to €100' }) },
              { href: '/features', label: t('nav.features', { defaultValue: 'Features' }) },
              { href: '/pricing', label: t('nav.pricing', { defaultValue: 'Pricing' }) },
              { href: '/use-cases', label: t('footer.useCases', { defaultValue: 'Use cases' }) },
              { href: '/deals', label: t('nav.deals', { defaultValue: 'Deals' }) },
              { href: '/about', label: t('nav.about', { defaultValue: 'About' }) },
            ]}
          />
        </span>
      </div>
    </nav>
  );
}

function Col({ title, links }: { title: string; links: [string, string][] }) {
  return <div><h4>{title}</h4>{links.map(([href, label]) => <a key={href} href={href}>{label}</a>)}</div>;
}

/** Footer: the last call to action, then the site map. */
export function SiteFooter({ actions }: { actions?: NavActions }) {
  const { t } = useTranslation();
  const startLabel = <span className="mo-shimmer">{t('hero.startFree', { defaultValue: 'Launch your store for free' })}</span>;
  return (
    <footer className="site">
      <div className="wrap">
        <div className="pre">
          <div>
            <h2 className="display h3">
              {t('site.close.a', { defaultValue: 'One QR code.' })}<br />
              <span className="c-lime">{t('site.close.b', { defaultValue: 'Every reason to come back.' })}</span>
            </h2>
            <p className="lead mt-s" style={{ maxWidth: 620 }}>
              {t('landing.close.sub', { defaultValue: 'Set up your loyalty card and business page in a few minutes. Free to start, no card needed.' })}
            </p>
          </div>
          <div className="btns">
            {actions?.onStart
              ? <button type="button" className="btn b-lime" onClick={actions.onStart}>{startLabel}</button>
              : <a className="btn b-lime" href="/?signup=1">{startLabel}</a>}
            <a className="btn b-line" href={BOOK_DEMO_URL} target="_blank" rel="noopener noreferrer">{t('hero.bookDemo', { defaultValue: 'Book a demo' })}</a>
          </div>
        </div>
        <div className="foot">
          <div>
            <a className="logo" href="/"><LiveLogo />stampfix</a>
            <p className="tag">{t('footer.tagline', { defaultValue: 'The all-in-one marketing and retention platform for local businesses. Turn first-time customers into regulars.' })}</p>
            {actions?.onStart
              ? <button type="button" className="btn b-ink sm" onClick={actions.onStart}>{t('nav.startFree', { defaultValue: 'Start free' })}</button>
              : <a className="btn b-ink sm" href="/?signup=1">{t('nav.startFree', { defaultValue: 'Start free' })}</a>}
          </div>
          <Col title={t('nav.products', { defaultValue: 'Our products' })} links={PRODUCTS.map((p) => [`/products/${p.slug}`, t(`products.${p.key}.name`, { defaultValue: p.name })])} />
          <Col title={t('footer.explore', { defaultValue: 'Explore' })} links={[
            ['/features', t('nav.features', { defaultValue: 'Features' })],
            ['/deals', t('nav.deals', { defaultValue: 'Deals' })],
            ['/pricing', t('nav.pricing', { defaultValue: 'Pricing' })],
            ['/use-cases', t('footer.useCases', { defaultValue: 'Use cases' })],
            ['/savings', t('footer.payback', { defaultValue: 'Payback' })],
            ['/wallet-guide', t('footer.walletGuide', { defaultValue: 'Apple Wallet guide' })],
          ]} />
          <Col title={t('footer.support', { defaultValue: 'Support' })} links={[
            ['/faq', t('footer.faq', { defaultValue: 'FAQ' })],
            ['/find-card', t('footer.findCard', { defaultValue: 'Find my card' })],
            ['mailto:hello@stampfix.app', t('footer.contactUs', { defaultValue: 'Contact us' })],
          ]} />
          <Col title={t('footer.company', { defaultValue: 'Company' })} links={[
            ['/about', t('nav.about', { defaultValue: 'About' })],
            ['/blog', t('footer.blog', { defaultValue: 'Blog' })],
            ['/creator-rewards', t('nav.creatorRewards', { defaultValue: 'Creator rewards' })],
            ['/partners', t('footer.partners', { defaultValue: 'Partner program' })],
          ]} />
          <Col title={t('footer.compare', { defaultValue: 'Compare' })} links={[
            ['/compare/paper-punch-cards', t('footer.vsPaper', { defaultValue: 'vs paper punch cards' })],
            ['/compare/loopy-loyalty', t('footer.vsLoopy', { defaultValue: 'vs Loopy Loyalty' })],
            ['/compare/boomerangme', t('footer.vsBoomerangme', { defaultValue: 'vs Boomerangme' })],
            ['/compare/candour', t('footer.vsCandour', { defaultValue: 'vs Candour' })],
          ]} />
          <Col title={t('footer.legal', { defaultValue: 'Legal' })} links={[
            ['/privacy', t('footer.privacy', { defaultValue: 'Privacy' })],
            ['/cardholder-privacy', t('footer.cardholderPrivacy', { defaultValue: 'Cardholder Privacy' })],
            ['/india-privacy', t('footer.india', { defaultValue: 'India privacy' })],
            ['/terms', t('footer.terms', { defaultValue: 'Terms' })],
            ['/countries', t('footer.countries', { defaultValue: 'Available countries' })],
            ['/dpa', t('footer.dpa', { defaultValue: 'DPA' })],
            ['/impressum', t('footer.impressum', { defaultValue: 'Impressum' })],
            ['/cookies', t('footer.cookies', { defaultValue: 'Cookies' })],
            ['/accessibility', t('footer.accessibility', { defaultValue: 'Accessibility' })],
          ]} />
        </div>
        <div className="legal-line">
          <span>{t('footer.rights', { defaultValue: '© 2026 Stampfix' })}</span>
          <span className="soc">
            <a href="https://www.instagram.com/stampfix.app/" target="_blank" rel="noopener" aria-label="Instagram"><Instagram size={18} /></a>
            <a href="https://www.linkedin.com/company/feemoji-app/" target="_blank" rel="noopener" aria-label="LinkedIn"><Linkedin size={18} /></a>
          </span>
          <button type="button" onClick={reopenCookieBanner}>{t('footer.cookieSettings', { defaultValue: 'Cookie settings' })}</button>
        </div>
      </div>
    </footer>
  );
}

/** The frame around every page of the site: announcement bar, nav, the page, footer. */
export function SiteShell({ active, children, actions, insightsPath, xmas }: {
  active?: string; children: ReactNode; actions?: NavActions; insightsPath?: string | null;
  /** This page gets the Christmas snow, lights and Santa hat (only from 20 Nov to 6 Jan). */
  xmas?: boolean;
}) {
  useSiteInsightsPage(insightsPath);
  const festive = !!xmas && christmasOn();
  return (
    <div className="sf">
      {festive && <Snowfall />}
      <SiteBar />
      <div className="nav-row">
        <div className="wrap"><SiteNav active={active} actions={actions} xmas={festive} /></div>
        {festive && <div className="xmas-lights"><StringLights /></div>}
      </div>
      {children}
      <SiteFooter actions={actions} />
    </div>
  );
}
