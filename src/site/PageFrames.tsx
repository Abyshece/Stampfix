import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { SiteShell } from './SiteShell';
import { GoogleOneTap } from '../components/GoogleOneTap';
import { SNOW_PAGES } from '../components/ChristmasDecor';

/** The colour band each marketing page opens with. */
const PAGE_BAND: Record<string, string> = {
  '/features': 'tomato', '/pricing': 'butter', '/use-cases': 'mint', '/deals': 'sky', '/about': 'plum',
  '/blog': 'pink', '/savings': 'teal',
};
const BAND_VAR: Record<string, string> = {
  tomato: 'var(--tomato)', butter: 'var(--butter)', mint: 'var(--mint)', sky: 'var(--sky)', plum: 'var(--plum)', pink: 'var(--pink)', teal: 'var(--teal)',
};
/** Light text where the band is dark. */
const DARK_BANDS = new Set(['plum', 'teal']);

/** Marketing pages (features, pricing, about...): their own content in the new frame and colours. */
export function MarketingFrame({ active, children }: { active?: string; children: ReactNode }) {
  const band = (active && PAGE_BAND[active]) || 'butter';
  return (
    <SiteShell active={active} band={band} button={band === 'butter' || band === 'mint' || band === 'sky' || band === 'pink' ? 'b-ink' : 'b-butter'}
      xmas={!!active && SNOW_PAGES.has(active)}>
      <GoogleOneTap />
      <div className={`sf-content${DARK_BANDS.has(band) ? ' sf-dark-hero' : ''}`} style={{ ['--page' as string]: BAND_VAR[band] }} data-sf-page={active}>
        {children}
      </div>
    </SiteShell>
  );
}

/** Legal, FAQ and help pages: the title on a colour band, then an easy reading column. */
export function LegalFrame({ title, lastUpdated, children }: { title: string; lastUpdated: string; children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <SiteShell band="butter" button="b-ink">
      <section className="band butter legal-hero">
        <div className="wrap">
          <h1 className="display h2" style={{ maxWidth: 1000 }}>{title}</h1>
          <p className="upd">{t('legal.updated', { defaultValue: 'Last updated:' })} {lastUpdated}</p>
        </div>
      </section>
      <main className="legal-main">
        <div className="legal-body">{children}</div>
      </main>
    </SiteShell>
  );
}

/** Find my card, page not found and the email unsubscribe pages: their own content in the new frame. */
export function PlainFrame({ band = 'butter', children }: { band?: string; children: ReactNode }) {
  return (
    <SiteShell band={band} button="b-ink" insightsPath={null}>
      <div className={`band ${band}`}><div className="sf-plain">{children}</div></div>
    </SiteShell>
  );
}
