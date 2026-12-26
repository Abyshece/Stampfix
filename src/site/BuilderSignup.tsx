import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Loader2 } from 'lucide-react';
import { signUpMerchant } from '../lib/auth';
import { useGoogleEnabled } from '../lib/googleAuth';
import { readBuiltPage } from '../lib/builtPage';
import { CONSENT_VERSIONS, logConsent } from '../lib/consent';
import { forgetPartnerCode, storedPartnerCode } from '../lib/partners';
import { forgetReferralCode, lookupReferral, storedReferralCode } from '../lib/referrals';
import { siteInsightsForm } from '../lib/siteInsights';
import { trackSignup } from '../lib/signupTracking';
import { verifyTurnstile } from '../services/turnstile';
import { CountrySelect } from '../components/CountrySelect';
import { GoogleButton, OrDivider } from '../components/GoogleButton';
import { Turnstile } from '../components/Turnstile';

/** The visitor's likely country, from their clock. They can change it. */
function guessCountry(): string {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
  if (/^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Montreal|Moncton)$/.test(zone)) return 'CA';
  return ({ 'Europe/Berlin': 'DE', 'Europe/Vienna': 'AT', 'Europe/Zurich': 'CH' } as Record<string, string>)[zone] ?? '';
}

/**
 * Last step of the home page builder: the account, right there. The shop's
 * details wait in sessionStorage (pending_campaign); once the new session
 * appears, App opens the dashboard and MerchantApp creates the shop from them.
 */
export function BuilderSignup({ typedName }: { typedName: string }) {
  const { t, i18n } = useTranslation();
  const googleOn = useGoogleEnabled();
  const [name, setName] = useState(typedName);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [country, setCountry] = useState(guessCountry);
  const [agreed, setAgreed] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkEmail, setCheckEmail] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const mail = email.trim(), shop = name.trim();
    siteInsightsForm('signup', 'submit');
    if (!shop) return setError(t('site.build.errName', { defaultValue: 'Please enter your business name.' }));
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) return setError(t('dash.signup.errInvalidEmail', { defaultValue: 'Please enter a valid email address.' }));
    if (password.length < 6) return setError(t('dash.signup.errPasswordShort', { defaultValue: 'Please choose a password with at least 6 characters.' }));
    if (!country) return setError(t('site.build.errCountry', { defaultValue: 'Please choose your country.' }));
    if (!agreed) return setError(t('dash.signup.errAcceptAll', { defaultValue: 'Please accept the Terms, Privacy Policy, and Data Processing Agreement to continue.' }));
    if (!token) return setError(t('dash.signup.errSecurity', { defaultValue: 'Please complete the security check.' }));
    setError(null);
    setBusy(true);
    trackSignup(1, mail, null, i18n.language);
    try {
      if (!(await verifyTurnstile(token))) throw new Error(t('dash.signup.errSecurityFailed', { defaultValue: 'Security check failed. Please try again.' }));
      trackSignup(2, mail, null, i18n.language);
      const code = storedReferralCode(), partner = storedPartnerCode();
      const referral = code && (await lookupReferral(code).catch(() => null)) ? code : null;
      const built = readBuiltPage();
      // Before the account exists: the dashboard opens the moment it does.
      sessionStorage.setItem('pending_campaign', JSON.stringify({
        busName: shop, offerTitle: built?.offer ?? 'Buy 6, get 1 free', maxStamps: built?.stamps ?? 6,
        selectedColor: '#37352F', selectedIcon: built?.icon ?? '☕️', primaryLocationName: shop,
      }));
      const { needsEmailConfirmation } = await signUpMerchant(mail, password, shop, country, false, undefined, referral, partner);
      trackSignup(3, mail, null, i18n.language);
      if (referral) forgetReferralCode();
      if (partner) forgetPartnerCode();
      for (const d of ['terms', 'privacy', 'dpa'] as const) logConsent({ subjectType: 'merchant', document: d, version: CONSENT_VERSIONS[d] });
      siteInsightsForm('signup', 'done');
      if (needsEmailConfirmation) setCheckEmail(true);
    } catch (err) {
      sessionStorage.removeItem('pending_campaign');
      const message = err instanceof Error ? err.message : t('dash.signup.errSignup', { defaultValue: 'Signup failed' });
      trackSignup(2, mail, message, i18n.language);
      setError(/already registered/i.test(message) ? t('site.build.errTaken', { defaultValue: 'This email already has an account. Please log in at the top of the page.' }) : message);
      setBusy(false);
    }
  };

  if (checkEmail) {
    return <p className="bd-sent" role="status">{t('dash.signup.sentLinkA', { defaultValue: 'We sent a confirmation link to' })} <b>{email.trim()}</b>{t('dash.signup.sentLinkB', { defaultValue: '. Click it to activate your workspace, then come back here and sign in.' })}</p>;
  }

  return (
    <form className="bd-sign" onSubmit={submit} noValidate data-insight-form="signup">
      {googleOn && <><GoogleButton intent={{ kind: 'merchant' }} returnPath="/?signup=1" onError={setError} pill /><OrDivider /></>}
      {!typedName && <label><span>{t('site.build.name', { defaultValue: 'Your business name' })}</span>
        <input value={name} maxLength={60} autoComplete="organization" onChange={(e) => setName(e.target.value)} data-sign-name /></label>}
      <label><span>{t('dash.signup.email', { defaultValue: 'Email' })}</span>
        <input type="email" value={email} autoComplete="email" onChange={(e) => setEmail(e.target.value)} data-sign-email /></label>
      <label><span>{t('dash.signup.password', { defaultValue: 'Password' })}</span>
        <input type="password" value={password} autoComplete="new-password" placeholder={t('dash.signup.passwordPh', { defaultValue: 'At least 6 characters' })} onChange={(e) => setPassword(e.target.value)} data-sign-password /></label>
      <div><span>{t('dash.signup.country', { defaultValue: 'Country' })}</span><CountrySelect value={country} onChange={setCountry} /></div>
      <label className="bd-agree">
        <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} data-sign-agree />
        <span>{t('dash.signup.legalA', { defaultValue: 'I agree to the' })} <a href="/terms" target="_blank">{t('dash.signup.termsLink', { defaultValue: 'Terms of Service' })}</a>{t('dash.signup.legalAnd', { defaultValue: ' and the ' })}<a href="/dpa" target="_blank">{t('dash.signup.dpaLink', { defaultValue: 'Data Processing Agreement' })}</a>{t('dash.signup.legalRead', { defaultValue: ', and I have read the ' })}<a href="/privacy" target="_blank">{t('dash.signup.privacyLink', { defaultValue: 'Privacy Policy' })}</a>{t('dash.signup.legalEnd', { defaultValue: '.' })}</span>
      </label>
      <div className="bd-bot"><Turnstile onVerify={setToken} onError={() => setToken(null)} theme="light" /></div>
      {error && <p className="bd-err" role="alert">{error}</p>}
      <button type="submit" className="btn b-lime" disabled={busy} data-sign-go>
        {busy ? <Loader2 size={20} className="animate-spin" /> : <>{t('site.build.go', { defaultValue: 'Start now' })} <span className="arr" aria-hidden="true">→</span></>}
      </button>
    </form>
  );
}
