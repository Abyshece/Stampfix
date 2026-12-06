/**
 * The 24 Business page looks a Pro shop (or a demo page) can pick. Each look has its own colours,
 * fonts and shapes; the shop's logo, name, photos, buttons and links stay the same.
 * No look (null) is the classic page.
 */
export const LOOK_IDS = [
  'bold', 'typewriter', 'photo', 'night', 'candy', 'deep',
  'sticker', 'gingham', 'editorial', 'playful', 'grid', 'duotone',
  'neon', 'aura', 'scrapbook', 'colourblock', 'luxe', 'retro',
  'receipt', 'postcard', 'arcade', 'chalkboard', 'comic', 'y2k',
] as const;
export type LookId = typeof LOOK_IDS[number];

export function isLookId(v: unknown): v is LookId {
  return typeof v === 'string' && (LOOK_IDS as readonly string[]).includes(v);
}

/** Names in the pickers (English default; German in the locale file under dash.page.looks). */
export const LOOK_NAMES: Record<LookId, string> = {
  bold: 'Bold colour', typewriter: 'Typewriter', photo: 'Photo background', night: 'Night', candy: 'Candy', deep: 'Deep colour',
  sticker: 'Sticker', gingham: 'Gingham', editorial: 'Editorial', playful: 'Playful', grid: 'Grid', duotone: 'Duotone',
  neon: 'Neon', aura: 'Aura', scrapbook: 'Scrapbook', colourblock: 'Colour block', luxe: 'Luxe', retro: 'Retro',
  receipt: 'Receipt', postcard: 'Postcard', arcade: 'Arcade', chalkboard: 'Chalkboard', comic: 'Comic', y2k: 'Y2K',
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
  y2k: () => [import('@fontsource/bagel-fat-one/400.css')],
};
const loaded = new Set<LookId>();
export function loadLookFonts(id: LookId): Promise<void> {
  if (loaded.has(id)) return Promise.resolve();
  loaded.add(id);
  return Promise.all(FONTS[id]()).then(() => undefined, () => undefined);
}
