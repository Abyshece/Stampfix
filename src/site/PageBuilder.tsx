import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Cake, Check, Coffee, Flower2, Gamepad2, Images, MessageSquareHeart, Pizza, Scissors, Share2, Stamp, Star, Store, UtensilsCrossed, Wifi, type LucideIcon } from 'lucide-react';
import { RevealText, reducedMotion } from '../lib/motion';
import { LOOK_IDS, LOOK_NAMES, lookThumb, type LookId } from '../pageLooks/looks';
import { saveBuiltPage } from '../lib/builtPage';
import { BuilderSignup } from './BuilderSignup';
import { PhoneScreen } from './PhoneScreen';

const LookPhone = lazy(() => import('./LookPhone'));

interface Kind { id: string; icon: LucideIcon; label: string; name: string; photo: string; stamp: string; offer: string; about: string; looks: LookId[]; priceList?: boolean }

const KINDS: Kind[] = [
  { id: 'cafe', icon: Coffee, label: 'Café', name: 'Koko Cafe', photo: 'barista', stamp: '☕️', offer: 'a free coffee', about: 'Specialty coffee, homemade cakes and a cosy spot to sit.', looks: ['bold', 'crema', 'matcha', 'azulejo'] },
  { id: 'restaurant', icon: UtensilsCrossed, label: 'Restaurant', name: 'Harbour Table', photo: 'waiters', stamp: '🍝', offer: 'a free dessert', about: 'Fresh, seasonal cooking and a sunny terrace.', looks: ['bistro', 'bold', 'izakaya', 'greenhouse'] },
  { id: 'bakery', icon: Cake, label: 'Bakery', name: 'Morning Loaf', photo: 'baker-oven', stamp: '🥐', offer: 'a free loaf', about: 'Bread and pastries, baked here every morning.', looks: ['patisserie', 'bold', 'floursack', 'cakebox'] },
  { id: 'pizzeria', icon: Pizza, label: 'Pizzeria', name: 'Pizza Lina', photo: 'woman-pizza', stamp: '🍕', offer: 'a free pizza', about: 'Neapolitan pizza from the wood-fired oven.', looks: ['amalfi', 'bold', 'pizzabox', 'slice'] },
  { id: 'florist', icon: Flower2, label: 'Florist', name: 'Wild Stems', photo: 'bouquet', stamp: '💐', offer: 'a free bouquet', about: 'Seasonal bouquets, tied by hand.', looks: ['wildflower', 'bold', 'herbarium', 'gardenparty'], priceList: true },
  { id: 'salon', icon: Scissors, label: 'Hair salon', name: 'Studio Mila', photo: 'women-team', stamp: '💇‍♀️', offer: 'a free treatment', about: 'Cuts, colour and time for yourself.', looks: ['salon', 'bold', 'groovy', 'chrome'], priceList: true },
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
  const [show, setShow] = useState(['card', 'menu']);
  const [added, setAdded] = useState<string | null>(null);
  const phone = useRef<HTMLDivElement>(null);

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
    try { if (typed.trim()) sessionStorage.setItem('sf_registered_business', typed.trim()); } catch { /* ignore */ }
    saveBuiltPage({ offer: k('offer', kind.offer), stamps: 8, icon: kind.stamp, show });
    setStep(STEPS + 1);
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
                  <input value={typed} maxLength={28} autoComplete="organization" onChange={(e) => setTyped(e.target.value)} placeholder={t('site.build.namePh', { defaultValue: 'Type it here' })} data-build-name /></span>
                <span className="bd-dot" aria-hidden="true">{typed.trim() && <Check size={13} strokeWidth={3} />}</span>
              </label>
              <p className="bd-sub">{t('site.build.kind', { defaultValue: 'And what kind of business is it?' })}</p>
              <div className="bd-tiles three" role="radiogroup" aria-label={t('site.build.kind', { defaultValue: 'And what kind of business is it?' })}>
                {KINDS.map((x) => (
                  <button key={x.id} type="button" role="radio" aria-checked={kind === x} className={kind === x ? 'on' : undefined} onClick={() => pick(x)} data-build-kind={x.id}>
                    <x.icon size={26} aria-hidden="true" /><b>{t(`site.build.${x.id}.label`, { defaultValue: x.label })}</b>
                    <span className="bd-dot" aria-hidden="true">{kind === x && <Check size={13} strokeWidth={3} />}</span>
                  </button>
                ))}
              </div>
            </>}
            {step === 2 && <>
              <h3 className="h4">{typed.trim() ? t('site.build.q2n', { name, defaultValue: 'How should {{name}} look?', interpolation: { escapeValue: false } }) : t('site.build.q2', { defaultValue: 'How should it look?' })}</h3>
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
              <h3 className="h4">{typed.trim() ? t('site.build.q4n', { name, defaultValue: '{{name}} is ready.', interpolation: { escapeValue: false } }) : t('site.build.q4', { defaultValue: 'Your page is ready.' })}</h3>
              <p className="bd-fast">{t('site.build.fast', { defaultValue: 'Enter your email and a password and start within 10 seconds.' })}</p>
              <BuilderSignup typedName={typed.trim()} />
            </>}
            <div className="bd-nav">
              {step > 1 && <button type="button" className="btn b-line" onClick={() => setStep(step - 1)}>{t('site.build.back', { defaultValue: 'Back' })}</button>}
              {step < STEPS
                ? <button type="button" className="btn b-ink" onClick={() => setStep(step + 1)} data-build-next>{t('site.build.next', { defaultValue: 'Next' })} <span className="arr" aria-hidden="true">→</span></button>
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
