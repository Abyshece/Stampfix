import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Gamepad2, Images, MessageSquareHeart, Share2, Stamp, Star, Store, UtensilsCrossed, Wifi, type LucideIcon } from 'lucide-react';
import { RevealText, reducedMotion } from '../lib/motion';
import { LOOK_IDS, LOOK_NAMES, lookThumb, type LookId } from '../pageLooks/looks';
import { saveBuiltPage } from '../lib/builtPage';
import type { DealCategory } from '../lib/deals';
import { ICON as KIND_ICON } from '../components/marketing/DealCategoryTiles';
import { BuilderSignup } from './BuilderSignup';
import { PhoneScreen } from './PhoneScreen';

const LookPhone = lazy(() => import('./LookPhone'));

interface Kind { id: DealCategory; name: string; photo?: string; stamp: string; offer: string; about: string; looks: LookId[]; priceList?: boolean }

/** The same business types as on the Deals page, the most common first; "Other" stays last. */
const KINDS: Kind[] = [
  { id: 'cafe', name: 'Koko Cafe', photo: 'barista', stamp: '☕️', offer: 'a free coffee', about: 'Specialty coffee, homemade cakes and a cosy spot to sit.', looks: ['bold', 'crema', 'matcha', 'azulejo'] },
  { id: 'restaurant', name: 'Harbour Table', photo: 'waiters', stamp: '🍝', offer: 'a free dessert', about: 'Fresh, seasonal cooking and a sunny terrace.', looks: ['bistro', 'bold', 'izakaya', 'greenhouse'] },
  { id: 'bakery', name: 'Morning Loaf', photo: 'baker-oven', stamp: '🥐', offer: 'a free loaf', about: 'Bread and pastries, baked here every morning.', looks: ['patisserie', 'bold', 'floursack', 'cakebox'] },
  { id: 'hairdresser', name: 'Studio Mila', photo: 'women-team', stamp: '💇‍♀️', offer: 'a free treatment', about: 'Cuts, colour and time for yourself.', looks: ['salon', 'bold', 'groovy', 'chrome'], priceList: true },
  { id: 'nailStudio', name: 'Rosé Nails', stamp: '💅', offer: 'a free nail design', about: 'Manicures, gel and nail art in a calm studio.', looks: ['frenchtip', 'bold', 'coquette', 'swatches'], priceList: true },
  { id: 'pizzeria', name: 'Pizza Lina', photo: 'woman-pizza', stamp: '🍕', offer: 'a free pizza', about: 'Neapolitan pizza from the wood-fired oven.', looks: ['amalfi', 'bold', 'pizzabox', 'slice'] },
  { id: 'barbershop', name: 'Sharp & Son', stamp: '💈', offer: 'a free beard trim', about: 'Fades, classic cuts and hot towel shaves.', looks: ['barberpole', 'bold', 'chrome', 'concrete'], priceList: true },
  { id: 'gym', name: 'Move Studio', photo: 'gym', stamp: '🏋️', offer: 'a free class', about: 'Strength, cardio and small group classes for every level.', looks: ['varsity', 'bold', 'night', 'concrete'], priceList: true },
  { id: 'bar', name: 'Velvet Hour', photo: 'bartender', stamp: '🍸', offer: 'a free drink', about: 'Classics done right and a menu that changes with the seasons.', looks: ['tasting', 'bold', 'neon', 'tavern'] },
  { id: 'iceCream', name: 'Sweet Scoops', stamp: '🍦', offer: 'a free scoop', about: 'Homemade ice cream, made fresh every day.', looks: ['gelato', 'bold', 'softserve', 'sprinkles'] },
  { id: 'florist', name: 'Wild Stems', photo: 'bouquet', stamp: '💐', offer: 'a free bouquet', about: 'Seasonal bouquets, tied by hand.', looks: ['wildflower', 'bold', 'herbarium', 'gardenparty'], priceList: true },
  { id: 'spa', name: 'Still Water', stamp: '💆', offer: 'a free 30-minute massage', about: 'Massages, facials and an hour that belongs to you.', looks: ['herbarium', 'bold', 'luxe', 'aura'], priceList: true },
  { id: 'retail', name: 'Corner Goods', stamp: '🛍️', offer: 'a free gift', about: 'Lovely things for home, for gifts and for you.', looks: ['editorial', 'bold', 'colourblock', 'playful'], priceList: true },
  { id: 'snackBar', name: 'Corner Burger', photo: 'burger', stamp: '🍔', offer: 'a free meal', about: 'Burgers, wraps and fries, ready in minutes.', looks: ['diner', 'bold', 'menuboard', 'hotsauce'] },
  { id: 'doner', name: 'Anatolia Grill', photo: 'doner', stamp: '🥙', offer: 'a free döner', about: 'Fresh from the spit, in bread baked here.', looks: ['streetfood', 'bold', 'hotsauce', 'menuboard'] },
  { id: 'bubbleTea', name: 'Boba Bloom', photo: 'bubble-tea', stamp: '🧋', offer: 'a free bubble tea', about: 'Fresh tea, real fruit and chewy pearls.', looks: ['candy', 'bold', 'drip', 'digicute'] },
  { id: 'foodTruck', name: 'Rolling Grill', photo: 'grill', stamp: '🚚', offer: 'a free portion', about: 'Straight from the grill, at a different spot every day.', looks: ['hotsauce', 'bold', 'comic', 'streetfood'] },
  { id: 'lashBrow', name: 'Glow Studio', stamp: '👁️', offer: 'a free brow shaping', about: 'Lashes and brows that look like you, only rested.', looks: ['coquette', 'bold', 'cateye', 'salon'], priceList: true },
  { id: 'tattoo', name: 'Black Needle', stamp: '🖋️', offer: 'a free touch-up', about: 'Custom designs, fine lines and walk-in days.', looks: ['chrome', 'bold', 'night', 'concrete'], priceList: true },
  { id: 'yoga', name: 'Still Studio', photo: 'yoga', stamp: '🧘', offer: 'a free class', about: 'Yoga and Pilates in small groups, for every level.', looks: ['greenhouse', 'bold', 'aura', 'herbarium'], priceList: true },
  { id: 'dogGrooming', name: 'Happy Paws', stamp: '🐶', offer: 'a free bath', about: 'Baths, haircuts and nail trims for dogs of every size.', looks: ['pawprint', 'bold', 'bathtime', 'fetch'], priceList: true },
  { id: 'carWash', name: 'Shine Garage', photo: 'car-wash', stamp: '🚗', offer: 'a free hand wash', about: 'Hand wash, interior cleaning and polish.', looks: ['drivein', 'bold', 'chrome', 'grid'], priceList: true },
  { id: 'dryCleaner', name: 'Fresh Press', stamp: '👔', offer: 'a free shirt service', about: 'Shirts, suits and dresses, clean and pressed.', looks: ['grid', 'bold', 'editorial', 'playful'], priceList: true },
  { id: 'other', name: 'Your Business', stamp: '🎁', offer: 'a thank-you gift', about: 'What makes your business special, in a sentence or two.', looks: ['bold', 'editorial', 'playful', 'grid'], priceList: true },
];

