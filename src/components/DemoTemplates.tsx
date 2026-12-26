import { useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink, Loader2, Palette, Plus, Search } from 'lucide-react';
import { btnDark, btnLight, iconBtn, inputCls } from './addonsUi';
import { BusinessPageView, pageTheme } from './BusinessPage';
import { PhoneScreen } from './BusinessPagePanel';
import { DEMO_TEMPLATES, categoryDemo, currentDemo, type DemoTemplate } from '../lib/categoryDemos';
import { demoToPage, normalizeDemo, type PublicDemo } from '../lib/demoPages';

// Admin > Demo pages > Templates: a ready-made page for every kind of shop, each
// shown as it looks now. "Use template" starts a customer's demo from it;
// "Change look" opens the template itself in the editor.

type Lang = 'de' | 'en';
/** What the list shows, kept while a template is open; last is the one opened (the list returns to it). */
export interface TemplateView { q: string; group: string | null; lang: Lang; last: string | null }

export function DemoTemplates({ view, onView, readOnly, opening, onUse, onEdit }: {
  view: TemplateView; onView: (v: TemplateView) => void; readOnly: boolean;
  /** The template being opened. */
  opening: string | null; onUse: (t: DemoTemplate) => void; onEdit: (t: DemoTemplate) => void;
}) {
  const words = view.q.trim().toLowerCase();
  const groups = DEMO_TEMPLATES.filter((g) => !view.group || g.name === view.group)
    .map((g) => ({ ...g, templates: g.templates.filter((t) => `${t.category.label} ${t.category.sample.en} ${t.category.sample.de}`.toLowerCase().includes(words)) }))
    .filter((g) => g.templates.length > 0);
  const pill = (on: boolean) => `rounded-full border px-3 py-1.5 text-xs font-medium ${on ? 'border-[#37352F] bg-[#37352F] text-white' : 'notion-border bg-white text-[#37352F] hover:bg-[#F7F7F5]'}`;

  return (
    <div className="space-y-5" data-demo-templates>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={view.q} onChange={(e) => onView({ ...view, q: e.target.value })} placeholder="Search, e.g. sushi" aria-label="Search templates" className={`${inputCls} pl-9`} data-template-search />
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" className={pill(!view.group)} aria-pressed={!view.group} onClick={() => onView({ ...view, group: null })}>All</button>
          {DEMO_TEMPLATES.map((g) => (
            <button key={g.name} type="button" className={pill(view.group === g.name)} aria-pressed={view.group === g.name} onClick={() => onView({ ...view, group: g.name })}>{g.name}</button>
          ))}
        </div>
        <div className="flex gap-1 rounded-lg bg-[#F1F1EF] p-1 sm:ml-auto">
          {(['en', 'de'] as const).map((l) => (
            <button key={l} type="button" aria-pressed={view.lang === l} onClick={() => onView({ ...view, lang: l })} data-template-lang={l}
              className={`rounded-md px-3 py-1 text-xs font-medium ${view.lang === l ? 'bg-white shadow-sm text-[#37352F]' : 'text-gray-500'}`}>{l === 'en' ? 'English' : 'German'}</button>
          ))}
        </div>
      </div>

      {groups.length === 0 && <div className="rounded-xl border notion-border bg-white p-10 text-center text-sm text-gray-500">No template matches “{view.q.trim()}”.</div>}
      {groups.map((g) => (
        <section key={g.name}>
          <h3 className="text-sm font-semibold text-[#37352F] mb-2">{g.name}</h3>
          <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))' }}>
            {g.templates.map((t) => (
              <TemplateCard key={`${t.slug}-${view.lang}`} t={t} lang={view.lang} readOnly={readOnly} busy={opening === t.slug} disabled={opening !== null}
                scrollTo={view.last === t.slug} onUse={() => onUse(t)} onEdit={() => onEdit(t)} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function TemplateCard({ t, lang, readOnly, busy, disabled, scrollTo, onUse, onEdit }: {
  t: DemoTemplate; lang: Lang; readOnly: boolean; busy: boolean; disabled: boolean; scrollTo: boolean; onUse: () => void; onEdit: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [demo, setDemo] = useState<PublicDemo | null>(null);
  // Back from the editor: this card is in view again.
  useEffect(() => {
    if (scrollTo) ref.current?.scrollIntoView({ block: 'center' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // The page is only built once its card comes near the screen.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let live = true;
    const io = new IntersectionObserver((seen) => {
      if (!seen.some((s) => s.isIntersecting)) return;
      io.disconnect();
      const show = (d: PublicDemo | null) => { if (live) setDemo(d); };
      currentDemo(t.slug, lang).then(show, () => show(categoryDemo(t.slug, lang)));
    }, { rootMargin: '300px' });
    io.observe(el);
    return () => { live = false; io.disconnect(); };
  }, [t.slug, lang]);
  const page = useMemo(() => (demo ? demoToPage(demo.code, demo.business_name, normalizeDemo(demo.data)) : null), [demo]);

  return (
    <div ref={ref} className="rounded-xl border notion-border bg-white p-3 flex flex-col gap-3" data-template={t.slug}>
      <div className="relative h-[330px] rounded-lg overflow-hidden bg-[#F7F7F5]">
        {/* A picture of the page: the buttons in it can't be reached. */}
        <div className="absolute inset-0" inert>
          {page && <PhoneScreen bg={pageTheme(page.look?.background).bg}><BusinessPageView page={page} preview /></PhoneScreen>}
        </div>
        {!page && <Loader2 className="absolute inset-0 m-auto w-5 h-5 animate-spin text-gray-300" />}
      </div>
      <div className="flex items-center gap-1">
        <div className="min-w-0 flex-1 text-sm font-medium text-[#37352F]">{t.category.icon} {t.category.label}</div>
        <a href={`/demo/${t.slug}`} target="_blank" rel="noreferrer" className={iconBtn} title="Open the page" aria-label={`Open the ${t.category.label} page`}><ExternalLink className="w-4 h-4" /></a>
      </div>
      {!readOnly && (
        <div className="mt-auto space-y-2">
          <button type="button" className={`${btnDark} w-full`} disabled={disabled} onClick={onUse} data-template-use={t.slug}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}Use template
          </button>
          <button type="button" className={`${btnLight} w-full`} disabled={disabled} onClick={onEdit} data-template-edit={t.slug}><Palette className="w-4 h-4" />Change template</button>
        </div>
      )}
    </div>
  );
}
