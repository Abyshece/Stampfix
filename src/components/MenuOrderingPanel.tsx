import { PanelSkeleton } from '../lib/motion';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import QRCode from 'react-qr-code';
import { ArrowDown, ArrowUp, Camera, ChevronRight, ExternalLink, Eye, FileText, Flame, FolderPlus, Loader2, MessageSquare, Pencil, Plus, Printer, QrCode, Ticket, X } from 'lucide-react';
import type { Location } from '../types';
import { useToast } from './ToastProvider';
import { businessPageUrl } from '../lib/businessPage';
import { parsePrice, Dialog } from './addonsUi';
import { BackLink, BigSwitch, Chip, EasyAsk, EasyField, EasyLink, EasyList, EasyMore, EasyTitle, bigDark, bigInput, bigLine, pillCls } from './easyUi';
import { CouponsAddon } from './CouponsAddon';
import { DietMark, dietName, labelName, spiceName, allergenName } from './MenuDetails';
import {
  getOrderingSettings, saveOrderingSettings, listMenu, createCategory, updateCategory, deleteCategory,
  createItem, updateItem, deleteItem, orderUrl, menuMoney, menuCurrency, isTableNumber, MAX_TABLES,
  listMenuUploads, uploadMenu, menuFileUrls, menuFileType, isPreviewableImage, MENU_UPLOAD_MAX_FILES, MENU_UPLOAD_MAX_BYTES,
  ITEM_DIETS, ITEM_LABELS, ALLERGENS, MAX_SPICE, NO_DETAILS,
  type OrderingSettings, type MenuCategory, type MenuItem, type ItemInput, type ItemDetails, type MenuUpload, type MenuUploadError,
} from '../lib/ordering';

type Menu = { categories: MenuCategory[]; items: MenuItem[]; details: boolean };

/**
 * Menu & table ordering, a step of the Business page (dashboard). Free on
 * every plan: guests order from the shop's menu (the Business page's QR code
 * or a table's own code) and pay at the counter. The menu comes first; the
 * table codes, coupons and the note at the top are one tap away.
 */
export type MenuOrderingTab = 'menu' | 'tables' | 'coupons' | 'note';

