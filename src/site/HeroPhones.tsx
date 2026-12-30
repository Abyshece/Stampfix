import { lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { Holly, SantaHat } from '../components/ChristmasDecor';
import { lookThumb, type LookId } from '../pageLooks/looks';
import { StatusIcons } from './LockScreen';
import { PhoneScreen } from './PhoneScreen';

const LookPhone = lazy(() => import('./LookPhone'));

/** The hero's phones from left to right. The café in the middle is in Stampfix lime. */
const PHONES: { kind: string; look: LookId; name: string; photo: string; offer: string; about: string }[] = [
  { kind: 'florist', look: 'gardenparty', name: 'Flora Flowers', photo: 'bouquet', offer: 'a free bouquet', about: 'Seasonal bouquets, tied by hand.' },
  { kind: 'pizzeria', look: 'pizzabox', name: 'Stone Oven Pizza', photo: 'woman-pizza', offer: 'a free pizza', about: 'Neapolitan pizza from the wood-fired oven.' },
  { kind: 'cafe', look: 'bold', name: 'Koko Cafe', photo: 'croissant', offer: 'a free coffee', about: 'Specialty coffee, homemade cakes and a cosy spot to sit.' },
  { kind: 'nailStudio', look: 'jelly', name: 'Rosé Nail Studio', photo: 'women-team', offer: 'a free nail design', about: 'Manicures, gel and nail art in a calm studio.' },
  { kind: 'snackBar', look: 'drivein', name: 'Corner Burger', photo: 'friends-phone', offer: 'a free meal', about: 'Burgers, wraps and fries, ready in minutes.' },
];
const SHOW = ['card', 'menu', 'review', 'wifi', 'feedback', 'game', 'links'];

/** Five sample shops' Business pages, each in its own look, on a fan of phones. A picture only: nothing on it can be used. */
export function HeroPhones({ xmas }: { xmas: boolean }) {
  const { t } = useTranslation();
  return (
    <div className="h-fan" role="img" aria-label={t('site.home.altPhones', { defaultValue: 'Business pages of five different shops on phones' })}>
      {PHONES.map(({ kind, look, name, photo, offer, about }) => (
        <div key={kind} className="look-phone" inert>
          <PhoneScreen>
            <Suspense fallback={<img src={lookThumb(look)} alt="" className="ph-wait" />}>
              <LookPhone look={look} colours={look === 'bold' ? { bg: '#B7F535' } : undefined}
                shop={{ name, photo, offer: t(`site.build.${kind}.offer`, { defaultValue: offer }), about: t(`site.build.${kind}.about`, { defaultValue: about }), show: SHOW }} />
            </Suspense>
          </PhoneScreen>
          <span className="island" />
          <span className="h-status"><b>9:41</b><StatusIcons /></span>
          {xmas && kind === 'cafe' && <><SantaHat className="xmas-phone-hat" /><Holly className="xmas-holly" /></>}
        </div>
      ))}
    </div>
  );
}
