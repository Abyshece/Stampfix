import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, AlertTriangle, RotateCcw } from 'lucide-react';
import type { Campaign } from '../types';
import {
  PAGE_BACKGROUNDS,
  type PageLook, type PageBackground, type SaveLookError, type SaveExtrasError,
} from '../lib/businessPage';
import { pageAccent, pageTheme } from './BusinessPage';
import { LookPicker } from '../pageLooks/LookPicker';
import { COLOUR_NAMES, LOOK_COLOURS, lookColourKeys, type ColourKey, type LookColours } from '../pageLooks/lookColours';
import type { LookId } from '../pageLooks/looks';

// The fields of Colours and design (Pro; the page itself has the Save button):
// a ready-made look, or (classic page) button colour, background and heading style.

const PRESETS = ['#2F2A26', '#1F5C4A', '#0F766E', '#2563EB', '#7C3AED', '#DB2777', '#B91C1C', '#C2410C', '#CA8A04'];
const HEX_RE = /^#[0-9A-Fa-f]{6}$/;

const BG_LABEL: Record<PageBackground, [string, string]> = {
  cream: ['dash.page.bgCream', 'Cream'], white: ['dash.page.bgWhite', 'White'], stone: ['dash.page.bgStone', 'Stone'], dark: ['dash.page.bgDark', 'Dark'],
};

export const LOOK_ERRORS: Record<SaveLookError, [string, string]> = {
  pro_only: ['dash.page.lookErrPro', 'Looks and your own colours are a Pro feature.'],
  bad_colour: ['dash.page.lookErrColour', 'Use a colour like #1F5C4A.'],
  bad_background: ['dash.page.errNetwork', "Couldn't save. Check your connection and try again."],
  bad_heading: ['dash.page.errNetwork', "Couldn't save. Check your connection and try again."],
  bad_theme: ['dash.page.errNetwork', "Couldn't save. Check your connection and try again."],
  no_page: ['dash.page.errNoPage', "Your page isn't ready yet. Reload and try again."],
  network: ['dash.page.errNetwork', "Couldn't save. Check your connection and try again."],
};

export const EXTRA_ERRORS: Record<SaveExtrasError, [string, string]> = {
  bad_ssid: ['dash.page.wifiErrName', 'Network names are up to 32 characters.'],
  bad_password: ['dash.page.wifiErrPass', 'Wi-Fi passwords are up to 63 characters.'],
  no_page: ['dash.page.errNoPage', "Your page isn't ready yet. Reload and try again."],
  network: ['dash.page.errNetwork', "Couldn't save. Check your connection and try again."],
};

export function sameLook(a: PageLook, b: PageLook): boolean {
  return sameColours(a, b) && a.theme === b.theme && sameThemeColours(a.themeColors, b.themeColors);
}

/** The shop's own colours on a ready-made look. */
export function sameThemeColours(a: LookColours | null, b: LookColours | null): boolean {
  const ka = Object.keys(a ?? {}), kb = Object.keys(b ?? {});
  return ka.length === kb.length && ka.every((k) => (a?.[k as ColourKey] ?? '').toUpperCase() === (b?.[k as ColourKey] ?? '').toUpperCase());
}

