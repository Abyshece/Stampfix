// supabase/functions/create-checkout-session/index.ts
//
// Creates an embedded Stripe Checkout Session for the authenticated
// merchant. Embedded mode means the payment form renders inside an
// iframe on stampfix.app, not a redirect — branding stays consistent.
//
// Authoritative price selection lives server-side: the client only
// says monthly or yearly. The merchant's country (stored at signup)
// picks the right price ID from the ones configured here. This prevents a
// malicious client from sending `?price=cheap_one` and getting Pro
// access for less than intended.
//
// Required secrets:
//   STRIPE_SECRET_KEY      - server-only Stripe key (sk_test_... or sk_live_...)
//   STRIPE_PRICE_ID_EUR    - price ID for the EUR €19.99/mo plan (tax-inclusive, incl. USt.)
//   STRIPE_PRICE_ID_CAD    - price ID for the CAD $29.99/mo plan
//   STRIPE_PRICE_ID_EUR_YEARLY - price ID for the EUR yearly plan (incl. USt.)
//   STRIPE_PRICE_ID_CAD_YEARLY - price ID for the CAD yearly plan
//   (yearly amounts must match YEARLY_* in src/lib/pricing.ts)
//   PUBLIC_APP_ORIGIN      - where to send the user after payment
//
// Request body (optional): { interval: 'month' | 'year', founding: boolean },
// default 'month' and false. `founding` asks for the first-50-businesses
// price; it is refused once founding_offer_status() says the offer is over.
// Reads the merchant from the auth context.
//
// Response (200):
//   { clientSecret: string }
//
// Errors:
//   401 - not authenticated
//   404 - merchant record not found (shouldn't happen for a real user)
//   400 - no price configured for merchant's country, or Pro is not sold there
//         (code 'country', see SOLD_IN)
//   409 - founding price asked for, but the offer is over
//   500 - Stripe call failed

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
import Stripe from 'https://esm.sh/stripe@17.4.0?target=denonext';

const STRIPE_SECRET = Deno.env.get('STRIPE_SECRET_KEY');
const PRICE_EUR = Deno.env.get('STRIPE_PRICE_ID_EUR');
const PRICE_CAD = Deno.env.get('STRIPE_PRICE_ID_CAD');
const PRICE_EUR_YEARLY = Deno.env.get('STRIPE_PRICE_ID_EUR_YEARLY');
const PRICE_CAD_YEARLY = Deno.env.get('STRIPE_PRICE_ID_CAD_YEARLY');
// Founding offer, 9.99 a month. Price IDs are not secret.
const PRICE_EUR_FOUNDING = 'price_1UpZxJ6Ls3MjVJOAZT2uZWct';
const PRICE_CAD_FOUNDING = 'price_1UpZvN6Ls3MjVJOAuzTINh3i';
const APP_ORIGIN = Deno.env.get('PUBLIC_APP_ORIGIN') ?? 'https://stampfix.app';
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

