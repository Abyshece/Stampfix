import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Download, Loader2, MapPin, Printer, RotateCcw } from 'lucide-react';
import type { Campaign, Location } from '../types';
import type { PublicBusinessPage } from '../lib/businessPage';
import { COUNTER_POSTER_DESIGNS, DEFAULT_COUNTER_POSTER, getCounterPosterColors, logMerchantActivity, saveCounterPosterColors, type CounterPosterColors, type CounterPosterDesign } from '../lib/db';
import { downloadNodePng } from '../services/posterImage';
import { ProLockOverlay } from './ProLockOverlay';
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
 * the Business page (or the sign-up form when there is no page yet). Every
 * shop picks its design (saved at once); Pro shops pick each design's four
 * colours: background, circle, square and text.
 */
export function LoyaltyPosterCard({ campaign, country, locations, urlFor, page, canEdit, isPro, onUpgrade, onDownloaded, initialLocationId, bare }: {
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
  onDownloaded: () => void;
  /** The branch picked first (default: the first one). */
  initialLocationId?: string | null;
  /** No frame or title: shown inside the scanner page's quick poster dialog. */
  bare?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const [lang, setLang] = useState<'en' | 'de'>(i18n.language?.startsWith('de') ? 'de' : 'en');
  const [paper, setPaper] = useState<'a4' | 'letter'>(country === 'CA' ? 'letter' : 'a4');
  const [locId, setLocId] = useState<string | null>(initialLocationId ?? locations[0]?.id ?? null);
  const [busy, setBusy] = useState(false);
  // Each design keeps its own colours: as saved, and as being picked.
  const allDefault = Object.fromEntries(COUNTER_POSTER_DESIGNS.map((d) => [d, DEFAULT_COUNTER_POSTER])) as Record<CounterPosterDesign, CounterPosterColors>;
  const [saved, setSaved] = useState(allDefault);
  const [draft, setDraft] = useState(allDefault);
  const [saving, setSaving] = useState(false);
  const [savedTick, setSavedTick] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [design, setDesign] = useState<CounterPosterDesign>('page');
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let live = true;
    void getCounterPosterColors(campaign.id).then((c) => { if (live) { setSaved(c.colors); setDraft(c.colors); setDesign(c.design); setLoaded(true); } });
    return () => { live = false; };
  }, [campaign.id]);
  // A new design is kept for the next time (with the saved colours, not the ones being picked).
  const pickDesign = (d: CounterPosterDesign) => {
    setDesign(d); setSavedTick(false); setSaveError(false);
    if (canEdit && loaded) void saveCounterPosterColors(campaign.id, { colors: saved, design: d });
  };
  const colors = draft[design];
  const dirty = (Object.keys(colors) as (keyof CounterPosterColors)[]).some((k) => colors[k] !== saved[design][k]);
  const setColors = (c: CounterPosterColors) => { setDraft((all) => ({ ...all, [design]: c })); setSavedTick(false); setSaveError(false); };
  const pick = (k: keyof CounterPosterColors, v: string) => setColors({ ...colors, [k]: v.toUpperCase() });
  const saveColors = async () => {
    setSaving(true); setSaveError(false);
    const next = { ...saved, [design]: colors };
    const ok = await saveCounterPosterColors(campaign.id, { colors: next, design });
    setSaving(false);
    if (ok) { setSaved(next); setSavedTick(true); } else setSaveError(true);
  };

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
    logMerchantActivity('poster_downloaded', { size: 'counter' });
  };
  const swatches: [keyof CounterPosterColors, string][] = [
    ['bg', t('dash.loyaltyPoster.cBg', { defaultValue: 'Background' })],
    ['circle', t('dash.loyaltyPoster.cCircle', { defaultValue: 'Circle' })],
    ['square', t('dash.loyaltyPoster.cSquare', { defaultValue: 'Square' })],
    ['text', t('dash.loyaltyPoster.cText', { defaultValue: 'Text' })],
  ];
  const designNames: Record<CounterPosterDesign, string> = {
    page: t('dash.loyaltyPoster.dPage', { defaultValue: 'Our page' }),
    reward: t('dash.loyaltyPoster.dReward', { defaultValue: 'Free reward' }),
    ticket: t('dash.loyaltyPoster.dTicket', { defaultValue: 'Ticket' }),
    badge: t('dash.loyaltyPoster.dBadge', { defaultValue: 'Badge' }),
    hello: t('dash.loyaltyPoster.dHello', { defaultValue: 'Say hi' }),
    snapshot: t('dash.loyaltyPoster.dSnapshot', { defaultValue: 'Photo' }),
  };
  const seg = (on: boolean) => `px-3 py-1.5 rounded-md text-sm font-medium transition ${on ? 'bg-white shadow-sm text-[#37352F]' : 'text-gray-500 hover:text-[#37352F]'}`;

  return (
    <div className={bare ? 'space-y-4' : 'rounded-xl border notion-border p-4 sm:p-5 space-y-4'} data-loyalty-poster>
      {!bare && <div className="flex items-start gap-2">
        <Printer className="w-5 h-5 mt-0.5 shrink-0" />
        <div>
          <h3 className="font-semibold">{t('dash.loyaltyPoster.title', { defaultValue: 'Counter poster' })}</h3>
          <p className="text-sm text-gray-500 mt-0.5">{t('dash.loyaltyPoster.sub', { defaultValue: 'A poster for your counter or window, in A4 or US Letter. It shows your Business page, in your look, and guests scan the code to open it.' })}</p>
        </div>
      </div>}

      <div className="space-y-4">
        <div className="rounded-xl bg-[#F1EFEC] p-3 sm:p-5" data-theme-keep>
          <div ref={box} className="relative w-full mx-auto" style={{ maxWidth: PREVIEW_MAX, height: COUNTER_POSTER_H * scale }} data-loyalty-poster-paper={paper}>
            <div className="absolute left-0 top-0 rounded-md overflow-hidden shadow-[0_10px_30px_-14px_rgba(0,0,0,0.35)]" data-loyalty-poster-preview
              style={{ width, height: COUNTER_POSTER_H, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
              <CounterPoster ref={poster} name={campaign.businessName} page={shown} url={url} lang={lang} paper={paper} colors={isPro ? colors : DEFAULT_COUNTER_POSTER} design={design} />
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('dash.loyaltyPoster.design', { defaultValue: 'Design' })} data-loyalty-poster-designs>
          {COUNTER_POSTER_DESIGNS.map((d) => (
            <button key={d} type="button" onClick={() => pickDesign(d)} aria-pressed={design === d} data-loyalty-poster-design={d}
              className={`px-3 py-1.5 rounded-full text-sm font-medium border transition ${design === d ? 'bg-[#37352F] text-white border-[#37352F]' : 'bg-white notion-border text-[#37352F] hover:bg-[#F7F7F5]'}`}>
              {designNames[d]}
            </button>
          ))}
        </div>
        {canEdit && (
          <ProLockOverlay locked={!isPro} title={t('dash.loyaltyPoster.proTitle', { defaultValue: 'Poster colours are a Pro feature' })} onUpgrade={onUpgrade}>
            <div className="space-y-3" data-loyalty-poster-colours>
              <div className="grid grid-cols-[repeat(auto-fit,minmax(135px,1fr))] gap-2">
                {swatches.map(([k, label]) => (
                  <label key={k} className="flex items-center gap-2 rounded-lg border notion-border px-2.5 py-2 cursor-pointer hover:bg-[#F7F7F5]" data-poster-colour={k}>
                    <input type="color" value={colors[k]} onChange={(e) => pick(k, e.target.value)}
                      className="w-8 h-8 rounded-md border notion-border cursor-pointer p-0 bg-transparent shrink-0" />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium">{label}</span>
                      <span className="block text-[11px] text-gray-400 font-mono">{colors[k]}</span>
                    </span>
                  </label>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-[#37352F] px-1 py-2"
                  onClick={() => setColors(DEFAULT_COUNTER_POSTER)} data-poster-colours-reset>
                  <RotateCcw className="w-3.5 h-3.5" />{t('dash.loyaltyPoster.reset', { defaultValue: 'Stampfix colours' })}
                </button>
                <span className="flex-1" />
                {saveError && <span className="text-xs text-red-600" role="alert">{t('dash.loyaltyPoster.saveError', { defaultValue: "Couldn't save your colours. Try again." })}</span>}
                {savedTick && !dirty && <span className="inline-flex items-center gap-1 text-xs text-green-700"><Check className="w-3.5 h-3.5" />{t('dash.loyaltyPoster.saved', { defaultValue: 'Saved' })}</span>}
                <button type="button" className={btnDark} onClick={() => void saveColors()} disabled={!dirty || saving} data-poster-colours-save>
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}{t('dash.loyaltyPoster.save', { defaultValue: 'Save colours' })}
                </button>
              </div>
            </div>
          </ProLockOverlay>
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
        <button type="button" className={`${btnDark} w-full sm:w-auto`} onClick={() => void download()} disabled={busy} data-loyalty-poster-download>
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}{t('dash.loyaltyPoster.download', { defaultValue: 'Download poster' })}
        </button>
      </div>
    </div>
  );
}
