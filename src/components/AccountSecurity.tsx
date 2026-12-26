import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { useTranslation } from 'react-i18next';
import { EasyField, EasyMore, bigDark, bigInput } from './easyUi';

type Msg = { ok: boolean; text: string } | null;

/**
 * Login & security settings — lets the merchant change the email address and
 * password they sign in with. Both go through Supabase Auth on the current
 * session; the email change is confirmed via a link Supabase emails out.
 */
export function AccountSecurity({ currentEmail }: { currentEmail: string }) {
  const { t } = useTranslation();
  const [newEmail, setNewEmail] = useState('');
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailMsg, setEmailMsg] = useState<Msg>(null);

  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState<Msg>(null);

  const changeEmail = async () => {
    setEmailMsg(null);
    const email = newEmail.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      setEmailMsg({ ok: false, text: t('dash.security.validEmail', { defaultValue: 'Please enter a valid email address.' }) });
      return;
    }
    if (email.toLowerCase() === currentEmail.toLowerCase()) {
      setEmailMsg({ ok: false, text: t('dash.security.alreadyEmail', { defaultValue: "That's already your email." }) });
      return;
    }
    setEmailBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ email });
      if (error) throw error;
      setEmailMsg({
        ok: true,
        text: t('dash.security.emailSent2', { email, current: currentEmail, defaultValue: "Almost done. We sent an email to {{email}} and to {{current}}. Tap the link in it to finish." }),
      });
      setNewEmail('');
    } catch (err) {
      setEmailMsg({ ok: false, text: err instanceof Error ? err.message : t('dash.security.errEmail', { defaultValue: 'Could not update your email.' }) });
    } finally {
      setEmailBusy(false);
    }
  };

  const changePassword = async () => {
    setPwMsg(null);
    if (pw.length < 8) {
      setPwMsg({ ok: false, text: t('dash.security.pwMin', { defaultValue: 'Password must be at least 8 characters.' }) });
      return;
    }
    if (pw !== pw2) {
      setPwMsg({ ok: false, text: t('dash.security.pwMismatch', { defaultValue: 'The two passwords do not match.' }) });
      return;
    }
    setPwBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: pw });
      if (error) throw error;
      setPwMsg({ ok: true, text: t('dash.security.pwUpdated', { defaultValue: 'Password updated. Use it next time you sign in.' }) });
      setPw('');
      setPw2('');
    } catch (err) {
      setPwMsg({ ok: false, text: err instanceof Error ? err.message : t('dash.security.errPw', { defaultValue: 'Could not update your password.' }) });
    } finally {
      setPwBusy(false);
    }
  };

  const note = (m: Msg) => m && <p className={`text-sm leading-snug ${m.ok ? 'text-green-700' : 'text-red-600'}`} role="status">{m.text}</p>;
  return (
    <div className="space-y-3">
      <p className="pb-2 text-[15px] leading-snug text-gray-600">{t('dash.sec.now', { email: currentEmail, defaultValue: 'You sign in with {{email}}.' })}</p>
      <EasyMore label={t('dash.sec.email', { defaultValue: 'Change my email' })} testId="email">
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); changeEmail(); }}>
          <EasyField label={t('dash.sec.newEmail', { defaultValue: 'New email' })}><input type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} autoComplete="email" className={bigInput} /></EasyField>
          {note(emailMsg)}
          <button type="submit" disabled={emailBusy || !newEmail.trim()} className={bigDark}>{t('dash.easy.save', { defaultValue: 'Save' })}</button>
        </form>
      </EasyMore>
      <EasyMore label={t('dash.sec.pw', { defaultValue: 'Change my password' })} testId="password">
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); changePassword(); }}>
          <EasyField label={t('dash.sec.newPw', { defaultValue: 'New password' })} hint={t('dash.sec.pwHint', { defaultValue: 'At least 8 letters or numbers.' })}><input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" className={bigInput} /></EasyField>
          <EasyField label={t('dash.sec.again', { defaultValue: 'Type it again' })}><input type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" className={bigInput} /></EasyField>
          {note(pwMsg)}
          <button type="submit" disabled={pwBusy || !pw || !pw2} className={bigDark}>{t('dash.easy.save', { defaultValue: 'Save' })}</button>
        </form>
      </EasyMore>
    </div>
  );
}
