import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Loader2 } from 'lucide-react';
import { GoogleOneTap } from '../components/GoogleOneTap';
import { SiteShell, BOOK_DEMO_URL, type NavActions } from './SiteShell';
import { LoginChoice, LoginDialog } from './LoginDialogs';
import { christmasOn, SnowGround } from '../components/ChristmasDecor';
import { submitContactMessage } from '../services/admin';
import { siteInsightsForm } from '../lib/siteInsights';
import { HeroPhones } from './HeroPhones';
import { tryDemoLink } from './TryDemoPage';
import { PageBuilder } from './PageBuilder';
import { PriceGuide } from './PriceGuide';
import { WhatWeDo } from './WhatWeDo';
import { useFoundingOffer } from '../lib/foundingOffer';
import { DrawCheck, RevealText, burst, shake } from '../lib/motion';

/** The sample page behind the green hero button: any address that works as stampfix.app/demo/<kind>. */
const HERO_DEMO = 'korean-restaurants';

const P = '/brand/photos';
type Css = CSSProperties & Record<string, string | number>;

/** Beside the five in the photos; the use-cases page has them all. */
const INDUSTRIES = ['hairdresser', 'barbershop', 'nailStudio', 'spa', 'gym', 'yoga', 'iceCream', 'bar', 'foodTruck', 'dogGrooming', 'retail'] as const;

const SHOPS = [
  ['tRestaurants', 'Restaurants', 'waiters', '40% 50%'], ['tKitchens', 'Kitchens', 'chef', '30% 40%'], ['tCafes', 'Cafés', 'barista', '70% 50%'],
  ['tFlorists', 'Florists', 'bouquet', '50% 50%'], ['tBakeries', 'Bakeries', 'baker-oven', '50% 50%'],
] as const;

/** How a shop gets going, in the order it happens. */
const STEPS = [
  ['1', 'Sign up for free', 'Your email, your shop’s name and your country are enough. No credit card needed.'],
  ['2', 'Design your card and page', 'Pick your colours and your reward, then switch on what customers should find.'],
  ['3', 'Put up your QR code', 'Print the poster we make for you. Customers scan it, and you give stamps with your phone.'],
] as const;

/** The six questions on the home page, with their answers from the FAQ page. */
const FAQ = [
  ['q1', 'a1', 'Do my customers need to install an app?', 'No. Customers add their card to Apple Wallet or Google Wallet straight from a link or QR code. It sits alongside their boarding passes and payment cards.'],
  ['q9', 'a9', 'What does it cost?', 'Stampfix is free to start. The Pro plan is CA$29.99/month in Canada, or €19.99/month incl. USt. in Germany. You can upgrade or cancel any time from your dashboard.'],
  ['q4', 'a4', 'Do I need any special hardware?', "No. Stampfix runs on the phone, tablet, or computer you already have. You scan a customer's QR code from your dashboard to give a stamp. There are no NFC readers, terminals, or cards to buy."],
  ['q7', 'a7', 'Can my staff give out stamps?', 'Yes. Add staff members with their own PIN so anyone on shift can give stamps, while you stay in control. Set a daily stamp limit and see exactly who stamped what.'],
  ['q15', 'a15', 'What customer data do I see, and who owns it?', 'Your dashboard shows customer names, email addresses, how often they visit, and their stamp and reward activity, with filtering and insights. The data belongs to you, and you can export your full customer list any time.'],
  ['q20', 'a20', 'Can Stampfix bring back customers who stopped coming?', 'Yes. Stampfix shows you which customers have not been back for a while and prepares a “we miss you” offer for them that you can send in one tap. Your results show how many came back afterwards.'],
] as const;

interface Props {
  onEnterMerchantFlow: () => void;
  isAuthenticated?: boolean;
  onResumeMerchant?: () => void;
  autoOpenLoginChoice?: boolean;
}

