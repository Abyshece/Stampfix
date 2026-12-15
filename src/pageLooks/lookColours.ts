import type { CSSProperties } from 'react';
import type { LookId } from './looks';

/**
 * The shop's own colours on top of a ready-made look (Pro). Each key is one part of the page; a key that isn't
 * set keeps the look's colour. s1 to s3 are the big shapes of the 50 shop looks (only those looks have them).
 * Stored as business_pages.theme_colors ({"bg":"#FFF3E4",...}) and drawn by looks-colours.css.
 */
export const COLOUR_KEYS = ['bg', 'text', 'name', 'hl', 'card', 'cardtext', 'btn', 'btntext', 's1', 's2', 's3'] as const;
export type ColourKey = typeof COLOUR_KEYS[number];
export type LookColours = Partial<Record<ColourKey, string>>;

export const COLOUR_NAMES: Record<ColourKey, string> = {
  bg: 'Background', text: 'Text', name: 'Name', hl: 'Name highlight', card: 'Stamp card', cardtext: 'Stamp card text',
  btn: 'Buttons', btntext: 'Button text', s1: 'Shape 1', s2: 'Shape 2', s3: 'Shape 3',
};

const HEX = /^#[0-9A-Fa-f]{6}$/;

/** Only known keys with #RRGGBB values; null when nothing is left. */
export function toLookColours(v: unknown): LookColours | null {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const o = v as Record<string, unknown>;
  const out: LookColours = {};
  for (const k of COLOUR_KEYS) { const x = o[k]; if (typeof x === 'string' && HEX.test(x)) out[k] = x.toUpperCase(); }
  return Object.keys(out).length ? out : null;
}

/** The keys a look can change: shapes only on the looks that have them. */
export const lookColourKeys = (look: LookId): ColourKey[] => COLOUR_KEYS.filter((k) => k in LOOK_COLOURS[look]);

/** Classes and CSS variables for the page root. */
export function colourProps(colours: LookColours | null | undefined): { className: string; style: CSSProperties } {
  const style: Record<string, string> = {};
  const cls: string[] = [];
  for (const k of COLOUR_KEYS) {
    const x = colours?.[k];
    if (!x) continue;
    if (k === 's1' || k === 's2' || k === 's3') style[`--${k}`] = x;
    else { style[`--c-${k}`] = x; cls.push(`c-${k}`); }
  }
  return { className: cls.join(' '), style: style as CSSProperties };
}

