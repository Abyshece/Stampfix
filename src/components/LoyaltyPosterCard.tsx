import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, Loader2, MapPin, Printer } from 'lucide-react';
import type { Campaign, Location } from '../types';
import type { PublicBusinessPage } from '../lib/businessPage';
import { downloadNodePng } from '../services/posterImage';
import { PosterSettings } from './PosterSettings';
import { CounterPoster, COUNTER_POSTER_H, COUNTER_POSTER_W } from './CounterPoster';

/** Downloads at this pixel ratio, so they print sharp at full size. */
const PRINT_RATIO = 3;
/** The preview is shown at this width at most (the poster itself is A5). */
const PREVIEW_MAX = 300;

const btnDark = 'inline-flex items-center justify-center gap-1.5 bg-[#37352F] text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-opacity-90 transition disabled:opacity-50';

/**
 * The counter poster for the counter or window (Business page > QR code):
 * "Scan to see our page", the QR code and a phone showing the shop's own
 * Business page in its look. Live preview, A4 or US Letter (by the shop's
 * country, switchable), English or German, one per branch. Its QR code opens
 * the Business page (or the sign-up form when there is no page yet). The
 * colour panel underneath is for the other print formats.
 */
export function LoyaltyPosterCard({ campaign, country, locations, urlFor, page, canEdit, isPro, onUpgrade, onUpdateCampaign, pageUrl, stampUrl, onDownloaded }: {
  campaign: Campaign;
  /** The shop's country: Canada prints on US Letter, everyone else on A4. */
  country: string | null;
  /** Active branches; with several, the owner picks which one. */
  locations: Location[];
  /** The link in the poster's QR code for a branch; undefined: the shop's sign-up link. */
  urlFor: (loc: Location | null) => string | undefined;
  /** The Business page as guests see it, shown in the poster's phone; null: none yet (a plain one is shown). */
  page: PublicBusinessPage | null;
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

  const loc = locations.find((l) => l.id === locId) ?? locations[0] ?? null;
  const joinUrl = () => {
    const params = new URLSearchParams({ campaign: campaign.id });
    if (loc?.id) params.set('location', loc.id);
    return `${window.location.origin}/?${params.toString()}`;
  };
  const url = urlFor(loc) ?? joinUrl();
  // No page yet: a plain page with the shop's name and card, so the phone still shows the shop.
  const shown: PublicBusinessPage = page ?? {
    campaignId: campaign.id, merchantId: campaign.merchantId, slug: '', businessName: campaign.businessName,
    offerTitle: campaign.offerTitle || null, maxStamps: campaign.maxStamps || null, logoImage: campaign.logoImage ?? null,
    logoMode: campaign.logoMode ?? null, customIcon: campaign.customIcon || null, primaryColor: campaign.primaryColor || null,
    cardColor: null, cardTextColor: campaign.cardTextColor ?? null, about: null, links: {}, approved: true, available: true,
    selfServe: false, orderingOpen: false, locations: [], look: null, stories: [], wifi: null, feedbackOn: false, gameOn: false,
    enabled: true, coverImage: null, avatarImage: null,
  };
  const width = COUNTER_POSTER_W[paper];

  const box = useRef<HTMLDivElement>(null);
  const poster = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(PREVIEW_MAX / COUNTER_POSTER_W.a4);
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
    if (!poster.current) return;
    setBusy(true);
    await downloadNodePng(poster.current, `stampfix-counter-poster-${paper}-${lang}.png`,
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
          <h3 className="font-semibold">{t('dash.loyaltyPoster.title', { defaultValue: 'Counter poster' })}</h3>
          <p className="text-sm text-gray-500 mt-0.5">{t('dash.loyaltyPoster.sub', { defaultValue: 'A poster for your counter or window, in A4 or US Letter. It shows your Business page, in your look, and guests scan the code to open it.' })}</p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-xl bg-[#F1EFEC] p-3 sm:p-5" data-theme-keep>
          <div ref={box} className="relative w-full mx-auto" style={{ maxWidth: PREVIEW_MAX, height: COUNTER_POSTER_H * scale }} data-loyalty-poster-paper={paper}>
            <div className="absolute left-0 top-0 rounded-md overflow-hidden shadow-[0_10px_30px_-14px_rgba(0,0,0,0.35)]" data-loyalty-poster-preview
              style={{ width, height: COUNTER_POSTER_H, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
              <CounterPoster ref={poster} name={campaign.businessName} page={shown} url={url} lang={lang} paper={paper} />
            </div>
          </div>
        </div>
        {canEdit && (
          <div className="min-w-0" data-loyalty-poster-colours>
            <PosterSettings campaign={campaign} onUpdated={(updated) => onUpdateCampaign({ posterColor: updated.posterColor })}
              isPro={isPro} onUpgrade={onUpgrade} pageUrl={pageUrl} stampUrl={stampUrl} onDownloaded={onDownloaded} paper={paper} />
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