/** The new home page. Same props and log-in behaviour as the classic LandingPage. */
export function HomePage({ onEnterMerchantFlow, isAuthenticated, onResumeMerchant, autoOpenLoginChoice }: Props) {
  const { t } = useTranslation();
  const [choice, setChoice] = useState(false);
  const [login, setLogin] = useState(false);
  useEffect(() => { if (autoOpenLoginChoice) setChoice(true); }, [autoOpenLoginChoice]);
  // Christmas decorations (20 Nov to 6 Jan); see ChristmasDecor.
  const xmas = christmasOn();

  const actions: NavActions = isAuthenticated && onResumeMerchant
    ? { onDashboard: onResumeMerchant, onStart: onEnterMerchantFlow }
    : { onLogin: () => setChoice(true), onStart: onEnterMerchantFlow };
  const offer = useFoundingOffer();

  return (
    <SiteShell actions={actions} insightsPath="/" xmas>
      <GoogleOneTap />
      {choice && <LoginChoice onClose={() => setChoice(false)} onMerchant={() => { setChoice(false); setLogin(true); }} />}
      {login && <LoginDialog onClose={() => setLogin(false)} onSignup={onEnterMerchantFlow} />}

      {/* Hero */}
      <section className="band cream h-hero" data-home="hero">
        <div className="wrap center">
          <h1 className="display hero-h1"><RevealText text={t('site.home.h1', { defaultValue: 'Your shop, on every customer’s phone.' })} /></h1>
          <p className="lead">{t('site.home.sub', { defaultValue: 'Stamp card, menu, reviews and offers. In your colours, live in minutes.' })}</p>
          <div className="btns mt">
            <button type="button" className="btn b-ink" onClick={onEnterMerchantFlow}><span className="mo-shimmer">{t('hero.startFree', { defaultValue: 'Launch your store for free' })}</span></button>
            <a className="btn b-lime" data-try-demo {...tryDemoLink(HERO_DEMO)}>{t('site.home.tryDemo', { defaultValue: 'Try the live demo' })}</a>
            <a className="btn b-blue" href={BOOK_DEMO_URL} target="_blank" rel="noopener noreferrer">{t('hero.bookDemo', { defaultValue: 'Book a demo' })}</a>
          </div>
        </div>
        <HeroPhones xmas={xmas} />
        {xmas && <SnowGround className="xmas-ground" />}
      </section>

      <WhatWeDo />

      <PageBuilder />

      <PriceGuide onStart={onEnterMerchantFlow} />

      {/* Made for your shop */}
      <section className="band cream pad" data-home="shops">
        <div className="wrap">
          <div className="center">
            <h2 className="display h2"><RevealText text={t('shops.heading', { defaultValue: 'Made for your shop' })} /></h2>
            <p className="lead mt-s" style={{ maxWidth: 640, marginInline: 'auto' }}>{t('shops.subtitle', { defaultValue: 'Whether you run a café, bakery, salon or gym, Stampfix adapts to your business.' })}</p>
          </div>
          <div className="h-shops mt-l">
            {SHOPS.map(([k, en, img, pos]) => (
              <figure key={k}><img src={`${P}/${img}.webp`} alt="" style={{ objectPosition: pos }} /><figcaption>{t(`site.home.${k}`, { defaultValue: en })}</figcaption></figure>
            ))}
          </div>
          <div className="chips mt-l">
            {INDUSTRIES.map((k) => <span key={k}>{t(`industries.${k}`)}</span>)}
            <a href="/use-cases">{t('site.home.allShops', { defaultValue: 'See yours' })} <span className="arr" aria-hidden="true">→</span></a>
          </div>
        </div>
      </section>

      {/* How to start */}
      <section className="band cream pad" data-home="steps">
        <div className="wrap center">
          <h2 className="display h2"><RevealText text={t('landing.ret.demo.h2', { defaultValue: 'Everything the big chains have. Yours in minutes.' })} /></h2>
          <ol className="grid3 h-steps mt-l">
            {STEPS.map(([n, h, p]) => (
              <li key={n}><i aria-hidden="true">{n}</i><b>{t(`site.home.step${n}`, { defaultValue: h })}</b><p>{t(`site.home.step${n}p`, { defaultValue: p })}</p></li>
            ))}
          </ol>
          <button type="button" className="btn b-ink mt-l" onClick={onEnterMerchantFlow}>{t('hero.startFree', { defaultValue: 'Launch your store for free' })}</button>
        </div>
      </section>

      {/* Common questions */}
      <section className="band cream pad" data-home="faq">
        <div className="wrap h-faq">
          <h2 className="display h2 "><RevealText text={t('landing.faq.h2', { defaultValue: 'Common questions' })} /></h2>
          <div className="qa">
            {FAQ.map(([q, a, qen, aen], i) => (
              <details key={q} open={i === 0}>
                <summary><span>{t(`faq.${q}`, { defaultValue: qen })}</span><i aria-hidden="true" /></summary>
                <p className="a">{t(`faq.${a}`, { defaultValue: aen })}{q === 'q9' && offer && <> {t('site.home.faqOffer', { defaultValue: 'Right now, the first {{spots}} businesses get Pro for CA$9.99 or €9.99 a month.', spots: offer.spots })}</>}</p>
              </details>
            ))}
          </div>
          <div className="h-allfaq"><a className="btn b-line sm" href="/faq">{t('site.home.allFaq', { defaultValue: 'All questions' })} <span className="arr" aria-hidden="true">→</span></a></div>
        </div>
      </section>

      <ContactSection />
    </SiteShell>
  );
}

