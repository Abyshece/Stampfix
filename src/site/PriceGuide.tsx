import { useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { SpotsLeft } from '../components/FoundingNote';
import { useFoundingOffer } from '../lib/foundingOffer';
import { RevealText } from '../lib/motion';
import { YEARLY_ENABLED, foundingPrice, proMonthly, proYearly, type BillingInterval } from '../lib/pricing';
import { HomePricing } from './HomePricing';

/** The Free plan ends here (FREE_PLAN in lib/pricing). */
const FREE_CARDS = 50;
/** German VAT, already inside the euro prices. */
const VAT = 0.19;

/** Things that need Pro, however small the shop is. */
const EXTRAS = [
  ['brand', 'Your own colours and logo'], ['staff', 'Staff PINs'], ['insights', 'Full insights'], ['review', 'Google review button'], ['stories', 'Photo and video stories'],
] as const;

/** Home page: what it would roughly cost, worked out from a few questions, then the two plans. */
export function PriceGuide({ onStart }: { onStart: () => void }) {
  const { t, i18n } = useTranslation();
  // German visitors see euros first, everyone else Canadian dollars, until they pick.
  const [picked, setPicked] = useState<'CA' | 'DE' | null>(null);
  const country = picked ?? (i18n.language === 'de' ? 'DE' : 'CA');
  const [interval, setInterval] = useState<BillingInterval>('month');
  const [customers, setCustomers] = useState(200);
  const [many, setMany] = useState(false);
  const [extras, setExtras] = useState<string[]>([]);
  const offer = useFoundingOffer();

  const { amount: regular, symbol, vat } = proMonthly(country);
  const yearly = proYearly(country);
  const money = (n: number) => `${symbol}${n.toFixed(2)}`;
  const pro = customers > FREE_CARDS || many || extras.length > 0;
  // The founding price is monthly and lower than the yearly plan, so the yearly switch waits until it is over.
  const isYear = !offer && interval === 'year';
  const perMonth = offer ? foundingPrice(country).value : isYear ? yearly.total / 12 : regular;
  const perYear = isYear ? yearly.total : perMonth * 12;
  const price = isYear ? yearly.total : perMonth;
  const net = Math.round((price / (1 + VAT)) * 100) / 100;

  const pill = (on: boolean, label: string, onClick: () => void, key: string) => (
    <button key={key} type="button" aria-pressed={on} className={on ? 'on' : undefined} onClick={onClick} data-price-pick={key}>{label}</button>
  );

  return (
    <>
      <section className="band cream pad" id="price-guide" data-home="calculator">
        <div className="wrap">
          <p className="kick">{t('site.cost.kick', { defaultValue: 'Price guide' })}</p>
          <h2 className="display h2 wd-h"><RevealText text={t('site.cost.h2', { defaultValue: 'What would it roughly cost for you?' })} /></h2>
          <p className="lead mt-s wd-sub">{t('site.cost.sub', { defaultValue: 'Move the slider and tap what you need. The price changes as you go.' })}</p>
          <div className="pc mt-l">
            <div className="pc-in">
              <div className="pc-q"><b>{t('site.cost.where', { defaultValue: 'Where is your shop?' })}</b>
                <div className="pc-pills">
                  {pill(country === 'DE', t('site.cost.de', { defaultValue: 'Germany (€)' }), () => setPicked('DE'), 'DE')}
                  {pill(country === 'CA', t('site.cost.ca', { defaultValue: 'Canada (CA$)' }), () => setPicked('CA'), 'CA')}
                </div>
              </div>
              <label className="pc-q">
                <span className="pc-line"><b>{t('site.cost.customers', { defaultValue: 'Customers with your card' })}</b><output>{customers}{customers === 1000 && '+'}</output></span>
                <input type="range" min={10} max={1000} step={10} value={customers} onChange={(e) => setCustomers(+e.target.value)} style={{ '--p': `${((customers - 10) / 990) * 100}%` } as CSSProperties} data-price-customers />
                <small>{t('site.cost.customersHint', { count: FREE_CARDS, defaultValue: 'Free up to {{count}}. After that, the price stays the same however many join.' })}</small>
              </label>
              <div className="pc-q"><b>{t('site.cost.places', { defaultValue: 'How many locations?' })}</b>
                <div className="pc-pills">
                  {pill(!many, t('site.cost.one', { defaultValue: 'Just one' }), () => setMany(false), 'one')}
                  {pill(many, t('site.cost.many', { defaultValue: 'Two or more' }), () => setMany(true), 'many')}
                </div>
              </div>
              <div className="pc-q"><b>{t('site.cost.extras', { defaultValue: 'Extras' })}</b>
                <div className="pc-pills">
                  {EXTRAS.map(([id, en]) => pill(extras.includes(id), t(`site.cost.x.${id}`, { defaultValue: en }), () => setExtras(extras.includes(id) ? extras.filter((x) => x !== id) : [...extras, id]), id))}
                </div>
              </div>
              {YEARLY_ENABLED && !offer && (
                <div className="pc-q"><b>{t('site.cost.pay', { defaultValue: 'How would you like to pay?' })}</b>
                  <div className="pc-pills">
                    {pill(interval === 'month', t('pricing.monthly', { defaultValue: 'Monthly' }), () => setInterval('month'), 'month')}
                    {pill(interval === 'year', `${t('pricing.yearly', { defaultValue: 'Yearly' })} (${t('pricing.savePct', { pct: yearly.savePct, defaultValue: 'Save {{pct}}%' })})`, () => setInterval('year'), 'year')}
                  </div>
                </div>
              )}
            </div>
            <div className="pc-out" aria-live="polite" data-price-plan={pro ? 'pro' : 'free'}>
              <p className="pc-plan">{pro ? t('site.cost.pro', { defaultValue: 'You need Pro' }) : t('site.cost.free', { defaultValue: 'Free is enough for you' })}</p>
              <p className="pc-price"><b>{pro ? money(price) : `${symbol}0`}</b><span>{isYear && pro ? t('pricing.year', { defaultValue: '/year' }) : t('pricing.month', { defaultValue: '/month' })}</span>{pro && offer && <s>{money(regular)}</s>}</p>
              {pro && offer && <p className="pc-offer"><SpotsLeft offer={offer} /></p>}
              {pro ? (
                <dl>
                  {vat && <><div><dt>{t('site.cost.net', { defaultValue: 'Without VAT' })}</dt><dd>{money(net)}</dd></div>
                    <div><dt>{t('site.cost.vat', { defaultValue: '19% VAT, already included' })}</dt><dd>{money(price - net)}</dd></div></>}
                  {isYear
                    ? <div><dt>{t('site.cost.perMonth', { defaultValue: 'That is, per month' })}</dt><dd>{money(perMonth)}</dd></div>
                    : <div><dt>{t('site.cost.perYear', { defaultValue: 'Over 12 months' })}</dt><dd>{money(perYear)}</dd></div>}
                  <div><dt>{t('site.cost.perCustomer', { defaultValue: 'Per customer, per month' })}</dt><dd>{perMonth / customers < 0.01 ? `< ${money(0.01)}` : money(perMonth / customers)}</dd></div>
                </dl>
              ) : <p className="pc-text">{t('site.cost.freeText', { count: FREE_CARDS, defaultValue: 'No subscription and no credit card. You only think about Pro when you pass {{count}} customers or want one of the extras.' })}</p>}
              {pro && <p className="pc-text">{offer
                ? t('site.cost.offerText', { spots: offer.spots, month: money(regular), year: yearly.amount, defaultValue: 'Price for the first {{spots}} businesses, for as long as you stay on Pro. After that, Pro is {{month}} a month or {{year}} a year.' })
                : t('site.cost.proText', { defaultValue: 'No contract and no fee per customer. Cancel anytime.' })}</p>}
              <button type="button" className="btn b-lime" onClick={onStart}>{t('hero.startFree', { defaultValue: 'Launch your store for free' })}</button>
            </div>
          </div>
        </div>
      </section>
      <HomePricing onStart={onStart} country={country} onCountry={setPicked} interval={interval} onInterval={setInterval} />
    </>
  );
}
