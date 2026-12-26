import { useId, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Loader2, Search, UtensilsCrossed, X } from 'lucide-react';
import { setStoryDishes, STORY_DISHES_MAX } from '../lib/businessPage';
import type { MenuItem } from '../lib/ordering';

// Under each story in the dashboard: search the menu and link dishes to the
// story. Guests watching the story can add a linked dish to their order.

interface Props {
  storyId: string;
  menu: MenuItem[];
  /** The item ids linked now, in order. */
  linked: string[];
  canEdit: boolean;
  onSaved: (ids: string[]) => void;
  /** The demo editor: nothing is saved here, the editor's own Save does it. */
  draft?: boolean;
}

export function StoryDishPicker({ storyId, menu, linked, canEdit, onSaved, draft }: Props) {
  const { t } = useTranslation();
  const listId = useId();
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [saved, setSaved] = useState(false);
  const byId = useMemo(() => new Map(menu.map((m) => [m.id, m])), [menu]);
  // Links to dishes that were deleted from the menu are gone on the server too.
  const chosen = linked.map((id) => byId.get(id)).filter((m): m is MenuItem => !!m);
  const full = chosen.length >= STORY_DISHES_MAX;
  const q = query.trim().toLowerCase();
  const matches = q && !full
    ? menu.filter((m) => !linked.includes(m.id) && m.name.toLowerCase().includes(q)).slice(0, 6)
    : [];

  const save = async (ids: string[]) => {
    if (draft) { onSaved(ids); return; }
    setBusy(true);
    setError(false);
    const r = await setStoryDishes(storyId, ids);
    setBusy(false);
    if (!r) { setError(true); return; }
    onSaved(r);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  };
  const add = (id: string) => { setQuery(''); void save([...chosen.map((m) => m.id), id]); };
  const remove = (id: string) => void save(chosen.map((m) => m.id).filter((x) => x !== id));

  return (
    <div className="space-y-1.5" data-story-dishes-picker={storyId}>
      <span className="flex items-center justify-between text-[11px] font-medium text-gray-500">
        <span className="inline-flex items-center gap-1"><UtensilsCrossed className="w-3 h-3" />{t('dash.stories.dishes', { defaultValue: 'Dishes in this story' })}</span>
        {busy ? <Loader2 className="w-3 h-3 animate-spin" />
          : saved && <span className="inline-flex items-center gap-0.5 text-green-700" data-story-dishes-saved><Check className="w-3 h-3" />{t('dash.stories.saved', { defaultValue: 'Saved' })}</span>}
      </span>
      {chosen.length > 0 && (
        <ul className="flex flex-wrap gap-1">
          {chosen.map((m) => (
            <li key={m.id} className={`inline-flex items-center gap-1 max-w-full rounded-full bg-[#FFF1E6] text-[#9A3412] text-[11px] font-medium pl-2 ${canEdit ? 'pr-0.5' : 'pr-2'} py-0.5`} data-story-dish-chip={m.id}>
              <span className="truncate" title={m.name}>{m.name}</span>
              {!m.available && <span className="shrink-0 text-[10px] text-[#9A3412]/70">({t('dash.stories.dishOff', { defaultValue: 'sold out' })})</span>}
              {canEdit && (
                <button type="button" onClick={() => remove(m.id)} disabled={busy} data-story-dish-remove={m.id}
                  aria-label={t('dash.stories.dishRemove', { name: m.name, defaultValue: 'Remove {{name}}' })}
                  className="shrink-0 w-5 h-5 rounded-full flex items-center justify-center hover:bg-black/10 disabled:opacity-40">
                  <X className="w-3 h-3" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {canEdit && (menu.length === 0 ? (
        <p className="text-[11px] text-gray-400">{t('dash.stories.dishNoMenu', { defaultValue: 'Add dishes to your menu first.' })}</p>
      ) : full ? (
        <p className="text-[11px] text-gray-400">{t('dash.stories.dishFull', { n: STORY_DISHES_MAX, defaultValue: 'Up to {{n}} dishes per story.' })}</p>
      ) : (
        <div>
          <div className="relative">
          <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} disabled={busy} data-story-dish-search
            onKeyDown={(e) => { if (e.key === 'Enter' && matches[0]) { e.preventDefault(); add(matches[0].id); } else if (e.key === 'Escape') setQuery(''); }}
            placeholder={t('dash.stories.dishSearch', { defaultValue: 'Search your menu…' })}
            aria-label={t('dash.stories.dishSearch', { defaultValue: 'Search your menu…' })}
            role="combobox" aria-expanded={!!q} aria-controls={listId} aria-autocomplete="list"
            className="w-full border notion-border rounded-md pl-7 pr-2 py-1.5 text-xs disabled:bg-[#FBFBFA]" />
          </div>
          {q && (
            <ul id={listId} role="listbox" className="mt-1 max-h-44 overflow-auto rounded-md border notion-border bg-white shadow-sm py-1" data-story-dish-results>
              {matches.length === 0 ? (
                <li className="px-2.5 py-2 text-xs text-gray-400">{t('dash.stories.dishNone', { defaultValue: 'No dish found.' })}</li>
              ) : matches.map((m) => (
                <li key={m.id} role="option" aria-selected={false}>
                  <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => add(m.id)} data-story-dish-option={m.id}
                    className="w-full text-left px-2.5 py-1.5 text-xs hover:bg-[#F7F7F5] flex items-center gap-2">
                    <span className="flex-1 min-w-0 truncate">{m.name}</span>
                    {!m.available && <span className="shrink-0 text-[10px] text-gray-400">{t('dash.stories.dishOff', { defaultValue: 'sold out' })}</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
      {error && <p className="text-[11px] text-red-600" data-story-dishes-error>{t('dash.page.errNetwork', { defaultValue: "Couldn't save. Check your connection and try again." })}</p>}
    </div>
  );
}
