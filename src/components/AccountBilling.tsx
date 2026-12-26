import { PRO_FEATURES } from '../lib/pricing';
import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import type { MerchantBilling, UserCard } from '../types';
import { FREE_TIER_CARD_LIMIT } from '../types';
import { ProPoints, UpgradeModal } from './UpgradeModal';
import { openBillingPortal } from '../services/billing';
import { useTranslation } from 'react-i18next';

import { foundingPrice, proPrice } from '../lib/pricing';
import { useFoundingOffer } from '../lib/foundingOffer';
import { EasyMore, bigDark } from './easyUi';

interface AccountBillingProps {
  billing: MerchantBilling;
  country?: 'DE' | 'CA' | null;
  cards: UserCard[];
}

/** Plan and payment: which plan, and the one button that matters. */
export function AccountBilling({ billing, country, cards }: AccountBillingProps) {
  const { t, i18n } = useTranslation();
  const offer = useFoundingOffer();
  const [showModal, setShowModal] = useState(false);
  const [portalLoading, setPortalLoading] = useState(false);
  const [portalError, setPortalError] = useState<string | null>(null);

  const handleOpenPortal = async () => {
    setPortalError(null);
    setPortalLoading(true);
    try {
      await openBillingPortal();
      // openBillingPortal does window.location.href = ..., so this
      // function never returns in the success case.
    } catch (e) {
      setPortalError(e instanceof Error ? e.message : t('dash.billing.errPortal', { defaultValue: 'Could not open billing portal' }));
    } finally {
      setPortalLoading(false);
    }
  };

  const isPro = billing.plan === 'pro';
  const used = cards.length;
  const pct = Math.min(100, (used / FREE_TIER_CARD_LIMIT) * 100);
  const price = (offer ? foundingPrice(country) : proPrice(country)).perMonth;

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border notion-border bg-white p-5" data-plan={billing.plan}>
        <p className="text-sm text-gray-600">{t('dash.plan.now', { defaultValue: 'You have' })}</p>
        <p className="text-2xl font-semibold">{isPro ? 'Pro' : t('dash.billing.free', { defaultValue: 'Free' })}</p>
        {isPro && billing.planStartedAt && <p className="mt-1 text-sm text-gray-600">{t('dash.plan.since', { date: billing.planStartedAt.toLocaleDateString(i18n.language), defaultValue: 'Since {{date}}' })}</p>}
        {!isPro && <>
          <p className="mt-3 text-[15px]">{t('dash.plan.used', { n: used, max: FREE_TIER_CARD_LIMIT, defaultValue: '{{n}} of {{max}} free customers' })}</p>
          <div className="mt-2 h-2 rounded-full bg-[#F1F1EF] overflow-hidden"><div className={`h-full ${pct >= 100 ? 'bg-red-500' : 'bg-green-600'}`} style={{ width: `${pct}%` }} /></div>
          {pct >= 100 && <p className="mt-2 text-sm leading-snug text-red-700">{t('dash.plan.full', { defaultValue: 'Full. New customers can’t join until you get Pro.' })}</p>}
        </>}
      </div>
      {isPro ? (
        <div>
          <button type="button" onClick={handleOpenPortal} disabled={portalLoading} data-portal className={bigDark}>{portalLoading && <Loader2 className="w-5 h-5 animate-spin" />}{t('dash.plan.manage', { defaultValue: 'Bills and card' })}</button>
          <p className="mt-2 text-sm leading-snug text-gray-600">{t('dash.plan.manageText', { defaultValue: 'See your bills, change your card, or cancel.' })}</p>
          {portalError && <p className="mt-2 text-sm text-red-600">{portalError}</p>}
        </div>
      ) : <>
        <button type="button" onClick={() => setShowModal(true)} data-get-pro className={bigDark}>{t('dash.plan.get', { price, defaultValue: 'Get Pro, {{price}}' })}</button>
        <ProPoints />
        <EasyMore label={t('dash.plan.all', { defaultValue: 'Everything in Pro' })}>
          <ul className="space-y-2 text-sm">{PRO_FEATURES.map((feat, i) => <li key={feat}>{t(`dash.billing.feat${i}`, { defaultValue: feat })}</li>)}</ul>
        </EasyMore>
      </>}
      {showModal && <UpgradeModal country={country ?? null} onClose={() => setShowModal(false)} />}
    </div>
  );
}
