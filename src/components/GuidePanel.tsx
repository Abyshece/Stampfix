import { useEffect, useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight, BadgePercent, BarChart3, BookOpen, ClipboardList, Info, LifeBuoy, Lightbulb, Megaphone,
  Rocket, ScanLine, Settings, Sparkles, Store, Users, UtensilsCrossed, type LucideIcon,
} from 'lucide-react';
import { GUIDE, type GuideBlock, type GuideTarget } from '../lib/guideContent';

// The Guide in the dashboard sidebar: every page explained, with examples.
// The text lives in lib/guideContent.ts (English and German).

const ICON: Record<string, LucideIcon> = {
  start: Rocket, scanner: ScanLine, orders: ClipboardList, customers: Users, 'business-page': Store, menu: UtensilsCrossed,
  campaigns: Megaphone, deals: BadgePercent, insights: BarChart3, settings: Settings, help: LifeBuoy,
};

/** "**bold**" in the guide text. */
function rich(text: string): ReactNode {
  return text.split('**').map((part, i) => (i % 2 ? <strong key={i} className="font-semibold text-[#37352F]">{part}</strong> : part));
}

const sectionId = (id: string) => `guide-${id}`;

export function GuidePanel({ onOpen, canOpen, onShowTour }: {
  onOpen: (to: GuideTarget) => void;
  /** False for a page this person may not open (staff). */
  canOpen: (to: GuideTarget) => boolean;
  /** Opens the setup steps; left out when they can't be shown (staff). */
  onShowTour?: () => void;
}) {
  const { t, i18n } = useTranslation();
  const g = GUIDE[i18n.language?.startsWith('de') ? 'de' : 'en'];
  const tocRef = useRef<HTMLDetailsElement>(null);

  // /guide#menu opens at that section.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(sectionId(id))?.scrollIntoView({ block: 'start' });
  }, []);

  const jump = (id: string) => {
    window.history.replaceState(window.history.state, '', `#${id}`);
    // Close the phone contents first: closing it moves the page up.
    if (tocRef.current) tocRef.current.open = false;
    requestAnimationFrame(() => document.getElementById(sectionId(id))?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const openButton = (label: string, to: GuideTarget, key?: number) => canOpen(to) && (
    <button key={key} type="button" onClick={() => onOpen(to)} data-guide-open
      className="inline-flex items-center gap-1.5 rounded-lg border notion-border bg-white px-3 py-1.5 text-sm font-medium text-[#37352F] hover:bg-[#F7F7F5] transition">
      {label}<ArrowRight className="w-4 h-4" />
    </button>
  );

  const block = (b: GuideBlock, i: number): ReactNode => {
    switch (b.kind) {
      case 'h': return <h3 key={i} className="text-base font-semibold text-[#37352F] pt-3">{b.text}</h3>;
      case 'p': return <p key={i} className="text-[15px] leading-relaxed text-gray-600">{rich(b.text)}</p>;
      case 'steps': return (
        <ol key={i} className="space-y-2.5">
          {b.items.map((it, n) => (
            <li key={n} className="flex gap-3 text-[15px] leading-relaxed text-gray-600">
              <span className="mt-0.5 w-6 h-6 shrink-0 rounded-full bg-[#37352F] text-white text-xs font-semibold flex items-center justify-center">{n + 1}</span>
              <span>{rich(it)}</span>
            </li>
          ))}
        </ol>
      );
      case 'list': return (
        <ul key={i} className="space-y-2 list-disc pl-5 marker:text-gray-300">
          {b.items.map((it, n) => <li key={n} className="text-[15px] leading-relaxed text-gray-600 pl-1">{rich(it)}</li>)}
        </ul>
      );
      case 'example': return (
        <div key={i} className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3" data-guide-example>
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-amber-700 mb-1"><Sparkles className="w-3.5 h-3.5" />{g.example}</div>
          <p className="text-[15px] leading-relaxed text-amber-900">{rich(b.text)}</p>
        </div>
      );
      case 'tip': return (
        <div key={i} className="rounded-xl border border-green-200 bg-green-50 px-4 py-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-green-700 mb-1"><Lightbulb className="w-3.5 h-3.5" />{g.tip}</div>
          <p className="text-[15px] leading-relaxed text-green-900">{rich(b.text)}</p>
        </div>
      );
      case 'note': return (
        <div key={i} className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-blue-700 mb-1"><Info className="w-3.5 h-3.5" />{g.note}</div>
          <p className="text-[15px] leading-relaxed text-blue-900">{rich(b.text)}</p>
        </div>
      );
      case 'open': return <div key={i}>{openButton(b.label, b.to)}</div>;
    }
  };

  const tocLinks = (
    <ol className="space-y-0.5">
      {g.sections.map((s) => {
        const Icon = ICON[s.id] ?? BookOpen;
        return (
          <li key={s.id}>
            <button type="button" onClick={() => jump(s.id)} data-guide-toc={s.id}
              className="w-full flex items-start gap-2 rounded-md px-2 py-1.5 text-left text-sm leading-snug text-gray-600 hover:bg-[#EFEFEE] hover:text-[#37352F] transition">
              <Icon className="w-4 h-4 shrink-0 mt-px text-gray-400" /><span>{s.title}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );

  return (
    <div className="max-w-5xl" data-guide>
      <header className="mb-6">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
          <BookOpen className="w-4 h-4" />{t('dash.guide.kicker', { defaultValue: 'Guide' })}
        </div>
        <h1 className="text-3xl md:text-4xl font-serif-display font-semibold mb-2">{g.title}</h1>
        <p className="text-gray-500">{g.sub}</p>
      </header>

      {onShowTour && (
        <div className="mb-8 rounded-xl border notion-border bg-[#F7F7F5] p-4 flex flex-wrap items-center gap-3" data-guide-tour>
          <span className="w-10 h-10 rounded-lg bg-white border notion-border flex items-center justify-center shrink-0"><Rocket className="w-5 h-5 text-[#37352F]" /></span>
          <div className="flex-1 min-w-[200px]">
            <div className="font-semibold text-[#37352F]">{g.tourTitle}</div>
            <div className="text-sm text-gray-500">{g.tourBody}</div>
          </div>
          <button type="button" onClick={onShowTour} data-guide-show-tour
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#37352F] px-3.5 py-2 text-sm font-medium text-white hover:bg-[#2a2a28] transition">
            {g.tourButton}<ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="lg:grid lg:grid-cols-[210px_minmax(0,1fr)] lg:gap-10">
        <nav className="hidden lg:block" aria-label={g.toc}>
          <div className="sticky top-6">
            <div className="px-2 mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">{g.toc}</div>
            {tocLinks}
          </div>
        </nav>
        <details ref={tocRef} className="lg:hidden mb-8 rounded-xl border notion-border bg-white" data-guide-toc-mobile>
          <summary className="cursor-pointer select-none px-4 py-3 text-sm font-semibold text-[#37352F]">{g.toc}</summary>
          <div className="px-2 pb-3">{tocLinks}</div>
        </details>

        <div className="min-w-0 space-y-14">
          {g.sections.map((s) => {
            const Icon = ICON[s.id] ?? BookOpen;
            return (
              <section key={s.id} id={sectionId(s.id)} data-guide-section={s.id} className="scroll-mt-6">
                <div className="flex items-center gap-3 mb-3">
                  <span className="w-9 h-9 shrink-0 rounded-lg bg-[#EFEFEE] flex items-center justify-center"><Icon className="w-5 h-5 text-[#37352F]" /></span>
                  <h2 className="text-xl md:text-2xl font-semibold text-[#37352F]">{s.title}</h2>
                </div>
                <p className="text-[15px] leading-relaxed text-gray-600">{rich(s.intro)}</p>
                {s.open && <div className="mt-3">{openButton(s.open.label, s.open.to)}</div>}
                <div className="mt-4 space-y-3">{s.blocks.map(block)}</div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
