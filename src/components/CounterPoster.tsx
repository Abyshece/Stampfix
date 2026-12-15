import { useMemo, type CSSProperties, type ReactNode, type Ref } from 'react';
import { I18nextProvider, useTranslation } from 'react-i18next';
import type { i18n as I18n } from 'i18next';
import QRCode from 'react-qr-code';
import '@fontsource/bricolage-grotesque/800.css';
import '@fontsource/inter/700.css';
import type { PublicBusinessPage } from '../lib/businessPage';
import { DEFAULT_COUNTER_POSTER, type CounterPosterColors, type CounterPosterDesign } from '../lib/db';
import { BusinessPageView, pageTheme } from './BusinessPage';

/** The poster in CSS pixels: the A-series shape (A4), or US Letter (a little wider). */
export const COUNTER_POSTER_W = { a4: 560, letter: 614 } as const;
export const COUNTER_POSTER_H = 794;

/** The QR code's dark squares: always dark on white, so it scans whatever the colours. */
const QR_INK = '#1A1423';
const ACCENT = '#FF5533';
const DISPLAY: CSSProperties = { fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, letterSpacing: '-0.045em' };
const TEXT = {
  en: {
    page: ['Scan to see', 'our page'], free: 'Free reward', collect: (n: number) => `Collect ${n} stamps`, collectGet: (n: number) => `Collect ${n} stamps, get`, collectEnd: '', noApp: 'No app needed',
    noReward: 'Every visit counts', scanStart: 'Scan to start', ticket: ['Your card', 'is waiting'], getYours: 'Scan to get yours',
    stampCard: 'Stamp card', badge: ['One scan.', 'All of us.'], ring: 'SCAN ME\u00A0\u00A0•\u00A0\u00A0STAMP CARD\u00A0\u00A0•\u00A0\u00A0OUR PAGE\u00A0\u00A0•\u00A0\u00A0',
    hi: 'Hi there!', hiSub: 'Scan me to see our page.', point: 'Point your camera here', snap: ['See you', 'again soon!'],
    snapSub: 'Scan for our page and your stamp card.',
  },
  de: {
    page: ['Scannen &', 'loslegen'], free: 'Gratis-Prämie', collect: (n: number) => `${n} Stempel sammeln`, collectGet: (n: number) => `${n} Stempel sammeln,`, collectEnd: ' erhalten', noApp: 'Keine App nötig',
    noReward: 'Jeder Besuch zählt', scanStart: 'Scannen & starten', ticket: ['Deine Karte', 'wartet'], getYours: 'Scannen & holen',
    stampCard: 'Stempelkarte', badge: ['Ein Scan.', 'Alles von uns.'], ring: 'SCANN MICH\u00A0\u00A0•\u00A0\u00A0STEMPELKARTE\u00A0\u00A0•\u00A0\u00A0UNSERE SEITE\u00A0\u00A0•\u00A0\u00A0',
    hi: 'Hallo!', hiSub: 'Scann mich für unsere Seite.', point: 'Kamera hierauf richten', snap: ['Bis zum', 'nächsten Mal!'],
    snapSub: 'Scannen für unsere Seite und deine Stempelkarte.',
  },
} as const;
type Words = typeof TEXT['en'] | typeof TEXT['de'];

/** Width of a real phone screen: the page is drawn at this width and shrunk into the poster's phone. */
const PHONE_W = 390;

const Mark = ({ h }: { h: number }) => (
  <svg viewBox="0 0 282 90" fill="currentColor" style={{ height: h, width: 'auto' }} aria-hidden="true">
    <rect x="8" y="12" width="66" height="66" rx="4" /><circle cx="140" cy="45" r="34" />
    <rect x="195" y="36" width="90" height="18" rx="9" transform="rotate(45 240 45)" /><rect x="195" y="36" width="90" height="18" rx="9" transform="rotate(-45 240 45)" />
  </svg>
);

/** The reward as a headline: "a free coffee" -> "Free coffee". Null: no reward set. */
export function rewardHeadline(offer: string | null | undefined): string | null {
  const s = offer?.trim().replace(/^(a|an|one|ein|eine|einen)\s+/i, '');
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : null;
}

/** True when two #RRGGBB colours are close (the accent would vanish on the other). */
const near = (a: string, b: string) => [1, 3, 5].reduce((d, i) => d + Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)), 0) < 120;

