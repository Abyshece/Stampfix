import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import QRCode from 'react-qr-code';
import type { Campaign, Location } from '../types';
import { posterInk, haloShadow, minContrast, minDistance } from './posterInk';

export type PosterSize = 'card' | 'pamphlet' | 'poster' | 'instagram' | 'table' | 'sticker' | 'selfscan' | 'loyalty';

interface BuildPosterInput {
  campaign: Campaign;
  /** Which physical format to render. The output HTML contains all
   *  three layouts but only one is visible based on this value. */
  size: PosterSize;
  /** The specific location whose QR is embedded. Each location gets its
   *  own join URL so we can attribute new signups to the right branch. */
  location?: Location | null;
  /** Allow callers to override the poster's join URL (e.g. for the
   *  Settings live-preview when no real location exists yet). */
  joinUrlOverride?: string;
  /** Language of the poster text ('de' swaps the copy to German). */
  lang?: 'en' | 'de';
  /** Optional override for the background. Used by the live preview in
   *  Settings — the user picks a color and we re-render before saving. */
  posterBgOverride?: string;
  /** Explicit wallet-card colour on the poster (overrides the auto default). */
  cardColorOverride?: string;
  /** Paper for the loyalty poster: 'a4' (default, the A-series shape) or 'letter' (US Letter, a little wider). */
  paper?: 'a4' | 'letter';
}

/**
 * Builds a complete, print-ready HTML document for the given size.
 *
 * Returns a full HTML string (including <html>/<head>) suitable for
 * window.open() + document.write(). The caller is responsible for
 * triggering the print dialog or letting the user use Cmd/Ctrl+P.
 *
 * Why HTML instead of SVG or canvas:
 *   - HTML/CSS gives us the layout flexibility we need at three very
 *     different aspect ratios (business card, A4 landscape, A4 portrait)
 *   - Browser print is universal — every merchant has it, no installs,
 *     no licensing fees, works at the merchant's actual paper size
 *   - The QR code is a separate <img> we generate via a third-party
 *     service (api.qrserver.com), which is free and reliable
 */
const POSTER_DE: [string, string][] = [
  ['<h1 class="ly-headline">Your Loyalty<br>Card</h1>', '<h1 class="ly-headline">Deine Digitale<br>Treuekarte</h1>'],
  ['Scan or tap your phone to register and save the card to your wallet. Collect stamps with every order to fill your card and unlock your reward.', 'Registriere dich per Scan oder Handy-Auflegen und speichere die Karte im Wallet. Sammle bei jeder Bestellung Stempel, um deine Karte zu füllen und deine Belohnung freizuschalten.'],
  ['>READY IN<', '>FERTIG IN<'],
  ['>SECONDS<', '>SEKUNDEN<'],
  ['<span>Scan</span>', '<span>Scannen</span>'],
  ['<span>Tap &middot; NFC</span>', '<span>Auflegen &middot; NFC</span>'],
  ['Scan the code to save your card to your wallet.', 'Scanne den Code, um deine Karte im Wallet zu speichern.'],
  ['Tap your phone to save your card to your wallet.', 'Leg dein Handy auf, um deine Karte im Wallet zu speichern.'],
  ['<span>Stamps left</span>', '<span>Stempel übrig</span>'],
  ['<span>Member</span>', '<span>Mitglied</span>'],
  ['<span>Reward</span>', '<span>Belohnung</span>'],
  ['<b>Free reward</b>', '<b>Gratis-Belohnung</b>'],
  ['<span class="or">OR</span>', '<span class="or">ODER</span>'],
  ['<h1 class="pm-headline">SCAN<br>&amp; SAVE</h1>', '<h1 class="pm-headline" style="font-size:62px;line-height:1.08;letter-spacing:-1.5px;text-transform:none;max-width:450px;margin-bottom:14px">Deine Digitale Treuekarte</h1>'],
  ['SCAN<br>&amp; SAVE', 'Deine Digitale Treuekarte'],
  ['Scan the QR code or tap your phone to get started — fill out the quick form and save your card to Apple or Google Wallet.', 'Scanne den QR-Code oder leg dein Handy auf, um zu starten &mdash; füll das kurze Formular aus und speichere deine Karte in Apple oder Google Wallet.'],
  ['Get a stamp on every order and earn a reward once your card is full.', 'Sammle bei jeder Bestellung einen Stempel und sichere dir eine Belohnung, sobald deine Karte voll ist.'],
  ['Save card to Apple or Google Wallet', 'Speichere deine Karte in Apple oder Google Wallet'],
  ['Get a stamp on every order &amp; earn rewards', 'Sammle bei jeder Bestellung Stempel &amp; Belohnungen'],
  ['Register your name &amp; email', 'Gib deinen Namen &amp; E-Mail ein'],
  ['<div class="text">Scan the QR code</div>', '<div class="text">Scanne den QR-Code oder leg dein Handy auf</div>'],
  ['No app to download', 'Keine App nötig'],
  ['HOW TO SIGN UP', 'SO MELDEST DU DICH AN'], ['How to sign up', 'So meldest du dich an'],
  ['SCAN TO JOIN', 'ZUM BEITRETEN SCANNEN'], ['Scan to join', 'Zum Beitreten scannen'],
  ['SCAN THE CODE', 'CODE SCANNEN'], ['Scan the code', 'Code scannen'],
  ['TAP YOUR PHONE', 'HANDY AUFLEGEN'], ['Tap your phone', 'Handy auflegen'],
  ['WORKS WITH', 'FUNKTIONIERT MIT'], ['Works with', 'Funktioniert mit'],
  ['POWERED BY', 'BEREITGESTELLT VON'],
  ['Tap here', 'Hier tippen'],
  ['to get a stamp', 'für einen Stempel'],
  ['or scan the code &mdash; you must be at the shop', 'oder Code scannen &middot; sammle bei jeder Bestellung Stempel &amp; Belohnungen'],
  ['or scan the code', 'oder Code scannen'],
  ['Enjoy!', 'Viel Spaß!'],
];

