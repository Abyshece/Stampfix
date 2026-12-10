import { useMemo, type Ref } from 'react';
import { I18nextProvider, useTranslation } from 'react-i18next';
import QRCode from 'react-qr-code';
import '@fontsource/bricolage-grotesque/800.css';
import '@fontsource/inter/700.css';
import type { PublicBusinessPage } from '../lib/businessPage';
import { DEFAULT_COUNTER_POSTER, type CounterPosterColors } from '../lib/db';
import { BusinessPageView, pageTheme } from './BusinessPage';

/** The poster in CSS pixels: the A-series shape (A4), or US Letter (a little wider). */
export const COUNTER_POSTER_W = { a4: 560, letter: 614 } as const;
export const COUNTER_POSTER_H = 794;

/** The QR code's dark squares: always dark on white, so it scans whatever the colours. */
const QR_INK = '#1A1423';
const HEADLINE = { en: ['Scan to see', 'our page'], de: ['Scannen &', 'loslegen'] } as const;

/** Width of a real phone screen: the page is drawn at this width and shrunk into the poster's phone. */
const PHONE_W = 390;
/** The poster's phone screen, in poster pixels. */
const SCREEN_W = 215;
const SCREEN_H = 465;

const Mark = ({ h }: { h: number }) => (
  <svg viewBox="0 0 282 90" fill="currentColor" style={{ height: h, width: 'auto' }} aria-hidden="true">
    <rect x="8" y="12" width="66" height="66" rx="4" /><circle cx="140" cy="45" r="34" />
    <rect x="195" y="36" width="90" height="18" rx="9" transform="rotate(45 240 45)" /><rect x="195" y="36" width="90" height="18" rx="9" transform="rotate(-45 240 45)" />
  </svg>
);

/**
 * The counter poster: one line, a big QR code, and a phone showing the shop's
 * own Business page (its look, photos and name), so a guest sees in a glance
 * what the code opens.
 */
export function CounterPoster({ name, page, url, lang, paper, colors = DEFAULT_COUNTER_POSTER, ref }: {
  name: string;
  /** The shop's Business page as guests see it (with its look). */
  page: PublicBusinessPage;
  /** What the QR code opens. */
  url: string;
  lang: 'en' | 'de';
  paper: 'a4' | 'letter';
  /** Background, circle, square and text colours. */
  colors?: CounterPosterColors;
  ref?: Ref<HTMLDivElement>;
}) {
  const { i18n } = useTranslation();
  // The page in the phone speaks the poster's language, whatever the dashboard's.
  const posterI18n = useMemo(() => i18n.cloneInstance({ lng: lang }), [i18n, lang]);
  const w = COUNTER_POSTER_W[paper];
  const scale = SCREEN_W / PHONE_W;
  const [l1, l2] = HEADLINE[lang];

  return (
    <div ref={ref} data-theme-keep data-counter-poster
      style={{ width: w, height: COUNTER_POSTER_H, position: 'relative', overflow: 'hidden', background: colors.bg, color: colors.text, fontFamily: 'Inter, sans-serif' }}>
      {/* Shapes from the Stampfix mark. */}
      <div style={{ position: 'absolute', right: -120, top: -120, width: 380, height: 380, borderRadius: '50%', background: colors.circle }} />
      <div style={{ position: 'absolute', left: -50, top: 560, width: 150, height: 150, borderRadius: 12, background: colors.square, transform: 'rotate(-12deg)' }} />

      <div style={{ position: 'absolute', left: 36, top: 70, fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, fontSize: 62, lineHeight: 0.9, letterSpacing: '-0.045em' }}>
        {l1}<br />{l2}
      </div>

      <div style={{ position: 'absolute', left: 36, top: 260, width: 210, background: '#fff', padding: 14, borderRadius: 26, lineHeight: 0, boxShadow: '0 30px 60px -25px rgba(26,20,35,.55)' }}>
        <QRCode value={url} size={182} level="M" fgColor={QR_INK} bgColor="#FFFFFF" style={{ width: '100%', height: 'auto', display: 'block' }} data-qr-value={url} />
      </div>

      <svg style={{ position: 'absolute', left: 150, top: 500, color: '#FF5533' }} width="150" height="90" viewBox="0 0 150 90" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M8 10 C 20 70, 80 80, 130 50" /><path d="M108 38 L132 49 L118 72" />
      </svg>

      <div style={{ position: 'absolute', left: w - 270, top: 200, width: SCREEN_W + 18, height: SCREEN_H + 18, padding: 9, borderRadius: 46, background: '#121016', transform: 'rotate(5deg)', boxShadow: '0 40px 70px -30px rgba(26,20,35,.65)' }}>
        <div style={{ width: SCREEN_W, height: SCREEN_H, borderRadius: 38, overflow: 'hidden', position: 'relative', background: pageTheme(page.look?.background).bg }}>
          <div style={{ width: PHONE_W, height: SCREEN_H / scale, transform: `scale(${scale})`, transformOrigin: 'top left', overflow: 'hidden', pointerEvents: 'none' }} aria-hidden="true">
            <I18nextProvider i18n={posterI18n}>
              <BusinessPageView page={page} preview />
            </I18nextProvider>
          </div>
          <div style={{ position: 'absolute', top: 10, left: '50%', transform: 'translateX(-50%)', width: '30%', height: 24, borderRadius: 20, background: '#000' }} />
        </div>
      </div>

      <div style={{ position: 'absolute', left: 36, bottom: 30, maxWidth: w - 200, fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, fontSize: 19, letterSpacing: '-0.03em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} data-counter-poster-name>
        {name}
      </div>
      <div style={{ position: 'absolute', right: 36, bottom: 33, display: 'flex', alignItems: 'center', gap: 8, opacity: 0.75, fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, fontSize: 17, letterSpacing: '-0.03em' }}>
        <Mark h={11} />stampfix
      </div>
    </div>
  );
}
