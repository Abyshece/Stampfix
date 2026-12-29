import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import QRCode from 'react-qr-code';
import { Check, Copy, ExternalLink, Loader2, Printer, QrCode, Stamp, UtensilsCrossed } from 'lucide-react';
import type { Campaign, Location } from '../types';
import type { OnboardingState } from '../lib/db';
import { businessPageUrl, type MyBusinessPage, type PublicBusinessPage } from '../lib/businessPage';
import { LoyaltyPosterCard } from './LoyaltyPosterCard';
import { StickerPanel } from './StickerPanel';
import { useStickerDesign } from './stickerShared';
import { BackLink, EasyField, EasyLink, EasyList, EasyMore, EasyTitle, bigDark, bigInput, bigLine } from './easyUi';

// Print my QR code: pick what to print (sticker or poster), see it, download it.
// The code itself, its link and the links from before are below.

function CopyLink({ url, label, testId }: { url: string; label: string; testId: string }) {
  const { t } = useTranslation();
  const [done, setDone] = useState(false);
  return (
    <button type="button" className={bigLine} data-copy={testId}
      onClick={() => { void navigator.clipboard?.writeText(url).then(() => { setDone(true); window.setTimeout(() => setDone(false), 1800); }).catch(() => { /* the link can be opened instead */ }); }}>
      {done ? <Check className="w-5 h-5 text-green-600" /> : <Copy className="w-5 h-5" />}{done ? t('dash.qr.copied', { defaultValue: 'Copied' }) : label}
    </button>
  );
}

