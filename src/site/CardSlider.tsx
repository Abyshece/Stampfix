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

const N = CARDS.length;
const REST = 1500;   // ms a card stays in the middle
const GLIDE = 1300;  // ms to move one card on

const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * Stamp cards of different shops, one in the middle and its neighbours tilted
 * beside it. The row glides one card to the right at a time, without an end,
 * and people can drag it.
 */
export function CardSlider() {
  const { i18n } = useTranslation();
  const lang = i18n.language?.startsWith('de') ? 'de' : 'en';
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const cards = Array.from(el.children) as HTMLElement[];
    const auto = !reducedMotion();
    let pos = 0; // the card in the middle; fractions are on the way
    const draw = () => cards.forEach((card, i) => {
      const d = ((((i - pos + N / 2) % N) + N) % N) - N / 2; // cards away from the middle, the short way round
      const far = Math.min(Math.abs(d), 2);
      card.style.transform = `translate3d(${d * 104}%, ${far * 4}%, 0) rotate(${Math.max(-2, Math.min(2, d)) * 4}deg) scale(${1 - far * 0.1})`;
      card.style.zIndex = String(9 - Math.round(far * 4));
      card.style.visibility = Math.abs(d) > 2.5 ? 'hidden' : 'visible';
    });
    draw();

    let frame = 0, timer = 0, seen = false, drag: { x: number; from: number } | null = null;
    const stop = () => { cancelAnimationFrame(frame); clearTimeout(timer); };
    const next = () => { if (auto && seen && !drag) timer = window.setTimeout(() => glide(Math.round(pos) - 1), REST); };
    const glide = (to: number, ms = GLIDE) => {
      stop();
      const from = pos;
      let start = 0;
      const step = (now: number) => {
        start ||= now;
        const t = auto ? Math.min(1, (now - start) / ms) : 1;
        pos = from + (to - from) * ease(t);
        draw();
        if (t < 1) frame = requestAnimationFrame(step);
        else next();
      };
      frame = requestAnimationFrame(step);
    };

    const down = (e: PointerEvent) => { stop(); drag = { x: e.clientX, from: pos }; el.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      pos = drag.from - (e.clientX - drag.x) / cards[0].getBoundingClientRect().width;
      draw();
    };
    const up = () => {
      if (!drag) return;
      const moved = pos - drag.from;
      const from = Math.round(drag.from);
      drag = null;
      // A short flick is enough to go one card on.
      glide(Math.abs(moved) > 0.12 && Math.abs(moved) < 0.5 ? from + Math.sign(moved) : Math.round(pos), 500);
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);

    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (drag) return;
      if (seen) glide(Math.round(pos), 500);
      else stop();
    }, { threshold: 0.3 });
    io.observe(el);
    return () => {
      stop();
      io.disconnect();
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
    };
  }, []);

  return (
    <div ref={box} className="card-slider">
      {CARDS.map((c) => (
        <div key={c.bg} className="card-slide">
          <WalletPass spec={{ bg: c.bg, mark: c.text, text: c.text, name: c[lang][0], reward: c[lang][1], stamps: c.stamps }} />
        </div>
      ))}
    </div>
  );
}
