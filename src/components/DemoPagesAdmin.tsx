import { DissolveClear, TableSkeleton } from '../lib/motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'react-qr-code';
import {
  ArrowLeft, Check, Copy, Download, ExternalLink, ImagePlus, Loader2, Mail, Palette, Pencil, Plus, QrCode, RefreshCw, RotateCcw, Search, Trash2, X,
} from 'lucide-react';
import { useToast } from './ToastProvider';
import { ActionMenu, ConfirmDialog, Dialog, Switch, btnDark, btnLight, iconBtn, inputCls } from './addonsUi';
import { BusinessPageView, pageTheme } from './BusinessPage';
import { PhoneScreen } from './BusinessPagePanel';
import { AppleCard, GoogleCard } from './WalletLivePreview';
import { listLeads, igProfileUrl, type Lead } from '../lib/outreach';
import { DEMO_CATEGORIES, DEMO_GROUPS, EMPTY_FILL, LIBRARY_PREFIX, categoryFill, isLibraryUrl, libraryLabel, libraryStories, type DemoFill } from '../lib/demoCategories';
import { sameCity, sameName, sameSite, type InstaShop, type MapsShop, type ShopSite } from '../lib/demoImport';
import { DemoImport } from './DemoImport';
import { DemoEmailDialog } from './DemoEmailDialog';
import { DemoStories } from './DemoStories';
import { DemoMenuEditor } from './DemoMenuEditor';
import { LookColourFields } from './BusinessPageLook';
import { currentDemo, type DemoTemplate } from '../lib/categoryDemos';
import { DemoTemplates, type TemplateView } from './DemoTemplates';
import { DEMO_PILLS, demoPillUrl } from '../../supabase/functions/outreach-send/render';
import { demoEmailLog, type DemoEmailLogLine } from '../lib/demoEmail';
import { loadHiddenDemoPills, saveHiddenDemoPills } from '../lib/demoPills';
import { PAGE_BACKGROUNDS, type PageBackground } from '../lib/businessPage';
import { preparePagePhoto } from '../lib/pagePhoto';
import { LookPicker } from '../pageLooks/LookPicker';
import { prepareStoryMedia, StoryMediaError, STORY_MAX_SECONDS, type StoryMediaErrorCode } from '../lib/storyMedia';
import {
  listDemoPages, saveDemoPage, extendDemoPage, deleteDemoPage, normalizeDemo, demoToPage, parseMenuText, menuToText,
  uploadDemoFile, copyDemoFiles, cleanDemoFolder, demoFiles, prepareDemoLogo, demoUrl, demoShortUrl, demoLibraryUrl,
  saveDemoSample, resetDemoSample, DEMO_MAX_STORIES, DEMO_DATA_MAX, type DemoData, type DemoMenuCategory, type DemoPageRow, type PublicDemo,
} from '../lib/demoPages';

// Admin > Demo pages: a Business page for a shop the team is reaching out to,
// with its photos, stamp card, links and menu. Each gets a short number
// (stampfix.app/4821) that is easy to say on the phone, a QR code, and a
// count of how often it was opened. {demo_link} in outreach emails becomes
// the lead's demo address.

const label = 'block text-xs font-medium text-gray-500 mb-1';
const card = 'rounded-xl border notion-border bg-white p-4 sm:p-5 space-y-4';
const DAY = 86400000;

/** Why a story photo or video couldn't be prepared (same reasons as the shops' Stories). */
const MEDIA_ERRORS: Record<StoryMediaErrorCode, string> = {
  unsupported_browser: "This browser can't prepare videos. Use Chrome, Safari or Edge, or add a photo instead.",
  unreadable: "We couldn't open this file. Use a photo (JPG or PNG) or a video (MP4 or MOV).",
  cannot_decode: "This browser can't read this video. iPhone videos work in Safari.",
  too_big: 'This file is too big, even after shrinking. Try a shorter video.',
  failed: "We couldn't prepare this file. Please try another one.",
};

const daysLeft = (iso: string) => Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / DAY));
function ago(iso: string): string {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 60) return `${Math.max(1, m)} min ago`;
  if (m < 60 * 24) return `${Math.round(m / 60)} h ago`;
  const d = Math.round(m / 60 / 24);
  return d === 1 ? 'yesterday' : `${d} days ago`;
}
const errText = (e: unknown) => {
  const m = e instanceof Error ? e.message : String(e ?? '');
  if (/Not authorised/i.test(m)) return 'Only full admins can do this.';
  if (/invalid_name/.test(m)) return 'Please enter the business name.';
  if (/check constraint|too large/i.test(m)) return 'This demo has too much text. Please shorten the menu.';
  return m || 'Something went wrong. Please try again.';
};

async function copyLink(code: string, toast: { success: (m: string) => void; error: (m: string) => void }) {
  try { await navigator.clipboard.writeText(demoUrl(code)); toast.success('Link copied'); } catch { toast.error('Could not copy. Copy the link by hand.'); }
}

type Lang = 'de' | 'en';
/** A sample page (stampfix.app/demo/<slug>) open in the editor: both languages as they are now, one being edited. */
interface SampleEdit { slug: string; title: string; lang: Lang; versions: Record<Lang, PublicDemo> }
/** A template a new demo starts from: its page in both languages, with its files already in the demo's folder. */
interface TemplateStart { category: string; lang: Lang; versions: Record<Lang, DemoData> }