/** Every colour of a ready-made look, each one changeable and back to the look's own with Reset. */
export function LookColourFields({ look, value, onChange, disabled }: {
  look: LookId; value: LookColours | null; onChange: (v: LookColours | null) => void; disabled: boolean;
}) {
  const { t } = useTranslation();
  const own = LOOK_COLOURS[look];
  const put = (k: ColourKey, hex: string | null) => {
    const next: LookColours = { ...(value ?? {}) };
    if (hex && hex.toUpperCase() !== own[k]) next[k] = hex.toUpperCase(); else delete next[k];
    onChange(Object.keys(next).length ? next : null);
  };
  return (
    <div data-look-colours>
      <div className="flex items-center justify-between gap-3 mb-1">
        <div className="text-sm font-medium">{t('dash.page.lookColours', { defaultValue: 'Colours' })}</div>
        {value && (
          <button type="button" disabled={disabled} onClick={() => onChange(null)} data-look-colours-reset
            className="text-xs text-gray-500 hover:text-[#37352F] inline-flex items-center gap-1">
            <RotateCcw className="w-3 h-3" />{t('dash.page.lookColoursResetAll', { defaultValue: "Use the look's colours" })}
          </button>
        )}
      </div>
      <p className="text-xs text-gray-500 mb-3">{t('dash.page.lookColoursHint', { defaultValue: "Change any colour of this look. The rest keep the look's own colours." })}</p>
      <div className="grid grid-cols-2 xl:grid-cols-3 gap-2">
        {lookColourKeys(look).map((k) => {
          const mine = value?.[k];
          const shown = mine ?? own[k] ?? '#FFFFFF';
          const name = t(`dash.page.colour.${k}`, { defaultValue: COLOUR_NAMES[k] });
          return (
            <div key={k} className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 ${mine ? 'border-[#37352F]' : 'notion-border'}`} data-look-colour={k}>
              <input type="color" disabled={disabled} value={shown.toLowerCase()} onChange={(e) => put(k, e.target.value)} aria-label={name}
                className="w-8 h-8 rounded-md border notion-border cursor-pointer bg-white p-0.5 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-medium leading-tight">{name}</span>
                <span className="block text-[11px] font-mono text-gray-400">{shown.toUpperCase()}</span>
              </span>
              {mine && (
                <button type="button" disabled={disabled} onClick={() => put(k, null)} title={t('dash.page.lookColourReset', { defaultValue: 'Reset' })}
                  aria-label={t('dash.page.lookColourReset', { defaultValue: 'Reset' })} className="text-gray-400 hover:text-[#37352F] shrink-0">
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** The classic page's settings only (not the ready-made look). */
export function sameColours(a: PageLook, b: PageLook): boolean {
  return (a.accentColor ?? '').toUpperCase() === (b.accentColor ?? '').toUpperCase() && a.background === b.background && a.headingStyle === b.headingStyle;
}

export function Switch({ on, onChange, disabled, label, testId }: { on: boolean; onChange: (v: boolean) => void; disabled?: boolean; label: string; testId: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)} data-switch={testId}
      className={`relative w-11 h-6 rounded-full transition shrink-0 disabled:opacity-50 ${on ? 'bg-green-600' : 'bg-gray-300'}`}>
      <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition ${on ? 'translate-x-5' : ''}`} />
    </button>
  );
}

/** A ready-made look, or Classic with button colour, background and headings. */
export function LookFields({ campaign, draft, setDraft, disabled }: {
  campaign: Campaign; draft: PageLook; setDraft: (l: PageLook) => void; disabled: boolean;
}) {
  const { t } = useTranslation();
  const [hexDraft, setHexDraft] = useState(draft.accentColor ?? '');
  const set = (patch: Partial<PageLook>) => setDraft({ ...draft, ...patch });
  const pick = (hex: string | null) => { set({ accentColor: hex }); setHexDraft(hex ?? ''); };

  // Would the page fall back to its own button colour?
  const wanted = draft.accentColor ?? campaign.primaryColor ?? null;
  const dark = pageTheme(draft.background).dark;
  const shown = pageAccent(wanted, dark);
  const fallback = !!wanted && shown.bg.toUpperCase() !== (wanted.startsWith('#') ? wanted : `#${wanted}`).toUpperCase();

  const swatch = (hex: string | null, label: string, key: string) => {
    const active = hex === null ? draft.accentColor === null : (draft.accentColor ?? '').toUpperCase() === hex.toUpperCase();
    const color = hex ?? campaign.primaryColor ?? '#2F2A26';
    return (
      <button key={key} type="button" disabled={disabled} onClick={() => pick(hex)} aria-label={label} title={label} aria-pressed={active} data-accent={hex ?? 'card'}
        className={`relative w-9 h-9 rounded-full border-2 transition ${active ? 'border-[#37352F] scale-110' : 'border-white shadow-[0_0_0_1px_#E9E9E7] hover:scale-105'}`}
        style={{ background: color }}>
        {active && <Check className="absolute inset-0 m-auto w-4 h-4 text-white drop-shadow-[0_0_1.5px_rgba(0,0,0,0.9)]" />}
      </button>
    );
  };

  return (
    <div className="space-y-6" data-look-card>
      <div>
        <div className="text-sm font-medium mb-1">{t('dash.page.style', { defaultValue: 'Style' })}</div>
        <p className="text-xs text-gray-500 mb-3" data-look-hint>{draft.theme
          ? t('dash.page.styleLookHint2', { defaultValue: 'This look has its own fonts and colours, and you can change every colour below. Your logo, name, photos and buttons stay the same.' })
          : t('dash.page.styleClassicHint', { defaultValue: 'Pick a ready-made look, or keep Classic and choose your own colours below.' })}</p>
        {draft.theme && (
          <div className="mb-5">
            <LookColourFields look={draft.theme} value={draft.themeColors} onChange={(themeColors) => set({ themeColors })} disabled={disabled} />
          </div>
        )}
        <LookPicker value={draft.theme} onChange={(theme) => set(theme === draft.theme ? { theme } : { theme, themeColors: null })} disabled={disabled} />
      </div>
      {!draft.theme && (<>
        <div>
          <div className="text-sm font-medium mb-1">{t('dash.page.buttonColour', { defaultValue: 'Button colour' })}</div>
          <p className="text-xs text-gray-500 mb-3">{draft.accentColor === null
            ? t('dash.page.cardColourHint', { defaultValue: 'Uses the colour of your stamp card.' })
            : t('dash.page.ownColourHint', { defaultValue: 'Your own colour for the buttons on your page.' })}</p>
          <div className="flex flex-wrap items-center gap-2.5">
            {swatch(null, t('dash.page.cardColour', { defaultValue: 'Same as my card' }), 'card')}
            <span className="w-px h-7 bg-[#E9E9E7] mx-0.5" aria-hidden="true" />
            {PRESETS.map((h) => swatch(h, h, h))}
          </div>
          <label className="mt-3 inline-flex items-center gap-2 text-xs text-gray-500">
            <input type="color" disabled={disabled} value={HEX_RE.test(hexDraft) ? hexDraft : (wanted && HEX_RE.test(wanted) ? wanted : '#2F2A26')}
              onChange={(e) => pick(e.target.value.toUpperCase())} aria-label={t('dash.page.pickColour', { defaultValue: 'Pick a colour' })}
              className="w-8 h-8 rounded-full border notion-border cursor-pointer bg-white p-0.5" />
            {t('dash.page.orHex', { defaultValue: 'or type one' })}
            <input value={hexDraft} disabled={disabled} maxLength={7} placeholder="#1F5C4A" data-accent-hex
              onChange={(e) => {
                const v = e.target.value.trim();
                setHexDraft(v);
                const full = v.startsWith('#') ? v : `#${v}`;
                if (HEX_RE.test(full)) set({ accentColor: full.toUpperCase() });
              }}
              className="w-24 border notion-border rounded-md px-2 py-1.5 text-sm font-mono uppercase text-[#37352F] disabled:bg-white" />
          </label>
          {fallback && (
            <p className="text-xs text-amber-700 mt-2 flex items-start gap-1.5" data-look-contrast>
              <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              {dark
                ? t('dash.page.tooDark', { defaultValue: 'This colour is too dark to see on the dark page, so your buttons will be light instead.' })
                : t('dash.page.tooLight', { defaultValue: 'This colour is too light for buttons, so your buttons will be dark instead.' })}
            </p>
          )}
        </div>
        <div>
          <div className="text-sm font-medium mb-3">{t('dash.page.background', { defaultValue: 'Background' })}</div>
          <div className="grid grid-cols-4 gap-2 max-w-md">
            {PAGE_BACKGROUNDS.map((bg) => {
              const th = pageTheme(bg);
              const active = draft.background === bg;
              return (
                <button key={bg} type="button" disabled={disabled} onClick={() => set({ background: bg })} aria-pressed={active} data-bg={bg}
                  className={`rounded-xl border-2 p-1.5 text-xs font-medium transition ${active ? 'border-[#37352F]' : 'border-[#E9E9E7] hover:border-gray-300'}`}>
                  <span className="block h-12 rounded-lg relative overflow-hidden" style={{ background: th.bg, boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.06)' }} data-theme-keep>
                    <span className="absolute left-2 right-2 top-2 h-2 rounded-full" style={{ background: th.dark ? '#F4F1EC' : '#2F2A26', opacity: 0.7 }} />
                    <span className="absolute left-2 right-2 bottom-2 h-4 rounded" style={{ background: th.card, border: `1px solid ${th.border}` }} />
                  </span>
                  <span className="block mt-1.5">{t(BG_LABEL[bg][0], { defaultValue: BG_LABEL[bg][1] })}</span>
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <div className="text-sm font-medium mb-3">{t('dash.page.headings', { defaultValue: 'Headings' })}</div>
          <div className="flex gap-2">
            {(['serif', 'sans'] as const).map((h) => (
              <button key={h} type="button" disabled={disabled} onClick={() => set({ headingStyle: h })} aria-pressed={draft.headingStyle === h} data-heading={h}
                className={`rounded-xl border-2 px-5 py-2.5 transition ${draft.headingStyle === h ? 'border-[#37352F]' : 'border-[#E9E9E7] hover:border-gray-300'}`}>
                <span className={`block text-2xl leading-none ${h === 'serif' ? 'font-serif-display font-semibold' : 'font-bold tracking-tight'}`}>Aa</span>
                <span className="block text-xs text-gray-500 mt-1">{h === 'serif' ? t('dash.page.headClassic', { defaultValue: 'Classic' }) : t('dash.page.headModern', { defaultValue: 'Modern' })}</span>
              </button>
            ))}
          </div>
        </div>
      </>)}
    </div>
  );
}
