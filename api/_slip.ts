// The order slip, laid out once and written in each printer's own format:
// StarPRNT commands (Star) or ePOS-Print XML (Epson).

export interface SlipJob {
  id: number; paper: number; lang: string; tz: string; show_prices: boolean; copies: number;
  business_name: string; country: string | null; created_at: string;
  /** null: a test slip. */
  order: null | {
    number: number; table: string | null; name: string | null; note: string | null;
    total: number; discount: number; coupon: string | null;
    items: Array<{ name: string; quantity: number; price: number }>;
  };
}

/** One printed line. big: double width and height (half as many characters fit); tall: double height. */
interface Line { text: string; size?: 'big' | 'tall'; bold?: boolean; center?: boolean }

const WORDS = {
  en: {
    order: 'Order', table: 'Table', counter: 'Counter pickup', name: 'Name', note: 'Note', total: 'Total', coupon: 'Coupon',
    foot: 'Order slip, not a receipt', test: 'Test slip', works: 'Your printer is connected.', next: 'New table orders print here by themselves.',
  },
  de: {
    order: 'Bestellung', table: 'Tisch', counter: 'Abholung an der Theke', name: 'Name', note: 'Hinweis', total: 'Summe', coupon: 'Gutschein',
    foot: 'Bestellbon, kein Kassenbeleg', test: 'Testbon', works: 'Ihr Drucker ist verbunden.', next: 'Neue Tischbestellungen werden hier automatisch gedruckt.',
  },
};

/** Breaks text into lines of at most `width` characters, at spaces where possible. */
function wrap(text: string, width: number): string[] {
  const out: string[] = [];
  let line = '';
  for (let word of text.replace(/\s+/g, ' ').trim().split(' ')) {
    if (line && line.length + 1 + word.length > width) { out.push(line); line = ''; }
    while (word.length > width) { out.push(word.slice(0, width)); word = word.slice(width); }
    line = line ? `${line} ${word}` : word;
  }
  if (line) out.push(line);
  return out;
}

export function slipLines(job: SlipJob): Line[] {
  const w = WORDS[job.lang === 'de' ? 'de' : 'en'];
  // Characters that fit on every supported model, also the narrower ones.
  const width = job.paper === 58 ? 30 : 42;
  const rule: Line = { text: '-'.repeat(width) };
  const out: Line[] = [];
  const add = (text: string, style: Omit<Line, 'text'> = {}) => {
    for (const l of wrap(text, style.size === 'big' ? Math.floor(width / 2) : width)) out.push({ text: l, ...style });
  };
  // Text on the left, amount on the right; long text runs on underneath.
  const row = (left: string, right: string, indent: number, style: Omit<Line, 'text'> = {}) => {
    const room = width - (right ? right.length + 1 : 0);
    wrap(left, room - indent).forEach((l, i) => {
      const text = i === 0 ? l : ' '.repeat(indent) + l;
      out.push({ text: i === 0 && right ? text.padEnd(width - right.length) + right : text, ...style });
    });
  };
  const locale = job.lang === 'de' ? 'de-DE' : 'en-CA';
  const money = (n: number) => (job.country === 'DE' ? '€' : 'CA$')
    + Number(n).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const when = (() => {
    const opts: Intl.DateTimeFormatOptions = { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false };
    const d = new Date(job.created_at);
    try { return d.toLocaleString(locale, { ...opts, timeZone: job.tz }); } catch { return d.toLocaleString(locale, { ...opts, timeZone: 'UTC' }); }
  })();

  add(job.business_name, { bold: true, center: true });
  add(when, { center: true });
  out.push(rule);

  const o = job.order;
  if (!o) {
    add(w.test, { size: 'big', bold: true, center: true });
    out.push({ text: '' });
    add(w.works, { center: true });
    add(w.next, { center: true });
    add('Ä Ö Ü ä ö ü ß é €', { center: true });
    return out;
  }
  // Tables are mostly numbers ("5"), sometimes names ("Terrace 1").
  add(o.table ? (/^\d+$/.test(o.table) ? `${w.table} ${o.table}` : o.table) : w.counter, { size: 'big', bold: true, center: true });
  add(`${w.order} #${o.number}`, { size: 'tall', bold: true, center: true });
  if (o.name) add(`${w.name}: ${o.name}`, { center: true });
  out.push(rule);
  for (const it of o.items) {
    const qty = `${it.quantity}x `;
    row(qty + it.name, job.show_prices ? money(it.price * it.quantity) : '', qty.length, { size: 'tall', bold: true });
  }
  if (o.note) {
    out.push(rule);
    add(`${w.note}: ${o.note}`, { size: 'tall' });
  }
  if (job.show_prices) {
    out.push(rule);
    if (Number(o.discount) > 0) row(`${w.coupon} ${o.coupon ?? ''}`.trim(), `-${money(o.discount)}`, 0);
    row(w.total, money(o.total), 0, { size: 'tall', bold: true });
  }
  out.push({ text: '' });
  add(w.foot, { center: true });
  return out;
}

