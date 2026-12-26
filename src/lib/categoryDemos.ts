import type { LookId } from '../pageLooks/looks';
import { DEMO_PILLS } from '../../supabase/functions/outreach-send/render';
import { DEMO_CATEGORIES, categoryFill, libraryStories } from './demoCategories';
import { demoLibraryUrl, getDemoSample, parseMenuText, type DemoData, type PublicDemo } from './demoPages';
import { supabase } from './supabase';

// Sample demo pages, one per kind of shop: stampfix.app/demo/<kind>. Built
// from code (the category's text, menu and stock videos), so they never
// expire and work without the database. A page the team changed in Admin >
// Demo pages is read from there instead. Outreach emails link them with
// {demo_pills}; the kinds and their order are DEMO_PILLS.

type Lang = 'de' | 'en';

/** Per kind: its category in Demo pages, the look that suits it and the sample shop's name. */
const SAMPLES: Record<string, { category: string; look: LookId; name: Record<Lang, string>; cover: number; avatar: number }> = {
  cafe: { category: 'cafes', look: 'chalkboard', name: { en: 'Koko Cafe', de: 'Koko Cafe' }, cover: 3, avatar: 1 },
  bakery: { category: 'bakeries', look: 'typewriter', name: { en: 'Golden Crust Bakery', de: 'Bäckerei Korn' }, cover: 1, avatar: 6 },
  pizzeria: { category: 'pizzerias', look: 'gingham', name: { en: 'Stone Oven Pizza', de: 'Pizzahaus am Markt' }, cover: 4, avatar: 6 },
  restaurant: { category: 'restaurants', look: 'editorial', name: { en: 'The Garden Table', de: 'Gasthaus zur Linde' }, cover: 6, avatar: 1 },
  'snack-bar': { category: 'snack-bars', look: 'sticker', name: { en: 'Corner Burger', de: 'Burger Eck' }, cover: 2, avatar: 1 },
  'ice-cream': { category: 'ice-cream-shops', look: 'candy', name: { en: 'Sweet Scoops', de: 'Eisdiele Sonnenschein' }, cover: 1, avatar: 3 },
  florist: { category: 'florists', look: 'aura', name: { en: 'Flora Flowers', de: 'Blumen Flora' }, cover: 5, avatar: 1 },
  'hair-salon': { category: 'hair-salons', look: 'night', name: { en: 'Cut & Co', de: 'Schnittwerk' }, cover: 1, avatar: 5 },
  'nail-studio': { category: 'nail-studios', look: 'jelly', name: { en: 'Rosé Nail Studio', de: 'Nagelstudio Rosé' }, cover: 2, avatar: 1 },
  'dog-groomer': { category: 'dog-groomers', look: 'playful', name: { en: 'Happy Paws', de: 'Pfotenglück' }, cover: 6, avatar: 1 },
};

export const CATEGORY_DEMO_PATH = /^\/demo\/([a-z-]+)\/?$/;
export const categoryDemoSlugs = DEMO_PILLS.map((p) => p.slug);

/** Reports that the shop an outreach email went to opened this page (?r= is the email's click code). */
export async function trackDemoClick(ref: string, slug: string): Promise<void> {
  await supabase.rpc('track_demo_click', { p_ref: ref, p_page: slug });
}

/** The sample page for a kind of shop, in English (Canadian dollars) or German (euros); null for an unknown kind. */
export function categoryDemo(slug: string, lang: Lang): PublicDemo | null {
  const s = SAMPLES[slug];
  const c = s && DEMO_CATEGORIES.find((x) => x.id === s.category);
  if (!s || !c) return null;
  const country = lang === 'de' ? 'DE' : 'CA';
  const name = s.name[lang];
  const fill = categoryFill(c, lang, name, null, country);
  const stories = libraryStories(c.id, lang, demoLibraryUrl);
  const poster = (n: number) => stories[n - 1]?.posterUrl ?? null;
  const data: DemoData = {
    folder: '', country, about: fill.about, offerTitle: fill.offer, maxStamps: c.maxStamps,
    cardColor: c.cardColor, cardTextColor: null, logo: null, icon: c.icon,
    cover: poster(s.cover), avatar: poster(s.avatar),
    look: { accentColor: null, background: c.look.background, headingStyle: c.look.headingStyle, theme: s.look, themeColors: null },
    stories,
    links: Object.fromEntries(Object.entries({
      website: 'https://stampfix.app', instagram: 'https://www.instagram.com', facebook: fill.facebook, tiktok: fill.tiktok,
      googleReview: 'https://www.google.com/maps', order: fill.order, delivery: fill.delivery,
    }).filter(([, v]) => v)),
    wifi: fill.wifi, feedbackOn: true, gameOn: true, stampOn: true, services: c.services,
    menu: parseMenuText(fill.menu).menu, note: null,
  };
  return { code: `demo/${slug}`, business_name: name, lang, data };
}

/** The sample page as the team last saved it, else the original. Throws when the database can't be asked. */
export async function currentDemo(slug: string, lang: Lang): Promise<PublicDemo | null> {
  const original = categoryDemo(slug, lang);
  if (!original) return null;
  const saved = await getDemoSample(slug, lang);
  return saved ? { ...original, business_name: saved.business_name, data: saved.data } : original;
}
