import { useTranslation } from 'react-i18next';
import { Sun, Moon } from 'lucide-react';
import { DASH_THEMES, type DashTheme } from '../lib/dashboardTheme';

const ICON = { white: Sun, dark: Moon } as const;

/** White / Dark for the dashboard (sidebar footer and the phone's More sheet). */
export function ThemeSwitch({ value, onChange }: { value: DashTheme; onChange: (t: DashTheme) => void }) {
  const { t } = useTranslation();
  const label = (k: DashTheme) => (k === 'white'
    ? t('dash.theme.white', { defaultValue: 'White' })
    : t('dash.theme.dark', { defaultValue: 'Dark' }));
  return (
    <div className="flex items-center gap-2 px-2 py-1" data-theme-switch>
      <span className="text-xs text-gray-500 shrink-0">{t('dash.theme.label', { defaultValue: 'Look' })}</span>
      <div className="flex-1 flex gap-0.5 bg-[#ECEEF4] rounded-lg p-0.5" role="group" aria-label={t('dash.theme.label', { defaultValue: 'Look' })}>
        {DASH_THEMES.map((k) => {
          const Icon = ICON[k];
          const on = value === k;
          return (
            <button key={k} type="button" onClick={() => onChange(k)} aria-pressed={on} title={label(k)} data-theme-option={k}
              className={`flex-auto inline-flex items-center justify-center gap-1 rounded-md px-1 py-1 text-[11px] font-medium transition ${on ? 'bg-white shadow-sm text-[#373942]' : 'text-gray-500 hover:text-[#373942]'}`}>
              <Icon className="w-3.5 h-3.5 shrink-0" />{label(k)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
