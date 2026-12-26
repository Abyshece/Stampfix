import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import QRCode from 'react-qr-code';
import { Download, Loader2, MapPin, Pencil, QrCode, X } from 'lucide-react';
import type { Campaign, Location } from '../types';
import { businessPageUrl, pageIsOn, pagePhotoUrl, type MyBusinessPage } from '../lib/businessPage';
import { STICKER_W, STICKER_H, availableStickerItems, stickerItemsShown, buildStickerHtml, downloadStickerPng, downloadStickerLabelSheet, prefetchStickerFonts } from '../services/tableSticker';
import { LabelSheetPicker } from './LabelSheetPicker';
import { downloadTableQrPng } from '../services/posterImage';
import { useStickerDesign } from './stickerShared';

const btnDark = 'inline-flex items-center justify-center gap-1.5 bg-[#37352F] text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-opacity-90 transition disabled:opacity-50';
const btnLight = 'inline-flex items-center justify-center gap-1.5 bg-white border notion-border text-[#37352F] px-3.5 py-2.5 rounded-lg text-sm font-medium hover:bg-[#F7F7F5] transition disabled:opacity-50';
const seg = (on: boolean) => `px-3 py-1.5 rounded-md text-sm font-medium transition ${on ? 'bg-white shadow-sm text-[#37352F]' : 'text-gray-500 hover:text-[#37352F]'}`;

/**
 * "Table QR" on the scanner page: the print-ready table sticker for the
 * Business page in two taps, with the design saved in Business page > QR code.
 * The scanner page is where owners and staff land every day, on the till
 * device, so a lost or worn sticker can be reprinted without a hunt.
 * With the page off (or not loaded) it falls back to the plain table QR image.
 */
