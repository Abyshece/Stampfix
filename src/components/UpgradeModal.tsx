import { proYearly, YEARLY_ENABLED, type BillingInterval } from '../lib/pricing';
import { BillingToggle } from './BillingToggle';
import { useEffect, useState } from 'react';
import { loadStripe, type Stripe } from '@stripe/stripe-js';
import { EmbeddedCheckoutProvider, EmbeddedCheckout } from '@stripe/react-stripe-js';
import { X, Check, Loader2 } from 'lucide-react';
import { createCheckoutSession } from '../services/billing';
import { useTranslation } from 'react-i18next';
import { bigDark } from './easyUi';

import { foundingPrice, proPrice } from '../lib/pricing';
import { useFoundingOffer, type FoundingOffer } from '../lib/foundingOffer';
import { FoundingNote } from './FoundingNote';

interface UpgradeModalProps {
  country?: 'DE' | 'CA' | null;
  onClose: () => void;
}

// Stripe.js is loaded lazily and cached. The publishable key is safe in
// the frontend bundle; it's designed to be public. Reads from Vite env
// at build time.
const stripeKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY as string | undefined;
let stripePromise: Promise<Stripe | null> | null = null;
function getStripe(): Promise<Stripe | null> {
  if (!stripePromise) {
    stripePromise = stripeKey ? loadStripe(stripeKey) : Promise.resolve(null);
  }
  return stripePromise;
}

/**
 * Pricing modal with embedded Stripe Checkout.
 *
 * Flow:
 *  1. Modal opens on the "pricing/features" screen.
 *  2. User clicks "Upgrade now" -> we call create-checkout-session
 *     which gives us a clientSecret.
 *  3. We swap to the embedded checkout form rendered inside this same
 *     modal — they never leave stampfix.app visually.
 *  4. On success Stripe handles the redirect (return_url in the session).
 *
 * If VITE_STRIPE_PUBLISHABLE_KEY isn't set (e.g. local dev without
 * keys configured), we fall back to a "contact us" message so the
 * modal isn't broken.
 */