export function MenuOrderingPanel({ campaignId, businessName, country, locations, onOrderingChanged, pageSlug, startTab = 'menu', back, onBack }: {
  campaignId: string; businessName: string; country: string | null; locations: Location[];
  onOrderingChanged: (enabled: boolean) => void;
  /** The shop's Business page address; table codes open it (else the order page directly). */
  pageSlug?: string | null;
  startTab?: MenuOrderingTab;
  back: string; onBack: () => void;
}) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const money = useMemo(() => menuMoney(country, i18n.language), [country, i18n.language]);
  const [settings, setSettings] = useState<OrderingSettings | null>(null);
  const [menu, setMenu] = useState<Menu | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<MenuOrderingTab>(startTab);
  const [catDialog, setCatDialog] = useState<{ cat?: MenuCategory } | null>(null);
  const [itemDialog, setItemDialog] = useState<{ item?: MenuItem; categoryId: string | null } | null>(null);
  const [uploads, setUploads] = useState<MenuUpload[]>([]);
  const [uploadOpen, setUploadOpen] = useState(false);

  const reloadMenu = useCallback(() => listMenu(campaignId).then(setMenu), [campaignId]);
  const reloadUploads = useCallback(() => listMenuUploads(campaignId).then(setUploads).catch(() => { /* the page works without it */ }), [campaignId]);
  useEffect(() => {
    let live = true;
    Promise.all([getOrderingSettings(campaignId), listMenu(campaignId)])
      .then(([s, m]) => { if (live) { setSettings(s); setMenu(m); } })
      .catch(() => { if (live) setLoadError(true); });
    void reloadUploads();
    return () => { live = false; };
  }, [campaignId, reloadUploads]);

  const fail = () => toast.error(t('dash.addons.saveErr', { defaultValue: "Couldn't save. Please try again." }));
  /** Runs a menu change, then reloads the menu. False when it failed. */
  const run = async (fn: () => Promise<unknown>): Promise<boolean> => {
    setBusy(true);
    try { await fn(); await reloadMenu(); return true; } catch { fail(); return false; } finally { setBusy(false); }
  };
  const saveSettings = async (next: OrderingSettings): Promise<boolean> => {
    setBusy(true);
    try {
      await saveOrderingSettings(campaignId, next);
      setSettings(next);
      return true;
    } catch {
      fail();
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (loadError) {
    return <div><p className="text-sm text-red-600">{t('dash.addons.loadErr', { defaultValue: "Couldn't load your menu. Please refresh the page." })}</p></div>;
  }
  if (!settings || !menu) {
    return <PanelSkeleton />;
  }

  const active = locations.filter((l) => !l.archived);
  const availableCount = menu.items.filter((i) => i.available).length;
  const toggle = async () => {
    const next = { ...settings, enabled: !settings.enabled };
    if (await saveSettings(next)) {
      onOrderingChanged(next.enabled);
      toast.success(next.enabled
        ? t('dash.addons.menuNowOn', { defaultValue: 'Your menu is on' })
        : t('dash.addons.menuNowOff', { defaultValue: 'Your menu is off' }));
    }
  };

  const latest = uploads[0];
  // An upload we're still working on (or asked more for) is shown above the menu.
  const openUpload = latest && latest.status !== 'done' ? latest : undefined;

  const groups: Array<{ cat: MenuCategory | null; items: MenuItem[] }> = menu.categories.map((c) => ({ cat: c, items: menu.items.filter((i) => i.categoryId === c.id) }));
  const loose = menu.items.filter((i) => !i.categoryId || !menu.categories.some((c) => c.id === i.categoryId));
  if (loose.length > 0) groups.push({ cat: null, items: loose });
  // Swap with the neighbour, writing clean positions for the whole list.
  const move = (list: Array<{ id: string }>, id: string, dir: -1 | 1, save: (id: string, position: number) => Promise<void>) => {
    const i = list.findIndex((x) => x.id === id), j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return;
    const order = list.map((x) => x.id);
    [order[i], order[j]] = [order[j], order[i]];
    void run(() => Promise.all(order.map((x, pos) => save(x, pos))));
  };
  const go = (next: MenuOrderingTab) => { setTab(next); window.scrollTo(0, 0); };
  const title = t('dash.easy.f.menu', { defaultValue: 'Menu' });

  if (tab === 'tables') return <TablesTab campaignId={campaignId} businessName={businessName} locations={active} settings={settings} busy={busy} onSave={saveSettings} pageSlug={pageSlug} back={title} onBack={() => go('menu')} />;
  if (tab === 'coupons') return <CouponsAddon campaignId={campaignId} country={country} back={title} onBack={() => go('menu')} />;
  if (tab === 'note') return <NoteForm value={settings.note ?? ''} busy={busy} back={title} onBack={() => go('menu')} onSave={async (note) => { if (await saveSettings({ ...settings, note })) go('menu'); }} />;

  return (
    <div className="max-w-xl" data-menu-ordering>
      <BackLink label={back} onClick={onBack} />
      <EasyTitle>{title}</EasyTitle>
      <div className="space-y-5">
        {openUpload && <UploadStatusCard upload={openUpload} onUploadAgain={() => setUploadOpen(true)} />}
        {menu.items.length === 0 && menu.categories.length === 0 ? (
          <>
            {!openUpload && <>
              <p className="-mt-2 text-[15px] leading-snug text-gray-600">{t('dash.menu.empty', { defaultValue: 'Take a photo of your menu. We type it in for you.' })}</p>
              <button type="button" className={bigDark} onClick={() => setUploadOpen(true)} data-menu-upload><Camera className="w-5 h-5" />{t('dash.addons.step1Btn', { defaultValue: 'Upload menu' })}</button>
            </>}
            <button type="button" className={bigLine} onClick={() => setItemDialog({ categoryId: null })} data-menu-add><Plus className="w-5 h-5" />{t('dash.menu.self', { defaultValue: 'Type it in myself' })}</button>
          </>
        ) : <>
          <EasyList>
            <div className="flex items-center gap-3.5 px-4 py-3" title={!settings.enabled && availableCount === 0 ? t('dash.addons.needItems', { defaultValue: 'Add a menu item first' }) : undefined}>
              <Chip icon={Eye} tint="#15803D" off={!settings.enabled} />
              <span className="flex-1 min-w-0 text-[15px] font-medium leading-snug">{t('dash.menu.show', { defaultValue: 'Customers can see my menu' })}</span>
              <BigSwitch on={settings.enabled} label={t('dash.menu.show', { defaultValue: 'Customers can see my menu' })} testId="menu-on" disabled={busy || (!settings.enabled && availableCount === 0)} onChange={() => void toggle()} />
            </div>
          </EasyList>
          <button type="button" className={bigDark} onClick={() => setItemDialog({ categoryId: menu.categories[0]?.id ?? null })} data-menu-add><Plus className="w-5 h-5" />{t('dash.addons.addItem', { defaultValue: 'Add item' })}</button>
          {groups.map(({ cat, items }) => (
            <section key={cat?.id ?? 'none'} data-menu-group>
              <div className="mb-2 flex items-center gap-2">
                {cat ? (
                  <button type="button" onClick={() => setCatDialog({ cat })} data-menu-cat className="min-w-0 inline-flex items-center gap-1.5 text-left text-[15px] font-semibold break-words">{cat.name}<Pencil className="w-3.5 h-3.5 shrink-0 text-gray-400" /></button>
                ) : <h2 className="text-[15px] font-semibold">{t('dash.addons.noCategory', { defaultValue: 'Other items' })}</h2>}
              </div>
              {items.length === 0 ? <p className="text-sm text-gray-600">{t('dash.addons.catEmpty', { defaultValue: 'No items in this category yet.' })}</p> : (
                <EasyList>
                  {items.map((item) => (
                    <div key={item.id} className="flex items-center gap-3 pr-4" data-menu-item>
                      <button type="button" onClick={() => setItemDialog({ item, categoryId: item.categoryId })} className="flex-1 min-w-0 flex items-center gap-3 pl-4 py-3 text-left">
                        <span className="flex-1 min-w-0">
                          <span className={`block text-[15px] font-medium leading-snug break-words ${item.available ? '' : 'text-gray-500'}`}>{item.name}</span>
                          <span className="block mt-0.5 text-sm text-gray-600 tabular-nums">{item.available ? money(item.price) : t('dash.addons.soldOut', { defaultValue: 'Sold out' })}</span>
                        </span>
                        <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
                      </button>
                      <BigSwitch on={item.available} disabled={busy} testId="item" label={t('dash.addons.availableFor', { name: item.name, defaultValue: '{{name}}: available to order' })}
                        onChange={() => void run(() => updateItem(item.id, { available: !item.available }))} />
                    </div>
                  ))}
                </EasyList>
              )}
            </section>
          ))}
        </>}
        <div>
          <h2 className="mb-2.5 text-[15px] font-semibold">{t('dash.menu.more', { defaultValue: 'More' })}</h2>
          <EasyList>
            {menu.items.length + menu.categories.length > 0 && <>
              <EasyLink icon={ExternalLink} tint="#2563EB" label={t('dash.menu.see', { defaultValue: 'See my menu' })} onClick={() => window.open(orderUrl(campaignId, settings.tables[0] ?? null, active.length > 1 ? active[0].id : null), '_blank', 'noopener')} testId="menu-see" />
              <EasyLink icon={FolderPlus} tint="#7C3AED" label={t('dash.addons.addCat', { defaultValue: 'Add category' })} text={t('dash.menu.catText', { defaultValue: 'Like Drinks or Desserts' })} onClick={() => setCatDialog({})} testId="menu-cat" />
              <EasyLink icon={Camera} tint="#0F766E" label={t('dash.menu.again', { defaultValue: 'Send us a new menu' })} text={t('dash.menu.againText', { defaultValue: 'We type it in for you' })} onClick={() => setUploadOpen(true)} testId="menu-upload" />
            </>}
            <EasyLink icon={QrCode} tint="#EA580C" label={t('dash.qr.each', { defaultValue: 'One code for each table' })} onClick={() => go('tables')} testId="menu-tables" />
            <EasyLink icon={Ticket} tint="#DB2777" label={t('dash.coupons.title', { defaultValue: 'Coupons' })} onClick={() => go('coupons')} testId="menu-coupons" />
            <EasyLink icon={MessageSquare} tint="#475569" label={t('dash.menu.note', { defaultValue: 'Message on the menu' })} text={settings.note || undefined} onClick={() => go('note')} testId="menu-note" />
          </EasyList>
        </div>
      </div>

      {uploadOpen && (
        <UploadMenuDialog campaignId={campaignId} onClose={() => setUploadOpen(false)}
          onSent={() => {
            setUploadOpen(false);
            toast.success(t('dash.addons.upSent', { defaultValue: 'Menu sent. We’ll add your items for you.' }));
            void reloadUploads();
          }} />
      )}
      {itemDialog && (
        <ItemDialog item={itemDialog.item} categoryId={itemDialog.categoryId} categories={menu.categories}
          currency={menuCurrency(country)} busy={busy} withDetails={menu.details}
          onClose={() => setItemDialog(null)}
          onSave={(input) => {
            const editing = itemDialog.item;
            const position = menu.items.filter((i) => i.categoryId === input.categoryId).length;
            return run(() => (editing ? updateItem(editing.id, input) : createItem(campaignId, input, position)));
          }}
          onMove={itemDialog.item ? (dir) => {
            const item = itemDialog.item!;
            move(groups.find((g) => g.items.some((x) => x.id === item.id))?.items ?? [], item.id, dir, (id, position) => updateItem(id, { position }));
            setItemDialog(null);
          } : undefined}
          onDelete={itemDialog.item ? () => {
            const id = itemDialog.item!.id;
            void run(() => deleteItem(id)).then((ok) => { if (ok) setItemDialog(null); });
          } : undefined} />
      )}
      {catDialog && (
        <CategoryDialog cat={catDialog.cat} busy={busy} onClose={() => setCatDialog(null)}
          onSave={(name) => {
            const editing = catDialog.cat;
            return run(() => (editing ? updateCategory(editing.id, { name }) : createCategory(campaignId, name, menu.categories.length)));
          }}
          onMove={catDialog.cat && menu.categories.length > 1 ? (dir) => { move(menu.categories, catDialog.cat!.id, dir, (id, position) => updateCategory(id, { position })); setCatDialog(null); } : undefined}
          onDelete={catDialog.cat ? () => { void run(() => deleteCategory(catDialog.cat!.id)).then((ok) => { if (ok) setCatDialog(null); }); } : undefined} />
      )}
    </div>
  );
}

/** The line at the top of the menu, such as when the kitchen closes. */
function NoteForm({ value, busy, back, onBack, onSave }: { value: string; busy: boolean; back: string; onBack: () => void; onSave: (note: string | null) => void }) {
  const { t } = useTranslation();
  const [note, setNote] = useState(value);
  return (
    <form className="max-w-xl" onSubmit={(e) => { e.preventDefault(); onSave(note.trim() || null); }} data-menu-note>
      <BackLink label={back} onClick={onBack} />
      <EasyTitle>{t('dash.menu.note', { defaultValue: 'Message on the menu' })}</EasyTitle>
      <EasyField label={t('dash.menu.noteLabel', { defaultValue: 'Customers see this at the top' })}>
        <input id="menu-note" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} className={bigInput} placeholder={t('dash.addons.notePh', { defaultValue: 'e.g. Kitchen closes at 9 pm' })} />
      </EasyField>
      <button className={`${bigDark} mt-5`} disabled={busy}>{t('dash.easy.save', { defaultValue: 'Save' })}</button>
    </form>
  );
}

