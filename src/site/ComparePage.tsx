import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react';
import { MarketingLayout, Eyebrow, GradientBanner } from '../components/marketing/MarketingLayout';

/**
 * "Stampfix vs ..." pages at /compare/<slug>. English is in the defaults here, German in
 * locales/de.ts under `compare`.
 *
 * Competitor facts were checked in December 2026 from their own pricing pages and review sites:
 * - Loopy Loyalty: docs.loopyloyalty.com "What are your pricing plans" (USD 25/69/95 a month,
 *   15-day trial, 1/3/10 locations, data export only on Ultimate).
 * - Boomerangme: G2 and SpotSaaS listings ($69/$99/$129 a month, location-based pushes, API,
 *   white label, agency plan). Its trial length is not stated consistently; 14 days is a guess.
 * - Candour (Sullivan Applications Ltd, UK): candour.app, its terms page and its App Store and
 *   Google Play listings (quote-only pricing, one month free, ordering is a link to another service).
 * Re-check these before each big update, prices change.
 */

type RowKey = 'price' | 'freePlan' | 'wallet' | 'app' | 'hardware' | 'lost' | 'fraud' | 'insights' | 'campaigns' | 'page' | 'locations';

/** Row labels and what Stampfix offers, the same on every page. */
const ROWS: Record<RowKey, { label: string; us: string }> = {
  price: { label: 'Price', us: 'Free up to 50 customers. Pro is CA$29.99 a month in Canada or €19.99 in all other countries.' },
  freePlan: { label: 'Free plan', us: 'Yes, up to 50 customers, with no time limit' },
  wallet: { label: 'Apple Wallet and Google Wallet', us: 'Yes' },
  app: { label: 'App for your customers', us: 'Nothing to download. The card goes into their wallet from one QR code.' },
  hardware: { label: 'Hardware', us: 'The phone or tablet you already have' },
  lost: { label: 'Lost or forgotten cards', us: 'The card lives on the phone, and customers can recover it' },
  fraud: { label: 'Protection against fake stamps', us: 'Daily stamp limits per customer and staff PINs' },
  insights: { label: 'Know your customers', us: 'Visits, rewards and who stopped coming' },
  campaigns: { label: 'Win-back and wallet campaigns', us: 'Included, even on Free' },
  page: { label: 'Business page and QR ordering', us: 'Included: menu, ordering, Wi-Fi and reviews behind the same QR code' },
  locations: { label: 'Locations', us: '1 on Free, unlimited on Pro' },
};

interface Comparison {
  key: string;
  name: string;
  sub: string;
  points: [string, string, string];
  rows: Partial<Record<RowKey, string>>;
  fit: string;
  note?: string;
}