const Gift = ({ s }: { s: number }) => (
  <svg viewBox="0 0 24 24" width={s} height={s} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="8" width="18" height="4" rx="1" /><path d="M12 8v13M19 12v9H5v-9M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5" />
  </svg>
);

/** The QR code on a white card (size: the card's width), so it scans whatever the colours. */
function Qr({ url, left, top, size, rotate = 0, shadow = true }: { url: string; left: number; top: number; size: number; rotate?: number; shadow?: boolean }) {
  return (
    <div style={{ position: 'absolute', left, top, width: size, boxSizing: 'border-box', background: '#fff', padding: Math.round(size / 15), borderRadius: Math.round(size / 8), lineHeight: 0, transform: rotate ? `rotate(${rotate}deg)` : undefined, boxShadow: shadow ? '0 30px 60px -25px rgba(26,20,35,.55)' : undefined }}>
      <QRCode value={url} size={size} level="M" fgColor={QR_INK} bgColor="#FFFFFF" style={{ width: '100%', height: 'auto', display: 'block' }} data-qr-value={url} />
    </div>
  );
}

/** A phone showing the shop's own Business page, in its look. */
function Phone({ page, i18n, left, top, screenW, screenH, rotate }: { page: PublicBusinessPage; i18n: I18n; left: number; top: number; screenW: number; screenH: number; rotate: number }) {
  const scale = screenW / PHONE_W;
  return (
    <div style={{ position: 'absolute', left, top, width: screenW + 18, height: screenH + 18, padding: 9, borderRadius: 46, background: '#121016', transform: `rotate(${rotate}deg)`, boxShadow: '0 40px 70px -30px rgba(26,20,35,.65)' }}>
      <div style={{ width: screenW, height: screenH, borderRadius: 38, overflow: 'hidden', position: 'relative', background: pageTheme(page.look?.background).bg }}>
        <div style={{ width: PHONE_W, height: screenH / scale, transform: `scale(${scale})`, transformOrigin: 'top left', overflow: 'hidden', pointerEvents: 'none' }} aria-hidden="true">
          <I18nextProvider i18n={i18n}>
            <BusinessPageView page={page} preview />
          </I18nextProvider>
        </div>
        <div style={{ position: 'absolute', top: 10, left: '50%', transform: 'translateX(-50%)', width: '30%', height: 24, borderRadius: 20, background: '#000' }} />
      </div>
    </div>
  );
}

/** Stamp circles in the ink colour: the last one is the reward. */
function Stamps({ n, size, color }: { n: number; size: number; color: string }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: Math.round(size / 3) }}>
      {Array.from({ length: n }, (_, i) => i === n - 1
        ? <span key={i} style={{ width: size, height: size, borderRadius: '50%', background: color, color: ACCENT, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Gift s={Math.round(size * 0.55)} /></span>
        : <span key={i} style={{ width: size, height: size, borderRadius: '50%', border: `3px dashed ${color}`, opacity: 0.45, boxSizing: 'border-box' }} />)}
    </div>
  );
}

const Arrow = ({ style, d = 'M8 10 C 20 70, 80 80, 130 50', head = 'M108 38 L132 49 L118 72' }: { style: CSSProperties; d?: string; head?: string }) => (
  <svg style={{ position: 'absolute', color: ACCENT, ...style }} width="150" height="90" viewBox="0 0 150 90" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} /><path d={head} />
  </svg>
);

interface DesignProps { w: number; name: string; page: PublicBusinessPage; url: string; words: Words; colors: CounterPosterColors; i18n: I18n }

/** "Scan to see our page": the QR code, an arrow and the shop's page in a phone. */
function PageDesign({ w, page, url, words, colors, i18n }: DesignProps) {
  const [l1, l2] = words.page;
  return <>
    <div style={{ position: 'absolute', right: -120, top: -120, width: 380, height: 380, borderRadius: '50%', background: colors.circle }} />
    <div style={{ position: 'absolute', left: -50, top: 560, width: 150, height: 150, borderRadius: 12, background: colors.square, transform: 'rotate(-12deg)' }} />
    <div style={{ position: 'absolute', left: 36, top: 70, ...DISPLAY, fontSize: 62, lineHeight: 0.9 }}>{l1}<br />{l2}</div>
    <Qr url={url} left={36} top={260} size={210} />
    <Arrow style={{ left: 150, top: 500 }} />
    <Phone page={page} i18n={i18n} left={w - 270} top={200} screenW={215} screenH={465} rotate={5} />
  </>;
}