export function buildPosterHtml(input: BuildPosterInput): string {
  const { campaign, location, joinUrlOverride, posterBgOverride, cardColorOverride } = input;
  const paper = input.paper === 'letter' ? 'letter' : 'a4';

  // ----- Resolve dynamic values from the campaign -----
  const businessName = (campaign.businessName || 'Your Business').toUpperCase();
  const businessNameRaw = campaign.businessName || 'Your Business';
  // Use logoText (the merchant's 1-3 word tagline) for the vertical
  // brand strip if set, otherwise fall back to business name.
  const verticalBrand = (campaign.logoText || campaign.businessName || 'STAMPFIX').toUpperCase();
  const icon = campaign.customIcon || '☕';
  const offerTitle = campaign.offerTitle || 'Collect stamps, get a reward';
  const maxStamps = campaign.maxStamps || 6;

  // ----- Colour resolution -----
  const isHex = (c: unknown) => /^#?([0-9a-fA-F]{6})$/.test(String(c).trim());
  const lumOf = (c: string) => {
    const n = parseInt(/^#?([0-9a-fA-F]{6})$/.exec(c.trim())![1], 16);
    return 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
  };

  // Poster background: clean white by default. Honour an explicit colour —
  // a solid hex OR a CSS gradient string (from the gradient picker) — from
  // the override / campaign; otherwise white. (Gradients must NOT be hex-
  // validated away, or the custom-gradient picker silently renders white.)
  let posterBg = posterBgOverride ?? campaign.posterColor ?? '#FFFFFF';
  const isGradient = /gradient\(/i.test(String(posterBg));
  if (!isGradient && !isHex(posterBg)) posterBg = '#FFFFFF';

  // Adaptive theme: dark ink on a light background, white ink on a dark one.
  // For a gradient, pick the ink that reads on every part of it; a gradient
  // that runs from light to dark also gets a soft outline (halo) on the text.
  const { light: lightBg, halo } = posterInk(String(posterBg));
  const ink = lightBg ? '#1A1A1A' : '#FFFFFF';
  const inkSoft = lightBg ? 'rgba(0,0,0,0.55)' : 'rgba(255,255,255,0.6)';
  const inkWallet = lightBg ? 'rgba(26,26,26,0.92)' : 'rgba(255,255,255,0.92)';
  // Gold labels ("Scan", "Tap · NFC", the vertical brand): a darker gold, or the
  // ink itself, wherever the usual gold is too faint (yellow/amber posters).
  const vbrand = lightBg
    ? (minContrast('#9B8B66', posterBg) >= 2.5 ? '#9B8B66' : minContrast('#5C5233', posterBg) >= 3 ? '#5C5233' : ink)
    : (minContrast('#FBBF24', posterBg) >= 2 ? '#FBBF24' : '#FFFFFF');
  // The yellow badge and accent bar vanish on a yellow/amber poster: there the
  // badge turns white and the bar takes the ink colour. Unchanged everywhere else.
  const accentClash = minDistance('#FBBF24', posterBg) < 25;
  const accent = accentClash ? '#FFFFFF' : '#FBBF24';
  const accentBar = accentClash ? ink : '#FBBF24';
  const haloText = halo ? haloShadow(lightBg) : 'none';
  const haloGlow = lightBg ? 'rgba(255,255,255,0.9)' : 'rgba(0,0,0,0.7)';
  const haloFilter = halo ? `drop-shadow(0 0 1.5px ${haloGlow}) drop-shadow(0 0 4px ${haloGlow})` : 'none';

  // Wallet-card colour on the poster. Default is chosen for contrast with the
  // poster background — white card on a coloured/gradient poster, black card on
  // the plain white poster — and can be overridden from the poster settings.
  const posterIsPlainWhite = !isGradient && isHex(posterBg) && lumOf(posterBg) > 245;
  const cardBg = (cardColorOverride && isHex(cardColorOverride))
    ? (cardColorOverride as string)
    : (posterIsPlainWhite ? '#111318' : '#FFFFFF');
  const cardInk = lumOf(cardBg) > 150 ? '#1A1A1A' : '#FFFFFF';

  const markPaths =
    `<rect x="8" y="12" width="66" height="66" rx="4"/><circle cx="140" cy="45" r="34"/>` +
    `<rect x="195" y="36" width="90" height="18" rx="9" transform="rotate(45 240 45)"/>` +
    `<rect x="195" y="36" width="90" height="18" rx="9" transform="rotate(-45 240 45)"/>`;
  const markHex = lightBg ? '#1A1A1A' : '#FFFFFF';
  const brandMark =
    `<svg class="brand-mark" viewBox="0 0 282 90" style="height:11px;width:auto;vertical-align:middle;margin-right:5px;display:inline-block" fill="${markHex}">${markPaths}</svg>`;
  const cardMark =
    `<svg viewBox="0 0 282 90" style="height:18px;width:auto;vertical-align:middle;display:inline-block" fill="${cardInk}">${markPaths}</svg>`;

  // Yellow stays as the accent across all themes; deep navy as the
  // starburst text color. We assume the merchant's background is dark
  // enough that white text + yellow accent work — the default and the
  // presets all satisfy this. (We can add a brightness check later.)

  // ----- Build the join URL -----
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://stampfix.app';
  const params = new URLSearchParams({ campaign: campaign.id });
  if (location?.id) params.set('location', location.id);
  const joinUrl = joinUrlOverride ?? `${origin}/${input.size === 'selfscan' ? 'stamp' : ''}?${params.toString()}`;

  // ----- Build the starburst text dynamically from the offer -----
  // Try to break it into 3-4 short lines so it sits well inside the
  // sunburst. The offer text is usually short ("Collect 6 stamps, get 1
  // free coffee"), so we wrap each word group manually. If the merchant
  // writes something longer we just let it word-wrap; CSS clip-path
  // will still contain it.
  const starburstText = formatStarburst(offerTitle, maxStamps);

  // QR code from a free, reliable service. It only takes a URL, no
  // signup, no API key. The URL we pass through is the actual join
  // URL with embedded campaign+location params.
  const qrSvg = renderToStaticMarkup(
    createElement(QRCode, { value: joinUrl, size: 400, level: 'M', bgColor: '#FFFFFF', fgColor: '#000000' }),
  );
  const qrUrl = `data:image/svg+xml,${encodeURIComponent(qrSvg)}`;
  const fakeQrSvg = '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges"><rect width="100" height="100" fill="#fff"/><rect x="0" y="0" width="28" height="28" fill="#111"/><rect x="6" y="6" width="16" height="16" fill="#fff"/><rect x="10" y="10" width="8" height="8" fill="#111"/><rect x="72" y="0" width="28" height="28" fill="#111"/><rect x="78" y="6" width="16" height="16" fill="#fff"/><rect x="82" y="10" width="8" height="8" fill="#111"/><rect x="0" y="72" width="28" height="28" fill="#111"/><rect x="6" y="78" width="16" height="16" fill="#fff"/><rect x="10" y="82" width="8" height="8" fill="#111"/><g fill="#111"><rect x="40" y="8" width="8" height="8"/><rect x="56" y="8" width="8" height="8"/><rect x="48" y="24" width="8" height="8"/><rect x="64" y="24" width="8" height="8"/><rect x="8" y="40" width="8" height="8"/><rect x="24" y="40" width="8" height="8"/><rect x="40" y="40" width="8" height="8"/><rect x="64" y="40" width="8" height="8"/><rect x="88" y="40" width="8" height="8"/><rect x="48" y="48" width="8" height="8"/><rect x="72" y="48" width="8" height="8"/><rect x="32" y="56" width="8" height="8"/><rect x="56" y="56" width="8" height="8"/><rect x="88" y="56" width="8" height="8"/><rect x="40" y="64" width="8" height="8"/><rect x="64" y="64" width="8" height="8"/><rect x="56" y="72" width="8" height="8"/><rect x="72" y="72" width="8" height="8"/><rect x="88" y="72" width="8" height="8"/><rect x="40" y="88" width="8" height="8"/><rect x="56" y="88" width="8" height="8"/><rect x="72" y="88" width="8" height="8"/></g></svg>';
  const fakeQrUrl = `data:image/svg+xml,${encodeURIComponent(fakeQrSvg)}`;
  // Contactless mark: a dot and three well-spaced arcs (the old arcs were 0.6 units apart under a
  // 2.4 stroke, so at business-card size they merged into a single blob).
  const nfc = '<svg class="nfc-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="5" cy="12" r="1.7" fill="currentColor" stroke="none"/><path d="M7.57 8.94 A4 4 0 0 1 7.57 15.06"/><path d="M10.46 5.49 A8.5 8.5 0 0 1 10.46 18.51"/><path d="M13.36 2.04 A13 13 0 0 1 13.36 21.96"/></svg>';
  const nfcTap = `<div class="nfc-tap">${nfc}<span>Tap to sign up</span></div>`;
  const nfcBig = '<svg class="nfc-big-svg" viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><rect x="58" y="22" width="34" height="56" rx="8"/><line x1="68" y1="30" x2="82" y2="30"/><path d="M28 35 A22 22 0 0 1 28 65"/><path d="M34 30 A30 30 0 0 1 34 70"/><path d="M40 25 A38 38 0 0 1 40 75"/></svg>';
  const stickerCells = Array.from({ length: 20 }, () => `<div class="st-cell"><div class="stx">Scan or tap to join</div><div class="st-row"><div class="st-box"><img src="${qrUrl}" alt="Scan"/></div>${nfcBig}</div><div class="stx">Win rewards with us</div></div>`).join('');

  // The example "0" stamp count and "Alex" / "06/03/26" footer are
  // illustrative — they show the customer what a card LOOKS like.
  // Real customers fill them with their own data after signup.

  const __html = PAGE_TEMPLATE
    .replaceAll('__POSTER_BG__',      posterBg)
    .replaceAll('__BUSINESS_NAME__',  esc(businessName))
    .replaceAll('__VERTICAL_BRAND__', esc(verticalBrand))
    .replaceAll('__ICON__',           esc(icon))
    .replaceAll('__OFFER_TITLE__',    esc(offerTitle))
    .replaceAll('__STARBURST__',      starburstText)
    .replaceAll('__STICKER_CELLS__',  stickerCells)
    .replaceAll('__QR_URL__',         qrUrl)
    .replaceAll('__QR_SVG__',         qrSvg)
    .replaceAll('__NFC_TAP__',        nfcTap)
    .replaceAll('__NFC_BIG__',        nfcBig)
    .replaceAll('__FAKE_QR_URL__',    fakeQrUrl)
    .replaceAll('__STAMPS_GRID__',    buildStampsGrid(maxStamps, icon))
    .replaceAll('__OFFER_PILL__',     esc(condenseOfferForPill(offerTitle, maxStamps)))
    .replaceAll('__BRAND_MARK__',     brandMark)
    .replaceAll('__CARD_MARK__',      cardMark)
    .replaceAll('__BUSINESS_NAME_RAW__', esc(businessNameRaw))
    .replaceAll('__CARD_BG__',        cardBg)
    .replaceAll('__CARD_INK__',       cardInk)
    .replaceAll('__INK__',            ink)
    .replaceAll('__INK_SOFT__',       inkSoft)
    .replaceAll('__INK_WALLET__',     inkWallet)
    .replaceAll('__HALO_TEXT__',      haloText)
    .replaceAll('__HALO_FILTER__',    haloFilter)
    .replaceAll('__VBRAND__',         vbrand)
    .replaceAll('__ACCENT_BAR__',     accentBar)
    .replaceAll('__ACCENT__',         accent)
    .replaceAll('__DUMMY_STAMPS__',   buildDummyStamps(maxStamps))
    .replaceAll('__LOYALTY_STAMPS__', buildDummyStamps(6))
    .replaceAll('__PAGE__',           input.size === 'card' || input.size === 'selfscan' ? '85mm 55mm' : input.size === 'pamphlet' ? '297mm 210mm' : input.size === 'instagram' ? '210mm 210mm' : input.size === 'table' ? '45mm 45mm' : input.size === 'sticker' ? '210mm 297mm' : input.size === 'loyalty' ? (paper === 'letter' ? '8.5in 11in' : '210mm 297mm') : '210mm 297mm')
    .replaceAll('__PAPER__',          paper)
    .replaceAll('__LY_PAPER__',       paper === 'letter' ? ' letter' : '')
    .replaceAll('__SIZE__',           input.size);
  if (input.lang === 'de') {
    let out = __html;
    for (const [en, de] of POSTER_DE) out = out.split(en).join(de);
    return out;
  }
  return __html;
}

// ---------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildStampsGrid(maxStamps: number, icon: string): string {
  const safeIcon = esc(icon);
  return Array.from({ length: maxStamps }, (_, i) =>
    `<div class="stamp-bubble">${i + 1}</div>`
  ).join('');
  // Note: the icon variable is intentionally unused in the grid because
  // these are EMPTY stamp slots (the customer hasn't earned them yet).
  // The real card uses the icon on FILLED stamps. We could show 0/N
  // filled here, but the simple "1-6" labelling reads more clearly
  // on a poster than empty circles.
  void safeIcon;
}

/**
 * Compresses the merchant's offer title into a short starburst-friendly
 * string. The starburst is small and rotates; long sentences look bad.
 * Examples:
 *   ("Collect 6 stamps, get 1 free coffee", 6)
 *     → "COLLECT<br>6 STAMPS,<br>GET 1 FREE<br>COFFEE"
 *   ("Buy 6, get 1 free", 6)
 *     → "BUY 6,<br>GET 1<br>FREE"
 *
 * Implementation: just uppercase and split into ~3-4 lines by length.
 * If the merchant writes something weird, the CSS clip-path still
 * contains it visually.
 */
function buildDummyStamps(maxStamps: number): string {
  const kinds = ['sq', 'ci', 'cx'];
  const n = Math.max(1, maxStamps);
  const offFrom = Math.max(1, n - 2); // leave the last ~2 unstamped, like a real in-use card
  let out = '';
  for (let i = 0; i < n; i++) {
    const k = kinds[i % 3];
    const off = i >= offFrom ? ' off' : '';
    const inner = k === 'cx'
      ? '<i></i><i></i>'
      : '';
    out += `<div class="dc-shape ${k}${off}">${inner}</div>`;
  }
  return out;
}

function formatStarburst(offerTitle: string, _maxStamps: number): string {
  const words = offerTitle.toUpperCase().trim().split(/\s+/);
  if (words.length === 0) return 'JOIN';

  // Greedy line break: aim for ~12 chars per line.
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length > 12 && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);

  // Cap at 4 lines so it fits inside the starburst.
  return lines.slice(0, 4).map(esc).join('<br>');
}

