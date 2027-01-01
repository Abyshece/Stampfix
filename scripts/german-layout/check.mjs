// Opens the site and the dashboard in English and German, at phone and computer
// widths, and lists the places where the longer German text breaks the layout.
//   npm run check:german                       every page
//   npm run check:german -- /pricing /orders   only these
//   SHOTS=dir npm run check:german             also save the German screenshots
// Needs Playwright with Chromium: npm i --no-save playwright && npx playwright install chromium
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { build } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.resolve(import.meta.dirname, '../..');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'german-layout-'));
const CID = '00000000-0000-4000-8000-000000000001';
const WIDTHS = [360, 390, 768, 1024, 1280];
const SHOTS = process.env.SHOTS;
/** Letters come out a little wider on some machines (GitHub's included), so leave room for that here. */
const ROOM = process.env.CI ? '' : '*{letter-spacing:.012em}';
/** Written by the shop (story captions, order notes), or a tile made to hold several lines. */
const SKIP = '.st, [data-order-note]';
/** Every ready-made look of the Business page, at phone widths. */
const LOOKS = [...fs.readFileSync(new URL('../../src/pageLooks/looks.ts', import.meta.url), 'utf8').match(/LOOK_IDS[^=]*=[\s\S]*?;/)[0].matchAll(/'([a-z0-9]+)'/g)].map((m) => `/v/koko-cafe?theme=${m[1]}`);

const PAGES = [
  '/', '/features', '/pricing', '/about', '/use-cases', '/deals', '/partners', '/creator-rewards', '/savings', '/faq', '/wallet-guide', '/find-card', `/stamp?campaign=${CID}`,
  '/unsubscribe', '/stop-emails', '/my-card', '/not-a-page', '/privacy', '/terms', '/cardholder-terms', '/countries', '/india-privacy', '/impressum', '/cookies', '/accessibility',
  ...['stamp-cards', 'campaigns', 'business-page', 'deals', 'insights', 'table-ordering'].map((s) => `/products/${s}`),
  ...['paper-punch-cards', 'loopy-loyalty', 'boomerangme', 'candour'].map((s) => `/compare/${s}`),
  '/v/koko-cafe', '/v/koko-cafe?classic=1', '/demo/restaurant', '/demo/bakery', '/demo/hair-salons', '/demo/nail-studios', '/demo/dog-groomers', '/try/cafe', `/order/${CID}?table=4`, `/?campaign=${CID}`,
  '/scan', '/orders', '/customers', '/activity', '/insights', '/payback', '/campaigns', '/my-deals', '/help', '/guide', '/numbers', '/more', '/settings',
  '/business-page', ...['profile', 'look', 'stories', 'menu', 'card', 'wifi', 'review', 'website', 'instagram', 'qr', 'feedback'].map((s) => `/business-page/${s}`),
  ...['general', 'wallet', 'stamping', 'locations', 'staff', 'billing', 'account', 'privacy', 'danger'].map((s) => `/settings/${s}`),
  ...LOOKS,
  // On the free plan, and with something opened ("page > what to click > then this").
  '/scan?free=1', '/customers?free=1', '/campaigns?free=1', '/insights?free=1', '/settings/billing?free=1', '/settings/wallet?free=1', '/business-page/look?free=1',
  '/scan > button:has(svg.lucide-receipt-text):visible',   '/ > nav.top .btn.b-ink:visible', '/ > footer .btn.b-lime', '/ > button:has(svg.lucide-menu):visible',
  '/?offer=1 > [data-price-pick=many] > fill Studio Mila > [data-build-next]', '/ > [data-build-next]', '/ > [data-build-kind=other]', '/ > [data-price-pick=many] > [data-price-pick=year]', '/ > fill Studio Mila > [data-build-next] > [data-build-next] > [data-build-part=review]', '/ > fill Studio Mila > [data-build-next] > [data-build-next] > [data-build-next]', '/ > [data-price-pick=DE]', '/ > [data-price-pick=many] > [data-price-pick=DE]',
  '/v/koko-cafe?classic=1 > [data-page-tile=feedback]',
  '/business-page?only=1', '/scan?only=1', '/v/koko-cafe?only=1', '/business-page > [data-switch=card]', '/business-page > [data-only-card]',
  ...[0, 1, 2, 3, 4, 5].map((n) => `/scan?tour=${n} > [data-setup-pill-open]`),
  '/campaigns > [data-offer=double]', '/campaigns > [data-offer=close]', '/campaigns > [data-offer=own]', '/campaigns > [data-easy=offer-auto]', '/campaigns > [data-easy=offer-list]',
  '/customers > [data-customer-row]', '/customers > [data-customer-new]', '/my-deals > [data-deal-new]', '/my-deals > [data-deal-new] > [data-deal-type=percent]', '/guide > [data-easy=guide-menu]',
  '/business-page/qr > [data-easy=print-table]', '/business-page/qr > [data-easy=print-poster]', '/business-page/stories > [data-stories-new]', '/business-page/stories > [data-story-open]',
  '/business-page/menu > [data-easy=menu-tables]', '/business-page/menu > [data-easy=menu-coupons]', '/business-page/menu > [data-easy=menu-coupons] > [data-coupon-new]', '/business-page/menu > [data-menu-item] button', '/business-page/menu > [data-menu-cat]',
  ...['checks', 'limit', 'log', 'owner', 'till'].map((s) => `/settings/staff > [data-easy=${s}]`), '/settings/staff > main button.bg-\\[\\#373942\\]', '/settings/locations > main button.bg-\\[\\#373942\\]',
  ...['company', 'notice', 'data'].map((s) => `/settings/privacy > [data-more-options=${s}] summary`), ...['email', 'password'].map((s) => `/settings/account > [data-more-options=${s}] summary`),
  '/scan?team=1', '/settings/billing?free=1 > [data-get-pro]', '/settings/staff?team=owner > [data-easy=person]',
  '/scan > [data-quick-qr]', '/scan > [data-quick-poster]',
  '/scan > [data-give-stamp]', '/scan > fill 0 > [data-stamp-typed]', '/scan > fill nobody > [data-stamp-typed]', '/scan?stamps=8 > fill 0 > [data-stamp-typed]', '/scan?stamps=0 > fill 0 > [data-stamp-typed]',
  '/my-deals > [data-deal-edit] >> nth=0', '/deals > [data-deal-open] >> nth=0', `/order/${CID}?table=4 > button:has(svg.lucide-plus) >> nth=0`,
];

