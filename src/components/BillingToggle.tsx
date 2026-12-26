import { useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { BillingInterval } from '../lib/pricing';

/** Monthly / Yearly switch with a "Save X%" badge on Yearly. The dark pill slides between the two. */
export function BillingToggle({ value, onChange, savePct }: {
  value: BillingInterval;
  onChange: (v: BillingInterval) => void;
  savePct: number;
}) {
  const { t, i18n } = useTranslation();
  const refs = { month: useRef<HTMLButtonElement>(null), year: useRef<HTMLButtonElement>(null) };
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null);
  useLayoutEffect(() => {
    const el = refs[value].current;
    if (!el) return;
    const measure = () => setPill({ left: el.offsetLeft, width: el.offsetWidth });
    measure();
    // Tailwind's styles and the web font can arrive after the first render and resize the buttons.
    const ro = new ResizeObserver(measure);
    Object.values(refs).forEach((r) => r.current && ro.observe(r.current));
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, i18n.language]);
  const btn = (v: BillingInterval) =>
    `relative z-[1] px-3 py-1.5 rounded-md transition-colors duration-300 inline-flex items-center gap-2 ${value === v ? 'text-white font-medium' : 'text-gray-600 hover:text-[#37352F]'}`;
  return (
    <div className="inline-flex rounded-lg border notion-border bg-white p-0.5 text-sm" style={{ position: 'relative' }} role="group" aria-label={t('pricing.billing', { defaultValue: 'Billing period' })}>
      {pill && (
        <span aria-hidden="true" className="absolute top-0.5 bottom-0.5 rounded-md bg-[#37352F]"
          style={{ left: pill.left, width: pill.width, transition: 'left .45s var(--mo-spring), width .45s var(--mo-spring)' }} />
      )}
      <button ref={refs.month} type="button" className={btn('month')} aria-pressed={value === 'month'} onClick={() => onChange('month')}>
        {t('pricing.monthly', { defaultValue: 'Monthly' })}
      </button>
      <button ref={refs.year} type="button" className={btn('year')} aria-pressed={value === 'year'} onClick={() => onChange('year')}>
        {t('pricing.yearly', { defaultValue: 'Yearly' })}
        <span className={`text-[11px] font-semibold whitespace-nowrap px-1.5 py-0.5 rounded-full transition-colors duration-300 ${value === 'year' ? 'bg-green-400 text-[#1a1918]' : 'bg-green-100 text-green-700'}`}>
          {t('pricing.savePct', { pct: savePct, defaultValue: 'Save {{pct}}%' })}
        </span>
      </button>
    </div>
  );
}
