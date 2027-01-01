import { getCookieConsent } from './cookieConsent';

/** DataFast (third-party website statistics) sets cookies, so it only loads once the visitor allows statistics. */
export function syncDataFast() {
  const on = getCookieConsent()?.analytics;
  const loaded = document.getElementById('datafast');
  if (on && !loaded) {
    const s = document.createElement('script');
    s.id = 'datafast';
    s.defer = true;
    s.dataset.websiteId = 'dfid_MlhbIucoGGoWWsPwnY7cb';
    s.dataset.domain = 'stampfix.app';
    s.src = 'https://datafa.st/js/script.js';
    document.head.appendChild(s);
  } else if (!on && loaded) {
    // Withdrawn: a loaded script can't be stopped, so forget its cookies and start the page again without it.
    for (const c of document.cookie.split('; ').map((x) => x.split('=')[0]).filter((n) => n.startsWith('datafast'))) {
      for (const domain of ['', '; domain=.stampfix.app']) document.cookie = `${c}=; path=/; max-age=0${domain}`;
    }
    window.location.reload();
  }
}
