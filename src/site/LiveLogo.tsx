import { useEffect, useRef, type ReactNode } from 'react';
import { reducedMotion } from '../lib/motion';

// The logo's square, circle and cross, alive: every few seconds they leapfrog, shove or swap,
// and always end up back in the real logo. Hovering the logo starts the next act straight away.
//
// Each act is a plain function of time, turned into transform keyframes once. The browser then plays
// them by itself, so they stay smooth while the page is busy.

/** Drawn in the same 282 x 90 box as components/Logo. SLOT is the distance between two shapes. */
const W = 282, H = 90, SLOT = 99, HALF = 33;
const CENTRES = [41, 140, 240];

/** Where a shape is, compared to its place in the logo. `squash`: below 0 is flatter, above 0 is taller. */
interface Pose { x: number; y: number; turn: number; squash: number }
type Act = { seconds: number; pose: (t: number, hat: boolean) => Pose[] };

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => { const c = clamp(v); return c * c * c * (c * (6 * c - 15) + 10); };
const easeOut = (v: number) => 1 - (1 - clamp(v)) ** 3;
/** 0 up to 1 and back to 0. */
const bump = (v: number) => Math.sin(Math.PI * clamp(v)) ** 2;
/** What a landing leaves behind: a soft give that settles. */
const settle = (t: number) => (t <= 0 ? 0 : Math.exp(-9 * t) * Math.sin(13 * t));

const still = (): Pose[] => CENTRES.map(() => ({ x: 0, y: 0, turn: 0, squash: 0 }));

const CROUCH = 0.14, AIR = 0.52;
/** Dip, jump `slots` places along with a turn in the air, land softly. Every part starts and ends at
 *  a standstill, so there is no jerk at take-off or landing. */
function jump(p: Pose, t: number, slots: number, turn: number, height: number) {
  const u = clamp((t - CROUCH) / AIR);
  p.x += slots * SLOT * smooth(u);
  p.y -= height * Math.sin(Math.PI * u) ** 1.5;
  p.turn += turn * smooth(u);
  p.squash += -0.13 * bump(t / (CROUCH * 2)) + 0.07 * Math.sin(2 * Math.PI * u) ** 2 - 0.3 * settle(t - CROUCH - AIR + 0.03);
}
/** Duck and glide `slots` places along while someone passes overhead. */
function scoot(p: Pose, t: number, slots: number, turn: number) {
  const u = (t - CROUCH - 0.06) / 0.4;
  p.x += slots * SLOT * smooth(u);
  p.turn += turn * smooth(u);
  p.squash -= 0.12 * bump((t - CROUCH) / AIR);
}

const SQUARE = 0, CIRCLE = 1, CROSS = 2;

/** Whoever is first jumps over the other two, until all three have had a turn. Each one takes off as
 *  the last one lands. When the square wears its hat, it keeps its head up and the others jump high
 *  enough to clear it. */
const leapfrog: Act = {
  seconds: 2.3,
  pose: (t, hat) => {
    const p = still();
    const beat = 0.54;
    [[SQUARE, CIRCLE, CROSS], [CIRCLE, CROSS, SQUARE], [CROSS, SQUARE, CIRCLE]].forEach(([jumper, near, far], i) => {
      const at = t - i * beat;
      jump(p[jumper], at, 2, jumper === CROSS ? 270 : hat ? 0 : 360, hat && jumper !== SQUARE ? 140 : 100);
      scoot(p[near], at, -1, near === CROSS ? -90 : 0);
      scoot(p[far], at, -1, far === CROSS ? -90 : 0);
    });
    return p;
  },
};

/** The square leans back and glides into the circle, the circle rolls into the cross, the cross is tossed into the air. */
const shove: Act = {
  seconds: 1.7,
  pose: (t) => {
    const p = still();
    const hit = 0.44, hit2 = 0.53, back = 0.72, air = 0.62;
    const [square, circle, cross] = p;
    const home = smooth((t - back) / 0.6);
    // Up to speed until the hit, then the push passes on and each one glides to a stop.
    square.x = -14 * smooth(t / 0.28) + 45 * clamp((t - 0.22) / (hit - 0.22)) ** 2 + 6 * easeOut((t - hit) / 0.25) - 37 * home;
    square.turn = -8 * smooth(t / 0.28) + 13 * smooth((t - 0.22) / 0.26) - 5 * smooth((t - hit) / 0.35);
    square.squash = 0.2 * settle(t - hit);
    circle.x = 28 * easeOut((t - hit) / 0.22) - 28 * home;
    circle.squash = 0.22 * settle(t - hit);
    const u = clamp((t - hit2) / air);
    cross.y = -78 * Math.sin(Math.PI * u) ** 1.3;
    cross.x = 11 * bump(u);
    cross.turn = 360 * smooth(u * 0.85 + 0.15 * u * u);
    cross.squash = -0.26 * settle(t - hit2 - air + 0.03);
    return p;
  },
};

