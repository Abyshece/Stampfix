/**
 * Stampfix motion kit: the small React helpers behind src/styles/motion.css.
 * Every helper is a no-op (or shows the end state) when the device asks for reduced motion.
 */
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { Loader2, X } from 'lucide-react';

export const reducedMotion = () =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** 1. 3D tilt toward the pointer (mouse and trackpad only). Add className "mo-tilt" to the element. */
export function useTilt<T extends HTMLElement>(max = 8): RefObject<T | null> {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion() || !window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) return;
    let frame = 0;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        el.classList.add('mo-tilting');
        el.style.setProperty('--mo-ry', `${(px - 0.5) * 2 * max}deg`);
        el.style.setProperty('--mo-rx', `${(0.5 - py) * 2 * max}deg`);
        el.style.setProperty('--mo-gx', `${px * 100}%`);
        el.style.setProperty('--mo-gy', `${py * 100}%`);
      });
    };
    const leave = () => {
      cancelAnimationFrame(frame);
      el.classList.remove('mo-tilting');
      el.style.setProperty('--mo-rx', '0deg');
      el.style.setProperty('--mo-ry', '0deg');
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); cancelAnimationFrame(frame); };
  }, [max]);
  return ref;
}

/** Becomes true once the element has scrolled into view (at once without IntersectionObserver or with reduced motion). */
export function useInView<T extends Element>(): [RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion() || typeof IntersectionObserver === 'undefined') { setInView(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setInView(true); io.disconnect(); } }, { rootMargin: '0px 0px -10% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, inView];
}

/** 2. A number (or any short text) whose characters pop in one after another: when it first
 *  scrolls into view, and again whenever it changes. */
export function PopNumber({ value, className = '' }: { value: string | number; className?: string }) {
  const text = String(value);
  const [ref, inView] = useInView<HTMLSpanElement>();
  return (
    <span ref={ref} key={text} className={`mo-num${inView ? '' : ' wait'} ${className}`} aria-label={text}>
      {Array.from(text).map((c, i) => <span key={i} aria-hidden="true" style={{ ['--i' as string]: i }}>{c === ' ' ? ' ' : c}</span>)}
    </span>
  );
}

/** 3. A label that slides in fresh each time its text changes ("Save" > "Saving…" > "Saved"). */
export function SwapText({ children }: { children: string }) {
  return <span key={children} className="mo-swap">{children}</span>;
}

const BURST_COLOURS = ['#FF5533', '#FFD447', '#A8EFCB', '#FFB3C7', '#9AD7FF', '#3B1259'];

/** 4. A small confetti burst from an element (or a point). */
export function burst(from: Element | { x: number; y: number }, { count = 26, spread = 120, colours = BURST_COLOURS } = {}) {
  if (typeof document === 'undefined' || reducedMotion()) return;
  let x: number, y: number;
  if ('getBoundingClientRect' in from) { const r = from.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; }
  else ({ x, y } = from);
  for (let i = 0; i < count; i++) {
    const p = document.createElement('i');
    const angle = Math.random() * Math.PI * 2;
    const dist = spread * (0.45 + Math.random() * 0.75);
    const d = 650 + Math.random() * 450;
    p.className = 'mo-burst';
    Object.assign(p.style, {
      left: `${x}px`, top: `${y}px`, background: colours[i % colours.length],
      borderRadius: i % 3 === 0 ? '50%' : '2px', width: `${5 + Math.random() * 6}px`, height: `${5 + Math.random() * 6}px`,
    });
    p.style.setProperty('--x', `${Math.cos(angle) * dist}px`);
    p.style.setProperty('--y', `${Math.sin(angle) * dist + 40}px`);
    p.style.setProperty('--r', `${(Math.random() - 0.5) * 720}deg`);
    p.style.setProperty('--d', `${d}ms`);
    document.body.appendChild(p);
    setTimeout(() => p.remove(), d + 50);
  }
}