// Stripe is the legal seller (Managed Payments) and handles sales tax in these
// countries only: https://docs.stripe.com/payments/managed-payments/tax-compliance
// Shops anywhere else stay on Free. Belarus is on Stripe's list but closed on the site.
const SOLD_IN = new Set((
  'CA US MX BB BM KY VG ' +
  'AT BE BG CY CZ DE DK EE ES FI FR GR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK ' +
  'AL CH GB GI IS LI MD NO RS UA ' +
  'AM AU AZ BN GE HK ID IL IN JP KG KR KW KZ LA MO MY NP NZ PH QA SA SG TH TJ TR TW VN ' +
  'CM EG GH KE NG UG ZA ZM ZW'
).split(' '));

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json(405, { error: 'Method not allowed' });

  if (!STRIPE_SECRET) {
    console.error('[checkout] STRIPE_SECRET_KEY not set');
    return json(503, { error: 'Billing is not configured on the server' });
  }

  // Authenticate the calling merchant.
  const authHeader = req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) return json(401, { error: 'Not authenticated' });

  const userClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: { user }, error: userErr } = await userClient.auth.getUser();
  if (userErr || !user) return json(401, { error: 'Not authenticated' });

  // Read country + existing stripe customer id (if any). We use the
  // service-role client to bypass RLS — the merchant should always be
  // able to read their own row, but service-role avoids relying on that.
  const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  let { data: merchant, error: mErr } = await admin
    .from('merchants')
    .select('id, email, country, stripe_customer_id, plan')
    .eq('id', user.id)
    .maybeSingle();

  // SELF-HEAL: if the merchant row is missing but the auth user has
  // role=merchant, create the row on demand. This handles users who
  // signed up before the handle_new_user trigger existed, or for
  // whom the trigger failed silently. Without this, they get stuck
  // unable to upgrade and have to contact support.
  if (!mErr && !merchant) {
    const role = user.user_metadata?.role;
    if (role === 'merchant') {
      console.warn(`[checkout] auto-creating missing merchant row for ${user.id}`);
      const { data: created, error: createErr } = await admin
        .from('merchants')
        .insert({
          id: user.id,
          email: user.email ?? '',
          business_name: user.user_metadata?.business_name ?? '',
          country: user.user_metadata?.country ?? null,
        })
        .select('id, email, country, stripe_customer_id, plan')
        .single();
      if (createErr) {
        console.error('[checkout] auto-create failed:', createErr);
        return json(500, { error: 'Could not initialize merchant account. Please contact support.' });
      }
      merchant = created;
    }
  }

  if (mErr || !merchant) {
    console.error('[checkout] merchant fetch failed:', mErr);
    return json(404, { error: 'Merchant record not found' });
  }

  // Already on Pro? Don't let them double-subscribe.
  if (merchant.plan === 'pro') {
    return json(400, { error: 'Already on Pro plan' });
  }

  // Older accounts may have no country; Stripe asks for the address anyway.
  if (merchant.country && !SOLD_IN.has(merchant.country)) {
    return json(400, { code: 'country', error: 'Pro is not available in your country yet. You can keep using the Free plan.' });
  }

  const body = await req.json().catch(() => ({}));
  const founding = body?.founding === true;
  const yearly = !founding && body?.interval === 'year';

  if (founding) {
    const { data: offer, error: oErr } = await admin.rpc('founding_offer_status');
    if (oErr) console.error('[checkout] founding_offer_status failed:', oErr);
    if (!offer?.open) {
      return json(409, { error: 'All spots at this price are taken. Please reload the page to see the current plans.' });
    }
  }

  // Pick the right price for the country (default falls back to EUR) and interval.
  const priceId = merchant.country === 'CA'
    ? (founding ? PRICE_CAD_FOUNDING : yearly ? PRICE_CAD_YEARLY : PRICE_CAD)
    : (founding ? PRICE_EUR_FOUNDING : yearly ? PRICE_EUR_YEARLY : PRICE_EUR);
  if (!priceId) {
    return json(400, { error: yearly
      ? 'The yearly plan is not available yet. Please choose monthly or contact support.'
      : 'No price configured for your country. Please contact support.' });
  }

  const stripe = new Stripe(STRIPE_SECRET, {
    // Managed Payments needs this version or later; newer than this SDK's types know.
    apiVersion: '2025-03-31.basil' as Stripe.LatestApiVersion,
    httpClient: Stripe.createFetchHttpClient(),
  });

  try {
    const session = await stripe.checkout.sessions.create({
      ui_mode: 'embedded',
      mode: 'subscription',
      line_items: [{ price: priceId, quantity: 1 }],
      // Stripe refuses the checkout if the founding price is in another currency than the one shown.
      ...(founding ? { currency: merchant.country === 'CA' ? 'cad' : 'eur' } : {}),
      // Reuse Stripe customer if we already have one for this merchant,
      // otherwise create a new one tied to their email.
      ...(merchant.stripe_customer_id
        ? { customer: merchant.stripe_customer_id }
        : { customer_email: merchant.email }),
      // Merchant ID embedded as Stripe metadata. The webhook reads this
      // back to know which merchant just paid. Both at session AND
      // subscription level so events that reference either still work.
      // `founding` tells it to count one of the 50 spots as taken.
      metadata: { merchant_id: merchant.id, ...(founding ? { founding: '1' } : {}) },
      subscription_data: {
        metadata: { merchant_id: merchant.id },
      },
      // After payment, redirect (within the embedded iframe) back to
      // a confirmation page. CHECKOUT_SESSION_ID is replaced by Stripe.
      return_url: `${APP_ORIGIN}/?upgraded=1&session_id={CHECKOUT_SESSION_ID}`,
      // Stripe is the legal seller and works out, collects and pays the sales
      // tax. It refuses automatic_tax and tax_id_collection next to this.
      // Our prices include the tax: Stripe Settings > Tax > "Include tax in prices" must be on.
      managed_payments: { enabled: true },
      // Allow promotion codes for early-customer discounts, but not on top of
      // the founding price: they were sized for the regular one.
      allow_promotion_codes: !founding,
    } as Stripe.Checkout.SessionCreateParams);

    return json(200, { clientSecret: session.client_secret });
  } catch (err) {
    console.error('[checkout] Stripe error:', err);
    const message = err instanceof Error ? err.message : 'Unknown Stripe error';
    return json(500, { error: `Could not create checkout session: ${message}` });
  }
});
