import { DEMO_CATEGORIES, categoryFill, libraryStories } from './demoCategories';
import { demoLibraryUrl, getDemoSample, parseMenuText, type DemoData, type PublicDemo } from './demoPages';
import { supabase } from './supabase';

// Sample demo pages, one per kind of shop: stampfix.app/demo/<kind>. Built
// from code (the category's text, menu and stock videos), so they never
// expire and work without the database. A page the team changed in Admin >
// Demo pages is read from there instead. Outreach emails link them with
// {demo_pills}; those kinds and their order are DEMO_PILLS.

type Lang = 'de' | 'en';

/** The kinds in outreach emails and their category. Every other category's page is at its own id (/demo/sushi-restaurants). */
const PILL_CATEGORY: Record<string, string> = {
  cafe: 'cafes', bakery: 'bakeries', pizzeria: 'pizzerias', restaurant: 'restaurants', 'snack-bar': 'snack-bars',
  'ice-cream': 'ice-cream-shops', florist: 'florists', 'hair-salon': 'hair-salons', 'nail-studio': 'nail-studios', 'dog-groomer': 'dog-groomers',
};

export const CATEGORY_DEMO_PATH = /^\/demo\/([a-z-]+)\/?$/;
/** The sample pages that aren't in outreach emails. */
export const MORE_SAMPLES = DEMO_CATEGORIES.filter((c) => !Object.values(PILL_CATEGORY).includes(c.id)).map((c) => ({ slug: c.id, label: c.label, icon: c.icon }));

/** Reports that the shop an outreach email went to opened this page (?r= is the email's click code). */
export async function trackDemoClick(ref: string, slug: string): Promise<void> {
  await supabase.rpc('track_demo_click', { p_ref: ref, p_page: slug });
}

/** The sample page for a kind of shop, in English (Canadian dollars) or German (euros); null for an unknown kind. */
export function categoryDemo(slug: string, lang: Lang): PublicDemo | null {
  const id = PILL_CATEGORY[slug] ?? MORE_SAMPLES.find((s) => s.slug === slug)?.slug;
  const c = id && DEMO_CATEGORIES.find((x) => x.id === id);
  if (!c) return null;
  const country = lang === 'de' ? 'DE' : 'CA';
  const name = c.sample[lang];
  const fill = categoryFill(c, lang, name, null, country);
  const stories = libraryStories(c.id, lang, demoLibraryUrl);
  const poster = (n: number) => stories[n - 1]?.posterUrl ?? null;
  const data: DemoData = {
    folder: '', country, about: fill.about, offerTitle: fill.offer, maxStamps: c.maxStamps,
    cardColor: c.cardColor, cardTextColor: null, logo: null, icon: c.icon,
    cover: poster(c.page.cover), avatar: poster(c.page.avatar),
    look: { accentColor: null, background: c.look.background, headingStyle: c.look.headingStyle, theme: c.page.theme, themeColors: null },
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
