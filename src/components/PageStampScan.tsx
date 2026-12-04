import { lazy, Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Camera, Loader2, Stamp } from 'lucide-react';
import { Sheet } from './PageExtras';

// The camera code loads only when a guest starts scanning.
const QRScanner = lazy(() => import('./QRScanner').then((m) => ({ default: m.QRScanner })));

type Accent = { bg: string; ink: string };

/**
 * "Collect a stamp" on the Business page: the guest asks the staff for the
 * shop's stamp QR (the printed stamp sticker) and scans it here. Only this
 * shop's stamp QR is accepted; it opens the same stamp screen as scanning
 * it with the phone's camera app, with the same checks (at the shop, one
 * stamp a day).
 */
export function PageStampScan({ campaignId, businessName, accent, preview, stampUrl, onClose }: {
  campaignId: string;
  businessName: string;
  accent: Accent;
  /** The dashboard's preview: the camera doesn't start. */
  preview?: boolean;
  /** The stamp screen for a branch, coming back to this page afterwards. */
  stampUrl: (locationId: string) => string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [scanning, setScanning] = useState(false);
  const [going, setGoing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onScan = (raw: string) => {
    if (going) return;
    const r = readStampQr(raw, campaignId);
    if (r.ok) {
      setGoing(true);
      window.location.assign(stampUrl(r.locationId));
      return;
    }
    setError(r.why === 'other_shop'
      ? t('cust.page.stampOtherShop', { defaultValue: 'This stamp QR is for a different shop.' })
      : r.why === 'page_qr'
        ? t('cust.page.stampPageQr', { defaultValue: "That's the QR code for this page. Ask the staff for the stamp QR." })
        : t('cust.page.stampNotStampQr', { defaultValue: "That isn't a stamp QR. Ask the staff for the stamp QR." }));
  };

  return (
    <Sheet label={t('cust.page.collectStamp', { defaultValue: 'Collect a stamp' })} onClose={onClose} testId="stamp">
      <div className="flex items-center gap-3 pr-10">
        <span className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0" style={{ background: accent.bg, color: accent.ink }}><Stamp className="w-5 h-5" /></span>
        <h2 className="text-xl font-semibold">{t('cust.page.collectStamp', { defaultValue: 'Collect a stamp' })}</h2>
      </div>

      {!scanning ? (
        <>
          <ol className="mt-5 space-y-3" data-stamp-steps>
            {[
              t('cust.page.stampStep1', { name: businessName, defaultValue: 'Ask the staff at {{name}} to show you the stamp QR code.' }),
              t('cust.page.stampStep2', { defaultValue: 'Scan it here with your camera to give yourself the stamp.' }),
            ].map((s, i) => (
              <li key={i} className="flex items-start gap-3 text-[15px] leading-snug">
                <span className="w-6 h-6 rounded-full bg-[#F4F1EC] text-[#2F2A26] text-xs font-bold flex items-center justify-center shrink-0 mt-px">{i + 1}</span>
                <span>{s}</span>
              </li>
            ))}
          </ol>
          <button type="button" onClick={() => { if (!preview) { setError(null); setScanning(true); } }} data-stamp-scan-start
            className="mt-6 w-full flex items-center justify-center gap-2 rounded-xl py-3.5 font-semibold" style={{ background: accent.bg, color: accent.ink }}>
            <Camera className="w-5 h-5" />{t('cust.page.stampScan', { defaultValue: 'Scan the stamp QR' })}
          </button>
          <p className="text-xs text-center text-[#8A8178] mt-3">{t('cust.page.stampCameraApp', { defaultValue: "The camera won't open? Scan the stamp QR with your phone's camera app instead." })}</p>
        </>
      ) : (
        <>
          <div className="mt-5 h-80 rounded-2xl overflow-hidden bg-black" data-stamp-scanner>
            {going ? (
              <div className="w-full h-full flex items-center justify-center"><Loader2 className="w-8 h-8 text-white animate-spin" /></div>
            ) : (
              <Suspense fallback={<div className="w-full h-full flex items-center justify-center"><Loader2 className="w-8 h-8 text-white animate-spin" /></div>}>
                <QRScanner onScan={onScan} onClose={() => setScanning(false)}
                  prompt={t('cust.page.stampPoint', { defaultValue: 'Point at the stamp QR' })} />
              </Suspense>
            )}
          </div>
          {error && <p className="mt-3 text-sm text-red-600 text-center" role="alert" data-stamp-scan-error>{error}</p>}
          <p className="text-xs text-center text-[#8A8178] mt-3">{t('cust.page.stampCheck', { defaultValue: "Next, we'll check you're at the shop. One stamp per day." })}</p>
          <p className="text-xs text-center text-[#8A8178] mt-1">{t('cust.page.stampCameraApp', { defaultValue: "The camera won't open? Scan the stamp QR with your phone's camera app instead." })}</p>
        </>
      )}
    </Sheet>
  );
}

/** Reads a scanned code: this shop's stamp QR (and its branch), or why not. */
export function readStampQr(raw: string, campaignId: string):
  { ok: true; locationId: string } | { ok: false; why: 'other_shop' | 'page_qr' | 'not_stamp' } {
  let u: URL;
  try { u = new URL(raw.trim()); } catch { return { ok: false, why: 'not_stamp' }; }
  if (!/^https?:$/.test(u.protocol)) return { ok: false, why: 'not_stamp' };
  const campaign = u.searchParams.get('campaign');
  const location = u.searchParams.get('location') ?? '';
  if (u.pathname.replace(/\/+$/, '') === '/stamp') {
    if (campaign !== campaignId) return { ok: false, why: 'other_shop' };
    return /^[0-9a-f-]{36}$/i.test(location) ? { ok: true, locationId: location } : { ok: false, why: 'not_stamp' };
  }
  // The page's own code (or its join or menu link): the likeliest mix-up.
  if (u.pathname.startsWith('/v/') || u.pathname.startsWith('/order/') || (campaign && campaign === campaignId)) {
    return { ok: false, why: 'page_qr' };
  }
  return { ok: false, why: 'not_stamp' };
}