export function PrintPanel({ campaign, page, onPageSaved, preview, locations, country, canEdit, isPro, orderingEnabled, on, hasSwitch, switching, onTurnOn, onUpgrade,
  joinUrlForLocation, stampUrlForLocation, onboarding, onMarkOnboardingStep, onOpenTableCodes, back, onBack }: {
  campaign: Campaign;
  /** null: the page couldn't be loaded; then the codes open the sign-up. */
  page: MyBusinessPage | null;
  onPageSaved: (p: MyBusinessPage) => void;
  /** The page as customers see it, for the poster's phone. */
  preview: PublicBusinessPage | null;
  /** Active branches. */
  locations: Location[];
  country: string | null; canEdit: boolean; isPro: boolean; orderingEnabled: boolean;
  on: boolean; hasSwitch: boolean; switching: boolean; onTurnOn: () => void; onUpgrade: () => void;
  joinUrlForLocation: (id: string | null) => string; stampUrlForLocation: (id: string | null) => string;
  onboarding: OnboardingState; onMarkOnboardingStep: (patch: Partial<OnboardingState>) => unknown;
  /** Opens the codes for each table (not for staff who can't see the menu). */
  onOpenTableCodes?: () => void;
  back: string; onBack: () => void;
}) {
  const { t } = useTranslation();
  const [view, setView] = useState<'home' | 'table' | 'poster' | 'stamp'>('home');
  const [locId, setLocId] = useState(locations[0]?.id ?? null);
  const multi = locations.length > 1;
  const selfServe = campaign.stampingMode === 'self_serve';
  // The table sticker opens the page, so it needs the page to be on.
  const tableOn = !!page && on;
  const sticker = useStickerDesign(campaign.id, tableOn || selfServe);
  const urlFor = (id: string | null) => (page ? businessPageUrl(page.slug, { locationId: multi ? id : null }) : joinUrlForLocation(id));
  const printed = () => { if (!onboarding.page_qr_downloaded) void onMarkOnboardingStep({ page_qr_downloaded: true }); };
  const go = (v: typeof view) => { setView(v); window.scrollTo(0, 0); };

  const title = t('dash.easy.qr', { defaultValue: 'Print my QR code' });
  const names = {
    table: t('dash.qr.table', { defaultValue: 'Sticker for the tables' }),
    poster: t('dash.qr.poster', { defaultValue: 'Poster' }),
    stamp: t('dash.qr.stamp', { defaultValue: 'Stamp sticker' }),
  };

  if (view !== 'home') return (
    <div className="max-w-xl" data-print={view}>
      <BackLink label={title} onClick={() => go('home')} />
      <EasyTitle>{names[view]}</EasyTitle>
      {view === 'poster' ? (
        <LoyaltyPosterCard campaign={campaign} country={country} locations={locations} canEdit={canEdit} isPro={isPro} onUpgrade={onUpgrade}
          urlFor={(loc) => (page ? urlFor(loc?.id ?? null) : undefined)} page={preview} own={page} onPageSaved={canEdit ? onPageSaved : undefined}
          onDownloaded={() => { printed(); if (!onboarding.poster_downloaded) void onMarkOnboardingStep({ poster_downloaded: true }); }} />
      ) : (
        <StickerPanel key={view} kind={view} sticker={sticker} campaign={campaign} page={page} orderingEnabled={orderingEnabled} canEdit={canEdit} locations={multi ? locations : view === 'stamp' ? locations.slice(0, 1) : []}
          urlFor={(loc) => (view === 'stamp' ? stampUrlForLocation(loc?.id ?? null) : urlFor(loc?.id ?? null))} onDownloaded={view === 'table' ? printed : () => {}} />
      )}
    </div>
  );

  const url = urlFor(locId);
  return (
    <div className="max-w-xl" data-print="home">
      <BackLink label={back} onClick={onBack} />
      <EasyTitle>{title}</EasyTitle>
      <div className="space-y-6">
        {page && hasSwitch && !on && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-amber-900" data-share-status="off">
            <p className="text-[15px] font-semibold">{t('dash.easy.pageOff', { defaultValue: 'My page is off' })}</p>
            <p className="mt-1 text-sm leading-snug">{t('dash.easy.pageOffHint', { defaultValue: 'Customers who scan your QR code only see the sign-up for your stamp card.' })}</p>
            {canEdit && <button type="button" className={`${bigDark} mt-3`} onClick={onTurnOn} disabled={switching} data-share-turn-on>{switching && <Loader2 className="w-5 h-5 animate-spin" />}{t('dash.page.turnOn', { defaultValue: 'Switch my page on' })}</button>}
          </div>
        )}
        <EasyList>
          {tableOn && <EasyLink icon={QrCode} tint="#2563EB" label={names.table} text={t('dash.qr.tableText', { defaultValue: 'Small, for tables and the counter' })} onClick={() => go('table')} testId="print-table" />}
          <EasyLink icon={Printer} tint="#DB2777" label={names.poster} text={t('dash.qr.posterText', { defaultValue: 'Big, for the door or the wall' })} onClick={() => go('poster')} testId="print-poster" />
          {selfServe && <EasyLink icon={Stamp} tint="#16A34A" label={names.stamp} text={t('dash.qr.stampText', { defaultValue: 'Customers scan it to get their stamp' })} onClick={() => go('stamp')} testId="print-stamp" />}
          {orderingEnabled && onOpenTableCodes && <EasyLink icon={UtensilsCrossed} tint="#EA580C" label={t('dash.qr.each', { defaultValue: 'One code for each table' })} text={t('dash.qr.eachText', { defaultValue: 'The order then shows the table number' })} onClick={onOpenTableCodes} testId="print-tables" />}
        </EasyList>

        <div>
          <h2 className="mb-2.5 text-[15px] font-semibold">{t('dash.qr.mine', { defaultValue: 'My QR code' })}</h2>
          <div className="rounded-2xl border notion-border bg-white p-4 space-y-3" data-page-qr={locId ?? 'shop'}>
            {multi && (
              <EasyField label={t('dash.qr.which', { defaultValue: 'For which branch?' })}>
                <select className={bigInput} value={locId ?? ''} onChange={(e) => setLocId(e.target.value)}>{locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
              </EasyField>
            )}
            <div className="mx-auto w-fit rounded-xl bg-white p-3" data-theme-keep><QRCode value={url} size={148} data-qr-value={url} /></div>
            <div className="grid grid-cols-2 gap-3">
              <CopyLink url={url} testId="page" label={t('dash.page.copyLink', { defaultValue: 'Copy link' })} />
              <a href={url} target="_blank" rel="noopener noreferrer" className={bigLine}><ExternalLink className="w-5 h-5" />{t('dash.page.open', { defaultValue: 'Open' })}</a>
            </div>
          </div>
        </div>

        {page && (
          <EasyMore label={t('dash.qr.old', { defaultValue: 'Other links' })} testId="older-links">
            <p className="text-sm leading-snug text-gray-600">{t('dash.qr.oldText', { defaultValue: 'Codes you printed before keep working.' })}</p>
            <CopyLink url={joinUrlForLocation(locId)} testId="join" label={t('dash.qr.copyJoin', { defaultValue: 'Copy sign-up link' })} />
            {selfServe && <CopyLink url={stampUrlForLocation(locId)} testId="stamp" label={t('dash.page.copyStampLink', { defaultValue: 'Copy stamp link' })} />}
          </EasyMore>
        )}
      </div>
    </div>
  );
}
