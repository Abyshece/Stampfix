import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react';
import { LOOK_GROUPS, LOOK_NAMES, lookThumb, type LookId } from './looks';

/** Classic plus the ready-made looks, as small pictures of the page, in sections by kind of shop. Used in the dashboard and the demo editor. */
export function LookPicker({ value, onChange, disabled }: { value: LookId | null; onChange: (v: LookId | null) => void; disabled?: boolean }) {
  const { t } = useTranslation();
  const tile = (id: LookId | null) => {
    const active = value === id;
    const name = id ? t(`dash.page.looks.${id}`, { defaultValue: LOOK_NAMES[id] }) : t('dash.page.lookClassic', { defaultValue: 'Classic' });
    return (
      <button key={id ?? 'classic'} type="button" disabled={disabled} onClick={() => onChange(id)} aria-pressed={active} title={name}
        data-look-pick={id ?? 'classic'}
        className={`min-w-0 text-left rounded-xl border-2 p-1 transition disabled:opacity-60 ${active ? 'border-[#37352F]' : 'border-transparent hover:border-[#E9E9E7]'}`}>
        <span className="relative block aspect-[3/4] rounded-lg overflow-hidden bg-[#F7F7F5]" style={{ boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.08)' }} data-theme-keep>
          <img src={lookThumb(id ?? 'classic')} alt="" loading="lazy" draggable={false} className="w-full h-full object-cover object-top" />
          {active && (
            <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#37352F] text-white flex items-center justify-center shadow">
              <Check className="w-3 h-3" />
            </span>
          )}
        </span>
        <span className="block mt-1 px-0.5 text-xs font-medium leading-tight break-words">{name}</span>
      </button>
    );
  };
  // As many columns as fit, so it works in the dashboard step, on a phone and in the wider demo editor.
  return (
    <div className="space-y-4" data-look-picker>
      {LOOK_GROUPS.map((g, i) => (
        <div key={g.id} data-look-group={g.id}>
          <div className="text-[11px] font-semibold uppercase tracking-wide text-gray-500 mb-1.5 px-0.5">
            {t(`dash.page.lookGroups.${g.id}`, { defaultValue: g.name })}
          </div>
          <div className="grid gap-1.5" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))' }}>
            {(i === 0 ? [null, ...g.looks] : g.looks).map(tile)}
          </div>
        </div>
      ))}
    </div>
  );
}
