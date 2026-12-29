import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Download, Loader2 } from 'lucide-react';
import type { Campaign, Location } from '../types';
import { pagePhotoUrl, type MyBusinessPage, type PublicBusinessPage } from '../lib/businessPage';
import { COUNTER_POSTER_DESIGNS, DEFAULT_COUNTER_POSTER, getCounterPosterColors, logMerchantActivity, saveCounterPosterColors, type CounterPosterColors, type CounterPosterDesign } from '../lib/db';
import { downloadNodePng } from '../services/posterImage';
import { EasyField, EasyMore, EasyPills, bigDark, bigInput, bigLine } from './easyUi';
import { AddPagePhoto } from './AddPagePhoto';
import { CounterPoster, COUNTER_POSTER_H, COUNTER_POSTER_W } from './CounterPoster';

/** Downloads at this pixel ratio, so they print sharp at full size. */
const PRINT_RATIO = 3;
/** The preview is shown at this width at most (the poster itself is A5). */
const PREVIEW_MAX = 300;
/** Width of the small pictures: two columns fit beside the poster on a phone. */
const THUMB_W = 46;
/** The designs with the shop's photo on them. */
const PHOTO_DESIGNS: CounterPosterDesign[] = ['page', 'reward', 'hello', 'snapshot'];

/**
 * The counter poster for the counter or window (Business page > QR code):
 * "Scan to see our page", the QR code and a phone showing the shop's own
 * Business page in its look. Live preview, A4 or US Letter (by the shop's
 * country, switchable), English or German, one per branch. Its QR code opens
 * the Business page (or the sign-up form when there is no page yet). Every
 * shop picks its design (saved at once); Pro shops pick each design's four
 * colours: background, circle, square and text.
 */
