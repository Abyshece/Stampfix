import { X } from 'lucide-react';
import { FREE_TIER_CARD_LIMIT, FREE_TIER_WARNING_THRESHOLD } from '../types';

import { foundingPrice, proPrice } from '../lib/pricing';
import { useFoundingOffer } from '../lib/foundingOffer';
import { useTranslation } from 'react-i18next';
import { bigDark } from './easyUi';

interface UpgradeBannerProps {
  customerCount: number;
  /** Country drives the currency in the banner copy. */
  country?: 'DE' | 'CA' | null;
  /** Called when the merchant taps Upgrade. Parent decides what happens
   *  (open the upgrade page, start Stripe checkout, etc.) */
  onUpgrade: () => void;
  /** If set, shows a small "x" to dismiss the warning-state banner.
   *  At-limit banners cannot be dismissed — they reflect a real block. */
  onDismiss?: () => void;
}

/**
 * Smart upgrade banner. Three states:
 *
 *  - Hidden:  under FREE_TIER_WARNING_THRESHOLD (80% of the limit). Nothing shown.
 *  - Warning: from the threshold up to the limit. Friendly nudge, dismissible.
 *  - Blocked: at FREE_TIER_CARD_LIMIT or more. Hard block, can't be dismissed, explains
 *             that NEW signups are blocked but existing customers still
 *             get stamps as normal.
 *
 * Sits above the scanner card so it's visible the moment the merchant
 * opens the dashboard.
 */
export function UpgradeBanner({ customerCount, country, onUpgrade, onDismiss }: UpgradeBannerProps) {
  const { t } = useTranslation();
  const offer = useFoundingOffer();
  if (customerCount < FREE_TIER_WARNING_THRESHOLD) return null;
  const left = FREE_TIER_CARD_LIMIT - customerCount;
  const price = (offer ? foundingPrice(country) : proPrice(country)).perMonth;

  return (
    <div className={`rounded-2xl border px-4 py-3 flex items-center gap-4 ${left <= 0 ? 'border-red-200 bg-red-50' : 'notion-border bg-white'}`} data-upgrade-banner>
      <p className={`flex-1 min-w-0 text-[15px] leading-snug ${left <= 0 ? 'text-red-700' : ''}`}>
        {left <= 0 ? t('dash.plan.full', { defaultValue: 'Full. New customers can’t join until you get Pro.' })
          : t('dash.plan.left', { n: left, defaultValue: 'Room for {{n}} more free customers.' })}
      </p>
      <button type="button" onClick={onUpgrade} className={`${bigDark} !w-auto !min-h-[42px] shrink-0`}>{t('dash.plan.get', { price, defaultValue: 'Get Pro, {{price}}' })}</button>
      {onDismiss && <button type="button" onClick={onDismiss} aria-label={t('dash.upgradeBanner.dismiss', { defaultValue: 'Dismiss' })} className="shrink-0 p-1 text-gray-500 hover:text-[#373942]"><X className="w-5 h-5" /></button>}
    </div>
  );
}
