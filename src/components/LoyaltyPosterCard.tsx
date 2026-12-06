import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, Loader2, MapPin, Printer } from 'lucide-react';
import type { Campaign, Location } from '../types';
import { buildPosterHtml } from '../services/posterGenerator';
import { downloadPosterPng } from '../services/posterImage';
import { PosterSettings } from './PosterSettings';

/** The poster in CSS pixels: the A-series shape (A4), or US Letter (a little wider). */
const POSTER_W = { a4: 560, letter: 614 } as const;
const POSTER_H = 794;
/** Downloads at this pixel ratio, so they print sharp at full size. */
const PRINT_RATIO = 3;
/** The preview is shown at this width at most (the poster itself is A5). */
const PREVIEW_MAX = 300;

const btnDark = 'inline-flex items-center justify-center gap-1.5 bg-[#37352F] text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-opacity-90 transition disabled:opacity-50';

/** The poster page without its print buttons, the other formats (a script hides those, and the
 *  preview runs no scripts), page background and shadow: just the poster. */
const previewDoc = (html: string) => html.replace('</head>',
  '<style>html,body{background:transparent!important;margin:0!important;overflow:hidden}.controls{display:none!important}'
  + 'body>[class^="size-"]:not(.size-loyalty){display:none!important}.size-loyalty{margin:0!important;box-shadow:none!important}</style></head>');

/**
 * The loyalty poster ("Your Loyalty Card") for the counter or window
 * (Business page > QR code): live preview, A4 or US Letter (by the shop's
 * country, switchable), English or German, one per branch, and the poster
 * colours (Pro) underneath. Its QR code opens the Business page (or the
 * sign-up form when there is no page yet).
 */