/** What can be on the page, whether it is part of Pro, and where it is on the page. */
const PARTS: { id: string; icon: LucideIcon; label: string; line: string; pro?: boolean; at: string }[] = [
  { id: 'card', icon: Stamp, label: 'Stamp card', line: 'In their phone’s wallet', at: '[data-page-card]' },
  { id: 'menu', icon: UtensilsCrossed, label: 'Menu and prices', line: 'With ordering, if you like', at: '[data-page-order]' },
  { id: 'wifi', icon: Wifi, label: 'Wi-Fi', line: 'Connect with one tap', at: '[data-page-tile=wifi]' },
  { id: 'feedback', icon: MessageSquareHeart, label: 'Private feedback', line: 'Only you can read it', at: '[data-page-tile=feedback]' },
  { id: 'game', icon: Gamepad2, label: 'A small game', line: 'For while they wait', at: '[data-page-tile=game]' },
  { id: 'review', icon: Star, label: 'Google review', line: 'Straight to your profile', pro: true, at: '[data-page-tile=review]' },
  { id: 'stories', icon: Images, label: 'Stories', line: 'Your photos and videos', pro: true, at: '[data-story-rail]' },
  { id: 'links', icon: Share2, label: 'Website and socials', line: 'All your links', pro: true, at: '[data-page-links]' },
];

/** The questions; the sign-up comes after them. */
const STEPS = 3;

