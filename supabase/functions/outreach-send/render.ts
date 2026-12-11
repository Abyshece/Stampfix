// The outreach email as text and HTML. Pure (no Deno, no DOM): outreach-send
// sends what this builds and the admin panel's preview shows the same.
//
// Outreach emails are plain text. A template with {demo_pills} also gets an
// HTML part, where {demo_pills} becomes a row of off-white pill links (the
// emoji brings the colour) to the
// sample demo page of each kind of shop (stampfix.app/demo/<kind>). In the
// text part it becomes a list of those links. With a click code, the links
// carry it (?r=<code>) so the page can report which shop opened it
// (migration 20261221000000_outreach_pill_clicks.sql).
//
// A line that is only [Label](https://address) becomes a button in the HTML
// part ("Label: address" in the text part). A stampfix.app button carries the
// click code too, so a click on it is counted as well.
//
// Formatting (Outreach > Settings has buttons for it): **bold**, *italic*,
// __underline__, [words](https://address) links, a paragraph starting with
// "# " is a heading, and paragraphs whose lines all start with "- " or "1. "
// are lists. A template with {demo_pills} or any formatting gets the HTML part;
// the text part keeps the words without the marks.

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

/** The pills the email shows: all of them but the kinds switched off in Admin > Demo pages. */
export const shownPills = (hidden?: readonly string[] | null) => DEMO_PILLS.filter((p) => !hidden?.includes(p.slug));

const pillsHtml = (ref?: string | null, hidden?: readonly string[] | null) => shownPills(hidden).map((p) =>
  `<a href="${esc(demoPillUrl(p.slug, ref))}" style="display:inline-block;background:#F7F6F3;color:#37352F;border:1px solid #E3E2DE;text-decoration:none;font-weight:600;font-size:14px;line-height:20px;padding:7px 14px;border-radius:999px;margin:0 6px 8px 0;white-space:nowrap">${p.emoji}&nbsp;${esc(p.label)}</a>`,
).join('');

const pillsText = (ref?: string | null, hidden?: readonly string[] | null) => shownPills(hidden).map((p) => `- ${p.label}: ${demoPillUrl(p.slug, ref)}`).join('\n');

const LINK = `color:${INK};text-decoration:underline`;

