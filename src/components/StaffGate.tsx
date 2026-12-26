import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { verifyStaffPin, verifyStaffPinFor, setStaffSession, ownerPinIsSet, verifyOwnerPin } from '../services/staff';
import { supabase } from '../lib/supabase';
import { useTranslation } from 'react-i18next';
import { bigDark, bigInput, bigLine } from './easyUi';

/** PIN prompt shown after the shop logs in: "who's at the till?" */
export function StaffGate({ campaignId, onDone, onSkip, staffId, staffName }: {
  campaignId: string; onDone: () => void; onSkip?: () => void;
  /** When set, the PIN must belong to this person (they picked their name first). */
  staffId?: string; staffName?: string;
}) {
  const { t } = useTranslation();
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  // Owner mode: the skip is protected by an owner PIN once one has been set.
  const [ownerMode, setOwnerMode] = useState(false);
  const [ownerLocked, setOwnerLocked] = useState(false);
  useEffect(() => { ownerPinIsSet(campaignId).then(setOwnerLocked).catch(() => setOwnerLocked(false)); }, [campaignId]);

  const submitOwner = async () => {
    if (!/^\d{4,8}$/.test(pin)) { setErr(t('cust.staffgate.errOwnerPin', { defaultValue: 'Type the owner PIN.' })); return; }
    setBusy(true); setErr(null);
    try {
      const ok = await verifyOwnerPin(campaignId, pin);
      if (!ok) { setErr(t('cust.staffgate.errOwnerWrong', { defaultValue: 'This PIN is not right.' })); setPin(''); return; }
      onSkip?.();
    } catch { setErr(t('cust.staffgate.errCheck', { defaultValue: 'Could not check that PIN.' })); }
    finally { setBusy(false); }
  };

  const submit = async () => {
    if (!/^\d{4,8}$/.test(pin)) { setErr(t('cust.staffgate.errPin', { defaultValue: 'The PIN has 4 to 8 numbers.' })); return; }
    setBusy(true); setErr(null);
    try {
      const s = staffId
        ? await verifyStaffPinFor(campaignId, staffId, pin)
        : await verifyStaffPin(campaignId, pin);
      if (!s) {
        setErr(staffName ? t('cust.staffgate.errNoMatch', { name: staffName, defaultValue: 'This is not the PIN of {{name}}.' }) : t('cust.staffgate.errNotRecognised', { defaultValue: 'We don\u2019t know this PIN.' }));
        setPin(''); return;
      }
      setStaffSession(s); onDone();
    } catch (e) { setErr(e instanceof Error ? e.message : t('cust.staffgate.errCheck', { defaultValue: 'Could not check that PIN.' })); }
    finally { setBusy(false); }
  };

  const handleLogout = async () => {
    try { await supabase.auth.signOut(); } catch { /* ignore */ }
    window.location.href = '/';
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-md flex items-center justify-center p-5">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-5 space-y-4" data-staff-gate>
        <div>
          <h2 className="text-xl font-serif-display font-semibold">{ownerMode ? t('cust.staffgate.ownerOverride', { defaultValue: 'Owner' }) : staffName ? t('cust.staffgate.signInAs', { name: staffName, defaultValue: 'Hello {{name}}' }) : t('cust.staffgate.whoOnShift', { defaultValue: 'Who is working now?' })}</h2>
          <p className="mt-1 text-[15px] text-gray-600">{ownerMode
            ? t('cust.staffgate.ownerSub', { defaultValue: 'Type the owner PIN.' })
            : t('cust.staffgate.staffSub', { defaultValue: 'Type your PIN.' })}</p>
        </div>
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); void (ownerMode ? submitOwner() : submit()); }}>
          <input
            autoFocus type="password" inputMode="numeric" autoComplete="one-time-code" name="sf-otp" value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
            placeholder="&bull;&bull;&bull;&bull;" className={`${bigInput} text-center tracking-[0.5em]`}
          />
          {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
          <button type="submit" disabled={busy} className={bigDark}>
            {busy && <Loader2 className="w-5 h-5 animate-spin" />}{t('cust.staffgate.continue', { defaultValue: 'Continue' })}
          </button>
        </form>
        {onSkip && !ownerMode && (
          <button type="button" className={bigLine} onClick={() => { if (ownerLocked) { setOwnerMode(true); setPin(''); setErr(null); } else { onSkip(); } }}>
            {t('cust.staffgate.iAmOwner', { defaultValue: 'I am the owner' })}
          </button>
        )}
        {ownerMode && (
          <button type="button" className={bigLine} onClick={() => { setOwnerMode(false); setPin(''); setErr(null); }}>
            {t('cust.staffgate.backToStaff', { defaultValue: 'Back' })}
          </button>
        )}
        <button type="button" onClick={handleLogout} className="block mx-auto py-1 text-sm font-medium text-red-600">
          {t('cust.staffgate.logoutHome', { defaultValue: 'Log out' })}
        </button>
      </div>
    </div>
  );
}