/** "Free reward" on top with the reward's name, the stamps to collect, the QR code and the page. */
function RewardDesign({ w, page, url, words, colors, i18n }: DesignProps) {
  const reward = rewardHeadline(page.offerTitle);
  const title = reward ?? words.noReward;
  const n = Math.min(Math.max(page.maxStamps || 8, 3), 10);
  const size = title.length <= 10 ? 100 : title.length <= 14 ? 84 : title.length <= 20 ? 66 : title.length <= 30 ? 52 : 42;
  return <>
    <div style={{ position: 'absolute', right: -140, top: -140, width: 360, height: 360, borderRadius: '50%', background: colors.circle }} />
    <div style={{ position: 'absolute', left: -50, top: 620, width: 150, height: 150, borderRadius: 12, background: colors.square, transform: 'rotate(-12deg)' }} />
    <div style={{ position: 'absolute', left: 36, top: 56, width: w - 72 }} data-counter-poster-reward>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: colors.text, color: colors.bg, borderRadius: 999, padding: '8px 16px 8px 12px', fontWeight: 700, fontSize: 15, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
        <span style={{ color: ACCENT, display: 'flex' }}><Gift s={20} /></span>{reward ? words.free : words.stampCard}
      </span>
      <div style={{ ...DISPLAY, fontSize: size, lineHeight: 0.92, marginTop: 16, maxHeight: size * 0.92 * 3, overflow: 'hidden', overflowWrap: 'anywhere' }}>{title}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 20 }}>
        <Stamps n={n} size={28} color={colors.text} />
        <span style={{ fontWeight: 700, fontSize: 17, whiteSpace: 'nowrap' }}>{words.collect(n)}</span>
      </div>
    </div>
    <Qr url={url} left={36} top={360} size={206} />
    <div style={{ position: 'absolute', left: 36, top: 588, ...DISPLAY, fontSize: 27, lineHeight: 1, whiteSpace: 'nowrap' }}>{words.scanStart} <span style={{ color: ACCENT }}>→</span></div>
    <div style={{ position: 'absolute', left: 36, top: 628, fontWeight: 700, fontSize: 16, opacity: 0.7 }}>{words.noApp}</div>
    <Phone page={page} i18n={i18n} left={w - 232} top={338} screenW={180} screenH={372} rotate={5} />
  </>;
}

