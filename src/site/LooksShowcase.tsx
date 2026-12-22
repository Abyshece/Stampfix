import { lazy, Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PhoneScreen } from './PhoneScreen';
import { LOOK_IDS, LOOK_NAMES, lookThumb, type LookId } from '../pageLooks/looks';

// The live sample page (and the looks' styles) load only with this section.
const LookPhone = lazy(() => import('./LookPhone'));

// Ten looks on the home page; See all opens sign-up, where the shop gets every look.
const SHOWN: LookId[] = ['bold', 'crema', 'patisserie', 'napoli', 'izakaya', 'drivein', 'gelato', 'hyperbloom', 'salon', 'jelly'];

/** The home page's looks section: pick a look and see a sample café's Business page in it. */
export function LooksShowcase({ onSeeAll }: { onSeeAll: () => void }) {
  const { t } = useTranslation();
  const [look, setLook] = useState<LookId>('bold');
  const name = (id: LookId) => t(`dash.page.looks.${id}`, { defaultValue: LOOK_NAMES[id] });

  return (
    <section className="band cream pad" id="looks" data-home="looks">
      <div className="wrap looks">
        <div className="looks-copy">
          <h2 className="display h2">{t('site.looks.h2', { count: LOOK_IDS.length, defaultValue: '{{count}} looks for your Business page' })}</h2>
          <p className="lead mt-s">{t('site.looks.sub', { defaultValue: 'Pick a look and your whole page changes its colours, fonts and shapes. Your logo, photos, stamp card and buttons stay the same. Tap a look to try it on a sample café.' })}</p>
          <p className="looks-note mt-s">{t('site.looks.note', { count: LOOK_IDS.length, defaultValue: 'All {{count}} looks are included in Pro, with five of their own for every kind of shop.' })}</p>
        </div>
        <div className="looks-pick" role="radiogroup" aria-label={t('site.looks.pick', { defaultValue: 'Business page looks' })}>
          {SHOWN.map((id) => (
            <button key={id} type="button" role="radio" aria-checked={look === id} className={look === id ? 'on' : undefined}
              onClick={() => setLook(id)} data-home-look={id}>
              <span className="th"><img src={lookThumb(id)} alt="" loading="lazy" draggable={false} /></span>
              <span className="nm">{name(id)}</span>
            </button>
          ))}
          <button type="button" className="btn b-ink looks-all" onClick={onSeeAll} data-home-looks-all>
            {t('site.looks.all', { count: LOOK_IDS.length, defaultValue: 'See all {{count}} looks' })} <span className="arr" aria-hidden="true">→</span>
          </button>
        </div>
        <div className="looks-ph">
          <div className="look-phone">
            <PhoneScreen key={look} data-home-look-preview={look}>
              <Suspense fallback={<img src={lookThumb(look)} alt="" className="ph-wait" />}>
                <LookPhone look={look} />
              </Suspense>
            </PhoneScreen>
          </div>
          <p className="looks-now">{name(look)}</p>
        </div>
      </div>
    </section>
  );
}