/** 6. Two icons sharing one slot; `on` shows the second. The outgoing icon spins and blurs away. */
export function IconSwap({ on, off, onIcon }: { on: boolean; off: ReactNode; onIcon: ReactNode }) {
  return (
    <span className="mo-iswap" aria-hidden="true">
      <span className={on ? 'off' : ''}>{off}</span>
      <span className={on ? '' : 'off'}>{onIcon}</span>
    </span>
  );
}

/** 7. A circle and tick that draw themselves. */
export function DrawCheck({ size = 20, className = '' }: { size?: number; className?: string }) {
  return (
    <svg className={`mo-check ${className}`} width={size} height={size} viewBox="0 0 26 26" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="13" cy="13" r="11.5" />
      <path d="M8 13.5l3.3 3.2L18.2 9.6" />
    </svg>
  );
}

/** 10. Shake an element and flash a red ring, e.g. a form after a failed submit. */
export function shake(el: Element | null | undefined) {
  if (!el || reducedMotion()) return;
  el.classList.remove('mo-shake', 'mo-err-flash');
  void (el as HTMLElement).offsetWidth;
  el.classList.add('mo-shake', 'mo-err-flash');
  setTimeout(() => el.classList.remove('mo-shake', 'mo-err-flash'), 950);
}

/** 11. Clear an input with its letters dissolving away, then call onClear. */
export function dissolveClear(input: HTMLInputElement | null, onClear: () => void) {
  if (!input || !input.value || reducedMotion()) { onClear(); return; }
  const cs = getComputedStyle(input);
  const r = input.getBoundingClientRect();
  const layer = document.createElement('div');
  layer.className = 'mo-dissolve';
  Object.assign(layer.style, {
    position: 'fixed', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, zIndex: '9999',
    font: cs.font, letterSpacing: cs.letterSpacing, color: cs.color,
    paddingLeft: cs.paddingLeft, paddingRight: cs.paddingRight, borderLeft: `${cs.borderLeftWidth} solid transparent`,
  });
  Array.from(input.value).forEach((c, i) => {
    const s = document.createElement('span');
    s.textContent = c === ' ' ? ' ' : c;
    s.style.setProperty('--i', String(i));
    s.style.setProperty('--dx', `${(Math.random() - 0.5) * 12}px`);
    layer.appendChild(s);
  });
  document.body.appendChild(layer);
  onClear();
  setTimeout(() => layer.remove(), 500 + input.value.length * 18 + 50);
}

/** 13. A heading whose words rise in when it scrolls into view. Only for plain text. */
export function RevealText({ text, className = '' }: { text: string; className?: string }) {
  const [ref, inView] = useInView<HTMLSpanElement>();
  const words = text.split(' ');
  return (
    <span ref={ref} className={`mo-words${inView ? ' in' : ''} ${className}`} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} aria-hidden="true"><span className="w"><span style={{ ['--i' as string]: i }}>{w}</span></span>{i < words.length - 1 ? ' ' : ''}</span>
      ))}
    </span>
  );
}

/** 18. Replay the "pop" on a like / star button. */
export function popLike(el: Element | null | undefined) {
  if (!el || reducedMotion()) return;
  el.classList.remove('pop');
  void (el as HTMLElement).offsetWidth;
  el.classList.add('pop');
}

/** 12. A grey placeholder block with a moving sheen. */
export function Skeleton({ className = '', style }: { className?: string; style?: React.CSSProperties }) {
  return <div className={`mo-skel ${className}`} style={style} aria-hidden="true" />;
}

/** 7 + 4. A self-drawing tick that throws a little confetti once it has finished drawing. */
export function CelebrateCheck({ size = 32, className = '' }: { size?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const id = setTimeout(() => { if (ref.current) burst(ref.current, { count: 34, spread: 150 }); }, 700);
    return () => clearTimeout(id);
  }, []);
  return <span ref={ref} className={`inline-flex ${className}`}><DrawCheck size={size} /></span>;
}

