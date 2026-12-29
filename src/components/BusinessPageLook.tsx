import { useTranslation } from 'react-i18next';
import { Check, RotateCcw } from 'lucide-react';
import type { Campaign } from '../types';
import {
  PAGE_BACKGROUNDS,
  type PageLook, type PageBackground, type SaveLookError, type SaveExtrasError,
} from '../lib/businessPage';
import { pageAccent, pageTheme } from './BusinessPage';
import { EasyMore, EasyPills } from './easyUi';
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
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="text-sm font-medium">{t('dash.page.lookColours', { defaultValue: 'Colours' })}</div>
        {value && (
          <button type="button" disabled={disabled} onClick={() => onChange(null)} data-look-colours-reset
            className="text-xs text-gray-500 hover:text-[#373942] inline-flex items-center gap-1">
            <RotateCcw className="w-3 h-3" />{t('dash.page.lookColoursResetAll', { defaultValue: "Use the look's colours" })}
          </button>
        )}
      </div>
      <div className="grid grid-cols-2 xl:grid-cols-3 gap-2">
        {lookColourKeys(look).map((k) => {
          const mine = value?.[k];
          const shown = mine ?? own[k] ?? '#FFFFFF';
          const name = t(`dash.page.colour.${k}`, { defaultValue: COLOUR_NAMES[k] });
          return (
            <div key={k} className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 ${mine ? 'border-[#373942]' : 'notion-border'}`} data-look-colour={k}>
              <input type="color" disabled={disabled} value={shown.toLowerCase()} onChange={(e) => put(k, e.target.value)} aria-label={name}
                className="w-8 h-8 rounded-md border notion-border cursor-pointer bg-white p-0.5 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium leading-tight">{name}</span>
              </span>
              {mine && (
                <button type="button" disabled={disabled} onClick={() => put(k, null)} title={t('dash.page.lookColourReset', { defaultValue: 'Reset' })}
                  aria-label={t('dash.page.lookColourReset', { defaultValue: 'Reset' })} className="text-gray-400 hover:text-[#373942] shrink-0">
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
      className={`relative w-11 h-6 rounded-full transition shrink-0 disabled:opacity-50 ${on ? 'bg-[#637BEC]' : 'bg-gray-300'}`}>
      <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition ${on ? 'translate-x-5' : ''}`} />
    </button>
  );
}

/** A ready-made look, or Classic with button colour, background and headings. */
export function LookFields({ campaign, draft, setDraft, disabled }: {
  campaign: Campaign; draft: PageLook; setDraft: (l: PageLook) => void; disabled: boolean;
}) {
  const { t } = useTranslation();
  const set = (patch: Partial<PageLook>) => setDraft({ ...draft, ...patch });
  const pick = (hex: string | null) => set({ accentColor: hex });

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
        className={`relative w-9 h-9 rounded-full border-2 transition ${active ? 'border-[#373942] scale-110' : 'border-white shadow-[0_0_0_1px_#E9E9E7] hover:scale-105'}`}
        style={{ background: color }}>
        {active && <Check className="absolute inset-0 m-auto w-4 h-4 text-white drop-shadow-[0_0_1.5px_rgba(0,0,0,0.9)]" />}
      </button>
    );
  };

  const label = 'mb-2.5 text-sm font-semibold';
  return (
    <div className="space-y-5" data-look-card>
      <EasyMore label={t('dash.basic.colours', { defaultValue: 'Change the colours' })} testId="look-colours">
        {draft.theme ? <LookColourFields look={draft.theme} value={draft.themeColors} onChange={(themeColors) => set({ themeColors })} disabled={disabled} /> : <>
          <div>
            <div className={label}>{t('dash.page.buttonColour', { defaultValue: 'Button colour' })}</div>
            <div className="flex flex-wrap items-center gap-2.5">
              {swatch(null, t('dash.page.cardColour', { defaultValue: 'Same as my card' }), 'card')}
              {PRESETS.map((h) => swatch(h, h, h))}
              <label className="relative w-9 h-9 rounded-full overflow-hidden border-2 border-white shadow-[0_0_0_1px_#E9E9E7] cursor-pointer" style={{ background: 'conic-gradient(#ef4444,#f59e0b,#22c55e,#06b6d4,#6366f1,#d946ef,#ef4444)' }}>
                <input type="color" disabled={disabled} value={wanted && HEX_RE.test(wanted) ? wanted : '#2F2A26'} onChange={(e) => pick(e.target.value.toUpperCase())}
                  aria-label={t('dash.page.pickColour', { defaultValue: 'Pick a colour' })} className="absolute inset-0 opacity-0 cursor-pointer" />
              </label>
            </div>
            {fallback && (
              <p className="text-sm text-amber-700 mt-2" data-look-contrast>
                {dark
                  ? t('dash.page.tooDark', { defaultValue: 'This colour is too dark to see on the dark page, so your buttons will be light instead.' })
                  : t('dash.page.tooLight', { defaultValue: 'This colour is too light for buttons, so your buttons will be dark instead.' })}
              </p>
            )}
          </div>
          <div>
            <div className={label}>{t('dash.page.background', { defaultValue: 'Background' })}</div>
            <EasyPills value={draft.background} onChange={(background) => { if (!disabled) set({ background }); }} label={t('dash.page.background', { defaultValue: 'Background' })} testId="bg"
              options={PAGE_BACKGROUNDS.map((bg) => [bg, t(BG_LABEL[bg][0], { defaultValue: BG_LABEL[bg][1] })])} />
          </div>
          <div>
            <div className={label}>{t('dash.basic.letters', { defaultValue: 'Letters' })}</div>
            <EasyPills value={draft.headingStyle} onChange={(headingStyle) => { if (!disabled) set({ headingStyle }); }} label={t('dash.basic.letters', { defaultValue: 'Letters' })} testId="heading"
              options={[['serif', t('dash.page.headClassic', { defaultValue: 'Classic' })], ['sans', t('dash.page.headModern', { defaultValue: 'Modern' })]]} />
          </div>
        </>}
      </EasyMore>
      <LookPicker value={draft.theme} onChange={(theme) => set(theme === draft.theme ? { theme } : { theme, themeColors: null })} disabled={disabled} />
    </div>
  );
}
