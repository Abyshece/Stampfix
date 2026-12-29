import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowDown, ArrowUp, Flame, FolderPlus, Pencil, Plus, Trash2 } from 'lucide-react';
import { ActionMenu, Switch } from './addonsUi';
import { btnLight } from './adminUi';
import { CategoryDialog, ItemDialog } from './MenuOrderingPanel';
import { DietMark, allergensLine, labelName } from './MenuDetails';
import { NO_DETAILS, menuCurrency, menuMoney, type MenuItem } from '../lib/ordering';
import type { DemoMenuCategory, DemoMenuItem } from '../lib/demoPages';

// A demo's menu as a list to click through, with the same item window shops
// have (diet, spice, labels, allergens, sold out). The menu stays text
// underneath, so it can still be pasted in one go.

/** [category, item] positions in the menu. */
type At = [number, number];
const swap = <T,>(list: T[], i: number, d: -1 | 1): T[] => { const n = [...list]; [n[i], n[i + d]] = [n[i + d], n[i]]; return n; };

export function DemoMenuEditor({ menu, country, onChange, onRename }: {
  menu: DemoMenuCategory[]; country: string; onChange: (m: DemoMenuCategory[]) => void;
  /** An item got a new name (stories link items by name). */
  onRename: (from: string, to: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const money = menuMoney(country, i18n.language);
  const [item, setItem] = useState<{ at: At | null; cat: number | null } | null>(null);
  const [cat, setCat] = useState<number | 'new' | null>(null);
  const setItems = (c: number, items: DemoMenuItem[]) => onChange(menu.map((x, i) => (i === c ? { ...x, items } : x)));
  const editing = item?.at ? menu[item.at[0]].items[item.at[1]] : null;
  const catId = (i: number | null) => (i !== null && menu[i]?.name ? String(i) : null);
  const asItem = (it: DemoMenuItem): MenuItem => ({ ...NO_DETAILS, ...it, id: it.name, categoryId: null, available: !it.soldOut, position: 0 });

  return (
    <div className="space-y-3" data-demo-menu-list>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btnLight} onClick={() => setItem({ at: null, cat: menu.length ? menu.length - 1 : null })} data-demo-menu-add><Plus className="w-4 h-4" />Add item</button>
        <button type="button" className={btnLight} onClick={() => setCat('new')}><FolderPlus className="w-4 h-4" />Add category</button>
      </div>
      {menu.map((c, ci) => (
        <div key={ci} className="rounded-2xl border notion-border">
          <div className="flex items-center gap-2 pl-4 pr-2 py-2 border-b notion-border bg-[#FBFBFD] rounded-t-xl">
            <span className="font-semibold text-sm text-[#373942] truncate">{c.name || 'Other items'}</span>
            <span className="text-xs text-gray-500">{c.items.length}</span>
            <span className="flex-1" />
            {c.name && (
              <ActionMenu label={`Options for ${c.name}`} actions={[
                { label: 'Add item', icon: Plus, onClick: () => setItem({ at: null, cat: ci }) },
                { label: 'Rename', icon: Pencil, onClick: () => setCat(ci) },
                { label: 'Move up', icon: ArrowUp, disabled: ci === 0 || !menu[ci - 1].name, onClick: () => onChange(swap(menu, ci, -1)) },
                { label: 'Move down', icon: ArrowDown, disabled: ci === menu.length - 1, onClick: () => onChange(swap(menu, ci, 1)) },
                { label: 'Delete with its items', icon: Trash2, danger: true, onClick: () => onChange(menu.filter((_, i) => i !== ci)) },
              ]} />
            )}
          </div>
          {c.items.length === 0 && <p className="px-4 py-3 text-xs text-gray-500">No items yet. An empty category isn't shown to guests.</p>}
          <ul className="divide-y divide-[#F0F1F6]">
            {c.items.map((it, ii) => (
              <li key={ii} className="flex items-center gap-2 pl-4 pr-2 py-2" data-demo-menu-item={it.name}>
                <button type="button" onClick={() => setItem({ at: [ci, ii], cat: ci })} className="min-w-0 flex-1 text-left group">
                  <span className="flex items-center gap-2 min-w-0">
                    {it.diet && <DietMark diet={it.diet} size={14} />}
                    <span className={`text-sm font-medium truncate group-hover:underline ${it.soldOut ? 'text-gray-500' : 'text-[#373942]'}`}>{it.name}</span>
                    {it.spice > 0 && <span className="inline-flex text-red-600 shrink-0">{Array.from({ length: it.spice }, (_, k) => <Flame key={k} className="w-3 h-3" />)}</span>}
                    {it.soldOut && <span className="text-[11px] font-medium px-1.5 py-0.5 rounded-full bg-[#F0F1F6] text-gray-500 shrink-0">Sold out</span>}
                  </span>
                  {it.description && <span className="block text-xs text-gray-500 truncate">{it.description}</span>}
                  {(it.labels.length > 0 || it.allergens?.length > 0) && (
                    <span className="block text-[11px] text-gray-500 truncate">{[...it.labels.map((l) => labelName(t, l)), allergensLine(t, it.allergens ?? [])].filter(Boolean).join(' · ')}</span>
                  )}
                </button>
                <span className="text-sm tabular-nums shrink-0">{money(it.price)}</span>
                <Switch size="sm" on={!it.soldOut} label={`${it.name}: available to order`}
                  onChange={() => setItems(ci, c.items.map((x, i) => (i === ii ? { ...x, soldOut: !x.soldOut } : x)))} />
                <ActionMenu label={`Options for ${it.name}`} actions={[
                  { label: 'Edit', icon: Pencil, onClick: () => setItem({ at: [ci, ii], cat: ci }) },
                  { label: 'Move up', icon: ArrowUp, disabled: ii === 0, onClick: () => setItems(ci, swap(c.items, ii, -1)) },
                  { label: 'Move down', icon: ArrowDown, disabled: ii === c.items.length - 1, onClick: () => setItems(ci, swap(c.items, ii, 1)) },
                  { label: 'Delete', icon: Trash2, danger: true, onClick: () => setItems(ci, c.items.filter((_, i) => i !== ii)) },
                ]} />
              </li>
            ))}
          </ul>
        </div>
      ))}

      {item && (
        <ItemDialog item={editing ? asItem(editing) : undefined} categoryId={catId(item.cat)} currency={menuCurrency(country)} busy={false} withDetails
          categories={menu.flatMap((c, i) => (c.name ? [{ id: String(i), name: c.name, position: i }] : []))}
          onClose={() => setItem(null)}
          onSave={async (v) => {
            const next: DemoMenuItem = { ...(v.details ?? NO_DETAILS), name: v.name, price: v.price, description: v.description, soldOut: !v.available };
            const to = v.categoryId === null ? menu.findIndex((c) => !c.name) : Number(v.categoryId);
            const m = menu.map((c) => ({ ...c, items: [...c.items] }));
            if (item.at && item.at[0] === to) m[to].items[item.at[1]] = next;
            else {
              if (item.at) m[item.at[0]].items.splice(item.at[1], 1);
              if (to < 0) m.unshift({ name: '', items: [next] }); else m[to].items.push(next);
            }
            onChange(m);
            if (editing && editing.name !== next.name) onRename(editing.name, next.name);
            return true;
          }}
          onDelete={item.at ? () => { const [c, i] = item.at!; setItems(c, menu[c].items.filter((_, k) => k !== i)); setItem(null); } : undefined} />
      )}
      {cat !== null && (
        <CategoryDialog cat={cat === 'new' ? undefined : { id: String(cat), name: menu[cat].name, position: cat }} busy={false} onClose={() => setCat(null)}
          onSave={async (name) => { onChange(cat === 'new' ? [...menu, { name, items: [] }] : menu.map((c, i) => (i === cat ? { ...c, name } : c))); return true; }} />
      )}
    </div>
  );
}
