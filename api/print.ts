// Vercel Edge Function: receipt printers ask here for new orders.
// A printer is set up with https://stampfix.app/print/<token> (see vercel.json)
// and calls it every few seconds. Star printers speak CloudPRNT, Epson printers
// Server Direct Print; the queue is in the database (receipt_printers migration).
import { epsonSlip, starSlip, type SlipJob } from './_slip';

export const config = { runtime: 'edge' };

const STAR_TYPE = 'application/vnd.star.starprnt';

class Down extends Error {}

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T | null> {
  const env = (globalThis as any).process?.env ?? {};
  const url = env.VITE_SUPABASE_URL || env.SUPABASE_URL;
  const key = env.VITE_SUPABASE_ANON_KEY || env.SUPABASE_ANON_KEY;
  if (!url || !key) throw new Down('not configured');
  const r = await fetch(`${url}/rest/v1/rpc/${fn}`, {
    method: 'POST', headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(args),
  });
  if (!r.ok) throw new Down(`${fn} ${r.status}`);
  const text = await r.text();
  return text ? (JSON.parse(text) as T) : null;
}

type Next = { brand: 'star' | 'epson'; job: SlipJob | null };
type State = 'ok' | 'paper' | 'cover' | 'error';

const send = (body: string | Uint8Array, type: string) => {
  const bytes = typeof body === 'string' ? new TextEncoder().encode(body) : body;
  return new Response(bytes as BodyInit, { headers: { 'Content-Type': type, 'Content-Length': String(bytes.length), 'Cache-Control': 'no-store' } });
};
const empty = (status = 200) => new Response(null, { status, headers: { 'Content-Length': '0', 'Cache-Control': 'no-store' } });

const jobId = (v: string | null | undefined) => (v && /^\d{1,15}$/.test(v) ? Number(v) : null);
const decode = (s: string) => { try { return decodeURIComponent(s); } catch { return s; } };

/** Star's status, e.g. "200 OK" or "410 Out of paper". */
function starState(code: string): State {
  if (/^2/.test(code) || /^ok/i.test(code)) return 'ok';
  if (/^41/.test(code)) return 'paper';
  if (/^420/.test(code)) return 'cover';
  return 'error';
}

async function star(req: Request, token: string, q: URLSearchParams): Promise<Response> {
  if (req.method === 'POST') {
    const body = (await req.json().catch(() => ({}))) as { statusCode?: string; printingInProgress?: boolean };
    const state = starState(decode(String(body.statusCode ?? '200')));
    const next = await rpc<Next>('printer_next', { p_token: token, p_state: state });
    if (!next) return empty(404);
    const ready = !!next.job && state === 'ok' && !body.printingInProgress;
    return send(JSON.stringify(ready ? { jobReady: true, mediaTypes: [STAR_TYPE], jobToken: String(next.job!.id) } : { jobReady: false }), 'application/json');
  }
  if (req.method === 'GET') {
    const next = await rpc<Next>('printer_next', { p_token: token, p_take: true, p_job: jobId(q.get('token')) });
    return next?.job ? send(starSlip(next.job), STAR_TYPE) : empty(404);
  }
  if (req.method === 'DELETE') {
    const code = decode(q.get('code') ?? '');
    const state = starState(code);
    // 51x and 521: this slip can't be printed at all. Anything else is worth another try.
    const result = state === 'ok' ? 'printed' : /^(51|521)/.test(code) ? 'failed' : 'retry';
    await rpc('printer_done', { p_token: token, p_job: jobId(q.get('token')), p_result: result, p_state: state });
    return empty();
  }
  return empty(405);
}

async function epson(token: string, form: URLSearchParams): Promise<Response> {
  if (form.get('ConnectionType') === 'SetResponse') {
    const file = form.get('ResponseFile') ?? '';
    // With "URL Encode" on in the printer, the file is encoded twice.
    const answer = file.includes('<') ? file : decode(file);
    const ok = /<response\b[^>]*\bsuccess="(true|1)"/.test(answer);
    const code = answer.match(/<response\b[^>]*\bcode="([^"]*)"/)?.[1] ?? '';
    const state: State = ok ? 'ok' : /REC_EMPTY/.test(code) ? 'paper' : /COVER_OPEN/.test(code) ? 'cover' : 'error';
    const result = ok ? 'printed' : /SchemaError|InvalidJob/i.test(code) ? 'failed' : 'retry';
    await rpc('printer_done', { p_token: token, p_job: jobId(answer.match(/<printjobid>\s*(\d+)\s*</)?.[1]), p_result: result, p_state: state });
    return empty();
  }
  const next = await rpc<Next>('printer_next', { p_token: token, p_take: true });
  if (!next) return empty(404);
  return next.job ? send(epsonSlip(next.job), 'text/xml; charset=utf-8') : empty();
}

export default async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const token = url.searchParams.get('k') ?? url.pathname.match(/\/print\/([0-9a-f]+)/)?.[1] ?? '';
  if (!/^[0-9a-f]{24}$/.test(token)) return empty(404);
  try {
    // Epson posts a form, Star posts JSON.
    if (req.method === 'POST' && (req.headers.get('content-type') ?? '').includes('form')) {
      return await epson(token, new URLSearchParams(await req.text()));
    }
    return await star(req, token, url.searchParams);
  } catch (e) {
    // The printer asks again in a few seconds.
    console.error('[print]', (e as Error).message);
    return empty(503);
  }
}
