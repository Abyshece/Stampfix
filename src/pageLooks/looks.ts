/**
 * The Business page looks a Pro shop (or a demo page) can pick: looks for every kind of shop,
 * then five per kind of shop (LOOK_GROUPS). Each look has its own colours,
 * fonts and shapes; the shop's logo, name, photos, buttons and links stay the same.
 * No look (null) is the classic page.
 */
export const LOOK_IDS = [
  // For every kind of shop
  'bold', 'typewriter', 'photo', 'night', 'candy', 'deep',
  'sticker', 'gingham', 'editorial', 'playful', 'grid', 'duotone',
  'neon', 'aura', 'scrapbook', 'colourblock', 'luxe', 'retro',
  'receipt', 'postcard', 'arcade', 'chalkboard', 'comic',
  // cafes
  'crema', 'matcha', 'riso', 'morningpost', 'azulejo',
  // bakeries
  'floursack', 'patisserie', 'sourdough', 'cakebox', 'heritage',
  // pizzerias
  'napoli', 'pizzabox', 'amalfi', 'slice', 'dolcevita',
  // restaurants
  'bistro', 'tasting', 'izakaya', 'tavern', 'greenhouse',
  // snack-bars
  'diner', 'streetfood', 'menuboard', 'drivein', 'hotsauce',
  // ice-cream-shops
  'gelato', 'sprinkles', 'drip', 'softserve', 'digicute',
  // florists
  'herbarium', 'hyperbloom', 'wildflower', 'stems', 'gardenparty',
  // hair-salons
  'chrome', 'barberpole', 'salon', 'concrete', 'groovy',
  // nail-studios
  'jelly', 'frenchtip', 'cateye', 'swatches', 'coquette',
  // dog-groomers
  'bathtime', 'pawprint', 'varsity', 'fetch', 'doodle',
] as const;
export type LookId = typeof LOOK_IDS[number];

export function isLookId(v: unknown): v is LookId {
  return typeof v === 'string' && (LOOK_IDS as readonly string[]).includes(v);
}

/** Looks that were taken out, and the look a page that still has one gets instead. */
const RETIRED: Record<string, LookId> = { y2k: 'jelly' };

/** A saved look's name as a look, or null (the classic page). */
export function toLookId(v: unknown): LookId | null {
  if (isLookId(v)) return v;
  return typeof v === 'string' ? RETIRED[v] ?? null : null;
}

const ids = (from: LookId, n: number) => LOOK_IDS.slice(LOOK_IDS.indexOf(from), LOOK_IDS.indexOf(from) + n);

/** The pickers' sections: looks for every shop, then five per kind of shop (ids match DEMO_CATEGORIES). */
export const LOOK_GROUPS: { id: string; name: string; looks: readonly LookId[] }[] = [
  { id: 'all', name: 'For every shop', looks: ids('bold', 23) },
  { id: 'cafes', name: 'Cafés', looks: ids('crema', 5) },
  { id: 'bakeries', name: 'Bakeries', looks: ids('floursack', 5) },
  { id: 'pizzerias', name: 'Pizzerias', looks: ids('napoli', 5) },
  { id: 'restaurants', name: 'Restaurants', looks: ids('bistro', 5) },
  { id: 'snack-bars', name: 'Snack bars', looks: ids('diner', 5) },
  { id: 'ice-cream-shops', name: 'Ice cream shops', looks: ids('gelato', 5) },
  { id: 'florists', name: 'Florists', looks: ids('herbarium', 5) },
  { id: 'hair-salons', name: 'Hair salons and barbers', looks: ids('chrome', 5) },
  { id: 'nail-studios', name: 'Nail studios', looks: ids('jelly', 5) },
  { id: 'dog-groomers', name: 'Dog groomers', looks: ids('bathtime', 5) },
];