const COMPARISONS: Record<string, Comparison> = {
  'paper-punch-cards': {
    key: 'paper',
    name: 'paper punch cards',
    sub: 'Paper cards feel free and simple. But they get lost, they are easy to fake, and they never tell you who your regulars are.',
    points: [
      'Nothing to print, reprint or hand out',
      'Every stamp is a real visit, so rewards go to real regulars',
      'You can bring back the customers who stopped coming',
    ],
    rows: {
      price: 'Printing and reprinting, plus a stamp or hole punch',
      wallet: 'No, it sits in a wallet or a drawer',
      lost: 'Lost card, lost stamps. Customers start over, or stop.',
      fraud: 'None. Stamps and punches are easy to copy.',
      insights: 'You don’t know who has a card or how often they come',
      campaigns: 'Not possible without contact details',
      hardware: 'A stamp or a hole punch',
    },
    fit: 'You only have a handful of regulars, you see them every day, and you would rather keep everything on paper.',
  },
  'loopy-loyalty': {
    key: 'loopy',
    name: 'Loopy Loyalty',
    sub: 'Both put a stamp card in Apple Wallet and Google Wallet. Stampfix adds a free plan, a business page with QR ordering, and euro pricing.',
    points: [
      'A free plan for your first 50 customers, not a 15-day trial',
      'Pro is €19.99 a month with unlimited locations',
      'Business page, menu and QR ordering behind the same code',
    ],
    rows: {
      price: 'From US$25 a month (US$250 a year). Up to 10 locations costs US$95 a month.',
      freePlan: 'No, a 15-day trial',
      wallet: 'Yes',
      app: 'Nothing to download',
      hardware: 'A phone or tablet',
      page: 'Not part of the product',
      campaigns: 'Push messages to cardholders',
      locations: '1 on Starter, 3 on Growth, 10 on Ultimate',
    },
    fit: 'You want several card designs and up to 50 staff logins on one plan, and you are happy paying in US dollars.',
    note: 'Loopy Loyalty prices from their pricing page, checked December 2026.',
  },
  boomerangme: {
    key: 'boomerangme',
    name: 'Boomerangme',
    sub: 'Boomerangme is a wallet loyalty platform built for agencies and bigger setups. Stampfix is built for one local shop, and starts free.',
    points: [
      'Start free instead of from about $69 a month',
      'Set up in minutes, without an agency',
      'Business page, menu and QR ordering included',
    ],
    rows: {
      price: 'From about $69 a month, up to $129 for the Agency plan',
      freePlan: 'No, a trial of about 14 days',
      wallet: 'Yes',
      app: 'Nothing to download',
      hardware: 'A phone or tablet',
      page: 'Not part of the product',
      campaigns: 'Yes, including location-based messages',
      locations: '3 on the first plan, 10 on Business',
    },
    fit: 'You are an agency reselling loyalty cards to many clients, or you need an API, webhooks and white-label branding.',
    note: 'Boomerangme prices from public software listings (G2, SpotSaaS), checked December 2026.',
  },
  candour: {
    key: 'candour',
    name: 'Candour',
    sub: 'Both put your menu, Wi-Fi, reviews and a wallet stamp card behind one QR code. Stampfix adds a free plan for your first 50 customers, open prices and its own ordering.',
    points: [
      'A free plan for your first 50 customers, with no time limit',
      'Prices on the website, with no quote to wait for',
      'Customers order straight from your menu, on every plan',
    ],
    rows: {
      price: 'Not published. You ask for a quote, based on your size and number of locations.',
      freePlan: 'Some features are free. The full product is free for one month after you go live.',
      wallet: 'Yes',
      app: 'Nothing to download',
      hardware: 'A phone with the Candour app, or their web dashboard',
      insights: 'Customer list, visits and who keeps coming back',
      campaigns: 'Yes, one-off or repeating, plus birthday and win-back rewards',
      page: 'Menu, Wi-Fi, feedback and Google reviews. Online ordering is a link to the service you already use.',
      locations: 'Several locations, priced by quote',
    },
    fit: 'You run a café, pub or restaurant in the UK, you already have an ordering service you like, and you want someone to set up your page and move your existing stamps over for you.',
    note: 'Candour details from candour.app and its App Store and Google Play listings, checked December 2026.',
  },
};

