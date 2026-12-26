import { PhoneField } from './PhoneField';
import { useEffect, useRef, useState } from 'react';
import { CelebrateCheck } from '../lib/motion';
import { ArrowRight, Mail, Loader2, ArrowLeft, Smile, Check, Eye, EyeOff, Info, Gift } from 'lucide-react';
import { signUpMerchant, signInMerchant, completeGoogleMerchantSignup } from '../lib/auth';
import { clearGoogleIntent, useGoogleEnabled } from '../lib/googleAuth';
import { GoogleButton, OrDivider } from './GoogleButton';
import { CountrySelect } from './CountrySelect';
import { createCampaign, createLocation } from '../lib/db';
import { supabase } from '../lib/supabase';
import { Turnstile } from './Turnstile';
import { verifyTurnstile } from '../services/turnstile';
import { logConsent, CONSENT_VERSIONS } from '../lib/consent';
import { storedReferralCode, lookupReferral, forgetReferralCode } from '../lib/referrals';
import { storedPartnerCode, forgetPartnerCode } from '../lib/partners';
import { useTranslation } from 'react-i18next';
import { useSiteInsightsPage, siteInsightsForm } from '../lib/siteInsights';
import { SignupFrame } from '../site/SignupFrame';
import { SignupProCard } from '../site/SignupProCard';
import { trackSignup } from '../lib/signupTracking';
import { applyBuiltPage, readBuiltPage } from '../lib/builtPage';

const NOTION_COLORS = [
  { name: 'Default', hex: '#37352F' },
  { name: 'Gray', hex: '#9B9A97' },
  { name: 'Brown', hex: '#64473A' },
  { name: 'Orange', hex: '#D9730D' },
  { name: 'Yellow', hex: '#DFAB01' },
  { name: 'Green', hex: '#0F7B6C' },
  { name: 'Blue', hex: '#0B6E99' },
  { name: 'Purple', hex: '#6940A5' },
  { name: 'Pink', hex: '#AD1A72' },
  { name: 'Red', hex: '#E03E3E' },
];

const EMOJI_LIST = [
  '☕️', '🍔', '🍕', '🥗', '🍦', '🍩', '🍪', '🥐', '🥪', '🌮',
  '🍣', '🍱', '🍛', '🍜', '🍝', '🍷', '🍺', '🍸', '💇‍♀️', '💅',
  '💆‍♀️', '💈', '🏋️', '🧘', '🚲', '🚗', '📚', '🧸', '🎸', '🎮',
  '🧵', '🧶', '🎨', '📷', '💐', '🪴', '👗', '👠', '👓', '🛍️',
];

interface OnboardingProps {
  onComplete: () => void;
  /** Which screen to open on. Defaults to the signup form. */
  initialStep?: 'FORM' | 'LOGIN' | 'FINISH';
  /** Optional: show a back button that returns to the landing page. */
  onBack?: () => void;
  /** Signed in with Google but no store yet: open on "One last step" with this email. */
  googleEmail?: string | null;
}

/**
 * Merchant signup:
 *  1) FORM: email + password only
 *  2) DETAILS: "One last step" with the business details, consent and the
 *     security check; the account is created here
 *  3) Wait for email confirmation OR proceed directly if confirmations are off
 * How far each attempt got is recorded for Admin > Signup drop-offs.
 *
 * After signup, we create the campaign. If Supabase is configured to
 * require email confirmation, we ask the user to confirm before campaign
 * creation (because they need to be authenticated for RLS to allow the
 * insert). Otherwise we create immediately.
 */
/** Sign up and sign in. With the new website on, it wears the new brand (see site/siteDesign.ts). */
export function MerchantOnboarding(props: OnboardingProps) {
  return <SignupFrame><OnboardingScreens {...props} /></SignupFrame>;
}

