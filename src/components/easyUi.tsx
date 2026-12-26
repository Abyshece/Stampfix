import type { ReactNode } from 'react';
import { ArrowLeft, ChevronRight, type LucideIcon } from 'lucide-react';

// The big, plain building blocks of the shop's everyday screens (Home, My
// page, Numbers, More): large text, one icon per thing, one action per row.

export const bigBtn = 'w-full inline-flex items-center justify-center gap-2.5 rounded-2xl min-h-[56px] px-4 py-2 text-[17px] leading-tight font-semibold text-center transition active:scale-[0.99] disabled:opacity-50';
export const bigDark = `${bigBtn} bg-[#37352F] text-white hover:bg-[#2a2a28]`;
export const bigLine = `${bigBtn} border-2 border-[#37352F] bg-white text-[#37352F] hover:bg-[#F7F7F5]`;
export const bigInput = 'w-full rounded-2xl border-2 border-[#E3E2DF] bg-white px-4 py-3 text-[17px] text-[#37352F] focus:outline-none focus:border-[#37352F] disabled:text-gray-500';

export function Chip({ icon: Icon, tint, off = false }: { icon: LucideIcon; tint: string; off?: boolean }) {
  return (
    <span className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0" aria-hidden="true"
      style={off ? { background: '#F1F1EF', color: '#8F8D88' } : { background: `${tint}1C`, color: tint }}>
      <Icon className="w-[22px] h-[22px]" />
    </span>
  );
}

export function EasyTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 mb-5">
      <h1 className="text-3xl md:text-4xl font-serif-display font-semibold">{children}</h1>
      {right}
    </div>
  );
}

/** "‹ My page": back to the screen this one was opened from. */
export function BackLink({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} data-back
      className="mb-4 -ml-1 inline-flex items-center gap-2 rounded-lg px-1 py-1.5 text-[15px] font-semibold text-gray-600 hover:text-[#37352F]">
      <ArrowLeft className="w-5 h-5" />{label}
    </button>
  );
}

export function EasyList({ children }: { children: ReactNode }) {
  return <div className="rounded-[20px] border notion-border bg-white divide-y divide-[#EFEEEC] overflow-hidden">{children}</div>;
}

/** A row that opens something. */
export function EasyLink({ icon, tint, label, badge, onClick, testId }: {
  icon: LucideIcon; tint: string; label: string; badge?: ReactNode; onClick: () => void; testId?: string;
}) {
  return (
    <button type="button" onClick={onClick} data-easy={testId} className="w-full flex items-center gap-3.5 px-4 py-3.5 text-left hover:bg-[#F7F7F5] transition">
      <Chip icon={icon} tint={tint} />
      <span className="flex-1 min-w-0 text-[17px] font-semibold leading-snug">{label}</span>
      {badge}
      <ChevronRight className="w-5 h-5 text-gray-400 shrink-0" />
    </button>
  );
}

export function BigSwitch({ on, onChange, disabled, label, testId }: { on: boolean; onChange: () => void; disabled?: boolean; label: string; testId?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={onChange} data-switch={testId}
      className={`relative w-14 h-8 rounded-full shrink-0 transition disabled:opacity-50 ${on ? 'bg-green-600' : 'bg-[#C9C8C4]'}`}>
      <span className={`absolute top-[3px] left-[3px] w-[26px] h-[26px] rounded-full bg-white shadow transition ${on ? 'translate-x-6' : ''}`} />
    </button>
  );
}
