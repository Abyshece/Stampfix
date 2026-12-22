import { useTranslation } from 'react-i18next';
import type { FoundingOffer } from '../lib/foundingOffer';

/** Under a founding price: who it is for, how many spots are left, and that the price stays. */
export function FoundingNote({ offer, className }: { offer: FoundingOffer; className?: string }) {
  const { t } = useTranslation();
  return (
    <p className={className}>
      <strong>{t('pricing.founding.first', { spots: offer.spots, defaultValue: 'For the first {{spots}} businesses.' })}{' '}
        {t('pricing.founding.left', { count: offer.left, defaultValue_one: '{{count}} spot left.', defaultValue_other: '{{count}} spots left.' })}</strong>{' '}
      {t('pricing.founding.keep', { defaultValue: 'You keep this price for as long as you stay on Pro.' })}
    </p>
  );
}