function OnboardingScreens({ onComplete, initialStep = 'FORM', onBack, googleEmail }: OnboardingProps) {
  const { t, i18n } = useTranslation();
  const viaGoogle = Boolean(googleEmail);
  const googleOn = useGoogleEnabled();
  const [step, setStep] = useState<'FORM' | 'DETAILS' | 'CHECK_EMAIL' | 'LOGIN' | 'THANK_YOU' | 'FINISH'>(() => {
    // Survive the remount caused by signing out right after signup, so the
    // thank-you screen shows instead of bouncing back to the empty form.
    try { if (sessionStorage.getItem('sf_just_registered') === '1') return 'THANK_YOU'; } catch { /* ignore */ }
    return googleEmail ? 'DETAILS' : initialStep;
  });
  // Website statistics: the two signup screens count as the pages "/signup" and "/signup/details".
  useSiteInsightsPage(step === 'FORM' ? '/signup' : step === 'DETAILS' ? '/signup/details' : null);
  const clearRegFlags = () => {
    try {
      sessionStorage.removeItem('sf_just_registered');
      sessionStorage.removeItem('sf_registered_email');
      sessionStorage.removeItem('sf_registered_business');
      sessionStorage.removeItem('sf_registered_via');
    } catch { /* ignore */ }
  };
  const justRegisteredViaGoogle = () => {
    try { return sessionStorage.getItem('sf_registered_via') === 'google'; } catch { return false; }
  };

  const [email, setEmail] = useState(() => {
    try { return sessionStorage.getItem('sf_registered_email') ?? googleEmail ?? ''; } catch { return googleEmail ?? ''; }
  });
  // Back from Google: continue at "One last step", and count step 1 for Admin > Signup drop-offs.
  const trackedGoogle = useRef(false);
  useEffect(() => {
    if (!googleEmail) return;
    if (step === 'FORM' || step === 'LOGIN') { setEmail(googleEmail); setStep('DETAILS'); }
    if (!trackedGoogle.current && step !== 'THANK_YOU') { trackedGoogle.current = true; trackSignup(1, googleEmail, null, i18n.language); }
  }, [googleEmail, step, i18n.language]);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busName, setBusName] = useState(() => {
    try { return sessionStorage.getItem('sf_registered_business') ?? ''; } catch { return ''; }
  });
  const [country, setCountry] = useState<string>('');
  const [offerTitle, setOfferTitle] = useState(() => readBuiltPage()?.offer ?? 'Buy 6, get 1 free');
  const [phone, setPhone] = useState('');
  const [selectedColor, setSelectedColor] = useState(NOTION_COLORS[0].hex);
  const [selectedIcon, setSelectedIcon] = useState(() => readBuiltPage()?.icon ?? '☕️');
  const [maxStamps, setMaxStamps] = useState(() => readBuiltPage()?.stamps ?? 6);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  // Primary location name. Defaults to the business name so single-
  // location merchants don't have to think about it; multi-location ones
  // can give the first location a meaningful name (e.g. "Mitte branch").
  const [primaryLocationName, setPrimaryLocationName] = useState('');
  // Consent state. One required box covers the Terms, the Data Processing
  // Agreement and the Privacy Policy; marketingOptIn is purely optional
  // (default false per GDPR Article 7 — explicit opt-in only).
  const [legalAccepted, setLegalAccepted] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  // Turnstile (anti-bot) token. null until the widget verifies; the
  // submit button is gated on this so bots can't bypass the check by
  // simply clicking before it fires.
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  // Invited through another shop's link (stampfix.app/r/CODE)?
  const [refCode] = useState<string | null>(() => storedReferralCode());
  // Brought by a partner (stampfix.app/p/CODE)? The server checks the code.
  const [partnerCode] = useState<string | null>(() => storedPartnerCode());
  const [refName, setRefName] = useState<string | null>(null);
  useEffect(() => {
    if (!refCode) return;
    let alive = true;
    lookupReferral(refCode).then((n) => { if (alive) setRefName(n); }).catch(() => {});
    return () => { alive = false; };
  }, [refCode]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createCampaignForCurrentUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');
    const campaign = await createCampaign({
      merchantId: user.id,
      businessName: busName,
      offerTitle,
      description: `Join ${busName} rewards.`,
      maxStamps,
      primaryColor: selectedColor,
      backgroundColor: '#F5F5F0',
      // No logo text field any more: the same short default it got when the
      // field was left empty (only the posters print it, down the side).
      logoText: busName.substring(0, 10).toUpperCase(),
      cardPattern: 'solid',
      customIcon: selectedIcon,
      logoImage: null,
    });
    // Always create a first location so the campaign is immediately usable
    // by the scanner. If the merchant didn't customise the name, default
    // to the business name (single-location case).
    await createLocation({
      campaignId: campaign.id,
      name: primaryLocationName.trim() || busName,
    });
    await applyBuiltPage(campaign.id);
  };

  // Step 1: email + password. Nothing is created yet; the account is made in step 2.
  const handleContinue = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    siteInsightsForm('signup-account', 'submit');
    // Genuine email-format check: reject anything that isn't name@domain.tld
    // (missing @, missing domain/TLD, stray spaces, ...) before sign-up.
    const emailTrimmed = email.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(emailTrimmed)) {
      setError(t('dash.signup.errInvalidEmail', { defaultValue: 'Please enter a valid email address.' }));
      return;
    }
    if (password.length < 6) {
      setError(t('dash.signup.errPasswordShort', { defaultValue: 'Please choose a password with at least 6 characters.' }));
      return;
    }
    if (emailTrimmed !== email) setEmail(emailTrimmed);
    trackSignup(1, emailTrimmed, null, i18n.language);
    siteInsightsForm('signup-account', 'done');
    setStep('DETAILS');
  };

  // "Back" from a Google sign-up: sign out of the Google account and show step 1 again.
  const handleGoogleBack = async () => {
    setError(null);
    clearGoogleIntent();
    try { await supabase.auth.signOut(); } catch { /* ignore */ }
    setEmail('');
    setStep('FORM');
  };

  const handleSignup = async () => {
    setError(null);
    if (!busName || !email || (!password && !viaGoogle) || !country) return;
    siteInsightsForm('signup', 'submit');
    const emailTrimmed = email.trim();
    if (!legalAccepted) {
      setError(t('dash.signup.errAcceptAll', { defaultValue: 'Please accept the Terms, Privacy Policy, and Data Processing Agreement to continue.' }));
      return;
    }
    if (!turnstileToken && !viaGoogle) {
      setError(t('dash.signup.errSecurity', { defaultValue: 'Please complete the security check.' }));
      return;
    }
    setLoading(true);
    if (viaGoogle) {
      // The Google account already exists (Google did the bot check), so save
      // the details and create the store. The flags keep this screen up while
      // the account update re-renders the app (see MerchantApp).
      try {
        trackSignup(2, emailTrimmed, null, i18n.language);
        try {
          sessionStorage.setItem('sf_just_registered', '1');
          sessionStorage.setItem('sf_registered_email', emailTrimmed);
          sessionStorage.setItem('sf_registered_business', busName);
          sessionStorage.setItem('sf_registered_via', 'google');
        } catch { /* ignore */ }
        await completeGoogleMerchantSignup(busName, country, marketingOptIn, phone, refName ? refCode : null, partnerCode);
        await createCampaignForCurrentUser();
        trackSignup(3, emailTrimmed, null, i18n.language);
        if (refName) forgetReferralCode();
        if (partnerCode) forgetPartnerCode();
        logConsent({ subjectType: 'merchant', document: 'terms', version: CONSENT_VERSIONS.terms });
        logConsent({ subjectType: 'merchant', document: 'privacy', version: CONSENT_VERSIONS.privacy });
        logConsent({ subjectType: 'merchant', document: 'dpa', version: CONSENT_VERSIONS.dpa });
        clearGoogleIntent();
        siteInsightsForm('signup', 'done');
        setStep('THANK_YOU');
      } catch (err) {
        clearRegFlags();
        trackSignup(2, emailTrimmed, err instanceof Error ? err.message : 'Signup failed', i18n.language);
        setError(err instanceof Error ? err.message : t('dash.signup.errSignup', { defaultValue: 'Signup failed' }));
      } finally {
        setLoading(false);
      }
      return;
    }
    try {
      // Verify the Turnstile token server-side BEFORE creating an account.
      // verifyTurnstile fails open on infra issues so legitimate users
      // aren't blocked by a Cloudflare outage.
      const ok = await verifyTurnstile(turnstileToken ?? '');
      if (!ok) {
        trackSignup(2, emailTrimmed, 'Security check failed', i18n.language);
        setError(t('dash.signup.errSecurityFailed', { defaultValue: 'Security check failed. Please try again.' }));
        setTurnstileToken(null);
        setLoading(false);
        return;
      }
      trackSignup(2, emailTrimmed, null, i18n.language);
      const { needsEmailConfirmation } = await signUpMerchant(
        emailTrimmed, password, busName, country, marketingOptIn, phone, refName ? refCode : null, partnerCode,
      );
      trackSignup(3, emailTrimmed, null, i18n.language);
      if (refName) forgetReferralCode();
      if (partnerCode) forgetPartnerCode();
      // Consent audit trail — record the three required acceptances.
      logConsent({ subjectType: 'merchant', document: 'terms', version: CONSENT_VERSIONS.terms });
      logConsent({ subjectType: 'merchant', document: 'privacy', version: CONSENT_VERSIONS.privacy });
      logConsent({ subjectType: 'merchant', document: 'dpa', version: CONSENT_VERSIONS.dpa });
      if (needsEmailConfirmation) {
        // Can't create the campaign yet (RLS needs a session). Save form
        // values in sessionStorage for after confirmation.
        sessionStorage.setItem(
          'pending_campaign',
          JSON.stringify({
            busName, offerTitle, maxStamps, selectedColor, selectedIcon,
            primaryLocationName: primaryLocationName.trim() || busName,
          }),
        );
        siteInsightsForm('signup', 'done');
        setStep('CHECK_EMAIL');
      } else {
        // Session is live. Set the post-signup flag FIRST. The app's auth
        // listener re-renders the moment this session appears and unmounts
        // this component; the step initializer reads this flag on remount to
        // restore the thank-you screen. Setting it only after the awaits
        // below meant the remount found no flag and bounced the merchant back
        // to the empty signup form (which looked like the page reloading).
        siteInsightsForm('signup', 'done');
        try {
          sessionStorage.setItem('sf_just_registered', '1');
          sessionStorage.setItem('sf_registered_email', emailTrimmed);
          sessionStorage.setItem('sf_registered_business', busName);
        } catch { /* ignore */ }
        // Create the campaign (starts as 'pending' review), then sign out so
        // the merchant sees the thank-you message and signs in fresh, rather
        // than being dropped into an unreviewed dashboard.
        await createCampaignForCurrentUser();
        await supabase.auth.signOut();
        setStep('THANK_YOU');
      }
    } catch (err) {
      trackSignup(2, emailTrimmed, err instanceof Error ? err.message : 'Signup failed', i18n.language);
      setError(err instanceof Error ? err.message : t('dash.signup.errSignup', { defaultValue: 'Signup failed' }));
    } finally {
      setLoading(false);
    }
  };

  const handleSwitchToLogin = () => {
    setError(null);
    setStep('LOGIN');
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setError(null);
    setLoading(true);
    try {
      await signInMerchant(email, password);
      clearRegFlags();
      onComplete();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('dash.signup.errLogin', { defaultValue: 'Login failed' }));
    } finally {
      setLoading(false);
    }
  };

  // ----- THANK_YOU step (shown right after a successful signup) -----
  if (step === 'THANK_YOU') {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-6 text-[#37352F]">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="w-16 h-16 bg-green-50 rounded-full mx-auto flex items-center justify-center text-green-600 border border-green-100">
            <CelebrateCheck size={34} />
          </div>
          <h1 className="text-3xl font-serif-display font-semibold">{t('dash.signup.thankYou', { defaultValue: 'Thank you for registering!' })}</h1>
          <p className="text-gray-500 leading-relaxed">
            {t('dash.signup.tyBusiness', { defaultValue: 'Your business' })} <strong className="text-[#37352F]">{busName || t('dash.signup.account', { defaultValue: 'account' })}</strong> {t('dash.signup.tyRegistered', { defaultValue: 'has been registered.' })}
          </p>
          <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 text-sm text-blue-800 text-left flex items-start gap-2.5">
            <Info className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <span>
              {t('dash.signup.review24a', { defaultValue: 'Please give us' })} <strong>{t('dash.signup.hours24', { defaultValue: '24 hours' })}</strong> {t('dash.signup.review24b', { defaultValue: "while we review your request. You can sign in now and start setting things up — you'll see your approval status on the dashboard." })}
            </span>
          </div>
          {viaGoogle || justRegisteredViaGoogle() ? (
            // Still signed in with Google: open the dashboard (a fresh load picks up the new store).
            <button
              onClick={() => { clearRegFlags(); window.location.assign('/'); }}
              className="w-full bg-[#37352F] text-white py-3 rounded-md font-medium hover:bg-opacity-90 transition"
            >
              {t('dash.signup.openDashboard', { defaultValue: 'Open my dashboard' })}
            </button>
          ) : (
          <button
            onClick={() => { clearRegFlags(); handleSwitchToLogin(); }}
            className="w-full bg-[#37352F] text-white py-3 rounded-md font-medium hover:bg-opacity-90 transition"
          >
            {t('dash.signup.signIn', { defaultValue: 'Sign in' })}
          </button>
          )}
        </div>
      </div>
    );
  }

  // ----- CHECK_EMAIL step -----
  if (step === 'CHECK_EMAIL') {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-6 text-[#37352F]">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="w-16 h-16 bg-blue-50 rounded-full mx-auto flex items-center justify-center text-blue-600 border border-blue-100">
            <Mail className="w-8 h-8" />
          </div>
          <h1 className="text-3xl font-serif-display font-semibold">{t('dash.signup.checkEmail', { defaultValue: 'Check your email' })}</h1>
          <p className="text-gray-500 leading-relaxed">
            {t('dash.signup.sentLinkA', { defaultValue: 'We sent a confirmation link to' })} <strong className="text-[#37352F]">{email}</strong>{t('dash.signup.sentLinkB', { defaultValue: '. Click it to activate your workspace, then come back here and sign in.' })}
          </p>
          <div className="bg-[#F7F7F5] border notion-border rounded-lg p-4 text-xs text-gray-500 text-left">
            <strong>{t('dash.signup.headsUp', { defaultValue: 'Heads up:' })}</strong> {t('dash.signup.workspaceSetup', { name: busName, defaultValue: "Your workspace ({{name}}) will be set up automatically the first time you sign in after confirming — you'll set your reward in the next step." })}
          </div>
          <button
            onClick={handleSwitchToLogin}
            className="w-full bg-[#37352F] text-white py-3 rounded-md font-medium hover:bg-opacity-90 transition"
          >
            {t('dash.signup.confirmedSignIn', { defaultValue: "I've confirmed - sign me in" })}
          </button>
        </div>
      </div>
    );
  }

  // ----- LOGIN step (for users coming back from email confirmation) -----
  if (step === 'LOGIN') {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-6 text-[#37352F]">
        <div className="max-w-md w-full space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-3xl font-serif-display font-semibold">{t('dash.signup.signIn', { defaultValue: 'Sign in' })}</h1>
            <p className="text-gray-500 text-sm">{t('dash.signup.loginSub', { defaultValue: 'Enter the credentials you just created.' })}</p>
          </div>
          {googleOn && (
            <div className="space-y-6">
              <GoogleButton intent={{ kind: 'merchant' }} returnPath="/?signup=1" onError={setError} pill />
              <OrDivider />
            </div>
          )}
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase text-gray-400 tracking-wider">{t('dash.signup.email', { defaultValue: 'Email' })}</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-[#F7F7F5] border notion-border rounded-md px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#37352F]/20"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase text-gray-400 tracking-wider">{t('dash.signup.password', { defaultValue: 'Password' })}</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#F7F7F5] border notion-border rounded-md px-4 py-3 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-[#37352F]/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1"
                  aria-label={showPassword ? t('dash.signup.hidePassword', { defaultValue: 'Hide password' }) : t('dash.signup.showPassword', { defaultValue: 'Show password' })}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            {error && (
              <div key={error} className="mo-shake mo-err-flash text-xs text-red-600 bg-red-50 border border-red-100 p-2 rounded">{error}</div>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#37352F] text-white py-3 rounded-md font-medium hover:bg-opacity-90 transition disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : t('dash.signup.signInBtn', { defaultValue: 'Sign In' })}
            </button>
          </form>
          <button
            onClick={() => { clearRegFlags(); setStep('FORM'); }}
            className="w-full text-xs text-gray-500 hover:text-[#37352F] flex items-center justify-center gap-1"
          >
            <ArrowLeft className="w-3 h-3" /> {t('dash.signup.backToSignup', { defaultValue: 'Back to signup' })}
          </button>
        </div>
      </div>
    );
  }

  const inputCls = 'w-full bg-[#F7F7F5] border-b notion-border rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-gray-300';
  const logo = (
    <>
      <div className="flex items-center justify-center mb-4 text-[#37352F]">
        <svg viewBox="0 0 282 90" className="h-11 w-auto" fill="currentColor" role="img" aria-label="Stampfix"><rect x="8" y="12" width="66" height="66" rx="4"/><circle cx="140" cy="45" r="34"/><rect x="195" y="36" width="90" height="18" rx="9" transform="rotate(45 240 45)"/><rect x="195" y="36" width="90" height="18" rx="9" transform="rotate(-45 240 45)"/></svg>
      </div>
      <div className="h-1.5 w-16 rounded-full mx-auto mb-4" style={{ background: 'linear-gradient(90deg,#75FBFD,#1132F5,#510AF5,#EA33B6,#EA3323,#F0A479,#F7CE46,#75FBFD)' }} />
    </>
  );
  const stepLabel = (n: 1 | 2) => (
    <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400 mb-2">{t('dash.signup.stepOf', { n, defaultValue: 'Step {{n}} of 2' })}</p>
  );

  // ----- DETAILS step (2 of 2): business details, consent, security check -----
  if (step === 'DETAILS') {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-6 text-[#37352F]">
        <div className="max-w-xl w-full">
          <button
            onClick={() => { if (viaGoogle) void handleGoogleBack(); else { setError(null); setStep('FORM'); } }}
            className="mb-6 text-sm text-gray-500 hover:text-[#37352F] flex items-center gap-1 transition"
          >
            <ArrowLeft className="w-4 h-4" /> {t('dash.signup.back', { defaultValue: 'Back' })}
          </button>
          <div className="mb-10 text-center">
            {logo}
            {stepLabel(2)}
            <h2 className="text-3xl font-serif-display font-semibold mb-2">{t('dash.signup.lastStepTitle', { defaultValue: 'One last step before you get started' })}</h2>
            <p className="text-gray-500">{t('dash.signup.lastStepSub', { defaultValue: 'Tell us about your business and your store is ready to go.' })}</p>
            <p className="mt-3 text-xs text-gray-400">
              {t('dash.signup.signingUpAs', { defaultValue: 'Signing up as' })} <strong className="text-gray-600">{email}</strong>
            </p>
          </div>

          <div className="bg-white rounded-lg p-8 shadow-sm border notion-border space-y-8" data-insight-form="signup">
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase text-gray-400 tracking-wider border-b notion-border pb-2">{t('dash.signup.businessDetails', { defaultValue: 'Business Details' })}</h3>
              <div className="space-y-1">
                <label className="text-sm font-medium">{t('dash.signup.businessName', { defaultValue: 'Business Name' })}</label>
                <input
                  value={busName}
                  maxLength={60}
                  onChange={(e) => setBusName(e.target.value)}
                  className={inputCls}
                  placeholder={t('dash.signup.businessNamePh', { defaultValue: "e.g. Bella's Salon" })}
                />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium flex items-center gap-1.5">
                  {t('dash.signup.primaryLocation', { defaultValue: 'Primary location' })}
                  <span className="text-[10px] text-gray-400 font-normal uppercase tracking-wider">{t('dash.signup.optionalUpper', { defaultValue: 'Optional' })}</span>
                </label>
                <input
                  value={primaryLocationName}
                  onChange={(e) => setPrimaryLocationName(e.target.value)}
                  className={inputCls}
                  placeholder={busName || t('dash.signup.locPh', { defaultValue: 'e.g. Downtown branch, or just your shop name' })}
                />
                <p className="text-[11px] text-gray-400">{t('dash.signup.locHint', { defaultValue: 'If you have multiple branches with the same name, name this one (e.g. "Downtown"). You can add more locations later in Settings.' })}</p>
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">{t('dash.signup.country', { defaultValue: 'Country' })}</label>
                <div className="pt-1">
                  <CountrySelect value={country} onChange={setCountry} />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">
                  {t('dash.signup.phoneNumber', { defaultValue: 'Phone Number' })} <span className="text-gray-400 font-normal">{t('dash.signup.optional', { defaultValue: '(optional)' })}</span>
                </label>
                <PhoneField onChange={setPhone} />
                <p className="text-xs text-gray-500">
                  {t('dash.signup.phoneHint', { defaultValue: "Strongly recommended — it's how we reach you fast for account recovery and any urgent issue affecting your loyalty program." })}
                </p>
              </div>
            </div>

            {/* Loyalty reward is set in the first onboarding step after signup,
                to keep this form short. */}

            {error && (
              <div key={error} className="mo-shake mo-err-flash text-xs text-red-600 bg-red-50 border border-red-100 p-3 rounded">{error}</div>
            )}

            {/* Consent block — GDPR Article 13 (information) + Article 7
                (explicit opt-in for marketing). Terms acceptance is required;
                marketing is genuinely optional. */}
            <div className="space-y-2.5 pt-2">
              <span className="block text-[10px] uppercase tracking-widest font-bold text-gray-400">{t('dash.signup.legal', { defaultValue: 'Legal' })}</span>
              <ConsentCheckbox
                checked={legalAccepted}
                onChange={setLegalAccepted}
                required
                label={<>{t('dash.signup.legalA', { defaultValue: 'I agree to the' })} <a href="/terms" target="_blank" className="underline">{t('dash.signup.termsLink', { defaultValue: 'Terms of Service' })}</a>{t('dash.signup.legalAnd', { defaultValue: ' and the ' })}<a href="/dpa" target="_blank" className="underline">{t('dash.signup.dpaLink', { defaultValue: 'Data Processing Agreement' })}</a>{t('dash.signup.legalRead', { defaultValue: ', and I have read the ' })}<a href="/privacy" target="_blank" className="underline">{t('dash.signup.privacyLink', { defaultValue: 'Privacy Policy' })}</a>{t('dash.signup.legalEnd', { defaultValue: '.' })}</>}
              />
              <ConsentCheckbox
                checked={marketingOptIn}
                onChange={setMarketingOptIn}
                label={<span className="text-black">{t('dash.signup.marketing', { defaultValue: 'Send me product updates and tips by email (optional).' })}</span>}
              />
            </div>

            {/* Anti-bot challenge. Renders nothing if no Turnstile site key
                is configured (dev/preview), in which case the form still
                works but you're trusting your audience. */}
            {!viaGoogle && (
              <Turnstile
                onVerify={setTurnstileToken}
                onError={() => setTurnstileToken(null)}
              />
            )}

            <button
              onClick={handleSignup}
              disabled={!busName || !email || (!password && !viaGoogle) || !country || !legalAccepted || (!turnstileToken && !viaGoogle) || loading}
              className="w-full bg-[#37352F] text-white py-3 rounded hover:bg-opacity-90 transition font-medium disabled:opacity-50 shadow-sm flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                <>{t('dash.signup.launchBtn', { defaultValue: 'Launch my store' })} <ArrowRight className="w-4 h-4" /></>
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ----- FORM step (1 of 2): email + password -----
  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-6 text-[#37352F]">
      <div className="max-w-md lg:max-w-4xl w-full">
        {onBack && (
          <button
            onClick={onBack}
            className="mb-6 text-sm text-gray-500 hover:text-[#37352F] flex items-center gap-1 transition"
          >
            <ArrowLeft className="w-4 h-4" /> {t('dash.signup.backHome', { defaultValue: 'Back to home' })}
          </button>
        )}
        <div className="mb-10 text-center">
          {logo}
          {stepLabel(1)}
          <h2 className="text-3xl font-serif-display font-semibold mb-2">{t('dash.signup.launchTitle', { defaultValue: 'Launch your store for free' })}</h2>
          <p className="text-gray-500">{googleOn
            ? t('dash.signup.launchSubGoogle', { defaultValue: 'Start with Google or your email. No credit card needed.' })
            : t('dash.signup.launchSub', { defaultValue: 'Start with your email and a password. No credit card needed.' })}</p>
          {refName && (
            <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500 text-white text-sm font-medium px-4 py-1.5 shadow-sm" data-invited-by>
              <Gift className="w-4 h-4 shrink-0" />
              <span>{t('dash.referral.invitedSignup', { defaultValue: 'Invited by {{name}}: your second month of Pro is free', name: refName })}</span>
            </p>
          )}
        </div>

        <div className="grid lg:grid-cols-2 gap-6 items-start">
        <form onSubmit={handleContinue} className="bg-white rounded-lg p-8 shadow-sm border notion-border space-y-5" data-insight-form="signup-account">
          {googleOn && (
            <>
              <GoogleButton intent={{ kind: 'merchant' }} returnPath="/?signup=1" onError={setError} pill />
              <OrDivider />
            </>
          )}
          <div className="space-y-1">
            <label className="text-sm font-medium">{t('dash.signup.emailAddress', { defaultValue: 'Email Address' })}</label>
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputCls}
              placeholder={t('dash.signup.emailPh', { defaultValue: 'merchant@example.com' })}
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium">{t('dash.signup.password', { defaultValue: 'Password' })}</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`${inputCls} pr-10`}
                placeholder={t('dash.signup.passwordPh', { defaultValue: 'At least 6 characters' })}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1"
                aria-label={showPassword ? t('dash.signup.hidePassword', { defaultValue: 'Hide password' }) : t('dash.signup.showPassword', { defaultValue: 'Show password' })}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div key={error} className="mo-shake mo-err-flash text-xs text-red-600 bg-red-50 border border-red-100 p-3 rounded">{error}</div>
          )}

          <button
            type="submit"
            disabled={!email || !password}
            className="w-full bg-[#37352F] text-white py-3 rounded hover:bg-opacity-90 transition font-medium disabled:opacity-50 shadow-sm flex items-center justify-center gap-2"
          >
            {t('dash.signup.continue', { defaultValue: 'Continue' })} <ArrowRight className="w-4 h-4" />
          </button>
          <p className="text-[11px] text-gray-400 text-center leading-relaxed">
            {t('dash.signup.emailKeptNote', { defaultValue: 'We keep your email from this step so we can help if you get stuck signing up.' })}{' '}
            <a href="/privacy" target="_blank" className="underline">{t('dash.signup.privacyLink', { defaultValue: 'Privacy Policy' })}</a>
          </p>

          <div className="pt-4 border-t notion-border flex justify-center">
            <button
              type="button"
              onClick={handleSwitchToLogin}
              className="text-sm text-gray-500 hover:text-[#37352F] transition-colors"
            >
              {t('dash.signup.haveAccount', { defaultValue: 'Already have an account?' })} <span className="text-[#37352F] font-medium border-b border-gray-300">{t('dash.signup.signIn', { defaultValue: 'Sign in' })}</span>
            </button>
          </div>
        </form>
        <SignupProCard />
        </div>
      </div>
    </div>
  );
}