/** Runs in the page: what every short text looks like, keyed by its place in the page. */
function measure(skip) {
  const out = { width: document.documentElement.scrollWidth - innerWidth, wide: [], items: {} };
  const place = (e) => { const p = []; for (; e && e !== document.body; e = e.parentElement) p.push(`${e.tagName}${[...e.parentElement.children].indexOf(e)}`); return p.reverse().join('>'); };
  const visible = (e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest('[aria-hidden="true"], .sr-only, svg');
  const lines = (e) => Math.max(...[e, ...e.querySelectorAll('*')].map(ownLines));
  const ownLines = (e) => {
    const rects = []; let n = 0, bottom = -1e9;
    for (const c of e.childNodes) if (c.nodeType === 3 && c.data.trim()) { const r = document.createRange(); r.selectNodeContents(c); rects.push(...r.getClientRects()); }
    for (const b of rects.filter((x) => x.width > 1 && x.height > 6).sort((a, c) => a.top - c.top)) if (b.top >= bottom - b.height * 0.4) { n++; bottom = b.bottom; } else bottom = Math.max(bottom, b.bottom);
    return n;
  };
  const scroller = (e) => { for (e = e.parentElement; e && e !== document.body; e = e.parentElement) { const o = getComputedStyle(e).overflowX; if (o !== 'visible' && e.tagName !== 'MAIN') return true; } return false; };
  const text = (e) => (e.innerText || '').replace(/\s+/g, ' ').trim();
  for (const e of document.body.querySelectorAll('*')) {
    if (!visible(e) || e.closest(skip)) continue;
    const s = getComputedStyle(e), b = e.getBoundingClientRect(), t = text(e);
    if (b.width < 2 || !t) continue;
    const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim());
    if (own && b.right > innerWidth + 1 && s.position !== 'fixed' && !scroller(e)) out.wide.push(t.slice(0, 60));
    const filled = s.backgroundColor !== 'rgba(0, 0, 0, 0)' || parseFloat(s.borderTopWidth) > 0;
    // Buttons, tabs, menu links and badges: small things that hold one short label.
    const button = e.matches('button, a, [role=tab]') && filled;
    const label = t.length <= (button ? 45 : 30) && !e.querySelector('p, h1, h2, h3, h4, li, small, br, button, a') && (button || e.matches('[role=tab], nav a, nav button, th') || (filled && parseFloat(s.borderTopLeftRadius) > 3)) && b.height < 130;
    const it = { t: t.slice(0, 70) };
    if (label) { it.lines = lines(e); it.tile = e.matches('.tile, .row, [data-page-tile], [data-look-colour]'); }
    if (own || label) {
      // Text cut off by its own box, or sticking out of it.
      if (s.overflowX !== 'visible' && s.overflowX !== 'auto' && s.overflowX !== 'scroll') it.cut = e.scrollWidth - e.clientWidth;
      else if (filled && s.display !== 'inline') it.out = e.scrollWidth - e.clientWidth;
    }
    // Text, buttons and boxes running over the edge of a card they sit in.
    if ((own || filled || e.matches('button')) && s.position !== 'absolute' && s.transform === 'none') {
      const r = document.createRange(); r.selectNodeContents(e); const right = filled || e.matches('button') ? b.right : r.getBoundingClientRect().right;
      for (let c = e.parentElement; c && c !== document.body; c = c.parentElement) {
        const cs = getComputedStyle(c); if (cs.position === 'absolute' || cs.position === 'fixed' || cs.overflowX === 'auto' || cs.overflowX === 'scroll') break;
        if (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' || parseFloat(cs.borderRightWidth) > 0) it.over = Math.max(it.over ?? 0, Math.round(right - c.getBoundingClientRect().right));
        if (cs.overflowX !== 'visible') break;
      }
    }
    // Room to the next thing in the same row.
    const next = e.nextElementSibling;
    if (next && t.length <= 60 && visible(next) && text(next) && text(next).length <= 60 && getComputedStyle(e.parentElement).display.includes('flex') && s.position !== 'absolute' && getComputedStyle(next).position !== 'absolute') {
      const c = next.getBoundingClientRect(); const rg = (x) => { const r = document.createRange(); r.selectNodeContents(x); return r.getBoundingClientRect(); };
      if (c.top < b.bottom - 4 && c.bottom > b.top + 4) { it.gap = Math.round(rg(next).left - rg(e).right); it.next = text(next).slice(0, 40); }
    }
    if (it.lines || it.cut !== undefined || it.out !== undefined || it.over > 1 || it.gap !== undefined) out.items[place(e)] = it;
  }
  return out;
}

/** What is wrong in German and fine in English (text over the edge of a card is always wrong). */
function compare(en, de) {
  const bad = [];
  if (de.width > 1) bad.push(`page scrolls sideways by ${de.width}px`);
  for (const t of new Set(de.wide)) bad.push(`runs off the screen: "${t}"`);
  for (const [k, d] of Object.entries(de.items)) {
    const e = en.items[k] ?? {};
    if (d.lines > (d.tile ? 2 : 1) && d.lines > (e.lines ?? 1)) bad.push(`breaks onto ${d.lines} lines: "${d.t}"`);
    if (d.cut > 1 && !(e.cut > 1)) bad.push(`cut off: "${d.t}"`);
    if (d.out > 1 && !(e.out > 1)) bad.push(`sticks out of its box: "${d.t}"`);
    if (d.over > 1) bad.push(`runs over the edge of its card: "${d.t}"`);
    if (d.gap < 3 && !(e.gap < 3)) bad.push(`touches the next text: "${d.t}" | "${d.next}"`);
  }
  return [...new Set(bad)];
}

process.env.VITE_SUPABASE_URL = 'https://mock.supabase.co';
process.env.VITE_SUPABASE_ANON_KEY = 'mock';
await build({
  root: ROOT, logLevel: 'error', build: { outDir: TMP, emptyOutDir: true, minify: false, reportCompressedSize: false },
  plugins: [{ name: 'harness', transformIndexHtml: { order: 'pre', handler: (h) => h.replace('/src/index.tsx', '/scripts/german-layout/harness.tsx').replace('<script src="https://cdn.tailwindcss.com"></script>', '<link rel="stylesheet" href="/tw.css">') } }],
});
fs.writeFileSync(path.join(TMP, 'in.css'), '@tailwind base;@tailwind components;@tailwind utilities;');
execFileSync('npx', ['-y', 'tailwindcss@3', '-i', path.join(TMP, 'in.css'), '-o', path.join(TMP, 'tw.css'), '--content', `${ROOT}/src/**/*.{ts,tsx}`], { stdio: 'pipe', cwd: TMP });

const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.woff': 'font/woff', '.mp4': 'video/mp4' };
const server = http.createServer((q, r) => {
  const f = path.join(TMP, decodeURIComponent(new URL(q.url, 'http://x').pathname)); const file = path.extname(f) && fs.existsSync(f) ? f : path.join(TMP, 'index.html');
  r.setHeader('content-type', TYPES[path.extname(file)] ?? 'text/html'); fs.createReadStream(file).pipe(r);
}).listen(0);
const base = `http://localhost:${server.address().port}`;

const browser = await chromium.launch({ args: ['--font-render-hinting=none'] });
const open = async (lang) => {
  const c = await browser.newContext({ locale: lang === 'de' ? 'de-DE' : 'en-GB', reducedMotion: 'reduce' });
  await c.addInitScript((l) => { localStorage.setItem('lang', l); localStorage.setItem('sf_cookie_consent_v1', JSON.stringify({ essential: true, functional: true, analytics: false, ts: Date.now(), v: 2 })); }, lang);
  await c.route((u) => u.origin !== base, (r) => {
    const f = path.join(TMP, 'brand/photos', path.basename(new URL(r.request().url()).pathname));
    return r.request().url().includes('mock.supabase.co') ? r.fulfill({ path: fs.existsSync(f) ? f : path.join(TMP, 'brand/photos/barista.webp') }) : r.abort();
  });
  const p = await c.newPage(); p.on('pageerror', (e) => console.error('page error', p.url(), e.message)); return p;
};
const wanted = process.argv.slice(2); const queue = wanted.length ? wanted : [...PAGES]; const found = {};
await Promise.all(Array.from({ length: Math.min(4, queue.length) }, async () => {
  const [en, de] = await Promise.all([open('en'), open('de')]);
  for (let url; (url = queue.shift());) {
    const widths = url.includes('?theme=') ? WIDTHS.slice(0, 2) : WIDTHS;
    const [address, ...clicks] = url.split(' > ');
    const look = async (p) => {
      await p.setViewportSize({ width: WIDTHS[0], height: 900 }); await p.goto(base + address);
      await p.waitForFunction(() => document.querySelector('#root')?.innerText.trim().length > 10, null, { timeout: 15000 }).catch(() => console.error('nothing to see on', url));
      await p.waitForTimeout(700); await p.evaluate(() => document.fonts.ready); if (ROOM) await p.addStyleTag({ content: ROOM });
      for (const click of clicks) { await (click.startsWith('fill ') ? p.locator('[data-home] input').first().fill(click.slice(5)) : p.locator(click).first().click({ timeout: 3000 })).catch((e) => console.error('could not click', url, e.message.split('\n')[0])); await p.waitForTimeout(500); }
      const res = [];
      for (const w of widths) {
        await p.setViewportSize({ width: w, height: 900 }); await p.waitForTimeout(150); res.push(await p.evaluate(measure, SKIP));
        if (SHOTS && p === de) await p.screenshot({ path: path.join(SHOTS, `${url.replace(/\W+/g, '_')}-${w}.png`), fullPage: true });
      }
      return res;
    };
    const [a, b] = await Promise.all([look(en), look(de)]);
    widths.forEach((w, i) => { for (const m of compare(a[i], b[i])) ((found[url] ??= {})[m] ??= []).push(w); });
  }
}));
await browser.close(); server.close(); fs.rmSync(TMP, { recursive: true });

const n = Object.values(found).reduce((x, f) => x + Object.keys(f).length, 0);
for (const [url, f] of Object.entries(found)) { console.log(`\n${url}`); for (const [m, w] of Object.entries(f)) console.log(`  ${m}  (${w.join(', ')}px)`); }
console.log(n ? `\n${n} places where German breaks the layout.` : 'German fits everywhere.');
process.exit(n ? 1 : 0);