// ---- Menu upload ---------------------------------------------------------------------

/** What happened to the shop's newest upload: we're on it, or we need better photos. */
function UploadStatusCard({ upload, onUploadAgain }: { upload: MenuUpload; onUploadAgain: () => void }) {
  const { t, i18n } = useTranslation();
  const [urls, setUrls] = useState<Record<string, string>>({});
  useEffect(() => {
    let live = true;
    menuFileUrls(upload.files.filter((f) => isPreviewableImage(f.type)).map((f) => f.path))
      .then((u) => { if (live) setUrls(u); })
      .catch(() => { /* thumbnails are a nice-to-have */ });
    return () => { live = false; };
  }, [upload]);
  const when = new Date(upload.createdAt).toLocaleString(i18n.language?.startsWith('de') ? 'de-DE' : 'en-CA',
    { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const needsInfo = upload.status === 'needs_info';

  return (
    <section className={`rounded-2xl p-4 ${needsInfo ? 'bg-amber-50 text-amber-900' : 'bg-blue-50 text-blue-900'}`} data-menu-upload-status={upload.status}>
      <h2 className="text-[15px] font-semibold">{needsInfo ? t('dash.addons.needsInfoTitle', { defaultValue: 'We need a bit more from you' }) : t('dash.addons.receivedTitle', { defaultValue: 'We’re adding your menu' })}</h2>
      <p className="mt-1 text-sm leading-snug">{needsInfo
        ? (upload.adminNote || t('dash.addons.needsInfoBody', { defaultValue: 'Please upload your menu again with clear photos of every page.' }))
        : t('dash.menu.received', { date: when, defaultValue: 'We got it on {{date}}. You don’t have to do anything.' })}</p>
      <div className="flex gap-2 mt-3 overflow-x-auto no-scrollbar">
        {upload.files.map((f) => (
          <div key={f.path} title={f.name} className="w-14 h-14 rounded-xl bg-white overflow-hidden shrink-0 flex items-center justify-center">
            {urls[f.path] ? <img src={urls[f.path]} alt={f.name} className="w-full h-full object-cover" /> : <FileText className="w-5 h-5 text-gray-400" />}
          </div>
        ))}
      </div>
      {needsInfo && <button type="button" className={`${bigDark} mt-4`} onClick={onUploadAgain}><Camera className="w-5 h-5" />{t('dash.addons.uploadAgain', { defaultValue: 'Upload again' })}</button>}
    </section>
  );
}

function UploadMenuDialog({ campaignId, onClose, onSent }: { campaignId: string; onClose: () => void; onSent: () => void }) {
  const { t } = useTranslation();
  const [files, setFiles] = useState<File[]>([]);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const sending = progress !== null;

  // Small previews of the chosen photos (PDF and HEIC show a file icon).
  const previews = useMemo(() => files.map((f) => (isPreviewableImage(menuFileType(f)) ? URL.createObjectURL(f) : null)), [files]);
  useEffect(() => () => previews.forEach((u) => { if (u) URL.revokeObjectURL(u); }), [previews]);

  const add = (list: FileList | File[] | null) => {
    if (!list) return;
    const next = [...files];
    let badType = false; let tooBig = false; let tooMany = false;
    for (const f of Array.from(list)) {
      if (!menuFileType(f)) { badType = true; continue; }
      if (f.size > MENU_UPLOAD_MAX_BYTES) { tooBig = true; continue; }
      if (next.some((x) => x.name === f.name && x.size === f.size)) continue;
      if (next.length >= MENU_UPLOAD_MAX_FILES) { tooMany = true; continue; }
      next.push(f);
    }
    setFiles(next);
    setError(badType ? t('dash.addons.upBadType', { defaultValue: 'Only photos (JPG, PNG, HEIC) and PDF files work.' })
      : tooBig ? t('dash.addons.upTooBig', { defaultValue: 'Each file can be up to 15 MB.' })
      : tooMany ? t('dash.addons.upTooMany', { defaultValue: 'You can send up to 15 files at once.' })
      : null);
  };

  const send = async () => {
    if (files.length === 0 || sending) return;
    setError(null);
    setProgress({ done: 0, total: files.length });
    try {
      await uploadMenu(campaignId, files, note, (done, total) => setProgress({ done, total }));
      onSent();
    } catch (e) {
      const code = (e as { code?: MenuUploadError }).code ?? 'unknown';
      setError(code === 'too_many_uploads'
        ? t('dash.addons.upErrTooMany', { defaultValue: 'You’ve sent a lot of uploads today. Please try again tomorrow.' })
        : t('dash.addons.upErr', { defaultValue: 'Couldn’t send your menu. Please check your connection and try again.' }));
      setProgress(null);
    }
  };

  return (
    <Dialog title={t('dash.addons.upTitle', { defaultValue: 'Upload your menu' })} onClose={() => { if (!sending) onClose(); }}>
      <div className="px-5 space-y-4">
        <p className="text-[15px] leading-snug text-gray-600">{t('dash.menu.upText', { defaultValue: 'Take a photo of every page. A PDF works too.' })}</p>
        <label
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); if (!sending) add(e.dataTransfer.files); }}
          className={`flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center cursor-pointer transition ${
            dragging ? 'border-[#37352F] bg-[#F7F7F5]' : 'border-[#E0E0DD] hover:bg-[#FBFBFA]'
          } ${sending ? 'pointer-events-none opacity-60' : ''}`}>
          <Camera className="w-6 h-6 text-[#37352F]" />
          <span className="text-[15px] font-medium text-[#37352F]">{t('dash.addons.upPick', { defaultValue: 'Choose photos or a PDF' })}</span>
          <input type="file" multiple accept="image/*,.heic,.heif,application/pdf" className="sr-only" disabled={sending}
            onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
        </label>

        {files.length > 0 && (
          <ul className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {files.map((f, i) => (
              <li key={`${f.name}-${f.size}`} className="relative rounded-lg border notion-border bg-white overflow-hidden">
                <div className="aspect-square bg-[#F7F7F5] flex items-center justify-center">
                  {previews[i] ? <img src={previews[i]!} alt="" className="w-full h-full object-cover" /> : <FileText className="w-6 h-6 text-gray-400" />}
                </div>
                <div className="px-1.5 py-1 text-[11px] text-gray-600 truncate">{f.name}</div>
                {!sending && (
                  <button type="button" onClick={() => setFiles(files.filter((_, j) => j !== i))}
                    aria-label={t('dash.addons.removeFile', { defaultValue: 'Remove file' })}
                    className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/55 text-white flex items-center justify-center hover:bg-black/70">
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}

        <EasyField label={t('dash.menu.upNote', { defaultValue: 'Anything we should know?' })}>
          <textarea id="upload-note" value={note} maxLength={500} rows={2} disabled={sending} onChange={(e) => setNote(e.target.value)}
            className={`${bigInput} resize-none`} placeholder={t('dash.addons.upNotePh', { defaultValue: 'e.g. The lunch menu is only until 3 pm' })} />
        </EasyField>
        {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
      </div>
      <div className="px-5 py-5">
        <button type="button" className={bigDark} disabled={files.length === 0 || sending} onClick={() => void send()} data-menu-send>
          {sending && <Loader2 className="w-5 h-5 animate-spin" />}
          {sending
            ? t('dash.addons.upSending', { done: progress!.done, total: progress!.total, defaultValue: 'Uploading {{done}} of {{total}}…' })
            : t('dash.addons.upSend', { defaultValue: 'Send menu' })}
        </button>
      </div>
    </Dialog>
  );
}

// ---- Tables & QR codes tab -------------------------------------------------------------

function TablesTab({ campaignId, businessName, locations, settings, busy, onSave, pageSlug, back, onBack }: {
  campaignId: string; businessName: string; locations: Location[]; settings: OrderingSettings; busy: boolean;
  onSave: (next: OrderingSettings) => Promise<boolean>;
  pageSlug?: string | null;
  back: string; onBack: () => void;
}) {
  const { t } = useTranslation();
  const [locationId, setLocationId] = useState<string>(locations[0]?.id ?? '');
  const [label, setLabel] = useState('');
  const [count, setCount] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);
  const loc = locations.length > 1 ? locationId || null : null;
  const tableName = (tb: string) => (isTableNumber(tb) ? t('dash.addons.printTable', { table: tb, defaultValue: 'Table {{table}}' }) : tb);
  // Each table's code opens the Business page at that table (ordering first); the order page directly when there is no page.
  const tableQrUrl = (tb: string) => (pageSlug ? businessPageUrl(pageSlug, { table: tb, locationId: loc }) : orderUrl(campaignId, tb, loc));

  const addTables = (labels: string[]) => {
    const next = [...settings.tables];
    for (const raw of labels) {
      const l = raw.trim().slice(0, 40);
      if (l && !next.includes(l) && next.length < MAX_TABLES) next.push(l);
    }
    return onSave({ ...settings, tables: next });
  };

  const print = () => {
    const cards = Array.from(gridRef.current?.querySelectorAll('[data-qr-card]') ?? []);
    const w = window.open('', '_blank');
    if (!w) return;
    const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));
    const body = cards.map((c) => {
      // Drop the on-screen size so the print size below applies.
      // The QR code itself (the card's first svg is the remove button's icon).
      const el = c.querySelector('svg[data-qr-value]')?.cloneNode(true) as SVGElement | undefined;
      el?.removeAttribute('style');
      const svg = el?.outerHTML ?? '';
      const table = c.getAttribute('data-table') ?? '';
      return `<div class="card"><div class="biz">${esc(businessName)}</div><div class="scan">${esc(t('dash.addons.printScan', { defaultValue: 'Scan to order' }))}</div>${svg}<div class="table">${esc(tableName(table))}</div><div class="pay">${esc(t('dash.addons.printPay', { defaultValue: 'Pay at the counter' }))}</div></div>`;
    }).join('');
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(businessName)}</title><style>
      @page { size: A4; margin: 10mm; } * { box-sizing: border-box; } body { margin: 0; font-family: -apple-system, Helvetica, Arial, sans-serif; color: #37352F; }
      .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8mm; } .card { border: 1px dashed #bbb; border-radius: 4mm; padding: 7mm; text-align: center; break-inside: avoid; }
      .biz { font-size: 13pt; font-weight: 700; } .scan { font-size: 11pt; color: #666; margin: 1.5mm 0 4mm; } svg { width: 52mm; height: 52mm; }
      .table { font-size: 18pt; font-weight: 800; margin-top: 4mm; } .pay { font-size: 9pt; color: #888; margin-top: 1mm; }
    </style></head><body><div class="grid">${body}</div><script>window.onload=function(){window.print();}<\/script></body></html>`);
    w.document.close();
  };

  return (
    <div className="max-w-xl" data-tables>
      <BackLink label={back} onClick={onBack} />
      <EasyTitle>{t('dash.qr.each', { defaultValue: 'One code for each table' })}</EasyTitle>
      <p className="-mt-2 mb-5 text-[15px] leading-snug text-gray-600">{t('dash.menu.tablesSub', { defaultValue: 'You don’t need this. It only saves customers from typing their table number.' })}</p>
      <div className="space-y-5">
        {locations.length > 1 && (
          <EasyField label={t('dash.qr.which', { defaultValue: 'For which branch?' })}>
            <select id="tables-loc" value={locationId} onChange={(e) => setLocationId(e.target.value)} className={bigInput}>{locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
          </EasyField>
        )}
        {settings.tables.length > 0 && <button type="button" className={bigDark} onClick={print} data-tables-print><Printer className="w-5 h-5" />{t('dash.addons.print', { defaultValue: 'Print QR codes' })}</button>}
        <form className="flex items-end gap-3" onSubmit={(e) => {
          e.preventDefault();
          const n = Math.floor(Number(count));
          if (!(n >= 1 && n <= MAX_TABLES)) return;
          void addTables(Array.from({ length: n }, (_, i) => String(i + 1))).then((ok) => { if (ok) setCount(''); });
        }}>
          <div className="flex-1 min-w-0"><EasyField label={t('dash.addons.howMany', { defaultValue: 'How many tables?' })}>
            <input id="tables-count" value={count} inputMode="numeric" onChange={(e) => setCount(e.target.value.replace(/\D/g, '').slice(0, 3))} className={bigInput} placeholder="12" />
          </EasyField></div>
          <button className={`${bigLine} !w-auto shrink-0`} disabled={busy || !count} data-tables-add>{t('dash.basic.add', { defaultValue: 'Add' })}</button>
        </form>
        {settings.tables.length > 0 && (
          <div ref={gridRef} className="grid grid-cols-3 gap-3">
            {settings.tables.map((tb) => (
              <div key={tb} data-qr-card data-table={tb} className="relative rounded-2xl border notion-border bg-white p-3 text-center">
                <div className="rounded-lg bg-white p-1" data-theme-keep><QRCode value={tableQrUrl(tb)} data-qr-value={tableQrUrl(tb)} size={256} style={{ width: '100%', height: 'auto', maxWidth: 112 }} className="mx-auto" /></div>
                <div className="mt-2 text-sm font-semibold break-words">{tableName(tb)}</div>
                <button type="button" className="mt-1 text-sm text-red-600" disabled={busy} data-table-remove onClick={() => void onSave({ ...settings, tables: settings.tables.filter((x) => x !== tb) })}>{t('dash.page.photoRemove', { defaultValue: 'Remove' })}</button>
              </div>
            ))}
          </div>
        )}
        <EasyMore label={t('dash.easy.moreOptions', { defaultValue: 'More options' })} testId="tables">
          <form className="flex items-end gap-3" onSubmit={(e) => {
            e.preventDefault();
            if (label.trim()) void addTables([label]).then((ok) => { if (ok) setLabel(''); });
          }}>
            <div className="flex-1 min-w-0"><EasyField label={t('dash.menu.named', { defaultValue: 'A table with a name' })}>
              <input id="tables-name" value={label} maxLength={40} onChange={(e) => setLabel(e.target.value)} className={bigInput} placeholder={t('dash.addons.tableLabelPh', { defaultValue: 'e.g. Terrace 1' })} />
            </EasyField></div>
            <button className={`${bigLine} !w-auto shrink-0`} disabled={busy || !label.trim()}>{t('dash.basic.add', { defaultValue: 'Add' })}</button>
          </form>
          {settings.tables.length > 0 && (confirmClear
            ? <EasyAsk testId="tables" busy={busy} title={t('dash.addons.removeAllQ', { defaultValue: 'Remove all tables?' })} text={t('dash.menu.keepWorking', { defaultValue: 'Codes you printed keep working.' })} yes={t('dash.page.photoRemove', { defaultValue: 'Remove' })} no={t('dash.easy.no', { defaultValue: 'No' })}
                onNo={() => setConfirmClear(false)} onYes={() => void onSave({ ...settings, tables: [] }).then(() => setConfirmClear(false))} />
            : <button type="button" className="text-sm font-medium text-red-600" onClick={() => setConfirmClear(true)}>{t('dash.addons.removeAll', { defaultValue: 'Remove all tables' })}</button>)}
        </EasyMore>
      </div>
    </div>
  );
}

// ---- Dialogs -----------------------------------------------------------------------------

export function ItemDialog({ item, categoryId, categories, currency, busy, withDetails, onSave, onMove, onDelete, onClose }: {
  item?: MenuItem; categoryId: string | null; categories: MenuCategory[]; currency: string; busy: boolean;
  /** False while the database doesn't have the item-details columns yet. */
  withDetails: boolean;
  onSave: (input: ItemInput) => Promise<boolean>; onMove?: (dir: -1 | 1) => void; onDelete?: () => void; onClose: () => void;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState(item?.name ?? '');
  const [price, setPrice] = useState(item ? item.price.toFixed(2) : '');
  const [description, setDescription] = useState(item?.description ?? '');
  const [cat, setCat] = useState<string | null>(categoryId);
  const available = item?.available ?? true;
  const [details, setDetails] = useState<ItemDetails>(() => (item ? { diet: item.diet, spice: item.spice, labels: item.labels, allergens: item.allergens } : NO_DETAILS));
  const [confirmDelete, setConfirmDelete] = useState(false);
  const p = parsePrice(price);
  const valid = name.trim().length > 0 && !Number.isNaN(p);
  const priceBad = price.trim() !== '' && Number.isNaN(p);

  return (
    <Dialog title={item ? t('dash.addons.editItem', { defaultValue: 'Edit item' }) : t('dash.addons.newItem', { defaultValue: 'New item' })} onClose={onClose}>
      <form onSubmit={async (e) => {
        e.preventDefault();
        if (!valid || busy) return;
        const ok = await onSave({ name: name.trim().slice(0, 80), price: p, description: description.trim().slice(0, 300) || null, categoryId: cat, available,
          ...(withDetails ? { details } : {}) });
        if (ok) onClose();
      }}>
        <div className="px-5 pb-5 space-y-5">
          <EasyField label={t('dash.addons.itemName', { defaultValue: 'Name' })}>
            <input id="item-name" autoFocus={!item} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} className={bigInput} placeholder={t('dash.addons.itemNamePh', { defaultValue: 'e.g. Cappuccino' })} />
          </EasyField>
          <div>
            <EasyField label={t('dash.menu.price', { currency, defaultValue: 'Price ({{currency}})' })}>
              <input id="item-price" value={price} inputMode="decimal" onChange={(e) => setPrice(e.target.value)} className={bigInput} placeholder="4.50" />
            </EasyField>
            {priceBad && <p className="mt-1.5 text-sm text-red-600">{t('dash.addons.priceInvalid', { defaultValue: 'Enter a price like 4.50' })}</p>}
          </div>
          {categories.length > 0 && (
            <EasyField label={t('dash.addons.itemCat', { defaultValue: 'Category' })}>
              <select id="item-cat" value={cat ?? ''} onChange={(e) => setCat(e.target.value || null)} className={bigInput}>
                <option value="">{t('dash.addons.noCategory', { defaultValue: 'Other items' })}</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </EasyField>
          )}
          <EasyMore label={t('dash.menu.details', { defaultValue: 'Description and allergens' })} testId="item">
            <EasyField label={t('dash.menu.desc', { defaultValue: 'Description' })}>
              <textarea id="item-desc" value={description} maxLength={300} rows={2} onChange={(e) => setDescription(e.target.value)} className={`${bigInput} resize-none`} placeholder={t('dash.addons.itemDescPh', { defaultValue: 'e.g. With oat milk on request' })} />
            </EasyField>
            {withDetails && <ItemDetailsFields value={details} onChange={setDetails} />}
          </EasyMore>
          <button className={bigDark} disabled={busy || !valid} data-item-save>{busy && <Loader2 className="w-5 h-5 animate-spin" />}{t('dash.easy.save', { defaultValue: 'Save' })}</button>
          {onMove && <MoveButtons busy={busy} onMove={onMove} />}
          {onDelete && (confirmDelete
            ? <EasyAsk testId="item" busy={busy} title={t('dash.menu.askItem', { defaultValue: 'Delete this item?' })} yes={t('dash.addons.delete', { defaultValue: 'Delete' })} no={t('dash.easy.no', { defaultValue: 'No' })} onNo={() => setConfirmDelete(false)} onYes={onDelete} />
            : <button type="button" onClick={() => setConfirmDelete(true)} data-item-delete className="w-full text-sm font-medium text-red-600">{t('dash.addons.delete', { defaultValue: 'Delete' })}</button>)}
        </div>
      </form>
    </Dialog>
  );
}

function MoveButtons({ busy, onMove }: { busy: boolean; onMove: (dir: -1 | 1) => void }) {
  const { t } = useTranslation();
  return (
    <div className="grid grid-cols-2 gap-3">
      <button type="button" className={bigLine} disabled={busy} onClick={() => onMove(-1)} data-move="up"><ArrowUp className="w-5 h-5" />{t('dash.addons.up', { defaultValue: 'Move up' })}</button>
      <button type="button" className={bigLine} disabled={busy} onClick={() => onMove(1)} data-move="down"><ArrowDown className="w-5 h-5" />{t('dash.addons.down', { defaultValue: 'Move down' })}</button>
    </div>
  );
}

/** Diet, spice, labels and allergens: small details guests see next to the item. All optional. */
function ItemDetailsFields({ value, onChange }: { value: ItemDetails; onChange: (d: ItemDetails) => void }) {
  const { t } = useTranslation();
  const chip = pillCls;
  const toggle = <T extends string>(list: T[], v: T): T[] => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  return (
    <div className="space-y-5" data-item-details-fields>
      <div>
        <div className="mb-2 text-sm font-semibold">{t('dash.addons.dDiet', { defaultValue: 'Diet' })}</div>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={t('dash.addons.dDiet', { defaultValue: 'Diet' })}>
          <button type="button" role="radio" aria-checked={value.diet === null} className={chip(value.diet === null)} onClick={() => onChange({ ...value, diet: null })}>
            {t('dash.addons.dNone', { defaultValue: 'Not set' })}
          </button>
          {ITEM_DIETS.map((d) => (
            <button key={d} type="button" role="radio" aria-checked={value.diet === d} data-diet-option={d} className={chip(value.diet === d)} onClick={() => onChange({ ...value, diet: d })}>
              <DietMark diet={d} size={13} />{dietName(t, d)}
            </button>
          ))}
        </div>
      </div>
      <div>
        <div className="mb-2 text-sm font-semibold">{t('dash.addons.dSpice', { defaultValue: 'Spice level' })}</div>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={t('dash.addons.dSpice', { defaultValue: 'Spice level' })}>
          {Array.from({ length: MAX_SPICE + 1 }, (_, n) => (
            <button key={n} type="button" role="radio" aria-checked={value.spice === n} data-spice-option={n} className={chip(value.spice === n)} onClick={() => onChange({ ...value, spice: n })}>
              {n > 0 && <span className="inline-flex -space-x-0.5" aria-hidden="true">{Array.from({ length: n }, (_, k) => <Flame key={k} className="w-3 h-3" />)}</span>}
              {spiceName(t, n)}
            </button>
          ))}
        </div>
      </div>
      <div>
        <div className="mb-2 text-sm font-semibold">{t('dash.addons.dLabels', { defaultValue: 'Labels' })}</div>
        <div className="flex flex-wrap gap-1.5">
          {ITEM_LABELS.map((l) => (
            <button key={l} type="button" aria-pressed={value.labels.includes(l)} data-label-option={l} className={chip(value.labels.includes(l))}
              onClick={() => onChange({ ...value, labels: toggle(value.labels, l) })}>{labelName(t, l)}</button>
          ))}
        </div>
      </div>
      <div>
        <div className="mb-2 text-sm font-semibold">{t('dash.addons.dAllergens', { defaultValue: 'Contains (allergens)' })}</div>
        <div className="flex flex-wrap gap-1.5">
          {ALLERGENS.map((a) => (
            <button key={a} type="button" aria-pressed={value.allergens.includes(a)} data-allergen-option={a} className={chip(value.allergens.includes(a))}
              onClick={() => onChange({ ...value, allergens: toggle(value.allergens, a) })}>{allergenName(t, a)}</button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function CategoryDialog({ cat, busy, onSave, onMove, onDelete, onClose }: {
  cat?: MenuCategory; busy: boolean; onSave: (name: string) => Promise<boolean>; onMove?: (dir: -1 | 1) => void; onDelete?: () => void; onClose: () => void;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState(cat?.name ?? '');
  const [asking, setAsking] = useState(false);
  return (
    <Dialog title={cat ? t('dash.addons.renameCat', { defaultValue: 'Rename category' }) : t('dash.addons.newCat', { defaultValue: 'New category' })} onClose={onClose}>
      <form className="px-5 pb-5 space-y-5" onSubmit={async (e) => {
        e.preventDefault();
        if (!name.trim() || busy) return;
        if (await onSave(name.trim().slice(0, 60))) onClose();
      }}>
        <EasyField label={t('dash.addons.catName', { defaultValue: 'Name' })}>
          <input id="cat-name" autoFocus={!cat} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} className={bigInput} placeholder={t('dash.addons.catNamePh', { defaultValue: 'e.g. Drinks' })} />
        </EasyField>
        <button className={bigDark} disabled={busy || !name.trim()} data-cat-save>{busy && <Loader2 className="w-5 h-5 animate-spin" />}{t('dash.easy.save', { defaultValue: 'Save' })}</button>
        {onMove && <MoveButtons busy={busy} onMove={onMove} />}
        {onDelete && (asking
          ? <EasyAsk testId="cat" busy={busy} title={t('dash.menu.askCat', { defaultValue: 'Delete this category?' })} text={t('dash.menu.catStay', { defaultValue: 'Its items stay on your menu.' })} yes={t('dash.addons.delete', { defaultValue: 'Delete' })} no={t('dash.easy.no', { defaultValue: 'No' })} onNo={() => setAsking(false)} onYes={onDelete} />
          : <button type="button" onClick={() => setAsking(true)} data-cat-delete className="w-full text-sm font-medium text-red-600">{t('dash.addons.delete', { defaultValue: 'Delete' })}</button>)}
      </form>
    </Dialog>
  );
}
