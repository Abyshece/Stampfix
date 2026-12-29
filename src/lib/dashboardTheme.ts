// The merchant dashboard's look: White (as always) or Dark. Saved on
// this device only (a shared tablet switches for everyone using it). The
// choice is a class on <html> while the dashboard is open; the styles for it
// are in src/styles/dashboardThemes.css. The class sf-dash is on in
// both: it brings the headline font.

export type DashTheme = 'white' | 'dark';
export const DASH_THEMES: DashTheme[] = ['white', 'dark'];

const KEY = 'sf_dash_theme';

export function readDashTheme(): DashTheme {
  try {
    return window.localStorage.getItem(KEY) === 'dark' ? 'dark' : 'white';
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
  document.documentElement.classList.toggle('sf-dash', theme !== null);
  document.documentElement.classList.toggle('sf-dark', theme === 'dark');
}