/**
 * Shorter version of the offer for the in-card "pill" caption below
 * the stamp grid. Real card uses this same value via the snapshot.
 */
function condenseOfferForPill(offerTitle: string, maxStamps: number): string {
  // If the title is already short enough, use as-is. Otherwise fall
  // back to a generic "N → 1 FREE" template that's always concise.
  const upper = offerTitle.toUpperCase();
  if (upper.length <= 30) return upper;
  return `${maxStamps} STAMPS → 1 FREE`;
}

// =====================================================================
// THE TEMPLATE
//
// One HTML document holds all three formats. The body sets `data-size`
// via a small script reading a URL hash (#card, #pamphlet, #poster) so
// we can serve the same generated file but pick which size renders.
// CSS gates each layout to its `.size-*` class.
// =====================================================================

const PAGE_TEMPLATE = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>__BUSINESS_NAME__ — Loyalty Poster</title>
<style>
  /* Pin the printed page to the chosen format so it never spills to a 2nd page. */
  @page { size: __PAGE__; margin: 0; }
  /* Reset + sensible defaults */
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  /* Print the poster colours: browsers drop backgrounds by default ('Background
     graphics' off), which left text inked for a dark poster white on white paper. */
  html, body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body {
    font-family: 'Helvetica Neue', 'Segoe UI', Arial, sans-serif; background: #f5f5f5;
    --ink: __INK__; --ink-soft: __INK_SOFT__; --vbrand: __VBRAND__;
    --ink-wallet: __INK_WALLET__; --halo-text: __HALO_TEXT__; --halo-filter: __HALO_FILTER__;
  }

  /* Each format is its own page. Print rules use the matching @page. */
  @media print {
    body { background: none; }
    .controls { display: none !important; }
    .size-card,
    .size-pamphlet,
    .size-poster,
    .size-instagram,
    .size-table,
    .size-sticker { box-shadow: none !important; margin: 0 !important; }
  }

  /* On-screen controls — hidden when printing */
  .controls {
    position: fixed; top: 16px; right: 16px;
    z-index: 100; display: flex; gap: 8px;
    background: white; padding: 8px 12px; border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.12);
    font-size: 14px;
  }
  .controls button {
    background: #37352F; color: white; border: none; padding: 8px 14px;
    border-radius: 5px; cursor: pointer; font-weight: 500; font-size: 13px;
  }
  .controls button:hover { background: #1a1918; }

  /* ============================
   *  BUSINESS CARD (85x55mm)
   * ============================ */
  @page selfscan { size: 85mm 55mm; margin: 0; }
  .size-selfscan {
    width: 850px; height: 550px; background: __POSTER_BG__; color: var(--ink);
    display: flex; align-items: center; gap: 40px; padding: 56px; box-sizing: border-box;
    margin: 30px auto; box-shadow: 0 8px 24px rgba(0,0,0,0.15); overflow: hidden;
  }
  .size-selfscan .ss-qr { background: #fff; padding: 20px; border-radius: 22px; flex-shrink: 0; }
  .size-selfscan .ss-qr img { width: 300px; height: 300px; display: block; }
  .size-selfscan .ss-right { flex: 1; }
  .size-selfscan .ss-eyebrow { font-size: 24px; font-weight: 700; text-transform: uppercase; letter-spacing: 2px; opacity: 0.85; margin-bottom: 12px; }
  .size-selfscan .ss-title { font-size: 60px; font-weight: 900; line-height: 1.02; }
  .size-selfscan .ss-nfc { margin: 22px 0 14px; }
  .size-selfscan .ss-nfc .nfc-big-svg { width: 88px; height: 88px; }
  .size-selfscan .ss-sub { font-size: 22px; font-weight: 600; opacity: 0.85; max-width: 380px; }
  @page card { size: 85mm 55mm; margin: 0; }
  .size-card {
    width: 850px; height: 550px;
    background: __POSTER_BG__;
    color: var(--ink); position: relative; overflow: hidden;
    display: flex; margin: 30px auto; box-shadow: 0 8px 24px rgba(0,0,0,0.15);
  }
  .size-card .bc-left {
    flex: 1; padding: 50px 40px;
    display: flex; flex-direction: column; justify-content: space-between;
    position: relative; z-index: 2;
  }
  .size-card .bc-biz {
    font-size: 22px; font-weight: 700; letter-spacing: 4px;
    text-transform: uppercase; margin-bottom: 8px; opacity: 0.85;
  }
  .size-card .bc-headline {
    font-size: 72px; font-weight: 900; line-height: 0.9;
    letter-spacing: -2px; text-transform: uppercase;
  }
  .size-card .bc-noapp {
    margin-top: 12px; font-size: 20px; font-weight: 600;
    letter-spacing: 0.3px; opacity: 0.92;
  }
  .size-card .bc-tagline {
    font-size: 15px; font-weight: 500; opacity: 0.9;
    line-height: 1.3; max-width: 320px;
  }
  .size-card .bc-right {
    width: 380px; background: white;
    display: flex; flex-direction: column;
    align-items: center; justify-content: center;
    padding: 30px; position: relative;
    gap: 14px;
  }
  .size-card .bc-scan-label {
    font-size: 14px; font-weight: 700;
    color: #1E40AF; text-transform: uppercase;
    letter-spacing: 2px; text-align: center;
    position: relative; z-index: 6;
  }
  .size-card .bc-qr {
    position: relative; z-index: 6;
  }
  .size-card .bc-qr img, .size-card .bc-qr svg { width: 230px; height: 230px; display: block; }
  .size-card .bc-starburst {
    position: absolute; bottom: 14px; right: 14px;
    width: 110px; height: 110px;
    background: #FBBF24; color: #1E3A8A;
    display: flex; align-items: center; justify-content: center;
    text-align: center; transform: rotate(8deg);
    clip-path: polygon(
      50% 0%, 61% 14%, 75% 5%, 79% 22%, 95% 20%, 90% 38%,
      100% 50%, 90% 62%, 95% 80%, 79% 78%, 75% 95%, 61% 86%,
      50% 100%, 39% 86%, 25% 95%, 21% 78%, 5% 80%, 10% 62%,
      0% 50%, 10% 38%, 5% 20%, 21% 22%, 25% 5%, 39% 14%
    );
    z-index: 5;
    padding: 18px;
  }
  .size-card .bc-starburst-inner {
    font-size: 9px; font-weight: 900; line-height: 1.15;
  }
  .size-card .bc-powered {
    position: absolute; bottom: 16px; left: 40px;
    font-size: 11px; font-weight: 600;
    color: var(--ink-soft); letter-spacing: 1.5px; z-index: 3;
  }
  .size-card .bc-powered strong { color: var(--ink); }

  /* ============================
   *  A5 PAMPHLET (210x148mm landscape)
   * ============================ */
  @page pamphlet { size: A4 landscape; margin: 0; }
  .size-pamphlet {
    width: 1123px; height: 794px;
    background: __POSTER_BG__;
    color: var(--ink); position: relative; overflow: hidden; display: flex;
    margin: 30px auto; box-shadow: 0 8px 24px rgba(0,0,0,0.15);
  }
  .size-pamphlet .pm-vbrand {
    position: absolute; left: 0; top: 0; bottom: 0; width: 50px;
    display: flex; flex-direction: column; align-items: center;
    justify-content: space-evenly; padding: 60px 0; z-index: 5;
  }
  .size-pamphlet .pm-vbrand span {
    writing-mode: vertical-rl; transform: rotate(180deg);
    font-size: 14px; font-weight: 700; letter-spacing: 5px;
    color: var(--vbrand); text-transform: uppercase; white-space: nowrap;
  }
  .size-pamphlet .pm-left {
    width: 580px; padding: 60px 40px 80px 90px;
    display: flex; flex-direction: column; justify-content: space-between;
    position: relative; z-index: 2;
  }
  .size-pamphlet .pm-biz {
    font-size: 20px; font-weight: 700; letter-spacing: 5px;
    text-transform: uppercase; margin-bottom: 14px; opacity: 0.9;
  }
  .size-pamphlet .pm-headline {
    font-size: 110px; font-weight: 900; line-height: 0.9;
    letter-spacing: -3px; text-transform: uppercase; margin-bottom: 18px;
  }
  .size-pamphlet .pm-subheading {
    font-size: 16px; font-weight: 500; opacity: 0.85;
    max-width: 380px; line-height: 1.4;
  }
  .size-pamphlet .pm-signup-h {
    font-size: 30px; font-weight: 800; text-transform: uppercase;
    letter-spacing: 2px; margin-bottom: 20px;
  }
  .size-pamphlet .pm-steps { display: flex; flex-direction: column; gap: 14px; }
  .size-pamphlet .pm-step {
    display: flex; align-items: center; gap: 14px;
    font-size: 20px; font-weight: 500;
  }
  .size-pamphlet .pm-step .text { flex: 1; min-width: 0; }
  .size-pamphlet .pm-cb {
    width: 26px; height: 26px; border: 2.5px solid var(--ink);
    border-radius: 5px; flex-shrink: 0;
  }
  .size-pamphlet .pm-stepi { width: 30px; font-size: 26px; text-align: center; flex-shrink: 0; }
  .size-pamphlet .pm-right {
    flex: 1; position: relative; padding-right: 50px;
    display: flex; flex-direction: column; gap: 22px;
    align-items: center; justify-content: flex-start;
  }
  .size-pamphlet .pm-starburst {
    position: absolute; top: 14px; right: 16px;
    width: 122px; height: 122px;
    background: #FBBF24; color: #1E3A8A;
    display: flex; align-items: center; justify-content: center;
    text-align: center; font-size: 10px; font-weight: 900; line-height: 1.15;
    padding: 16px; transform: rotate(12deg);
    clip-path: polygon(
      50% 0%, 61% 14%, 75% 5%, 79% 22%, 95% 20%, 90% 38%,
      100% 50%, 90% 62%, 95% 80%, 79% 78%, 75% 95%, 61% 86%,
      50% 100%, 39% 86%, 25% 95%, 21% 78%, 5% 80%, 10% 62%,
      0% 50%, 10% 38%, 5% 20%, 21% 22%, 25% 5%, 39% 14%
    );
    z-index: 10;
  }
  .size-pamphlet .pm-starburst-inner { max-width: 110px; word-wrap: break-word; }
  .size-pamphlet .pm-powered {
    position: absolute; bottom: 24px; left: 90px;
    font-size: 12px; font-weight: 600;
    color: var(--ink-soft); letter-spacing: 2px; z-index: 3;
  }
  .size-pamphlet .pm-powered strong { color: var(--ink); }

  /* ===== A5 LOYALTY POSTER (palette-driven) ===== */
  .size-loyalty {
    width: 560px; height: 794px; background: __POSTER_BG__; color: var(--ink);
    position: relative; overflow: hidden; margin: 30px auto; box-shadow: 0 8px 24px rgba(0,0,0,0.15);
  }
  /* US Letter (8.5 x 11 in) is a little wider than the A-series shape. */
  .size-loyalty.letter { width: 614px; }
  .size-loyalty .ly-vbrand { position: absolute; left: 0; top: 0; bottom: 0; width: 42px; display: flex; align-items: center; justify-content: center; z-index: 5; }
  .size-loyalty .ly-vbrand span { writing-mode: vertical-rl; transform: rotate(180deg); font-size: 13px; font-weight: 700; letter-spacing: 5px; text-transform: uppercase; white-space: nowrap; opacity: 0.5; }
  .size-loyalty .ly-pb { position: absolute; top: 44px; left: 58px; display: flex; align-items: center; gap: 4px; font-size: 11px; font-weight: 700; color: var(--ink); opacity: 1; z-index: 3; }
  .size-loyalty .ly-pb svg { height: 11px; width: auto; }
  .size-loyalty .ly-top { position: absolute; top: 66px; left: 58px; right: 30px; z-index: 2; }
  .size-loyalty .ly-headline { font-size: 45px; font-weight: 800; line-height: 1.0; letter-spacing: -1px; margin: 0; max-width: 380px; }
  .size-loyalty .ly-accent { width: 62px; height: 5px; border-radius: 3px; background: __ACCENT_BAR__; margin: 15px 0 12px; }
  .size-loyalty .ly-sub { font-size: 14px; font-weight: 500; line-height: 1.4; opacity: 0.9; margin: 0; }
  .size-loyalty .ly-badge { position: absolute; top: 64px; right: 22px; width: 92px; height: 92px; z-index: 4; }
  .size-loyalty .ly-badge svg { width: 92px; height: 92px; }
  .size-loyalty .ly-scan { position: absolute; top: 268px; left: 42px; right: 32px; display: flex; align-items: center; justify-content: center; gap: 20px; z-index: 2; }
  .size-loyalty .ly-opt { display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center; }
  .size-loyalty .ly-opt > span { font-size: 11px; font-weight: 700; letter-spacing: 1.2px; text-transform: uppercase; color: var(--vbrand); }
  .size-loyalty .ly-opt small { font-size: 10.5px; font-weight: 500; opacity: 0.85; line-height: 1.3; max-width: 150px; }
  .size-loyalty .ly-qr { background: #fff; padding: 9px; border-radius: 12px; line-height: 0; }
  .size-loyalty .ly-qr svg { width: 100px; height: 100px; display: block; }
  .size-loyalty .ly-nfc { width: 108px; height: 108px; display: flex; align-items: center; justify-content: center; }
  .size-loyalty .ly-nfc svg { width: 90px; height: 90px; }
  .size-loyalty .ly-div { align-self: stretch; display: flex; flex-direction: column; align-items: center; gap: 9px; padding: 4px 0; }
  .size-loyalty .ly-div .ln { width: 2px; flex: 1; background: currentColor; opacity: 0.3; }
  .size-loyalty .ly-div .or { font-size: 14px; font-weight: 800; opacity: 0.7; }
  .size-loyalty .ly-wallet { position: absolute; top: 470px; left: 0; right: 0; display: flex; align-items: center; justify-content: center; gap: 9px; font-size: 13px; font-weight: 600; z-index: 2; }
  .size-loyalty .ly-wallet svg { height: 20px; width: auto; }
  .size-loyalty .ly-wallet .wc-item { display: inline-flex; align-items: center; gap: 7px; font-weight: 700; }
  .size-loyalty .ly-wallet .wc-dot { opacity: 0.5; }
  .size-loyalty .ly-card { position: absolute; left: 40px; right: 40px; bottom: -26px; max-width: none; width: auto; margin: 0; background: __CARD_BG__; color: __CARD_INK__; border: none; border-radius: 24px; padding: 24px 26px 34px; gap: 20px; box-shadow: 0 -8px 20px rgba(0,0,0,0.18), 0 -26px 56px rgba(0,0,0,0.30), 0 -52px 104px rgba(0,0,0,0.22); }
  .size-loyalty .ly-card .dc-name { font-size: 22px; gap: 10px; }
  .size-loyalty .ly-card .dc-name svg { height: 22px !important; width: auto; }
  .size-loyalty .ly-card .dc-sl span { font-size: 10px; }
  .size-loyalty .ly-card .dc-sl b { font-size: 30px; }
  .size-loyalty .ly-card .dc-stamps { gap: 16px; }
  .size-loyalty .ly-card .dc-shape { width: 42px; height: 42px; }
  .size-loyalty .ly-card .dc-shape.cx i { height: 8px; }
  .size-loyalty .ly-card .dc-field span { font-size: 10px; }
  .size-loyalty .ly-card .dc-field b { font-size: 17px; }

  /* ============================
   *  A4 POSTER (210x297mm portrait)
   * ============================ */
  @page poster { size: A4 portrait; margin: 0; }
  .size-poster {
    width: 794px; height: 1123px;
    background: __POSTER_BG__;
    color: var(--ink); position: relative; overflow: hidden;
    margin: 30px auto; box-shadow: 0 8px 24px rgba(0,0,0,0.15);
  }
  .size-poster .ps-vbrand {
    position: absolute; left: 0; top: 0; bottom: 0; width: 56px;
    display: flex; flex-direction: column; align-items: center;
    justify-content: space-evenly; padding: 90px 0; z-index: 5;
  }
  .size-poster .ps-vbrand span {
    writing-mode: vertical-rl; transform: rotate(180deg);
    font-size: 16px; font-weight: 700; letter-spacing: 7px;
    color: var(--vbrand); text-transform: uppercase; white-space: nowrap;
  }
  .size-poster .ps-content {
    position: absolute; inset: 0;
    padding: 80px 70px 80px 100px;
    display: flex; flex-direction: column;
  }
  .size-poster .ps-biz {
    font-size: 22px; font-weight: 700; letter-spacing: 6px;
    text-transform: uppercase; margin-bottom: 16px; opacity: 0.95;
  }
  .size-poster .ps-headline {
    font-size: 100px; font-weight: 900; line-height: 0.92;
    letter-spacing: -3px; text-transform: uppercase; max-width: 380px;
  }
  .size-poster .ps-subheading {
    font-size: 17px; font-weight: 500; opacity: 0.85;
    max-width: 300px; margin-top: 16px; line-height: 1.4;
  }
  .size-poster .ps-signup {
    margin-top: auto; width: 326px; max-width: 326px;
  }
  .size-poster .ps-signup-h {
    font-size: 42px; font-weight: 800; text-transform: uppercase;
    letter-spacing: 2px; margin-bottom: 28px; line-height: 0.95;
  }
  .size-poster .ps-step {
    display: flex; align-items: center; gap: 18px;
    margin-bottom: 22px; font-size: 24px; font-weight: 500; line-height: 1.3;
  }
  .size-poster .ps-step .text { flex: 1; min-width: 0; }
  .size-poster .ps-cb {
    width: 32px; height: 32px; border: 3px solid var(--ink);
    border-radius: 6px; flex-shrink: 0;
  }
  .size-poster .ps-stepi { width: 36px; font-size: 30px; text-align: center; flex-shrink: 0; }
  .size-poster .ps-starburst {
    position: absolute; top: 70px; right: 70px;
    width: 200px; height: 200px;
    background: #FBBF24; color: #1E3A8A;
    display: flex; align-items: center; justify-content: center;
    text-align: center; font-size: 15px; font-weight: 900; line-height: 1.2;
    padding: 28px; transform: rotate(12deg);
    clip-path: polygon(
      50% 0%, 61% 14%, 75% 5%, 79% 22%, 95% 20%, 90% 38%,
      100% 50%, 90% 62%, 95% 80%, 79% 78%, 75% 95%, 61% 86%,
      50% 100%, 39% 86%, 25% 95%, 21% 78%, 5% 80%, 10% 62%,
      0% 50%, 10% 38%, 5% 20%, 21% 22%, 25% 5%, 39% 14%
    );
    z-index: 10;
  }
  .size-poster .ps-starburst-inner { max-width: 130px; word-wrap: break-word; }
  .size-poster .ps-powered {
    position: absolute; bottom: 36px; left: 100px;
    font-size: 13px; font-weight: 600;
    color: var(--ink-soft); letter-spacing: 2.5px; z-index: 3;
  }
  .size-poster .ps-powered strong { color: var(--ink); }

  /* ============================
   *  DUMMY LOYALTY CARD (shared by pamphlet + poster)
   *  A preview of the card the customer actually gets — replaces the
   *  old phone mockup. Brand-coloured, with the square / circle / cross
   *  stamp motif.
   * ============================ */
  .dummy-card {
    background: __CARD_BG__; color: __CARD_INK__;
    border-radius: 20px; padding: 20px 22px; width: 100%; max-width: 300px; margin: 0 auto;
    box-sizing: border-box;
    border: 1px solid rgba(0,0,0,0.07);
    display: flex; flex-direction: column; gap: 18px;
  }
  .dummy-card .dc-top {
    display: flex; justify-content: space-between; align-items: center; gap: 12px;
  }
  .dummy-card .dc-name {
    display: flex; align-items: center; gap: 9px;
    font-size: 19px; font-weight: 800; letter-spacing: 0.2px; line-height: 1.1;
  }
  .dummy-card .dc-sl { text-align: right; line-height: 1; flex-shrink: 0; }
  .dummy-card .dc-sl span {
    display: block; font-size: 9px; font-weight: 700; letter-spacing: 1px;
    text-transform: uppercase; opacity: 0.6; margin-bottom: 4px; white-space: nowrap;
  }
  .dummy-card .dc-sl b { font-size: 26px; font-weight: 800; }
  .dummy-card .dc-stamps {
    display: grid; grid-template-columns: repeat(3, 1fr);
    gap: 14px; justify-items: center; padding: 4px 0;
  }
  .dummy-card .dc-shape { width: 30px; height: 30px; }
  .dummy-card .dc-shape.sq { background: currentColor; border-radius: 7px; }
  .dummy-card .dc-shape.ci { background: currentColor; border-radius: 50%; }
  .dummy-card .dc-shape.cx { position: relative; }
  .dummy-card .dc-shape.cx i {
    position: absolute; top: 50%; left: 50%;
    width: 116%; height: 6.5px; background: currentColor; border-radius: 4px;
  }
  .dummy-card .dc-shape.cx i:first-child { transform: translate(-50%, -50%) rotate(45deg); }
  .dummy-card .dc-shape.cx i:last-child { transform: translate(-50%, -50%) rotate(-45deg); }
  .dummy-card .dc-shape.off { opacity: 0.22; }
  .dummy-card .dc-bottom { display: flex; justify-content: space-between; gap: 18px; align-items: flex-start; }
  .dummy-card .dc-field span {
    display: block; font-size: 9px; font-weight: 700; letter-spacing: 1px;
    text-transform: uppercase; opacity: 0.6; margin-bottom: 3px;
  }
  .dummy-card .dc-field b { font-size: 15px; font-weight: 700; line-height: 1.2; }
  .dummy-card .dc-reward { text-align: right; max-width: 62%; }
  .dummy-card .dc-qr { display: none; }
  .size-pamphlet .dummy-card { max-width: 358px; }
  .size-poster .dummy-card { width: 288px; max-width: 288px; padding: 22px 20px; gap: 14px; }
  .size-poster .dc-stamps { gap: 12px; padding: 4px 0; }
  .size-poster .dc-qr { display: flex; flex-direction: column; align-items: center; gap: 8px; margin-top: 2px; }
  .size-poster .dc-qr img { width: 104px; height: 104px; }
  .size-poster .dc-qr span { font-size: 12px; font-weight: 700; letter-spacing: 1.5px; opacity: 0.85; }
  .size-poster .dc-name { font-size: 15px; }
  .wallet-compat {
    display: flex; align-items: center; justify-content: center; flex-wrap: wrap;
    gap: 6px 10px; margin: 16px auto 0; color: var(--ink-wallet);
    font-size: 13px; font-weight: 600;
  }
  .wallet-compat .wc-label { text-transform: uppercase; letter-spacing: 1.5px; font-size: 10px; opacity: 0.7; }
  .wallet-compat .wc-item { display: inline-flex; align-items: center; gap: 5px; }
  .wallet-compat .wc-dot { opacity: 0.5; }
  .wallet-compat .wc-ic { height: 18px; width: auto; flex-shrink: 0; }

  /* Right-hand rail on the poster: dummy card on top, scan QR below. */
  .size-poster .ps-rail {
    position: absolute; right: 44px; top: 312px; bottom: 58px; width: 326px;
    display: flex; flex-direction: column; align-items: center;
    justify-content: space-between; z-index: 7;
  }

  /* ============================
   *  PROMINENT "SCAN TO JOIN" CALL-TO-ACTION
   *  The obvious scan target on the pamphlet + poster. (The in-phone
   *  QR was only 76px and read as part of the card illustration.)
   *  A white card on the coloured background with a yellow-framed QR
   *  so it's unmistakably the thing to scan.
   * ============================ */
  /* "Scan to join" — just the QR itself (no card, border or labels). */
  .scan-cta { display: flex; flex-direction: column; align-items: center; gap: 14px; }
  .size-pamphlet .scan-cta { margin-top: auto; }
  .scan-note { max-width: 300px; margin: 0; text-align: center; font-size: 14px; font-weight: 500; line-height: 1.4; color: rgba(255,255,255,0.92); }
  .nfc-tap { display: inline-flex; align-items: center; gap: 7px; font-size: 15px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; }
  .nfc-ic { width: 19px; height: 19px; flex-shrink: 0; }
  .nfc-stx { display: inline-flex; align-items: center; justify-content: center; gap: 4px; }
  .nfc-stx .nfc-ic { width: 11px; height: 11px; }
  .scan-cta img { display: block; width: 150px; height: 150px; }
  .size-poster .scan-cta img { width: 160px; height: 160px; }
  .scan-qr { line-height: 0; }
  .scan-qr svg { width: 150px; height: 150px; display: block; }
  .size-poster .scan-qr svg { width: 160px; height: 160px; }
  .scan-choices { display: flex; align-items: center; justify-content: center; gap: 20px; flex-wrap: wrap; }
  .scan-opt { display: flex; flex-direction: column; align-items: center; gap: 10px; }
  .scan-opt span { font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; }
  .scan-or { font-size: 20px; font-weight: 800; opacity: 0.6; }
  .nfc-big-svg { width: 150px; height: 150px; }
  .size-poster .nfc-big-svg { width: 160px; height: 160px; }
  /* ===== Instagram square post (1080x1080) ===== */
  @page instagram { size: 210mm 210mm; margin: 0; }
  .size-instagram {
    width: 1080px; height: 1080px; margin: 30px auto; background: __POSTER_BG__; color: var(--ink);
    display: flex; flex-direction: column; align-items: center; justify-content: space-between;
    padding: 84px 70px; box-shadow: 0 8px 24px rgba(0,0,0,0.15); overflow: hidden;
  }
  .size-instagram .ig-biz { font-size: 34px; font-weight: 800; letter-spacing: 4px; text-transform: uppercase; opacity: 0.9; }
  .size-instagram .ig-mid { display: flex; flex-direction: column; align-items: center; gap: 44px; }
  .size-instagram .ig-headline { font-size: 132px; font-weight: 900; line-height: 0.92; letter-spacing: -3px; text-align: center; margin: 0; }
  .size-instagram .ig-qr { background: #fff; border-radius: 30px; padding: 26px; box-shadow: 0 10px 30px rgba(0,0,0,0.18); }
  .size-instagram .ig-qr img { width: 300px; height: 300px; display: block; }
  .size-instagram .ig-foot { font-size: 32px; font-weight: 600; opacity: 0.9; text-align: center; }

  /* ===== Table QR (45mm x 45mm) ===== */
  @page table { size: 45mm 45mm; margin: 0; }
  .size-table {
    width: 170px; height: 170px; margin: 30px auto; background: __POSTER_BG__; color: var(--ink);
    border-radius: 14px; display: flex; flex-direction: column; align-items: center; justify-content: center;
    padding: 10px; box-shadow: 0 8px 24px rgba(0,0,0,0.15); overflow: hidden;
  }
  .size-table .tb-label { font-size: 9px; font-weight: 800; letter-spacing: 1px; text-transform: uppercase; }
  .size-table .tb-box { background: #fff; border-radius: 8px; padding: 6px; }
  .size-table .tb-box img { width: 68px; height: 68px; display: block; }
  .size-table .tb-row { display: flex; align-items: center; gap: 6px; margin: 5px 0; }
  .size-table .nfc-big-svg { width: 54px; height: 54px; }
  .size-table .tb-biz { font-size: 7px; opacity: 0.9; max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  /* ===== A4 sticker sheet: table QR repeated in a grid ===== */
  @page sticker { size: A4 portrait; margin: 0; }
  .size-sticker {
    width: 794px; height: 1123px; margin: 30px auto; background: #fff; color: __INK__;
    padding: 24px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px;
    align-content: start; box-shadow: 0 8px 24px rgba(0,0,0,0.15);
  }
  .size-sticker .st-cell {
    background: __POSTER_BG__; color: var(--ink); border: 1px solid rgba(0,0,0,0.08); border-radius: 12px; aspect-ratio: 1;
    display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 8px; gap: 4px;
  }
  .size-sticker .st-cell .stx { font-size: 9px; font-weight: 800; letter-spacing: 0.4px; text-transform: uppercase; text-align: center; line-height: 1.1; }
  .size-sticker .st-box { background: #fff; border-radius: 6px; padding: 4px; }
  .size-sticker .st-box img { width: 66px; height: auto; display: block; }
  .size-sticker .st-row { display: flex; align-items: center; gap: 8px; }
  .size-sticker .nfc-big-svg { width: 58px; height: 58px; }

  /* The business card's right panel is always white: keep its NFC label dark
     (it inherited the poster ink, so dark posters gave white-on-white). */
  .size-card .bc-right .nfc-tap { color: #1A1A1A; }

  /* Light-to-dark gradients: a soft outline keeps the ink readable on both
     ends. Both are "none" for every other background. */
  .size-card, .size-pamphlet, .size-poster, .size-loyalty, .size-selfscan,
  .size-instagram, .size-table, .size-sticker .st-cell { text-shadow: var(--halo-text); }
  .size-card .bc-right, .dummy-card, .size-loyalty .ly-badge { text-shadow: none; }
  .nfc-ic, .nfc-big-svg, .size-pamphlet .pm-cb, .size-poster .ps-cb, .brand-mark { filter: var(--halo-filter); }
  .size-card .bc-right .nfc-ic { filter: none; }
</style>
</head>
<body data-size="__SIZE__" data-paper="__PAPER__">
  <div class="controls">
    <button onclick="window.print()">🖨️ Print</button>
    <button onclick="window.close()">Close</button>
  </div>

  <!-- ============= BUSINESS CARD ============= -->
  <div class="size-card">
    <div class="bc-left">
      <div>
        <div class="bc-biz">__BUSINESS_NAME__</div>
        <h1 class="bc-headline">SCAN<br>&amp; SAVE</h1>
        <div class="bc-noapp">No app to download</div>
      </div>
      <div class="bc-tagline">
        Join our loyalty program — get a stamp on every order and earn a reward once your card is full.
      </div>
      <div class="wallet-compat"><span class="wc-label">Works with</span><span class="wc-item"><svg class="wc-ic" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg"><rect width="40" height="40" rx="9" fill="#111"/><rect x="12" y="8" width="16" height="15" rx="2.5" fill="#54A0EE"/><rect x="10.5" y="11" width="19" height="15" rx="2.5" fill="#F3C24C"/><rect x="9" y="14" width="22" height="15" rx="2.5" fill="#F17A50"/><path d="M8 20h24a1.5 1.5 0 0 1 1.5 1.5V31A1.5 1.5 0 0 1 32 32.5H8A1.5 1.5 0 0 1 6.5 31v-9.5A1.5 1.5 0 0 1 8 20z" fill="#E9E5DD"/><path d="M15.5 20h9a1 1 0 0 1 1 1c0 2.4-2 3.6-5.5 3.6S14.5 23.4 14.5 21a1 1 0 0 1 1-1z" fill="#111"/></svg>Apple Wallet</span><span class="wc-dot">·</span><span class="wc-item"><svg class="wc-ic" viewBox="0 0 44 40" xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="gwclip"><rect width="44" height="40" rx="9"/></clipPath></defs><g clip-path="url(#gwclip)"><rect width="44" height="40" fill="#4285F4"/><rect width="44" height="13" fill="#34A853"/><rect y="8" width="44" height="13" fill="#FBBC04"/><rect y="16" width="44" height="14" fill="#EA4335"/><path d="M0 27c9-4 13-5 22-5s13 1 22 5v13H0z" fill="#4285F4"/></g></svg>Google Wallet</span></div>
    </div>
    <div class="bc-right">
      __NFC_TAP__
      <div class="bc-scan-label">Scan to join</div>
      <div class="bc-qr">__QR_SVG__</div>
    </div>
    <div class="bc-powered">POWERED BY __BRAND_MARK__<strong>STAMPFIX.APP</strong></div>
  </div>

  <!-- ============= SELF-SCAN (behind the counter) ============= -->
  <div class="size-selfscan">
    <div class="ss-qr"><img src="__QR_URL__" alt="Scan to get a stamp" /></div>
    <div class="ss-right">
      <div class="ss-eyebrow">__BUSINESS_NAME__</div>
      <div class="ss-title">Tap here<br>to get a stamp</div>
      <div class="ss-nfc">__NFC_BIG__</div>
      <div class="ss-sub">or scan the code &mdash; you must be at the shop</div>
    </div>
  </div>

  <!-- ============= A5 PAMPHLET ============= -->
  <div class="size-loyalty__LY_PAPER__">
    <div class="ly-vbrand"><span>__BUSINESS_NAME_RAW__</span></div>
    <div class="ly-pb">Powered by __BRAND_MARK__ Stampfix</div>
    <div class="ly-badge"><svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><polygon points="50.0,2.0 57.4,12.7 68.4,5.7 71.1,18.4 83.9,16.1 81.6,28.9 94.3,31.6 87.3,42.6 98.0,50.0 87.3,57.4 94.3,68.4 81.6,71.1 83.9,83.9 71.1,81.6 68.4,94.3 57.4,87.3 50.0,98.0 42.6,87.3 31.6,94.3 28.9,81.6 16.1,83.9 18.4,71.1 5.7,68.4 12.7,57.4 2.0,50.0 12.7,42.6 5.7,31.6 18.4,28.9 16.1,16.1 28.9,18.4 31.6,5.7 42.6,12.7" fill="__ACCENT__"/><text x="50" y="38" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-size="11" font-weight="800" fill="#1A1A1F">READY IN</text><text x="50" y="60" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-size="26" font-weight="800" fill="#1A1A1F">15</text><text x="50" y="76" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-size="11" font-weight="800" fill="#1A1A1F">SECONDS</text></svg></div>
    <div class="ly-top">
      <h1 class="ly-headline">Your Loyalty<br>Card</h1>
      <div class="ly-accent"></div>
      <p class="ly-sub">Scan or tap your phone to register and save the card to your wallet. Collect stamps with every order to fill your card and unlock your reward.</p>
    </div>
    <div class="ly-scan">
      <div class="ly-opt"><div class="ly-qr">__QR_SVG__</div><span>Scan</span><small>Scan the code to save your card to your wallet.</small></div>
      <div class="ly-div"><span class="ln"></span><span class="or">OR</span><span class="ln"></span></div>
      <div class="ly-opt"><div class="ly-nfc">__NFC_BIG__</div><span>Tap &middot; NFC</span><small>Tap your phone to save your card to your wallet.</small></div>
    </div>
    <div class="ly-wallet"><span class="wc-label">Works with</span><span class="wc-item"><svg class="wc-ic" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg"><rect width="40" height="40" rx="9" fill="#111"/><rect x="12" y="8" width="16" height="15" rx="2.5" fill="#54A0EE"/><rect x="10.5" y="11" width="19" height="15" rx="2.5" fill="#F3C24C"/><rect x="9" y="14" width="22" height="15" rx="2.5" fill="#F17A50"/><path d="M8 20h24a1.5 1.5 0 0 1 1.5 1.5V31A1.5 1.5 0 0 1 32 32.5H8A1.5 1.5 0 0 1 6.5 31v-9.5A1.5 1.5 0 0 1 8 20z" fill="#E9E5DD"/><path d="M15.5 20h9a1 1 0 0 1 1 1c0 2.4-2 3.6-5.5 3.6S14.5 23.4 14.5 21a1 1 0 0 1 1-1z" fill="#111"/></svg>Apple Wallet</span><span class="wc-dot">&middot;</span><span class="wc-item"><svg class="wc-ic" viewBox="0 0 44 40" xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="gwclip2"><rect width="44" height="40" rx="9"/></clipPath></defs><g clip-path="url(#gwclip2)"><rect width="44" height="40" fill="#4285F4"/><rect width="44" height="13" fill="#34A853"/><rect y="8" width="44" height="13" fill="#FBBC04"/><rect y="16" width="44" height="14" fill="#EA4335"/><path d="M0 27c9-4 13-5 22-5s13 1 22 5v13H0z" fill="#4285F4"/></g></svg>Google Wallet</span></div>
    <div class="dummy-card ly-card">
      <div class="dc-top">
        <div class="dc-name">__CARD_MARK__<span>__BUSINESS_NAME_RAW__</span></div>
        <div class="dc-sl"><span>Stamps left</span><b>2</b></div>
      </div>
      <div class="dc-stamps">__DUMMY_STAMPS__</div>
      <div class="dc-bottom">
        <div class="dc-field"><span>Member</span><b>Laura</b></div>
        <div class="dc-field dc-reward"><span>Reward</span><b>Free reward</b></div>
      </div>
    </div>
  </div>
  <div class="size-pamphlet">
    <div class="pm-vbrand">
      <span>__VERTICAL_BRAND__</span>
      <span>__VERTICAL_BRAND__</span>
    </div>
    <div class="pm-left">
      <div>
        <div class="pm-biz">__BUSINESS_NAME__</div>
        <h1 class="pm-headline">SCAN<br>&amp; SAVE</h1>
        <p class="pm-subheading">Get a stamp on every order and earn a reward once your card is full.</p>
      </div>
      <div>
        <div class="pm-signup-h">How to sign up</div>
        <div class="pm-steps">
          <div class="pm-step"><div class="pm-cb"></div><div class="text">Scan the QR code</div></div>
          <div class="pm-step"><div class="pm-cb"></div><div class="text">Register your name &amp; email</div></div>
          <div class="pm-step"><div class="pm-cb"></div><div class="text">Save card to Apple or Google Wallet</div></div>
          <div class="pm-step"><div class="pm-cb"></div><div class="text">Get a stamp on every order &amp; earn rewards</div></div>
          <div class="pm-step"><div class="pm-cb"></div><div class="text">Enjoy!</div></div>
        </div>
      </div>
    </div>
    <div class="pm-right">
      <div class="dummy-card">
        <div class="dc-top">
          <div class="dc-name">__CARD_MARK__<span>__BUSINESS_NAME_RAW__</span></div>
          <div class="dc-sl"><span>Stamps left</span><b>2</b></div>
        </div>
        <div class="dc-stamps">__DUMMY_STAMPS__</div>
        <div class="dc-bottom">
          <div class="dc-field"><span>Member</span><b>Alex</b></div>
          <div class="dc-field dc-reward"><span>Reward</span><b>Free reward</b></div>
        </div>
        <div class="dc-qr"><img src="__FAKE_QR_URL__" alt="" /><span>SF00108</span></div>
      </div>
      <div class="wallet-compat"><span class="wc-label">Works with</span><span class="wc-item"><svg class="wc-ic" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg"><rect width="40" height="40" rx="9" fill="#111"/><rect x="12" y="8" width="16" height="15" rx="2.5" fill="#54A0EE"/><rect x="10.5" y="11" width="19" height="15" rx="2.5" fill="#F3C24C"/><rect x="9" y="14" width="22" height="15" rx="2.5" fill="#F17A50"/><path d="M8 20h24a1.5 1.5 0 0 1 1.5 1.5V31A1.5 1.5 0 0 1 32 32.5H8A1.5 1.5 0 0 1 6.5 31v-9.5A1.5 1.5 0 0 1 8 20z" fill="#E9E5DD"/><path d="M15.5 20h9a1 1 0 0 1 1 1c0 2.4-2 3.6-5.5 3.6S14.5 23.4 14.5 21a1 1 0 0 1 1-1z" fill="#111"/></svg>Apple Wallet</span><span class="wc-dot">·</span><span class="wc-item"><svg class="wc-ic" viewBox="0 0 44 40" xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="gwclip"><rect width="44" height="40" rx="9"/></clipPath></defs><g clip-path="url(#gwclip)"><rect width="44" height="40" fill="#4285F4"/><rect width="44" height="13" fill="#34A853"/><rect y="8" width="44" height="13" fill="#FBBC04"/><rect y="16" width="44" height="14" fill="#EA4335"/><path d="M0 27c9-4 13-5 22-5s13 1 22 5v13H0z" fill="#4285F4"/></g></svg>Google Wallet</span></div>
      <div class="scan-cta"><div class="scan-choices"><div class="scan-opt"><div class="scan-qr">__QR_SVG__</div><span>Scan the code</span></div><div class="scan-or">OR</div><div class="scan-opt">__NFC_BIG__<span>Tap your phone</span></div></div></div>
    </div>
    <div class="pm-powered">POWERED BY __BRAND_MARK__<strong>STAMPFIX.APP</strong></div>
  </div>

  <!-- ============= A4 POSTER ============= -->
  <div class="size-poster">
    <div class="ps-vbrand">
      <span>__VERTICAL_BRAND__</span>
      <span>__VERTICAL_BRAND__</span>
    </div>
    <div class="ps-content">
      <div>
        <div class="ps-biz">__BUSINESS_NAME__</div>
        <h1 class="ps-headline">SCAN<br>&amp; SAVE</h1>
        <p class="ps-subheading">Get a stamp on every order and earn a reward once your card is full.</p>
      </div>
      <div class="ps-signup">
        <div class="ps-signup-h">How to<br>sign up:</div>
        <div class="ps-step"><div class="ps-cb"></div><div class="text">Scan the QR code</div></div>
        <div class="ps-step"><div class="ps-cb"></div><div class="text">Register your name &amp; email</div></div>
        <div class="ps-step"><div class="ps-cb"></div><div class="text">Save card to Apple or Google Wallet</div></div>
        <div class="ps-step"><div class="ps-cb"></div><div class="text">Get a stamp on every order &amp; earn rewards</div></div>
        <div class="ps-step"><div class="ps-cb"></div><div class="text">Enjoy your reward!</div></div>
      </div>
    </div>
    <div class="ps-rail">
      <div class="dummy-card">
        <div class="dc-top">
          <div class="dc-name">__CARD_MARK__<span>__BUSINESS_NAME_RAW__</span></div>
          <div class="dc-sl"><span>Stamps left</span><b>2</b></div>
        </div>
        <div class="dc-stamps">__DUMMY_STAMPS__</div>
        <div class="dc-bottom">
          <div class="dc-field"><span>Member</span><b>Alex</b></div>
          <div class="dc-field dc-reward"><span>Reward</span><b>Free reward</b></div>
        </div>
        <div class="dc-qr"><img src="__FAKE_QR_URL__" alt="" /><span>SF00108</span></div>
      </div>
      <div class="wallet-compat"><span class="wc-label">Works with</span><span class="wc-item"><svg class="wc-ic" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg"><rect width="40" height="40" rx="9" fill="#111"/><rect x="12" y="8" width="16" height="15" rx="2.5" fill="#54A0EE"/><rect x="10.5" y="11" width="19" height="15" rx="2.5" fill="#F3C24C"/><rect x="9" y="14" width="22" height="15" rx="2.5" fill="#F17A50"/><path d="M8 20h24a1.5 1.5 0 0 1 1.5 1.5V31A1.5 1.5 0 0 1 32 32.5H8A1.5 1.5 0 0 1 6.5 31v-9.5A1.5 1.5 0 0 1 8 20z" fill="#E9E5DD"/><path d="M15.5 20h9a1 1 0 0 1 1 1c0 2.4-2 3.6-5.5 3.6S14.5 23.4 14.5 21a1 1 0 0 1 1-1z" fill="#111"/></svg>Apple Wallet</span><span class="wc-dot">·</span><span class="wc-item"><svg class="wc-ic" viewBox="0 0 44 40" xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="gwclip"><rect width="44" height="40" rx="9"/></clipPath></defs><g clip-path="url(#gwclip)"><rect width="44" height="40" fill="#4285F4"/><rect width="44" height="13" fill="#34A853"/><rect y="8" width="44" height="13" fill="#FBBC04"/><rect y="16" width="44" height="14" fill="#EA4335"/><path d="M0 27c9-4 13-5 22-5s13 1 22 5v13H0z" fill="#4285F4"/></g></svg>Google Wallet</span></div>
      <div class="scan-cta"><div class="scan-choices"><div class="scan-opt"><div class="scan-qr">__QR_SVG__</div><span>Scan the code</span></div><div class="scan-or">OR</div><div class="scan-opt">__NFC_BIG__<span>Tap your phone</span></div></div></div>
    </div>
    <div class="ps-powered">POWERED BY __BRAND_MARK__<strong>STAMPFIX.APP</strong></div>
  </div>

  <!-- ============= INSTAGRAM SQUARE ============= -->
  <div class="size-instagram">
    <div class="ig-biz">__BUSINESS_NAME__</div>
    <div class="ig-mid">
      <h1 class="ig-headline">SCAN<br>&amp; WIN</h1>
      <div class="ig-qr"><img src="__QR_URL__" alt="Scan to join" /></div>
    </div>
    <div class="ig-foot">Rewards every visit — no app to download.</div>
  </div>

  <!-- ============= TABLE QR (45mm) ============= -->
  <div class="size-table">
    <div class="tb-label">Scan or tap to join</div>
    <div class="tb-row"><div class="tb-box"><img src="__QR_URL__" alt="Scan" /></div>__NFC_BIG__</div>
    <div class="tb-label">Win rewards with us</div>
  </div>

  <!-- ============= A4 STICKER SHEET ============= -->
  <div class="size-sticker">__STICKER_CELLS__</div>

<script>
  // Hide non-selected size formats based on body[data-size]. This lets
  // the merchant print just the size they downloaded.
  (function() {
    var size = document.body.dataset.size || 'poster';
    var validSizes = ['card', 'pamphlet', 'poster', 'instagram', 'table', 'sticker', 'selfscan', 'loyalty'];
    if (!validSizes.includes(size)) size = 'poster';
    var sel = '.size-' + size;
    document.querySelectorAll('.size-card, .size-pamphlet, .size-poster, .size-instagram, .size-table, .size-sticker, .size-selfscan, .size-loyalty').forEach(function(el) {
      if (!el.matches(sel)) el.style.display = 'none';
    });
    // Use the right @page rule on print so paper size matches.
    var style = document.createElement('style');
    style.textContent = '@page { size: ' + (
      size === 'card' || size === 'selfscan' ? '85mm 55mm'
      : size === 'pamphlet' ? 'A4 landscape'
      : size === 'instagram' ? '210mm 210mm'
      : size === 'table' ? '45mm 45mm'
      : size === 'sticker' ? 'A4 portrait'
      : size === 'loyalty' ? (document.body.dataset.paper === 'letter' ? 'letter portrait' : 'A4 portrait')
      : 'A4 portrait'
    ) + '; margin: 0; }';
    document.head.appendChild(style);
  })();
</script>
</body>
</html>`;
