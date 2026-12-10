import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, CheckCircle, Loader2, Mail, X } from 'lucide-react';
import { signInMerchant, resetPassword } from '../lib/auth';
import { PasswordInput } from '../components/PasswordInput';
import { Logo } from '../components/Logo';
import { GoogleButton, OrDivider } from '../components/GoogleButton';
import { startGoogleSignIn, useGoogleEnabled } from '../lib/googleAuth';

type Mode = 'LOGIN' | 'FORGOT_PASSWORD' | 'RESET_SENT';

/** "Who are you?": the shop owner logs in here, a guest goes to find their card. */
export function LoginChoice({ onClose, onMerchant }: { onClose: () => void; onMerchant: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="sf-dialog" onClick={onClose} data-login-choice>
      <div className="box" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <button type="button" className="x" onClick={onClose} aria-label={t('login.cancel', { defaultValue: 'Cancel' })}><X size={20} /></button>
        <h3>{t('login.title')}</h3>
        <p>{t('login.which')}</p>
        <button type="button" className="choice" onClick={onMerchant} data-login-merchant>
          <b>{t('login.merchant')}</b><span>{t('login.merchantDesc')}</span>
        </button>
        <a className="choice" href="/find-card">
          <b>{t('login.customer')}</b><span>{t('login.customerDesc')}</span>
        </a>
      </div>
    </div>
  );
}

/** Shop owner log-in, with "forgot password". Same calls as the classic home page. */
export function LoginDialog({ onClose, onSignup }: { onClose: () => void; onSignup: () => void }) {
  const { t } = useTranslation();
  const [mode, setMode] = useState<Mode>('LOGIN');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const googleOn = useGoogleEnabled();
  const [googleBusy, setGoogleBusy] = useState(false);

  // Shops that signed up with Google log in the same way. A Google account
  // without a store yet goes on to "One last step" of the sign-up.
  const loginWithGoogle = async () => {
    setError(null); setGoogleBusy(true);
    try {
      await startGoogleSignIn({ kind: 'merchant' }, '/?signup=1');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open Google sign-in');
      setGoogleBusy(false);
    }
  };

  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setError(null); setBusy(true);
    try {
      await signInMerchant(email, password);
      onClose(); // the auth listener in App takes the owner to the dashboard
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally { setBusy(false); }
  };
  const reset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setError(null); setBusy(true);
    try {
      await resetPassword(email);
      setMode('RESET_SENT');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send reset email');
    } finally { setBusy(false); }
  };

  return (
    <div className="sf-dialog" onClick={onClose} data-login-dialog>
      <div className="box" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <button type="button" className="x" onClick={onClose} aria-label={t('login.cancel', { defaultValue: 'Cancel' })}><X size={20} /></button>
        {mode === 'LOGIN' && (
          <>
            <div style={{ textAlign: 'center' }}>
              <div className="mark"><Logo className="w-8 h-auto" /></div>
              <h2>{t('login.welcome')}</h2>
              <p>{t('login.welcomeDesc')}</p>
            </div>
            {googleOn && (
              <div style={{ display: 'grid', gap: 16, marginTop: 24 }}>
                <GoogleButton onClick={loginWithGoogle} busy={googleBusy} className="!rounded-full !py-3.5 !text-base" />
                <OrDivider />
              </div>
            )}
            <form onSubmit={login} style={{ display: 'grid', gap: 16, marginTop: 24 }}>
              <div>
                <label htmlFor="sf-email">{t('login.email')}</label>
                <input id="sf-email" className="in" type="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" />
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <label htmlFor="sf-password">{t('login.password')}</label>
                  <button type="button" className="link" onClick={() => { setMode('FORGOT_PASSWORD'); setError(null); }}>{t('login.forgot')}</button>
                </div>
                <PasswordInput id="sf-password" value={password} onChange={setPassword} autoComplete="current-password" className="in" placeholder="••••••••" />
              </div>
              {error && <div className="err">{error}</div>}
              <button type="submit" className="go" disabled={busy || !email || !password}>
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : t('login.signIn')}
              </button>
            </form>
            <div style={{ textAlign: 'center', marginTop: 18 }}>
              <button type="button" className="link" onClick={() => { onClose(); onSignup(); }}>{t('login.noAccount')}</button>
            </div>
          </>
        )}
        {mode === 'FORGOT_PASSWORD' && (
          <>
            <button type="button" className="x back" onClick={() => { setMode('LOGIN'); setError(null); }} aria-label={t('login.back', { defaultValue: 'Back' })}><ArrowLeft size={20} /></button>
            <div style={{ textAlign: 'center' }}>
              <div className="mark" style={{ background: 'var(--butter)', color: 'var(--ink)' }}><Mail size={26} /></div>
              <h2>{t('login.resetTitle')}</h2>
              <p>{t('login.resetDesc')}</p>
            </div>
            <form onSubmit={reset} style={{ display: 'grid', gap: 16, marginTop: 24 }}>
              <div>
                <label htmlFor="sf-reset-email">{t('login.emailAddr')}</label>
                <input id="sf-reset-email" className="in" type="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" />
              </div>
              {error && <div className="err">{error}</div>}
              <button type="submit" className="go" disabled={busy || !email}>
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : t('login.sendReset')}
              </button>
            </form>
            <div style={{ textAlign: 'center', marginTop: 18 }}>
              <button type="button" className="link" onClick={() => setMode('LOGIN')}>{t('login.back')}</button>
            </div>
          </>
        )}
        {mode === 'RESET_SENT' && (
          <div style={{ textAlign: 'center' }}>
            <div className="mark" style={{ background: 'var(--mint)', color: 'var(--ink)' }}><CheckCircle size={28} /></div>
            <h2>{t('login.checkInbox')}</h2>
            <p>{t('login.resetSent')}<br /><b>{email}</b></p>
            <button type="button" className="go" style={{ marginTop: 24 }} onClick={() => setMode('LOGIN')}>{t('login.back')}</button>
          </div>
        )}
      </div>
    </div>
  );
}