/** The cross cartwheels over the circle and takes its place; the circle hops over it to get it back. */
const swap: Act = {
  seconds: 1.75,
  pose: (t) => {
    const p = still();
    const beat = 0.56;
    jump(p[CROSS], t, -1, -180, 100);
    scoot(p[CIRCLE], t, 1, 0);
    jump(p[CIRCLE], t - beat, -1, 0, 100);
    scoot(p[CROSS], t - beat, 1, 90);
    // The square looks on and bobs along.
    p[SQUARE].squash -= 0.1 * bump((t - CROUCH) / AIR) + 0.1 * bump((t - beat - CROUCH) / AIR);
    return p;
  },
};

const ACTS = [leapfrog, shove, swap];
const FIRST_WAIT = 1200, REST = 2200;

/** One list of keyframes per shape. */
function keyframes({ seconds, pose }: Act, hat: boolean): Keyframe[][] {
  const frames = Math.round(seconds * 120);
  const out: Keyframe[][] = CENTRES.map(() => []);
  for (let f = 0; f <= frames; f++) {
    pose((f / frames) * seconds, hat).forEach(({ x, y, turn, squash }, i) => {
      const tall = 1 + squash, wide = 1 / tall ** 0.7;
      const foot = HALF * (1 - tall); // squash towards the ground, not the middle
      out[i].push({ transform: `translate(${((x / W) * 100).toFixed(3)}%, ${(((y + foot) / H) * 100).toFixed(3)}%) scale(${wide.toFixed(4)}, ${tall.toFixed(4)}) rotate(${turn.toFixed(2)}deg)` });
    });
  }
  return out;
}

const SHAPES = [
  <rect x="8" y="12" width="66" height="66" rx="4" />,
  <circle cx="140" cy="45" r="34" />,
  <>
    <rect x="195" y="36" width="90" height="18" rx="9" transform="rotate(45 240 45)" />
    <rect x="195" y="36" width="90" height="18" rx="9" transform="rotate(-45 240 45)" />
  </>,
];

/** `hat` is worn by the square and goes wherever the square goes. */
export function LiveLogo({ hat }: { hat?: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const wearsHat = !!hat;
  useEffect(() => {
    const el = ref.current;
    if (!el || !el.animate || reducedMotion()) return;
    const shapes = [...el.children];
    const hoverTarget = el.closest('a') ?? el;
    let next = 0, timer = 0, visible = false, running: Animation[] = [];

    const wait = (ms: number) => { clearTimeout(timer); timer = window.setTimeout(play, ms); };
    const play = () => {
      if (!visible || running.length) return;
      clearTimeout(timer);
      const act = ACTS[next++ % ACTS.length];
      const tracks = keyframes(act, wearsHat);
      running = shapes.map((s, i) => s.animate(tracks[i], { duration: act.seconds * 1000 }));
      running[0].onfinish = () => { running = []; wait(REST); };
    };
    // Only while the logo is on screen.
    const seen = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !running.length) wait(FIRST_WAIT);
    });
    seen.observe(el);
    hoverTarget.addEventListener('pointerenter', play);
    return () => {
      clearTimeout(timer);
      seen.disconnect();
      hoverTarget.removeEventListener('pointerenter', play);
      running.forEach((a) => a.cancel());
    };
  }, [wearsHat]);
  return (
    <span ref={ref} className="live-logo" role="img" aria-label="Stampfix">
      {SHAPES.map((shape, i) => (
        <span key={i} aria-hidden="true" style={{ transformOrigin: `${(CENTRES[i] / W) * 100}% 50%` }}>
          <svg viewBox={`0 0 ${W} ${H}`} fill="currentColor">{shape}</svg>
          {i === SQUARE && hat}
        </span>
      ))}
    </span>
  );
}