/** A tear-off ticket: the stamp card on top, the QR code on the stub. */
function TicketDesign({ w, name, page, url, words, colors }: DesignProps) {
  const [l1, l2] = words.ticket;
  const reward = page.offerTitle?.trim();
  const n = Math.min(Math.max(page.maxStamps || 8, 3), 10);
  const tw = w - 72;
  const notch = (side: 'left' | 'right') => <span style={{ position: 'absolute', top: 250 - 22, [side]: -22, width: 44, height: 44, borderRadius: '50%', background: colors.bg }} />;
  return <>
    <div style={{ position: 'absolute', left: -90, top: -90, width: 240, height: 240, borderRadius: '50%', background: colors.circle }} />
    <div style={{ position: 'absolute', right: -40, top: 640, width: 140, height: 140, borderRadius: 12, background: colors.square, transform: 'rotate(14deg)' }} />
    <div style={{ position: 'absolute', left: 36, top: 56, ...DISPLAY, fontSize: 58, lineHeight: 0.9 }}>{l1}<br />{l2}</div>
    <div style={{ position: 'absolute', left: 36, top: 196, width: tw, height: 490, transform: 'rotate(-3deg)', filter: 'drop-shadow(0 26px 30px rgba(26,20,35,.28))' }}>
      <div style={{ position: 'absolute', inset: 0, background: '#fff', borderRadius: 24, overflow: 'hidden', color: QR_INK }}>
        <div style={{ height: 250, padding: '26px 30px', boxSizing: 'border-box', background: colors.circle, color: colors.text }}>
          <div style={{ fontWeight: 700, fontSize: 14, letterSpacing: '0.1em', textTransform: 'uppercase', opacity: 0.7, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{name} · {words.stampCard}</div>
          <div style={{ ...DISPLAY, fontSize: 34, lineHeight: 1, marginTop: 12, maxHeight: 102, overflow: 'hidden' }}>
            {reward ? words.collectGet(n) : words.collect(n)}{reward ? <> <span style={{ color: near(colors.circle, ACCENT) ? colors.bg : ACCENT }}>{reward}</span>{words.collectEnd}</> : null}
          </div>
          <div style={{ marginTop: 20 }}><Stamps n={n} size={42} color={colors.text} /></div>
        </div>
        <div style={{ position: 'absolute', left: 24, right: 24, top: 249, borderTop: `4px dashed ${QR_INK}`, opacity: 0.25 }} />
        <div style={{ position: 'absolute', left: 30, top: 272, right: 30, display: 'flex', alignItems: 'center', gap: 22 }}>
          <div style={{ width: 196, flexShrink: 0, lineHeight: 0 }}><QRCode value={url} size={196} level="M" fgColor={QR_INK} bgColor="#FFFFFF" style={{ width: '100%', height: 'auto', display: 'block' }} data-qr-value={url} /></div>
          <div>
            <div style={{ ...DISPLAY, fontSize: 32, lineHeight: 0.95 }}>{words.getYours}</div>
            <div style={{ fontWeight: 700, fontSize: 15, marginTop: 10, opacity: 0.6 }}>{words.noApp}</div>
          </div>
        </div>
      </div>
      {notch('left')}{notch('right')}
    </div>
  </>;
}

/** A round badge: words running around the QR code, like a rubber stamp. */
function BadgeDesign({ w, url, words, colors }: DesignProps) {
  const [l1, l2] = words.badge;
  const d = 420, r = 178, cx = w / 2;
  return <>
    <div style={{ position: 'absolute', left: -40, top: 590, width: 160, height: 160, borderRadius: 12, background: colors.square, transform: 'rotate(-14deg)' }} />
    <div style={{ position: 'absolute', right: 40, top: 70, width: 64, height: 64, borderRadius: 8, background: colors.square, transform: 'rotate(12deg)' }} />
    <div style={{ position: 'absolute', left: 36, top: 60, ...DISPLAY, fontSize: 60, lineHeight: 0.92 }}>{l1}<br /><span style={{ color: ACCENT }}>{l2}</span></div>
    <div style={{ position: 'absolute', left: cx - d / 2, top: 245, width: d, height: d, borderRadius: '50%', background: colors.circle, transform: 'rotate(-8deg)' }}>
      <svg viewBox={`0 0 ${d} ${d}`} width={d} height={d} style={{ position: 'absolute', inset: 0, color: colors.text }} aria-hidden="true">
        <defs><path id="cp-ring" d={`M ${d / 2} ${d / 2 - r} a ${r} ${r} 0 1 1 -0.01 0`} /></defs>
        <text fill="currentColor" style={{ ...DISPLAY, letterSpacing: 0, fontSize: 25 }}>
          <textPath href="#cp-ring" textLength={2 * Math.PI * r - 4} lengthAdjust="spacing">{words.ring}</textPath>
        </text>
      </svg>
    </div>
    <Qr url={url} left={cx - 112} top={245 + d / 2 - 112} size={224} />
  </>;
}

/** A speech bubble says hi, pointing at a big QR code; the page in a tilted phone. */
function HelloDesign({ w, page, url, words, colors, i18n }: DesignProps) {
  return <>
    <div style={{ position: 'absolute', right: -150, bottom: -150, width: 420, height: 420, borderRadius: '50%', background: colors.circle }} />
    <div style={{ position: 'absolute', left: 36, top: 56, width: w - 72, background: colors.text, color: colors.bg, borderRadius: 34, padding: '26px 30px 30px', boxSizing: 'border-box' }}>
      <div style={{ ...DISPLAY, fontSize: 76, lineHeight: 0.9 }}>{words.hi}</div>
      <div style={{ fontWeight: 700, fontSize: 22, marginTop: 12 }}>{words.hiSub}</div>
      <svg style={{ position: 'absolute', left: 70, bottom: -38, color: colors.text }} width="60" height="40" viewBox="0 0 60 40" aria-hidden="true"><path d="M0 0 H60 L8 40 Z" fill="currentColor" /></svg>
    </div>
    <div style={{ position: 'absolute', left: 52, top: 320, width: 256, height: 256, borderRadius: 30, background: colors.square, transform: 'rotate(-7deg)' }} />
    <Qr url={url} left={36} top={300} size={228} />
    <div style={{ position: 'absolute', left: 36, top: 608, fontWeight: 700, fontSize: 18, whiteSpace: 'nowrap' }}><span style={{ color: ACCENT }}>↑</span> {words.point}</div>
    <Phone page={page} i18n={i18n} left={w - 228} top={300} screenW={180} screenH={390} rotate={-7} />
  </>;
}

/** An instant photo of the shop (its cover photo), "See you again soon!" and the QR code. */
function SnapshotDesign({ w, name, page, url, words, colors }: DesignProps) {
  const [l1, l2] = words.snap;
  const photo = page.coverImage || page.avatarImage;
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('');
  return <>
    <div style={{ position: 'absolute', right: -120, top: -120, width: 380, height: 380, borderRadius: '50%', background: colors.circle }} />
    <div style={{ position: 'absolute', right: -40, top: 600, width: 150, height: 150, borderRadius: 12, background: colors.square, transform: 'rotate(12deg)' }} />
    <div style={{ position: 'absolute', left: 40, top: 70, width: 270, padding: '14px 14px 0', background: '#fff', transform: 'rotate(-6deg)', boxShadow: '0 30px 50px -24px rgba(26,20,35,.55)', color: QR_INK }}>
      <div style={{ width: 242, height: 242, background: colors.square, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {photo
          ? <img src={photo} alt="" crossOrigin="anonymous" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
          : <span style={{ ...DISPLAY, fontSize: 110 }}>{initials}</span>}
      </div>
      <div style={{ ...DISPLAY, fontSize: 24, height: 64, display: 'flex', alignItems: 'center', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{name}</div>
      <span style={{ position: 'absolute', left: 90, top: -16, width: 90, height: 30, background: colors.circle, opacity: 0.85, transform: 'rotate(4deg)' }} />
    </div>
    <Qr url={url} left={w - 36 - 180} top={230} size={180} rotate={6} />
    <Arrow style={{ left: w - 150, top: 425, transform: 'rotate(-80deg) scale(0.7)' }} />
    <div style={{ position: 'absolute', left: 36, top: 480, ...DISPLAY, fontSize: 60, lineHeight: 0.92 }}>{l1}<br />{l2}</div>
    <div style={{ position: 'absolute', left: 36, top: 610, width: w - 200, fontWeight: 700, fontSize: 19, lineHeight: 1.3 }}>{words.snapSub}</div>
  </>;
}

const DESIGNS: Record<CounterPosterDesign, (p: DesignProps) => ReactNode> = {
  page: PageDesign, reward: RewardDesign, ticket: TicketDesign, badge: BadgeDesign, hello: HelloDesign, snapshot: SnapshotDesign,
};

/**
 * The counter poster, in one of its designs. The first ("Scan to see our
 * page") has one line, a big QR code, and a phone showing the shop's own
 * Business page (its look, photos and name), so a guest sees in a glance
 * what the code opens. All use the poster's four colours.
 */
export function CounterPoster({ name, page, url, lang, paper, colors = DEFAULT_COUNTER_POSTER, design = 'page', ref }: {
  name: string;
  /** The shop's Business page as guests see it (with its look). */
  page: PublicBusinessPage;
  /** What the QR code opens. */
  url: string;
  lang: 'en' | 'de';
  paper: 'a4' | 'letter';
  /** Background, circle, square and text colours. */
  colors?: CounterPosterColors;
  design?: CounterPosterDesign;
  ref?: Ref<HTMLDivElement>;
}) {
  const { i18n } = useTranslation();
  // The page in the phone speaks the poster's language, whatever the dashboard's.
  const posterI18n = useMemo(() => i18n.cloneInstance({ lng: lang }), [i18n, lang]);
  const w = COUNTER_POSTER_W[paper];
  const Design = DESIGNS[design] ?? PageDesign;

  return (
    <div ref={ref} data-theme-keep data-counter-poster data-counter-poster-design={design}
      style={{ width: w, height: COUNTER_POSTER_H, position: 'relative', overflow: 'hidden', background: colors.bg, color: colors.text, fontFamily: 'Inter, sans-serif' }}>
      <Design w={w} name={name} page={page} url={url} words={TEXT[lang]} colors={colors} i18n={posterI18n} />

      <div style={{ position: 'absolute', left: 36, bottom: 30, maxWidth: w - 200, ...DISPLAY, letterSpacing: '-0.03em', fontSize: 19, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} data-counter-poster-name>
        {name}
      </div>
      <div style={{ position: 'absolute', right: 36, bottom: 33, display: 'flex', alignItems: 'center', gap: 8, opacity: 0.75, ...DISPLAY, letterSpacing: '-0.03em', fontSize: 17 }}>
        <Mark h={11} />stampfix
      </div>
    </div>
  );
}
