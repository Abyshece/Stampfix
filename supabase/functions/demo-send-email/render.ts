// The email a shop gets with its demo page, from Admin > Demo pages. Pure
// (no Deno, no DOM): the demo-send-email function sends what this builds,
// and the admin panel's preview shows the same, so what the preview shows
// is what goes out.
//
// The text comes from the panel's editor as simple HTML: paragraphs, line
// breaks, bold, italic, underline, links (https or mailto) and lists. Any
// other tag is shown as text, never run. Placeholders:
//   {business}     the shop's name
//   {demo_link}    the demo's address as a link (stampfix.app/4821)
//   {demo_button}  a button to the demo (on its own line)

export type DemoLang = 'de' | 'en';

export const DEMO_EMAIL_TEMPLATES: Record<DemoLang, { subject: string; html: string }> = {
  en: {
    subject: 'A demo page for {business}',
    html: '<p>Hi there,</p><p><br></p>'
      + '<p>I made a page for {business} to show what Stampfix could look like for you: your own page with a digital stamp card, with your photos and videos.</p><p><br></p>'
      + '<p>{demo_button}</p><p><br></p>'
      + '<p>Your customers scan one QR code at the counter. Their stamp card goes into Apple Wallet or Google Wallet, with nothing to download. It\'s free for your first 50 customers.</p><p><br></p>'
      + '<p>Any questions? Just reply to this email.</p><p><br></p>'
      + '<p>Abhishek<br>Stampfix</p>',
  },
  de: {
    subject: 'Eine Demo-Seite für {business}',
    html: '<p>Hallo,</p><p><br></p>'
      + '<p>ich habe für {business} eine Seite gebaut, die zeigt, wie Stampfix bei Ihnen aussehen könnte: Ihre eigene Seite mit digitaler Stempelkarte, mit Ihren Fotos und Videos.</p><p><br></p>'
      + '<p>{demo_button}</p><p><br></p>'
      + '<p>Ihre Kunden scannen an der Kasse einen QR-Code. Die Stempelkarte landet in Apple Wallet oder Google Wallet, ganz ohne App. Für Ihre ersten 50 Kunden ist es kostenlos.</p><p><br></p>'
      + '<p>Fragen? Antworten Sie einfach auf diese E-Mail.</p><p><br></p>'
      + '<p>Viele Grüße<br>Abhishek<br>Stampfix</p>',
  },
};

export const DEMO_BUTTON_LABEL: Record<DemoLang, string> = { en: 'See your demo page', de: 'Ihre Demo-Seite ansehen' };

const ADDRESS: Record<DemoLang, string> = {
  en: 'Stampfix (17999658 Canada Inc.), 28-16223 23A Ave, Surrey, BC V3Z 6P4, Canada',
  de: 'Stampfix (17999658 Canada Inc.), 28-16223 23A Ave, Surrey, BC V3Z 6P4, Kanada',
};
const INDIA_PAGE = 'https://stampfix.app/india-privacy';
const WHY: Record<DemoLang, (business: string) => string> = {
  en: (b) => `You get this email because we made a demo page for ${b}.`,
  de: (b) => `Sie erhalten diese E-Mail, weil wir eine Demo-Seite für ${b} erstellt haben.`,
};
const STOP: Record<DemoLang, { lead: string; link: string }> = {
  en: { lead: 'Don\'t want emails from us?', link: 'Unsubscribe' },
  de: { lead: 'Keine E-Mails mehr von uns?', link: 'Abmelden' },
};

// ---- Cleaning the editor's HTML ----------------------------------------------

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const decode = (s: string) => s
  .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0*39;|&apos;/g, '\'')
  .replace(/&#(\d{1,7});/g, (m, n: string) => { const c = Number(n); return c > 0 && c < 0x110000 ? String.fromCodePoint(c) : m; })
  .replace(/&amp;/g, '&');
const SIMPLE = new Set(['p', 'b', 'i', 'u', 'ul', 'ol', 'li']);
export const isSafeHref = (href: string) => /^(https:\/\/[^\s"<>]+|mailto:[^\s"<>@]+@[^\s"<>]+)$/i.test(href);

/**
 * The editor's HTML with only the allowed tags, each in one exact form;
 * everything else (other tags, attributes, scripts) becomes plain text.
 * Tags left open are closed, stray closing tags dropped.
 */
export function cleanEmailHtml(input: string): string {
  let out = '';
  const open: string[] = [];
  const close = (name: string) => {
    if (!open.includes(name)) return;
    while (open.length) { const t = open.pop()!; out += `</${t}>`; if (t === name) break; }
  };
  const text = (s: string) => { out += esc(decode(s)); };
  let last = 0;
  for (const m of input.matchAll(/<[^<>]*>/g)) {
    text(input.slice(last, m.index));
    last = (m.index ?? 0) + m[0].length;
    const tag = m[0];
    const simple = /^<(\/?)([a-z]+)>$/i.exec(tag);
    const name = simple?.[2].toLowerCase() ?? '';
    if (simple && SIMPLE.has(name)) {
      if (simple[1]) close(name);
      else { out += `<${name}>`; open.push(name); }
      continue;
    }
    if (/^<br\s*\/?>$/i.test(tag)) { out += '<br>'; continue; }
    const a = /^<a href="([^"]*)">$/i.exec(tag);
    if (a) {
      const href = decode(a[1]).trim();
      if (isSafeHref(href) && !open.includes('a')) { out += `<a href="${esc(href)}">`; open.push('a'); }
      continue; // an unsafe link keeps its words, not the link
    }
    if (/^<\/a>$/i.test(tag)) { close('a'); continue; }
    text(tag);
  }
  text(input.slice(last));
  while (open.length) out += `</${open.pop()}>`;
  return out;
}

/** The plain-text part: lines, "- " for list items, links as "words (address)". */
export function htmlToText(clean: string): string {
  const lists: Array<{ ordered: boolean; n: number }> = [];
  const s = clean
    .replace(/<a href="([^"]*)">([\s\S]*?)<\/a>/g, (_m, href: string, label: string) => {
      const h = decode(href).replace(/^mailto:/i, '');
      const words = decode(label.replace(/<[^>]*>/g, '')).trim();
      return esc(!words || words === h || `https://${words}` === h || h.endsWith(`//${words}`) ? h : `${words} (${h})`);
    })
    .replace(/<(\/?)(ul|ol|li)>/g, (_m, slash: string, t: string) => {
      if (t === 'li') {
        if (slash) return '\n';
        const l = lists[lists.length - 1];
        if (!l) return '- ';
        l.n += 1;
        return `${'  '.repeat(lists.length - 1)}${l.ordered ? `${l.n}.` : '-'} `;
      }
      if (slash) { lists.pop(); return '\n'; }
      lists.push({ ordered: t === 'ol', n: 0 });
      return '\n';
    })
    .replace(/<br>/g, '\n')
    .replace(/<\/p>/g, '\n')
    .replace(/<[^>]*>/g, '');
  return decode(s).replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

