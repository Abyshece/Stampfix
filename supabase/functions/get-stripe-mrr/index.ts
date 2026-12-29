// supabase/functions/get-stripe-mrr/index.ts
//
// Returns the EXACT current MRR straight from Stripe: the sum of every active
// and trialing subscription, normalised to a monthly figure (cents), with any
// subscription-level coupon applied. Also returns the active-subscription count,
// and per merchant what they pay a month and what they have paid so far
// (refunds taken off), so the admin table shows each shop's real price.
//
// This is the revenue source of truth. Comped merchants (plan = 'pro' with no
// Stripe subscription) and discounts are naturally excluded here.
//
// Admins only (full or view-only): checked with the can_view_admin() RPC.
//
// Secrets: STRIPE_SECRET_KEY, SUPABASE_URL, SUPABASE_ANON_KEY
// Deploy:  supabase functions deploy get-stripe-mrr

import Stripe from 'https://esm.sh/stripe@17.4.0?target=denonext';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

const STRIPE_SECRET = Deno.env.get('STRIPE_SECRET_KEY');
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

// Normalise one subscription item's amount to a monthly figure (cents).
function monthlyCents(unitAmount: number, quantity: number, interval: string, intervalCount: number): number {
  const amount = unitAmount * quantity;
  const ic = intervalCount || 1;
  if (interval === 'year') return amount / (12 * ic);
  if (interval === 'week') return (amount * 52) / 12 / ic;
  if (interval === 'day') return (amount * 365) / 12 / ic;
  return amount / ic; // month
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    if (!STRIPE_SECRET) return json({ error: 'Stripe not configured' }, 500);

    // --- Admin auth: full and view-only admins may read the MRR. ---
    const authHeader = req.headers.get('Authorization') ?? '';
    const userClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) return json({ error: 'Not authenticated' }, 401);
    const { data: isAdmin } = await userClient.rpc('can_view_admin');
    if (isAdmin !== true) return json({ error: 'Forbidden' }, 403);

    const stripe = new Stripe(STRIPE_SECRET, { apiVersion: '2024-12-18.acacia' });

    let mrr = 0;
    let count = 0;
    let currency = 'cad';
    const merchants: Record<string, { mrr_cents: number; paid_cents: number | null; currency: string }> = {};
    const merchantByCustomer = new Map<string, string>();

    // Cancelled ones bring in nothing now, but tell us whose past payments are whose.
    for (const status of ['active', 'trialing', 'canceled'] as const) {
      let startingAfter: string | undefined;
      // Paginate through every subscription of this status (100 = Stripe max).
      // deno-lint-ignore no-constant-condition
      while (true) {
        const page = await stripe.subscriptions.list({ status, limit: 100, starting_after: startingAfter });
        for (const sub of page.data) {
          const merchantId = sub.metadata?.merchant_id;
          if (merchantId) {
            merchantByCustomer.set(typeof sub.customer === 'string' ? sub.customer : sub.customer.id, merchantId);
            merchants[merchantId] ??= { mrr_cents: 0, paid_cents: 0, currency: sub.currency };
          }
          if (status === 'canceled') continue;

          let subTotal = 0;
          for (const item of sub.items.data) {
            const price = item.price;
            subTotal += monthlyCents(
              price.unit_amount ?? 0,
              item.quantity ?? 1,
              price.recurring?.interval ?? 'month',
              price.recurring?.interval_count ?? 1,
            );
            currency = price.currency ?? currency;
          }
          // Apply a subscription-level coupon so the number matches what Stripe
          // actually charges (handles any discounts).
          const coupon = sub.discount?.coupon;
          if (coupon?.percent_off) subTotal *= 1 - coupon.percent_off / 100;
          else if (coupon?.amount_off) subTotal = Math.max(0, subTotal - coupon.amount_off);

          mrr += subTotal;
          count++;
          if (merchantId) merchants[merchantId].mrr_cents += Math.round(subTotal);
        }
        if (!page.has_more) break;
        startingAfter = page.data[page.data.length - 1]?.id;
      }
    }

    // What each merchant has really paid. If this fails the MRR above still stands.
    try {
      for await (const charge of stripe.charges.list({ limit: 100 })) {
        const customer = typeof charge.customer === 'string' ? charge.customer : charge.customer?.id;
        const m = merchants[merchantByCustomer.get(customer ?? '') ?? ''];
        if (m && charge.status === 'succeeded') m.paid_cents! += charge.amount_captured - charge.amount_refunded;
      }
    } catch (e) {
      console.error('[get-stripe-mrr] charges failed:', e instanceof Error ? e.message : e);
      for (const m of Object.values(merchants)) m.paid_cents = null;
    }

    return json({ mrr_cents: Math.round(mrr), currency, active_subscriptions: count, merchants });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : 'Unknown error' }, 500);
  }
});
