import type { CSSProperties, ReactNode } from 'react';
import { ArrowLeft, Check, ChevronDown, ChevronRight, type LucideIcon } from 'lucide-react';

// The plain building blocks of the shop's everyday screens (Home, My page,
// Numbers, More): few words, one icon per thing, one action per row.

export const bigBtn = 'w-full inline-flex items-center justify-center gap-2.5 rounded-2xl min-h-[48px] px-4 py-2 text-[15px] leading-tight font-medium text-center transition active:scale-[0.99] disabled:opacity-50';
export const bigDark = `${bigBtn} bg-[#37352F] text-white hover:bg-[#2a2a28]`;
export const bigLine = `${bigBtn} border border-[#37352F] bg-white text-[#37352F] hover:bg-[#F7F7F5]`;
export const bigInput = 'w-full rounded-2xl border border-[#E3E2DF] bg-white px-4 py-2.5 text-base md:text-[15px] text-[#37352F] focus:outline-none focus:border-[#37352F] disabled:text-gray-500';

/** A small square button on Home: icon above one word. */
export const homeTile = 'min-w-0 min-h-[92px] rounded-2xl border notion-border bg-white flex flex-col items-center justify-center gap-2 px-2 py-3 text-sm font-medium text-[#37352F] transition touch-manipulation active:scale-[0.98] hover:bg-[#F7F7F5]';

export function Chip({ icon: Icon, tint, off = false, small = false }: { icon: LucideIcon; tint: string; off?: boolean; small?: boolean }) {
  return (
    <span className={`sf-tint ${small ? 'w-7 h-7 rounded-lg' : 'w-9 h-9 rounded-xl'} flex items-center justify-center shrink-0`} aria-hidden="true"
      style={{ ...(off ? { background: '#F1F1EF', color: '#8F8D88' } : { background: `${tint}1C`, color: tint }), '--tint': off ? '#8F8D88' : tint } as CSSProperties}>
      <Icon className={small ? 'w-4 h-4' : 'w-[18px] h-[18px]'} />
    </span>
  );
}

export function EasyTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 mb-5">
      <h1 className="text-2xl md:text-3xl font-serif-display font-semibold">{children}</h1>
      {right}
    </div>
  );
}

/** "‹ My page": back to the screen this one was opened from. */
export function BackLink({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} data-back
      className="mb-4 -ml-1 inline-flex items-center gap-2 rounded-lg px-1 py-1.5 text-sm font-semibold text-gray-600 hover:text-[#37352F]">
      <ArrowLeft className="w-5 h-5" />{label}
    </button>
  );
}

export function EasyList({ children }: { children: ReactNode }) {
  return <div className="rounded-2xl border notion-border bg-white divide-y divide-[#EFEEEC] overflow-hidden">{children}</div>;
}

export function ProPill() {
  return <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-900 text-xs font-bold px-2 py-0.5">Pro</span>;
}

/** A row that opens something. */
export function EasyLink({ icon, tint, label, text, badge, onClick, testId }: {
  icon: LucideIcon; tint: string; label: string; text?: ReactNode; badge?: ReactNode; onClick: () => void; testId?: string;
}) {
  return (
    <button type="button" onClick={onClick} data-easy={testId} className="w-full flex items-center gap-3.5 px-4 py-3 text-left hover:bg-[#F7F7F5] transition">
      <Chip icon={icon} tint={tint} />
      <span className="flex-1 min-w-0 text-[15px] font-medium leading-snug">{label}
        {text && <span className="block mt-0.5 text-sm font-normal text-gray-600">{text}</span>}
      </span>
      {badge}
      <ChevronRight className="w-5 h-5 text-gray-400 shrink-0" />
    </button>
  );
}

export function BigSwitch({ on, onChange, disabled, label, testId }: { on: boolean; onChange: () => void; disabled?: boolean; label: string; testId?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={onChange} data-switch={testId}
      className={`relative w-12 h-7 rounded-full shrink-0 transition disabled:opacity-50 ${on ? 'bg-green-600' : 'bg-[#C9C8C4]'}`}>
      <span className={`absolute top-[3px] left-[3px] w-[22px] h-[22px] rounded-full bg-white shadow transition ${on ? 'translate-x-5' : ''}`} />
    </button>
  );
}