export function UpgradeModal({ country, onClose }: UpgradeModalProps) {
  const { t } = useTranslation();
  const [view, setView] = useState<'pricing' | 'checkout'>('pricing');
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [interval, setBillingInterval] = useState<BillingInterval>(YEARLY_ENABLED ? 'year' : 'month');

  // The founding price takes no promo codes (they were made for the regular
  // price), so a merchant with a code can switch back to the regular plans.
  const runningOffer = useFoundingOffer();
  const [regularPlans, setRegularPlans] = useState(false);
  const offer = regularPlans ? null : runningOffer;

  // Price shown in the currency the merchant is actually billed (see
  // create-checkout-session): CA → CAD, everyone else → EUR.
  const land = country === 'CA' ? 'CA' : 'DE';
  const pricing = proPrice(country);
  const yearly = proYearly(country);
  const note = interval === 'year' ? t(`dash.upgrade.noteYear${land}`, { defaultValue: yearly.note }) : t(`dash.upgrade.noteMonth${land}`, { defaultValue: pricing.note });

  const handleStartCheckout = async () => {
    setError(null);
    setLoading(true);
    try {
      const secret = await createCheckoutSession(offer ? 'month' : interval, !!offer);
      setClientSecret(secret);
      setView('checkout');
    } catch (e) {
      setError(e instanceof Error ? e.message : t('dash.upgrade.errCheckout', { defaultValue: 'That didn’t work. Please try again.' }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const original = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = original; };
  }, []);

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/50 flex items-center justify-center p-4 animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upgrade-title"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className={`bg-white rounded-2xl shadow-2xl w-full relative overflow-hidden flex flex-col max-h-[95vh] ${
          view === 'checkout' ? 'max-w-2xl' : 'max-w-md'
        }`}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-[#373942] transition p-1 z-20"
          aria-label={t('dash.upgrade.close', { defaultValue: 'Close' })}
        >
          <X className="w-5 h-5" />
        </button>

        {view === 'pricing' && (
          <PricingView
            offer={offer}
            founding={foundingPrice(country)}
            onRegularPlans={() => { setRegularPlans(true); setBillingInterval('month'); }}
            interval={offer ? 'month' : interval}
            onInterval={setBillingInterval}
            monthlyPrice={pricing.amount}
            note={note}
            yearly={yearly}
            loading={loading}
            error={error}
            stripeAvailable={!!stripeKey}
            onUpgrade={handleStartCheckout}
          />
        )}

        {view === 'checkout' && clientSecret && (
          <CheckoutView clientSecret={clientSecret} onBack={() => setView('pricing')} />
        )}
      </div>
    </div>
  );
}

function PricingView({
  offer, founding, onRegularPlans, interval, onInterval, monthlyPrice, note, yearly, loading, error, stripeAvailable, onUpgrade,
}: {
  offer: FoundingOffer | null;
  founding: ReturnType<typeof foundingPrice>;
  onRegularPlans: () => void;
  interval: BillingInterval;
  onInterval: (v: BillingInterval) => void;
  monthlyPrice: string;
  note: string;
  yearly: ReturnType<typeof proYearly>;
  loading: boolean;
  error: string | null;
  stripeAvailable: boolean;
  onUpgrade: () => void;
}) {
  const { t } = useTranslation();
  const isYear = interval === 'year';
  return (
    <div className="overflow-y-auto p-5 sm:p-6 space-y-5">
      <h2 id="upgrade-title" className="text-2xl font-serif-display font-semibold pr-8">{t('dash.upgrade.title', { defaultValue: 'Get Pro' })}</h2>
      <div className="rounded-2xl border notion-border p-5 text-center">
        {YEARLY_ENABLED && !offer && (
          <div className="mb-4">
            <BillingToggle value={interval} onChange={onInterval} savePct={yearly.savePct} />
          </div>
        )}
        <div className="flex flex-wrap items-baseline justify-center gap-1">
          <span className="text-3xl font-bold">{offer ? founding.amount : isYear ? yearly.amount : monthlyPrice}</span>
          <span className="text-gray-600 text-sm">{isYear ? t('pricing.year', { defaultValue: '/year' }) : t('pricing.month', { defaultValue: '/month' })}</span>
          {offer && <s className="text-gray-500">{founding.regular}</s>}
        </div>
        {isYear && (
          <p className="text-sm text-gray-600 mt-1">
            {t('pricing.yearlyEquiv', { price: yearly.perMonth, defaultValue: 'Just {{price}}/month' })}
          </p>
        )}
        {offer
          ? <FoundingNote offer={offer} className="text-sm text-gray-600 mt-2" />
          : <p className="text-sm text-gray-600 mt-1">{note}</p>}
        <p className="text-sm text-gray-600 mt-1">{t('pricing.inclTax', { defaultValue: 'Prices include tax.' })}</p>
      </div>
      <ProPoints />
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      {!stripeAvailable ? (
        <p className="text-[15px] leading-snug">
          {t('dash.upgrade.dropLineA', { defaultValue: 'Drop us a line at' })} <strong>hello@stampfix.app</strong> {t('dash.upgrade.dropLineB', { defaultValue: "and we'll personally set you up with the Pro plan today." })}
        </p>
      ) : (
        <button type="button" onClick={onUpgrade} disabled={loading} className={bigDark}>
          {loading && <Loader2 className="w-5 h-5 animate-spin" />}{t('dash.upgrade.pay', { defaultValue: 'Pay now' })}
        </button>
      )}
      {offer && stripeAvailable && (
        <button type="button" onClick={onRegularPlans} className="block mx-auto text-sm text-gray-600 underline underline-offset-2 hover:text-[#373942]">
          {t('dash.upgrade.haveCode', { defaultValue: 'Have a promo code? Use it on the regular price' })}
        </button>
      )}
      <p className="text-sm text-center text-gray-600">{t('dash.upgrade.securePayment', { defaultValue: 'Safe payment with Stripe. You can cancel at any time.' })}</p>
    </div>
  );
}

/** What Pro gives, in four lines. */
export function ProPoints() {
  const { t } = useTranslation();
  return (
    <ul className="space-y-2.5 text-[15px]">
      {[
        t('dash.plan.p1', { defaultValue: 'As many customers as you like' }),
        t('dash.plan.p2', { defaultValue: 'Your own logo and colours' }),
        t('dash.plan.p3', { defaultValue: 'More than one shop' }),
        t('dash.plan.p4', { defaultValue: 'A PIN for everyone in your team' }),
      ].map((x) => <li key={x} className="flex items-start gap-2.5"><Check className="w-5 h-5 shrink-0 text-green-600" />{x}</li>)}
    </ul>
  );
}

function CheckoutView({
  clientSecret, onBack,
}: { clientSecret: string; onBack: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col overflow-hidden">
      <div className="px-6 py-4 border-b notion-border flex items-center justify-between bg-white sticky top-0 z-10">
        <button
          onClick={onBack}
          className="text-sm text-gray-500 hover:text-[#373942] transition"
        >
          ← {t('dash.upgrade.backToPlans', { defaultValue: 'Back' })}
        </button>
        <h3 className="font-semibold">{t('dash.upgrade.complete', { defaultValue: 'Pay' })}</h3>
        <div className="w-12" />
      </div>
      <div className="overflow-y-auto">
        <EmbeddedCheckoutProvider
          stripe={getStripe()}
          options={{ clientSecret }}
        >
          <EmbeddedCheckout />
        </EmbeddedCheckoutProvider>
      </div>
    </div>
  );
}
