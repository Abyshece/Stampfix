import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import QRCode from 'react-qr-code';
import { CalendarHeart, Images, Loader2, MessageSquareHeart, ShoppingBag, Star, Store, Stamp, UtensilsCrossed, Wifi } from 'lucide-react';
import { GoogleOneTap } from '../components/GoogleOneTap';
import { SiteShell, BOOK_DEMO_URL, type NavActions } from './SiteShell';
import { LoginChoice, LoginDialog } from './LoginDialogs';
import { christmasOn, Holly, SantaHat, SnowGround } from '../components/ChristmasDecor';
import { HOMEPAGE_DEMO_URL } from '../components/RetentionSections';
import { submitContactMessage } from '../services/admin';
import { siteInsightsForm } from '../lib/siteInsights';
import { CardSlider } from './CardSlider';
import { LooksShowcase } from './LooksShowcase';
import { PhoneScreen } from './PhoneScreen';
import { tryDemoLink } from './TryDemoPage';
import { HomePricing } from './HomePricing';
import { useFoundingOffer } from '../lib/foundingOffer';
import { DrawCheck, RevealText, burst, shake, useTilt } from '../lib/motion';

const LookPhone = lazy(() => import('./LookPhone'));
/** The sample page behind the green hero button: any address that works as stampfix.app/demo/<kind>. */
const HERO_DEMO = 'korean-restaurants';
const HERO_COLOURS = { bg: '#B7F535' };

const P = '/brand/photos';
type Css = CSSProperties & Record<string, string | number>;

/** Beside the five in the photos; the use-cases page has them all. */
const INDUSTRIES = ['hairdresser', 'barbershop', 'nailStudio', 'spa', 'gym', 'yoga', 'iceCream', 'bar', 'foodTruck', 'dogGrooming', 'retail'] as const;

const QR_ITEMS = [
  ['join', 'Join your loyalty card'], ['menu', 'See your services and prices, and order'], ['review', 'Leave a Google review'], ['wifi', 'Connect to your Wi-Fi'],
  ['links', 'Find your website, online shop, delivery apps and socials'], ['stories', 'Watch your latest photos and videos'], ['feedback', 'Send you private feedback'], ['game', 'Play a quick game while they wait'],
] as const;

const SHOPS = [
  ['tRestaurants', 'Restaurants', 'waiters', '40% 50%'], ['tKitchens', 'Kitchens', 'chef', '30% 40%'], ['tCafes', 'Cafés', 'barista', '70% 50%'],
  ['tFlorists', 'Florists', 'bouquet', '50% 50%'], ['tBakeries', 'Bakeries', 'baker-oven', '50% 50%'],
] as const;

