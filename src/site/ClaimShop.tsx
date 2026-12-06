import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Loader2 } from 'lucide-react';
import { validSlug } from '../lib/businessPage';
import { addressFree, finishAddress, rememberClaim, toAddress, type AddressState } from './claim';

/**
 * "stampfix.app/v/ [your-shop] [Claim your QR code]". Checks the address as you type, then remembers
 * it and opens sign-up (`onStart`; elsewhere on the site, the sign-up link on the home page).
 */
export function ClaimShop({ onStart, dark = false }: { onStart?: () => void; dark?: boolean }) {
  const { t } = useTranslation();
  const [value, setValue] = useState('');
  const [state, setState] = useState<'idle' | 'checking' | AddressState | 'invalid'>('idle');
  const input = useRef<HTMLInputElement>(null);
  const address = finishAddress(value);

  useEffect(() => {
    if (!address) { setState('idle'); return; }
    if (!validSlug(address)) { setState('invalid'); return; }
    setState('checking');
    let alive = true;
    const timer = setTimeout(() => { addressFree(address).then((s) => { if (alive) setState(s); }); }, 350);
    return () => { alive = false; clearTimeout(timer); };
  }, [address]);

  const go = () => {
    if (!address) { if (onStart) onStart(); else window.location.href = '/?signup=1'; return; }
    if (state === 'invalid' || state === 'taken') { input.current?.focus(); return; }
    // Free, still checking or the check failed: remember it; sign-up applies it if it is still free.
    rememberClaim(address);
    if (onStart) onStart(); else window.location.href = '/?signup=1';
  };

  const msg = state === 'free' ? <><Check size={16} strokeWidth={3} /> {t('site.claim.free', { defaultValue: 'stampfix.app/v/{{a}} is free.', a: address })}</>
    : state === 'taken' ? t('site.claim.taken', { defaultValue: 'That address is taken. Try another one, for example with your city.' })
    : state === 'invalid' ? t('site.claim.invalid', { defaultValue: 'Use 3 to 40 letters or numbers, with dashes in between.' })
    : state === 'checking' ? <><Loader2 size={14} className="animate-spin" /> {t('site.claim.checking', { defaultValue: 'Checking…' })}</>
    : null;

  return (
    <form className={`claim${dark ? ' dark' : ''}`} onSubmit={(e) => { e.preventDefault(); go(); }} data-claim>
      <div className="row">
        <label className="field-in">
          <span className="addr">stampfix.app/v/</span>
          <input ref={input} value={value} onChange={(e) => setValue(toAddress(e.target.value))} placeholder={t('site.claim.ph', { defaultValue: 'your-shop' })}
            aria-label={t('site.claim.label', { defaultValue: 'Your page address' })} autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={40} data-claim-input />
        </label>
        <button type="submit" className={`btn ${dark ? 'b-butter' : 'b-ink'}`} data-claim-go>{t('site.claim.go', { defaultValue: 'Claim your QR code' })}</button>
      </div>
      <p className={`msg ${state}`} aria-live="polite" data-claim-state={state}>{msg}</p>
    </form>
  );
}