/** A label above its field. */
export function EasyField({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="block text-sm font-semibold">{label}
      <span className="block mt-1.5 font-normal">{children}</span>
      {hint && <span className="block mt-1.5 text-sm font-normal leading-snug text-gray-600">{hint}</span>}
    </label>
  );
}

/** One of a few: a tick on the chosen one. */
export function EasyChoice<T extends string>({ value, options, onChange, testId }: {
  value: T; options: Array<{ id: T; label: string; text?: string }>; onChange: (id: T) => void; testId?: string;
}) {
  return (
    <div className="space-y-2.5" role="radiogroup" data-choice={testId}>
      {options.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id)} data-option={o.id}
          className={`w-full flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-left transition ${value === o.id ? 'border-green-600 bg-green-50' : 'border-[#E3E2DF] bg-white hover:border-gray-400'}`}>
          <span className={`mt-0.5 w-5 h-5 rounded-full shrink-0 flex items-center justify-center ${value === o.id ? 'bg-green-600 text-white' : 'border-2 border-[#C9C8C4]'}`}>{value === o.id && <Check className="w-3.5 h-3.5" strokeWidth={3} />}</span>
          <span className="min-w-0">
            <span className="block text-[15px] font-medium leading-snug">{o.label}</span>
            {o.text && <span className="block mt-0.5 text-sm leading-snug text-gray-600">{o.text}</span>}
          </span>
        </button>
      ))}
    </div>
  );
}

/** A few short options side by side. */
export function EasyPills<T extends string>({ value, options, onChange, label, testId }: {
  value: T; options: Array<[id: T, label: string]>; onChange: (id: T) => void; label: string; testId?: string;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={label} data-pills={testId}>
      {options.map(([id, text]) => (
        <button key={id} type="button" role="radio" aria-checked={value === id} onClick={() => onChange(id)} data-option={id} className={pillCls(value === id)}>{text}</button>
      ))}
    </div>
  );
}
export const pillCls = (on: boolean) => `inline-flex items-center gap-1.5 rounded-full border px-4 min-h-[42px] text-[15px] font-medium transition disabled:opacity-40 ${on ? 'border-green-600 bg-green-50' : 'border-[#E3E2DF] bg-white hover:border-gray-400'}`;

/** Closed until tapped: what few shops need. */
export function EasyMore({ label, children, testId }: { label: string; children: ReactNode; testId?: string }) {
  return (
    <details className="group rounded-2xl border notion-border bg-white" data-more-options={testId}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-[15px] font-medium [&::-webkit-details-marker]:hidden">
        {label}<ChevronDown className="w-5 h-5 shrink-0 text-gray-400 transition group-open:rotate-180" />
      </summary>
      <div className="space-y-5 border-t notion-border px-4 py-4">{children}</div>
    </details>
  );
}

/** "Are you sure?" on the spot. */
export function EasyAsk({ title, text, yes, no, busy, onYes, onNo, testId }: {
  title: string; text?: string; yes: string; no: string; busy?: boolean; onYes: () => void; onNo: () => void; testId?: string;
}) {
  return (
    <div className="rounded-2xl border notion-border bg-white px-5 py-4" role="alertdialog" aria-label={title} data-ask={testId}>
      <p className="text-[15px] font-semibold">{title}</p>
      {text && <p className="mt-1 text-sm leading-snug text-gray-600">{text}</p>}
      <div className="mt-4 grid grid-cols-2 gap-3">
        <button type="button" onClick={onNo} disabled={busy} className={bigLine}>{no}</button>
        <button type="button" onClick={onYes} disabled={busy} data-ask-yes className={`${bigBtn} bg-red-600 text-white hover:bg-red-700`}>{yes}</button>
      </div>
    </div>
  );
}
