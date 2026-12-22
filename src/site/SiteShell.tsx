import { type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Instagram, Linkedin } from 'lucide-react';
import { LiveLogo } from './LiveLogo';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { MobileNav } from '../components/MobileNav';
import { PromoBannerBar } from '../components/PromoBannerBar';
import { christmasOn, Snowfall, StringLights, SantaHat } from '../components/ChristmasDecor';
import { reopenCookieBanner } from '../lib/cookieConsent';
import { useSiteInsightsPage } from '../lib/siteInsights';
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
  return (
    <>
      <PromoBannerBar />
      <div className="bar">
        {t('site.bar.a', { defaultValue: 'Free until you have your first 50 customers.' })}{' '}
        <b>{t('site.bar.b', { defaultValue: 'No app. No hardware. Just one QR code.' })}</b>
      </div>
    </>
  );
}

const NAV = [
  { href: '/features', key: 'nav.features', en: 'Features' },
  { href: '/pricing', key: 'nav.pricing', en: 'Pricing' },
  { href: '/use-cases', key: 'footer.useCases', en: 'Use cases' },
  { href: '/deals', key: 'nav.deals', en: 'Deals' },
  { href: '/about', key: 'nav.about', en: 'About' },
];

/** The top nav. */
export function SiteNav({ active, actions, xmas }: { active?: string; actions?: NavActions; xmas?: boolean }) {
  const { t } = useTranslation();
  const startText = t('nav.startFree', { defaultValue: 'Start free' });
  const start = <><span className="hide-s">{startText}</span><span className="show-s">{t('nav.startFreeShort', { defaultValue: 'Start free' })}</span></>;
  return (
    <nav className="top">
      <a className="logo" href="/" aria-label="Stampfix home">
        <span className="mark"><LiveLogo hat={xmas && <SantaHat className="xmas-hat" />} /></span><span className="word">stampfix</span>
      </a>
      <div className="links hide-s">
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
            {actions?.onLogin
              ? <button type="button" className="login hide-s" onClick={actions.onLogin}>{t('nav.login', { defaultValue: 'Log in' })}</button>
              : <a className="hide-s" href="/?login=1">{t('nav.login', { defaultValue: 'Log in' })}</a>}
            {actions?.onStart
              ? <button type="button" className="btn b-ink" onClick={actions.onStart}>{start}</button>
              : <a className="btn b-ink" href="/?signup=1">{start}</a>}
          </>
        )}
        <span className="show-s">
          <MobileNav
            links={[
              { href: '/find-card', label: t('nav.myCard', { defaultValue: 'My loyalty card' }) },
              { href: '/creator-rewards', label: t('nav.creatorRewardsMobile', { defaultValue: 'Creator rewards: up to €100' }) },
              { href: '/features', label: t('nav.features', { defaultValue: 'Features' }) },
              { href: '/pricing', label: t('nav.pricing', { defaultValue: 'Pricing' }) },
              { href: '/use-cases', label: t('footer.useCases', { defaultValue: 'Use cases' }) },
              { href: '/deals', label: t('nav.deals', { defaultValue: 'Deals' }) },
              { href: '/about', label: t('nav.about', { defaultValue: 'About' }) },
              { href: '/?login=1', label: t('nav.login', { defaultValue: 'Log in' }) },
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
          <Col title={t('footer.product', { defaultValue: 'Product' })} links={[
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
            ['/terms', t('footer.terms', { defaultValue: 'Terms' })],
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