type Inquiry = 'merchant_inquiry' | 'customer_inquiry' | 'partnership' | 'other';

/** "Get in touch": the same contact form as the classic page (lands in Admin, Contact inquiries). */
function ContactSection() {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [business, setBusiness] = useState('');
  const [inquiry, setInquiry] = useState<Inquiry>('merchant_inquiry');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setError(null); setSending(true);
    siteInsightsForm('contact', 'submit');
    try {
      await submitContactMessage({ name, email, inquiryType: inquiry, businessName: business || undefined, message });
      if (formRef.current) burst(formRef.current.querySelector('button[type="submit"]') ?? formRef.current, { colours: ['#373942', '#637BEC', '#B7F535'] });
      setSent(true);
      siteInsightsForm('contact', 'done');
    } catch (err) {
      shake(formRef.current);
      setError(err instanceof Error ? err.message : t('contact.error', { defaultValue: 'Could not send. Please try again.' }));
    } finally { setSending(false); }
  };

  const options: [Inquiry, string, string][] = [
    ['merchant_inquiry', 'contact.optMerchant', 'Becoming a merchant'],
    ['customer_inquiry', 'contact.optCustomer', 'A customer question'],
    ['partnership', 'contact.optPartnership', 'Partnership'],
    ['other', 'contact.optOther', 'Something else'],
  ];

  return (
    <section className="band cream pad" id="contact" data-home="contact">
      <div className="wrap split">
        <div>
          <h2 className="display h2">{t('contact.title', { defaultValue: 'Get in touch' })}</h2>
          <p className="lead mt">{t('contact.sub', { defaultValue: "Questions about getting started, partnerships, or something else? Drop us a line and we'll reply within 1 to 2 business days." })}</p>
          <img className="h-team mt-l hide-s" src={`${P}/women-team.webp`} alt="" />
        </div>
        {sent ? (
          <div className="form-card mo-reveal" data-contact-sent>
            <span className="c-blue"><DrawCheck size={44} /></span>
            <h3 className="h4">{t('contact.sentTitle', { defaultValue: 'Got it, thanks!' })}</h3>
            <p style={{ fontSize: 17, lineHeight: 1.5 }}>{t('contact.sentA', { defaultValue: "We'll get back to you at" })} <b>{email}</b> {t('contact.sentB', { defaultValue: 'within 1 to 2 business days.' })}</p>
          </div>
        ) : (
          <form ref={formRef} className="form-card" onSubmit={submit} data-insight-form="contact">
            <div className="grid2">
              <label className="field"><span>{t('contact.name', { defaultValue: 'Your name' })} *</span>
                <input className="input" required value={name} onChange={(e) => setName(e.target.value)} placeholder={t('contact.phName', { defaultValue: 'Jane Smith' })} /></label>
              <label className="field"><span>{t('contact.email', { defaultValue: 'Email' })} *</span>
                <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('contact.phEmail', { defaultValue: 'you@example.com' })} /></label>
            </div>
            <div className="field"><span>{t('contact.interest', { defaultValue: "I'm interested in" })} *</span>
              <div className="interest">
                {options.map(([v, k, en]) => <button key={v} type="button" className={inquiry === v ? 'on' : ''} onClick={() => setInquiry(v)} aria-pressed={inquiry === v}>{t(k, { defaultValue: en })}</button>)}
              </div>
            </div>
            <label className="field"><span>{t('contact.businessName', { defaultValue: 'Business name (optional)' })}</span>
              <input className="input" value={business} onChange={(e) => setBusiness(e.target.value)} placeholder={t('contact.phBusiness', { defaultValue: 'Your shop, salon, restaurant, etc.' })} /></label>
            <label className="field"><span>{t('contact.message', { defaultValue: 'Message' })} *</span>
              <textarea className="input" required value={message} onChange={(e) => setMessage(e.target.value)} placeholder={t('contact.phMessage', { defaultValue: "Tell us a bit about what you're looking for..." })} /></label>
            {error && <div className="form-err">{error}</div>}
            <div className="btns">
              <button type="submit" className="btn b-ink" disabled={sending || !name.trim() || !email.trim() || !message.trim()}>
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : t('contact.send', { defaultValue: 'Send message' })}
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
