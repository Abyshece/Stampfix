// What a visitor put together in the home page builder, kept in this tab until
// their account exists and then used for their new shop.

import { getMyBusinessPage } from './businessPage';
import { setPageFeature } from './pageFeatures';

const KEY = 'sf_built_page';
export interface BuiltPage { offer: string; stamps: number; icon: string; show: string[] }

export function saveBuiltPage(b: BuiltPage): void {
  try { sessionStorage.setItem(KEY, JSON.stringify(b)); } catch { /* ignore */ }
}

export function readBuiltPage(): BuiltPage | null {
  try { return JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as BuiltPage | null; } catch { return null; }
}

/** Switches the new shop's page parts to what was picked. Never blocks a sign-up: it can all be changed later. */
export async function applyBuiltPage(campaignId: string): Promise<void> {
  const built = readBuiltPage();
  if (!built) return;
  try {
    sessionStorage.removeItem(KEY);
    await getMyBusinessPage(campaignId); // creates the page
    // How a new page starts; only the differences are saved.
    const start = { card: true, menu: false, feedback: true, game: true };
    for (const key of Object.keys(start) as (keyof typeof start)[]) {
      const on = built.show.includes(key);
      if (on !== start[key]) await setPageFeature(campaignId, key, on);
    }
  } catch (err) {
    console.warn('[signup] built page not applied:', err);
  }
}
