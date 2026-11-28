// The merchant dashboard's look: White (as always), Glass or Dark. Saved on
// this device only (a shared tablet switches for everyone using it). The
// choice is a class on <html> while the dashboard is open; the styles for it
// are in src/styles/dashboardThemes.css. White adds no class, so it is
// exactly the dashboard as before.

export type DashTheme = 'white' | 'glass' | 'dark';
export const DASH_THEMES: DashTheme[] = ['white', 'glass', 'dark'];

const KEY = 'sf_dash_theme';
const CLASS: Record<DashTheme, string | null> = { white: null, glass: 'sf-glass', dark: 'sf-dark' };

export function readDashTheme(): DashTheme {
  try {
    const v = window.localStorage.getItem(KEY);
    return v === 'glass' || v === 'dark' ? v : 'white';
  } catch {
    return 'white';
  }
}

export function saveDashTheme(theme: DashTheme): void {
  try {
    if (theme === 'white') window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, theme);
  } catch { /* fine: it just isn't remembered */ }
}

/** Puts the theme's class on <html>; null removes it (dashboard closed). */
export function applyDashTheme(theme: DashTheme | null): void {
  const list = document.documentElement.classList;
  list.remove('sf-glass', 'sf-dark');
  const cls = theme ? CLASS[theme] : null;
  if (cls) list.add(cls);
}
