import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pencil, Printer, X } from 'lucide-react';
import type { Campaign, Location } from '../types';
import { businessPageUrl, getPublicBusinessPage, type MyBusinessPage, type PublicBusinessPage } from '../lib/businessPage';
import { LoyaltyPosterCard } from './LoyaltyPosterCard';

/**
 * "Poster" on the scanner page, beside "Table QR": the counter poster from
 * Business page > QR code in two taps, with its saved colours. It is the same
 * poster card (same preview and download), without the colour pickers.
 */
export function QuickCounterPoster({ campaign, page, onPageSaved, country, isPro, locations, locationId, onEditDesign, onDownloaded }: {
  campaign: Campaign;
  page: MyBusinessPage | null;
  /** Left out for staff who may not change the page. */
  onPageSaved?: (p: MyBusinessPage) => void;
  country: string | null;
  isPro: boolean;
  /** Active branches; the poster starts on the branch picked on the scanner page. */
  locations: Location[];
  locationId: string | null;
  /** Opens Business page > QR code (left out for staff who can't see it). */
  onEditDesign?: () => void;
  onDownloaded: () => void;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  // The page as guests see it, for the phone on the poster.
  const [shown, setShown] = useState<PublicBusinessPage | null>(null);

  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [open]);

  useEffect(() => {
    if (!open || !page?.slug) return;
    let live = true;
    getPublicBusinessPage(page.slug).then((p) => { if (live) setShown(p); }).catch(() => { /* a plain page is shown */ });
    return () => { live = false; };
  }, [open, page?.slug]);

  const multi = locations.length > 1;

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} data-quick-poster
        className="flex-auto md:flex-none inline-flex items-center justify-center gap-1 md:gap-1.5 rounded-md bg-white border notion-border text-[#37352F] px-2 md:px-3 py-2 min-h-[40px] md:min-h-0 text-sm font-semibold shadow-sm hover:bg-[#F7F7F5] transition active:scale-95 touch-manipulation whitespace-nowrap">
        <Printer className="w-4 h-4 shrink-0 max-[359px]:hidden" />{t('dash.quickPoster.button', { defaultValue: 'Poster' })}
      </button>

      {open && (
        <div className="fixed inset-0 z-[70] bg-black/40 flex items-end md:items-center justify-center md:p-4" onClick={() => setOpen(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="quick-poster-title" data-quick-poster-dialog onClick={(e) => e.stopPropagation()}
            className="bg-white w-full md:max-w-xl rounded-t-2xl md:rounded-2xl shadow-xl p-5 md:p-6 space-y-4 max-h-[92vh] overflow-y-auto pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <div className="flex items-start gap-3">
              <div className="flex-1 min-w-0">
                <h2 id="quick-poster-title" className="font-serif-display text-xl font-semibold">{t('dash.qr.poster', { defaultValue: 'Poster' })}</h2>
                <p className="text-sm text-gray-500 mt-0.5">{t('dash.qr.posterText', { defaultValue: 'Big, for the door or the wall' })}</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="p-1.5 -m-1 rounded-md text-gray-400 hover:text-[#37352F] hover:bg-[#F7F7F5]" aria-label={t('dash.quickQr.close', { defaultValue: 'Close' })} data-quick-poster-close>
                <X className="w-5 h-5" />
              </button>
            </div>

            <LoyaltyPosterCard campaign={campaign} country={country} locations={locations} initialLocationId={locationId}
              canEdit={false} isPro={isPro} onUpgrade={() => {}} page={shown} own={page} onPageSaved={onPageSaved} onDownloaded={onDownloaded}
              urlFor={(loc) => (page ? businessPageUrl(page.slug, { locationId: multi ? loc?.id ?? null : null }) : undefined)} />

            {onEditDesign && (
              <button type="button" onClick={() => { setOpen(false); onEditDesign(); }} data-quick-poster-edit
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#37352F] underline underline-offset-2">
                <Pencil className="w-3.5 h-3.5" />{t('dash.quickPoster.editColours', { defaultValue: 'Change the colours' })}
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
