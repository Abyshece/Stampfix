import { supabase } from './supabase';
import { isSafeHref } from '../../supabase/functions/demo-send-email/render';

// Admin > Demo pages: emailing a shop its demo. The demo-send-email function
// sends it; the database checks and logs it (supabase/migrations/
// 20261217000000_demo_emails.sql). No AI: the team writes the text.

export type DemoEmailStatus = 'sending' | 'sent' | 'failed' | 'bounced' | 'complained';

export interface DemoEmailSent {
  id: string;
  to: string;
  subject: string;
  status: DemoEmailStatus;
  error: string | null;
  consent: boolean;
  country: string | null;
  sent_by_email: string | null;
  created_at: string;
}

export interface DemoEmailInfo {
  demo: { id: string; code: string; business_name: string; lang: 'de' | 'en'; expired: boolean; views: number; last_viewed_at: string | null };
  lead: { email: string | null; country: string | null; email_source?: string | null; email_status: string; outreach_queued: boolean; suppressed: boolean } | null;
  history: DemoEmailSent[];
  templates: Partial<Record<'de' | 'en', { subject: string; body_html: string }>>;
}

export interface DemoEmailLogLine { last_at: string; last_status: DemoEmailStatus; count: number }

const sqlMissing = (m: string) => /admin_demo_email|does not exist|Could not find the function/i.test(m);

export async function demoEmailInfo(demoId: string): Promise<DemoEmailInfo> {
  const { data, error } = await supabase.rpc('admin_demo_email_info', { p_demo: demoId });
  if (error) throw new Error(sqlMissing(error.message) ? 'Run the demo email SQL in Supabase first.' : error.message);
  return data as DemoEmailInfo;
}

/** When each demo was last emailed, by demo id. Empty when the SQL isn't run yet. */
export async function demoEmailLog(): Promise<Record<string, DemoEmailLogLine>> {
  const { data, error } = await supabase.rpc('admin_demo_email_log');
  if (error || !Array.isArray(data)) return {};
  return Object.fromEntries((data as Array<DemoEmailLogLine & { demo_id: string }>).map(({ demo_id, ...l }) => [demo_id, l]));
}

/** Saves the default text for a language; null subject: back to the built-in text. */
export async function saveDemoEmailTemplate(lang: 'de' | 'en', subject: string | null, html: string | null): Promise<void> {
  const { error } = await supabase.rpc('admin_demo_email_save_template', { p_lang: lang, p_subject: subject, p_html: html });
  if (error) throw new Error(error.message);
}

const SEND_ERRORS: Record<string, string> = {
  consent_needed: 'Tick that the shop agreed to get this email first.',
  suppressed: "This address unsubscribed, bounced or reported spam before. It can't be emailed again.",
  lead_stopped: "This shop's Outreach lead stopped emails (unsubscribed, bounced, reported spam or not interested).",
  duplicate_recent: 'This demo was emailed in the last 10 minutes. Check the list below before sending again.',
  daily_limit: '50 demo emails went out in the last 24 hours. Please wait before sending more.',
  demo_off: 'This demo is switched off. Extend it first.',
  bad_email: "That email address doesn't look right.",
  bad_country: 'Please choose the country again.',
  not_found: 'This demo no longer exists.',
  empty_or_too_long: 'Please write a subject and a message.',
  not_configured: "Sending isn't set up (RESEND_API_KEY is missing).",
  no_own_email: 'Your admin login has no email address for the test.',
  Forbidden: 'Only full admins can send emails.',
  'Not authenticated': 'Please sign in again.',
};

export async function sendDemoEmail(body: {
  demo_id: string; subject: string; html: string; lang: 'de' | 'en';
  to?: string; country?: string | null; consent?: boolean; key?: string; test?: boolean;
}): Promise<{ to: string }> {
  const { data, error } = await supabase.functions.invoke('demo-send-email', { body });
  if (error) {
    let code = error.message;
    let detail = '';
    const ctx = (error as { context?: Response }).context;
    if (ctx && typeof ctx.json === 'function') {
      try { const j = (await ctx.json()) as { error?: string; detail?: string; message?: string }; code = j.error ?? j.message ?? code; detail = j.detail ?? ''; } catch { /* keep the generic one */ }
    }
    if (/Failed to send a request|FunctionsFetchError/i.test(code) || /^Requested function was not found/i.test(code)) {
      throw new Error("Sending isn't switched on yet (the demo-send-email function is missing).");
    }
    if (code.startsWith('unfilled:')) throw new Error(`Fill in or remove ${code.slice(9).split(',').map((f: string) => `{${f}}`).join(', ')} first.`);
    if (code === 'send_failed') throw new Error(`Resend didn't take the email. ${detail}`.trim());
    if (sqlMissing(code)) throw new Error('Run the demo email SQL in Supabase first.');
    throw new Error(SEND_ERRORS[code] ?? `Something went wrong (${code}).`);
  }
  return data as { to: string };
}

// ---- The editor's text as simple HTML ---------------------------------------------

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const BLOCKS = new Set(['DIV', 'P', 'UL', 'OL', 'LI', 'H1', 'H2', 'H3', 'H4', 'BLOCKQUOTE', 'PRE']);

/**
 * What the editor holds, as the simple HTML the email is built from: a
 * paragraph per line, bold, italic, underline, https and mailto links and
 * lists. Everything else is reduced to its text (render.ts checks again).
 */
export function editorToHtml(root: HTMLElement): string {
  const inline = (n: Node): string => {
    if (n.nodeType === Node.TEXT_NODE) return esc((n.textContent ?? '').replace(/ /g, ' '));
    if (!(n instanceof HTMLElement)) return '';
    const kids = [...n.childNodes].map(inline).join('');
    const wrap = (t: string) => (kids ? `<${t}>${kids}</${t}>` : '');
    switch (n.tagName) {
      case 'BR': return '<br>';
      case 'B': case 'STRONG': return wrap('b');
      case 'I': case 'EM': return wrap('i');
      case 'U': return wrap('u');
      case 'A': { const href = (n.getAttribute('href') ?? '').trim(); return isSafeHref(href) ? `<a href="${esc(href)}">${kids}</a>` : kids; }
      default: return BLOCKS.has(n.tagName) ? blocks(n) : kids;
    }
  };
  const list = (el: HTMLElement): string => {
    const t = el.tagName === 'OL' ? 'ol' : 'ul';
    const items = [...el.children].filter((c) => c.tagName === 'LI').map((li) => `<li>${[...li.childNodes].map((c) =>
      c instanceof HTMLElement && (c.tagName === 'UL' || c.tagName === 'OL') ? list(c) : inline(c)).join('')}</li>`);
    return items.length ? `<${t}>${items.join('')}</${t}>` : '';
  };
  const blocks = (parent: Node): string => {
    let html = '';
    let run = '';
    const flush = () => { if (run) { html += `<p>${run}</p>`; run = ''; } };
    for (const n of parent.childNodes) {
      if (n instanceof HTMLElement && BLOCKS.has(n.tagName)) {
        flush();
        if (n.tagName === 'UL' || n.tagName === 'OL') html += list(n);
        else if ([...n.children].some((c) => BLOCKS.has(c.tagName))) html += blocks(n);
        else html += `<p>${[...n.childNodes].map(inline).join('') || '<br>'}</p>`;
      } else {
        run += inline(n);
      }
    }
    flush();
    return html;
  };
  return blocks(root);
}