/** Names in the pickers (English default; German in the locale file under dash.page.looks). */
export const LOOK_NAMES: Record<LookId, string> = {
  bold: 'Bold colour', typewriter: 'Typewriter', photo: 'Photo background', night: 'Night', candy: 'Candy', deep: 'Deep colour',
  sticker: 'Sticker', gingham: 'Gingham', editorial: 'Editorial', playful: 'Playful', grid: 'Grid', duotone: 'Duotone',
  neon: 'Neon', aura: 'Aura', scrapbook: 'Scrapbook', colourblock: 'Colour block', luxe: 'Luxe', retro: 'Retro',
  receipt: 'Receipt', postcard: 'Postcard', arcade: 'Arcade', chalkboard: 'Chalkboard', comic: 'Comic',
  crema: 'Crema', matcha: 'Matcha', riso: 'Riso print', morningpost: 'Morning paper', azulejo: 'Azulejo',
  floursack: 'Flour sack', patisserie: 'Pâtisserie', sourdough: 'Sourdough', cakebox: 'Cake box', heritage: 'Heritage',
  napoli: 'Napoli', pizzabox: 'Pizza box', amalfi: 'Amalfi', slice: 'Slice shop', dolcevita: 'Dolce vita',
  bistro: 'Bistro', tasting: 'Tasting menu', izakaya: 'Izakaya', tavern: 'Tavern', greenhouse: 'Greenhouse',
  diner: 'Diner', streetfood: 'Street food', menuboard: 'Menu board', drivein: 'Drive-in', hotsauce: 'Hot sauce',
  gelato: 'Gelato', sprinkles: 'Sprinkles', drip: 'Drip', softserve: 'Soft serve', digicute: 'Digi-cute',
  herbarium: 'Herbarium', hyperbloom: 'Hyper-bloom', wildflower: 'Wildflower', stems: 'Stems', gardenparty: 'Garden party',
  chrome: 'Liquid chrome', barberpole: 'Barber pole', salon: 'Salon', concrete: 'Concrete', groovy: 'Groovy',
  jelly: 'Jelly', frenchtip: 'French tip', cateye: 'Cat eye', swatches: 'Swatches', coquette: 'Coquette',
  bathtime: 'Bath time', pawprint: 'Paw prints', varsity: 'Varsity', fetch: 'Fetch', doodle: 'Doodle',
};

/** A small picture of each look (and of the classic page) for the pickers. */
export const lookThumb = (id: LookId | 'classic') => `/looks/${id}.webp`;

