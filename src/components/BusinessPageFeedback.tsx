import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Loader2, Star } from 'lucide-react';
import type { Campaign } from '../types';
import { deleteFeedback, getMyPageFeedback, markFeedbackRead, type PageFeedback } from '../lib/businessPage';
import { EasyAsk, EasyList, bigDark } from './easyUi';

// The Feedback tab: what guests sent from the page's feedback button.
// Opening it marks everything as seen.

function Stars({ n, size = 'w-4 h-4' }: { n: number; size?: string }) {
  return (
    <span className="inline-flex" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={size} strokeWidth={1.6} style={i <= n ? { fill: '#F2B33D', color: '#E0A020' } : { color: '#D6D3CE' }} />
      ))}
    </span>
  );
}

export function FeedbackTab({ campaign, feedbackOn, canEdit, onRead, onOpenProfile }: {
  campaign: Campaign; feedbackOn: boolean | null; canEdit: boolean; onRead: () => void; onOpenProfile: () => void;
}) {
  const { t, i18n } = useTranslation();
  const [items, setItems] = useState<PageFeedback[] | null>(null);
  const [error, setError] = useState(false);
  const [tick, setTick] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [asking, setAsking] = useState<string | null>(null);
  const onReadRef = useRef(onRead);
  onReadRef.current = onRead;

  useEffect(() => {
    let live = true;
    setError(false);
    getMyPageFeedback(campaign.id)
      .then(async (list) => {
        if (!live) return;
        setItems(list);
        if (list.some((x) => !x.read)) { if (await markFeedbackRead(campaign.id)) onReadRef.current(); }
        else onReadRef.current();
      })
      .catch(() => { if (live) setError(true); });
    return () => { live = false; };
  }, [campaign.id, tick]);

  const remove = async (f: PageFeedback) => {
    setBusy(f.id);
    const ok = await deleteFeedback(f.id);
    setBusy(null);
    setAsking(null);
    if (ok) setItems((l) => (l ?? []).filter((x) => x.id !== f.id));
  };

  const fmt = (iso: string) => {
    try {
      return new Date(iso).toLocaleString(i18n.language?.startsWith('de') ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    } catch { return iso; }
  };
  const avg = items && items.length ? items.reduce((a, x) => a + x.rating, 0) / items.length : null;

  return (
    <div className="space-y-5" data-feedback-tab>
      {feedbackOn === false && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-amber-900" data-feedback-off>
          <p className="text-[15px] leading-snug">{t('dash.fb.off', { defaultValue: 'This is off, so customers can’t write to you.' })}</p>
          {canEdit && <button type="button" className={`${bigDark} mt-3`} onClick={onOpenProfile}>{t('dash.feedback.switchOn', { defaultValue: 'Switch it on' })}</button>}
        </div>
      )}
      {error && !items ? (
        <p className="text-sm text-red-700" role="alert">{t('dash.feedback.loadError', { defaultValue: "We couldn't load your feedback." })} <button type="button" className="font-medium underline" onClick={() => setTick((n) => n + 1)}>{t('dash.page.retry', { defaultValue: 'Try again' })}</button></p>
      ) : !items ? (
        <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
      ) : items.length === 0 ? (
        <p className="rounded-2xl border notion-border bg-white px-5 py-6 text-[15px] text-gray-600" data-feedback-empty>{t('dash.feedback.empty', { defaultValue: 'No feedback yet' })}</p>
      ) : (
        <>
          <div className="flex items-center gap-3" data-feedback-summary>
            <span className="text-2xl font-semibold tabular-nums" data-feedback-avg>{avg!.toFixed(1).replace('.', i18n.language?.startsWith('de') ? ',' : '.')}</span>
            <Stars n={Math.round(avg!)} size="w-5 h-5" />
            <span className="text-sm text-gray-600">{t('dash.feedback.fromN', { count: items.length, defaultValue: items.length === 1 ? 'from 1 guest' : 'from {{count}} guests' })}</span>
          </div>
          <EasyList>
            {items.map((f) => {
              const where = [f.locationName, f.table && (/^\d+$/.test(f.table) ? t('cust.page.tableN', { n: f.table, defaultValue: 'Table {{n}}' }) : f.table)].filter(Boolean).join(' · ');
              return (
                <div key={f.id} className="px-4 py-3.5" data-feedback-item={f.id}>
                  <div className="flex flex-wrap items-center gap-2">
                    <Stars n={f.rating} />
                    {!f.read && <span className="rounded-full bg-amber-100 text-amber-900 text-xs font-bold px-2 py-0.5">{t('dash.feedback.new', { defaultValue: 'New' })}</span>}
                    <span className="ml-auto text-sm text-gray-600">{fmt(f.createdAt)}</span>
                  </div>
                  {f.message && <p className="mt-2 text-[15px] leading-snug whitespace-pre-line break-words" data-feedback-text>{f.message}</p>}
                  <div className="mt-1.5 flex items-center justify-between gap-3 text-sm text-gray-600">
                    <span>{where}</span>
                    {canEdit && asking !== f.id && <button type="button" onClick={() => setAsking(f.id)} data-feedback-delete className="font-medium text-red-600">{t('dash.stories.delete', { defaultValue: 'Delete' })}</button>}
                  </div>
                  {asking === f.id && <div className="mt-3"><EasyAsk testId="feedback" busy={busy !== null} title={t('dash.feedback.confirmDelete', { defaultValue: 'Delete this feedback?' })}
                    yes={t('dash.stories.delete', { defaultValue: 'Delete' })} no={t('dash.easy.no', { defaultValue: 'No' })} onNo={() => setAsking(null)} onYes={() => void remove(f)} /></div>}
                </div>
              );
            })}
          </EasyList>
        </>
      )}
    </div>
  );
}