export function QuickTableQr({ campaign, page, orderingEnabled, locations, locationId, joinUrlFor, onEditDesign, onDownloaded }: {
  campaign: Campaign;
  page: MyBusinessPage | null;
  orderingEnabled: boolean;
  /** Active branches; the code follows the branch picked on the scanner page. */
  locations: Location[];
  locationId: string | null;
  /** The sign-up link, used only when the page couldn't load. */
  joinUrlFor: (locationId: string | null) => string;
  /** Opens Business page > QR code (left out for staff who can't see it). */
  onEditDesign?: () => void;
  onDownloaded: () => void;
}) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<'en' | 'de'>(i18n.language?.startsWith('de') ? 'de' : 'en');
  const [busy, setBusy] = useState<'one' | 'sheet' | 'plain' | null>(null);
  const sticker = useStickerDesign(campaign.id, open);

  useEffect(() => {
    if (!open) return;
    prefetchStickerFonts();
    setLang(i18n.language?.startsWith('de') ? 'de' : 'en');
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [open, i18n.language]);

  const multi = locations.length > 1;
  const loc = locations.find((l) => l.id === locationId) ?? locations[0] ?? null;
  const url = page
    ? businessPageUrl(page.slug, { locationId: multi ? loc?.id ?? null : null })
    : joinUrlFor(loc?.id ?? null);
  // Same rule as Business page > QR code: the sticker is for a page that is on.
  const stickerOn = !!page && pageIsOn(page);

  const logoUrl = page?.avatarPath ? pagePhotoUrl(page.avatarPath) : (campaign.logoImage || null);
  const items = useMemo(() => stickerItemsShown(sticker.design.items, availableStickerItems({
    orderingOn: orderingEnabled, links: campaign.socialLinks ?? null, wifiSsid: page?.extras?.wifiSsid,
    feedbackOn: page?.extras?.feedbackOn ?? true, gameOn: page?.extras?.gameOn ?? true,
  })), [sticker.design.items, orderingEnabled, campaign.socialLinks, page?.extras]);
  const input = {
    url, design: sticker.design, cardColor: campaign.primaryColor, businessName: campaign.businessName,
    icon: campaign.customIcon, logoUrl, items, lang,
  };
  const html = useMemo(() => (stickerOn && sticker.loaded ? buildStickerHtml(input) : ''),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stickerOn, sticker.loaded, sticker.design, lang, url, logoUrl, items.join(), campaign.primaryColor, campaign.businessName, campaign.customIcon]);

  // The preview: the real sticker, scaled to the space.
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setScale(Math.min(1, el.clientWidth / STICKER_W));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [open, html]);

  const download = async (kind: 'one' | 'sheet' | 'plain') => {
    setBusy(kind);
    if (kind === 'plain') await downloadTableQrPng(campaign, campaign.posterColor, url);
    else await downloadStickerPng(input, kind, t('dash.sticker.pngError', { defaultValue: "Couldn't make the image. Please try again." }));
    setBusy(null);
    onDownloaded();
  };

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} data-quick-qr
        className="flex-auto md:flex-none inline-flex items-center justify-center gap-1 md:gap-1.5 rounded-md bg-[#37352F] text-white px-2 md:px-3 py-2 min-h-[40px] md:min-h-0 text-sm font-semibold shadow-sm hover:bg-opacity-90 transition active:scale-95 touch-manipulation whitespace-nowrap">
        <QrCode className="w-4 h-4 shrink-0 max-[359px]:hidden" />{t('dash.quickQr.button', { defaultValue: 'Table QR' })}
      </button>

      {open && (
        <div className="fixed inset-0 z-[70] bg-black/40 flex items-end md:items-center justify-center md:p-4" onClick={() => setOpen(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="quick-qr-title" data-quick-qr-dialog onClick={(e) => e.stopPropagation()}
            className="bg-white w-full md:max-w-xl rounded-t-2xl md:rounded-2xl shadow-xl p-5 md:p-6 space-y-4 max-h-[92vh] overflow-y-auto pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <div className="flex items-start gap-3">
              <div className="flex-1 min-w-0">
                <h2 id="quick-qr-title" className="font-serif-display text-xl font-semibold">{t('dash.quickQr.title', { defaultValue: 'QR code for your tables' })}</h2>
                <p className="text-sm text-gray-500 mt-0.5">{stickerOn
                  ? t('dash.quickQr.sub', { defaultValue: 'Guests scan it to open your page: stamp card, menu and links. Print-ready, in the design from your Business page.' })
                  : page
                    ? t('dash.quickQr.subOff', { defaultValue: 'Your page is off, so for now this code takes guests to sign-up. Switch your page on and the same code opens your page. No need to print again.' })
                    : t('dash.quickQr.subJoin', { defaultValue: 'Guests scan it to get your stamp card.' })}</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="p-1.5 -m-1 rounded-md text-gray-400 hover:text-[#37352F] hover:bg-[#F7F7F5]" aria-label={t('dash.quickQr.close', { defaultValue: 'Close' })} data-quick-qr-close>
                <X className="w-5 h-5" />
              </button>
            </div>

            {multi && loc && (
              <p className="inline-flex items-center gap-1 text-xs font-medium text-gray-500" data-quick-qr-location>
                <MapPin className="w-3.5 h-3.5" />{loc.name}
              </p>
            )}

            {/* Preview */}
            <div className="rounded-xl bg-[#F1EFEC] p-3 sm:p-4">
              {stickerOn ? (
                <div ref={box} className="relative w-full mx-auto" style={{ maxWidth: STICKER_W, height: STICKER_H * scale }}>
                  {html ? (
                    <iframe title={t('dash.sticker.preview', { defaultValue: 'Sticker preview' })} srcDoc={html} data-quick-qr-preview
                      className="absolute left-0 top-0 border-0 rounded-[22px] shadow-[0_10px_30px_-14px_rgba(0,0,0,0.35)] bg-transparent pointer-events-none"
                      style={{ width: STICKER_W, height: STICKER_H, transform: `scale(${scale})`, transformOrigin: 'top left' }} />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center"><Loader2 className="w-5 h-5 animate-spin text-gray-400" /></div>
                  )}
                </div>
              ) : (
                <div className="mx-auto w-fit p-3 bg-white rounded-xl" data-quick-qr-plain>
                  <QRCode value={url} size={148} data-qr-value={url} />
                </div>
              )}
            </div>

            {stickerOn && (
              <div className="inline-flex bg-[#F1F1EF] rounded-lg p-1" role="group" aria-label={t('dash.sticker.language', { defaultValue: 'Language' })}>
                {(['en', 'de'] as const).map((l) => (
                  <button key={l} type="button" className={seg(lang === l)} onClick={() => setLang(l)} aria-pressed={lang === l} data-quick-qr-lang={l}>
                    {l === 'en' ? 'English' : 'Deutsch'}
                  </button>
                ))}
              </div>
            )}

            <div className="grid gap-2 sm:grid-cols-2">
              {stickerOn ? <>
                <button type="button" className={btnDark} onClick={() => void download('one')} disabled={busy !== null || !sticker.loaded} data-quick-qr-download="one">
                  {busy === 'one' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}{t('dash.sticker.downloadOne', { defaultValue: 'Download sticker' })}
                </button>
                <button type="button" className={btnLight} onClick={() => void download('sheet')} disabled={busy !== null || !sticker.loaded} data-quick-qr-download="sheet">
                  {busy === 'sheet' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}{t('dash.sticker.downloadSheet', { defaultValue: 'A4 sheet (5 stickers)' })}
                </button>
              </> : (
                <button type="button" className={`${btnDark} sm:col-span-2`} onClick={() => void download('plain')} disabled={busy !== null} data-quick-qr-download="plain">
                  {busy === 'plain' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}{t('dash.quickQr.downloadPlain', { defaultValue: 'Download table QR (PNG)' })}
                </button>
              )}
            </div>

            {stickerOn && (
              <LabelSheetPicker stickerW={STICKER_W / 5} stickerH={STICKER_H / 5} disabled={busy !== null || !sticker.loaded}
                onDownload={async (layout, offset) => { await downloadStickerLabelSheet(input, layout, offset, t('dash.labelSheet.error', { defaultValue: "Couldn't make the sheet. Please try again." })); onDownloaded(); }} />
            )}
            {stickerOn && <p className="text-xs text-gray-400">{t('dash.sticker.printHint', { defaultValue: 'PNG in print quality. Send the sticker to a print shop, or print the A4 sheet on sticker paper at 100% and cut along the lines.' })}</p>}
            {stickerOn && orderingEnabled && (
              <p className="text-xs text-gray-500" data-quick-qr-ordering>{t('dash.quickQr.orderingNote', { defaultValue: 'Taking orders at the table? The numbered table codes are in Business page > Menu.' })}</p>
            )}

            {onEditDesign && (
              <button type="button" onClick={() => { setOpen(false); onEditDesign(); }} data-quick-qr-edit
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#37352F] underline underline-offset-2">
                <Pencil className="w-3.5 h-3.5" />{stickerOn
                  ? t('dash.quickQr.editDesign', { defaultValue: 'Change the design' })
                  : t('dash.quickQr.openPage', { defaultValue: 'Open Business page' })}
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