/** What Stampfix does, as pills under the hero's phone. */
const FEATURE_PILLS = [
  ['stamps', Stamp, 'Digital stamp cards'], ['page', Store, 'Business page'], ['menu', UtensilsCrossed, 'Online menu'],
  ['order', ShoppingBag, 'Table ordering'], ['reviews', Star, 'Google reviews'], ['winback', CalendarHeart, 'Win-back offers'],
  ['stories', Images, 'Photo and video stories'], ['feedback', MessageSquareHeart, 'Private feedback'], ['wifi', Wifi, 'Guest Wi-Fi'],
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

/** Google's "G", for the example Google reviews. */
function GoogleG() {
  return (
    <svg viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

interface Props {
  onEnterMerchantFlow: () => void;
  isAuthenticated?: boolean;
  onResumeMerchant?: () => void;
  autoOpenLoginChoice?: boolean;
}

/** The new home page. Same props and log-in behaviour as the classic LandingPage. */
export function HomePage({ onEnterMerchantFlow, isAuthenticated, onResumeMerchant, autoOpenLoginChoice }: Props) {
  const { t, i18n } = useTranslation();
  const [choice, setChoice] = useState(false);
  const [login, setLogin] = useState(false);
  useEffect(() => { if (autoOpenLoginChoice) setChoice(true); }, [autoOpenLoginChoice]);
  // Christmas decorations (20 Nov to 6 Jan); see ChristmasDecor.
  const xmas = christmasOn();
  const heroPhone = useTilt<HTMLDivElement>(9);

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
          <h1 className="display hero-h1"><RevealText text={t('site.home.h1', { defaultValue: 'The marketing and retention tool for your business.' })} /></h1>
          <p className="lead">{t('site.home.sub', { defaultValue: 'Stamp cards, offers and reviews, all from one QR code.' })}</p>
          <div className="btns mt">
            <button type="button" className="btn b-ink" onClick={onEnterMerchantFlow}><span className="mo-shimmer">{t('hero.startFree', { defaultValue: 'Launch your store for free' })}</span></button>
            <a className="btn b-lime" data-try-demo {...tryDemoLink(HERO_DEMO)}>{t('site.home.tryDemo', { defaultValue: 'Try the live demo' })}</a>
            <a className="h-demo" href={BOOK_DEMO_URL} target="_blank" rel="noopener noreferrer">{t('hero.bookDemo', { defaultValue: 'Book a demo' })} <span aria-hidden="true">→</span></a>
          </div>
          <p className="note-s">{t('site.home.note', { defaultValue: 'No credit card needed.' })}</p>
        </div>
        {/* The logo's square, circle and cross, each holding one part of the product. */}
        <div className="wrap">
          <div className="h-stage">
            <div className="h-sq">
              <img src={`${P}/owner-serving.webp`} alt="" />
            </div>
            <div className="h-ci">
              <div ref={heroPhone} className="look-phone mo-tilt" role="group" aria-label={t('site.home.altPage', { defaultValue: 'A café Business page on a phone' })}>
                <PhoneScreen autoScroll>
                  <Suspense fallback={<img src="/brand/pages/cafe-bold.webp" alt="" className="ph-wait" />}>
                    <LookPhone look="bold" colours={HERO_COLOURS} />
                  </Suspense>
                </PhoneScreen>
                <span className="island" aria-hidden="true" />
                {xmas && <SantaHat className="xmas-phone-hat" />}
                {xmas && <Holly className="xmas-holly" />}
              </div>
              <div className="h-plus">{t('site.home.plusOne', { defaultValue: '+1' })}<br />{t('site.home.stamp', { defaultValue: 'stamp' })}</div>
            </div>
            <div className="h-cr">
              <div className="h-qr">
                <QRCode value={HOMEPAGE_DEMO_URL} size={150} style={{ width: '100%', height: 'auto' }} fgColor="#373942" bgColor="#FBFBFD" />
                <b>{t('site.home.scanStamp', { defaultValue: 'Scan for your stamp' })}</b>
              </div>
            </div>
          </div>
          <ul className="h-pills">
            {FEATURE_PILLS.map(([k, Icon, en]) => <li key={k}><Icon size={17} aria-hidden="true" />{t(`site.home.pill.${k}`, { defaultValue: en })}</li>)}
          </ul>
        </div>
        {xmas && <SnowGround className="xmas-ground" />}
      </section>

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

      {/* One QR code */}
      <section className="band cream pad" data-home="qr">
        <div className="wrap split">
          <div className="h-panel h-panel-blue h-panel-duo">
            <img className="h-person" src={`${P}/phone-cream.webp`} alt="" />
            <div className="phone"><img src="/brand/pages/florist-bold.webp" alt={t('site.home.altPage2', { defaultValue: 'A florist Business page on a phone' })} /></div>
          </div>
          <div>
            <h2 className="display h2"><RevealText text={t('landing.qr.h2', { defaultValue: 'One QR code. Everything your customers need.' })} /></h2>
            <p className="lead mt">{t('landing.qr.sub', { defaultValue: 'Put one QR code on your counter, in your window or wherever customers wait. They land on your own page, and you can change what is on it any time, without reprinting.' })}</p>
            <ul className="ticks two mt">
              {QR_ITEMS.map(([k, en]) => <li key={k}>{t(`landing.qr.${k}`, { defaultValue: en })}</li>)}
            </ul>
          </div>
        </div>
      </section>

      {/* Try it: a phone opens the page, a computer shows the code to scan */}
      <section className="band cream pad" data-home="demo">
        <div className="wrap split">
          <div>
            <h2 className="display h2"><RevealText text={t('site.home.demoH', { defaultValue: 'See it the way your customers will.' })} /></h2>
            <p className="lead mt">{t('site.home.demoSub', { defaultValue: 'This is a sample restaurant. Look at the menu, get the stamp card and leave some feedback.' })}</p>
            <p className="mt-s hide-s" style={{ fontWeight: 600 }}>{t('landing.ret.demo.how', { defaultValue: 'Open your camera, hold it over the code and tap the link that appears.' })}</p>
            <div className="btns mt"><a className="btn b-ink" href={HOMEPAGE_DEMO_URL} target="_blank" rel="noopener noreferrer">{t('landing.ret.demo.open', { defaultValue: 'Open the demo page' })} <span className="arr" aria-hidden="true">→</span></a></div>
          </div>
          <div className="h-panel h-panel-lime hide-s">
            <div className="qrbig"><QRCode value={HOMEPAGE_DEMO_URL} size={248} fgColor="#373942" bgColor="#FBFBFD" /></div>
            <div className="h-plus">{t('site.home.try1', { defaultValue: 'Try it' })}<br />{t('site.home.try2', { defaultValue: 'now' })}</div>
          </div>
        </div>
      </section>

      {/* Loyalty card */}
      <section className="band cream pad" data-home="loyalty">
        <div className="wrap split">
          <div className="h-panel h-panel-cards" aria-hidden="true">
            <img src={`${P}/cafe-customer.webp`} alt="" />
            <span className="haze" />
            <CardSlider />
          </div>
          <div>
            <h2 className="display h2"><RevealText text={t('landing.ret.loy.h2', { defaultValue: 'A digital loyalty card your customers actually keep.' })} /></h2>
            <p className="lead mt">{t('landing.ret.loy.sub', { defaultValue: 'Once they are on your page for the menu or the Wi-Fi, joining your loyalty card is one more tap. No app to download, just a name and an email and they are in. Their stamp card goes straight to Apple Wallet or Google Wallet.' })}</p>
            <ul className="ticks mt">
              <li>{t('site.home.loy1', { defaultValue: 'The card updates itself after every stamp, so customers always see where they stand.' })}</li>
              <li>{t('landing.ret.loy.b2', { defaultValue: 'Your logo, your colours, your reward. Eight stamps for a coffee or ten for a lunch, you decide.' })}</li>
              <li>{t('landing.ret.loy.b4', { defaultValue: 'See who comes back, how often, and when they have earned a reward.' })}</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Win back: the one blue moment */}
      <section className="band cream pad" data-home="winback">
        <div className="wrap h-blue">
          <div className="split">
            <div>
              <h2 className="display h2"><RevealText text={t('site.home.winH', { defaultValue: 'Bring back the ones who stopped coming.' })} /></h2>
              <p className="lead mt">{t('site.home.winSub', { defaultValue: 'Your message lands on their lock screen, sent from their stamp card. No email list and no ad budget.' })}</p>
              <ul className="ticks mt">
                <li>{t('site.home.win1', { defaultValue: 'When someone has not visited for a while' })}</li>
                <li>{t('site.home.win2', { defaultValue: 'When a reward is ready, or only a stamp or two away' })}</li>
                <li>{t('site.home.win3', { defaultValue: 'On a quiet afternoon, whenever you want to send one' })}</li>
              </ul>
              <p className="mt">{t('site.home.winThen', { defaultValue: 'Then you see how many came back.' })}</p>
              <div className="btns mt"><a className="btn b-lime" href="/products/campaigns">{t('site.home.winCta', { defaultValue: 'See how campaigns work' })} <span className="arr" aria-hidden="true">→</span></a></div>
              <p className="h-small mt-s">{t('site.home.winNote', { defaultValue: 'Reaches customers who have your card in Apple Wallet and agreed to receive marketing.' })}</p>
            </div>
            <img className="h-lock" src={`/products/${i18n.language.startsWith('de') ? 'de' : 'en'}/lockscreen.webp`} width={496} height={920} loading="lazy" alt={t('site.home.winAlt', { defaultValue: 'A phone’s lock screen with a message from a café: Your free coffee is waiting. Show your card at the counter!' })} />
          </div>
        </div>
      </section>

      {/* Feedback */}
      <section className="band cream pad" data-home="feedback">
        <div className="wrap split">
          <div className="h-panel h-panel-photo" aria-hidden="true">
            <img className="h-fill" src={`${P}/woman-pizza.webp`} alt="" />
            <div className="fb">
              <span className="ex">{t('site.home.examples', { defaultValue: 'Examples' })}</span>
              {[1, 2, 3].map((n) => (
                <div key={n} className="m">
                  <div className="top">
                    <span className="src">{n === 2 ? <><MessageSquareHeart />{t('site.home.anonFeedback', { defaultValue: 'Anonymous feedback' })}</> : <><GoogleG />{t('site.home.googleReview', { defaultValue: 'Google review' })}</>}</span>
                    <small>{t(`landing.ret.fb.i${n}When`, { defaultValue: ['Today, 12:40', 'Yesterday, 19:12', 'Monday, 09:05'][n - 1] })}</small>
                  </div>
                  <span className="stars">{[1, 2, 3, 4, 5].map((s) => <Star key={s} className={s > [5, 4, 5][n - 1] ? 'off' : undefined} />)}</span>
                  <p>{t(`landing.ret.fb.i${n}`, { defaultValue: ['Excellent service, we will be back soon!', 'The burger was great. The wait was a little long though.', 'Best cappuccino in town and lovely staff.'][n - 1] })}</p>
                </div>
              ))}
            </div>
          </div>
          <div>
            <h2 className="display h2"><RevealText text={t('landing.ret.fb.h2', { defaultValue: 'Catch the bad review before it catches you.' })} /></h2>
            <p className="lead mt">{t('site.home.fbSub', { defaultValue: 'Customers can tell you in private what went wrong, or review you on Google, from the same page.' })}</p>
            <ul className="ticks mt">
              <li>{t('site.home.fb1', { defaultValue: 'Private feedback lands in your Stampfix inbox, so you hear about a problem while you can still fix it.' })}</li>
              <li>{t('site.home.fb2', { defaultValue: 'Customers stay anonymous, so they tell you what they really think.' })}</li>
              <li>{t('site.home.fb3', { defaultValue: 'Your Google review button is one tap away, for every customer.' })}</li>
            </ul>
          </div>
        </div>
      </section>

      <LooksShowcase onSeeAll={onEnterMerchantFlow} />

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

      <HomePricing onStart={onEnterMerchantFlow} />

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
