/**
 * Countries where a shop can't sign up: Stripe can't take payments there, or
 * sanctions apply. Shown to visitors on /countries; the Terms point there.
 */
export const CLOSED_COUNTRIES: [string, string][] = [
  ['BY', 'Belarus'], ['CN', 'China'], ['CU', 'Cuba'], ['IR', 'Iran'], ['KP', 'North Korea'], ['RU', 'Russia'], ['SY', 'Syria'], ['XK', 'Kosovo'],
];

/** The visitor's likely country, from their clock. They can change it. */
export function guessCountry(): string {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
  if (/^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Montreal|Moncton)$/.test(zone)) return 'CA';
  return ({ 'Europe/Berlin': 'DE', 'Europe/Vienna': 'AT', 'Europe/Zurich': 'CH', 'Asia/Kolkata': 'IN', 'Asia/Calcutta': 'IN' } as Record<string, string>)[zone] ?? '';
}
