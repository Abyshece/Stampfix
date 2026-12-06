import { useEffect, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import QRCode from 'react-qr-code';
import { Loader2 } from 'lucide-react';
import { SiteShell, BOOK_DEMO_URL, useFitShots, type NavActions } from './SiteShell';
import { LoginChoice, LoginDialog } from './LoginDialogs';
import { ClaimShop } from './ClaimShop';
import { TrustpilotWidget } from '../components/TrustpilotWidget';
import { HOMEPAGE_DEMO_URL } from '../components/RetentionSections';
import { submitContactMessage } from '../services/admin';
import { siteInsightsForm } from '../lib/siteInsights';

const P = '/brand/photos';
const IG_URL = 'https://www.instagram.com/stampfix.app/';
type Css = CSSProperties & Record<string, string | number>;

/** Split "One QR code. Every reason to come back." into its two sentences (also works in German). */
function twoParts(s: string): [string, string] {
  const i = s.indexOf('. ');
  return i < 0 ? [s, ''] : [s.slice(0, i + 1), s.slice(i + 2)];
}

const INDUSTRIES = [
  ['cafe', '☕'], ['restaurant', '🍽️'], ['bakery', '🥐'], ['iceCream', '🍦'], ['snackBar', '🌮'], ['pizzeria', '🍕'],
  ['bar', '🍸'], ['florist', '🌸'], ['nailStudio', '💅'], ['hairdresser', '✂️'], ['barbershop', '💈'], ['tattoo', '🎨'],
  ['gym', '💪'], ['retail', '🛍️'], ['doner', '🥙'], ['bubbleTea', '🧋'], ['foodTruck', '🚚'], ['lashBrow', '👁️'],
  ['spa', '💆'], ['carWash', '🚗'], ['dogGrooming', '🐶'], ['dryCleaner', '👔'], ['yoga', '🧘'],
] as const;

const GROUPS = [
  { key: 'loyalty', band: 'butter', title: 'Loyalty cards', items: ['Stamp cards in Apple and Google Wallet', 'No app to download, no paper to lose', 'Your phone is the scanner, no hardware', 'Your logo, colours and stamp icons', 'Stamp limits that stop cheating', 'Lost cards found again in seconds'] },
  { key: 'page', band: 'tomato', title: 'Business page', items: ['One QR code for everything', 'Services, prices, Wi-Fi and Google reviews', 'Website, online shop, delivery apps and socials', 'Stories with your photos and videos', 'Private feedback and a quick game', 'Change it any time, no reprinting'] },
  { key: 'marketing', band: 'mint', title: 'Marketing and win-back', items: ['Offers on the lock screen', 'Reminders when customers are nearby', 'Ready-made “we miss you” offers', 'See who has stopped coming', 'Coupons for orders', 'Marketing consent collected for you'] },
  { key: 'deals', band: 'pink', title: 'Deals marketplace', items: ['List a deal in a minute', 'Percent off, amount off, free item or 2 for 1', 'Set the dates, days and hours', 'Shown on the Stampfix deals page', 'Found by city and business type', 'Free on every plan'] },
  { key: 'insights', band: 'sky', title: 'Insights and results', items: ['Know who your regulars are', 'Visits, rewards and retention', 'Average spend and campaign returns', 'Customer list and activity log', 'Export your data any time'] },
  { key: 'shop', band: 'cream', title: 'Built for your shop', items: ['Staff accounts you control', 'Multiple locations', 'Print-ready posters and QR codes', 'Live in a few minutes', 'GDPR handled for you', 'English and German'] },
] as const;

const QR_ITEMS = [
  ['join', 'Join your loyalty card'], ['menu', 'See your services and prices, and order'], ['review', 'Leave a Google review'], ['wifi', 'Connect to your Wi-Fi'],
  ['links', 'Find your website, online shop, delivery apps and socials'], ['stories', 'Watch your latest photos and videos'], ['feedback', 'Send you private feedback'], ['game', 'Play a quick game while they wait'],
] as const;

const TIMELINE = [
  { key: 'scan', band: 'butter', when: 'At the table', title: 'Scan', text: 'One scan of your QR code. No app to download.' },
  { key: 'member', band: 'tomato', when: 'In seconds', title: 'Loyalty member', text: 'Their card goes straight into Apple Wallet or Google Wallet.' },
  { key: 'welcome', band: 'mint', when: 'The next day', title: 'Welcome message', text: 'A thank-you on their phone brings them back for a second visit.' },
  { key: 'birthday', band: 'pink', when: 'Before their birthday', title: 'Birthday treat', text: 'A treat arrives in time to celebrate with you.', soon: true },
  { key: 'winback', band: 'sky', when: 'When they go quiet', title: 'Win-back', text: 'Guests who stop visiting get a reason to return.' },
] as const;

const AUTOS = [
  { key: 'welcome', title: 'Welcome message', when: 'A day after joining' },
  { key: 'almost', title: 'One stamp away', when: 'When the reward is close' },
  { key: 'winback', title: 'Win-back', when: 'After 30 days away' },
  { key: 'birthday', title: 'Birthday treat', when: '5 days before their birthday', soon: true },
  { key: 'review', title: 'Google review request', when: '2 hours after good feedback', soon: true },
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
  useFitShots();

  const actions: NavActions = isAuthenticated && onResumeMerchant
    ? { onDashboard: onResumeMerchant, onStart: onEnterMerchantFlow }
    : { onLogin: () => setChoice(true), onStart: onEnterMerchantFlow };
  const soon = <span className="soon">{t('site.soon', { defaultValue: 'Soon' })}</span>;
  const [scanA, scanB] = twoParts(t('landing.ret.band.h2', { defaultValue: 'One scan. Everything that matters.' }));

  return (
    <SiteShell band="tomato" button="b-ink" actions={actions} insightsPath="/">
      {choice && <LoginChoice onClose={() => setChoice(false)} onMerchant={() => { setChoice(false); setLogin(true); }} />}
      {login && <LoginDialog onClose={() => setLogin(false)} onSignup={onEnterMerchantFlow} />}

      {/* Hero */}
      <section className="band tomato" data-home="hero">
        <div className="wrap">
          <div className="hero-grid">
            <div>
              <span className="eyebrow">{t('site.home.eyebrow', { defaultValue: 'For cafés, bakeries, salons and every shop with a counter' })}</span>
              <h1 className="display hero-h1">
                <span className="c-cream">{t('site.home.h1a', { defaultValue: 'One QR code.' })}</span><br />{t('site.home.h1b', { defaultValue: 'Your whole shop.' })}
              </h1>
              <p className="lead mt" style={{ maxWidth: 600 }}>{t('hero.sub2', { defaultValue: 'Loyalty cards in Apple and Google Wallet, one QR code for your services, Wi-Fi and reviews, and offers that bring people back. Everything a local business needs, in one place.' })}</p>
              <div className="mt"><ClaimShop onStart={onEnterMerchantFlow} /></div>
              <div className="btns" style={{ marginTop: 10 }}>
                <a className="btn b-line sm" href={BOOK_DEMO_URL} target="_blank" rel="noopener noreferrer">{t('hero.bookDemo', { defaultValue: 'Book a demo' })}</a>
                <span className="note-s" style={{ marginTop: 0 }}>{t('site.home.note', { defaultValue: 'No credit card, debit card or PayPal required. A demo takes just 10 to 12 minutes over Google Meet.' })}</span>
              </div>
            </div>
            <div className="collage scale-s">
              <div className="shot" style={{ position: 'absolute', left: 0, top: 10 }}>
                <div className="back round" style={{ width: 420, height: 420, background: 'var(--butter)', left: -30, top: 120 }} />
                <div className="pic arch" style={{ width: 360, height: 520 }}><img src={`${P}/owner-serving.webp`} alt="" style={{ objectPosition: '25% 50%' }} /></div>
                <span className="tag" style={{ left: 20, top: 24 }}><i className="sq" style={{ '--s': '10px', color: 'var(--tomato)' } as Css} />{t('site.home.tagCounter', { defaultValue: 'Made for the counter' })}</span>
              </div>
              <div className="phone" style={{ position: 'absolute', right: 0, top: 80, width: 256, height: 552, zIndex: 2 }}>
                <img src="/brand/pages/cafes.webp" alt={t('site.home.altPage', { defaultValue: 'A café Business page on a phone' })} />
              </div>
              <div className="sticker" style={{ left: -20, bottom: -20, transform: 'rotate(-7deg)' }}>
                <div className="mk"><i className="sq" /><i className="ci" /><i className="cr" /></div>
                <div className="q"><QRCode value={HOMEPAGE_DEMO_URL} size={140} style={{ width: '100%', height: '100%' }} /></div>
                <div className="t">{t('site.home.scanStamp', { defaultValue: 'Scan for your stamp' })}</div>
              </div>
              <div className="pop" style={{ right: 200, top: 24, width: 118, height: 118, fontSize: 21, transform: 'rotate(10deg)' }}>
                {t('site.home.plusOne', { defaultValue: '+1' })}<br />{t('site.home.stamp', { defaultValue: 'stamp' })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust and numbers */}
      <section className="band ink pad-s" data-home="trust">
        <div className="wrap">
          <div className="tp-box"><TrustpilotWidgetInline /></div>
          <div className="grid3 center mt-l">
            <div className="stat"><div className="n c-butter">2.5x</div><div className="l">{t('social.retention', { defaultValue: 'Increase in retention' })}</div></div>
            <div className="stat"><div className="n c-pink">0</div><div className="l">{t('social.apps', { defaultValue: 'Apps to download' })}</div></div>
            <div className="stat"><div className="n c-mint">1</div><div className="l">{t('social.oneQr', { defaultValue: 'QR code for everything' })}</div></div>
          </div>
        </div>
      </section>

      {/* Sound familiar? */}
      <section className="band cream pad" data-home="familiar">
        <div className="wrap split wide-r">
          <div>
            <h2 className="display h2">{t('landing.familiar.h2', { defaultValue: 'Sound familiar?' })}</h2>
            <div className="shot mt-l" style={{ width: 420, height: 420 }}>
              <div className="back rsq" style={{ width: 300, height: 300, background: 'var(--pink)', right: -10, bottom: -14, transform: 'rotate(8deg)' }} />
              <div className="pic round" style={{ width: 380, height: 380 }}><img src={`${P}/baker-oven.webp`} alt="" /></div>
              <span className="tag" style={{ left: 10, bottom: 30 }}><i className="ci" style={{ '--s': '10px', color: 'var(--plum)' } as Css} />{t('site.home.tagBusy', { defaultValue: 'Busy hands, no time for paper' })}</span>
            </div>
          </div>
          <div className="grid2" style={{ gridTemplateColumns: '1fr' }}>
            {([['tomato', ''], ['plum', 'c-butter'], ['teal', 'c-pink']] as const).map(([band, c], i) => (
              <div key={band} className={`card ${band}`}>
                <div className={`h4 ${c}`}>{t(`landing.familiar.q${i}`, { defaultValue: ['Who are your regulars?', 'Do you notice when they stop coming?', 'How many tools are you paying for?'][i] })}</div>
                <p>{t(`landing.familiar.a${i}`, { defaultValue: ['Most shops could not name their top 20 customers. Stampfix shows you who they are, how often they come and what they spend.', 'When a regular goes quiet, Stampfix spots it and prepares a “we miss you” offer you can send in one tap, then shows you who came back.', 'A loyalty app, a QR code for your price list, a link page, an ordering tool. Stampfix is one login, one QR code and one flat price.'][i] })}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* One QR code */}
      <section className="band mint pad" data-home="qr">
        <div className="wrap split">
          <div className="shot" style={{ height: 600 }}>
            <div className="back round" style={{ width: 460, height: 460, background: 'var(--butter)', left: 10, top: 70 }} />
            <div className="pic melt" style={{ position: 'absolute', left: 0, top: 30, width: 420, height: 570, borderRadius: '0 0 36px 36px' }}><img src={`${P}/phone-cream.webp`} alt="" style={{ objectPosition: '50% 20%' }} /></div>
            <div className="phone" style={{ position: 'absolute', right: 0, top: 40, width: 240, height: 518, zIndex: 2 }}><img src="/brand/pages/florists.webp" alt={t('site.home.altPage2', { defaultValue: 'A florist Business page on a phone' })} /></div>
          </div>
          <div>
            <h2 className="display h2">{t('landing.qr.h2', { defaultValue: 'One QR code. Everything your customers need.' })}</h2>
            <p className="lead mt">{t('landing.qr.sub', { defaultValue: 'Put one QR code on your counter, in your window or wherever customers wait. They land on your own page, and you can change what is on it any time, without reprinting.' })}</p>
            <ul className="ticks mt" style={{ gridTemplateColumns: '1fr 1fr', gap: '12px 22px' }}>
              {QR_ITEMS.map(([k, en]) => <li key={k}>{t(`landing.qr.${k}`, { defaultValue: en })}</li>)}
            </ul>
          </div>
        </div>
      </section>

      {/* Loyalty card */}
      <section className="band butter pad" data-home="loyalty">
        <div className="wrap split">
          <div className="passbox scale-s" style={{ position: 'relative', height: 560 }} aria-hidden="true">
            <div className="shot" style={{ position: 'absolute', right: 0, top: 0 }}><div className="back round" style={{ width: 300, height: 300, background: 'var(--plum)', left: -24, top: 24 }} /><div className="pic round" style={{ width: 290, height: 290 }}><img src={`${P}/friends-phone.webp`} alt="" style={{ objectPosition: '50% 40%' }} /></div></div>
            <div className="pass" style={{ position: 'absolute', left: 0, top: 210, background: 'var(--pink)', transform: 'rotate(-4deg)', zIndex: 2 }}>
              <div className="top"><span className="lg">☕</span><b>Café Luna</b><small>{t('site.home.stamps', { defaultValue: 'Stamps' })}<strong>6/8</strong></small></div>
              <div className="stamps">{Array.from({ length: 8 }, (_, i) => <i key={i} className={i < 6 ? 'on' : ''}>{i < 6 ? '✓' : ''}</i>)}</div>
              <div className="reward"><span>{t('site.home.passReward', { defaultValue: '8 stamps = a free coffee' })}</span><span className="q"><QRCode value={HOMEPAGE_DEMO_URL} size={42} style={{ width: '100%', height: '100%' }} /></span></div>
            </div>
          </div>
          <div>
            <h2 className="display h2 c-plum">{t('landing.ret.loy.h2', { defaultValue: 'A digital loyalty card your customers actually keep.' })}</h2>
            <p className="lead mt">{t('landing.ret.loy.sub', { defaultValue: 'Once they are on your page for the menu or the Wi-Fi, joining your loyalty card is one more tap. No app to download, just a name and an email and they are in. Their stamp card goes straight to Apple Wallet or Google Wallet.' })}</p>
            <ul className="ticks mt">
              <li>{t('landing.ret.loy.b1', { defaultValue: 'The card updates itself after every stamp, so guests always see where they stand.' })}</li>
              <li>{t('landing.ret.loy.b2', { defaultValue: 'Your logo, your colours, your reward. Eight stamps for a coffee or ten for a lunch, you decide.' })}</li>
              <li>{t('landing.ret.loy.b3', { defaultValue: 'Tiered rewards: five stamps for a cookie, ten for a coffee, fifteen for brunch.' })} {soon}</li>
              <li>{t('landing.ret.loy.b4', { defaultValue: 'See who comes back, how often, and when they have earned a reward.' })}</li>
            </ul>
          </div>
        </div>
      </section>

      {/* A full CRM */}
      <section className="band plum pad" data-home="crm">
        <div className="wrap">
          <div className="split wide-l">
            <div>
              <h2 className="display h2 c-butter">{t('landing.ret.tl.h2', { defaultValue: 'A full CRM, built into every scan.' })}</h2>
              <p className="lead mt" style={{ opacity: 0.9 }}>{t('landing.ret.tl.sub', { defaultValue: 'Guests scan your QR code and join your loyalty card in seconds. From then on, Stampfix keeps them coming back for you, automatically.' })}</p>
            </div>
            <div className="shot hide-s" style={{ justifySelf: 'end', width: 330, height: 330 }}>
              <div className="back round" style={{ width: 330, height: 330, background: 'var(--tomato)', left: 26, top: 20 }} />
              <div className="pic round" style={{ width: 320, height: 320 }}><img src={`${P}/cafe-phone.webp`} alt="" style={{ objectPosition: '55% 40%' }} /></div>
              <span className="tag" style={{ left: -10, bottom: 40 }}>{t('site.home.tagJoined', { defaultValue: 'Joined in seconds' })}</span>
            </div>
          </div>
          <ol className="tl mt-l">
            {TIMELINE.map((s, i) => (
              <li key={s.key} className={`step ${s.band}`}>
                <div className="when">{t(`landing.ret.tl.${s.key}When`, { defaultValue: s.when })}</div>
                <div className="what">{t(`landing.ret.tl.${s.key}Title`, { defaultValue: s.title })}{'soon' in s && soon}</div>
                <p>{t(`landing.ret.tl.${s.key}Text`, { defaultValue: s.text })}</p>
                <div className="n b-ink">{i + 1}</div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Messages on autopilot */}
      <section className="band teal pad" data-home="autopilot">
        <div className="wrap split rev">
          <div>
            <h2 className="display h2 c-pink">{t('landing.ret.auto.h3', { defaultValue: 'Messages on autopilot.' })}</h2>
            <p className="lead mt" style={{ opacity: 0.9 }}>{t('landing.ret.auto.sub', { defaultValue: 'Switch on the messages you want, once. Stampfix sends each one to the right guest at the right moment, while you get on with running your business.' })}</p>
            <div className="auto mt">
              {AUTOS.map((a) => (
                <div key={a.key} className="row"><b>{t(`landing.ret.auto.${a.key}`, { defaultValue: a.title })}{'soon' in a && soon}</b><span>{t(`landing.ret.auto.${a.key}When`, { defaultValue: a.when })}</span></div>
              ))}
            </div>
            <h3 className="h4 mt-l c-mint">{t('landing.ret.camp.h3', { defaultValue: 'Your own campaigns, to the right guests.' })}</h3>
            <p className="mt-s" style={{ fontSize: 18, lineHeight: 1.5, opacity: 0.9 }}>{t('landing.ret.camp.sub', { defaultValue: 'Choose a group of guests, write your offer and decide when it goes out. Send it now, or schedule it for the moment that suits you.' })}</p>
          </div>
          <div className="lockbox">
            <div className="lock" style={{ marginInline: 'auto' }} aria-hidden="true">
              <div className="screen">
                <div className="time"><small>{t('site.home.lockDay', { defaultValue: 'Tuesday 9 December' })}</small><b>14:02</b></div>
                <div className="note" style={{ top: 290 }}><div className="h"><span className="ap">■</span>Wallet<span className="w">{t('site.home.now', { defaultValue: 'now' })}</span></div><b>Café Luna</b><p>{t('site.home.n1', { defaultValue: 'Tuesday treat: double stamps until 3 pm ☕' })}</p></div>
                <div className="note" style={{ top: 396, transform: 'scale(.96)' }}><div className="h"><span className="ap" style={{ background: 'var(--plum)' }}>●</span>Wallet<span className="w">{t('site.home.ago', { defaultValue: '2 h ago' })}</span></div><b>Golden Crust Bakery</b><p>{t('site.home.n2', { defaultValue: 'One stamp to go: your free pastry is waiting.' })}</p></div>
                <div className="note" style={{ top: 496, transform: 'scale(.92)', opacity: 0.9 }}><div className="h"><span className="ap" style={{ background: 'var(--teal)' }}>✕</span>Wallet<span className="w">{t('site.home.mon', { defaultValue: 'Mon' })}</span></div><b>Cut &amp; Co</b><p>{t('site.home.n3', { defaultValue: 'We miss you! 20% off your next cut this week.' })}</p></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feedback */}
      <section className="band pink pad" data-home="feedback">
        <div className="wrap split rev">
          <div>
            <h2 className="display h2 c-plum">{t('landing.ret.fb.h2', { defaultValue: 'Catch the bad review before it catches you.' })}</h2>
            <p className="lead mt">{t('landing.ret.fb.sub', { defaultValue: 'Honest feedback lands in your Stampfix inbox. Happy guests find your Google review button right on your page.' })}</p>
            <ul className="ticks mt">
              <li>{t('landing.ret.fb.b1', { defaultValue: 'A bad experience comes to you privately, before it ends up on Google. You hear about it first, while you can still fix it.' })}</li>
              <li>{t('landing.ret.fb.b2', { defaultValue: 'Guests stay anonymous, so they tell you what they really think.' })}</li>
              <li>{t('landing.ret.fb.b3', { defaultValue: 'Your Google review button sits on your page, one tap away for happy guests.' })}</li>
              <li>{t('landing.ret.fb.b4', { defaultValue: 'A free stamp for guests who leave feedback, turning a one-off visit into a returning customer.' })} {soon}</li>
            </ul>
          </div>
          <div style={{ position: 'relative' }} data-fit aria-hidden="true">
            <div className="shot" style={{ width: 420, height: 470, marginLeft: 'auto' }}>
              <div className="back rsq" style={{ width: 330, height: 330, background: 'var(--tomato)', right: -20, top: -20, transform: 'rotate(6deg)' }} />
              <div className="pic arch" style={{ width: 400, height: 470 }}><img src={`${P}/woman-pizza.webp`} alt="" /></div>
            </div>
            <div className="fb" style={{ position: 'absolute', left: 0, bottom: -40, width: 330, zIndex: 3 }}>
              {[1, 2, 3].map((n) => (
                <div key={n} className="m"><small>{t(`landing.ret.fb.i${n}When`, { defaultValue: ['Today, 12:40', 'Yesterday, 19:12', 'Monday, 09:05'][n - 1] })}</small><p>{t(`landing.ret.fb.i${n}`, { defaultValue: ['Excellent service, we will be back soon!', 'The burger was great. The wait was a little long though.', 'Best cappuccino in town and lovely staff.'][n - 1] })}</p></div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Everything you need */}
      <section className="band plum pad" data-home="platform">
        <div className="deco ci" style={{ '--s': '300px', right: -120, top: -120, color: 'rgba(255,212,71,.12)' } as Css} />
        <div className="wrap">
          <div className="split" style={{ alignItems: 'end' }}>
            <h2 className="display h2 c-butter">{t('landing.platform.h2', { defaultValue: 'Everything you need to bring customers back' })}</h2>
            <p className="lead" style={{ opacity: 0.9 }}>{t('landing.platform.sub', { defaultValue: 'More than 30 tools that usually come from five different apps. In Stampfix they share one login, one QR code and one flat price.' })}</p>
          </div>
          <div className="grid3 mt-l">
            {GROUPS.map((g) => (
              <div key={g.key} className={`card ${g.band}`}>
                <div className="h4">{t(`landing.platform.${g.key}.t`, { defaultValue: g.title })}</div>
                <ul className="ticks">
                  {g.items.map((it, i) => <li key={it}>{t(`landing.platform.${g.key}.i${i}`, { defaultValue: it })}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Made for your shop */}
      <section className="band butter pad" data-home="shops">
        <div className="wrap">
          <div className="center">
            <h2 className="display h2 c-plum">{t('shops.heading', { defaultValue: 'Made for your shop' })}</h2>
            <p className="lead mt-s" style={{ maxWidth: 640, marginInline: 'auto' }}>{t('shops.subtitle', { defaultValue: 'Whether you run a café, bakery, salon or gym, Stampfix adapts to your business.' })}</p>
          </div>
          <div className="mosaic mt-l hide-s">
            <div className="shot" style={{ position: 'absolute', left: 0, top: 40 }}><div className="back rsq" style={{ width: 200, height: 200, background: 'var(--tomato)', left: -18, top: -18 }} /><div className="pic arch" style={{ width: 240, height: 340 }}><img src={`${P}/waiters.webp`} alt="" style={{ objectPosition: '40% 50%' }} /></div><span className="tag" style={{ left: 16, bottom: -16 }}>{t('site.home.tRestaurants', { defaultValue: 'Restaurants' })}</span></div>
            <div className="shot" style={{ position: 'absolute', left: 270, top: 180 }}><div className="back round" style={{ width: 250, height: 250, background: 'var(--plum)', right: -20, top: -20 }} /><div className="pic round" style={{ width: 250, height: 250 }}><img src={`${P}/chef.webp`} alt="" style={{ objectPosition: '30% 40%' }} /></div><span className="tag" style={{ left: 30, bottom: 0 }}>{t('site.home.tKitchens', { defaultValue: 'Kitchens' })}</span></div>
            <div className="shot" style={{ position: 'absolute', left: 540, top: 0 }}><div className="back round" style={{ width: 180, height: 180, background: 'var(--mint)', right: -30, bottom: -24 }} /><div className="pic rsq" style={{ width: 230, height: 300 }}><img src={`${P}/barista.webp`} alt="" style={{ objectPosition: '70% 50%' }} /></div><span className="tag" style={{ left: 16, bottom: -16 }}>{t('site.home.tCafes', { defaultValue: 'Cafés' })}</span></div>
            <div className="shot" style={{ position: 'absolute', left: 800, top: 150 }}><div className="back rsq" style={{ width: 220, height: 220, background: 'var(--pink)', left: -20, bottom: -20, transform: 'rotate(-8deg)' }} /><div className="pic arch" style={{ width: 220, height: 320 }}><img src={`${P}/bouquet.webp`} alt="" /></div><span className="tag" style={{ left: 16, bottom: -16 }}>{t('site.home.tFlorists', { defaultValue: 'Florists' })}</span></div>
            <div className="shot" style={{ position: 'absolute', right: 0, top: 30 }}><div className="back round" style={{ width: 220, height: 220, background: 'var(--sky)', left: -26, top: -20 }} /><div className="pic round" style={{ width: 220, height: 220 }}><img src={`${P}/baker-oven.webp`} alt="" /></div><span className="tag" style={{ left: 24, bottom: -6 }}>{t('site.home.tBakeries', { defaultValue: 'Bakeries' })}</span></div>
          </div>
          <div className="mosaic-s show-s mt-l">
            <div className="m tomato arch"><img src={`${P}/waiters.webp`} alt="" style={{ objectPosition: '40% 50%' }} /><span className="tag">{t('site.home.tRestaurants', { defaultValue: 'Restaurants' })}</span></div>
            <div className="m plum"><img src={`${P}/chef.webp`} alt="" style={{ objectPosition: '30% 40%' }} /><span className="tag">{t('site.home.tKitchens', { defaultValue: 'Kitchens' })}</span></div>
            <div className="m mint"><img src={`${P}/barista.webp`} alt="" style={{ objectPosition: '70% 50%' }} /><span className="tag">{t('site.home.tCafes', { defaultValue: 'Cafés' })}</span></div>
            <div className="m pink arch"><img src={`${P}/bouquet.webp`} alt="" /><span className="tag">{t('site.home.tFlorists', { defaultValue: 'Florists' })}</span></div>
          </div>
          <div className="chips mt-l">
            {INDUSTRIES.map(([k, icon]) => <span key={k}>{icon} {t(`industries.${k}`)}</span>)}
          </div>
        </div>
      </section>

      {/* Works with what you already have */}
      <section className="band mint pad" data-home="works">
        <div className="wrap">
          <div className="split" style={{ alignItems: 'end' }}>
            <h2 className="display h2">{t('landing.ret.works.h2', { defaultValue: 'Works with what you already have.' })}</h2>
            <div className="shot hide-s" style={{ justifySelf: 'end', width: 420, height: 260 }}>
              <div className="back pillv" style={{ width: 420, height: 200, background: 'var(--plum)', left: 24, top: 40 }} />
              <div className="pic pillv" style={{ width: 420, height: 240 }}><img src={`${P}/waiters.webp`} alt="" style={{ objectPosition: '50% 45%' }} /></div>
            </div>
          </div>
          <div className="grid2 mt-l">
            <div className="card white">
              <div className="h4">{t('landing.ret.works.linksH', { defaultValue: 'Your ordering, delivery and social pages, one tap away.' })}</div>
              <p>{t('landing.ret.works.linksP', { defaultValue: 'Already use online ordering, a delivery app or Instagram? Add them to your Stampfix page and guests open them from the same scan as your menu and rewards.' })}</p>
              <div className="btns mt">
                {([['Lieferando', 'mint'], ['Wolt', 'butter'], ['Uber Eats', 'pink'], ['Instagram', 'sky'], ['TikTok', 'cream']] as const).map(([n, c]) => <span key={n} className="tpill" style={{ background: `var(--${c})` }}>{n}</span>)}
                <span className="tpill" style={{ background: 'var(--mint)' }}>{t('site.home.yourShop', { defaultValue: 'Your online shop' })}</span>
              </div>
            </div>
            <div className="card ink">
              <div className="h4 c-mint">{t('landing.ret.works.moveH', { defaultValue: 'Already have a stamp card? We’ll move it over for you.' })} <span className="soon">{t('site.soon', { defaultValue: 'Soon' })}</span></div>
              <p style={{ opacity: 0.9 }}>{t('landing.ret.works.moveP', { defaultValue: 'Send us what you have and we’ll bring your customers and their stamps across, so nobody loses a stamp and you don’t start from zero.' })}</p>
              <ol className="steps3 mt" style={{ color: 'var(--cream)' }}>
                <li>{t('landing.ret.works.m1', { defaultValue: 'Send us your customer list or export' })}</li>
                <li>{t('landing.ret.works.m2', { defaultValue: 'We bring your customers and their stamps across' })}</li>
                <li>{t('landing.ret.works.m3', { defaultValue: 'You carry on, with nothing lost' })}</li>
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* Demo QR */}
      <section className="band sky pad" data-home="demo">
        <div className="wrap split">
          <div>
            <h2 className="display h2">{t('landing.ret.demo.h2', { defaultValue: 'Everything the big chains have. Yours in minutes.' })}</h2>
            <p className="lead mt">{t('landing.ret.demo.sub', { defaultValue: 'Scan the code with your phone to see a Business page the way your guests will see it.' })}</p>
            <p className="mt-s" style={{ fontWeight: 600 }}>{t('landing.ret.demo.how', { defaultValue: 'Open your camera, hold it over the code and tap the link that appears.' })}</p>
            <div className="btns mt"><a className="btn b-ink" href={HOMEPAGE_DEMO_URL} target="_blank" rel="noopener noreferrer">{t('landing.ret.demo.open', { defaultValue: 'Open the demo page' })}</a></div>
            <div className="card white mt-l" style={{ padding: '22px 24px', maxWidth: 520 }}><b>{t('landing.ret.demo.insta', { defaultValue: 'Type your Instagram handle and watch your page build itself.' })}</b> {soon}</div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', position: 'relative' }}>
            <div className="deco round" style={{ width: 380, height: 380, background: 'var(--butter)', borderRadius: '50%', left: '50%', top: '50%', transform: 'translate(-40%,-46%)' }} />
            <div className="qrbig" style={{ position: 'relative' }}><QRCode value={HOMEPAGE_DEMO_URL} size={248} /></div>
            <div className="pop" style={{ right: 40, top: -20, width: 110, height: 110, fontSize: 19, background: 'var(--tomato)' }}>{t('site.home.try1', { defaultValue: 'Try it' })}<br />{t('site.home.try2', { defaultValue: 'now' })}</div>
          </div>
        </div>
      </section>

      {/* One scan */}
      <section className="band ink pad" data-home="onescan">
        <div className="wrap split">
          <div>
            <h2 className="display h2">{scanA} <span className="c-butter">{scanB}</span></h2>
            <p className="lead mt" style={{ opacity: 0.9 }}>{t('landing.ret.band.sub', { defaultValue: 'Loyalty. Campaigns. Feedback. Google reviews. Menus. Wi-Fi.' })}</p>
            <div className="btns mt">
              <button type="button" className="btn b-butter" onClick={onEnterMerchantFlow}>{t('hero.startFree', { defaultValue: 'Start your free trial' })}</button>
              <a className="btn b-line" href={BOOK_DEMO_URL} target="_blank" rel="noopener noreferrer">{t('hero.bookDemo', { defaultValue: 'Book a demo' })}</a>
            </div>
            <p className="note-s">{t('landing.ret.band.note', { defaultValue: 'Set up in minutes. Free to start, no card needed.' })}</p>
          </div>
          <div className="shot" style={{ width: 520, height: 400, justifySelf: 'end' }}>
            <div className="back pillv" style={{ width: 500, height: 300, background: 'var(--tomato)', left: 30, top: 70 }} />
            <div className="pic pillv" style={{ width: 500, height: 360 }}><img src={`${P}/friends-laughing.webp`} alt="" style={{ objectPosition: '50% 30%' }} /></div>
          </div>
        </div>
      </section>

      {/* Budget */}
      <section className="band tomato pad" data-home="budget">
        <div className="deco sq" style={{ '--s': '260px', left: -80, bottom: -90, color: 'rgba(255,243,228,.18)', transform: 'rotate(-12deg)' } as Css} />
        <div className="wrap center narrow">
          <span className="eyebrow">{t('budget.badge', { defaultValue: 'Built for independent merchants' })}</span>
          <h2 className="display h2"><span className="c-cream">{t('budget.t1b', { defaultValue: 'Big-brand marketing,' })}</span><br />{t('budget.t2', { defaultValue: 'on a local-business budget.' })}</h2>
          <p className="lead mt">{t('budget.body2', { defaultValue: 'Loyalty cards, offers, your business page and deals on the Stampfix deals page for one flat monthly price. No setup fees, no app development, no hardware, and unlimited customers.' })}</p>
          <div className="btns mt" style={{ justifyContent: 'center' }}><a className="btn b-ink" href="/savings">{t('budget.cta', { defaultValue: 'See what paper cards cost you' })}</a></div>
        </div>
        <div className="wrap">
          <div className="grid3 mt-l" style={{ maxWidth: 1000, marginInline: 'auto' }}>
            <div className="card cream center"><div className="display" style={{ fontSize: 64 }}>$0</div><p className="mt-s"><b>{t('budget.s1', { defaultValue: 'Setup & hardware' })}</b></p></div>
            <div className="card plum center"><div className="display c-butter" style={{ fontSize: 64 }}>{t('budget.v2', { defaultValue: 'Unlimited' })}</div><p className="mt-s"><b>{t('budget.s2', { defaultValue: 'Customers & cards' })}</b></p></div>
            <div className="card butter center"><div className="display" style={{ fontSize: 64 }}>{t('budget.v3', { defaultValue: 'Cancel anytime' })}</div><p className="mt-s"><b>{t('budget.s3', { defaultValue: 'No contract' })}</b></p></div>
          </div>
        </div>
      </section>

      {/* Instagram */}
      <section className="band cream pad" data-home="instagram">
        <div className="wrap">
          <div className="split" style={{ alignItems: 'end' }}>
            <h2 className="display h2">{t('site.home.igTitle', { defaultValue: 'From our Instagram' })}</h2>
            <div style={{ justifySelf: 'end' }}><a className="btn b-ink" href={IG_URL} target="_blank" rel="noopener">{t('site.home.igFollow', { defaultValue: 'Follow us on Instagram' })}</a></div>
          </div>
          <div className="ig mt-l">
            {['01', '02', '03', '04', '05', '06'].map((n) => (
              <a key={n} href={IG_URL} target="_blank" rel="noopener" aria-label="Stampfix on Instagram">
                <img src={`/instagram/${n}.PNG`} alt="" onError={(e) => { e.currentTarget.parentElement!.style.display = 'none'; }} />
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Common questions */}
      <section className="band plum pad" data-home="faq">
        <div className="wrap narrow">
          <h2 className="display h2 c-butter center" style={{ marginBottom: 48 }}>{t('landing.faq.h2', { defaultValue: 'Common questions' })}</h2>
          <div className="qa">
            {FAQ.map(([q, a, qen, aen], i) => (
              <details key={q} open={i === 0} style={{ background: 'var(--plum-deep)' }}>
                <summary><span>{t(`faq.${q}`, { defaultValue: qen })}</span><i aria-hidden="true" /></summary>
                <p className="a">{t(`faq.${a}`, { defaultValue: aen })}</p>
              </details>
            ))}
          </div>
          <div className="center mt"><a className="btn b-butter sm" href="/faq">{t('site.home.allFaq', { defaultValue: 'All questions' })}</a></div>
        </div>
      </section>

      <ContactSection />
    </SiteShell>
  );
}

/** Trustpilot's widget, without the classic page's white band around it. */
function TrustpilotWidgetInline() {
  return <div className="sf-tp"><TrustpilotWidget /></div>;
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

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setError(null); setSending(true);
    siteInsightsForm('contact', 'submit');
    try {
      await submitContactMessage({ name, email, inquiryType: inquiry, businessName: business || undefined, message });
      setSent(true);
      siteInsightsForm('contact', 'done');
    } catch (err) {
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
          <div className="shot mt-l hide-s" style={{ width: 360, height: 360 }}>
            <div className="back round" style={{ width: 340, height: 340, background: 'var(--mint)', left: 30, top: 24 }} />
            <div className="pic round" style={{ width: 340, height: 340 }}><img src={`${P}/women-team.webp`} alt="" style={{ objectPosition: '30% 40%' }} /></div>
          </div>
        </div>
        {sent ? (
          <div className="form-card" data-contact-sent>
            <h3 className="h4">{t('contact.sentTitle', { defaultValue: 'Got it, thanks!' })}</h3>
            <p style={{ fontSize: 17, lineHeight: 1.5 }}>{t('contact.sentA', { defaultValue: "We'll get back to you at" })} <b>{email}</b> {t('contact.sentB', { defaultValue: 'within 1 to 2 business days.' })}</p>
          </div>
        ) : (
          <form className="form-card" onSubmit={submit} data-insight-form="contact">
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
              <button type="submit" className="btn b-tomato" disabled={sending || !name.trim() || !email.trim() || !message.trim()}>
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : t('contact.send', { defaultValue: 'Send message' })}
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