export function ComparePage({ slug }: { slug: string }) {
  const { t } = useTranslation();
  const c = COMPARISONS[slug];
  const k = `compare.${c.key}`;
  const name = t(`${k}.name`, { defaultValue: c.name });
  const rowKeys = Object.keys(c.rows) as RowKey[];
  const others = Object.entries(COMPARISONS).filter(([s]) => s !== slug);

  return (
    <MarketingLayout active="/compare">
      <section className="max-w-3xl mx-auto px-6 pt-20 pb-10 text-center">
        <Eyebrow>{t('compare.eyebrow', { defaultValue: 'Compare' })}</Eyebrow>
        <h1 className="text-4xl md:text-6xl font-serif-display font-medium mt-6 mb-5 leading-[1.1] tracking-tight">
          {t('compare.h1', { defaultValue: 'Stampfix vs {{name}}', name })}
        </h1>
        <p className="text-lg text-gray-500 leading-relaxed">{t(`${k}.sub`, { defaultValue: c.sub })}</p>
      </section>

      <section className="max-w-5xl mx-auto px-6 py-6">
        <div className="grid md:grid-cols-3 gap-5">
          {c.points.map((p, i) => (
            <div key={i} className="border notion-border rounded-2xl p-6 bg-white flex gap-3 items-start">
              <Check className="w-5 h-5 shrink-0 mt-0.5" strokeWidth={2.5} />
              <p className="font-semibold leading-snug">{t(`${k}.p${i}`, { defaultValue: p })}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
        <h2 className="text-3xl md:text-4xl font-serif-display font-semibold text-center mb-8">
          {t('compare.tableTitle', { defaultValue: 'Side by side' })}
        </h2>
        <div className="rounded-2xl border notion-border bg-white overflow-hidden">
          <div className="grid grid-cols-2 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)_minmax(0,1fr)] gap-x-4 gap-y-1.5 sm:gap-6 px-4 sm:px-6 py-4 bg-[#37352F] text-white text-sm sm:text-base font-bold">
            <span className="hidden sm:block" />
            <span>Stampfix</span>
            <span className="first-letter:uppercase">{name}</span>
          </div>
          {rowKeys.map((r) => (
            <div key={r} className="grid grid-cols-2 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)_minmax(0,1fr)] gap-x-4 gap-y-1.5 sm:gap-6 px-4 sm:px-6 py-4 border-t notion-border text-sm sm:text-[15px] leading-snug">
              <span className="font-semibold col-span-2 sm:col-span-1">{t(`compare.row.${r}`, { defaultValue: ROWS[r].label })}</span>
              <span>{t(`compare.us.${r}`, { defaultValue: ROWS[r].us })}</span>
              <span className="text-gray-600">{t(`${k}.them.${r}`, { defaultValue: c.rows[r] })}</span>
            </div>
          ))}
        </div>
        {c.note && <p className="text-xs text-gray-400 mt-3">{t(`${k}.note`, { defaultValue: c.note })}</p>}
      </section>

      <section className="max-w-3xl mx-auto px-6 py-8">
        <div className="rounded-xl border notion-border bg-[#F7F7F5] p-8">
          <h2 className="text-2xl md:text-3xl font-serif-display font-semibold mb-3">
            {t('compare.fitTitle', { defaultValue: 'When {{name}} is the better fit', name })}
          </h2>
          <p className="text-gray-600 leading-relaxed">{t(`${k}.fit`, { defaultValue: c.fit })}</p>
          <p className="text-gray-600 leading-relaxed mt-3">
            {t('compare.fitElse', { defaultValue: 'For everyone else, Stampfix is free to try for your first 50 customers. No card details needed.' })}
          </p>
        </div>
      </section>

      <section className="max-w-3xl mx-auto px-6 py-6 text-center">
        <h2 className="text-xl font-semibold mb-4">{t('compare.others', { defaultValue: 'More comparisons' })}</h2>
        <div className="flex flex-wrap justify-center gap-3">
          {others.map(([s, o]) => (
            <a key={s} href={`/compare/${s}`} className="border notion-border rounded-full px-4 py-2 font-semibold hover:bg-white transition">
              {t('compare.h1', { defaultValue: 'Stampfix vs {{name}}', name: t(`compare.${o.key}.name`, { defaultValue: o.name }) })}
            </a>
          ))}
        </div>
      </section>

      <GradientBanner
        title={t('compare.bannerTitle', { defaultValue: 'Try it free with your next customer.' })}
        subtitle={t('compare.bannerSub', { defaultValue: 'Set up your loyalty card in a few minutes. Free for your first 50 customers.' })}
        buttonLabel={t('compare.bannerCta', { defaultValue: 'Launch your store for free' })}
      />
    </MarketingLayout>
  );
}
