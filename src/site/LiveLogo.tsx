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
/** 0 up to 1 and back to 0. */
const bump = (v: number) => Math.sin(Math.PI * clamp(v)) ** 2;
/** What an impact leaves behind: a wobble that dies out. */
const wobble = (t: number) => (t <= 0 ? 0 : Math.exp(-8 * t) * Math.sin(21 * t));

const still = (): Pose[] => CENTRES.map(() => ({ x: 0, y: 0, turn: 0, squash: 0 }));

const CROUCH = 0.2, AIR = 0.56;
/** Crouch, jump `slots` places along with a turn in the air, land with a squash. */
function jump(p: Pose, t: number, slots: number, turn: number, height: number) {
  const u = clamp((t - CROUCH) / AIR);
  p.x += slots * SLOT * (0.35 * u + 0.65 * smooth(u));
  p.y -= height * (1 - Math.abs(2 * u - 1) ** 2.3);
  p.turn += turn * smooth(u);
  p.squash += -0.2 * bump(t / (CROUCH * 1.5)) + 0.1 * Math.sin(2 * Math.PI * u) ** 2 - 0.36 * wobble(t - CROUCH - AIR);
}
/** Duck and scoot `slots` places along while someone passes overhead, then feel them land. */
function scoot(p: Pose, t: number, slots: number, turn: number) {
  const u = (t - CROUCH - 0.1) / 0.38;
  p.x += slots * SLOT * smooth(u);
  p.turn += turn * smooth(u);
  p.squash -= 0.14 * bump((t - CROUCH) / AIR);
  p.y -= 9 * bump((t - CROUCH - AIR - 0.02) / 0.2);
}

const SQUARE = 0, CIRCLE = 1, CROSS = 2;

/** Whoever is first jumps over the other two, until all three have had a turn. When the square wears
 *  its hat, it keeps its head up and the others jump high enough to clear it. */
const leapfrog: Act = {
  seconds: 3.3,
  pose: (t, hat) => {
    const p = still();
    const beat = 0.92;
    [[SQUARE, CIRCLE, CROSS], [CIRCLE, CROSS, SQUARE], [CROSS, SQUARE, CIRCLE]].forEach(([jumper, near, far], i) => {
      const at = t - i * beat;
      jump(p[jumper], at, 2, jumper === CROSS ? 270 : hat ? 0 : 360, hat && jumper !== SQUARE ? 138 : 92);
      scoot(p[near], at, -1, near === CROSS ? -90 : 0);
      scoot(p[far], at, -1, far === CROSS ? -90 : 0);
    });
    return p;
  },
};

/** The square takes a run-up into the circle, the circle rolls into the cross, the cross is knocked into the air. */
const shove: Act = {
  seconds: 2.4,
  pose: (t) => {
    const p = still();
    const hit = 0.62, hit2 = 0.74, back = 1.15;
    const [square, circle, cross] = p;
    square.x = -14 * smooth(t / 0.4) + 45 * clamp((t - 0.42) / (hit - 0.42)) ** 2 - 31 * smooth((t - back) / 0.55);
    square.turn = -9 * smooth(t / 0.4) + 17 * smooth((t - 0.42) / 0.2) - 8 * smooth((t - hit) / 0.25);
    square.squash = 0.4 * wobble(t - hit);
    circle.x = 25 * clamp((t - hit) / (hit2 - hit)) - 25 * smooth((t - back + 0.08) / 0.55);
    circle.squash = 0.3 * wobble(t - hit) + 0.3 * wobble(t - hit2);
    const u = clamp((t - hit2) / 0.72);
    cross.y = -4 * 74 * u * (1 - u);
    cross.x = 10 * bump(u);
    cross.turn = 360 * (1 - (1 - u) ** 2);
    cross.squash = -0.34 * wobble(t - hit2 - 0.72);
    return p;
  },
};

/** The cross cartwheels over the circle and takes its place; the circle bounces over it to get it back. */
const swap: Act = {
  seconds: 2.4,
  pose: (t) => {
    const p = still();
    jump(p[CROSS], t, -1, -180, 92);
    scoot(p[CIRCLE], t, 1, 0);
    jump(p[CIRCLE], t - 1.05, -1, 0, 92);
    scoot(p[CROSS], t - 1.05, 1, 90);
    // The square looks on, and hops along with each landing.
    for (const land of [CROUCH + AIR, 1.05 + CROUCH + AIR]) {
      p[SQUARE].y -= 13 * bump((t - land) / 0.24);
      p[SQUARE].squash -= 0.18 * wobble(t - land - 0.24);
    }
    return p;
  },
};

const ACTS = [leapfrog, shove, swap];
const FIRST_WAIT = 1200, REST = 2600;
/** Above 1 plays every act slower. */
const PACE = 1.15;

/** One list of keyframes per shape. */
function keyframes({ seconds, pose }: Act, hat: boolean): Keyframe[][] {
  const frames = Math.round(seconds * 60);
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
      running = shapes.map((s, i) => s.animate(tracks[i], { duration: act.seconds * 1000 * PACE }));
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