/**
 * Helper called from MerchantApp after a confirmed-and-logged-in user
 * with no campaign appears. Picks up the pending values from sessionStorage
 * and creates the campaign.
 */
export function consumePendingCampaign(userId: string): Promise<boolean> {
  // One shop per person, even when the new session loads the dashboard twice.
  if (consuming?.userId !== userId) consuming = { userId, done: createPendingCampaign(userId) };
  return consuming.done;
}
let consuming: { userId: string; done: Promise<boolean> } | null = null;

async function createPendingCampaign(userId: string): Promise<boolean> {
  const raw = sessionStorage.getItem('pending_campaign');
  if (!raw) return false;
  try {
    const p = JSON.parse(raw);
    const campaign = await createCampaign({
      merchantId: userId,
      businessName: p.busName,
      offerTitle: p.offerTitle,
      description: `Join ${p.busName} rewards.`,
      maxStamps: p.maxStamps,
      primaryColor: p.selectedColor,
      backgroundColor: '#F5F5F0',
      logoText: (typeof p.logoText === 'string' && p.logoText) || p.busName.substring(0, 10).toUpperCase(),
      cardPattern: 'solid',
      customIcon: p.selectedIcon,
      logoImage: null,
    });
    await createLocation({
      campaignId: campaign.id,
      name: p.primaryLocationName || p.busName,
    });
    await applyBuiltPage(campaign.id);
    sessionStorage.removeItem('pending_campaign');
    return true;
  } catch {
    sessionStorage.removeItem('pending_campaign');
    return false;
  }
}

function ConsentCheckbox({
  checked, onChange, label, required,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: React.ReactNode;
  required?: boolean;
}) {
  return (
    <label className="flex gap-2.5 cursor-pointer group items-start">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mo-cb mt-0.5"
      />
      <span className="text-xs text-gray-600 leading-relaxed">
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
      </span>
    </label>
  );
}
