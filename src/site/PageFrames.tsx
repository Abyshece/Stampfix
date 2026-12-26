import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { SiteShell } from './SiteShell';
import { SNOW_PAGES } from '../components/ChristmasDecor';
import { GoogleOneTap } from '../components/GoogleOneTap';

/** Marketing pages (features, pricing, about...): their own content in the site frame. */
export function MarketingFrame({ active, children }: { active?: string; children: ReactNode }) {
  return (
    <SiteShell active={active} xmas={!!active && SNOW_PAGES.has(active)}>
      <GoogleOneTap />
      <div className="sf-content" data-sf-page={active}>
        {children}
      </div>
    </SiteShell>
  );
}

/** Legal, FAQ and help pages: the title, then an easy reading column. */
export function LegalFrame({ title, lastUpdated, children }: { title: string; lastUpdated: string; children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <SiteShell>
      <section className="band cream legal-hero">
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
export function PlainFrame({ children }: { children: ReactNode }) {
  return (
    <SiteShell insightsPath={null}>
      <div className="band cream"><div className="sf-plain">{children}</div></div>
    </SiteShell>
  );
}
