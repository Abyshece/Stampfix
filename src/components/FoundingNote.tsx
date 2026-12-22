import { useTranslation } from 'react-i18next';
import type { FoundingOffer } from '../lib/foundingOffer';

/** "48 spots left" as a blue pill. */
export function SpotsLeft({ offer }: { offer: FoundingOffer }) {
  const { t } = useTranslation();
  return (
    <span style={{ display: 'inline-block', padding: '3px 12px', borderRadius: 999, background: '#637BEC', color: '#FBFBFD', fontSize: 15, fontWeight: 700, lineHeight: 1.4, whiteSpace: 'nowrap' }}>
      {t('pricing.founding.left', { count: offer.left, defaultValue_one: 'Only {{count}} spot left', defaultValue_other: 'Only {{count}} spots left' })}
    </span>
  );
}

/** Under a founding price: how many spots are left, who it is for, and that the price stays. */
export function FoundingNote({ offer, className }: { offer: FoundingOffer; className?: string }) {
  const { t } = useTranslation();
  return (
    <div className={className}>
      <SpotsLeft offer={offer} />
      <p style={{ marginTop: 8 }}>
        <strong>{t('pricing.founding.first', { spots: offer.spots, defaultValue: 'For the first {{spots}} businesses.' })}</strong>{' '}
        {t('pricing.founding.keep', { defaultValue: 'You keep this price for as long as you stay on Pro.' })}
      </p>
    </div>
  );
}
