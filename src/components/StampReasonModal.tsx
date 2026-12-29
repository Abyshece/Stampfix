import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { STAMP_REASONS } from '../services/stampGuard';
import { useTranslation } from 'react-i18next';
import { EasyList, bigDark, bigInput, bigLine } from './easyUi';

const OTHER = 'Other (explained below)';

/** Asks why a stamp is being added outside the normal customer-scan flow. */
export function StampReasonModal({
  customerName, atCap, stampsToday, cap, onConfirm, onCancel,
}: {
  customerName: string; atCap: boolean; stampsToday: number; cap: number;
  onConfirm: (reason: string) => Promise<void> | void; onCancel: () => void;
}) {
  const { t } = useTranslation();
  const [other, setOther] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (reason: string) => {
    if (!reason || busy) return;
    setBusy(true);
    try { await onConfirm(reason); } finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-[70] bg-black/40 flex items-end sm:items-center justify-center sm:p-6">
      <div role="dialog" aria-modal="true" aria-labelledby="stamp-reason" className="bg-white rounded-t-2xl sm:rounded-2xl shadow-xl w-full sm:max-w-sm p-5 space-y-4 max-h-[92vh] overflow-y-auto pb-[max(1.25rem,env(safe-area-inset-bottom))]" data-stamp-reason>
        <h2 id="stamp-reason" className="text-xl font-serif-display font-semibold">{t('dash.reason.title', { defaultValue: 'Why this stamp?' })}</h2>
        {atCap && (
          <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm leading-snug text-amber-900">
            <b>{customerName}</b> {t(`dash.reason.capMain${stampsToday === 1 ? 'One' : 'Other'}`, { count: stampsToday, defaultValue: stampsToday === 1 ? 'already has {{count}} stamp today' : 'already has {{count}} stamps today' })}{cap > 0 && <>{t('dash.reason.capLimit', { cap, defaultValue: ' (daily limit: {{cap}})' })}</>}.
          </p>
        )}
        {/* One tap on a reason gives the stamp. */}
        {other ? (
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void submit(note.trim()); }}>
            <input autoFocus value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('dash.reason.notePh', { defaultValue: 'Briefly, what happened?' })} className={bigInput} />
            <button disabled={busy || !note.trim()} className={bigDark}>{busy && <Loader2 className="w-5 h-5 animate-spin" />}{t('dash.reason.addStamp', { defaultValue: 'Add stamp' })}</button>
          </form>
        ) : (
          <EasyList>
            {STAMP_REASONS.map((r, i) => (
              <button key={r} type="button" disabled={busy} data-reason={i} onClick={() => (r === OTHER ? setOther(true) : void submit(r))}
                className="w-full px-4 min-h-[50px] py-2.5 text-left text-[15px] font-medium leading-snug hover:bg-[#F4F5F9] transition disabled:opacity-50">
                {r === OTHER ? t('dash.reason.other', { defaultValue: 'Something else' }) : t(`dash.reason.opt${i}`, { defaultValue: r })}
              </button>
            ))}
          </EasyList>
        )}
        <button type="button" onClick={onCancel} className={bigLine}>{t('dash.reason.cancel', { defaultValue: 'Cancel' })}</button>
      </div>
    </div>
  );
}