export function DemoPagesAdmin({ readOnly }: { readOnly: boolean }) {
  const toast = useRef(useToast()).current;
  const [rows, setRows] = useState<DemoPageRow[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editing, setEditing] = useState<DemoPageRow | 'new' | null>(null);
  const [sample, setSample] = useState<SampleEdit | null>(null);
  const [opening, setOpening] = useState<string | null>(null);
  const [tab, setTab] = useState<'templates' | 'demos'>('templates');
  const [view, setView] = useState<TemplateView>({ q: '', group: null, lang: 'en', last: null });
  const [start, setStart] = useState<TemplateStart | null>(null);
  const [qrFor, setQrFor] = useState<DemoPageRow | null>(null);
  const [emailFor, setEmailFor] = useState<DemoPageRow | null>(null);
  /** When each demo was last emailed (empty until the demo email SQL is run). */
  const [emailed, setEmailed] = useState<Record<string, DemoEmailLogLine>>({});
  const [deleting, setDeleting] = useState<DemoPageRow | null>(null);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState('');
  /** Kinds of shop left out of {demo_pills}; their sample pages stay online. */
  const [hiddenPills, setHiddenPills] = useState<string[]>([]);
  const [pillsBusy, setPillsBusy] = useState(false);
  useEffect(() => { void loadHiddenDemoPills().then(setHiddenPills); }, []);
  const setPillShown = async (slug: string, shown: boolean) => {
    const next = shown ? hiddenPills.filter((s) => s !== slug) : [...hiddenPills, slug];
    if (DEMO_PILLS.every((p) => next.includes(p.slug))) { toast.error('Keep at least one pill in the email.'); return; }
    setPillsBusy(true);
    try {
      setHiddenPills(await saveHiddenDemoPills(next));
      toast.success(shown ? 'Back in outreach emails' : 'Removed from outreach emails');
    } catch (e) {
      const m = e instanceof Error ? e.message : '';
      toast.error(/admin_set_demo_pills_hidden|does not exist|schema cache/i.test(m) ? 'Run the demo pills SQL in Supabase first.' : errText(e));
    }
    setPillsBusy(false);
  };

  const load = () => {
    setLoadError(null);
    listDemoPages().then(setRows).catch((e) => setLoadError(errText(e)));
    void demoEmailLog().then(setEmailed);
  };
  useEffect(load, []);

  const openSample = async (slug: string, title: string, lang: Lang = 'en') => {
    setOpening(slug);
    try {
      const [en, de] = await Promise.all([currentDemo(slug, 'en'), currentDemo(slug, 'de')]);
      if (en && de) setSample({ slug, title, lang, versions: { en, de } });
    } catch (e) {
      toast.error(/demo_sample/.test(e instanceof Error ? e.message : '') ? 'Run the sample pages SQL in Supabase first.' : errText(e));
    }
    setOpening(null);
  };

  /** A new demo with everything the template shows now, but the shop's name. */
  const startFrom = async (t: DemoTemplate) => {
    setOpening(t.slug);
    setView((v) => ({ ...v, last: t.slug }));
    try {
      const [en, de] = await Promise.all([currentDemo(t.slug, 'en'), currentDemo(t.slug, 'de')]);
      if (en && de) {
        const [enData, deData] = await copyDemoFiles([normalizeDemo(en.data), normalizeDemo(de.data)], crypto.randomUUID());
        setStart({ category: t.category.id, lang: view.lang, versions: { en: enData, de: deData } });
        setEditing('new');
      }
    } catch (e) { toast.error(errText(e)); }
    setOpening(null);
  };

  if (sample) {
    return (
      <DemoEditor key={`${sample.slug}-${sample.lang}`} row={null} sample={sample} onDone={() => setSample(null)}
        onSampleLang={(lang) => void openSample(sample.slug, sample.title, lang)} />
    );
  }
  if (editing) {
    return (
      <DemoEditor row={editing === 'new' ? null : editing} template={start ?? undefined} onDone={(saved) => {
        setEditing(null);
        setStart(null);
        load();
        if (saved) { setQrFor(saved); setTab('demos'); }
      }} />
    );
  }

  const shown = (rows ?? []).filter((r) => !q.trim() || `${r.business_name} ${r.code} ${r.lead?.city ?? ''}`.toLowerCase().includes(q.trim().toLowerCase()));
  const opened = (rows ?? []).filter((r) => r.views > 0).length;
  const extend = async (r: DemoPageRow) => {
    try { await extendDemoPage(r.id); toast.success('Switched on for 60 more days'); load(); } catch (e) { toast.error(errText(e)); }
  };
  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await deleteDemoPage(deleting.id);
      const folder = normalizeDemo(deleting.data).folder;
      if (folder) await cleanDemoFolder(folder).catch(() => { /* files stay, unlinked */ });
      toast.success('Demo deleted');
      setDeleting(null);
      load();
    } catch (e) { toast.error(errText(e)); }
    setBusy(false);
  };

  return (
    <div className="space-y-5" data-demo-admin>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold text-[#37352F]">Demo pages</h2>
          <p className="text-sm text-gray-500 mt-1 max-w-2xl">
            A Business page for a shop you're reaching out to, with its own photos, stamp card and menu. Send the link or QR code,
            or say it on the phone: every demo has a short number. Demos switch off after 60 days. Put <code>{'{demo_link}'}</code> in
            an outreach email to send each shop its own demo.
          </p>
        </div>
        {!readOnly && (tab === 'demos'
          ? <button type="button" className={btnDark} onClick={() => setTab('templates')} data-demo-from-template><Plus className="w-4 h-4" />New demo</button>
          : <button type="button" className={btnLight} onClick={() => setEditing('new')} data-demo-new><Plus className="w-4 h-4" />Start from a blank page</button>)}
      </div>

      <div className="flex gap-1 w-fit max-w-full rounded-lg bg-[#F1F1EF] p-1" role="tablist">
        {([['templates', 'Templates', DEMO_CATEGORIES.length], ['demos', 'Customer demos', rows?.length ?? null]] as const).map(([k, l, n]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} data-demo-tab={k}
            className={`rounded-md px-4 py-1.5 text-sm font-medium ${tab === k ? 'bg-white shadow-sm text-[#37352F]' : 'text-gray-500'}`}>
            {l}{n !== null && <span className="ml-1.5 text-gray-400 tabular-nums">{n}</span>}
          </button>
        ))}
      </div>

      {tab === 'templates' ? (
        <DemoTemplates view={view} onView={setView} readOnly={readOnly} opening={opening} onUse={(t) => void startFrom(t)}
          onEdit={(t) => { setView((v) => ({ ...v, last: t.slug })); void openSample(t.slug, t.category.label, view.lang); }} />
      ) : <>

      <div className="rounded-xl border notion-border bg-white p-4" data-demo-samples>
        <div className="text-sm font-semibold text-[#37352F]">Pills in outreach emails</div>
        <p className="text-xs text-gray-500 mt-0.5">
          <code>{'{demo_pills}'}</code> in an outreach email links these template pages, in the visitor's language.
          {!readOnly && ' Remove one with its ×; the page stays online, so links in emails already sent keep working.'}
        </p>
        <div className="flex flex-wrap gap-1.5 mt-3">
          {DEMO_PILLS.filter((p) => !hiddenPills.includes(p.slug)).map((p) => (
            <span key={p.slug} className="inline-flex items-center rounded-full text-xs font-semibold" style={{ background: p.bg, color: p.ink }} data-demo-pill={p.slug}>
              <a href={demoPillUrl(p.slug).replace('https://stampfix.app', '')} target="_blank" rel="noreferrer"
                className={`py-1 ${readOnly ? 'px-3' : 'pl-3 pr-1'}`}>{p.emoji} {p.label}</a>
              {!readOnly && (
                <button type="button" disabled={pillsBusy} onClick={() => void setPillShown(p.slug, false)} data-demo-pill-remove={p.slug}
                  className="mr-1 rounded-full p-0.5 opacity-70 hover:opacity-100 hover:bg-black/10 disabled:opacity-40"
                  title={`Remove ${p.label} from outreach emails`} aria-label={`Remove ${p.label} from outreach emails`}>
                  <X className="w-3 h-3" />
                </button>
              )}
            </span>
          ))}
        </div>
        {hiddenPills.some((s) => DEMO_PILLS.some((p) => p.slug === s)) && (
          <div className="mt-3 pt-3 border-t notion-border" data-demo-pills-hidden>
            <div className="text-xs text-gray-500 mb-1.5">Not in outreach emails{!readOnly && ' (click to add back)'}:</div>
            <div className="flex flex-wrap gap-1.5">
              {DEMO_PILLS.filter((p) => hiddenPills.includes(p.slug)).map((p) => (
                <button key={p.slug} type="button" disabled={readOnly || pillsBusy} onClick={() => void setPillShown(p.slug, true)} data-demo-pill-add={p.slug}
                  className="inline-flex items-center gap-1 rounded-full border border-dashed border-gray-300 px-3 py-1 text-xs font-semibold text-gray-500 hover:border-gray-400 hover:text-[#37352F] disabled:hover:border-gray-300 disabled:hover:text-gray-500 disabled:cursor-default">
                  {!readOnly && <Plus className="w-3 h-3" />}{p.emoji} {p.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {loadError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {loadError} {/does not exist|admin_demo_pages/.test(loadError) && 'Run the demo pages SQL in Supabase first.'}
          <button type="button" className="ml-2 underline" onClick={load}>Try again</button>
        </div>
      ) : rows === null ? (
        <TableSkeleton />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <div className="text-sm text-gray-600" data-demo-count>
              <span className="font-semibold text-[#37352F]">{rows.length}</span> {rows.length === 1 ? 'demo' : 'demos'} ·{' '}
              <span className="font-semibold text-[#37352F]">{opened}</span> opened by the shop
            </div>
            {rows.length > 5 && (
              <div className="relative ml-auto w-full sm:w-64">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
<DissolveClear value={q} onClear={() => setQ('')} />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className={`${inputCls} pl-9`} />
              </div>
            )}
          </div>

          {rows.length === 0 ? (
            <div className="rounded-xl border notion-border bg-white p-10 text-center text-sm text-gray-500">
              No demo pages yet.{!readOnly && ' Pick a template and make one for a shop you are about to call or email.'}
            </div>
          ) : (
            <div className="rounded-xl border notion-border bg-white divide-y notion-divide">
              {shown.map((r) => {
                const left = daysLeft(r.expires_at);
                return (
                  <div key={r.id} className="flex flex-wrap sm:flex-nowrap items-center gap-x-4 gap-y-2 px-4 py-3" data-demo-row={r.code}>
                    <div className="min-w-0 flex-1 basis-full sm:basis-auto">
                      <div className="font-medium text-[#37352F] break-words">{r.business_name}</div>
                      <div className="text-xs text-gray-500 mt-0.5 break-words">
                        {r.lead ? <>Outreach lead{r.lead.city ? ` · ${r.lead.city}` : ''}{r.lead.email ? ` · ${r.lead.email}` : ''}</> : 'Not linked to a lead'}
                        {' · '}{r.lang === 'de' ? 'German' : 'English'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <a href={demoUrl(r.code)} target="_blank" rel="noopener noreferrer" className="font-mono text-sm font-semibold text-[#37352F] hover:underline" data-demo-link>{demoShortUrl(r.code)}</a>
                      <button type="button" className={iconBtn} title="Copy link" aria-label="Copy link"
                        onClick={() => void copyLink(r.code, toast)}>
                        <Copy className="w-4 h-4" />
                      </button>
                      <button type="button" className={iconBtn} title="QR code" aria-label="QR code" onClick={() => setQrFor(r)} data-demo-qr><QrCode className="w-4 h-4" /></button>
                      {!readOnly && (
                        <button type="button" className={iconBtn} title="Email the shop" aria-label="Email the shop" onClick={() => setEmailFor(r)} data-demo-email-open><Mail className="w-4 h-4" /></button>
                      )}
                    </div>
                    <div className="text-xs w-36 shrink-0" data-demo-views={r.views}>
                      {r.views > 0
                        ? <><span className="font-semibold text-green-700">Opened {r.views}×</span><br /><span className="text-gray-500">last {ago(r.last_viewed_at ?? r.updated_at)}</span></>
                        : <span className="text-gray-400">Not opened yet</span>}
                      {emailed[r.id] && (
                        <><br /><span className="text-gray-500" data-demo-emailed>Emailed {ago(emailed[r.id].last_at)}{emailed[r.id].last_status === 'bounced' ? ' (bounced)' : ''}</span></>
                      )}
                    </div>
                    <div className="text-xs w-24 shrink-0">
                      {r.expired ? <span className="font-semibold text-red-600">Switched off</span> : <span className={left <= 7 ? 'text-amber-700' : 'text-gray-500'}>{left} days left</span>}
                    </div>
                    {!readOnly && (
                      <ActionMenu label={`Actions for ${r.business_name}`} actions={[
                        { label: 'Edit', icon: Pencil, onClick: () => setEditing(r) },
                        { label: 'Email the shop', icon: Mail, onClick: () => setEmailFor(r) },
                        { label: r.expired ? 'Switch on for 60 days' : 'Extend by 60 days', icon: RefreshCw, onClick: () => void extend(r) },
                        { label: 'Delete', icon: Trash2, danger: true, onClick: () => setDeleting(r) },
                      ]} />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      </>}

      {qrFor && <QrDialog row={qrFor} onClose={() => setQrFor(null)} onEmail={readOnly || qrFor.expired ? undefined : () => { setEmailFor(qrFor); setQrFor(null); }} />}
      {emailFor && <DemoEmailDialog demoId={emailFor.id} onClose={() => setEmailFor(null)} onSent={load} />}
      {deleting && (
        <ConfirmDialog title={`Delete the demo for ${deleting.business_name}?`} confirmLabel="Delete" busy={busy}
          body={`${demoShortUrl(deleting.code)} stops working and its photos are removed. The number is never given to another shop.`}
          onConfirm={() => void remove()} onClose={() => setDeleting(null)} />
      )}
    </div>
  );
}

/** The link, the QR code (to download) and how to say it on the phone. */
function QrDialog({ row, onClose, onEmail }: { row: DemoPageRow; onClose: () => void; onEmail?: () => void }) {
  const toast = useRef(useToast()).current;
  const box = useRef<HTMLDivElement>(null);
  const download = async () => {
    const svg = box.current?.querySelector('svg');
    if (!svg) return;
    try {
      const img = new Image();
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`;
      await img.decode();
      const size = 1024, pad = 80;
      const c = document.createElement('canvas');
      c.width = c.height = size + pad * 2;
      const x = c.getContext('2d')!;
      x.fillStyle = '#FFFFFF';
      x.fillRect(0, 0, c.width, c.height);
      x.drawImage(img, pad, pad, size, size);
      const blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/png'));
      if (!blob) throw new Error('png');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `stampfix-demo-${row.code}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } catch {
      toast.error('Could not make the image. Please try again.');
    }
  };
  const digits = row.code.split('').join(' ');
  return (
    <Dialog title={row.business_name} onClose={onClose}>
      <div className="px-5 pb-5 space-y-4" data-demo-qr-dialog={row.code}>
        <div ref={box} className="mx-auto w-fit rounded-2xl border notion-border bg-white p-4">
          <QRCode value={demoUrl(row.code)} size={200} level="M" />
        </div>
        <div className="text-center">
          <div className="font-mono text-2xl font-semibold text-[#37352F]">{demoShortUrl(row.code)}</div>
          <div className="text-xs text-gray-500 mt-2 space-y-0.5">
            <div>On the phone: “stampfix dot app, slash, {digits}”</div>
            <div>Am Telefon: „stampfix Punkt app, Schrägstrich, {digits}“</div>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <button type="button" className={btnLight} onClick={() => void copyLink(row.code, toast)}><Copy className="w-4 h-4" />Copy</button>
          <button type="button" className={btnLight} onClick={() => void download()} data-demo-qr-download><Download className="w-4 h-4" />QR</button>
          <a className={btnLight} href={demoUrl(row.code)} target="_blank" rel="noopener noreferrer"><ExternalLink className="w-4 h-4" />Open</a>
        </div>
        {onEmail && <button type="button" className={`${btnDark} w-full`} onClick={onEmail} data-demo-qr-email><Mail className="w-4 h-4" />Email it to the shop</button>}
        {row.expired && <p className="text-xs text-red-600 text-center">This demo is switched off. Extend it from the list to use the link again.</p>}
      </div>
    </Dialog>
  );
}

// ---- The editor ------------------------------------------------------------------------------

const LINK_FIELDS: Array<[string, string, string]> = [
  ['website', 'Website', 'https://koko-cafe.de'],
  ['instagram', 'Instagram', '@kokocafe or a link'],
  ['googleReview', 'Google review link', 'https://g.page/r/...'],
  ['facebook', 'Facebook', 'https://facebook.com/...'],
  ['tiktok', 'TikTok', 'https://tiktok.com/@...'],
  ['linkedin', 'LinkedIn', 'https://linkedin.com/company/...'],
  ['order', 'Order online', 'https://...'],
  ['delivery', 'Delivery', 'https://lieferando.de/...'],
];
const BG_NAMES: Record<PageBackground, string> = { cream: 'Cream', white: 'White', stone: 'Stone', dark: 'Dark' };

/** "@name" or "name" becomes the account's link; other links get https:// when missing. */
function cleanLink(key: string, v: string): string {
  const s = v.trim();
  if (!s) return '';
  if (key === 'instagram' && !/^https?:\/\//i.test(s) && !s.includes('.')) return igProfileUrl(s.replace(/^@/, ''));
  return /^https?:\/\//i.test(s) ? s : `https://${s}`;
}

function DemoEditor({ row, sample, template, onDone, onSampleLang }: {
  row: DemoPageRow | null; onDone: (saved: DemoPageRow | null) => void;
  /** Set when a sample page is edited instead of a shop's demo. */
  sample?: SampleEdit; onSampleLang?: (lang: Lang) => void;
  /** Set when a new demo starts from a template. */
  template?: TemplateStart;
}) {
  const toast = useRef(useToast()).current;
  const source = sample ? sample.versions[sample.lang] : row;
  /** What the kind of shop fills in; for the template's kind, the template's own texts and menu. */
  const fillFor = (id: string, forLang: Lang, shop: string, city: string | null, country: string, maps: string | null = null): DemoFill => {
    const c = DEMO_CATEGORIES.find((x) => x.id === id);
    if (!c) return EMPTY_FILL;
    const fill = categoryFill(c, forLang, shop, city, country, maps);
    const t = template?.category === id ? template.versions[forLang] : null;
    return t ? { ...fill, about: t.about, offer: t.offerTitle, menu: menuToText(t.menu), wifi: t.wifi } : fill;
  };
  const original = useMemo(() => {
    if (!template) return normalizeDemo(source?.data);
    // The template's links are examples: the shop gets the usual ones for its kind, and its own later.
    const t = template.versions[template.lang];
    const { googleReview, facebook, tiktok, order, delivery } = fillFor(template.category, template.lang, '', null, t.country);
    return { ...t, links: { googleReview, facebook, tiktok, order, delivery } };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, template]);
  const [name, setName] = useState(source?.business_name ?? '');
  const [lang, setLang] = useState<'de' | 'en'>(source?.lang ?? template?.lang ?? 'de');
  const [lead, setLead] = useState<{ id: string; label: string; city: string | null } | null>(row?.lead_id && row.lead ? { id: row.lead_id, label: [row.lead.business_name, row.lead.city].filter(Boolean).join(' · '), city: row.lead.city } : null);
  /** The kind of shop: fills the general parts of the page. Not saved with the demo. */
  const [category, setCategory] = useState(template?.category ?? '');
  /** What the category last put in the fields people can also type: those are only replaced while unchanged. */
  const filled = useRef<DemoFill>(template ? fillFor(template.category, template.lang, '', null, original.country) : EMPTY_FILL);
  /** The shop's Google Maps link (the Google button) and its city, from "Fill from Maps". */
  const [place, setPlace] = useState<{ link: string; city: string | null } | null>(null);
  const [d, setD] = useState<DemoData>(() => ({ ...original, folder: original.folder || crypto.randomUUID() }));
  const [menuText, setMenuText] = useState(() => menuToText(original.menu));
  const [uploading, setUploading] = useState<string | null>(null);
  /** Preparing a video: 0 to 1. */
  const [progress, setProgress] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [menuAsText, setMenuAsText] = useState(!row && !sample && !template);
  const [confirm, setConfirm] = useState<'reset' | Lang | null>(null);
  const [tab, setTab] = useState<'page' | 'card'>('page');
  const top = useRef<HTMLDivElement>(null);
  const lookSection = useRef<HTMLHeadingElement>(null);
  // Opened from far down the list: start at the top.
  useEffect(() => { top.current?.scrollIntoView(); }, []);
  const set = <K extends keyof DemoData>(k: K, v: DemoData[K]) => setD((x) => ({ ...x, [k]: v }));
  const parsed = useMemo(() => parseMenuText(menuText), [menuText]);
  const full: DemoData = useMemo(() => ({
    ...d, menu: parsed.menu,
    links: Object.fromEntries(Object.entries(d.links).map(([k, v]) => [k, cleanLink(k, v)]).filter(([, v]) => v)),
  }), [d, parsed.menu]);
  const page = useMemo(() => demoToPage(source?.code ?? '0000', name.trim() || 'Your business', full), [source?.code, name, full]);
  const itemCount = parsed.menu.reduce((n, c) => n + c.items.length, 0);

  /**
   * Puts the category's text, menu, Wi-Fi and links in again for this name,
   * city, country and language. A field is only replaced while it still holds
   * what the category last put there: typed or cleared fields stay as they are.
   */
  const refill = (next: { category?: string; lang?: 'de' | 'en'; name?: string; city?: string | null; country?: string; maps?: string | null }) => {
    const was = filled.current;
    const city = next.city !== undefined ? next.city : place?.city ?? lead?.city ?? null;
    const maps = next.maps !== undefined ? next.maps : place?.link ?? null;
    const now = fillFor(next.category ?? category, next.lang ?? lang, next.name ?? name, city, next.country ?? d.country, maps);
    filled.current = now;
    const keep = (cur: string, old: string, fresh: string) => (cur === old ? fresh : cur);
    const wifiText = (w: DemoData['wifi']) => (w ? `${w.ssid}\n${w.password ?? ''}` : '');
    // The same menu in the other language: dishes linked to stories keep their place in it.
    const dishes = new Map<string, string>();
    if (menuText === was.menu && was.menu && next.category === undefined) {
      const names = (text: string) => parseMenuText(text).menu.flatMap((g) => g.items.map((i) => i.name));
      const fresh = names(now.menu);
      names(was.menu).forEach((n, i) => { if (fresh[i]) dishes.set(n, fresh[i]); });
    }
    // A template's stories can differ by language: the other language's, while nobody changed them here.
    const swap = template && next.lang && next.lang !== lang ? { from: JSON.stringify(template.versions[lang].stories), to: template.versions[next.lang].stories } : null;
    setMenuText((m) => keep(m, was.menu, now.menu));
    setD((x) => ({
      ...x,
      stories: swap && JSON.stringify(x.stories) === swap.from ? swap.to : x.stories.map((s) => ({ ...s, dishes: s.dishes?.map((n) => dishes.get(n) ?? n) })),
      about: keep(x.about, was.about, now.about),
      offerTitle: keep(x.offerTitle, was.offer, now.offer),
      wifi: wifiText(x.wifi) === wifiText(was.wifi) ? now.wifi : x.wifi,
      links: {
        ...x.links,
        googleReview: keep(x.links.googleReview ?? '', was.googleReview, now.googleReview),
        facebook: keep(x.links.facebook ?? '', was.facebook, now.facebook),
        tiktok: keep(x.links.tiktok ?? '', was.tiktok, now.tiktok),
        order: keep(x.links.order ?? '', was.order, now.order),
        delivery: keep(x.links.delivery ?? '', was.delivery, now.delivery),
      },
    }));
  };

  /** The category the stock videos were last asked for (a slower earlier answer is dropped). */
  const libraryFor = useRef('');
  const ownStories = d.stories.filter((s) => !s.id.startsWith(LIBRARY_PREFIX)).length;
  /**
   * The category's stock videos as stories, after the demo's own ones and up to the limit.
   * Only once they are in Storage (one cover picture is loaded to check), so a demo never
   * gets broken videos.
   */
  const attachLibrary = async (id: string, forLang: 'de' | 'en') => {
    libraryFor.current = id;
    const lib = id ? libraryStories(id, forLang, demoLibraryUrl) : [];
    const ready = lib.length === 0 || await new Promise<boolean>((done) => {
      const img = new Image();
      img.onload = () => done(true);
      img.onerror = () => done(false);
      img.src = lib[0].posterUrl;
    });
    if (libraryFor.current !== id) return;
    if (!ready) toast.error("This category's stock videos aren't in Storage yet (demo-pages/library).");
    // Header and profile photo from the stock videos too, unless the shop's own are there.
    const c = DEMO_CATEGORIES.find((x) => x.id === id);
    const picture = (now: string | null, n: number | undefined) => (now && !isLibraryUrl(now) ? now : (ready && n ? lib[n - 1]?.posterUrl : null) ?? null);
    setD((x) => ({ ...x, cover: picture(x.cover, c?.page.cover), avatar: picture(x.avatar, c?.page.avatar), stories: [...x.stories.filter((s) => !s.id.startsWith(LIBRARY_PREFIX)), ...(ready ? lib : [])].slice(0, DEMO_MAX_STORIES) }));
  };
  /** Stock video labels in the page's language (names changed by hand stay). */
  const relabelLibrary = (forLang: 'de' | 'en') =>
    setD((x) => ({ ...x, stories: x.stories.map((s) => { const l = libraryLabel(s.id, forLang); return l && s.label === libraryLabel(s.id, forLang === 'de' ? 'en' : 'de') ? { ...s, label: l } : s; }) }));

  const pickCategory = (id: string) => {
    const before = DEMO_CATEGORIES.find((x) => x.id === category);
    setCategory(id);
    void attachLibrary(id, lang);
    const c = DEMO_CATEGORIES.find((x) => x.id === id);
    if (c) {
      setD((x) => ({
        ...x, icon: c.icon, cardColor: c.cardColor, cardTextColor: null, maxStamps: c.maxStamps,
        // A look picked by hand stays.
        look: {
          ...x.look, background: c.look.background, headingStyle: c.look.headingStyle,
          ...(!x.look.theme || x.look.theme === before?.page.theme ? { theme: c.page.theme, themeColors: null } : {}),
        },
        feedbackOn: true, gameOn: true, stampOn: true, services: c.services,
      }));
    }
    refill({ category: id });
  };

  /** Links the demo to the Outreach lead for this shop (same website, or same name in the same city), if there is one. */
  const linkLead = async (shopName: string | null, website: string | null, city: string | null) => {
    if (lead || !shopName) return;
    const found = await listLeads('all', shopName, 20).catch(() => [] as Lead[]);
    const l = found.find((x) => (website && sameSite(x.website, website)) || (sameName(x.business_name, shopName) && !!city && sameCity(x.city, city)));
    if (l) setLead({ id: l.id, label: [l.business_name, l.city].filter(Boolean).join(' · '), city: l.city ?? null });
  };

  /**
   * "Fill from Instagram": the name (when empty), the bio as the about text and the website and
   * Instagram links, into fields that are empty or still hold the category's guess. The language
   * stays: Instagram doesn't say where the shop is. Pictures come only when picked.
   */
  const onInstagram = async (r: InstaShop) => {
    const nextName = name.trim() ? name : (r.name ?? r.handle).slice(0, 80);
    if (!name.trim()) setName(nextName);
    const guess = filled.current;
    setD((x) => ({
      ...x,
      about: r.bio && (!x.about || x.about === guess.about) ? r.bio.slice(0, 300) : x.about,
      links: {
        ...x.links,
        ...(!x.links.instagram ? { instagram: igProfileUrl(r.handle) } : {}),
        ...(r.website && !x.links.website ? { website: r.website } : {}),
      },
    }));
    if (nextName !== name) refill({ name: nextName });
    // The Outreach lead with this Instagram account; else the usual match (same website).
    if (!lead) {
      const found = await listLeads('all', r.handle, 20).catch(() => [] as Lead[]);
      const handleOf = (v: string | null) => (v ?? '').trim().replace(/^.*instagram\.com\//i, '').replace(/^@/, '').replace(/[/?#].*$/, '').toLowerCase();
      const l = found.find((x) => handleOf(x.instagram) === r.handle);
      if (l) { setLead({ id: l.id, label: [l.business_name, l.city].filter(Boolean).join(' · '), city: l.city ?? null }); return; }
    }
    await linkLead(nextName, r.website, null);
  };

  /** "Fill from Maps": name, country, language, the Google button and the listing's links. Typed fields stay. */
  const onPlace = async (r: MapsShop, link: string) => {
    const nextName = name.trim() ? name : r.name ?? '';
    if (!name.trim() && r.name) setName(r.name);
    const country = r.country === 'CA' ? 'CA' : r.country ? 'DE' : d.country;
    const nextLang = r.country && !['DE', 'AT', 'CH'].includes(r.country) && !row ? 'en' : lang;
    if (nextLang !== lang) setLang(nextLang);
    setPlace({ link, city: r.city });
    const guess = filled.current;
    setD((x) => ({
      ...x,
      country,
      links: {
        ...x.links,
        ...(r.website && !x.links.website ? { website: r.website } : {}),
        ...(r.instagram && !x.links.instagram ? { instagram: r.instagram } : {}),
        ...(r.facebook && (!x.links.facebook || x.links.facebook === guess.facebook) ? { facebook: r.facebook } : {}),
        ...(!x.links.googleReview || x.links.googleReview === guess.googleReview ? { googleReview: link } : {}),
      },
    }));
    refill({ name: nextName, city: r.city, country, lang: nextLang, maps: link });
    if (nextLang !== lang) relabelLibrary(nextLang);
    await linkLead(r.name, r.website, r.city);
  };

  /** "Read website": its own links and description go into fields that are empty or still hold the category's guess. */
  const onSite = (s: ShopSite) => {
    const guess = filled.current as unknown as Record<string, string>;
    setD((x) => {
      const links = { ...x.links };
      if (!links.website) links.website = s.url;
      for (const k of ['instagram', 'facebook', 'tiktok', 'order', 'delivery'] as const) {
        const v = s.links[k];
        if (v && (!links[k] || links[k] === guess[k])) links[k] = v;
      }
      const about = s.description && (!x.about || x.about === filled.current.about) ? s.description : x.about;
      return { ...x, links, about };
    });
    void linkLead(name.trim() || null, s.url, place?.city ?? null);
  };

  /** True when the file was added. */
  const upload = async (key: 'logo' | 'cover' | 'avatar' | 'story', file: File | undefined): Promise<boolean> => {
    if (!file) return false;
    const video = file.type.startsWith('video/');
    if (!file.type.startsWith('image/') && !(key === 'story' && video)) {
      toast.error(key === 'story' ? 'Please pick a photo or a video.' : 'Please pick a photo (JPG, PNG or WebP).');
      return false;
    }
    let ok = false;
    setUploading(key);
    setProgress(null);
    try {
      if (key === 'logo') {
        set('logo', await uploadDemoFile(d.folder, await prepareDemoLogo(file), 'png'));
      } else if (key === 'cover' || key === 'avatar') {
        set(key, await uploadDemoFile(d.folder, await preparePagePhoto(file, key), 'jpg'));
      } else {
        // Videos are cut to the first 10 seconds and shrunk in the browser, like the shops' own stories.
        const p = await prepareStoryMedia(file, video ? (n) => setProgress(n) : undefined);
        setProgress(null);
        const [mediaUrl, posterUrl] = await Promise.all([
          uploadDemoFile(d.folder, p.media, p.mediaType === 'video/mp4' ? 'mp4' : 'jpg'),
          uploadDemoFile(d.folder, p.poster, 'jpg'),
        ]);
        // The shop's own go before the category's stock videos, pushing the last one out when full.
        const own = { id: crypto.randomUUID(), kind: p.kind, mediaUrl, posterUrl, label: null, durationMs: p.durationMs, hasSound: p.hasSound };
        setD((x) => {
          const list = [...x.stories];
          const stock = (st: { id: string }) => st.id.startsWith(LIBRARY_PREFIX);
          const at = list.findIndex(stock);
          list.splice(at < 0 ? list.length : at, 0, own);
          if (list.length > DEMO_MAX_STORIES) list.splice(list.map(stock).lastIndexOf(true), 1);
          return { ...x, stories: list };
        });
      }
      ok = true;
    } catch (e) {
      toast.error(e instanceof StoryMediaError ? MEDIA_ERRORS[e.code] : `Upload failed: ${errText(e)}`);
    }
    setUploading(null);
    setProgress(null);
    return ok;
  };

  /** The sample page's files in its other language: they can be in this one's folder. */
  const other = sample ? normalizeDemo(sample.versions[sample.lang === 'en' ? 'de' : 'en'].data) : null;
  const dropUnsaved = () => {
    // Photos added in this visit and not saved go again.
    void cleanDemoFolder(d.folder, [...(source ? demoFiles(original) : []), ...(other ? demoFiles(other) : [])]).catch(() => { /* stay unlinked */ });
  };
  const cancel = () => { dropUnsaved(); onDone(null); };
  /** Compared with the page as it was opened. */
  const opened = useRef({ name, d, menuText });
  const dirty = opened.current.name !== name || opened.current.d !== d || opened.current.menuText !== menuText;
  const switchLang = (to: Lang) => { dropUnsaved(); setConfirm(null); onSampleLang?.(to); };
  const reset = async () => {
    if (!sample) return;
    setSaving(true);
    try {
      await resetDemoSample(sample.slug);
      toast.success('Back to the original template');
      onDone(null);
    } catch (e) { toast.error(errText(e)); setSaving(false); setConfirm(null); }
  };
  /** From the menu list: the menu is kept as text. */
  const setMenu = (m: DemoMenuCategory[]) => setMenuText(menuToText(m));
  const save = async () => {
    if (!name.trim()) { toast.error('Please enter the business name.'); return; }
    if (JSON.stringify(full).length > DEMO_DATA_MAX) { toast.error('This demo has too much text. Please shorten the menu.'); return; }
    setSaving(true);
    try {
      if (sample && other) {
        const otherLang: Lang = sample.lang === 'en' ? 'de' : 'en';
        // The look, colours and photos are the same in both languages.
        const { look, cardColor, cardTextColor, logo, icon, cover, avatar } = full;
        const twin: DemoData = { ...other, look, cardColor, cardTextColor, logo, icon, cover, avatar };
        await saveDemoSample(sample.slug, {
          [sample.lang]: { business_name: name.trim(), data: full }, [otherLang]: { business_name: sample.versions[otherLang].business_name, data: twin },
        } as Record<Lang, { business_name: string; data: DemoData }>);
        void cleanDemoFolder(full.folder, [...demoFiles(full), ...demoFiles(twin)]).catch(() => { /* old photos stay, unlinked */ });
        toast.success('Template saved');
        onDone(null);
        return;
      }
      const saved = await saveDemoPage(row?.id ?? null, name.trim(), lang, lead?.id ?? null, full);
      void cleanDemoFolder(full.folder, demoFiles(full)).catch(() => { /* old photos stay, unlinked */ });
      toast.success(row ? 'Demo saved' : `Demo ready: ${demoShortUrl(saved.code)}`);
      onDone(saved);
    } catch (e) {
      toast.error(errText(e));
      setSaving(false);
    }
  };

  const photo = (key: 'logo' | 'cover' | 'avatar', title: string, hint: string) => (
    <div>
      <span className={label}>{title}</span>
      <div className="flex items-center gap-3">
        <div className={`shrink-0 ${key === 'cover' ? 'w-28 h-14' : 'w-14 h-14'} rounded-lg border notion-border bg-[#F7F7F5] overflow-hidden flex items-center justify-center`}>
          {d[key] ? <img src={d[key]!} alt="" className={`w-full h-full ${key === 'logo' ? 'object-contain p-1' : 'object-cover'}`} /> : <ImagePlus className="w-5 h-5 text-gray-300" />}
        </div>
        <label className={`${btnLight} cursor-pointer ${uploading ? 'pointer-events-none opacity-40' : ''}`}>
          {uploading === key ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4" />}{d[key] ? 'Change' : 'Add'}
          <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" data-demo-upload={key}
            onChange={(e) => { void upload(key, e.target.files?.[0]); e.target.value = ''; }} />
        </label>
        {d[key] && <button type="button" className={iconBtn} aria-label={`Remove ${title}`} onClick={() => set(key, null)}><X className="w-4 h-4" /></button>}
      </div>
      <p className="text-[11px] text-gray-500 mt-1">{hint}</p>
    </div>
  );

  return (
    <div ref={top} className="pb-24" data-demo-editor>
      <div className="flex items-center gap-3 mb-5">
        <button type="button" className={iconBtn} onClick={cancel} aria-label="Back to demo pages"><ArrowLeft className="w-5 h-5" /></button>
        <div className="min-w-0">
          <h2 className="text-xl font-semibold text-[#37352F] break-words">{sample ? `Template · ${sample.title}` : row ? `Edit demo · ${row.business_name}` : 'New demo page'}</h2>
          {row && <a href={demoUrl(row.code)} target="_blank" rel="noopener noreferrer" className="text-sm font-mono text-gray-500 hover:underline">{demoShortUrl(row.code)}</a>}
          {sample && <a href={`/demo/${sample.slug}`} target="_blank" rel="noopener noreferrer" className="text-sm font-mono text-gray-500 hover:underline">{demoShortUrl(`demo/${sample.slug}`)}</a>}
        </div>
      </div>

      {sample && (
        <div className="rounded-xl border notion-border bg-white p-4 mb-5 flex flex-wrap items-center gap-x-4 gap-y-3" data-demo-sample-bar>
          <div className="flex gap-1 rounded-lg bg-[#F1F1EF] p-1">
            {(['en', 'de'] as const).map((l) => (
              <button key={l} type="button" disabled={saving || !!uploading} data-demo-sample-lang={l} onClick={() => { if (l === lang) return; if (dirty) setConfirm(l); else switchLang(l); }}
                className={`rounded-md px-3 py-1.5 text-sm font-medium ${l === lang ? 'bg-white shadow-sm text-[#37352F]' : 'text-gray-500'}`}>{l === 'en' ? 'English' : 'German'}</button>
            ))}
          </div>
          <p className="text-xs text-gray-500 flex-1 min-w-[220px]">New demos from this template start with what you save here; demos you already made don't change. Look, colours and photos are shared by both languages. Name, texts, stories, links and menu are separate.</p>
          <button type="button" className={btnLight} disabled={saving} onClick={() => setConfirm('reset')} data-demo-sample-reset><RotateCcw className="w-4 h-4" />Back to the original</button>
        </div>
      )}
      {confirm && (confirm === 'reset' ? (
        <ConfirmDialog title="Go back to the original template?" confirmLabel="Go back" busy={saving} body="Your changes to this template are removed, in English and German."
          onConfirm={() => void reset()} onClose={() => setConfirm(null)} />
      ) : (
        <ConfirmDialog title="Switch without saving?" confirmLabel="Switch" busy={false} body="Your changes to this language aren't saved yet."
          onConfirm={() => switchLang(confirm)} onClose={() => setConfirm(null)} />
      ))}

      <div className="grid lg:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
        <div className="space-y-5 min-w-0">
          <section className={card}>
            <h3 className="font-semibold text-[#37352F]">The shop</h3>
            {!sample && <>
            <div>
              <label className={label} htmlFor="demo-category">Category</label>
              <select id="demo-category" value={category} onChange={(e) => pickCategory(e.target.value)} className={inputCls} data-demo-category>
                <option value="">Choose a category</option>
                {DEMO_GROUPS.map((g) => (
                  <optgroup key={g.name} label={g.name}>
                    {g.categories.map((c) => <option key={c.id} value={c.id}>{c.icon} {c.label}</option>)}
                  </optgroup>
                ))}
              </select>
              <p className="text-[11px] text-gray-500 mt-1">
                Fills the look, header and profile photo, about text, reward, card colour, buttons, Wi-Fi, menu or services, and the Google review, Facebook, TikTok, order and delivery links for this kind of shop,
                and adds its stock videos as stories (after the shop's own). Then change the name and header photo. Your own photos and videos stay, and anything you typed yourself is kept.
              </p>
            </div>
            <DemoImport lead={lead} onUnlinkLead={() => setLead(null)} website={d.links.website ?? ''} onInstagram={onInstagram} onPlace={onPlace} onSite={onSite}
              onPick={(k, f) => upload(k, f)} storiesFull={ownStories >= DEMO_MAX_STORIES} disabled={!!uploading} />
            </>}
            <div className={sample ? '' : 'grid sm:grid-cols-[minmax(0,1fr)_160px] gap-4'}>
              <div>
                <label className={label} htmlFor="demo-name">Business name</label>
                <input id="demo-name" value={name} maxLength={80} onChange={(e) => { setName(e.target.value); refill({ name: e.target.value }); }} className={inputCls} placeholder="Koko Cafe" data-demo-name />
              </div>
              {!sample && <div>
                <label className={label} htmlFor="demo-lang">Page language</label>
                <select id="demo-lang" value={lang} onChange={(e) => { const v = e.target.value as 'de' | 'en'; setLang(v);
                  // A template's prices follow the language until the shop's country is known from Maps.
                  const country = template && !place ? template.versions[v].country : d.country;
                  set('country', country); refill({ lang: v, country }); relabelLibrary(v); }} className={inputCls}>
                  <option value="de">German</option><option value="en">English</option>
                </select>
              </div>}
            </div>
            <div>
              <label className={label} htmlFor="demo-about">About (shown under the name)</label>
              <textarea id="demo-about" value={d.about} maxLength={300} rows={3} onChange={(e) => set('about', e.target.value)} className={inputCls}
                placeholder="Specialty coffee and homemade cakes by the park." data-demo-about />
            </div>
          </section>

          <section className={card}>
            <h3 className="font-semibold text-[#37352F]">Stamp card</h3>
            <div className="grid sm:grid-cols-[minmax(0,1fr)_140px] gap-4">
              <div>
                <label className={label} htmlFor="demo-reward">Reward</label>
                <input id="demo-reward" value={d.offerTitle} maxLength={60} onChange={(e) => set('offerTitle', e.target.value)} className={inputCls}
                  placeholder={lang === 'de' ? 'einen Kaffee gratis' : 'a free coffee'} data-demo-reward />
                <p className="text-[11px] text-gray-500 mt-1">Reads as “Collect {d.maxStamps} stamps, get …”.</p>
              </div>
              <div>
                <label className={label} htmlFor="demo-stamps">Stamps</label>
                <select id="demo-stamps" value={d.maxStamps} onChange={(e) => set('maxStamps', Number(e.target.value))} className={inputCls}>
                  {[4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <ColorField label="Card colour" value={d.cardColor} onChange={(v) => v && set('cardColor', v)} />
              <ColorField label="Card text (Apple Wallet)" value={d.cardTextColor} auto="Picked for contrast" onChange={(v) => set('cardTextColor', v)} />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              {photo('logo', 'Logo', 'On the card and the page. PNG with a clear background looks best.')}
              <div>
                <label className={label} htmlFor="demo-icon">Or an emoji for the page</label>
                <input id="demo-icon" value={d.icon ?? ''} maxLength={8} onChange={(e) => set('icon', e.target.value || null)} className={`${inputCls} w-24`} placeholder="☕" />
                <p className="text-[11px] text-gray-500 mt-1">Used when there is no logo or profile photo.</p>
              </div>
            </div>
          </section>

          <section className={card}>
            <h3 ref={lookSection} className="font-semibold text-[#37352F] scroll-mt-6">Page look and photos</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              {photo('cover', 'Header photo', 'Across the top of the page.')}
              {photo('avatar', 'Profile photo', 'In the round-cornered tile (instead of the logo).')}
            </div>
            <div>
              {d.look.theme && (
                <div className="mb-5">
                  <LookColourFields look={d.look.theme} value={d.look.themeColors} onChange={(themeColors) => set('look', { ...d.look, themeColors })} disabled={false} />
                </div>
              )}
              <span className={label}>Look (every page can use any of these)</span>
              <LookPicker value={d.look.theme} onChange={(theme) => set('look', { ...d.look, theme, themeColors: theme === d.look.theme ? d.look.themeColors : null })} />
            </div>
            {!d.look.theme && <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <span className={label}>Background</span>
                <div className="flex flex-wrap gap-1.5">
                  {PAGE_BACKGROUNDS.map((b) => (
                    <button key={b} type="button" onClick={() => set('look', { ...d.look, background: b })}
                      className={`px-2.5 py-1.5 rounded-lg text-xs border ${d.look.background === b ? 'border-[#37352F] bg-[#37352F] text-white' : 'notion-border bg-white text-gray-600'}`}>{BG_NAMES[b]}</button>
                  ))}
                </div>
              </div>
              <div>
                <span className={label}>Headings</span>
                <div className="flex gap-1.5">
                  {(['serif', 'sans'] as const).map((h) => (
                    <button key={h} type="button" onClick={() => set('look', { ...d.look, headingStyle: h })}
                      className={`px-2.5 py-1.5 rounded-lg text-xs border ${d.look.headingStyle === h ? 'border-[#37352F] bg-[#37352F] text-white' : 'notion-border bg-white text-gray-600'}`}>{h === 'serif' ? 'Classic' : 'Modern'}</button>
                  ))}
                </div>
              </div>
              <ColorField label="Button colour" value={d.look.accentColor} auto="Same as the card" onChange={(v) => set('look', { ...d.look, accentColor: v })} />
            </div>}
            <div>
              <span className={label}>Stories (photos and videos, up to {DEMO_MAX_STORIES})</span>
              <DemoStories stories={d.stories} menu={parsed.menu} priceList={d.services} title={name.trim() || 'Your business'} canAdd={ownStories < DEMO_MAX_STORIES && (!uploading || uploading === 'story')}
                uploading={uploading === 'story'} progress={progress} onChange={(v) => set('stories', v)} onFile={(f) => void upload('story', f)} />
              <p className="text-[11px] text-gray-500 mt-1">Videos play for up to {STORY_MAX_SECONDS} seconds (the start of longer ones), with sound.{ownStories < d.stories.length ? ` The shop's own photos and videos go first; when all ${DEMO_MAX_STORIES} places are taken, a new one replaces the last stock video.` : ''}</p>
            </div>
          </section>

          <section className={card}>
            <h3 className="font-semibold text-[#37352F]">Links</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              {LINK_FIELDS.map(([k, l, ph]) => (
                <div key={k}>
                  <label className={label} htmlFor={`demo-link-${k}`}>{l}</label>
                  <input id={`demo-link-${k}`} value={d.links[k] ?? ''} maxLength={300} placeholder={ph} className={inputCls}
                    onChange={(e) => set('links', { ...d.links, [k]: e.target.value })} />
                </div>
              ))}
            </div>
          </section>

          <section className={card}>
            <h3 className="font-semibold text-[#37352F]">Buttons on the page</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className={label} htmlFor="demo-ssid">Wi-Fi name (empty: no Wi-Fi button)</label>
                <input id="demo-ssid" value={d.wifi?.ssid ?? ''} maxLength={32} className={inputCls} placeholder="KokoCafe-Guests"
                  onChange={(e) => set('wifi', e.target.value ? { ssid: e.target.value, password: d.wifi?.password ?? null } : null)} />
              </div>
              <div>
                <label className={label} htmlFor="demo-pass">Wi-Fi password</label>
                <input id="demo-pass" value={d.wifi?.password ?? ''} maxLength={63} disabled={!d.wifi} className={inputCls}
                  onChange={(e) => d.wifi && set('wifi', { ...d.wifi, password: e.target.value || null })} />
              </div>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-3">
              {([['feedbackOn', 'Give feedback'], ['gameOn', 'Play a game'], ['stampOn', 'Collect a stamp']] as const).map(([k, l]) => (
                <div key={k} className="flex items-center gap-2.5">
                  <Switch on={d[k]} onChange={() => set(k, !d[k])} label={l} size="sm" />
                  <span className="text-sm text-[#37352F]">{l}</span>
                </div>
              ))}
            </div>
          </section>

          <section className={card}>
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="font-semibold text-[#37352F]">Menu</h3>
              <span className="text-xs text-gray-500" data-demo-menu-count>{itemCount} {itemCount === 1 ? 'item' : 'items'}</span>
            </div>
            <div className="flex items-start gap-2.5">
              <Switch on={d.services} onChange={() => set('services', !d.services)} label="Price list only" size="sm" />
              <span className="text-sm text-[#37352F]">
                Price list only <span className="text-gray-500">(salons and other service shops): the button reads “See services and prices” and guests can't order.</span>
              </span>
            </div>
            <div>
              <label className={label} htmlFor="demo-note">Message for guests, at the top of the menu (optional)</label>
              <input id="demo-note" value={d.note ?? ''} maxLength={200} onChange={(e) => set('note', e.target.value || null)} className={inputCls} placeholder="e.g. Kitchen closes at 9 pm" />
            </div>
            <div className="flex gap-1 w-fit rounded-lg bg-[#F1F1EF] p-1">
              {([[false, 'List'], [true, 'Text']] as const).map(([v, l]) => (
                <button key={l} type="button" onClick={() => setMenuAsText(v)} data-demo-menu-mode={l}
                  className={`rounded-md px-3 py-1 text-xs font-medium ${menuAsText === v ? 'bg-white shadow-sm text-[#37352F]' : 'text-gray-500'}`}>{l}</button>
              ))}
            </div>
            {menuAsText ? (<>
            <p className="text-xs text-gray-500">
              One item per line: <code>name; price; description; details</code>. A line starting with <code>#</code> starts a category.
              The description can be left out. Details: veg, vegan, nonveg, mild, medium, hot, popular, new, glutenfree, halal, soldout.
              Allergens: <code>contains milk, eggs</code>.
              Empty: no menu button.
            </p>
            <textarea value={menuText} onChange={(e) => setMenuText(e.target.value)} rows={10} spellCheck={false} className={`${inputCls} font-mono text-xs`} data-demo-menu
              placeholder={'# Coffee\nCappuccino; 3,20; Double shot, oat milk on request; veg, popular\nFlat white; 3,60\n\n# Food\nChicken wrap; 7,90; With salad; nonveg, hot'} />
            </>) : parsed.problems.length > 0 ? (
              <p className="text-xs text-gray-500">Some lines of the menu can't be read. Fix them under Text first.</p>
            ) : (
              <DemoMenuEditor menu={parsed.all} country={d.country} onChange={setMenu}
                onRename={(from, to) => setD((x) => ({ ...x, stories: x.stories.map((s) => ({ ...s, dishes: s.dishes?.map((n) => (n === from ? to : n)) })) }))} />
            )}
            {parsed.problems.length > 0 && (
              <ul className="text-xs text-amber-800 bg-amber-50 rounded-lg px-3 py-2 space-y-0.5" data-demo-menu-problems>
                {parsed.problems.slice(0, 6).map((p) => <li key={p}>{p}</li>)}
                {parsed.problems.length > 6 && <li>and {parsed.problems.length - 6} more</li>}
              </ul>
            )}
          </section>
        </div>

        <aside className="lg:sticky lg:top-6 space-y-3">
          <div className="flex gap-1 rounded-lg bg-[#F1F1EF] p-1">
            {(['page', 'card'] as const).map((k) => (
              <button key={k} type="button" onClick={() => setTab(k)} className={`flex-1 rounded-md py-1.5 text-sm font-medium ${tab === k ? 'bg-white shadow-sm text-[#37352F]' : 'text-gray-500'}`}>
                {k === 'page' ? 'Page' : 'Stamp card'}
              </button>
            ))}
          </div>
          {tab === 'page' ? (
            <div className="mx-auto w-[300px] max-w-full h-[628px] max-h-[calc(100vh-9rem)] rounded-[40px] border-[10px] border-[#1F1F1F] bg-[#1F1F1F] shadow-xl overflow-hidden" data-demo-preview>
              <PhoneScreen bg={pageTheme(page.look?.background).bg}>
                <BusinessPageView page={page} preview />
              </PhoneScreen>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-5" data-demo-card-preview>
              {[AppleCard, GoogleCard].map((C, i) => (
                <C key={i} s={{ businessName: name.trim() || 'Your business', offerTitle: d.offerTitle, maxStamps: d.maxStamps, backgroundColor: d.cardColor,
                  cardTextColor: d.cardTextColor, logoImage: d.logo, logoMode: d.logo ? 'custom' : 'none' }} />
              ))}
            </div>
          )}
          {tab === 'page' && (
            <button type="button" className={`${btnLight} w-full`} data-demo-change-look onClick={() => lookSection.current?.scrollIntoView({ behavior: 'smooth' })}><Palette className="w-4 h-4" />Change the look</button>
          )}
          <p className="text-[11px] text-gray-500 text-center">In the preview nothing opens. On the demo page the card, stamp and menu buttons work.</p>
        </aside>
      </div>

      <div className="fixed bottom-0 left-0 md:left-60 right-0 z-30 bg-white/95 backdrop-blur border-t notion-border px-4 md:px-8 py-3 flex items-center justify-end gap-2">
        {uploading && <span className="text-xs text-gray-500 mr-auto inline-flex items-center gap-1.5"><Loader2 className="w-3.5 h-3.5 animate-spin" />{progress !== null ? `Preparing video ${Math.round(progress * 100)}%` : 'Uploading'}</span>}
        <button type="button" className={btnLight} onClick={cancel} disabled={saving}>Cancel</button>
        <button type="button" className={btnDark} onClick={() => void save()} disabled={saving || !!uploading} data-demo-save>
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}{row || sample ? 'Save' : 'Create demo'}
        </button>
      </div>
    </div>
  );
}

function ColorField({ label: title, value, auto, onChange }: { label: string; value: string | null; auto?: string; onChange: (v: string | null) => void }) {
  const [text, setText] = useState(value ?? '');
  useEffect(() => setText(value ?? ''), [value]);
  return (
    <div>
      <span className={label}>{title}</span>
      <div className="flex items-center gap-2">
        <input type="color" value={value ?? '#888888'} onChange={(e) => onChange(e.target.value)} aria-label={title}
          className="w-10 h-9 rounded-lg border notion-border bg-white p-1 shrink-0 cursor-pointer" />
        <input value={text} maxLength={7} placeholder={auto ?? '#1F2937'} className={`${inputCls} font-mono`}
          onChange={(e) => { setText(e.target.value); if (/^#[0-9a-fA-F]{6}$/.test(e.target.value)) onChange(e.target.value); else if (!e.target.value && auto) onChange(null); }} />
        {auto && value && <button type="button" className={iconBtn} title={auto} aria-label={`${title}: ${auto}`} onClick={() => onChange(null)}><X className="w-4 h-4" /></button>}
      </div>
    </div>
  );
}

/** Pick a shop from Admin > Outreach: fills in its name, website and Instagram. */

