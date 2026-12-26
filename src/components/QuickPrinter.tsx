import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, ArrowLeft, Check, CheckCircle2, ChevronDown, Copy, ExternalLink, Loader2, ReceiptText, Trash2, X } from 'lucide-react';
import type { Location } from '../types';
import {
  PRINTER_MODELS, addPrinter, isOnline, listPrinters, printTestSlip, printerUrl, removePrinter, updatePrinter,
  type PrinterBrand, type PrinterSettings, type ReceiptPrinter,
} from '../lib/receiptPrinters';

const btnDark = 'inline-flex items-center justify-center gap-1.5 bg-[#37352F] text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-opacity-90 transition disabled:opacity-50';
const btnLight = 'inline-flex items-center justify-center gap-1.5 bg-white border notion-border text-[#37352F] px-3.5 py-2.5 rounded-lg text-sm font-medium hover:bg-[#F7F7F5] transition disabled:opacity-50';
const field = 'w-full border notion-border rounded-lg bg-white px-3 py-2 text-sm text-[#37352F] focus:outline-none focus:ring-2 focus:ring-[#37352F]/10';

/**
 * "Printer" on the scanner page, beside "Table QR" and "Poster": connects a
 * receipt printer so table orders print by themselves. Lists the printers that
 * work, walks through the setup step by step and shows when the printer is
 * connected; afterwards it is where the printer's settings and test slip are.
 */