/** Each look's fonts, self-hosted and loaded only when that look is shown. */
const FONTS: Record<LookId, () => Promise<unknown>[]> = {
  bold: () => [import('@fontsource/bricolage-grotesque/800.css')],
  typewriter: () => [import('@fontsource/courier-prime/400.css'), import('@fontsource/courier-prime/700.css')],
  photo: () => [import('@fontsource/fraunces/600.css')],
  night: () => [import('@fontsource/anton/400.css')],
  candy: () => [import('@fontsource/bricolage-grotesque/800.css')],
  deep: () => [import('@fontsource/fraunces/600.css')],
  sticker: () => [import('@fontsource/bricolage-grotesque/800.css')],
  gingham: () => [import('@fontsource/instrument-serif/400-italic.css')],
  editorial: () => [import('@fontsource/instrument-serif/400.css'), import('@fontsource/instrument-serif/400-italic.css'), import('@fontsource/jetbrains-mono/500.css')],
  playful: () => [import('@fontsource/fredoka/500.css'), import('@fontsource/fredoka/600.css'), import('@fontsource/fredoka/700.css')],
  grid: () => [import('@fontsource/bricolage-grotesque/800.css'), import('@fontsource/jetbrains-mono/500.css'), import('@fontsource/jetbrains-mono/700.css')],
  duotone: () => [import('@fontsource/bricolage-grotesque/800.css')],
  neon: () => [import('@fontsource/tilt-neon/400.css')],
  aura: () => [import('@fontsource/syne/700.css')],
  scrapbook: () => [import('@fontsource/caveat/700.css')],
  colourblock: () => [import('@fontsource/archivo-black/400.css')],
  luxe: () => [import('@fontsource/cormorant-garamond/500.css'), import('@fontsource/cormorant-garamond/500-italic.css')],
  retro: () => [import('@fontsource/shrikhand/400.css')],
  receipt: () => [import('@fontsource/space-mono/400.css'), import('@fontsource/space-mono/700.css')],
  postcard: () => [import('@fontsource/pacifico/400.css'), import('@fontsource/special-elite/400.css')],
  arcade: () => [import('@fontsource/press-start-2p/400.css'), import('@fontsource/silkscreen/400.css'), import('@fontsource/vt323/400.css')],
  chalkboard: () => [import('@fontsource/fredericka-the-great/400.css'), import('@fontsource/patrick-hand/400.css')],
  comic: () => [import('@fontsource/bangers/400.css'), import('@fontsource/comic-neue/700.css')],
  crema: () => [import('@fontsource/dm-serif-display/400.css'), import('@fontsource/dm-serif-display/400-italic.css')],
  matcha: () => [import('@fontsource/young-serif/400.css')],
  riso: () => [import('@fontsource/rubik-mono-one/400.css')],
  morningpost: () => [import('@fontsource/unifrakturmaguntia/400.css'), import('@fontsource/playfair-display/700-italic.css')],
  azulejo: () => [import('@fontsource/yeseva-one/400.css')],
  floursack: () => [import('@fontsource/saira-stencil-one/400.css')],
  patisserie: () => [import('@fontsource/playfair-display/900-italic.css'), import('@fontsource/playfair-display/700-italic.css')],
  sourdough: () => [import('@fontsource/gloock/400.css')],
  cakebox: () => [import('@fontsource/chewy/400.css')],
  heritage: () => [import('@fontsource/im-fell-english/400.css'), import('@fontsource/im-fell-english/400-italic.css')],
  napoli: () => [import('@fontsource/abril-fatface/400.css')],
  pizzabox: () => [import('@fontsource/alfa-slab-one/400.css')],
  amalfi: () => [import('@fontsource/gilda-display/400.css')],
  slice: () => [import('@fontsource/bebas-neue/400.css')],
  dolcevita: () => [import('@fontsource/limelight/400.css')],
  bistro: () => [import('@fontsource/bodoni-moda/700.css'), import('@fontsource/bodoni-moda/400-italic.css')],
  tasting: () => [import('@fontsource/cinzel/600.css')],
  izakaya: () => [import('@fontsource/dela-gothic-one/400.css')],
  tavern: () => [import('@fontsource/pirata-one/400.css')],
  greenhouse: () => [import('@fontsource/italiana/400.css')],
  diner: () => [import('@fontsource/bowlby-one-sc/400.css')],
  streetfood: () => [import('@fontsource/permanent-marker/400.css')],
  menuboard: () => [import('@fontsource/oswald/600.css'), import('@fontsource/oswald/400.css')],
  drivein: () => [import('@fontsource/righteous/400.css')],
  hotsauce: () => [import('@fontsource/bungee/400.css')],
  gelato: () => [import('@fontsource/lilita-one/400.css')],
  sprinkles: () => [import('@fontsource/sniglet/800.css')],
  drip: () => [import('@fontsource/chicle/400.css')],
  softserve: () => [import('@fontsource/cherry-bomb-one/400.css')],
  digicute: () => [import('@fontsource/dotgothic16/400.css')],
  herbarium: () => [import('@fontsource/eb-garamond/500.css'), import('@fontsource/eb-garamond/500-italic.css')],
  hyperbloom: () => [import('@fontsource/bellefair/400.css')],
  wildflower: () => [import('@fontsource/amatic-sc/700.css')],
  stems: () => [import('@fontsource/libre-caslon-display/400.css')],
  gardenparty: () => [import('@fontsource/great-vibes/400.css')],
  chrome: () => [import('@fontsource/unbounded/900.css')],
  barberpole: () => [import('@fontsource/rye/400.css')],
  salon: () => [import('@fontsource/tenor-sans/400.css')],
  concrete: () => [import('@fontsource/space-grotesk/700.css'), import('@fontsource/space-grotesk/500.css')],
  groovy: () => [import('@fontsource/modak/400.css')],
  jelly: () => [import('@fontsource/coiny/400.css')],
  frenchtip: () => [import('@fontsource/prata/400.css')],
  cateye: () => [import('@fontsource/tektur/700.css')],
  swatches: () => [import('@fontsource/krona-one/400.css')],
  coquette: () => [import('@fontsource/pinyon-script/400.css')],
  bathtime: () => [import('@fontsource/baloo-2/800.css')],
  pawprint: () => [import('@fontsource/luckiest-guy/400.css')],
  varsity: () => [import('@fontsource/graduate/400.css')],
  fetch: () => [import('@fontsource/titan-one/400.css')],
  doodle: () => [import('@fontsource/gochi-hand/400.css')],
};
const loaded = new Set<LookId>();
export function loadLookFonts(id: LookId): Promise<void> {
  if (loaded.has(id)) return Promise.resolve();
  loaded.add(id);
  return Promise.all(FONTS[id]()).then(() => undefined, () => undefined);
}
