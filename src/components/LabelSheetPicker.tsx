import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, LayoutGrid, Loader2 } from 'lucide-react';
import { LABEL_PRESETS, labelCells, stickerFit, type LabelLayout, type PageSize } from '../services/labelSheet';

const STORE = 'stampfix.labelSheet';
const CUSTOM = 'custom';
const DEFAULT_CUSTOM: LabelLayout = { page: 'a4', cols: 2, rows: 4, w: 99.1, h: 67.7, gapX: 2.5, gapY: 0 };

interface Saved { id: string; custom: LabelLayout; offset: { x: number; y: number } }
function loadSaved(): Saved {
  const base: Saved = { id: LABEL_PRESETS[0].id, custom: DEFAULT_CUSTOM, offset: { x: 0, y: 0 } };
  try { return { ...base, ...JSON.parse(localStorage.getItem(STORE) || '{}') }; } catch { return base; }
}

const input = 'w-full border notion-border rounded-lg px-2 py-1.5 bg-white text-sm';

/**
 * "Pre-cut sticker sheet": pick the label sheet the shop bought (2 x 4 and
 * the other common sizes, or type in your own) and get a PDF with the sticker
 * in every label, lined up with the cuts. The last choice is remembered.
 */
export function LabelSheetPicker({ stickerW, stickerH, disabled, onDownload, className }: {
  /** The sticker's printed size, mm. */
  stickerW: number;
  stickerH: number;
  disabled?: boolean;
  onDownload: (layout: LabelLayout, offset: { x: number; y: number }) => Promise<void>;
  className?: string;
}) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState<Saved>(loadSaved);
  const [busy, setBusy] = useState(false);
  const update = (patch: Partial<Saved>) => setSaved((s) => {
    const next = { ...s, ...patch };
    try { localStorage.setItem(STORE, JSON.stringify(next)); } catch { /* private mode */ }
    return next;
  });

  const preset = LABEL_PRESETS.find((p) => p.id === saved.id);
  const layout: LabelLayout = preset ?? saved.custom;
  const cells = labelCells(layout);
  const fit = stickerFit(layout.w, layout.h, stickerW, stickerH);
  const num = (n: number) => n.toLocaleString(i18n.language?.startsWith('de') ? 'de-DE' : 'en-GB', { maximumFractionDigits: 2 });
  const presetLabel = (p: typeof LABEL_PRESETS[number]) => {
    const n = p.cols * p.rows;
    const size = p.page === 'letter'
      ? `${num(p.w / 25.4)} × ${num(p.h / 25.4)} in`
      : `${num(p.w)} × ${num(p.h)} mm`;
    const note = p.note === 'edge' ? t('dash.labelSheet.noMargins', { defaultValue: 'no margins' }) : p.note;
    return `${t('dash.labelSheet.perSheet', { count: n, defaultValue: '{{count}} per sheet' })} (${p.cols} × ${p.rows}) · ${size} · ${note}`;
  };
  const setCustom = (patch: Partial<LabelLayout>) => update({ custom: { ...saved.custom, ...patch } });
  const numField = (key: keyof Omit<LabelLayout, 'page'>, label: string, step = 0.1) => (
    <label className="block text-xs text-gray-500 space-y-1">
      <span>{label}</span>
      <input type="number" inputMode="decimal" min={0} step={step} className={input} value={saved.custom[key]} data-label-sheet-field={key}
        onChange={(e) => setCustom({ [key]: Math.max(0, Number(e.target.value) || 0) })} />
    </label>
  );

  const go = async () => {
    if (!cells) return;
    setBusy(true);
    await onDownload(layout, saved.offset);
    setBusy(false);
  };

  // The sheet preview: page, labels and the sticker in each, to scale.
  const page = layout.page === 'letter' ? { w: 215.9, h: 279.4 } : { w: 210, h: 297 };

  return (
    <div className={className}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} data-label-sheet-toggle
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#37352F] underline underline-offset-2">
        <LayoutGrid className="w-3.5 h-3.5" />{t('dash.labelSheet.toggle', { defaultValue: 'Print on a pre-cut sticker sheet' })}
      </button>

      {open && (
        <div className="mt-3 rounded-xl border notion-border p-3 sm:p-4 space-y-3 text-left" data-label-sheet>
          <div className="flex gap-4 items-start">
            <div className="flex-1 min-w-0 space-y-3">
              <label className="block text-xs text-gray-500 space-y-1">
                <span>{t('dash.labelSheet.sheet', { defaultValue: 'Your sticker sheet' })}</span>
                <select className={input} value={preset ? preset.id : CUSTOM} onChange={(e) => update({ id: e.target.value })} data-label-sheet-select>
                  {(['a4', 'letter'] as const).map((pg) => (
                    <optgroup key={pg} label={pg === 'a4' ? 'A4' : 'Letter'}>
                      {LABEL_PRESETS.filter((p) => p.page === pg).map((p) => <option key={p.id} value={p.id}>{presetLabel(p)}</option>)}
                    </optgroup>
                  ))}
                  <option value={CUSTOM}>{t('dash.labelSheet.custom', { defaultValue: 'Other size: enter it' })}</option>
                </select>
              </label>
              <p className="text-xs text-gray-400">{t('dash.labelSheet.matchHint', { defaultValue: 'Match the label size printed on the pack (for example "99.1 x 67.7 mm" or the code L7165).' })}</p>
            </div>
            <svg viewBox={`-2 -2 ${page.w + 4} ${page.h + 4}`} className="w-16 sm:w-20 flex-none" aria-hidden="true" data-label-sheet-preview>
              <rect x={0} y={0} width={page.w} height={page.h} fill="#fff" stroke="#C9C4BD" strokeWidth={1.2} />
              {cells?.map((c, i) => (
                <g key={i}>
                  <rect x={c.x} y={c.y} width={c.w} height={c.h} rx={3} fill="#F7F7F5" stroke="#9B958C" strokeWidth={0.8} />
                  <rect x={c.x + (c.w - fit.w) / 2} y={c.y + (c.h - fit.h) / 2} width={fit.w} height={fit.h} rx={2} fill="#37352F" />
                </g>
              ))}
            </svg>
          </div>

          {!preset && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" data-label-sheet-custom>
              <label className="block text-xs text-gray-500 space-y-1">
                <span>{t('dash.labelSheet.page', { defaultValue: 'Paper' })}</span>
                <select className={input} value={saved.custom.page} onChange={(e) => setCustom({ page: e.target.value as PageSize })} data-label-sheet-field="page">
                  <option value="a4">A4</option>
                  <option value="letter">Letter</option>
                </select>
              </label>
              {numField('cols', t('dash.labelSheet.cols', { defaultValue: 'Across' }), 1)}
              {numField('rows', t('dash.labelSheet.rows', { defaultValue: 'Down' }), 1)}
              <span className="hidden sm:block" />
              {numField('w', t('dash.labelSheet.w', { defaultValue: 'Label width (mm)' }))}
              {numField('h', t('dash.labelSheet.h', { defaultValue: 'Label height (mm)' }))}
              {numField('gapX', t('dash.labelSheet.gapX', { defaultValue: 'Gap across (mm)' }))}
              {numField('gapY', t('dash.labelSheet.gapY', { defaultValue: 'Gap down (mm)' }))}
            </div>
          )}
          {!cells && (
            <p className="text-sm text-red-600" role="alert" data-label-sheet-error>{t('dash.labelSheet.tooBig', { defaultValue: "Those labels don't fit on the page. Check the size and how many go across and down." })}</p>
          )}

          <details className="text-xs text-gray-500">
            <summary className="cursor-pointer">{t('dash.labelSheet.nudge', { defaultValue: 'Print a little off? Move it' })}</summary>
            <div className="grid grid-cols-2 gap-2 mt-2 max-w-xs">
              <label className="block space-y-1"><span>{t('dash.labelSheet.right', { defaultValue: 'Right (mm, minus for left)' })}</span>
                <input type="number" step={0.5} className={input} value={saved.offset.x} data-label-sheet-offset="x"
                  onChange={(e) => update({ offset: { ...saved.offset, x: Number(e.target.value) || 0 } })} /></label>
              <label className="block space-y-1"><span>{t('dash.labelSheet.down', { defaultValue: 'Down (mm, minus for up)' })}</span>
                <input type="number" step={0.5} className={input} value={saved.offset.y} data-label-sheet-offset="y"
                  onChange={(e) => update({ offset: { ...saved.offset, y: Number(e.target.value) || 0 } })} /></label>
            </div>
          </details>

          <button type="button" onClick={() => void go()} disabled={disabled || busy || !cells} data-label-sheet-download
            className="inline-flex items-center justify-center gap-1.5 bg-[#37352F] text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-opacity-90 transition disabled:opacity-50">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {t('dash.labelSheet.download', { count: cells?.length ?? 0, defaultValue: 'Download PDF ({{count}} stickers)' })}
          </button>
          <p className="text-xs text-gray-400">{t('dash.labelSheet.printHint', { defaultValue: 'Print at 100% ("Actual size"), not "Fit to page". Tip: print one page on plain paper first and hold it against the sticker sheet up to the light.' })}</p>
        </div>
      )}
    </div>
  );
}
