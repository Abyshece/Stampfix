import { useTranslation } from 'react-i18next';
import type { BillingInterval } from '../lib/pricing';

/** Monthly / Yearly switch with a "Save X%" badge on Yearly. */
export function BillingToggle({ value, onChange, savePct }: {
  value: BillingInterval;
  onChange: (v: BillingInterval) => void;
  savePct: number;
}) {
  const { t } = useTranslation();
  const btn = (v: BillingInterval) =>
    `px-4 py-1.5 rounded-md transition inline-flex items-center gap-2 ${value === v ? 'bg-[#37352F] text-white font-medium' : 'text-gray-600 hover:text-[#37352F]'}`;
  return (
    <div className="inline-flex rounded-lg border notion-border bg-white p-0.5 text-sm" role="group" aria-label={t('pricing.billing', { defaultValue: 'Billing period' })}>
      <button type="button" className={btn('month')} aria-pressed={value === 'month'} onClick={() => onChange('month')}>
        {t('pricing.monthly', { defaultValue: 'Monthly' })}
      </button>
      <button type="button" className={btn('year')} aria-pressed={value === 'year'} onClick={() => onChange('year')}>
        {t('pricing.yearly', { defaultValue: 'Yearly' })}
        <span className={`text-[11px] font-semibold px-1.5 py-0.5 rounded-full ${value === 'year' ? 'bg-green-400 text-[#1a1918]' : 'bg-green-100 text-green-700'}`}>
          {t('pricing.savePct', { pct: savePct, defaultValue: 'Save {{pct}}%' })}
        </span>
      </button>
    </div>
  );
}
