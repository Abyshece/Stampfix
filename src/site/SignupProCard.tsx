import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react';
import { PRO_PLAN, foundingPrice, proMonthly, proYearly, YEARLY_ENABLED } from '../lib/pricing';
import { useFoundingOffer } from '../lib/foundingOffer';
import { FoundingNote } from '../components/FoundingNote';

/** The Pro plan beside the sign-up form. For information only: everyone starts on Free and upgrades
 *  in the dashboard. The country isn't known yet at this step, so both prices are shown. */
export function SignupProCard() {
  const { t } = useTranslation();
  const offer = useFoundingOffer();
  const price = (c: 'CA' | 'DE') => {
    const { symbol, amount } = proMonthly(c);
    if (offer) return <><s className="opacity-70 mr-1.5">{symbol}{amount}</s><strong className="text-lg">{foundingPrice(c).amount}</strong>{t('pricing.month', { defaultValue: '/month' })}</>;
    return <><strong className="text-lg">{symbol}{amount}</strong>{t('pricing.month', { defaultValue: '/month' })}</>;
  };
  return (
    <aside className="su-pro p-8 space-y-5 text-sm" data-signup-pro>
      <div>
        <h3 className="text-xl font-bold mb-2">{t('dash.signup.proTitle', { defaultValue: 'Start free, grow with Pro' })}</h3>
        <p className="leading-relaxed">{t('dash.signup.proSub', { defaultValue: 'Your store starts on the Free plan, with up to 50 customer cards. Upgrade to Pro from your dashboard whenever you are ready.' })}</p>
      </div>
      <ul className="space-y-2.5">
        {PRO_PLAN.slice(0, 6).map((f, i) => (
          <li key={f} className="flex items-start gap-2.5"><Check className="w-4 h-4 flex-shrink-0 mt-0.5" strokeWidth={3} aria-hidden="true" /><span>{t(`pricing.pro.${i}`, { defaultValue: f })}</span></li>
        ))}
      </ul>
      <dl className="space-y-1">
        <div className="flex items-baseline justify-between gap-4"><dt>{t('dash.signup.proCanada', { defaultValue: 'Pro in Canada' })}</dt><dd>{price('CA')}</dd></div>
        <div className="flex items-baseline justify-between gap-4"><dt>{t('dash.signup.proGermany', { defaultValue: 'Pro in all other countries' })}</dt><dd>{price('DE')}</dd></div>
      </dl>
      <p>{t('pricing.inclTax', { defaultValue: 'Prices include tax.' })}</p>
      {offer && <FoundingNote offer={offer} />}
      {YEARLY_ENABLED && !offer && <p>{t('dash.signup.proYearly', { pct: proYearly('CA').savePct, defaultValue: 'Or save {{pct}}% when you pay yearly. Cancel anytime.' })}</p>}
      <a href="/pricing" target="_blank" className="inline-block font-semibold underline underline-offset-4">{t('dash.signup.proAll', { defaultValue: 'See all plans' })}</a>
    </aside>
  );
}
