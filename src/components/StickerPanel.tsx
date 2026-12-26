import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, Loader2 } from 'lucide-react';
import type { Campaign, Location } from '../types';
import { pagePhotoUrl, type MyBusinessPage, type StickerItem } from '../lib/businessPage';
import {
  STICKER_W, STICKER_H, availableStickerItems, stickerItemsShown, stickerItemLabel, stickerLogoMode, buildStickerHtml, buildStampStickerHtml,
  downloadStickerPng, downloadStampStickerPng, downloadStickerLabelSheet, downloadStampStickerLabelSheet, prefetchStickerFonts,
} from '../services/tableSticker';
import { LabelSheetPicker } from './LabelSheetPicker';
import { StickerColourField, StickerBgField, StickerNameField, StickerNfcField, StickerSaveButton, stickerLabel, type StickerState } from './stickerShared';
import { EasyField, EasyMore, EasyPills, bigDark, bigInput, bigLine, pillCls } from './easyUi';

/**
 * Print my QR code > a sticker: the real sticker (the same HTML that prints)
 * and one Download button; its design and other paper sizes sit under "more".
 * Table sticker: opens the page. Stamp sticker (customers stamp themselves):
 * the counter stamp QR code. Both share one saved design (sticker).
 * Staff who may not change settings only see it and download it.
 */