/** One line as HTML: escaped, links made, then bold, underline and italic. */
const lineHtml = (line: string) => {
  const kept: string[] = [];
  const keep = (html: string) => `\u0000${kept.push(html) - 1}\u0000`;
  const out = esc(line)
    .replace(/\[([^\]\n]{1,200})\]\((https:\/\/[^\s()<>"]+)\)/g, (_m, words: string, href: string) => keep(`<a href="${href}" style="${LINK}">${words}</a>`))
    .replace(/\bhttps:\/\/[^\s<>"\u0000]+[^\s<>".,;:!?)\u0000]|\bstampfix\.app(?:\/[^\s<>"\u0000]*[^\s<>".,;:!?)\u0000])?/g, (m) =>
      keep(`<a href="${m.startsWith('https://') ? m : `https://${m}`}" style="${LINK}">${m}</a>`))
    .replace(/\*\*(?=\S)([^*\n]+?)\*\*/g, '<b>$1</b>')
    .replace(/__(?=\S)([^_\n]+?)__/g, '<u>$1</u>')
    .replace(/(^|[^*\w])\*(?=\S)([^*\n]+?)\*(?!\w)/g, '$1<i>$2</i>');
  return out.replace(/\u0000(\d+)\u0000/g, (_m, i: string) => kept[Number(i)]);
};

/** The text part: the same words without the formatting marks. */
const plainLine = (line: string) => line
  .replace(/^#{1,3}\s+/, '')
  .replace(/\[([^\]\n]{1,200})\]\((https:\/\/[^\s()<>"]+)\)/g, '$1 ($2)')
  .replace(/\*\*(?=\S)([^*\n]+?)\*\*/g, '$1')
  .replace(/__(?=\S)([^_\n]+?)__/g, '$1')
  .replace(/(^|[^*\w])\*(?=\S)([^*\n]+?)\*(?!\w)/g, '$1$2');

const HAS_FORMATTING = /\*\*\S|__\S|\[[^\]\n]+\]\(https:\/\/|^#{1,3}\s|^- \S|^\d{1,2}\. \S/m;

/** A button line: [Label](https://address) on its own. */
const BUTTON_LINE = /^\[([^\]\n]{1,60})\]\((https:\/\/[^\s()<>"]+)\)$/;
const BUTTON_LINES = /^\[([^\]\n]{1,60})\]\((https:\/\/[^\s()<>"]+)\)$/gm;

/** The button's address, with the click code on our own pages. */
const buttonUrl = (href: string, ref?: string | null) =>
  ref && /^https:\/\/stampfix\.app(\/|$)/.test(href) ? `${href}${href.includes('?') ? '&' : '?'}r=${encodeURIComponent(ref)}` : href;

const buttonHtml = (label: string, href: string, ref?: string | null) =>
  `<div style="margin:4px 0 18px"><a href="${esc(buttonUrl(href, ref))}" style="display:inline-block;background:${INK};color:#FFFFFF;text-decoration:none;font-weight:600;font-size:15px;line-height:20px;padding:12px 22px;border-radius:10px">${esc(label)}</a></div>`;

const paragraphs = (text: string, style: string, ref?: string | null, hidden?: readonly string[] | null) => text.trim().split(/\n{2,}/).map((block) => {
  if (block.trim() === PILLS_FIELD) return `<div style="margin:0 0 10px">${pillsHtml(ref, hidden)}</div>`;
  const button = BUTTON_LINE.exec(block.trim());
  if (button) return buttonHtml(button[1], button[2], ref);
  // Within a paragraph, runs of heading, bullet, numbered and plain lines each get their own tag.
  const kind = (l: string) => (/^#{1,3}\s+\S/.test(l) ? 'h' : /^[-•] \S/.test(l) ? 'ul' : /^\d{1,2}\. \S/.test(l) ? 'ol' : 'p');
  const runs: Array<{ k: string; lines: string[] }> = [];
  for (const l of block.trim().split('\n')) {
    const k = kind(l);
    const last = runs[runs.length - 1];
    if (last && last.k === k && k !== 'h') last.lines.push(l); else runs.push({ k, lines: [l] });
  }
  return runs.map(({ k, lines }) => {
    if (k === 'h') return `<h2 style="margin:6px 0 10px;font-size:19px;line-height:1.3;font-weight:700">${lineHtml(lines[0].replace(/^#{1,3}\s+/, ''))}</h2>`;
    if (k === 'ul' || k === 'ol') {
      const mark = k === 'ul' ? /^[-•] / : /^\d{1,2}\. /;
      return `<${k} style="margin:0 0 14px;padding-left:22px">${lines.map((l) => `<li style="margin:0 0 4px">${lineHtml(l.replace(mark, ''))}</li>`).join('')}</${k}>`;
    }
    return `<p style="${style}">${lines.map(lineHtml).join('<br>').replace(esc(PILLS_FIELD), pillsHtml(ref, hidden))}</p>`;
  }).join('');
}).join('');

/**
 * The email for a rendered body (template filled in, footer appended).
 * html is null for a body without {demo_pills} or formatting: it goes out as plain text, as before.
 * When the footer is given and ends the body, it is set small and grey in the HTML.
 * ref: the email's click code for the pill links (none in tests and previews).
 * hiddenPills: the kinds of shop left out of {demo_pills} (Admin > Demo pages).
 */
export function outreachEmail(body: string, subject: string, footer?: string | null, ref?: string | null, hiddenPills?: readonly string[] | null): { text: string; html: string | null } {
  const text = body.replace(/\{demo_pills\}/g, () => pillsText(ref, hiddenPills))
    .replace(BUTTON_LINES, (_m, label: string, href: string) => `${label}: ${buttonUrl(href, ref)}`)
    .split('\n').map(plainLine).join('\n');
  if (!body.includes(PILLS_FIELD) && !HAS_FORMATTING.test(body)) return { text, html: null };
  const foot = footer?.trim() && body.trimEnd().endsWith(footer.trim()) ? footer.trim() : '';
  const main = foot ? body.trimEnd().slice(0, -foot.length) : body;
  const html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
    + `<title>${esc(subject)}</title></head><body style="margin:0;padding:0;background:#FFFFFF">`
    + `<div style="max-width:560px;margin:0 auto;padding:24px 20px;font-family:${FONT};font-size:15px;line-height:1.55;color:${INK}">`
    + paragraphs(main, 'margin:0 0 14px', ref, hiddenPills)
    + (foot ? `<div style="margin-top:28px;padding-top:14px;border-top:1px solid #E9E9E7;font-size:12px;line-height:1.5;color:#787774">${paragraphs(foot, 'margin:0 0 6px')}</div>` : '')
    + '</div></body></html>';
  return { text, html };
}
