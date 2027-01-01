// supabase/functions/demo-send-email/index.ts
//
// Admin > Demo pages: emails a shop its demo page through Resend, from
// hello@stampfix.app. render.ts builds the email (the panel's preview uses
// the same code). Platform admins only.
//
//   POST { demo_id, to, subject, html, lang, country, consent, key }
//        Checked and logged by admin_demo_email_start() (switched-off demos,
//        blocked addresses, consent where the law asks for it, no repeat
//        within 10 minutes), then sent with a one-click unsubscribe header
//        and a tag so Resend's bounce and spam reports find it again.
//   POST { demo_id, subject, html, lang, test: true }
//        The same email to the signed-in admin's own address, marked [Test].
//        Nothing is logged and its unsubscribe link does nothing.
//
// Secrets: RESEND_API_KEY, SUPABASE_URL, SUPABASE_ANON_KEY
// Optional: DEMO_EMAIL_FROM (default "Abhishek from Stampfix <hello@stampfix.app>"),
//           PUBLIC_APP_ORIGIN (default https://stampfix.app)
// Deploy:  supabase functions deploy demo-send-email

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
import { buildDemoEmail, type DemoLang } from './render.ts';

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const FROM = Deno.env.get('DEMO_EMAIL_FROM') ?? 'Abhishek from Stampfix <hello@stampfix.app>';
const REPLY_TO = 'hello@stampfix.app';
const APP = (Deno.env.get('PUBLIC_APP_ORIGIN') ?? 'https://stampfix.app').replace(/\/+$/, '');

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
/** A refusal from the database ("consent_needed", "Not authorised", ...) as the panel's error code. */
const refused = (message: string) => /Not authorised/.test(message) ? json({ error: 'Forbidden' }, 403) : json({ error: message }, 400);

type Sent = { ok: true; id: string } | { ok: false; error: string };

async function send(p: {
  to: string; subject: string; html: string; text: string; key: string; headers?: Record<string, string>; tag?: string;
}): Promise<Sent> {
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': p.key },
      body: JSON.stringify({
        from: FROM, to: [p.to], reply_to: REPLY_TO, subject: p.subject, html: p.html, text: p.text,
        ...(p.headers ? { headers: p.headers } : {}),
        ...(p.tag ? { tags: [{ name: 'demo_email', value: p.tag }] } : {}),
      }),
    });
    const body = await res.text();
    if (res.ok) { try { return { ok: true, id: String(JSON.parse(body).id ?? '') }; } catch { return { ok: true, id: '' }; } }
    return { ok: false, error: `Resend ${res.status}: ${body.slice(0, 300)}` };
  } catch (e) {
    return { ok: false, error: `network: ${e instanceof Error ? e.message : 'error'}` };
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  if (!RESEND_API_KEY) return json({ error: 'not_configured' }, 500);

  const userClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  });
  const { data: { user } } = await userClient.auth.getUser();
  if (!user) return json({ error: 'Not authenticated' }, 401);
  const { data: isAdmin } = await userClient.rpc('is_platform_admin');
  if (isAdmin !== true) return json({ error: 'Forbidden' }, 403);

  const b = await req.json().catch(() => ({}));
  const demoId = String(b.demo_id ?? '');
  const lang: DemoLang = b.lang === 'en' ? 'en' : 'de';
  const subject = String(b.subject ?? '').replace(/[\r\n]+/g, ' ').trim();
  const html = String(b.html ?? '');
  if (!/^[0-9a-f-]{36}$/i.test(demoId)) return json({ error: 'bad_request' }, 400);
  if (!subject || subject.length > 200 || !html.trim() || html.length > 30000) return json({ error: 'empty_or_too_long' }, 400);

  const { data: info, error: infoErr } = await userClient.rpc('admin_demo_email_info', { p_demo: demoId });
  if (infoErr) return refused(infoErr.message);
  const demo = (info as { demo: { code: string; business_name: string } }).demo;
  const link = `${APP}/${demo.code}`;
  const india = b.country === 'IN';

  if (b.test === true) {
    if (!user.email) return json({ error: 'no_own_email' }, 400);
    const email = buildDemoEmail({ subject, html, business: demo.business_name, link, lang, unsubUrl: `${APP}/stop-emails`, india });
    if (email.missing.length) return json({ error: `unfilled:${email.missing.join(',')}` }, 400);
    const sent = await send({ to: user.email, subject: `[Test] ${email.subject}`, html: email.html, text: email.text, key: `demo-test-${crypto.randomUUID()}` });
    return sent.ok ? json({ ok: true, to: user.email }) : json({ error: 'send_failed', detail: sent.error }, 502);
  }

  const key = String(b.key ?? '');
  if (!/^[0-9a-zA-Z-]{8,64}$/.test(key)) return json({ error: 'bad_request' }, 400);
  const to = String(b.to ?? '').trim().toLowerCase();
  const token = crypto.randomUUID();
  const email = buildDemoEmail({ subject, html, business: demo.business_name, link, lang, unsubUrl: `${APP}/stop-emails?t=${token}`, india });
  if (email.missing.length) return json({ error: `unfilled:${email.missing.join(',')}` }, 400);

  const { data: start, error: startErr } = await userClient.rpc('admin_demo_email_start', {
    p_demo: demoId, p_to: to, p_subject: email.subject, p_html: email.html, p_text: email.text, p_lang: lang,
    p_country: typeof b.country === 'string' && b.country ? b.country : null, p_consent: b.consent === true, p_token: token,
  });
  if (startErr) return refused(startErr.message);
  const id = String((start as { id: string }).id);

  const oneClick = `${SUPABASE_URL}/functions/v1/outreach-unsubscribe?t=${token}`;
  const sent = await send({
    to, subject: email.subject, html: email.html, text: email.text, key: `demo-email-${key}`, tag: id,
    headers: { 'List-Unsubscribe': `<${oneClick}>, <mailto:${REPLY_TO}?subject=unsubscribe>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
  });
  await userClient.rpc('admin_demo_email_finish', { p_id: id, p_resend_id: sent.ok ? sent.id : '', p_error: sent.ok ? null : sent.error });
  return sent.ok ? json({ ok: true, id, to }) : json({ error: 'send_failed', detail: sent.error }, 502);
});
