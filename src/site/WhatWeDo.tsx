import { useTranslation } from 'react-i18next';
import { RevealText } from '../lib/motion';
import { LockScreen } from './LockScreen';
import { PRODUCTS } from './products';
import { WalletPhones } from './WalletPhones';

/** Each product's tile: its picture in public/products/{en,de} (stamp cards show two phones with the card in their wallet and campaigns a lock screen instead), colour, whether it starts free, and its pills. */
const TILES: Record<string, { img?: string; tone: 'ink' | 'lime' | 'blue'; pro?: boolean; pills: string[] }> = {
  stamps: { tone: 'ink', pills: ['Apple Wallet', 'Google Wallet'] },
  campaigns: { tone: 'lime', pills: ['Lock screen', 'Win-back offers'] },
  page: { img: 'page', tone: 'blue', pills: ['One QR code', 'Ready-made looks'] },
  deals: { img: 'deals-phone', tone: 'blue', pills: ['2 for 1', 'Happy hour'] },
  insights: { img: 'insights-phone', tone: 'ink', pro: true, pills: ['Your regulars', 'Busy days'] },
  ordering: { img: 'order-list', tone: 'lime', pills: ['A code per table', 'No commission'] },
};

/** Home page: what Stampfix does, one tile per product. On a phone the tiles swipe sideways. */
export function WhatWeDo() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language.startsWith('de') ? 'de' : 'en';
  return (
    <section className="band cream pad" id="what-we-do" data-home="what">
      <div className="wrap">
        <p className="kick">{t('site.what.kick', { defaultValue: 'What we do' })}</p>
        <h2 className="display h2 wd-h"><RevealText text={t('site.what.h2', { defaultValue: 'Six things we do brilliantly for your business.' })} /></h2>
        <p className="lead mt-s wd-sub">{t('site.what.sub', { defaultValue: 'They all work together, behind one QR code and one login.' })}</p>
        <div className="wd-tiles mt-l">
          {PRODUCTS.map(({ slug, key, name, line }, i) => {
            const { img, tone, pro, pills } = TILES[key];
            return (
              <a key={key} className={`wd-tile ${tone}`} href={`/products/${slug}`} data-what={key}>
                <span className="wd-top">
                  <i aria-hidden="true">0{i + 1}</i>
                  <span className="wd-plan">{pro ? t('site.what.pro', { defaultValue: 'Part of Pro' }) : t('site.what.free', { defaultValue: 'Free to start' })}</span>
                </span>
                <span className={`wd-shot ${key}`} aria-hidden="true">{img ? <img src={`/products/${lang}/${img}.webp`} alt="" loading="lazy" /> : key === 'stamps' ? <WalletPhones /> : <LockScreen />}</span>
                <h3 className="h4">{t(`products.${key}.name`, { defaultValue: name })}</h3>
                <p>{t(`products.${key}.line`, { defaultValue: line })}</p>
                <span className="wd-pills">{pills.map((p, n) => <span key={p}>{t(`site.what.${key}${n}`, { defaultValue: p })}</span>)}</span>
                <span className="btn sm wd-go">{t('site.what.more', { defaultValue: 'Learn more' })} <span className="arr" aria-hidden="true">→</span></span>
              </a>
            );
          })}
        </div>
        <div className="center mt-l"><a className="btn b-ink" href="/features">{t('site.what.all', { defaultValue: 'See everything Stampfix does' })} <span className="arr" aria-hidden="true">→</span></a></div>
      </div>
    </section>
  );
}
