export type MerchantCountry = 'DE' | 'CA' | null | undefined;

/**
 * Merchant-facing Pro pricing.
 *
 * Prices are shown in the currency the merchant is actually billed — see
 * supabase/functions/create-checkout-session (CA → CAD, DE → EUR, default EUR).
 * German prices are shown inclusive of VAT ("incl. USt.") per German pricing law
 * (Preisangabenverordnung).
 */
export function proPrice(country: MerchantCountry): {
  amount: string;    // headline amount, e.g. '€19.99' or 'CA$29.99'
  perMonth: string;  // amount + cadence, e.g. '€19.99/mo incl. USt.'
  note: string;      // billing sentence shown under the price
} {
  if (country === 'DE') {
    return {
      amount: '€19.99',
      perMonth: '€19.99/mo incl. USt.',
      note: 'Billed monthly in euros, incl. USt.',
    };
  }
  return {
    amount: 'CA$29.99',
    perMonth: 'CA$29.99/mo',
    note: country === 'CA'
      ? 'Billed monthly in Canadian dollars.'
      : 'Billed monthly in Canadian dollars — your bank converts to your local currency.',
  };
}

/** Numeric price + currency symbol, for calculators that do maths on the amount. */
export function proMonthly(country: MerchantCountry): {
  amount: number; symbol: string; vat: boolean;
} {
  if (country === 'DE') return { amount: 19.99, symbol: '€', vat: true };
  return { amount: 29.99, symbol: 'CA$', vat: false };
}

/**
 * Founding offer: the monthly Pro price for the first 50 businesses (see
 * lib/foundingOffer). Must match PRICE_*_FOUNDING in
 * supabase/functions/create-checkout-session. Like checkout, everyone outside Canada
 * pays in euros.
 */
export function foundingPrice(country: MerchantCountry): {
  value: number;     // the same as a number
  amount: string;    // e.g. '€9.99'
  regular: string;   // the regular price it replaces, e.g. '€19.99'
  perMonth: string;  // e.g. '€9.99/mo incl. USt.'
} {
  if (country === 'CA') return { value: 9.99, amount: 'CA$9.99', regular: 'CA$29.99', perMonth: 'CA$9.99/mo' };
  return { value: 9.99, amount: '€9.99', regular: '€19.99', perMonth: '€9.99/mo incl. USt.' };
}

export type BillingInterval = 'month' | 'year';

/**
 * Yearly Pro prices. Must match the yearly Stripe prices set in
 * STRIPE_PRICE_ID_CAD_YEARLY / STRIPE_PRICE_ID_EUR_YEARLY
 * (supabase/functions/create-checkout-session). The "Save X%" badge is
 * worked out from these against 12 monthly payments.
 */
/**
 * Turn on once the yearly Stripe prices exist and their IDs are set as
 * Supabase secrets. While false, the Monthly/Yearly switch is hidden and
 * everyone sees and buys the monthly plan.
 */
export const YEARLY_ENABLED = true;

const YEARLY_CAD = 239.99;
const YEARLY_EUR = 159.99;

/** Yearly Pro price, its monthly equivalent and the saving vs paying monthly. */
export function proYearly(country: MerchantCountry): {
  total: number;      // the yearly amount as a number
  amount: string;     // e.g. 'CA$239.99'
  perMonth: string;   // monthly equivalent, e.g. 'CA$20.00'
  savePct: number;    // e.g. 33
  note: string;       // billing sentence shown under the price
} {
  const de = country === 'DE';
  const yearly = de ? YEARLY_EUR : YEARLY_CAD;
  const monthly = de ? 19.99 : 29.99;
  const symbol = de ? '€' : 'CA$';
  return {
    total: yearly,
    amount: `${symbol}${yearly.toFixed(2)}`,
    perMonth: `${symbol}${(yearly / 12).toFixed(2)}`,
    savePct: Math.floor((1 - yearly / (monthly * 12)) * 100),
    note: de
      ? 'Billed once a year in euros, incl. USt.'
      : country === 'CA'
        ? 'Billed once a year in Canadian dollars.'
        : 'Billed once a year in Canadian dollars — your bank converts to your local currency.',
  };
}

/** What each plan includes, in short: the pricing page, the home page and sign-up. Order matches pricing.free / pricing.pro in the locales. */
export const FREE_PLAN = [
  'Up to 50 customer cards',
  '1 location',
  'Apple Wallet & Google Wallet passes',
  'Your phone or tablet as the scanner',
  'Stamps, rewards & a QR signup poster',
  'Your business page with one QR code',
  'QR ordering with your menu or price list',
  'Your deals on the Stampfix deals page',
];

export const PRO_PLAN = [
  'Unlimited customer cards',
  'Unlimited locations',
  'Custom card branding + live preview',
  'Analytics per location and per offer',
  'Staff PINs, activity & permissions',
  'Custom links on your cards',
  'CSV export',
  'Per-customer stamp limits',
  'Custom-branded posters (3 sizes)',
  'Customer segments & animated stamps',
  'Your own page colours, stories and Google review button',
];

/** Canonical Pro feature list — used in Pricing, Account & Billing, and the upgrade modal. */
export const PRO_FEATURES: string[] = [
  'Unlimited customer cards — Apple & Google Wallet',
  'Unlimited locations',
  'One campaign across multiple locations',
  'Multiple campaigns at a single location',
  'Custom card branding — colours & icon, with live preview',
  'Control the text shown in Apple Wallet & Maps',
  'Automatic wallet-pass updates when stamps are earned',
  'Custom-branded posters — table QR, A4 & Instagram',
  'Custom links on your loyalty cards',
  'Analytics & insights — per-location & per-offer',
  'Staff PINs — individual logins, activity & permissions',
  'Per-customer daily stamp limits & anomaly detection',
  'Customer segments & filters',
  'CSV customer export',
  'Geo / location-based notifications',
  'Animated stamp effects',
  'Priority email support',
  'Cancel anytime, no contract',
];
