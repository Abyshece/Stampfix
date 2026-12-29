// supabase/functions/signup-alert/index.ts
//
// Emails the founder the moment a new business signs up, or a new customer
// joins a shop. Called by the database triggers on merchants and cards
// (public.signup_alert_send), which send the same x-digest-secret header as
// the daily digest.
//
//   POST { kind: 'merchant' | 'card', id: uuid, test?: boolean }
//
// Who gets it: admin_settings, key 'signup_alerts', "recipients".
// The customer's email and phone are left out on purpose: they belong to the shop.
//
// Deploy without gateway JWT verification; the function checks the secret itself:
//   supabase functions deploy signup-alert --no-verify-jwt

import { createClient } from 'jsr:@supabase/supabase-js@2';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const ADMIN_URL = 'https://stampfix.app/admin';

function render(title: string, rows: Array<[string, string]>) {
  const shown = rows.filter(([, v]) => v);
  const html = `<!DOCTYPE html><html><body style="margin:0;background:#f6f6f6;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#37352F">
  <div style="max-width:560px;margin:0 auto;padding:28px 18px">
    <div style="background:#fff;border:1px solid #eceae4;border-radius:14px;padding:24px">
      <p style="margin:0;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#999;font-weight:700">Stampfix admin</p>
      <h1 style="margin:8px 0 14px;font-size:20px">${esc(title)}</h1>
      <table style="width:100%;border-collapse:collapse">${shown.map(([k, v]) =>
        `<tr><td style="padding:6px 12px 6px 0;color:#666;font-size:14px;white-space:nowrap">${esc(k)}</td><td style="padding:6px 0;text-align:right;font-weight:700;font-size:15px">${esc(v)}</td></tr>`).join('')}</table>
      <p style="margin:22px 0 0"><a href="${ADMIN_URL}" style="display:inline-block;background:#37352F;color:#fff;text-decoration:none;padding:9px 16px;border-radius:8px;font-size:14px">Open the admin panel</a></p>
    </div>
  </div></body></html>`;
  const text = [title, '', ...shown.map(([k, v]) => `${k}: ${v}`), '', ADMIN_URL].join('\n');
  return { html, text };
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  try {
    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
    const { data: ok } = await db.rpc('admin_digest_secret_ok', { p_secret: req.headers.get('x-digest-secret') ?? '' });
    if (ok !== true) return json({ error: 'Not authorized' }, 401);

    const { kind, id, test } = await req.json();
    let subject: string;
    let rows: Array<[string, string]>;

    if (kind === 'merchant') {
      const { data: m, error } = await db.from('merchants').select('business_name, email, country, merchant_code').eq('id', id).maybeSingle();
      if (error) throw error;
      if (!m) return json({ error: 'Not found' }, 404);
      const { data: auth } = await db.auth.admin.getUserById(id);
      const { count } = await db.from('merchants').select('id', { count: 'exact', head: true }).is('deleted_at', null);
      subject = `New business: ${m.business_name || m.email}`;
      rows = [
        ['Business', m.business_name ?? ''],
        ['Email', m.email],
        ['Phone', String(auth?.user?.user_metadata?.phone ?? '')],
        ['Country', m.country ?? ''],
        ['Code', m.merchant_code ?? ''],
        ['Businesses in total', String(count ?? '')],
      ];
    } else if (kind === 'card') {
      const { data: c, error } = await db.from('cards').select('customer_name, campaign_id, customer_id').eq('id', id).maybeSingle();
      if (error) throw error;
      if (!c) return json({ error: 'Not found' }, 404);
      const { data: shop } = await db.from('campaigns').select('business_name').eq('id', c.campaign_id).maybeSingle();
      const { count } = await db.from('cards').select('id', { count: 'exact', head: true }).eq('campaign_id', c.campaign_id);
      const shopName = shop?.business_name || 'a shop';
      subject = `New customer at ${shopName}: ${c.customer_name}`;
      rows = [
        ['Customer', c.customer_name],
        ['Shop', shopName],
        ['How', c.customer_id ? 'Signed up themselves' : 'Added by the shop'],
        ["Shop's customers in total", String(count ?? '')],
      ];
    } else {
      return json({ error: 'Unknown kind' }, 400);
    }

    const { data: setting } = await db.from('admin_settings').select('value').eq('key', 'signup_alerts').maybeSingle();
    const to: string[] = setting?.value?.recipients ?? [];
    if (!to.length) return json({ sent: false, why: 'No recipients' });

    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`,
        'Content-Type': 'application/json',
        ...(test ? {} : { 'Idempotency-Key': `signup-${kind}-${id}` }),
      },
      body: JSON.stringify({
        from: 'Stampfix <hello@stampfix.app>', to,
        subject: `${test ? '[Test] ' : ''}${subject}`.replace(/\s+/g, ' ').slice(0, 200),
        ...render(subject, rows),
      }),
    });
    if (!r.ok) throw new Error(`Resend ${r.status}: ${(await r.text()).slice(0, 300)}`);
    return json({ sent: true });
  } catch (e) {
    console.error('[signup-alert]', e);
    return json({ error: e instanceof Error ? e.message : String(e) }, 500);
  }
});