/** Home page: build a sample Business page in three small steps and watch it change on the phone, then sign up with it. */
export function PageBuilder() {
  const { t } = useTranslation();
  const [step, setStep] = useState(1);
  const [kind, setKind] = useState(KINDS[0]);
  const [look, setLook] = useState<LookId>(KINDS[0].looks[0]);
  const [typed, setTyped] = useState('');
  const [noName, setNoName] = useState(false);
  const [show, setShow] = useState(['card', 'menu']);
  const [allKinds, setAllKinds] = useState(false);
  const [added, setAdded] = useState<string | null>(null);
  const phone = useRef<HTMLDivElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);

  const k = (key: string, en: string) => t(`site.build.${kind.id}.${key}`, { defaultValue: en });
  const name = typed.trim() || k('name', kind.name);

  // Bring the part that was just switched on into view.
  useEffect(() => {
    const scroll = phone.current?.querySelector<HTMLElement>('.scroll');
    const el = added && scroll?.querySelector<HTMLElement>(PARTS.find((p) => p.id === added)!.at);
    if (!scroll || !el) return;
    const box = scroll.getBoundingClientRect(), r = el.getBoundingClientRect();
    const scale = box.width / scroll.offsetWidth;
    const top = scroll.scrollTop + (r.top - box.top - (box.height - r.height) / 2) / scale;
    scroll.scrollTo({ top, behavior: reducedMotion() ? 'auto' : 'smooth' });
    if (!reducedMotion()) el.animate([{ scale: '.8', opacity: 0 }, { scale: '1.04', opacity: 1, offset: 0.7 }, { scale: '1' }], { duration: 500, easing: 'ease-out' });
  }, [added]);

  // The sign-up (here, or after Continue with Google) starts with what they built.
  const finish = () => {
    try { sessionStorage.setItem('sf_registered_business', typed.trim()); } catch { /* ignore */ }
    saveBuiltPage({ offer: k('offer', kind.offer), stamps: 8, icon: kind.stamp, show });
    setStep(STEPS + 1);
  };
  // The name is asked for once, in step 1; the sign-up at the end uses it.
  const next = () => {
    if (!typed.trim()) { setNoName(true); nameInput.current?.focus(); return; }
    setStep(step + 1);
  };
  const pick = (next: Kind) => { setKind(next); setLook(next.looks[0]); };
  const toggle = (id: string) => {
    const on = show.includes(id);
    setShow(on ? show.filter((x) => x !== id) : [...show, id]);
    setAdded(on ? null : id);
  };

  return (
    <section className="band cream pad" id="build" data-home="build">
      <div className="wrap">
        <p className="kick">{t('site.build.kick', { defaultValue: 'Try it yourself' })}</p>
        <h2 className="display h2 wd-h"><RevealText text={t('site.build.h2', { defaultValue: 'Build your own business page.' })} /></h2>
        <p className="lead mt-s wd-sub">{t('site.build.sub', { defaultValue: 'Answer three quick questions and see how it looks for your customers.' })}</p>
        <div className="bd mt-l">
          <div className="bd-stage" ref={phone}>
            <div className="look-phone" role="group" aria-label={t('site.build.preview', { defaultValue: 'Your business page on a phone' })}>
              <PhoneScreen>
                <Suspense fallback={<img src={lookThumb(look)} alt="" className="ph-wait" />}>
                  <LookPhone look={look} shop={{ name, photo: kind.photo, offer: k('offer', kind.offer), about: k('about', kind.about), priceList: kind.priceList, show }} />
                </Suspense>
              </PhoneScreen>
            </div>
          </div>
          <div className="bd-panel">
            <div className="bd-bar" aria-hidden="true">{Array.from({ length: STEPS }, (_, i) => <i key={i} className={i < step ? 'on' : undefined} />)}</div>
            <p className="bd-step">{step > STEPS ? t('site.build.last', { defaultValue: 'Last step' }) : t('site.build.step', { n: step, of: STEPS, defaultValue: 'Step {{n}} of {{of}}' })}</p>
            {step === 1 && <>
              <h3 className="h4">{t('site.build.q1', { defaultValue: 'What is your business called?' })}</h3>
              <label className={`bd-name${typed.trim() ? ' on' : ''}`}>
                <Store size={26} aria-hidden="true" />
                <span><small>{t('site.build.name', { defaultValue: 'Your business name' })}</small>
                  <input ref={nameInput} value={typed} maxLength={28} autoComplete="organization" aria-invalid={noName} onChange={(e) => { setTyped(e.target.value); setNoName(false); }} placeholder={t('site.build.namePh', { defaultValue: 'Type it here' })} data-build-name /></span>
                <span className="bd-dot" aria-hidden="true">{typed.trim() && <Check size={13} strokeWidth={3} />}</span>
              </label>
              {noName && <p className="bd-err" role="alert">{t('site.build.errName', { defaultValue: 'Please enter your business name.' })}</p>}
              <p className="bd-sub">{t('site.build.kind', { defaultValue: 'And what kind of business is it?' })}</p>
              <div className={`bd-tiles kinds${allKinds ? ' all' : ''}`} role="radiogroup" aria-label={t('site.build.kind', { defaultValue: 'And what kind of business is it?' })}>
                {KINDS.map((x) => {
                  const Icon = KIND_ICON[x.id];
                  return (
                    <button key={x.id} type="button" role="radio" aria-checked={kind === x} className={kind === x ? 'on' : undefined} onClick={() => pick(x)} data-build-kind={x.id}>
                      <Icon size={22} aria-hidden="true" /><b>{t(`industries.${x.id}`, { defaultValue: 'Other' })}</b>
                      {kind === x && <span className="bd-dot" aria-hidden="true"><Check size={11} strokeWidth={3} /></span>}
                    </button>
                  );
                })}
              </div>
              {!allKinds && <button type="button" className="bd-more" onClick={() => setAllKinds(true)} data-build-all>{t('site.build.all', { count: KINDS.length, defaultValue: 'Show all {{count}} business types' })}</button>}
            </>}
            {step === 2 && <>
              <h3 className="h4">{t('site.build.q2n', { name, defaultValue: 'How should {{name}} look?', interpolation: { escapeValue: false } })}</h3>
              <div className="bd-looks" role="radiogroup" aria-label={t('site.looks.pick', { defaultValue: 'Business page looks' })}>
                {kind.looks.map((id) => (
                  <button key={id} type="button" role="radio" aria-checked={look === id} className={look === id ? 'on' : undefined} onClick={() => setLook(id)} data-build-look={id}>
                    <img src={lookThumb(id)} alt="" loading="lazy" draggable={false} /><span>{t(`dash.page.looks.${id}`, { defaultValue: LOOK_NAMES[id] })}</span>
                  </button>
                ))}
              </div>
              <p className="bd-sub">{t('site.build.more', { count: LOOK_IDS.length, defaultValue: 'There are {{count}} looks to choose from once you sign up.' })}</p>
            </>}
            {step === 3 && <>
              <h3 className="h4">{t('site.build.q3', { defaultValue: 'What should your customers find?' })}</h3>
              <div className="bd-tiles">
                {PARTS.map((x) => {
                  const on = show.includes(x.id);
                  return (
                    <button key={x.id} type="button" aria-pressed={on} className={on ? 'on' : undefined} onClick={() => toggle(x.id)} data-build-part={x.id}>
                      <x.icon size={22} aria-hidden="true" />
                      <span className="tx"><b>{t(`site.build.p.${x.id}`, { defaultValue: x.label })}{x.pro && <em>Pro</em>}</b><small>{t(`site.build.p.${x.id}Sub`, { defaultValue: x.line })}</small></span>
                      <span className="bd-dot" aria-hidden="true">{on && <Check size={13} strokeWidth={3} />}</span>
                    </button>
                  );
                })}
              </div>
            </>}
            {step > STEPS && <>
              <h3 className="h4">{t('site.build.q4n', { name, defaultValue: '{{name}} is ready.', interpolation: { escapeValue: false } })}</h3>
              <p className="bd-fast">{t('site.build.fast', { defaultValue: 'Enter your email and a password and start within 10 seconds.' })}</p>
              <BuilderSignup shop={typed.trim()} />
            </>}
            <div className="bd-nav">
              {step > 1 && <button type="button" className="btn b-line" onClick={() => setStep(step - 1)}>{t('site.build.back', { defaultValue: 'Back' })}</button>}
              {step < STEPS
                ? <button type="button" className="btn b-ink" onClick={next} data-build-next>{t('site.build.next', { defaultValue: 'Next' })} <span className="arr" aria-hidden="true">→</span></button>
                : step === STEPS && <button type="button" className="btn b-lime" onClick={finish} data-build-next>{t('site.build.done', { defaultValue: 'Create it for free' })} <span className="arr" aria-hidden="true">→</span></button>}
            </div>
            <p className="bd-note">{step === 1
              ? t('site.build.note1', { defaultValue: 'Just for trying out. Nothing is saved.' })
              : step > STEPS ? t('site.build.note4', { defaultValue: 'Your name, reward and free parts are set up for you. Looks and everything marked Pro need Pro. We check every new business before customers can use it, usually within a day.' })
              : t('site.build.note2', { defaultValue: 'The ready-made looks and everything marked Pro are part of Pro. The rest is free.' })}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