export function QuickPrinter({ campaignId, orderingEnabled, locations, onOpenMenu, onContact }: {
  campaignId: string;
  orderingEnabled: boolean;
  /** Active branches. */
  locations: Location[];
  /** Opens Business page > Menu (left out for staff who can't see it). */
  onOpenMenu?: () => void;
  onContact: () => void;
}) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const [printers, setPrinters] = useState<ReceiptPrinter[] | null>(null);
  const [setupId, setSetupId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try { setPrinters(await listPrinters(campaignId)); setError(null); }
    catch { setError(t('dash.printer.loadErr', { defaultValue: "Couldn't load your printers. Please check your internet and try again." })); }
  }, [campaignId, t]);

  // While the popup is open, keep looking whether the printer has connected.
  useEffect(() => {
    if (!open) return;
    void load();
    const h = setInterval(() => { if (document.visibilityState === 'visible') void load(); }, 4000);
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', esc);
    return () => { clearInterval(h); window.removeEventListener('keydown', esc); };
  }, [open, load]);

  const run = async (key: string, job: () => Promise<void>) => {
    setBusy(key); setError(null);
    try { await job(); }
    catch { setError(t('dash.printer.actErr', { defaultValue: "That didn't work. Please try again." })); }
    finally { setBusy(null); }
  };

  const start = (brand: PrinterBrand) => run(brand, async () => {
    // An earlier try that never connected is picked up again, with the same link.
    const p = printers?.find((x) => x.brand === brand && !x.lastSeenAt)
      ?? await addPrinter(campaignId, brand, i18n.language?.startsWith('de') ? 'de' : 'en');
    setPrinters((prev) => [...(prev ?? []).filter((x) => x.id !== p.id), p]);
    setSetupId(p.id);
  });

  const connected = (printers ?? []).filter((p) => p.lastSeenAt);
  const setup = printers?.find((p) => p.id === setupId) ?? null;
  const choosing = !setup && (adding || connected.length === 0);
  const back = setup ? () => setSetupId(null) : adding ? () => setAdding(false) : null;

  return (
    <>
      <button type="button" onClick={() => { setSetupId(null); setAdding(false); setOpen(true); }} data-quick-printer
        className="flex-auto md:flex-none inline-flex items-center justify-center gap-1 md:gap-1.5 rounded-md bg-white border notion-border text-[#37352F] px-2 md:px-3 py-2 min-h-[40px] md:min-h-0 text-sm font-semibold shadow-sm hover:bg-[#F7F7F5] transition active:scale-95 touch-manipulation whitespace-nowrap">
        <ReceiptText className="w-4 h-4 shrink-0 max-[359px]:hidden" />{t('dash.printer.button', { defaultValue: 'Printer' })}
      </button>

      {open && (
        <div className="fixed inset-0 z-[70] bg-black/40 flex items-end md:items-center justify-center md:p-4" onClick={() => setOpen(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="quick-printer-title" data-quick-printer-dialog onClick={(e) => e.stopPropagation()}
            className="bg-white w-full md:max-w-xl rounded-t-2xl md:rounded-2xl shadow-xl p-5 md:p-6 space-y-4 max-h-[92vh] overflow-y-auto pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <div className="flex items-start gap-3">
              <div className="flex-1 min-w-0">
                {back && (
                  <button type="button" onClick={back} data-printer-back className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-[#37352F] mb-1">
                    <ArrowLeft className="w-4 h-4" />{t('dash.printer.back', { defaultValue: 'Back' })}
                  </button>
                )}
                <h2 id="quick-printer-title" className="font-serif-display text-xl font-semibold">{setup
                  ? t('dash.printer.setupTitle', { brand: PRINTER_MODELS[setup.brand].name, defaultValue: 'Connect your {{brand}} printer' })
                  : t('dash.printer.title', { defaultValue: 'Print orders on your receipt printer' })}</h2>
                <p className="text-sm text-gray-500 mt-0.5">{setup
                  ? t('dash.printer.setupSub', { defaultValue: 'You do this once, and it takes about 10 minutes. Do the steps in order, on a phone, tablet or computer in your shop.' })
                  : t('dash.printer.sub', { defaultValue: 'When a guest orders at the table, the slip comes out of your printer by itself, a few seconds later. No screen needs to stay open.' })}</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="p-1.5 -m-1 rounded-md text-gray-400 hover:text-[#37352F] hover:bg-[#F7F7F5]" aria-label={t('dash.quickQr.close', { defaultValue: 'Close' })} data-quick-printer-close>
                <X className="w-5 h-5" />
              </button>
            </div>

            {!orderingEnabled && (
              <div className="rounded-xl bg-amber-50 text-amber-900 px-4 py-3 text-sm space-y-1" data-printer-ordering-off>
                <p>{t('dash.printer.orderingOff', { defaultValue: 'Table ordering is switched off, so there are no orders to print yet. You can connect the printer now and switch ordering on later.' })}</p>
                {onOpenMenu && <button type="button" onClick={() => { setOpen(false); onOpenMenu(); }} className="font-medium underline underline-offset-2">{t('dash.orders.openMenu', { defaultValue: 'Open your menu' })}</button>}
              </div>
            )}
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            {printers === null && !error && <div className="py-8 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-gray-400" /></div>}

            {printers !== null && !setup && !choosing && <>
              {connected.map((p) => (
                <PrinterCard key={p.id} printer={p} locations={locations} busy={busy}
                  onTest={() => void run(`test-${p.id}`, () => printTestSlip(p.id))}
                  onChange={(s) => { setPrinters((prev) => prev!.map((x) => (x.id === p.id ? { ...x, ...s } : x))); void run(`save-${p.id}`, () => updatePrinter(p.id, s)); }}
                  onSetup={() => setSetupId(p.id)}
                  onRemove={() => void run(`remove-${p.id}`, async () => { await removePrinter(p.id); await load(); })} />
              ))}
              <button type="button" className={`${btnLight} w-full`} onClick={() => setAdding(true)} data-printer-add>{t('dash.printer.addAnother', { defaultValue: 'Connect another printer' })}</button>
              <GoodToKnow />
            </>}

            {printers !== null && choosing && <Choose busy={busy} onPick={(b) => void start(b)} onContact={() => { setOpen(false); onContact(); }} />}

            {setup && <Setup printer={setup} busy={busy} onTest={() => void run(`test-${setup.id}`, () => printTestSlip(setup.id))}
              onDone={() => { setSetupId(null); setAdding(false); }} onContact={() => { setOpen(false); onContact(); }} />}
          </div>
        </div>
      )}
    </>
  );
}

/** Step one: which printer is it? */
function Choose({ busy, onPick, onContact }: { busy: string | null; onPick: (b: PrinterBrand) => void; onContact: () => void }) {
  const { t } = useTranslation();
  return (
    <>
      <div>
        <h3 className="font-semibold text-[#37352F]">{t('dash.printer.which', { defaultValue: 'Which printer do you have?' })}</h3>
        <p className="text-sm text-gray-500">{t('dash.printer.whichSub', { defaultValue: 'The model name is on the sticker underneath or on the back of the printer.' })}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {(['star', 'epson'] as const).map((b) => (
          <div key={b} className="rounded-xl border notion-border p-4 flex flex-col" data-printer-brand={b}>
            <div className="font-semibold text-[#37352F]">{PRINTER_MODELS[b].name}</div>
            <ul className="mt-2 mb-4 space-y-1 text-sm text-gray-600 flex-1">
              {PRINTER_MODELS[b].models.map((m) => <li key={m} className="flex gap-1.5"><Check className="w-4 h-4 mt-0.5 shrink-0 text-green-600" />{m}</li>)}
            </ul>
            <button type="button" className={btnDark} disabled={busy !== null} onClick={() => onPick(b)} data-printer-pick={b}>
              {busy === b && <Loader2 className="w-4 h-4 animate-spin" />}{t('dash.printer.pick', { brand: PRINTER_MODELS[b].name, defaultValue: 'Connect {{brand}}' })}
            </button>
          </div>
        ))}
      </div>
      <div className="rounded-xl bg-[#F7F7F5] p-4 text-sm text-gray-600 space-y-2">
        <h3 className="font-semibold text-[#37352F]">{t('dash.printer.needTitle', { defaultValue: 'What you need' })}</h3>
        <ul className="list-disc pl-5 space-y-1">
          <li>{t('dash.printer.need1', { defaultValue: 'One of the printers above, with paper in it.' })}</li>
          <li>{t('dash.printer.need2', { defaultValue: 'A network cable from the printer to your internet router. A model with Wi-Fi can use your Wi-Fi instead.' })}</li>
          <li>{t('dash.printer.need3', { defaultValue: 'A phone, tablet or computer on the same internet connection as the printer.' })}</li>
        </ul>
      </div>
      <Fold title={t('dash.printer.otherTitle', { defaultValue: 'My printer isn’t on the list' })}>
        <p>{t('dash.printer.otherBody', { defaultValue: 'Printers that only have USB or Bluetooth, and older models, can’t fetch orders from the internet on their own, so they can’t be connected yet. Not sure about yours? Send us the model name and we’ll check.' })}</p>
        <button type="button" onClick={onContact} className="font-medium text-[#37352F] underline underline-offset-2" data-printer-contact>{t('dash.printer.contact', { defaultValue: 'Ask us' })}</button>
      </Fold>
      <GoodToKnow />
    </>
  );
}

function Setup({ printer, busy, onTest, onDone, onContact }: {
  printer: ReceiptPrinter; busy: string | null; onTest: () => void; onDone: () => void; onContact: () => void;
}) {
  const { t } = useTranslation();
  const [ip, setIp] = useState('');
  const star = printer.brand === 'star';
  const online = isOnline(printer);
  const ipOk = /^\d{1,3}(\.\d{1,3}){3}$/.test(ip.trim()) && ip.trim() !== '0.0.0.0';

  return (
    <>
      <ol className="space-y-5">
        <Step n={1} title={t('dash.printer.s1Title', { defaultValue: 'Connect the printer to your internet' })}>
          <p>{t('dash.printer.s1', { defaultValue: 'Plug in the power cable. Then run a network cable from the printer to a free port on your internet router. Put paper in and switch the printer on.' })}</p>
          <p className="text-gray-500">{t('dash.printer.s1Wifi', { defaultValue: 'Using Wi-Fi? Connect the printer to your Wi-Fi first, as its manual describes.' })}</p>
        </Step>

        <Step n={2} title={t('dash.printer.s2Title', { defaultValue: 'Print the printer’s address' })}>
          <p>{star
            ? t('dash.printer.s2Star', { defaultValue: 'Switch the printer off. Hold down the FEED button, switch the printer on again, and let go when it starts printing. On the paper, look for “IP Address” under “Current IP Parameters Status”.' })
            : t('dash.printer.s2Epson', { defaultValue: 'About a minute after it is connected, the printer usually prints its “IP Address” by itself. If it doesn’t, switch it off, hold down the Feed button, switch it on again, and let go when it starts printing.' })}</p>
          <p>{t('dash.printer.s2Look', { defaultValue: 'It is four numbers with dots, for example 192.168.1.45. If it says 0.0.0.0, the printer has no internet yet: check the cable and print it again.' })}</p>
        </Step>

        <Step n={3} title={t('dash.printer.s3Title', { defaultValue: 'Open the printer’s settings page' })}>
          <p>{t('dash.printer.s3', { defaultValue: 'Type the address from the paper here and tap the button. The printer’s own settings page opens in a new tab.' })}</p>
          <div className="flex flex-col sm:flex-row gap-2">
            <input className={field} value={ip} onChange={(e) => setIp(e.target.value.replace(',', '.'))} inputMode="decimal" placeholder="192.168.1.45"
              aria-label={t('dash.printer.ipLabel', { defaultValue: 'The printer’s IP address' })} data-printer-ip />
            <a href={ipOk ? `http://${ip.trim()}` : undefined} target="_blank" rel="noopener noreferrer" aria-disabled={!ipOk} data-printer-open
              className={`${btnLight} whitespace-nowrap ${ipOk ? '' : 'opacity-50 pointer-events-none'}`}>
              <ExternalLink className="w-4 h-4 shrink-0" />{t('dash.printer.openPage', { defaultValue: 'Open printer page' })}
            </a>
          </div>
          <p className="text-gray-500">{star
            ? t('dash.printer.s3Star', { defaultValue: 'Page doesn’t open? This device must use the same internet connection as the printer, so switch off mobile data.' })
            : t('dash.printer.s3Epson', { defaultValue: 'Your browser may warn that the page isn’t private. That is normal for a printer in your own shop: tap “Advanced” and continue. Page doesn’t open at all? This device must use the same internet connection as the printer, so switch off mobile data.' })}</p>
        </Step>

        <Step n={4} title={t('dash.printer.s4Title', { defaultValue: 'Log in to the printer' })}>
          {star ? <>
            <p>{t('dash.printer.s4Star', { defaultValue: 'Tap “Login” and enter:' })}</p>
            <Values rows={[[t('dash.printer.user', { defaultValue: 'User name' }), 'root'], [t('dash.printer.password', { defaultValue: 'Password' }), 'public']]} />
            <p className="text-gray-500">{t('dash.printer.s4StarHint', { defaultValue: 'The first time, the printer asks you to choose a new password. Write it down. If “public” isn’t accepted, try the serial number from the sticker on the printer.' })}</p>
          </> : <>
            <p>{t('dash.printer.s4Epson', { defaultValue: 'Tap “Advanced Settings” if you see it, then “Administrator Login”. The password is the printer’s serial number, on the sticker underneath or on the back.' })}</p>
            <p className="text-gray-500">{t('dash.printer.s4EpsonHint', { defaultValue: 'If it also asks for a user name, or the serial number isn’t accepted, try “epson” for both.' })}</p>
          </>}
        </Step>

        <Step n={5} title={t('dash.printer.s5Title', { defaultValue: 'Paste your Stampfix link' })}>
          <p>{t('dash.printer.s5Copy', { defaultValue: 'Copy your link here:' })}</p>
          <CopyLink url={printerUrl(printer)} />
          {star ? <>
            <p>{t('dash.printer.s5Star', { defaultValue: 'On the printer’s page, open “CloudPRNT” in the menu and set:' })}</p>
            <Values rows={[['CloudPRNT Service', 'ENABLE'], ['Server URL', t('dash.printer.yourLink', { defaultValue: 'paste your link' })]]} />
            <p>{t('dash.printer.s5StarEnd', { defaultValue: 'Leave everything else as it is and tap “Submit”.' })}</p>
          </> : <>
            <p>{t('dash.printer.s5Epson', { defaultValue: 'On the printer’s page, open “TM-Intelligent”, then “TM-i Settings”. In the window that opens, go to “Services”, then “Server Direct Print”, and set:' })}</p>
            <Values rows={[['Server Direct Print', 'Enable'], ['Server1: URL', t('dash.printer.yourLink', { defaultValue: 'paste your link' })], ['Interval', '5'], ['URL Encode', 'Disable'], ['Server Authentication', 'Disable']]} />
            <p className="text-gray-500">{t('dash.printer.s5EpsonEnd', { defaultValue: 'Leave ID and password empty. Not every model shows all of these. Skip the ones you don’t see.' })}</p>
          </>}
        </Step>

        <Step n={6} title={t('dash.printer.s6Title', { defaultValue: 'Save and restart the printer' })}>
          <p>{star
            ? t('dash.printer.s6Star', { defaultValue: 'Tap “Save”, choose the option that ends with “Restart device”, and tap “Execute”. The printer restarts by itself.' })
            : t('dash.printer.s6Epson', { defaultValue: 'Tap “Apply & Restart”. The printer restarts by itself, which can take up to a minute.' })}</p>
          <p>{t('dash.printer.s6End', { defaultValue: 'Then come back here. When the connection works, a test slip prints by itself.' })}</p>
        </Step>
      </ol>

      <div aria-live="polite" data-printer-status={online ? 'online' : 'waiting'}
        className={`rounded-xl px-4 py-3 text-sm flex gap-2.5 ${online ? 'bg-green-50 text-green-900' : 'bg-[#F7F7F5] text-gray-600'}`}>
        {online ? <CheckCircle2 className="w-5 h-5 shrink-0 text-green-600" /> : <Loader2 className="w-5 h-5 shrink-0 animate-spin text-gray-400" />}
        <div>
          <p className="font-semibold">{online ? t('dash.printer.okTitle', { defaultValue: 'Your printer is connected' }) : t('dash.printer.waitTitle', { defaultValue: 'Waiting for your printer' })}</p>
          <p>{online
            ? t('dash.printer.okBody', { defaultValue: 'The test slip should be out by now. From now on, new table orders print by themselves.' })
            : t('dash.printer.waitBody', { defaultValue: 'This turns green by itself, up to two minutes after the restart. You can close this window; your steps and link stay the same.' })}</p>
        </div>
      </div>
      {online && (
        <div className="grid gap-2 sm:grid-cols-2">
          <button type="button" className={btnDark} onClick={onDone} data-printer-done>{t('dash.printer.done', { defaultValue: 'Done' })}</button>
          <TestButton busy={busy === `test-${printer.id}`} onTest={onTest} />
        </div>
      )}

      <Fold title={t('dash.printer.helpTitle', { defaultValue: 'It doesn’t work. What can I check?' })}>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>{t('dash.printer.help1', { defaultValue: 'Still waiting after two minutes: open the printer’s page again and check that the whole link is there, starting with https://, and that the setting is switched on.' })}</li>
          <li>{t('dash.printer.help2', { defaultValue: 'The settings are gone: they were not saved. Do steps 5 and 6 again.' })}</li>
          <li>{t('dash.printer.help3', { defaultValue: 'The slip is empty: the paper roll is the wrong way round. Turn it over.' })}</li>
          <li>{t('dash.printer.help4', { defaultValue: 'Your printer’s page looks different: menus vary a little between models. Send us a photo and we’ll help.' })}</li>
        </ul>
        <button type="button" onClick={onContact} className="font-medium text-[#37352F] underline underline-offset-2">{t('dash.printer.contact', { defaultValue: 'Ask us' })}</button>
      </Fold>
    </>
  );
}

/** A connected printer: is it working, a test slip, and what the slips look like. */
function PrinterCard({ printer: p, locations, busy, onTest, onChange, onSetup, onRemove }: {
  printer: ReceiptPrinter; locations: Location[]; busy: string | null;
  onTest: () => void; onChange: (s: PrinterSettings) => void; onSetup: () => void; onRemove: () => void;
}) {
  const { t } = useTranslation();
  const [confirm, setConfirm] = useState(false);
  const online = isOnline(p);
  const good = online && p.state === 'ok';
  const set = (patch: Partial<PrinterSettings>) => onChange({ locationId: p.locationId, paper: p.paper, lang: p.lang, showPrices: p.showPrices, copies: p.copies, ...patch });
  const status = !online ? t('dash.printer.offline', { defaultValue: 'Not reachable. Check that it is switched on and connected to the internet.' })
    : p.state === 'paper' ? t('dash.printer.paper', { defaultValue: 'Out of paper. Put in a new roll and waiting orders print.' })
      : p.state === 'cover' ? t('dash.printer.cover', { defaultValue: 'The cover is open. Close it and waiting orders print.' })
        : p.state === 'error' ? t('dash.printer.error', { defaultValue: 'The printer reports a problem. Check the paper and cover, then switch it off and on.' })
          : t('dash.printer.online', { defaultValue: 'Connected. New orders print by themselves.' });

  return (
    <div className="rounded-xl border notion-border p-4 space-y-4" data-printer-card={p.id}>
      <div>
        <div className="font-semibold text-[#37352F]">{t('dash.printer.name', { brand: PRINTER_MODELS[p.brand].name, defaultValue: '{{brand}} printer' })}</div>
        <p className={`text-sm flex gap-1.5 mt-0.5 ${good ? 'text-green-700' : 'text-amber-800'}`} data-printer-state={good ? 'ok' : online ? p.state : 'offline'}>
          {good ? <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" /> : <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />}{status}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-medium text-gray-500 space-y-1">
          <span className="block">{t('dash.printer.paperWidth', { defaultValue: 'Paper width' })}</span>
          <select className={field} value={p.paper} onChange={(e) => set({ paper: Number(e.target.value) as 58 | 80 })} data-printer-paper>
            <option value={80}>{t('dash.printer.paper80', { defaultValue: '80 mm (most printers)' })}</option>
            <option value={58}>{t('dash.printer.paper58', { defaultValue: '58 mm (such as mC-Print2)' })}</option>
          </select>
        </label>
        <label className="text-xs font-medium text-gray-500 space-y-1">
          <span className="block">{t('dash.printer.slips', { defaultValue: 'Slips per order' })}</span>
          <select className={field} value={p.copies} onChange={(e) => set({ copies: Number(e.target.value) })} data-printer-copies>
            <option value={1}>1</option>
            <option value={2}>{t('dash.printer.copies2', { defaultValue: '2 (kitchen and counter)' })}</option>
            <option value={3}>3</option>
          </select>
        </label>
        <label className="text-xs font-medium text-gray-500 space-y-1">
          <span className="block">{t('dash.printer.slipLang', { defaultValue: 'Language on the slip' })}</span>
          <select className={field} value={p.lang} onChange={(e) => set({ lang: e.target.value as 'en' | 'de' })} data-printer-lang>
            <option value="en">English</option>
            <option value="de">Deutsch</option>
          </select>
        </label>
        {locations.length > 1 && (
          <label className="text-xs font-medium text-gray-500 space-y-1">
            <span className="block">{t('dash.printer.branch', { defaultValue: 'Orders from' })}</span>
            <select className={field} value={p.locationId ?? ''} onChange={(e) => set({ locationId: e.target.value || null })} data-printer-location>
              <option value="">{t('dash.printer.allBranches', { defaultValue: 'All branches' })}</option>
              {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </label>
        )}
      </div>
      <label className="flex items-center gap-2.5 text-sm text-[#37352F]">
        <input type="checkbox" className="w-4 h-4 accent-[#37352F]" checked={p.showPrices} onChange={(e) => set({ showPrices: e.target.checked })} data-printer-prices />
        {t('dash.printer.showPrices', { defaultValue: 'Show prices on the slip' })}
      </label>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <TestButton busy={busy === `test-${p.id}`} onTest={onTest} />
        <button type="button" onClick={onSetup} className="text-sm font-medium text-[#37352F] underline underline-offset-2" data-printer-steps>{t('dash.printer.steps', { defaultValue: 'Setup steps' })}</button>
        <button type="button" disabled={busy === `remove-${p.id}`} onClick={() => (confirm ? onRemove() : setConfirm(true))} data-printer-remove
          className="inline-flex items-center gap-1 text-sm font-medium text-red-600 hover:underline disabled:opacity-50">
          <Trash2 className="w-4 h-4 shrink-0" />{confirm ? t('dash.printer.removeSure', { defaultValue: 'Tap again to remove' }) : t('dash.printer.remove', { defaultValue: 'Remove' })}
        </button>
      </div>
    </div>
  );
}

function TestButton({ busy, onTest }: { busy: boolean; onTest: () => void }) {
  const { t } = useTranslation();
  const [sent, setSent] = useState(false);
  useEffect(() => { if (!sent) return; const h = setTimeout(() => setSent(false), 6000); return () => clearTimeout(h); }, [sent]);
  return (
    <button type="button" className={btnLight} disabled={busy} onClick={() => { setSent(true); onTest(); }} data-printer-test>
      {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ReceiptText className="w-4 h-4 shrink-0" />}
      {sent && !busy ? t('dash.printer.testSent', { defaultValue: 'Sent to the printer' }) : t('dash.printer.test', { defaultValue: 'Print a test slip' })}
    </button>
  );
}

function GoodToKnow() {
  const { t } = useTranslation();
  return (
    <Fold title={t('dash.printer.knowTitle', { defaultValue: 'Good to know' })}>
      <ul className="list-disc pl-5 space-y-1.5">
        <li>{t('dash.printer.know1', { defaultValue: 'The slip shows the table, order number, items, the guest’s note and the total. It prints as soon as the guest orders, before you tap “Accept”.' })}</li>
        <li>{t('dash.printer.know2', { defaultValue: 'It is a slip for your kitchen, not a receipt for the guest. Keep using your till for payment.' })}</li>
        <li>{t('dash.printer.know3', { defaultValue: 'If the internet or the paper runs out, orders from the last 2 hours print once it is back. All orders also stay on your Orders page.' })}</li>
        <li>{t('dash.printer.know4', { defaultValue: 'Leave the printer switched on during opening hours.' })}</li>
      </ul>
    </Fold>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3" data-printer-step={n}>
      <span className="w-7 h-7 shrink-0 rounded-full bg-[#37352F] text-white text-sm font-semibold flex items-center justify-center">{n}</span>
      <div className="flex-1 min-w-0 space-y-2 text-sm text-[#37352F]">
        <h3 className="font-semibold text-base leading-7">{title}</h3>
        {children}
      </div>
    </li>
  );
}

/** What to enter where, using the words on the printer's own page. */
function Values({ rows }: { rows: Array<[string, string]> }) {
  return (
    <dl className="rounded-lg border notion-border divide-y divide-gray-100">
      {rows.map(([k, v]) => (
        <div key={k} className="flex flex-wrap justify-between gap-x-4 px-3 py-2"><dt className="text-gray-500">{k}</dt><dd className="font-semibold">{v}</dd></div>
      ))}
    </dl>
  );
}

function CopyLink({ url }: { url: string }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-col sm:flex-row gap-2">
      <input readOnly value={url} onFocus={(e) => e.target.select()} className={`${field} font-mono text-xs bg-[#F7F7F5]`} aria-label={t('dash.printer.linkLabel', { defaultValue: 'Your Stampfix printer link' })} data-printer-link />
      <button type="button" className={`${btnDark} whitespace-nowrap`} data-printer-copy
        onClick={() => { void navigator.clipboard.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2500); }).catch(() => { /* the link can still be selected by hand */ }); }}>
        {copied ? <Check className="w-4 h-4 shrink-0" /> : <Copy className="w-4 h-4 shrink-0" />}{copied ? t('dash.printer.copied', { defaultValue: 'Copied' }) : t('dash.printer.copy', { defaultValue: 'Copy link' })}
      </button>
    </div>
  );
}

function Fold({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="group rounded-xl border notion-border">
      <summary className="flex items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-[#37352F] cursor-pointer list-none [&::-webkit-details-marker]:hidden">
        {title}<ChevronDown className="w-4 h-4 shrink-0 text-gray-400 transition group-open:rotate-180" />
      </summary>
      <div className="px-4 pb-4 text-sm text-gray-600 space-y-2">{children}</div>
    </details>
  );
}