// ---- Star -------------------------------------------------------------------

// Code page 858: Western European letters and the euro sign, from 0x80 up.
const CP858 = 'ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜø£Ø×ƒáíóúñÑªº¿®¬½¼¡«»░▒▓│┤ÁÂÀ©╣║╗╝¢¥┐└┴┬├─┼ãÃ╚╔╩╦╠═╬¤ðÐÊËÈ€ÍÎÏ┘┌█▄¦Ì▀ÓßÔÒõÕµþÞÚÛÙýÝ¯´\u00AD±‗¾¶§÷¸°¨·¹³²■\u00A0';
const PLAIN: Record<string, string> = { '’': "'", '‘': "'", '“': '"', '”': '"', '„': '"', '–': '-', '—': '-', '…': '.', '•': '*', 'ł': 'l', 'Ł': 'L', 'ı': 'i', 'œ': 'o', 'Œ': 'O' };

function cp858(text: string): number[] {
  return [...text.normalize('NFC')].map((ch) => {
    const code = (c: string) => (c >= ' ' && c <= '~' ? c.charCodeAt(0) : c && CP858.includes(c) ? 0x80 + CP858.indexOf(c) : 0);
    // Letters the printer doesn't have lose their accent ("ş" -> "s").
    return code(ch) || code(PLAIN[ch] ?? '') || code(ch.normalize('NFD')[0]) || 0x3f;
  });
}

export function starSlip(job: SlipJob): Uint8Array {
  const ESC = 0x1b, GS = 0x1d;
  const out: number[] = [];
  for (let copy = 0; copy < job.copies; copy++) {
    out.push(ESC, 0x40, ESC, GS, 0x74, 4); // reset, code page 858
    for (const l of slipLines(job)) {
      out.push(ESC, GS, 0x61, l.center ? 1 : 0);
      out.push(ESC, 0x69, l.size ? 1 : 0, l.size === 'big' ? 1 : 0);
      out.push(ESC, l.bold ? 0x45 : 0x46);
      out.push(...cp858(l.text), 0x0a);
    }
    out.push(ESC, 0x64, 2); // feed and cut
  }
  return new Uint8Array(out);
}

// ---- Epson ------------------------------------------------------------------

const xml = (s: string) => s
  // eslint-disable-next-line no-control-regex
  .replace(/[\u0000-\u001f]/g, ' ')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function epsonSlip(job: SlipJob): string {
  const lines = slipLines(job).map((l) => `<text align="${l.center ? 'center' : 'left'}" width="${l.size === 'big' ? 2 : 1}" height="${l.size ? 2 : 1}" em="${l.bold ? 'true' : 'false'}">${xml(l.text)}&#10;</text>`).join('');
  const page = `<text lang="${job.lang === 'de' ? 'de' : 'en'}"/>${lines}<cut type="feed"/>`;
  return '<?xml version="1.0" encoding="utf-8"?>'
    + '<PrintRequestInfo Version="2.00"><ePOSPrint>'
    + `<Parameter><devid>local_printer</devid><timeout>10000</timeout><printjobid>${job.id}</printjobid></Parameter>`
    + `<PrintData><epos-print xmlns="http://www.epson-pos.com/schemas/2011/03/epos-print">${page.repeat(job.copies)}</epos-print></PrintData>`
    + '</ePOSPrint></PrintRequestInfo>';
}
