import { useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { Check, Gift, X } from 'lucide-react';

export interface CelebrationData {
  customerName: string;
  currentStamps: number;
  maxStamps: number;
  offerTitle: string;
  /** True when this scan redeemed the reward (card reset to 0). */
  redeemed: boolean;
}

const COLORS = ['#637BEC', '#373942', '#FBFBFD'];

/** One place on the card, in the shapes of the Stampfix logo. */
function Place({ n, on }: { n: number; on: boolean }) {
  const cls = `w-full h-full ${on ? 'text-[#373942]' : 'text-[#99CF2A]'}`;
  return n % 3 === 2 ? (
    <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth={6.5} strokeLinecap="round"><path d="M5 5l14 14M19 5L5 19" /></svg>
  ) : <span className={`block bg-current ${cls} ${n % 3 ? 'rounded-full' : 'rounded-[14%]'}`} />;
}

/**
 * The whole screen after a successful scan: a tick, how many stamps the
 * customer has now, and the card filling up. Confetti when a reward is reached
 * or given. Closes by itself after 5 seconds (restarting on each fresh scan)
 * and on tap.
 */
export function ScanCelebration({ data, next, onClose }: {
  data: CelebrationData;
  /** The camera is still on behind it, for the next customer. */
  next: boolean; onClose: () => void;
}) {
  const { t } = useTranslation();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const timer = setTimeout(() => closeRef.current(), 5000);
    return () => clearTimeout(timer);
  }, [data]);

  const left = Math.max(0, data.maxStamps - data.currentStamps);
  const unlocked = !data.redeemed && data.maxStamps > 0 && left === 0;
  const big = data.redeemed || unlocked;
  const pieces = useMemo(() => (big ? Array.from({ length: 60 }, (_, id) => {
    const duration = 2.3 + Math.random() * 1.9;
    // A negative delay starts each piece partway through its fall, so it is dense from the first frame.
    return { id, duration, delay: -Math.random() * duration, left: Math.random() * 100, size: 8 + Math.random() * 10 };
  }) : []), [big]);

  const headline = data.redeemed ? t('cust.celebrate.hRedeemed', { defaultValue: 'Reward redeemed!' })
    : unlocked ? t('cust.celebrate.hUnlocked', { defaultValue: 'Reward unlocked!' })
      : t(`dash.scan.has${data.currentStamps === 1 ? 'One' : 'Many'}`, { name: data.customerName, n: data.currentStamps, defaultValue: data.currentStamps === 1 ? '{{name}} has 1 stamp' : '{{name}} has {{n}} stamps' });
  const sub = data.redeemed ? t('cust.celebrate.sRedeemed', { name: data.customerName, offer: data.offerTitle, defaultValue: '{{name}} just enjoyed “{{offer}}”' })
    : unlocked ? t('cust.celebrate.sUnlocked', { name: data.customerName, offer: data.offerTitle, defaultValue: '{{name}} earned “{{offer}}”' })
      : t('dash.scan.toGo', { n: left, offer: data.offerTitle, defaultValue: '{{n}} more for: {{offer}}' });
  const total = Math.min(data.maxStamps || 0, 20);

  return createPortal(
    <div onClick={onClose} role="status" data-theme-keep data-celebration={big ? 'reward' : 'stamp'}
      className="fixed inset-0 z-[100] overflow-y-auto cursor-pointer bg-[#B7F535] text-[#373942] flex flex-col items-center px-6 py-8 text-center">
      <style>{`
        @keyframes sc-fall { 0%{transform:translateY(-14vh) rotate(0)} 100%{transform:translateY(112vh) rotate(720deg)} }
        @keyframes sc-pop { 0%{transform:scale(.5)} 60%{transform:scale(1.07)} 100%{transform:scale(1)} }
      `}</style>
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {pieces.map((p) => (
          <span key={p.id} style={{ position: 'absolute', top: 0, left: `${p.left}%`, width: p.size, height: p.size, background: COLORS[p.id % 3], borderRadius: p.id % 2 ? '50%' : 2, animation: `sc-fall ${p.duration}s linear ${p.delay}s infinite` }} />
        ))}
      </div>
      <div className="relative my-auto w-full max-w-sm flex flex-col items-center">
        <span className="w-[min(44vw,26dvh,220px)] aspect-square rounded-full bg-[#373942] text-[#B7F535] flex items-center justify-center" style={{ animation: 'sc-pop .45s cubic-bezier(.2,.8,.2,1.2) both' }}>
          {big ? <Gift className="w-1/2 h-1/2" strokeWidth={1.8} /> : <Check className="w-1/2 h-1/2" strokeWidth={2.6} />}
        </span>
        <h2 className="mt-7 text-[30px] font-serif-display text-balance break-words max-w-full">{headline}</h2>
        <p className="mt-2 text-lg leading-snug text-balance">{sub}</p>
        {total > 0 && !data.redeemed && (
          <div className="mt-7 grid gap-3" style={{ gridTemplateColumns: `repeat(${total > 5 ? Math.ceil(total / 2) : total}, auto)` }} data-places>
            {Array.from({ length: total }, (_, i) => <span key={i} className={total > 12 ? 'w-5 h-5' : 'w-9 h-9'}><Place n={i} on={i < data.currentStamps} /></span>)}
          </div>
        )}
        <button type="button" onClick={onClose} data-next className="mt-9 w-full min-h-[54px] rounded-full bg-[#373942] text-white text-base font-semibold transition active:scale-[0.98]">
          {next ? t('dash.scan.next', { defaultValue: 'Next customer' }) : t('dash.scan.done', { defaultValue: 'Done' })}
        </button>
      </div>
    </div>,
    document.body,
  );
}

/** A stamp that didn't work (unknown customer, blocked card): says why for a moment. */
export function ScanProblem({ message }: { message: string }) {
  return createPortal(
    <div role="alert" data-theme-keep data-scan-problem className="fixed inset-0 z-[100] bg-[#373942] text-white flex flex-col items-center justify-center gap-7 px-6 text-center">
      <span className="w-[min(44vw,26dvh,200px)] aspect-square rounded-full bg-red-600 flex items-center justify-center"><X className="w-1/2 h-1/2" strokeWidth={2.4} /></span>
      <p className="text-[26px] font-serif-display max-w-sm">{message}</p>
    </div>,
    document.body,
  );
}
