import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { Leaf, Flame, WheatOff, Sparkles, TrendingUp } from 'lucide-react';
import type { Allergen, ItemDetails, ItemDiet, ItemLabel } from '../lib/ordering';

// Small details next to a menu item: vegetarian / vegan / non-veg, spice
// level, labels (popular, new, gluten-free, halal) and allergens. Used on the
// guest menu and in the menu editor, so both show the same thing.

const DIET_COLOR: Record<ItemDiet, string> = { veg: '#15803D', vegan: '#15803D', nonveg: '#B42318' };

export function dietName(t: TFunction, d: ItemDiet): string {
  return d === 'veg' ? t('menuDetails.veg', { defaultValue: 'Vegetarian' })
    : d === 'vegan' ? t('menuDetails.vegan', { defaultValue: 'Vegan' })
      : t('menuDetails.nonveg', { defaultValue: 'Non-veg' });
}
export function labelName(t: TFunction, l: ItemLabel): string {
  return {
    popular: t('menuDetails.popular', { defaultValue: 'Popular' }),
    new: t('menuDetails.new', { defaultValue: 'New' }),
    gluten_free: t('menuDetails.glutenFree', { defaultValue: 'Gluten-free' }),
    halal: t('menuDetails.halal', { defaultValue: 'Halal' }),
  }[l];
}
export function spiceName(t: TFunction, n: number): string {
  return n >= 3 ? t('menuDetails.hot', { defaultValue: 'Hot' })
    : n === 2 ? t('menuDetails.medium', { defaultValue: 'Medium' })
      : n === 1 ? t('menuDetails.mild', { defaultValue: 'Mild' })
        : t('menuDetails.notSpicy', { defaultValue: 'Not spicy' });
}
export function allergenName(t: TFunction, a: Allergen): string {
  return {
    gluten: t('menuDetails.aGluten', { defaultValue: 'Gluten' }),
    crustaceans: t('menuDetails.aCrustaceans', { defaultValue: 'Crustaceans' }),
    eggs: t('menuDetails.aEggs', { defaultValue: 'Eggs' }),
    fish: t('menuDetails.aFish', { defaultValue: 'Fish' }),
    peanuts: t('menuDetails.aPeanuts', { defaultValue: 'Peanuts' }),
    soy: t('menuDetails.aSoy', { defaultValue: 'Soy' }),
    milk: t('menuDetails.aMilk', { defaultValue: 'Milk' }),
    nuts: t('menuDetails.aNuts', { defaultValue: 'Tree nuts' }),
    celery: t('menuDetails.aCelery', { defaultValue: 'Celery' }),
    mustard: t('menuDetails.aMustard', { defaultValue: 'Mustard' }),
    sesame: t('menuDetails.aSesame', { defaultValue: 'Sesame' }),
    sulphites: t('menuDetails.aSulphites', { defaultValue: 'Sulphites' }),
    lupin: t('menuDetails.aLupin', { defaultValue: 'Lupin' }),
    molluscs: t('menuDetails.aMolluscs', { defaultValue: 'Molluscs' }),
  }[a];
}

/** The usual square mark: green for vegetarian (a leaf for vegan), red for non-veg. Named for screen readers. */
export function DietMark({ diet, size = 16 }: { diet: ItemDiet; size?: number }) {
  const { t } = useTranslation();
  const c = DIET_COLOR[diet];
  return (
    <span role="img" aria-label={dietName(t, diet)} title={dietName(t, diet)} data-diet={diet}
      className="shrink-0 inline-flex items-center justify-center rounded-[3px] bg-white"
      style={{ width: size, height: size, border: `1.5px solid ${c}` }}>
      {diet === 'vegan'
        ? <Leaf style={{ width: size * 0.62, height: size * 0.62, color: c }} strokeWidth={2.6} />
        : <span className="rounded-full" style={{ width: size * 0.45, height: size * 0.45, background: c }} />}
    </span>
  );
}

const PILL: Record<ItemLabel | 'diet' | 'spice', string> = {
  diet: '#15803D', spice: '#DC2626', popular: '#EA580C', new: '#7C3AED', gluten_free: '#B45309', halal: '#0F766E',
};
const pillStyle = (c: string, dark: boolean): CSSProperties => ({ background: `${c}${dark ? '33' : '14'}`, color: dark ? '#F4F1EC' : c });

/** The item's diet word, spice level and labels as small pills (nothing when the item has none). */
export function DetailPills({ d, dark = false }: { d: ItemDetails; dark?: boolean }) {
  const { t } = useTranslation();
  if (!d.diet && d.spice === 0 && d.labels.length === 0) return null;
  const cls = 'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold leading-4';
  return (
    <div className="flex flex-wrap gap-1.5" data-item-pills>
      {d.labels.includes('popular') && <span className={cls} style={pillStyle(PILL.popular, dark)}><TrendingUp className="w-3 h-3" />{labelName(t, 'popular')}</span>}
      {d.labels.includes('new') && <span className={cls} style={pillStyle(PILL.new, dark)}><Sparkles className="w-3 h-3" />{labelName(t, 'new')}</span>}
      {d.diet && <span className={cls} style={pillStyle(d.diet === 'nonveg' ? '#B42318' : PILL.diet, dark)}>{dietName(t, d.diet)}</span>}
      {d.spice > 0 && (
        <span className={cls} style={pillStyle(PILL.spice, dark)} data-spice={d.spice}>
          <span className="inline-flex -space-x-0.5" aria-hidden="true">{Array.from({ length: d.spice }, (_, i) => <Flame key={i} className="w-3 h-3" />)}</span>
          {spiceName(t, d.spice)}
        </span>
      )}
      {d.labels.includes('gluten_free') && <span className={cls} style={pillStyle(PILL.gluten_free, dark)}><WheatOff className="w-3 h-3" />{labelName(t, 'gluten_free')}</span>}
      {d.labels.includes('halal') && <span className={cls} style={pillStyle(PILL.halal, dark)}>{labelName(t, 'halal')}</span>}
    </div>
  );
}

/** "Contains: Gluten, Soy" (empty when the shop listed no allergens). */
export function allergensLine(t: TFunction, list: Allergen[]): string {
  if (list.length === 0) return '';
  return t('menuDetails.contains', { list: list.map((a) => allergenName(t, a)).join(', '), defaultValue: 'Contains: {{list}}' });
}
