// The outreach email as text and HTML. Pure (no Deno, no DOM): outreach-send
// sends what this builds and the admin panel's preview shows the same.
//
// Outreach emails are plain text. A template with {demo_pills} also gets an
// HTML part, where {demo_pills} becomes a row of colourful links to the
// sample demo page of each kind of shop (stampfix.app/demo/<kind>). In the
// text part it becomes a list of those links. With a click code, the links
// carry it (?r=<code>) so the page can report which shop opened it
// (migration 20261221000000_outreach_pill_clicks.sql).
//
// A line that is only [Label](https://address) becomes a button in the HTML
// part ("Label: address" in the text part). A stampfix.app button carries the
// click code too, so a click on it is counted as well.

export interface DemoPill { slug: string; label: string; emoji: string; bg: string; ink: string }

/** One sample demo page per kind of shop, in the order the email shows them. */
export const DEMO_PILLS: DemoPill[] = [
  { slug: 'cafe', label: 'Café', emoji: '☕', bg: '#F97316', ink: '#FFFFFF' },
  { slug: 'bakery', label: 'Bakery', emoji: '🥐', bg: '#FBBF24', ink: '#3B2A05' },
  { slug: 'pizzeria', label: 'Pizzeria', emoji: '🍕', bg: '#EF4444', ink: '#FFFFFF' },
  { slug: 'restaurant', label: 'Restaurant', emoji: '🍽️', bg: '#059669', ink: '#FFFFFF' },
  { slug: 'snack-bar', label: 'Snack bar', emoji: '🌯', bg: '#7C3AED', ink: '#FFFFFF' },
  { slug: 'ice-cream', label: 'Ice cream shop', emoji: '🍦', bg: '#EC4899', ink: '#FFFFFF' },
  { slug: 'florist', label: 'Florist', emoji: '💐', bg: '#84CC16', ink: '#1A2E05' },
  { slug: 'hair-salon', label: 'Hair salon', emoji: '💇', bg: '#2563EB', ink: '#FFFFFF' },
  { slug: 'nail-studio', label: 'Nail studio', emoji: '💅', bg: '#C026D3', ink: '#FFFFFF' },
  { slug: 'dog-groomer', label: 'Dog groomer', emoji: '🐶', bg: '#06B6D4', ink: '#062E36' },
];

export const demoPillUrl = (slug: string, ref?: string | null) => `https://stampfix.app/demo/${slug}${ref ? `?r=${encodeURIComponent(ref)}` : ''}`;

export const PILLS_FIELD = '{demo_pills}';

const FONT = '-apple-system,BlinkMacSystemFont,\'Segoe UI\',Helvetica,Arial,sans-serif';
const INK = '#37352F';
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const pillsHtml = (ref?: string | null) => DEMO_PILLS.map((p) =>
  `<a href="${esc(demoPillUrl(p.slug, ref))}" style="display:inline-block;background:${p.bg};color:${p.ink};text-decoration:none;font-weight:600;font-size:14px;line-height:20px;padding:8px 14px;border-radius:999px;margin:0 6px 8px 0;white-space:nowrap">${p.emoji}&nbsp;${esc(p.label)}</a>`,
).join('');

const pillsText = (ref?: string | null) => DEMO_PILLS.map((p) => `- ${p.label}: ${demoPillUrl(p.slug, ref)}`).join('\n');

/** Escapes a line and turns https links and stampfix.app addresses into links. */
const lineHtml = (s: string) => esc(s).replace(/\bhttps:\/\/[^\s<>"]+[^\s<>".,;:!?)]|\bstampfix\.app(?:\/[^\s<>"]*[^\s<>".,;:!?)])?/g, (m) =>
  `<a href="${m.startsWith('https://') ? m : `https://${m}`}" style="color:${INK};text-decoration:underline">${m}</a>`);

/** A button line: [Label](https://address) on its own. */
const BUTTON_LINE = /^\[([^\]\n]{1,60})\]\((https:\/\/[^\s()<>"]+)\)$/;
const BUTTON_LINES = /^\[([^\]\n]{1,60})\]\((https:\/\/[^\s()<>"]+)\)$/gm;

/** The button's address, with the click code on our own pages. */
const buttonUrl = (href: string, ref?: string | null) =>
  ref && /^https:\/\/stampfix\.app(\/|$)/.test(href) ? `${href}${href.includes('?') ? '&' : '?'}r=${encodeURIComponent(ref)}` : href;

const buttonHtml = (label: string, href: string, ref?: string | null) =>
  `<div style="margin:4px 0 18px"><a href="${esc(buttonUrl(href, ref))}" style="display:inline-block;background:${INK};color:#FFFFFF;text-decoration:none;font-weight:600;font-size:15px;line-height:20px;padding:12px 22px;border-radius:10px">${esc(label)}</a></div>`;

const paragraphs = (text: string, style: string, ref?: string | null) => text.trim().split(/\n{2,}/).map((block) => {
  if (block.trim() === PILLS_FIELD) return `<div style="margin:0 0 10px">${pillsHtml(ref)}</div>`;
  const button = BUTTON_LINE.exec(block.trim());
  if (button) return buttonHtml(button[1], button[2], ref);
  return `<p style="${style}">${block.split('\n').map(lineHtml).join('<br>').replace(esc(PILLS_FIELD), pillsHtml(ref))}</p>`;
}).join('');

/**
 * The email for a rendered body (template filled in, footer appended).
 * html is null for a body without {demo_pills}: it goes out as plain text, as before.
 * When the footer is given and ends the body, it is set small and grey in the HTML.
 * ref: the email's click code for the pill links (none in tests and previews).
 */
export function outreachEmail(body: string, subject: string, footer?: string | null, ref?: string | null): { text: string; html: string | null } {
  const text = body.replace(/\{demo_pills\}/g, () => pillsText(ref))
    .replace(BUTTON_LINES, (_m, label: string, href: string) => `${label}: ${buttonUrl(href, ref)}`);
  if (!body.includes(PILLS_FIELD)) return { text, html: null };
  const foot = footer?.trim() && body.trimEnd().endsWith(footer.trim()) ? footer.trim() : '';
  const main = foot ? body.trimEnd().slice(0, -foot.length) : body;
  const html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
    + `<title>${esc(subject)}</title></head><body style="margin:0;padding:0;background:#FFFFFF">`
    + `<div style="max-width:560px;margin:0 auto;padding:24px 20px;font-family:${FONT};font-size:15px;line-height:1.55;color:${INK}">`
    + paragraphs(main, 'margin:0 0 14px', ref)
    + (foot ? `<div style="margin-top:28px;padding-top:14px;border-top:1px solid #E9E9E7;font-size:12px;line-height:1.5;color:#787774">${paragraphs(foot, 'margin:0 0 6px')}</div>` : '')
    + '</div></body></html>';
  return { text, html };
}