export function StickerPanel({ kind, sticker, campaign, page, orderingEnabled, canEdit, locations, urlFor, onDownloaded }: {
  kind: 'table' | 'stamp';
  sticker: StickerState;
  campaign: Campaign;
  /** null: no page (the stamp sticker works without). */
  page: MyBusinessPage | null;
  orderingEnabled: boolean;
  canEdit: boolean;
  /** Active branches; one sticker per branch when there are several. */
  locations: Location[];
  urlFor: (loc: Location | null) => string;
  onDownloaded: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { design, loaded, error, set } = sticker;
  const [lang, setLang] = useState<'en' | 'de'>(i18n.language?.startsWith('de') ? 'de' : 'en');
  const [locId, setLocId] = useState<string | null>(locations[0]?.id ?? null);
  const [busy, setBusy] = useState<'one' | 'sheet' | null>(null);
  const table = kind === 'table';

  useEffect(() => { prefetchStickerFonts(); }, []);

  const logoUrl = page?.avatarPath ? pagePhotoUrl(page.avatarPath) : (campaign.logoImage || null);
  const available = useMemo(() => availableStickerItems({
    orderingOn: orderingEnabled, links: campaign.socialLinks ?? null, wifiSsid: page?.extras?.wifiSsid,
    feedbackOn: page?.extras?.feedbackOn ?? true, gameOn: page?.extras?.gameOn ?? true,
  }), [orderingEnabled, campaign.socialLinks, page?.extras]);
  const shown = stickerItemsShown(design.items, available);
  const loc = locations.find((l) => l.id === locId) ?? locations[0] ?? null;
  const base = { url: urlFor(loc), design, cardColor: campaign.primaryColor, businessName: campaign.businessName, lang };
  const tableInput = { ...base, icon: campaign.customIcon, logoUrl, items: shown };
  const html = useMemo(() => (table ? buildStickerHtml(tableInput) : buildStampStickerHtml(base)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [table, design, lang, loc?.id, logoUrl, available.join(), campaign.primaryColor, campaign.businessName, campaign.customIcon]);

  // The preview: the real sticker, scaled to the space.
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setScale(Math.min(1, el.clientWidth / STICKER_W));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const toggleItem = (k: StickerItem) => {
    if (shown.includes(k)) { if (shown.length > 1) set({ items: shown.filter((x) => x !== k) }); }
    else if (shown.length < 4) set({ items: [...shown, k] });
  };
  const download = async (what: 'one' | 'sheet') => {
    setBusy(what);
    // What gets printed is also what is kept for the next time.
    if (canEdit && loaded && sticker.dirty) await sticker.save();
    const failed = t('dash.sticker.pngError', { defaultValue: "Couldn't make the image. Please try again." });
    if (table) await downloadStickerPng(tableInput, what, failed); else await downloadStampStickerPng(base, what, failed);
    setBusy(null);
    onDownloaded();
  };

  return (
    <div className="space-y-4" data-sticker={kind}>
      <div className="rounded-2xl bg-[#F1EFEC] p-3 sm:p-5">
        <div ref={box} className="relative w-full mx-auto" style={{ maxWidth: STICKER_W, height: STICKER_H * scale }}>
          <iframe title={t('dash.sticker.preview', { defaultValue: 'Sticker preview' })} srcDoc={html} data-sticker-preview
            className="absolute left-0 top-0 border-0 rounded-[22px] shadow-[0_10px_30px_-14px_rgba(0,0,0,0.35)] bg-transparent pointer-events-none"
            style={{ width: STICKER_W, height: STICKER_H, transform: `scale(${scale})`, transformOrigin: 'top left' }} />
        </div>
      </div>
      {locations.length > 1 && (
        <EasyField label={t('dash.qr.which', { defaultValue: 'For which branch?' })}>
          <select value={loc?.id ?? ''} onChange={(e) => setLocId(e.target.value)} className={bigInput} data-sticker-location>
            {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </EasyField>
      )}
      <button type="button" className={bigDark} onClick={() => void download('one')} disabled={busy !== null} data-sticker-download="one">
        {busy === 'one' ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}{t('dash.sticker.downloadOne', { defaultValue: 'Download sticker' })}
      </button>
      <p className="text-sm leading-snug text-gray-600">{t('dash.qr.printHint', { defaultValue: 'Send the picture to a print shop, or print it yourself on sticker paper.' })}</p>
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}

      {canEdit && loaded && (
        <EasyMore label={t('dash.qr.change', { defaultValue: 'Change how it looks' })} testId="sticker-design">
          <StickerColourField state={sticker} cardColor={campaign.primaryColor} scope="sticker" />
          <StickerBgField state={sticker} scope="sticker" />
          {table && logoUrl && (
            <div>
              <p className={stickerLabel}>{t('dash.sticker.logo', { defaultValue: 'Logo' })}</p>
              <EasyPills value={stickerLogoMode(design, logoUrl)} onChange={(logo) => set({ logo })} label={t('dash.sticker.logo', { defaultValue: 'Logo' })} testId="sticker-logo"
                options={[['name', t('dash.sticker.logoName', { defaultValue: 'Name only' })], ['logo_name', t('dash.sticker.logoAndName', { defaultValue: 'Logo and name' })], ['logo', t('dash.sticker.logoOnly', { defaultValue: 'Logo only' })]]} />
            </div>
          )}
          <EasyField label={t('dash.sticker.nameLabel', { defaultValue: 'Name on the sticker' })}><StickerNameField state={sticker} placeholder={campaign.businessName} scope="sticker" /></EasyField>
          {table && (
            <div>
              <p className={stickerLabel}>{t('dash.sticker.items', { defaultValue: 'On the sticker (up to 4)' })}</p>
              <div className="flex flex-wrap gap-2">
                {available.map((k) => (
                  <button key={k} type="button" onClick={() => toggleItem(k)} aria-pressed={shown.includes(k)} data-sticker-item={k} disabled={!shown.includes(k) && shown.length >= 4} className={pillCls(shown.includes(k))}>
                    {stickerItemLabel(k, i18n.language?.startsWith('de') ? 'de' : 'en')}
                  </button>
                ))}
              </div>
            </div>
          )}
          <StickerNfcField state={sticker} scope="sticker" />
          <StickerSaveButton state={sticker} scope="sticker" />
        </EasyMore>
      )}
      <EasyMore label={t('dash.qr.other', { defaultValue: 'Language and paper' })} testId="sticker-paper">
        <div>
          <p className={stickerLabel}>{t('dash.sticker.language', { defaultValue: 'Language' })}</p>
          <EasyPills value={lang} onChange={setLang} label={t('dash.sticker.language', { defaultValue: 'Language' })} options={[['en', 'English'], ['de', 'Deutsch']]} testId="sticker-lang" />
        </div>
        <button type="button" className={bigLine} onClick={() => void download('sheet')} disabled={busy !== null} data-sticker-download="sheet">
          {busy === 'sheet' ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}{t('dash.sticker.downloadSheet', { defaultValue: 'A4 sheet (5 stickers)' })}
        </button>
        <LabelSheetPicker stickerW={STICKER_W / 5} stickerH={STICKER_H / 5} disabled={busy !== null}
          onDownload={async (layout, offset) => {
            const failed = t('dash.labelSheet.error', { defaultValue: "Couldn't make the sheet. Please try again." });
            if (table) await downloadStickerLabelSheet(tableInput, layout, offset, failed); else await downloadStampStickerLabelSheet(base, layout, offset, failed);
            onDownloaded();
          }} />
      </EasyMore>
    </div>
  );
}
