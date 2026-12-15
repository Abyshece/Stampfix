/**
 * Pre-cut label sheets: the sticker printed into each label of a store-bought
 * sheet (2 x 4 and the other common sizes), as a PDF at exact millimetres, so
 * the print lines up with the cuts. Every sheet here has its labels centred on
 * the page, which is how label makers lay them out, so the margins follow from
 * the page, label size and gaps.
 */

export type PageSize = 'a4' | 'letter';
const PAGE_MM: Record<PageSize, { w: number; h: number }> = { a4: { w: 210, h: 297 }, letter: { w: 215.9, h: 279.4 } };

export interface LabelLayout {
  page: PageSize;
  cols: number;
  rows: number;
  /** Label width and height, mm. */
  w: number;
  h: number;
  /** Space between labels, mm (0 for sheets with no gaps). */
  gapX: number;
  gapY: number;
}

export interface LabelPreset extends LabelLayout {
  id: string;
  /** Brand codes or "no margins", shown after the size. */
  note: string;
}

export const LABEL_PRESETS: LabelPreset[] = [
  { id: 'a4-8', page: 'a4', cols: 2, rows: 4, w: 99.1, h: 67.7, gapX: 2.5, gapY: 0, note: 'Avery L7165' },
  { id: 'a4-8-edge', page: 'a4', cols: 2, rows: 4, w: 105, h: 74, gapX: 0, gapY: 0, note: 'edge' },
  { id: 'a4-10', page: 'a4', cols: 2, rows: 5, w: 99.1, h: 57, gapX: 2.5, gapY: 0, note: 'Avery L7173' },
  { id: 'a4-6', page: 'a4', cols: 2, rows: 3, w: 99.1, h: 93.1, gapX: 2.5, gapY: 0, note: 'Avery L7166' },
  { id: 'a4-6-edge', page: 'a4', cols: 2, rows: 3, w: 105, h: 99, gapX: 0, gapY: 0, note: 'edge' },
  { id: 'a4-4', page: 'a4', cols: 2, rows: 2, w: 99.1, h: 139, gapX: 2.5, gapY: 0, note: 'Avery L7169' },
  { id: 'a4-4-edge', page: 'a4', cols: 2, rows: 2, w: 105, h: 148.5, gapX: 0, gapY: 0, note: 'edge' },
  { id: 'letter-10', page: 'letter', cols: 2, rows: 5, w: 101.6, h: 50.8, gapX: 4.76, gapY: 0, note: 'Avery 5163' },
  { id: 'letter-6', page: 'letter', cols: 2, rows: 3, w: 101.6, h: 84.67, gapX: 4.76, gapY: 0, note: 'Avery 5164' },
];

/** Blank space kept inside each label: printers can't reach the paper's edge and cuts drift a little. */
const SAFE_MM = 3;
/** The sticker is drawn for 125 x 50 mm; don't blow it up much past that. */
const MAX_SCALE = 1.2;

export interface Placement { x: number; y: number; w: number; h: number }

/** Where each label sits on the page (mm), row by row; null when the labels don't fit the page. */
export function labelCells(l: LabelLayout): Placement[] | null {
  const page = PAGE_MM[l.page];
  const left = (page.w - l.cols * l.w - (l.cols - 1) * l.gapX) / 2;
  const top = (page.h - l.rows * l.h - (l.rows - 1) * l.gapY) / 2;
  if (!(l.cols >= 1 && l.rows >= 1 && l.w > 0 && l.h > 0) || left < -0.01 || top < -0.01) return null;
  const out: Placement[] = [];
  for (let r = 0; r < l.rows; r++) for (let c = 0; c < l.cols; c++) {
    out.push({ x: left + c * (l.w + l.gapX), y: top + r * (l.h + l.gapY), w: l.w, h: l.h });
  }
  return out;
}

/**
 * The sticker's size inside one label (mm), centred, and whether it is turned
 * a quarter turn: tall labels fit a much bigger sticker on its side.
 */
export function stickerFit(labelW: number, labelH: number, stickerW: number, stickerH: number): { w: number; h: number; rotated: boolean } {
  const aw = Math.max(1, labelW - 2 * SAFE_MM), ah = Math.max(1, labelH - 2 * SAFE_MM);
  const upright = Math.min(aw / stickerW, ah / stickerH, MAX_SCALE);
  const turned = Math.min(aw / stickerH, ah / stickerW, MAX_SCALE);
  return turned > upright * 1.05
    ? { w: stickerH * turned, h: stickerW * turned, rotated: true }
    : { w: stickerW * upright, h: stickerH * upright, rotated: false };
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsDataURL(blob); });
}

/** The picture a quarter turn clockwise, as a PNG data URL. */
async function rotatedDataUrl(blob: Blob): Promise<string> {
  const img = await createImageBitmap(blob);
  const c = document.createElement('canvas');
  c.width = img.height; c.height = img.width;
  const g = c.getContext('2d');
  if (!g) throw new Error('no canvas');
  g.translate(c.width, 0);
  g.rotate(Math.PI / 2);
  g.drawImage(img, 0, 0);
  return c.toDataURL('image/png');
}

/**
 * One page with the sticker (a PNG drawn for stickerW x stickerH mm) in every
 * label, downloaded as a PDF. offset moves the whole print (mm, right / down)
 * for printers that feed the paper a little off.
 */
export async function downloadLabelSheetPdf(png: Blob, layout: LabelLayout, stickerW: number, stickerH: number, filename: string, offset = { x: 0, y: 0 }): Promise<void> {
  const cells = labelCells(layout);
  if (!cells) throw new Error('labels do not fit the page');
  const fit = stickerFit(layout.w, layout.h, stickerW, stickerH);
  const data = fit.rotated ? await rotatedDataUrl(png) : await blobToDataUrl(png);
  const { jsPDF } = await import('jspdf');
  const page = PAGE_MM[layout.page];
  const doc = new jsPDF({ unit: 'mm', format: [page.w, page.h], orientation: 'portrait', compress: true });
  // Ask PDF viewers to print at actual size, not "fit to page".
  doc.viewerPreferences({ PrintScaling: 'None' });
  for (const c of cells) {
    doc.addImage(data, 'PNG', c.x + (c.w - fit.w) / 2 + offset.x, c.y + (c.h - fit.h) / 2 + offset.y, fit.w, fit.h, 'sticker', 'FAST');
  }
  const url = URL.createObjectURL(doc.output('blob'));
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