/** Each look's own colours, read from the rendered looks (shown in the colour editor). */
export const LOOK_COLOURS: Record<LookId, LookColours> = {
  bold: { bg: '#FF5533', text: '#2A1A1A', name: '#1A1423', hl: '#1A1423', card: '#1A1423', cardtext: '#FFF3E4', btn: '#FFF3E4', btntext: '#1A1423' },
  typewriter: { bg: '#FFD447', text: '#1A1423', name: '#1A1423', hl: '#1A1423', card: '#FFF3E4', cardtext: '#1A1423', btn: '#FFD447', btntext: '#1A1423' },
  photo: { bg: '#2A0B40', text: '#FFFFFF', name: '#FFFFFF', hl: '#FFFFFF', card: '#FFFFFF', cardtext: '#3B1259', btn: '#2A0B40', btntext: '#FFFFFF' },
  night: { bg: '#141016', text: '#FFF3E4', name: '#FFD447', hl: '#FFD447', card: '#FFD447', cardtext: '#141016', btn: '#231D27', btntext: '#FFF3E4' },
  candy: { bg: '#FFB3C7', text: '#3B1259', name: '#3B1259', hl: '#3B1259', card: '#3B1259', cardtext: '#FFF3E4', btn: '#FFFFFF', btntext: '#3B1259' },
  deep: { bg: '#3B1259', text: '#FFF3E4', name: '#FFF3E4', hl: '#FFF3E4', card: '#FFF3E4', cardtext: '#3B1259', btn: '#FFB3C7', btntext: '#3B1259' },
  sticker: { bg: '#FF5533', text: '#1A1423', name: '#FFF3E4', hl: '#FFF3E4', card: '#FFD447', cardtext: '#1A1423', btn: '#A8EFCB', btntext: '#1A1423' },
  gingham: { bg: '#FFF8EC', text: '#5A3A2E', name: '#C62828', hl: '#C62828', card: '#1F5130', cardtext: '#FFF8EC', btn: '#C62828', btntext: '#FFF8EC' },
  editorial: { bg: '#F3EEE4', text: '#3D3730', name: '#16130F', hl: '#16130F', card: '#16130F', cardtext: '#F3EEE4', btn: '#F3EEE4', btntext: '#16130F' },
  playful: { bg: '#9AD7FF', text: '#2A0B40', name: '#2A0B40', hl: '#2A0B40', card: '#2A0B40', cardtext: '#FFF3E4', btn: '#FFD447', btntext: '#2A0B40' },
  grid: { bg: '#F4F4F1', text: '#0E0E0E', name: '#0E0E0E', hl: '#0E0E0E', card: '#0E0E0E', cardtext: '#C8F560', btn: '#FFFFFF', btntext: '#0E0E0E' },
  duotone: { bg: '#0B4F55', text: '#FFF3E4', name: '#FFB3C7', card: '#FFB3C7', cardtext: '#0B4F55', btn: '#0B4F55', btntext: '#FFF3E4' },
  neon: { bg: '#0D0B1A', text: '#CFC8E8', name: '#FFE6FA', hl: '#FFE6FA', card: '#0D0B1A', cardtext: '#F4EEFF', btn: '#0D0B1A', btntext: '#F4EEFF' },
  aura: { bg: '#FFF1F4', text: '#4A3358', name: '#2A0B40', hl: '#2A0B40', card: '#FFF1F4', cardtext: '#2A0B40', btn: '#FFFFFF', btntext: '#2A0B40' },
  scrapbook: { bg: '#EADCC2', text: '#3A2418', name: '#3A2418', hl: '#3A2418', card: '#FFFDF5', cardtext: '#3A2418', btn: '#FFFDF5', btntext: '#3A2418' },
  colourblock: { bg: '#1A1423', text: '#1A1423', name: '#1A1423', hl: '#1A1423', card: '#FFB3C7', cardtext: '#1A1423', btn: '#A8EFCB', btntext: '#1A1423' },
  luxe: { bg: '#F6F1E8', text: '#3A3530', name: '#111111', hl: '#111111', card: '#111111', cardtext: '#F6F1E8', btn: '#F6F1E8', btntext: '#111111' },
  retro: { bg: '#FFF1DC', text: '#4A2412', name: '#C2410C', hl: '#C2410C', card: '#C2410C', cardtext: '#FFF1DC', btn: '#6B3A1E', btntext: '#FFF1DC' },
  receipt: { bg: '#FF5533', text: '#1E1E1E', name: '#1E1E1E', hl: '#1E1E1E', card: '#FF5533', cardtext: '#1E1E1E', btn: '#FF5533', btntext: '#1E1E1E' },
  postcard: { bg: '#FBF4E6', text: '#1D2B4A', name: '#D7263D', hl: '#D7263D', card: '#FFFFFF', cardtext: '#1D2B4A', btn: '#FFFFFF', btntext: '#1D2B4A' },
  arcade: { bg: '#1B0F3B', text: '#CFC6F2', name: '#FFD447', hl: '#FFD447', card: '#FFD447', cardtext: '#1B0F3B', btn: '#3EF0FF', btntext: '#1B0F3B' },
  chalkboard: { bg: '#26342C', text: '#E3DED0', name: '#F2EFE6', hl: '#F2EFE6', card: '#26342C', cardtext: '#F6E27A', btn: '#26342C', btntext: '#F2EFE6' },
  comic: { bg: '#FFD447', text: '#111111', name: '#FFFFFF', hl: '#FFFFFF', card: '#E4312B', cardtext: '#FFFFFF', btn: '#FFFFFF', btntext: '#111111' },
  crema: { bg: '#FFF3E4', text: '#1A1423', name: '#1A1423', hl: '#FF5533', card: '#1A1423', cardtext: '#FFF3E4', btn: '#FFFFFF', btntext: '#1A1423', s1: '#FFD447', s2: '#A8EFCB', s3: '#9AD7FF' },
  matcha: { bg: '#A8EFCB', text: '#1A1423', name: '#1A1423', hl: '#0B4F55', card: '#FFD447', cardtext: '#1A1423', btn: '#FFFFFF', btntext: '#1A1423', s1: '#FFD447', s2: '#FFB3C7', s3: '#9AD7FF' },
  riso: { bg: '#FF5533', text: '#1A1423', name: '#1A1423', hl: '#FFF3E4', card: '#1A1423', cardtext: '#FFF3E4', btn: '#FFFFFF', btntext: '#1A1423', s1: '#FFD447', s2: '#FFB3C7', s3: '#A8EFCB' },
  morningpost: { bg: '#9AD7FF', text: '#1A1423', name: '#1A1423', hl: '#FF5533', card: '#1A1423', cardtext: '#FFF3E4', btn: '#FFFFFF', btntext: '#1A1423', s1: '#FFD447', s2: '#FF5533', s3: '#A8EFCB' },
  azulejo: { bg: '#3B1259', text: '#1A1423', name: '#1A1423', hl: '#FF5533', card: '#FFD447', cardtext: '#1A1423', btn: '#FFF3E4', btntext: '#1A1423', s1: '#FFD447', s2: '#9AD7FF', s3: '#A8EFCB' },
  floursack: { bg: '#FFD447', text: '#1A1423', name: '#1A1423', hl: '#FF5533', card: '#1A1423', cardtext: '#FFF3E4', btn: '#FFFFFF', btntext: '#1A1423', s1: '#FF5533', s2: '#A8EFCB', s3: '#9AD7FF' },
  patisserie: { bg: '#FFB3C7', text: '#1A1423', name: '#1A1423', hl: '#FF5533', card: '#1A1423', cardtext: '#FFF3E4', btn: '#FFFFFF', btntext: '#1A1423', s1: '#FFD447', s2: '#FFF3E4', s3: '#A8EFCB' },
  sourdough: { bg: '#FFF3E4', text: '#1A1423', name: '#1A1423', hl: '#FFD447', card: '#1A1423', cardtext: '#FFF3E4', btn: '#FFFFFF', btntext: '#1A1423', s1: '#FF5533', s2: '#FFD447', s3: '#A8EFCB' },
  cakebox: { bg: '#9AD7FF', text: '#1A1423', name: '#1A1423', hl: '#FF5533', card: '#FFB3C7', cardtext: '#1A1423', btn: '#FFFFFF', btntext: '#1A1423', s1: '#FFB3C7', s2: '#FFD447', s3: '#A8EFCB' },
  heritage: { bg: '#0B4F55', text: '#FFF3E4', name: '#FFF3E4', hl: '#FFD447', card: '#FFD447', cardtext: '#1A1423', btn: '#FFF3E4', btntext: '#1A1423', s1: '#FFD447', s2: '#FFB3C7', s3: '#A8EFCB' },
  napoli: { bg: '#FFF3E4', text: '#1A1423', name: '#1A1423', hl: '#FF5533', card: '#1A1423', cardtext: '#FFF3E4', btn: '#FFFFFF', btntext: '#1A1423', s1: '#FF5533', s2: '#A8EFCB', s3: '#FFD447' },
  pizzabox: { bg: '#FF5533', text: '#1A1423', name: '#1A1423', hl: '#FFF3E4', card: '#FFD447', cardtext: '#1A1423', btn: '#FFFFFF', btntext: '#1A1423', s1: '#FFD447', s2: '#FFF3E4', s3: '#A8EFCB' },
  amalfi: { bg: '#FFD447', text: '#1A1423', name: '#1A1423', hl: '#FF5533', card: '#1A1423', cardtext: '#FFF3E4', btn: '#FFFFFF', btntext: '#1A1423', s1: '#9AD7FF', s2: '#FF5533', s3: '#A8EFCB' },
  slice: { bg: '#1A1423', text: '#1A1423', name: '#1A1423', hl: '#FFD447', card: '#FF5533', cardtext: '#1A1423', btn: '#FFF3E4', btntext: '#1A1423', s1: '#FF5533', s2: '#FFD447', s3: '#A8EFCB' },
  dolcevita: { bg: '#A8EFCB', text: '#1A1423', name: '#1A1423', hl: '#FF5533', card: '#1A1423', cardtext: '#FFF3E4', btn: '#FFFFFF', btntext: '#1A1423', s1: '#FF5533', s2: '#FFB3C7', s3: '#FFD447' },
  bistro: { bg: '#FFF3E4', text: '#1A1423', name: '#1A1423', hl: '#FF5533', card: '#1A1423', cardtext: '#FFF3E4', btn: '#FFFFFF', btntext: '#1A1423', s1: '#FF5533', s2: '#9AD7FF', s3: '#FFD447' },
  tasting: { bg: '#3B1259', text: '#FFF3E4', name: '#FFF3E4', hl: '#FFD447', card: '#FFD447', cardtext: '#1A1423', btn: '#FFF3E4', btntext: '#1A1423', s1: '#FFD447', s2: '#FFB3C7', s3: '#A8EFCB' },
  izakaya: { bg: '#FF5533', text: '#1A1423', name: '#1A1423', hl: '#FFF3E4', card: '#1A1423', cardtext: '#FFF3E4', btn: '#FFFFFF', btntext: '#1A1423', s1: '#FFD447', s2: '#FFB3C7', s3: '#A8EFCB' },
  tavern: { bg: '#0B4F55', text: '#FFF3E4', name: '#FFF3E4', hl: '#FFD447', card: '#FFD447', cardtext: '#1A1423', btn: '#FFF3E4', btntext: '#1A1423', s1: '#FFD447', s2: '#FF5533', s3: '#A8EFCB' },
  greenhouse: { bg: '#A8EFCB', text: '#FFF3E4', name: '#FFF3E4', hl: '#FFD447', card: '#1A1423', cardtext: '#FFF3E4', btn: '#FFFFFF', btntext: '#1A1423', s1: '#0B4F55', s2: '#FFD447', s3: '#9AD7FF' },
  diner: { bg: '#FFB3C7', text: '#1A1423', name: '#1A1423', hl: '#FF5533', card: '#9AD7FF', cardtext: '#1A1423', btn: '#FFFFFF', btntext: '#1A1423', s1: '#9AD7FF', s2: '#FFD447', s3: '#A8EFCB' },
  streetfood: { bg: '#FFD447', text: '#FFF3E4', name: '#FFF3E4', hl: '#FFD447', card: '#1A1423', cardtext: '#FFF3E4', btn: '#FFFFFF', btntext: '#1A1423', s1: '#1A1423', s2: '#FF5533', s3: '#A8EFCB' },
  menuboard: { bg: '#1A1423', text: '#FFF3E4', name: '#FFF3E4', hl: '#FFD447', card: '#FF5533', cardtext: '#1A1423', btn: '#FFF3E4', btntext: '#1A1423', s1: '#FF5533', s2: '#FFD447', s3: '#A8EFCB' },
  drivein: { bg: '#9AD7FF', text: '#1A1423', name: '#1A1423', hl: '#FF5533', card: '#1A1423', cardtext: '#FFF3E4', btn: '#FFFFFF', btntext: '#1A1423', s1: '#FFD447', s2: '#FF5533', s3: '#A8EFCB' },
  hotsauce: { bg: '#FF5533', text: '#1A1423', name: '#1A1423', hl: '#FFF3E4', card: '#1A1423', cardtext: '#FFF3E4', btn: '#FFFFFF', btntext: '#1A1423', s1: '#FFD447', s2: '#FFB3C7', s3: '#A8EFCB' },
  gelato: { bg: '#FFB3C7', text: '#1A1423', name: '#1A1423', hl: '#FF5533', card: '#1A1423', cardtext: '#FFF3E4', btn: '#FFFFFF', btntext: '#1A1423', s1: '#FFD447', s2: '#A8EFCB', s3: '#9AD7FF' },
  sprinkles: { bg: '#FFF3E4', text: '#1A1423', name: '#1A1423', hl: '#FF5533', card: '#1A1423', cardtext: '#FFF3E4', btn: '#FFFFFF', btntext: '#1A1423', s1: '#FFB3C7', s2: '#9AD7FF', s3: '#FFD447' },
  drip: { bg: '#A8EFCB', text: '#1A1423', name: '#1A1423', hl: '#FF5533', card: '#1A1423', cardtext: '#FFF3E4', btn: '#FFFFFF', btntext: '#1A1423', s1: '#FFB3C7', s2: '#FFD447', s3: '#9AD7FF' },
  softserve: { bg: '#FFD447', text: '#1A1423', name: '#1A1423', hl: '#FF5533', card: '#FFB3C7', cardtext: '#1A1423', btn: '#FFFFFF', btntext: '#1A1423', s1: '#FFB3C7', s2: '#9AD7FF', s3: '#A8EFCB' },
  digicute: { bg: '#9AD7FF', text: '#FFF3E4', name: '#FFF3E4', hl: '#FFB3C7', card: '#1A1423', cardtext: '#FFF3E4', btn: '#FFFFFF', btntext: '#1A1423', s1: '#3B1259', s2: '#FFB3C7', s3: '#FFD447' },
  herbarium: { bg: '#FFF3E4', text: '#FFF3E4', name: '#FFF3E4', hl: '#FFD447', card: '#1A1423', cardtext: '#FFF3E4', btn: '#FFFFFF', btntext: '#1A1423', s1: '#0B4F55', s2: '#FFB3C7', s3: '#FFD447' },
  hyperbloom: { bg: '#3B1259', text: '#FFF3E4', name: '#FFF3E4', hl: '#FFB3C7', card: '#FFB3C7', cardtext: '#1A1423', btn: '#FFF3E4', btntext: '#1A1423', s1: '#FFB3C7', s2: '#FFD447', s3: '#A8EFCB' },
  wildflower: { bg: '#FFD447', text: '#1A1423', name: '#1A1423', hl: '#FF5533', card: '#1A1423', cardtext: '#FFF3E4', btn: '#FFFFFF', btntext: '#1A1423', s1: '#A8EFCB', s2: '#FFB3C7', s3: '#9AD7FF' },
  stems: { bg: '#FFB3C7', text: '#1A1423', name: '#1A1423', hl: '#FF5533', card: '#1A1423', cardtext: '#FFF3E4', btn: '#FFFFFF', btntext: '#1A1423', s1: '#FF5533', s2: '#FFD447', s3: '#A8EFCB' },
  gardenparty: { bg: '#A8EFCB', text: '#1A1423', name: '#1A1423', hl: '#FF5533', card: '#FFB3C7', cardtext: '#1A1423', btn: '#FFFFFF', btntext: '#1A1423', s1: '#FFB3C7', s2: '#FFD447', s3: '#9AD7FF' },
  chrome: { bg: '#1A1423', text: '#FFF3E4', name: '#FFF3E4', hl: '#9AD7FF', card: '#9AD7FF', cardtext: '#1A1423', btn: '#FFF3E4', btntext: '#1A1423', s1: '#9AD7FF', s2: '#FFB3C7', s3: '#FFD447' },
  barberpole: { bg: '#FFF3E4', text: '#1A1423', name: '#1A1423', hl: '#FF5533', card: '#FF5533', cardtext: '#1A1423', btn: '#FFFFFF', btntext: '#1A1423', s1: '#FF5533', s2: '#9AD7FF', s3: '#FFD447' },
  salon: { bg: '#FFD447', text: '#1A1423', name: '#1A1423', hl: '#FF5533', card: '#1A1423', cardtext: '#FFF3E4', btn: '#FFFFFF', btntext: '#1A1423', s1: '#FF5533', s2: '#9AD7FF', s3: '#A8EFCB' },
  concrete: { bg: '#9AD7FF', text: '#1A1423', name: '#1A1423', hl: '#FF5533', card: '#1A1423', cardtext: '#FFF3E4', btn: '#FFFFFF', btntext: '#1A1423', s1: '#FF5533', s2: '#FFD447', s3: '#A8EFCB' },
  groovy: { bg: '#FF5533', text: '#FFF3E4', name: '#FFF3E4', hl: '#FFD447', card: '#1A1423', cardtext: '#FFF3E4', btn: '#FFFFFF', btntext: '#1A1423', s1: '#1A1423', s2: '#FFD447', s3: '#A8EFCB' },
  jelly: { bg: '#FFB3C7', text: '#1A1423', name: '#1A1423', hl: '#FF5533', card: '#1A1423', cardtext: '#FFF3E4', btn: '#FFFFFF', btntext: '#1A1423', s1: '#FF5533', s2: '#FFD447', s3: '#A8EFCB' },
  frenchtip: { bg: '#FFF3E4', text: '#1A1423', name: '#1A1423', hl: '#FF5533', card: '#1A1423', cardtext: '#FFF3E4', btn: '#FFFFFF', btntext: '#1A1423', s1: '#FFB3C7', s2: '#FF5533', s3: '#FFD447' },
  cateye: { bg: '#3B1259', text: '#1A1423', name: '#1A1423', hl: '#3B1259', card: '#FFB3C7', cardtext: '#1A1423', btn: '#FFF3E4', btntext: '#1A1423', s1: '#FFB3C7', s2: '#9AD7FF', s3: '#FFD447' },
  swatches: { bg: '#FFD447', text: '#1A1423', name: '#1A1423', hl: '#FF5533', card: '#9AD7FF', cardtext: '#1A1423', btn: '#FFFFFF', btntext: '#1A1423', s1: '#9AD7FF', s2: '#FFB3C7', s3: '#A8EFCB' },
  coquette: { bg: '#FFB3C7', text: '#1A1423', name: '#1A1423', hl: '#FF5533', card: '#1A1423', cardtext: '#FFF3E4', btn: '#FFFFFF', btntext: '#1A1423', s1: '#FF5533', s2: '#FFF3E4', s3: '#FFD447' },
  bathtime: { bg: '#9AD7FF', text: '#1A1423', name: '#1A1423', hl: '#FF5533', card: '#1A1423', cardtext: '#FFF3E4', btn: '#FFFFFF', btntext: '#1A1423', s1: '#FFD447', s2: '#A8EFCB', s3: '#FFB3C7' },
  pawprint: { bg: '#FFD447', text: '#1A1423', name: '#1A1423', hl: '#FF5533', card: '#FF5533', cardtext: '#1A1423', btn: '#FFFFFF', btntext: '#1A1423', s1: '#FF5533', s2: '#A8EFCB', s3: '#9AD7FF' },
  varsity: { bg: '#0B4F55', text: '#FFF3E4', name: '#FFF3E4', hl: '#FFD447', card: '#FFD447', cardtext: '#1A1423', btn: '#FFF3E4', btntext: '#1A1423', s1: '#FFD447', s2: '#FF5533', s3: '#A8EFCB' },
  fetch: { bg: '#A8EFCB', text: '#FFF3E4', name: '#FFF3E4', hl: '#FFD447', card: '#1A1423', cardtext: '#FFF3E4', btn: '#FFFFFF', btntext: '#1A1423', s1: '#1A1423', s2: '#FFD447', s3: '#9AD7FF' },
  doodle: { bg: '#FFF3E4', text: '#1A1423', name: '#1A1423', hl: '#FF5533', card: '#1A1423', cardtext: '#FFF3E4', btn: '#FFFFFF', btntext: '#1A1423', s1: '#9AD7FF', s2: '#FFD447', s3: '#A8EFCB' },
};
