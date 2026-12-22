import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { WalletPass } from '../components/HeroCardLoop';
import { reducedMotion } from '../lib/motion';

/** Sample shops with their own card colour, as set under Settings > Customise your wallet. */
const CARDS = [
  { bg: '#FFC83D', text: '#111827', stamps: 4, en: ['Golden Crust Bakery', 'A free pastry'], de: ['Bäckerei Korn', 'Ein Gebäck gratis'] },
  { bg: '#C62828', text: '#FFFFFF', stamps: 3, en: ['Stone Oven Pizza', 'A free pizza'], de: ['Pizzahaus am Markt', 'Eine Pizza gratis'] },
  { bg: '#1F6B3A', text: '#FFFFFF', stamps: 5, en: ['Flora Flowers', 'A free bouquet'], de: ['Blumen Flora', 'Ein Strauß gratis'] },
  { bg: '#FFB3CF', text: '#111827', stamps: 2, en: ['Sweet Scoops', 'A free scoop'], de: ['Eisdiele Sonnenschein', 'Eine Kugel gratis'] },
  { bg: '#1565C0', text: '#FFFFFF', stamps: 4, en: ['Happy Paws', 'A free bath'], de: ['Pfotenglück', 'Ein Hundebad gratis'] },
  { bg: '#6F4E37', text: '#FFFFFF', stamps: 5, en: ['Luna Coffee', 'A free coffee'], de: ['Café Luna', 'Ein Kaffee gratis'] },
  { bg: '#CDB8FF', text: '#111827', stamps: 3, en: ['Rosé Nail Studio', 'Free nail art'], de: ['Nagelstudio Rosé', 'Ein Nageldesign gratis'] },
  { bg: '#111827', text: '#FFFFFF', stamps: 4, en: ['Cut & Co', 'A free treatment'], de: ['Schnittwerk', 'Eine Haarkur gratis'] },
] as const;

const SPEED = 32;     // px per second
const REST = 2500;    // ms to wait after someone moved the cards themselves

/** Stamp cards of different shops, drifting left to right in an endless row that people can also swipe. */
export function CardSlider() {
  const { i18n } = useTranslation();
  const lang = i18n.language?.startsWith('de') ? 'de' : 'en';
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    // The row holds the cards twice; one set further along looks the same.
    const set = () => el.scrollWidth / 2;
    el.scrollLeft = set();
    const wrap = () => {
      if (el.scrollLeft <= 0) el.scrollLeft += set();
      else if (el.scrollLeft > set()) el.scrollLeft -= set();
    };
    el.addEventListener('scroll', wrap, { passive: true });

    let raf = 0, last = 0, pos = 0, restUntil = 0, held = false;
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (held || now < restUntil) pos = el.scrollLeft;
      else {
        // Kept here because Safari rounds scrollLeft to whole pixels.
        if (Math.abs(pos - el.scrollLeft) > 2) pos = el.scrollLeft;
        pos -= SPEED * dt;
        if (pos <= 0) pos += set();
        el.scrollLeft = pos;
      }
      raf = requestAnimationFrame(frame);
    };
    const rest = () => { restUntil = performance.now() + REST; };
    const hold = () => { held = true; };
    const release = () => { held = false; rest(); };
    el.addEventListener('touchstart', hold, { passive: true });
    el.addEventListener('touchend', release);
    el.addEventListener('touchcancel', release);
    el.addEventListener('wheel', rest, { passive: true });

    const reduced = reducedMotion();
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting && !reduced) { last = performance.now(); pos = el.scrollLeft; raf = requestAnimationFrame(frame); }
    });
    io.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      el.removeEventListener('scroll', wrap);
      el.removeEventListener('touchstart', hold);
      el.removeEventListener('touchend', release);
      el.removeEventListener('touchcancel', release);
      el.removeEventListener('wheel', rest);
    };
  }, []);

  return (
    <div ref={box} className="card-slider" tabIndex={-1}>
      {[...CARDS, ...CARDS].map((c, i) => (
        <div key={i} className="card-slide">
          <WalletPass spec={{ bg: c.bg, mark: c.text, text: c.text, name: c[lang][0], reward: c[lang][1], stamps: c.stamps }} />
        </div>
      ))}
    </div>
  );
}