export function LoyaltyPosterCard({ campaign, country, locations, urlFor, canEdit, isPro, onUpgrade, onUpdateCampaign, pageUrl, stampUrl, onDownloaded }: {
  campaign: Campaign;
  /** The shop's country: Canada prints on US Letter, everyone else on A4. */
  country: string | null;
  /** Active branches; with several, the owner picks which one. */
  locations: Location[];
  /** The link in the poster's QR code for a branch; undefined: the shop's sign-up link. */
  urlFor: (loc: Location | null) => string | undefined;
  /** False for staff who may not change settings: preview and download only. */
  canEdit: boolean;
  isPro: boolean;
  onUpgrade: () => void;
  onUpdateCampaign: (patch: Partial<Campaign>) => unknown;
  /** For the colour panel's other formats. */
  pageUrl: string | null;
  stampUrl: string | null;
  onDownloaded: () => void;
}) {
  const { t, i18n } = useTranslation();
  const [lang, setLang] = useState<'en' | 'de'>(i18n.language?.startsWith('de') ? 'de' : 'en');
  const [paper, setPaper] = useState<'a4' | 'letter'>(country === 'CA' ? 'letter' : 'a4');
  const [locId, setLocId] = useState<string | null>(locations[0]?.id ?? null);
  const [busy, setBusy] = useState(false);
  // The colours picked in the panel below (saved or not); null: the saved ones.
  const [look, setLook] = useState<{ bg: string; card: string } | null>(null);

  const loc = locations.find((l) => l.id === locId) ?? locations[0] ?? null;
  const url = urlFor(loc);
  const html = useMemo(() => buildPosterHtml({
    campaign, location: loc, size: 'loyalty', lang, paper, joinUrlOverride: url,
    posterBgOverride: look?.bg, cardColorOverride: look?.card || undefined,
  }), [campaign, loc, lang, paper, url, look]);
  const width = POSTER_W[paper];

  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(PREVIEW_MAX / POSTER_W.a4);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setScale(Math.min(PREVIEW_MAX, el.clientWidth) / width);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  const download = async () => {
    setBusy(true);
    await downloadPosterPng(html, 'loyalty', `stampfix-loyalty-poster-${paper}-${lang}.png`,
      t('dash.sticker.pngError', { defaultValue: "Couldn't make the image. Please try again." }), PRINT_RATIO);
    setBusy(false);
    onDownloaded();
  };
  const seg = (on: boolean) => `px-3 py-1.5 rounded-md text-sm font-medium transition ${on ? 'bg-white shadow-sm text-[#37352F]' : 'text-gray-500 hover:text-[#37352F]'}`;

  return (
    <div className="rounded-xl border notion-border p-4 sm:p-5 space-y-4" data-loyalty-poster>
      <div className="flex items-start gap-2">
        <Printer className="w-5 h-5 mt-0.5 shrink-0" />
        <div>
          <h3 className="font-semibold">{t('dash.loyaltyPoster.title', { defaultValue: 'Loyalty poster' })}</h3>
          <p className="text-sm text-gray-500 mt-0.5">{t('dash.loyaltyPoster.sub', { defaultValue: 'A poster for your counter or window, in A4 or US Letter. Guests scan the code, or tap it with an NFC tag behind it, and save your stamp card to their wallet.' })}</p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-xl bg-[#F1EFEC] p-3 sm:p-5" data-theme-keep>
          <div ref={box} className="relative w-full mx-auto" style={{ maxWidth: PREVIEW_MAX, height: POSTER_H * scale }} data-loyalty-poster-paper={paper}>
            <iframe title={t('dash.loyaltyPoster.preview', { defaultValue: 'Loyalty poster preview' })} srcDoc={previewDoc(html)} sandbox="allow-same-origin" data-loyalty-poster-preview
              className="absolute left-0 top-0 border-0 rounded-md shadow-[0_10px_30px_-14px_rgba(0,0,0,0.35)] bg-white pointer-events-none"
              style={{ width, height: POSTER_H, transform: `scale(${scale})`, transformOrigin: 'top left' }} />
          </div>
        </div>
        {canEdit && (
          <div className="min-w-0" data-loyalty-poster-colours>
            <PosterSettings campaign={campaign} onUpdated={(updated) => onUpdateCampaign({ posterColor: updated.posterColor })}
              isPro={isPro} onUpgrade={onUpgrade} pageUrl={pageUrl} stampUrl={stampUrl} onDownloaded={onDownloaded} onChange={setLook} paper={paper} />
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-1 border-t notion-border">
        <div className="inline-flex bg-[#F1F1EF] rounded-lg p-1" role="group" aria-label={t('dash.sticker.language', { defaultValue: 'Language' })}>
          {(['en', 'de'] as const).map((l) => (
            <button key={l} type="button" className={seg(lang === l)} onClick={() => setLang(l)} aria-pressed={lang === l} data-loyalty-poster-lang={l}>
              {l === 'en' ? 'English' : 'Deutsch'}
            </button>
          ))}
        </div>
        <div className="inline-flex bg-[#F1F1EF] rounded-lg p-1" role="group" aria-label={t('dash.loyaltyPoster.paper', { defaultValue: 'Paper size' })}>
          {(['a4', 'letter'] as const).map((pp) => (
            <button key={pp} type="button" className={seg(paper === pp)} onClick={() => setPaper(pp)} aria-pressed={paper === pp} data-loyalty-poster-paper-btn={pp}>
              {pp === 'a4' ? 'A4' : t('dash.loyaltyPoster.letter', { defaultValue: 'US Letter' })}
            </button>
          ))}
        </div>
        {locations.length > 1 && (
          <label className="inline-flex items-center gap-2 text-sm">
            <MapPin className="w-4 h-4 text-gray-400" />
            <select value={loc?.id ?? ''} onChange={(e) => setLocId(e.target.value)} className="border notion-border rounded-lg px-2 py-1.5 bg-white text-sm" data-loyalty-poster-location>
              {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </label>
        )}
        <span className="flex-1" />
        <button type="button" className={btnDark} onClick={() => void download()} disabled={busy} data-loyalty-poster-download>
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}{t('dash.loyaltyPoster.download', { defaultValue: 'Download poster' })}
        </button>
      </div>
    </div>
  );
}
