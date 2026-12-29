import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Loader2 } from 'lucide-react';
import { DEFAULT_STICKER, STICKER_NAME_MAX, getMyPageSticker, savePageSticker, type StickerDesign, type StickerBg } from '../lib/businessPage';
import { STICKER_H, STICKER_W, stickerAccent } from '../services/tableSticker';
import { BigSwitch, EasyPills, bigInput, bigLine } from './easyUi';

/**
 * The shop's sticker design, shared by the table sticker and the stamp
 * sticker (Business page > QR code): one design, one Save, so the two
 * stickers always match and a change in either card shows in both.
 */
export interface StickerState {
  design: StickerDesign;
  loaded: boolean;
  saving: boolean;
  /** Just saved, and nothing changed since. */
  savedTick: boolean;
  dirty: boolean;
  error: string | null;
  set: (patch: Partial<StickerDesign>) => void;
  save: () => Promise<void>;
}

const same = (a: StickerDesign, b: StickerDesign) => JSON.stringify(a) === JSON.stringify(b);

export function useStickerDesign(campaignId: string, enabled: boolean): StickerState {
  const { t } = useTranslation();
  const [design, setDesign] = useState<StickerDesign>(DEFAULT_STICKER);
  const [saved, setSaved] = useState<StickerDesign>(DEFAULT_STICKER);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedTick, setSavedTick] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || loaded) return;
    let live = true;
    void getMyPageSticker(campaignId).then((d) => { if (live) { setDesign(d); setSaved(d); setLoaded(true); } });
    return () => { live = false; };
  }, [campaignId, enabled, loaded]);

  return {
    design, loaded, saving, error,
    dirty: !same(design, saved),
    savedTick: savedTick && same(design, saved),
    set: (patch) => { setDesign((d) => ({ ...d, ...patch })); setSavedTick(false); setError(null); },
    save: async () => {
      setSaving(true); setError(null);
      const r = await savePageSticker(campaignId, design);
      setSaving(false);
      if (!r.ok) { setError(t('dash.sticker.saveError', { defaultValue: "Couldn't save your sticker. Try again." })); return; }
      setDesign(r.sticker); setSaved(r.sticker); setSavedTick(true);
    },
  };
}

/** The real sticker, scaled to the space. No html yet: a spinner. */
export function StickerPreview({ html, maxWidth = STICKER_W }: { html: string; maxWidth?: number }) {
  const { t } = useTranslation();
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setScale(Math.min(1, el.clientWidth / STICKER_W));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={box} className="relative w-full mx-auto" style={{ maxWidth, height: STICKER_H * scale }}>
      {html ? (
        <iframe title={t('dash.sticker.preview', { defaultValue: 'Sticker preview' })} srcDoc={html} data-sticker-preview
          className="absolute left-0 top-0 border-0 rounded-[22px] shadow-[0_10px_30px_-14px_rgba(0,0,0,0.35)] bg-transparent pointer-events-none"
          style={{ width: STICKER_W, height: STICKER_H, transform: `scale(${scale})`, transformOrigin: 'top left' }} />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center"><Loader2 className="w-5 h-5 animate-spin text-gray-400" /></div>
      )}
    </div>
  );
}

const PRESETS = ['#1F5C4A', '#B4472B', '#1E3A8A', '#7C3AED', '#BE185D', '#111827', '#CA8A04'];
export const stickerLabel = 'mb-2 text-sm font-semibold';
/** data-<scope>-<name>, so each card's controls can be told apart. */
const tag = (scope: string, name: string, value: string | boolean = true) => ({ [`data-${scope}-${name}`]: value });

export function StickerColourField({ state, cardColor, scope }: { state: StickerState; cardColor: string | null | undefined; scope: string }) {
  const { t } = useTranslation();
  const { design, set } = state;
  return (
    <div>
      <div className={stickerLabel}>{t('dash.sticker.colour', { defaultValue: 'Colour' })}</div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => set({ color: null })} {...tag(scope, 'color', 'card')}
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium ${design.color === null ? 'border-[#373942] ring-2 ring-[#373942]/10' : 'notion-border'}`}>
          <span className="w-4 h-4 rounded-full border border-black/10" style={{ background: stickerAccent({ ...design, color: null }, cardColor) }} />
          {t('dash.sticker.cardColour', { defaultValue: 'My card colour' })}
        </button>
        {PRESETS.map((c) => (
          <button key={c} type="button" onClick={() => set({ color: c })} aria-label={c} {...tag(scope, 'color', c)}
            className={`w-8 h-8 rounded-full border-2 ${design.color?.toLowerCase() === c.toLowerCase() ? 'border-[#373942]' : 'border-white shadow-[0_0_0_1px_rgba(0,0,0,0.1)]'}`} style={{ background: c }} />
        ))}
        <label className="relative w-8 h-8 rounded-full overflow-hidden border border-black/10 cursor-pointer" title={t('dash.sticker.custom', { defaultValue: 'Any colour' })}
          style={{ background: 'conic-gradient(#ef4444,#f59e0b,#22c55e,#06b6d4,#6366f1,#d946ef,#ef4444)' }}>
          <input type="color" value={stickerAccent(design, cardColor)} onChange={(e) => set({ color: e.target.value })} className="absolute inset-0 opacity-0 cursor-pointer" {...tag(scope, 'color-input')} />
        </label>
      </div>
    </div>
  );
}

export function StickerBgField({ state, scope }: { state: StickerState; scope: string }) {
  const { t } = useTranslation();
  const label = t('dash.sticker.background', { defaultValue: 'Background' });
  return (
    <div>
      <div className={stickerLabel}>{label}</div>
      <EasyPills<StickerBg> value={state.design.bg} onChange={(bg) => state.set({ bg })} label={label} testId={`${scope}-bg`}
        options={[['white', t('dash.sticker.bgWhite', { defaultValue: 'White' })], ['cream', t('dash.sticker.bgCream', { defaultValue: 'Cream' })], ['brand', t('dash.sticker.bgBrand', { defaultValue: 'My colour' })]]} />
    </div>
  );
}

export function StickerNameField({ state, placeholder, scope }: { state: StickerState; placeholder: string; scope: string }) {
  const { t } = useTranslation();
  return (
    <input value={state.design.name ?? ''} maxLength={STICKER_NAME_MAX} onChange={(e) => state.set({ name: e.target.value || null })}
      placeholder={placeholder} aria-label={t('dash.sticker.nameLabel', { defaultValue: 'Name on the sticker' })} className={bigInput} {...tag(scope, 'name')} />
  );
}

export function StickerNfcField({ state, scope }: { state: StickerState; scope: string }) {
  const { t } = useTranslation();
  const label = t('dash.sticker.nfc', { defaultValue: 'Show the tap (NFC) mark' });
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-sm font-semibold">{label}</span>
      <BigSwitch on={state.design.nfc} onChange={() => state.set({ nfc: !state.design.nfc })} label={label} testId={`${scope}-nfc`} />
    </div>
  );
}

export function StickerSaveButton({ state, scope }: { state: StickerState; scope: string }) {
  const { t } = useTranslation();
  return (
    <button type="button" className={bigLine} onClick={() => void state.save()} disabled={state.saving || !state.dirty} {...tag(scope, 'save')}>
      {state.saving ? <Loader2 className="w-5 h-5 animate-spin" /> : state.savedTick ? <Check className="w-5 h-5 text-green-600" /> : null}
      {state.savedTick ? t('dash.sticker.saved', { defaultValue: 'Saved' }) : t('dash.easy.save', { defaultValue: 'Save' })}
    </button>
  );
}