/** Placeholders like {first_line} still in the text: the email isn't finished. */
export function unfilledFields(text: string): string[] {
  return [...new Set([...text.matchAll(/\{([a-z_]+)\}/g)].map((m) => m[1]))];
}

// ---- The whole email -----------------------------------------------------------

const FONT = '-apple-system,BlinkMacSystemFont,\'Segoe UI\',Helvetica,Arial,sans-serif';
const INK = '#37352F';
const BUTTON = `display:inline-block;background:${INK};color:#FFFFFF;text-decoration:none;font-weight:600;font-size:15px;line-height:20px;padding:12px 22px;border-radius:10px`;

export interface DemoEmailInput {
  subject: string;
  /** From the editor; cleaned here. */
  html: string;
  business: string;
  /** https://stampfix.app/4821 */
  link: string;
  lang: DemoLang;
  /** The unsubscribe page for this email. */
  unsubUrl: string;
  /** The shop is in India: the footer links to the India data page. */
  india?: boolean;
}

export interface DemoEmail {
  subject: string;
  html: string;
  text: string;
  /** Unknown placeholders left in the subject or text. */
  missing: string[];
}

export function buildDemoEmail(p: DemoEmailInput): DemoEmail {
  const short = p.link.replace(/^https?:\/\//, '');
  const label = DEMO_BUTTON_LABEL[p.lang];
  const subject = p.subject.replace(/[\r\n]+/g, ' ').trim()
    .replace(/\{business\}/g, () => p.business).replace(/\{demo_link\}/g, () => short).replace(/\{demo_button\}/g, () => short);

  const clean = cleanEmailHtml(p.html);
  const missing = unfilledFields(`${subject}\n${clean.replace(/\{(business|demo_link|demo_button)\}/g, '')}`);
  const link = `<a href="${esc(p.link)}" style="color:${INK};text-decoration:underline">${esc(short)}</a>`;
  const button = `<a href="${esc(p.link)}" style="${BUTTON}">${esc(label)}</a>`;
  const body = clean
    .replace(/<p>\{demo_button\}<\/p>/g, () => `<p style="margin:6px 0">${button}</p>`)
    .replace(/\{demo_button\}/g, () => button)
    .replace(/\{demo_link\}/g, () => link)
    .replace(/\{business\}/g, () => esc(p.business))
    .replace(/<p>/g, '<p style="margin:0">')
    .replace(/<a href="([^"]*)">/g, `<a href="$1" style="color:${INK};text-decoration:underline">`)
    .replace(/<(ul|ol)>/g, '<$1 style="margin:4px 0;padding-left:22px">');

  const why = WHY[p.lang](p.business);
  const stop = STOP[p.lang];
  const india = p.india ? 'Your data and your rights in India:' : '';
  const html = `<!doctype html><html lang="${p.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">`
    + `<title>${esc(subject)}</title></head>`
    + `<body style="margin:0;padding:0;background:#FFFFFF">`
    + `<div style="max-width:560px;margin:0 auto;padding:24px 20px;font-family:${FONT};font-size:15px;line-height:1.55;color:${INK}">`
    + body
    + `<div style="margin-top:32px;padding-top:16px;border-top:1px solid #E9E9E7;font-size:12px;line-height:1.5;color:#787774">`
    + `${esc(ADDRESS[p.lang])}<br>${esc(why)} ${esc(stop.lead)} <a href="${esc(p.unsubUrl)}" style="color:#787774;text-decoration:underline">${esc(stop.link)}</a>`
    + (india ? `<br>${india} <a href="${INDIA_PAGE}" style="color:#787774;text-decoration:underline">stampfix.app/india-privacy</a>` : '')
    + `</div></div></body></html>`;

  const textBody = htmlToText(
    clean.replace(/\{demo_button\}/g, () => esc(`${label}: ${p.link}`)).replace(/\{demo_link\}/g, () => esc(p.link)).replace(/\{business\}/g, () => esc(p.business)),
  );
  const text = `${textBody}\n\n--\n${ADDRESS[p.lang]}\n${why} ${stop.lead} ${stop.link}: ${p.unsubUrl}${india ? `\n${india} ${INDIA_PAGE}` : ''}`;
  return { subject, html, text, missing };
}