/** 3 + 7. Contents of a save button: the label, then a spinner and "Saving…", then a drawn tick and
 *  "Saved" for a moment after a save that did not fail. Put it inside a flex button with a gap. */
export function SaveLabel({ saving, label, failed = false, savingText, savedText }: {
  saving: boolean; label: string; failed?: boolean; savingText?: string; savedText?: string;
}) {
  const { t } = useTranslation();
  const [saved, setSaved] = useState(false);
  const was = useRef(saving);
  useEffect(() => {
    const finished = was.current && !saving && !failed;
    was.current = saving;
    if (!finished) return;
    setSaved(true);
    const id = setTimeout(() => setSaved(false), 1600);
    return () => clearTimeout(id);
  }, [saving, failed]);
  const text = saving ? (savingText ?? t('motion.saving', { defaultValue: 'Saving…' }))
    : saved ? (savedText ?? t('motion.saved', { defaultValue: 'Saved' })) : label;
  return (
    <>
      {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saved ? <DrawCheck size={16} /> : null}
      <SwapText>{text}</SwapText>
    </>
  );
}

/** 12. Placeholder for a panel that is still loading: a heading bar and a few soft rows with a moving sheen. */
export function PanelSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3 py-4" aria-busy="true" aria-label="Loading">
      <Skeleton style={{ height: 22, width: '38%' }} />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-xl border border-black/5 p-4" style={{ opacity: 1 - i * 0.22 }}>
          <Skeleton style={{ width: 40, height: 40, borderRadius: 12, flex: 'none' }} />
          <div className="flex-1 space-y-2">
            <Skeleton style={{ height: 12, width: `${70 - i * 12}%` }} />
            <Skeleton style={{ height: 10, width: `${45 - i * 6}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** 12. Placeholder for a table that is still loading: a header bar and fading rows of cells. */
export function TableSkeleton({ rows = 6, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="rounded-lg border border-black/5 bg-white p-4 space-y-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="flex items-center gap-4" style={{ opacity: r === 0 ? 1 : 1 - r * (0.7 / rows) }}>
          {Array.from({ length: cols }, (_, c) => (
            <Skeleton key={c} style={{ height: r === 0 ? 10 : 14, flex: c === 0 ? 2 : 1, borderRadius: 6 }} />
          ))}
        </div>
      ))}
    </div>
  );
}

/** 11. A small x inside a search box (its parent must be position: relative) that dissolves the text away. */
export function DissolveClear({ value, onClear }: { value: string; onClear: () => void }) {
  if (!value) return null;
  return (
    <button type="button" aria-label="Clear search" className="mo-clear"
      onClick={(e) => dissolveClear(e.currentTarget.parentElement?.querySelector('input') ?? null, onClear)}>
      <X className="w-3.5 h-3.5" />
    </button>
  );
}

/** 8. Overlapping initials that spread apart on hover; each shows its full name as a tooltip. */
export function AvatarGroup({ names, max = 6, size = 30 }: { names: string[]; max?: number; size?: number }) {
  const shown = names.slice(0, max);
  const hues = [12, 45, 150, 200, 265, 330];
  return (
    <span className="mo-avatars" role="list">
      {shown.map((n, i) => (
        <span key={`${n}-${i}`} role="listitem" title={n}
          style={{ width: size, height: size, fontSize: size * 0.38, background: `hsl(${hues[i % hues.length]} 85% 88%)`, color: `hsl(${hues[i % hues.length]} 55% 28%)` }}
          className="inline-flex items-center justify-center font-semibold select-none cursor-default">
          {n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('') || '?'}
        </span>
      ))}
      {names.length > max && (
        <span style={{ width: size, height: size, fontSize: size * 0.34 }} className="inline-flex items-center justify-center font-semibold bg-gray-100 text-gray-500">+{names.length - max}</span>
      )}
    </span>
  );
}
