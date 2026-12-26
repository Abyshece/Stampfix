import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { reducedMotion } from '../lib/motion';

/** An iPhone's width in CSS pixels. The page inside is laid out at this width, then scaled to fit the frame. */
const WIDTH = 393;

const SPEED = 28; // page pixels a second
const REST = 1800; // ms at the top and at the bottom

/** Scrolls slowly down and back up while on screen, to show that the page scrolls. Stops for good once someone uses it. */
function useAutoScroll(on: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!on || !el || reducedMotion()) return;
    let frame = 0, last = 0, pos = 0, dir = 1, rest = REST;
    const step = (now: number) => {
      const ms = Math.min(now - last, 100);
      last = now;
      const max = el.scrollHeight - el.clientHeight;
      if (rest > 0) rest -= ms;
      else if (max > 0) {
        pos = Math.min(max, Math.max(0, pos + (dir * SPEED * ms) / 1000));
        el.scrollTop = pos;
        if (pos === (dir > 0 ? max : 0)) { dir = -dir; rest = REST; }
      }
      frame = requestAnimationFrame(step);
    };
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(frame);
      if (e.isIntersecting) { last = performance.now(); frame = requestAnimationFrame(step); }
    }, { threshold: 0.4 });
    io.observe(el);
    const events = ['pointerdown', 'touchstart', 'wheel', 'focusin'] as const;
    const stop = () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      events.forEach((n) => el.removeEventListener(n, stop));
    };
    events.forEach((n) => el.addEventListener(n, stop, { passive: true }));
    return stop;
  }, [on]);
  return ref;
}

/** The scrollable screen of a drawn phone (.look-phone): the page inside looks the way it does on a real iPhone. */
export function PhoneScreen({ children, autoScroll = false, ...rest }: { children: ReactNode; autoScroll?: boolean; [data: `data-${string}`]: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const scroll = useAutoScroll(autoScroll);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => setScale(el.clientWidth / WIDTH);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div className="screen" ref={ref} {...rest}>
      <div className="scroll" ref={scroll} style={{ width: WIDTH, height: `${100 / scale}%`, transform: `scale(${scale})` }}>{children}</div>
    </div>
  );
}