export function LoyaltyPosterCard({ campaign, country, locations, urlFor, page, own, onPageSaved, canEdit, isPro, onUpgrade, onDownloaded, initialLocationId, simple }: {
  campaign: Campaign;
  /** The shop's country: Canada prints on US Letter, everyone else on A4. */
  country: string | null;
  /** Active branches; with several, the owner picks which one. */
  locations: Location[];
  /** The link in the poster's QR code for a branch; undefined: the shop's sign-up link. */
  urlFor: (loc: Location | null) => string | undefined;
  /** The Business page as guests see it, shown in the poster's phone; null: none yet (a plain one is shown). */
  page: PublicBusinessPage | null;
  /** The shop's own page: its photo goes on the poster, and can be added right here. */
  own: MyBusinessPage | null;
  /** Left out for staff who may not change the page. */
  onPageSaved?: (p: MyBusinessPage) => void;
  /** False for staff who may not change settings: preview and download only. */
  canEdit: boolean;
  isPro: boolean;
  onUpgrade: () => void;
  onDownloaded: () => void;
  /** The branch picked first (default: the first one). */
  initialLocationId?: string | null;
  /** Just these designs as small pictures, and the download (the setup steps). */
  simple?: readonly CounterPosterDesign[];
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
    void getCounterPosterColors(campaign.id).then((c) => { if (live) { setSaved(c.colors); setDraft(c.colors); setDesign(simple && !simple.includes(c.design) ? simple[0] : c.design); setLoaded(true); } });
    return () => { live = false; };
  }, [campaign.id]); // eslint-disable-line react-hooks/exhaustive-deps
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
  const plain: PublicBusinessPage = {
    campaignId: campaign.id, merchantId: campaign.merchantId, slug: '', businessName: campaign.businessName,
    offerTitle: campaign.offerTitle || null, maxStamps: campaign.maxStamps || null, logoImage: campaign.logoImage ?? null,
    logoMode: campaign.logoMode ?? null, customIcon: campaign.customIcon || null, primaryColor: campaign.primaryColor || null,
    cardColor: null, cardTextColor: campaign.cardTextColor ?? null, about: null, links: {}, approved: true, available: true,
    selfServe: false, orderingOpen: false, locations: [], look: null, stories: [], wifi: null, feedbackOn: false, gameOn: false,
    enabled: true, coverImage: null, avatarImage: null,
  };
  const shown: PublicBusinessPage = { ...(page ?? plain), ...(own ? { coverImage: own.coverPath ? pagePhotoUrl(own.coverPath) : null } : {}) };
  const width = COUNTER_POSTER_W[paper];
  const previewMax = simple ? 190 : PREVIEW_MAX;

  const box = useRef<HTMLDivElement>(null);
  const poster = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(PREVIEW_MAX / COUNTER_POSTER_W.a4);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setScale(Math.min(previewMax, el.clientWidth) / width);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width, previewMax]);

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
  const posterProps = { name: campaign.businessName, page: shown, url, lang, paper };
  const label = 'mb-2 text-sm font-semibold';
  const downloadButton = (
    <button type="button" className={simple ? bigLine : bigDark} onClick={() => void download()} disabled={busy} data-loyalty-poster-download>
      {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}{t('dash.loyaltyPoster.download', { defaultValue: 'Download poster' })}
    </button>
  );

  return (
    <div className="space-y-4" data-loyalty-poster>
      <div className={`rounded-2xl bg-[#F1EFEC] p-3 sm:p-5 ${simple ? 'flex items-center justify-center gap-3' : ''}`} data-theme-keep>
        <div ref={box} className={`relative w-full ${simple ? '' : 'mx-auto'}`} style={{ maxWidth: previewMax, height: COUNTER_POSTER_H * scale }} data-loyalty-poster-paper={paper}>
          <div className="absolute left-0 top-0 rounded-md overflow-hidden shadow-[0_10px_30px_-14px_rgba(0,0,0,0.35)]" data-loyalty-poster-preview
            style={{ width, height: COUNTER_POSTER_H, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
            <CounterPoster ref={poster} {...posterProps} colors={isPro ? colors : DEFAULT_COUNTER_POSTER} design={design} />
          </div>
        </div>
        {simple && (
          <div className="grid shrink-0 grid-cols-2 gap-1.5" role="radiogroup" aria-label={t('dash.loyaltyPoster.design', { defaultValue: 'Design' })} data-pills="poster-design">
            {simple.map((d) => (
              <div key={d} className={`relative shrink-0 overflow-hidden rounded-md ring-2 ${design === d ? 'ring-green-600' : 'ring-[#E3E2DF]'}`} style={{ width: THUMB_W, height: COUNTER_POSTER_H * THUMB_W / width }}>
                <div className="absolute left-0 top-0" aria-hidden="true" inert style={{ transform: `scale(${THUMB_W / width})`, transformOrigin: 'top left' }}>
                  <CounterPoster {...posterProps} colors={isPro ? draft[d] : DEFAULT_COUNTER_POSTER} design={d} />
                </div>
                <button type="button" role="radio" aria-checked={design === d} aria-label={designNames[d]} onClick={() => pickDesign(d)} data-option={d} className="absolute inset-0 w-full" />
              </div>
            ))}
          </div>
        )}
      </div>
      {simple && downloadButton}
      {!simple && <>
      {own && onPageSaved && PHOTO_DESIGNS.includes(design) && <AddPagePhoto campaignId={campaign.id} page={own} onPageSaved={onPageSaved} />}
      <EasyPills value={design} onChange={pickDesign} label={t('dash.loyaltyPoster.design', { defaultValue: 'Design' })} testId="poster-design" options={COUNTER_POSTER_DESIGNS.map((d) => [d, designNames[d]])} />
      {locations.length > 1 && (
        <EasyField label={t('dash.qr.which', { defaultValue: 'For which branch?' })}>
          <select value={loc?.id ?? ''} onChange={(e) => setLocId(e.target.value)} className={bigInput} data-loyalty-poster-location>
            {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </EasyField>
      )}
      {downloadButton}
      {canEdit && isPro && (
        <EasyMore label={t('dash.qr.colours', { defaultValue: 'Change the colours' })} testId="poster-colours">
          <div className="grid grid-cols-2 gap-2.5">
            {swatches.map(([k, text]) => (
              <label key={k} className="flex items-center gap-3 rounded-2xl border border-[#E3E2DF] px-3 py-2.5 cursor-pointer text-sm font-medium" data-poster-colour={k}>
                <input type="color" value={colors[k]} onChange={(e) => pick(k, e.target.value)} className="w-8 h-8 rounded-lg border notion-border cursor-pointer p-0 bg-transparent shrink-0" />{text}
              </label>
            ))}
          </div>
          {saveError && <p className="text-sm text-red-600" role="alert">{t('dash.loyaltyPoster.saveError', { defaultValue: "Couldn't save your colours. Try again." })}</p>}
          <button type="button" className={bigLine} onClick={() => void saveColors()} disabled={!dirty || saving} data-poster-colours-save>
            {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : savedTick && !dirty && <Check className="w-5 h-5 text-green-600" />}{savedTick && !dirty ? t('dash.loyaltyPoster.saved', { defaultValue: 'Saved' }) : t('dash.easy.save', { defaultValue: 'Save' })}
          </button>
          <button type="button" className="w-full text-sm font-medium text-gray-600" onClick={() => setColors(DEFAULT_COUNTER_POSTER)} data-poster-colours-reset>{t('dash.loyaltyPoster.reset', { defaultValue: 'Stampfix colours' })}</button>
        </EasyMore>
      )}
      <EasyMore label={t('dash.qr.other', { defaultValue: 'Language and paper' })} testId="poster-paper">
        <div>
          <p className={label}>{t('dash.sticker.language', { defaultValue: 'Language' })}</p>
          <EasyPills value={lang} onChange={setLang} label={t('dash.sticker.language', { defaultValue: 'Language' })} options={[['en', 'English'], ['de', 'Deutsch']]} testId="poster-lang" />
        </div>
        <div>
          <p className={label}>{t('dash.loyaltyPoster.paper', { defaultValue: 'Paper size' })}</p>
          <EasyPills value={paper} onChange={setPaper} label={t('dash.loyaltyPoster.paper', { defaultValue: 'Paper size' })} options={[['a4', 'A4'], ['letter', t('dash.loyaltyPoster.letter', { defaultValue: 'US Letter' })]]} testId="poster-paper" />
        </div>
        {canEdit && !isPro && <button type="button" onClick={onUpgrade} className={bigLine}>{t('dash.loyaltyPoster.proTitle', { defaultValue: 'Poster colours are a Pro feature' })}</button>}
      </EasyMore>
      </>}
    </div>
  );
}
