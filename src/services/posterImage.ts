import { toBlob } from 'html-to-image';
import i18n from 'i18next';
import { posterInk, expandHex } from './posterInk';
// Client-side PNG export for the Instagram square and the table QR.
// Backgrounds honour the poster colour/gradient setting (same value the
// pamphlet uses); the QR comes from CORS-enabled api.qrserver.com.

interface PC { id: string; businessName?: string | null; primaryColor?: string | null; posterColor?: string | null; }

const isHex = (v?: string | null): v is string => !!v && /^#[0-9a-fA-F]{6}$/.test(v);
const lum = (h: string) => {
  const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b;
};
const parseGrad = (s?: string | null) => {
  const m = /linear-gradient\(\s*(-?\d+)deg\s*,\s*(#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3})(?![0-9a-fA-F])[^,]*,\s*(#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3})(?![0-9a-fA-F])/.exec(s || '');
  return m ? { angle: +m[1], from: expandHex(m[2]), to: expandHex(m[3]) } : null;
};
// Same rule as the print posters (see posterInk): the ink that reads on both
// ends of a gradient, plus a soft outline when it runs from light to dark.
const inkFor = (bg: string) => {
  const g = parseGrad(bg);
  const { light, halo } = posterInk(g ? `linear-gradient(${g.from}, ${g.to})` : isHex(bg) ? bg : '#FFFFFF');
  return { ink: light ? '#1A1A1A' : '#FFFFFF', halo: halo ? (light ? 'rgba(255,255,255,0.95)' : 'rgba(0,0,0,0.8)') : null };
};

function info(c: PC, bg?: string | null, url?: string | null) {
  const posterBg = bg && (isHex(bg) || /gradient\(/i.test(bg)) ? bg : '#FFFFFF';
  const cardColor = isHex(c.primaryColor) ? c.primaryColor : isHex(c.posterColor) ? c.posterColor : '#75FBFD';
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://stampfix.app';
  // The Business page when the shop has one, else the direct join link.
  const joinUrl = url || `${origin}/?campaign=${encodeURIComponent(c.id)}`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=600x600&margin=0&data=${encodeURIComponent(joinUrl)}`;
  const { ink, halo } = inkFor(posterBg);
  return { posterBg, ink, halo, cardColor, name: c.businessName || 'Your Business', qrUrl };
}

/** Soft outline under the text that follows (none unless the gradient needs it). */
function textHalo(x: CanvasRenderingContext2D, halo: string | null) {
  x.shadowColor = halo ?? 'transparent'; x.shadowBlur = halo ? 10 : 0; x.shadowOffsetX = 0; x.shadowOffsetY = 0;
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'stampfix';
const loadImg = (url: string): Promise<HTMLImageElement> =>
  new Promise((res, rej) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = () => rej(new Error('qr')); i.src = url; });

function rr(x: CanvasRenderingContext2D, X: number, Y: number, w: number, h: number, r: number) {
  x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r);
  x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath();
}
function applyBg(x: CanvasRenderingContext2D, bg: string, w: number, h: number) {
  const g = parseGrad(bg);
  if (g) {
    const rad = g.angle * Math.PI / 180, dx = Math.sin(rad), dy = -Math.cos(rad), L = Math.hypot(w, h);
    const grad = x.createLinearGradient(w / 2 - dx * L / 2, h / 2 - dy * L / 2, w / 2 + dx * L / 2, h / 2 + dy * L / 2);
    grad.addColorStop(0, g.from); grad.addColorStop(1, g.to); x.fillStyle = grad;
  } else x.fillStyle = isHex(bg) ? bg : '#FFFFFF';
  x.fillRect(0, 0, w, h);
}
function mark(x: CanvasRenderingContext2D, X: number, Y: number, h: number, col: string) {
  const k = h / 90; x.fillStyle = col;
  rr(x, X + 8 * k, Y + 12 * k, 66 * k, 66 * k, 4 * k); x.fill();
  x.beginPath(); x.arc(X + 140 * k, Y + 45 * k, 34 * k, 0, 7); x.fill();
  x.save(); x.translate(X + 240 * k, Y + 45 * k);
  for (const a of [Math.PI / 4, -Math.PI / 4]) { x.save(); x.rotate(a); rr(x, -45 * k, -9 * k, 90 * k, 18 * k, 9 * k); x.fill(); x.restore(); }
  x.restore();
}
function peekCard(x: CanvasRenderingContext2D, cx: number, cy: number, w: number, rot: number, bg: string) {
  const h = w * 1.42, ink = lum(isHex(bg) ? bg : '#75FBFD') > 150 ? '#1A2540' : '#FFFFFF';
  x.save(); x.translate(cx, cy); x.rotate(rot);
  x.shadowColor = 'rgba(0,0,0,0.28)'; x.shadowBlur = 40; x.shadowOffsetY = 16;
  rr(x, -w / 2, -h / 2, w, h, 26); x.fillStyle = bg; x.fill();
  x.shadowColor = 'transparent';
  mark(x, -w * 0.4, -h * 0.42, w * 0.11, ink);
  const s = w * 0.12, sp = w * 0.27, x0 = -w * 0.33, y0 = -h * 0.02;
  for (let i = 0; i < 6; i++) {
    const c = i % 3, r = Math.floor(i / 3), px = x0 + c * sp, py = y0 + r * sp;
    x.lineWidth = w * 0.024; x.strokeStyle = ink; x.fillStyle = ink;
    x.beginPath(); x.arc(px, py, s / 2, 0, 7); if (i < 3) x.fill(); else x.stroke();
  }
  x.restore();
}
function dl(cv: HTMLCanvasElement, filename: string) {
  cv.toBlob((b) => { if (!b) { alert('Export failed — please try again.'); return; }
    saveImageBlob(b, filename);
  }, 'image/png');
}

export async function downloadInstagramPng(c: PC, bg?: string | null, url?: string | null) {
  const f = info(c, bg, url);
  let qr: HTMLImageElement;
  try { qr = await loadImg(f.qrUrl); } catch { alert('Could not load the QR code. Check your connection and try again.'); return; }
  const S = 1080, cv = document.createElement('canvas'); cv.width = S; cv.height = S; const x = cv.getContext('2d')!;
  applyBg(x, f.posterBg, S, S);
  // wallet cards peeking from left and right
  peekCard(x, 30, 660, 440, -0.13, f.cardColor);
  peekCard(x, S - 30, 660, 440, 0.13, f.cardColor);
  textHalo(x, f.halo);
  x.textAlign = 'center'; x.fillStyle = f.ink;
  x.font = '800 32px "Helvetica Neue", Arial, sans-serif'; (x as unknown as { letterSpacing: string }).letterSpacing = '4px';
  x.fillText(f.name.toUpperCase().slice(0, 28), S / 2, 118);
  (x as unknown as { letterSpacing: string }).letterSpacing = '0px';
  x.font = '900 128px "Helvetica Neue", Arial, sans-serif';
  x.fillText('SCAN', S / 2, 320); x.fillText('& WIN', S / 2, 446);
  const q = 330, qx = (S - q) / 2, qy = 540;
  x.fillStyle = '#fff'; x.shadowColor = 'rgba(0,0,0,0.18)'; x.shadowBlur = 30; x.shadowOffsetY = 10;
  rr(x, qx - 26, qy - 26, q + 52, q + 52, 30); x.fill(); x.shadowColor = 'transparent';
  x.drawImage(qr, qx, qy, q, q);
  textHalo(x, f.halo);
  x.fillStyle = f.ink; x.font = '600 32px "Helvetica Neue", Arial, sans-serif';
  x.fillText('Rewards every visit — no app to download.', S / 2, 1002);
  dl(cv, `${slug(f.name)}-instagram.png`);
}

export async function downloadTableQrPng(c: PC, bg?: string | null, url?: string | null) {
  const f = info(c, bg, url);
  let qr: HTMLImageElement;
  try { qr = await loadImg(f.qrUrl); } catch { alert('Could not load the QR code. Check your connection and try again.'); return; }
  const S = 900, cv = document.createElement('canvas'); cv.width = S; cv.height = S; const x = cv.getContext('2d')!;
  applyBg(x, f.posterBg, S, S);
  textHalo(x, f.halo);
  x.textAlign = 'center'; x.fillStyle = f.ink;
  x.font = '800 54px "Helvetica Neue", Arial, sans-serif'; (x as unknown as { letterSpacing: string }).letterSpacing = '2px';
  x.fillText('SCAN & STAMP', S / 2, 152);
  (x as unknown as { letterSpacing: string }).letterSpacing = '0px';
  // white QR box (keeps the code scannable on any colour)
  const q = 470, qx = (S - q) / 2, qy = 214;
  x.fillStyle = '#fff'; x.shadowColor = 'rgba(0,0,0,0.16)'; x.shadowBlur = 26; x.shadowOffsetY = 8;
  rr(x, qx - 30, qy - 30, q + 60, q + 60, 26); x.fill(); x.shadowColor = 'transparent';
  x.drawImage(qr, qx, qy, q, q);
  textHalo(x, f.halo);
  x.fillStyle = f.ink; x.font = '800 46px "Helvetica Neue", Arial, sans-serif'; (x as unknown as { letterSpacing: string }).letterSpacing = '1px';
  x.fillText('WIN REWARDS WITH US', S / 2, 814);
  (x as unknown as { letterSpacing: string }).letterSpacing = '0px';
  dl(cv, `${slug(f.name)}-table-qr.png`);
}

const isIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isPhone = () => isIOS() || /Android|Mobi/i.test(navigator.userAgent);
/** Safari and every iOS browser (all WebKit): html-to-image can miss pictures on
 *  the first pass there, so we draw twice and keep the second. */
const isWebKit = () => isIOS() || (/AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium|Android/.test(navigator.userAgent));

function anchorDownload(url: string, filename: string) {
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.rel = 'noopener'; a.style.display = 'none';
  document.body.appendChild(a); a.click(); a.remove();
}

/**
 * Save a finished PNG. Computers download it straight away. Phones get a sheet
 * with the picture and a Save button: iOS ignores <a download> and both iOS and
 * Android refuse the share sheet once the user's tap is a few seconds old (the
 * poster takes that long to draw), so the save needs a fresh tap.
 */
export function saveImageBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  if (!isPhone()) { anchorDownload(url, filename); setTimeout(() => URL.revokeObjectURL(url), 60_000); return; }

  const t = (k: string, d: string) => i18n.t(`dash.saveImage.${k}`, { defaultValue: d });
  const file = new File([blob], filename, { type: 'image/png' });
  const canShare = typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
  const ios = isIOS();

  const wrap = document.createElement('div');
  wrap.setAttribute('data-save-image', '');
  wrap.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center;';
  const sheet = document.createElement('div');
  sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true');
  sheet.style.cssText = 'background:#fff;width:100%;max-width:520px;max-height:92vh;overflow-y:auto;border-radius:18px 18px 0 0;padding:18px 18px max(18px,env(safe-area-inset-bottom));box-sizing:border-box;font:15px/1.4 -apple-system,system-ui,sans-serif;color:#37352F;text-align:center;';
  const title = document.createElement('p');
  title.style.cssText = 'margin:0 0 12px;font-weight:600;font-size:17px;';
  title.textContent = t('title', 'Your image is ready');
  const img = document.createElement('img');
  img.src = url; img.alt = filename;
  img.style.cssText = 'display:block;max-width:100%;max-height:52vh;margin:0 auto 14px;border-radius:8px;box-shadow:0 6px 20px -10px rgba(0,0,0,.4);-webkit-touch-callout:default;';
  const btn = (label: string, dark: boolean) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = label;
    b.style.cssText = `display:block;width:100%;min-height:48px;margin:0 0 8px;border-radius:10px;border:${dark ? '0' : '1px solid #E3E2E0'};background:${dark ? '#37352F' : '#fff'};color:${dark ? '#fff' : '#37352F'};font:600 16px -apple-system,system-ui,sans-serif;touch-action:manipulation;`;
    return b;
  };
  const close = () => { wrap.remove(); setTimeout(() => URL.revokeObjectURL(url), 60_000); };
  const share = async () => {
    try { await navigator.share({ files: [file] }); close(); }
    catch (err) { if ((err as Error)?.name !== 'AbortError') anchorDownload(url, filename); }
  };

  // iOS: the share sheet is where "Save Image" (Photos) and "Save to Files" live.
  // Android: a plain download lands in Downloads; sharing is offered as well.
  const save = btn(t('save', 'Save image'), true);
  save.onclick = () => { if (ios && canShare) void share(); else anchorDownload(url, filename); };
  sheet.append(title, img, save);
  if (!ios && canShare) {
    const sh = btn(t('share', 'Share'), false);
    sh.onclick = () => void share();
    sheet.append(sh);
  }
  if (ios) {
    const hint = document.createElement('p');
    hint.style.cssText = 'margin:2px 0 10px;font-size:13px;color:#787774;';
    hint.textContent = t('iosHint', 'Or press and hold the picture, then tap Save to Photos.');
    sheet.append(hint);
  }
  const done = btn(t('close', 'Close'), false);
  done.onclick = close;
  sheet.append(done);
  wrap.onclick = (e) => { if (e.target === wrap) close(); };
  wrap.append(sheet);
  document.body.appendChild(wrap);
}

/** html-to-image to a PNG blob, drawn twice on WebKit (see isWebKit). */
async function nodeToBlob(el: HTMLElement, opts: Parameters<typeof toBlob>[1]): Promise<Blob> {
  if (isWebKit()) { try { await toBlob(el, opts); } catch { /* the second pass decides */ } }
  const b = await toBlob(el, opts);
  if (!b) throw new Error('empty image');
  return b;
}

/** A poster drawn on the page itself (the counter poster) to a PNG, downloaded. */
export async function downloadNodePng(el: HTMLElement, filename: string, errorMessage?: string, pixelRatio = 2): Promise<void> {
  try {
    const imgs = Array.from(el.querySelectorAll('img'));
    await Promise.all(imgs.map((img) => (img.complete && img.naturalWidth)
      ? Promise.resolve()
      : new Promise<void>((res) => { img.onload = () => res(); img.onerror = () => res(); })));
    try { await document.fonts.ready; } catch { /* ignore */ }
    // html-to-image paints `backgroundColor` onto the element itself: keep the poster's own colour.
    const blob = await nodeToBlob(el, { pixelRatio, cacheBust: true, backgroundColor: '#ffffff', style: { backgroundColor: getComputedStyle(el).backgroundColor } });
    saveImageBlob(blob, filename);
  } catch (err) {
    console.error('[poster png]', err);
    alert(errorMessage ?? 'Could not generate the poster image. Please try again.');
  }
}

/**
 * Render a print poster (from buildPosterHtml) to a PNG and download it.
 * Uses a hidden iframe so the poster's own stylesheet applies, strips the
 * preview drop-shadow, and captures just the poster element.
 */
export async function downloadPosterPng(html: string, size: string, filename: string, errorMessage?: string, pixelRatio = 2, fontEmbedCSS?: string): Promise<void> {
  try {
    saveImageBlob(await renderPosterBlob(html, size, pixelRatio, fontEmbedCSS), filename);
  } catch (err) {
    console.error('[poster png]', err);
    alert(errorMessage ?? 'Could not generate the poster image. Please try again.');
  }
}

/** The picture behind downloadPosterPng, as a PNG blob (also used for the label-sheet PDF). */
export async function renderPosterBlob(html: string, size: string, pixelRatio = 2, fontEmbedCSS?: string): Promise<Blob> {
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.cssText = 'position:fixed;left:-10000px;top:0;width:1600px;height:2400px;border:0;background:#fff;';
  document.body.appendChild(iframe);
  try {
    const doc = iframe.contentDocument;
    if (!doc) throw new Error('no iframe document');
    doc.open(); doc.write(html); doc.close();
    await new Promise((r) => setTimeout(r, 150));
    const imgs = Array.from(doc.querySelectorAll('img'));
    await Promise.all(imgs.map((img) => (img.complete && img.naturalWidth)
      ? Promise.resolve()
      : new Promise<void>((res) => { img.onload = () => res(); img.onerror = () => res(); })));
    try { await doc.fonts.ready; } catch { /* ignore */ }
    // Web fonts declared in the page (the table sticker): make sure they are loaded before the picture.
    try { await Promise.all(Array.from(doc.fonts as unknown as Iterable<FontFace>).map((f) => f.load().catch(() => null))); } catch { /* ignore */ }
    await new Promise((r) => setTimeout(r, 100));
    const el = (doc.querySelector('.size-' + size) as HTMLElement | null) ?? doc.body;
    el.style.boxShadow = 'none';
    el.style.margin = '0';
    // html-to-image also paints `backgroundColor` onto the exported element
    // itself, so the white backing turned every solid-colour poster white while
    // its text stayed white for that colour. Put the poster's own colour back on
    // the element; white stays behind it (rounded corners, gradients).
    const ownBg = doc.defaultView?.getComputedStyle(el).backgroundColor || 'transparent';
    return await nodeToBlob(el, { pixelRatio, cacheBust: true, backgroundColor: '#ffffff', style: { backgroundColor: ownBg }, ...(fontEmbedCSS ? { fontEmbedCSS } : {}) });
  } finally {
    setTimeout(() => { try { document.body.removeChild(iframe); } catch { /* ignore */ } }, 200);
  }
}
