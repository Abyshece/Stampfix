import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FREE_PLAN, PRO_PLAN, foundingPrice, proMonthly, proYearly, YEARLY_ENABLED, type BillingInterval } from '../lib/pricing';
import { useFoundingOffer } from '../lib/foundingOffer';
import { BillingToggle } from '../components/BillingToggle';
import { FoundingNote } from '../components/FoundingNote';
import { RevealText } from '../lib/motion';

/** Home page: the Free and Pro plans, with the same prices and wording as /pricing. */
export function HomePricing({ onStart }: { onStart: () => void }) {
  const { t, i18n } = useTranslation();
  // German visitors see euros first, everyone else Canadian dollars, until they pick.
  const [picked, setPicked] = useState<'CA' | 'DE' | null>(null);
  const country = picked ?? (i18n.language === 'de' ? 'DE' : 'CA');
  const [interval, setBillingInterval] = useState<BillingInterval>('month');
  const { amount, symbol } = proMonthly(country);
  const yearly = proYearly(country);
  // The founding price is monthly and lower than the yearly plan, so the yearly switch waits until it is over.
  const offer = useFoundingOffer();
  const isYear = !offer && interval === 'year';
  const month = t('pricing.month', { defaultValue: '/month' });

  return (
    <section className="band cream pad" id="plans" data-home="pricing">
      <div className="wrap">
        <div className="center">
          <h2 className="display h2" style={{ maxWidth: 1000, marginInline: 'auto' }}><RevealText text={t('pricing.h1', { defaultValue: 'Start free. Upgrade when it pays for itself.' })} /></h2>
          <p className="lead mt" style={{ maxWidth: 680, marginInline: 'auto' }}>{t('pricing.sub', { defaultValue: 'Loyalty, marketing and QR ordering in one platform. No per-customer fees, no contracts, cancel anytime.' })}</p>
        </div>
        <div className="hp-switches mt-l">
          {YEARLY_ENABLED && !offer && <BillingToggle value={interval} onChange={setBillingInterval} savePct={yearly.savePct} />}
          <div className="inline-flex rounded-lg border notion-border bg-white p-0.5 text-sm">
            {(['CA', 'DE'] as const).map((c) => (
              <button key={c} type="button" onClick={() => setPicked(c)} aria-pressed={country === c}
                className={`px-4 py-1.5 rounded-md transition ${country === c ? 'bg-[#37352F] text-white font-medium' : 'text-gray-600 hover:text-[#37352F]'}`}>
                {c === 'CA' ? t('pricing.planCA', { defaultValue: 'CA$ · Canada' }) : t('pricing.planDE', { defaultValue: '€ · Germany' })}
              </button>
            ))}
          </div>
        </div>
        <div className="hp-plans mt">
          <div className="hp-plan">
            <h3 className="h4">{t('pricing.freeName', { defaultValue: 'Free' })}</h3>
            <div className="hp-price"><b>{symbol}0</b>{month}</div>
            <p className="hp-desc">{t('pricing.freeDesc', { defaultValue: 'Everything you need to launch your loyalty card, your business page and QR ordering.' })}</p>
            <ul className="ticks">{FREE_PLAN.map((f, i) => <li key={f}>{t(`pricing.free.${i}`, { defaultValue: f })}</li>)}</ul>
            <button type="button" className="btn b-ink" onClick={onStart}>{t('pricing.startFree', { defaultValue: 'Launch your store for free' })}</button>
          </div>
          <div className="hp-plan pro">
            <h3 className="h4">{t('pricing.proName', { defaultValue: 'Pro' })}</h3>
            <div className="hp-price"><b>{offer ? foundingPrice(country).amount : isYear ? yearly.amount : `${symbol}${amount}`}</b>{isYear ? t('pricing.year', { defaultValue: '/year' }) : month}{offer && <s>{foundingPrice(country).regular}</s>}</div>
            {isYear && <p className="hp-save">{t('pricing.yearlyEquiv', { price: yearly.perMonth, defaultValue: 'Just {{price}}/month' })} · {t('pricing.savePct', { pct: yearly.savePct, defaultValue: 'Save {{pct}}%' })}</p>}
            {offer && <FoundingNote offer={offer} className="hp-founding" />}
            <p className="hp-desc">{t('pricing.proDesc', { defaultValue: 'Everything in Free, plus the full toolkit.' })}{country === 'DE' ? t('pricing.proVat', { defaultValue: ' Prices include VAT.' }) : ''}</p>
            <ul className="ticks">{PRO_PLAN.map((f, i) => <li key={f}>{t(`pricing.pro.${i}`, { defaultValue: f })}</li>)}</ul>
            <button type="button" className="btn b-ink" onClick={onStart}>{t('pricing.proCta', { defaultValue: 'Start free, upgrade anytime' })}</button>
          </div>
        </div>
        <div className="center mt"><a className="btn b-line sm" href="/pricing">{t('pricing.compareAll', { defaultValue: 'Compare every feature' })} <span className="arr" aria-hidden="true">→</span></a></div>
      </div>
    </section>
  );
}
