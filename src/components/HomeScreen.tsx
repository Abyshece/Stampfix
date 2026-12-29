import { useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { ChevronDown, Keyboard, ScanLine, X, type LucideIcon } from 'lucide-react';
import type { ActivityItem } from '../types';
import { QRScanner } from './QRScanner';
import { eventText } from './AllNumbersPanel';

const AVATAR = ['bg-[#637BEC]/[0.18] text-[#373942]', 'sf-lime', 'bg-[#373942] text-white'];
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => [...w][0]).join('').toUpperCase() || '–';

/** Home: one round button to give a stamp. Computers also show who was just here. */
export function HomeScreen({ name, picks, bell, prints, latest, scanning, onScanning, onScan, onStamp }: {
  name: string;
  /** Branch and person on shift. */
  picks: ReactNode; bell: ReactNode;
  /** The small Table QR and Poster buttons. */
  prints: ReactNode;
  /** null: this person may not see it. */
  latest: ActivityItem[] | null;
  scanning: boolean; onScanning: (on: boolean) => void; onScan: (payload: string) => void;
  /** Stamps by typed ID or email; true when it worked. */
  onStamp: (typed: string) => Promise<boolean>;
}) {
  const { t, i18n } = useTranslation();
  const [typed, setTyped] = useState('');
  const field = useRef<HTMLInputElement>(null);
  const stamp = async () => { if (await onStamp(typed)) setTyped(''); };
  return (
    <div className="relative grid lg:grid-cols-[5fr_4fr] gap-x-12 max-md:flex-1 max-md:grid-rows-[auto_1fr_auto]" data-home>
      <div className="absolute right-0 top-0 z-10">{bell}</div>
      <div className="min-w-0 pr-14">
        <h1 className="text-[26px] md:text-[32px] font-serif-display truncate pb-1">{name}</h1>
        <div className="flex flex-wrap gap-x-4">{picks}</div>
      </div>
      <div className="order-3 lg:order-none flex flex-wrap justify-center lg:justify-end lg:items-start gap-2 mt-4 max-md:mb-6 lg:mt-0 lg:pr-14" data-quick-prints>{prints}</div>

      <div className="order-2 lg:order-none flex flex-col items-center justify-center md:justify-start pt-9 md:pt-14">
        <button type="button" onClick={() => onScanning(true)} data-give-stamp style={{ boxShadow: '0 0 0 clamp(14px, 1.6vw, 24px) rgba(99,123,236,.15), 0 26px 44px -14px rgba(99,123,236,.6)' }}
          className="w-[min(62vw,34dvh,300px)] min-w-[180px] aspect-square rounded-full bg-[#637BEC] text-white flex flex-col items-center justify-center gap-[7%] p-[8%] text-center transition touch-manipulation active:scale-[0.97] hover:bg-[#566FE4]">
          <ScanLine className="w-[23%] h-[23%]" strokeWidth={1.8} />
          <span className="text-2xl md:text-[27px] font-serif-display">{t('dash.easy.giveStamp', { defaultValue: 'Give a stamp' })}</span>
        </button>
        <div className="relative w-full max-w-md mt-10 md:mt-14">
          <input ref={field} value={typed} onChange={(e) => setTyped(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void stamp()}
            placeholder={t('dash.scan.manualPlaceholder', { defaultValue: 'Customer ID or email' })} aria-label={t('dash.scan.manualPlaceholder', { defaultValue: 'Customer ID or email' })}
            className="w-full h-[54px] rounded-full border-[1.5px] border-[#E1E3EA] bg-white pl-5 pr-[7.25rem] text-base md:text-[15px] text-[#373942] focus:outline-none focus:border-[#637BEC]" />
          <button type="button" onClick={() => void stamp()} data-stamp-typed
            className="absolute right-1.5 inset-y-1.5 rounded-full px-[18px] text-sm font-semibold whitespace-nowrap bg-[#373942] text-white hover:bg-[#2A2C34] transition active:scale-95">
            {t('dash.scan.stampBtn', { defaultValue: 'Stamp' })}
          </button>
        </div>
      </div>

      {latest && (
        <section className="order-4 lg:order-none hidden md:block min-w-0 pt-12" data-home-latest>
          <h2 className="text-xl font-serif-display mb-2">{t('dash.easy.latest', { defaultValue: 'Latest customers' })}</h2>
          {latest.length === 0 && <p className="py-2 text-sm text-gray-600">{t('dash.easy.quietText', { defaultValue: 'Give a stamp, and your numbers show up here.' })}</p>}
          <ul className="divide-y divide-[#ECEDF2]">
            {latest.slice(0, 7).map((a, i) => (
              <li key={a.id} className="flex items-center gap-3 py-2.5">
                <span className={`w-10 h-10 rounded-full shrink-0 flex items-center justify-center text-[13px] font-semibold ${AVATAR[i % 3]}`} aria-hidden="true">{initials(a.customerName ?? '')}</span>
                <span className="flex-1 min-w-0">
                  <span className="block text-[15px] font-semibold truncate">{a.customerName || '–'}</span>
                  <span className="block text-[13px] text-gray-500">{eventText(t, a)}</span>
                </span>
                <span className="shrink-0 text-[13px] text-gray-500 tabular-nums">
                  {a.timestamp.toDateString() === new Date().toDateString()
                    ? a.timestamp.toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit' })
                    : a.timestamp.toLocaleDateString(i18n.language, { day: 'numeric', month: 'short' })}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* The camera, in the same round shape. It stays on for the next customer. */}
      {scanning && createPortal(
        <div role="dialog" aria-modal="true" aria-labelledby="scan-title" data-scan data-theme-keep className="fixed inset-0 z-[65] bg-[#373942] text-white flex flex-col items-center px-5 py-6 overflow-y-auto">
          <div className="w-full max-w-xl flex items-center justify-between gap-3">
            <h2 id="scan-title" className="text-2xl font-serif-display">{t('dash.scanner.holdUp', { defaultValue: 'Hold up the card' })}</h2>
            <button type="button" onClick={() => onScanning(false)} aria-label={t('dash.scanner.closeScanner', { defaultValue: 'Close scanner' })} data-scan-close
              className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0 transition"><X className="w-5 h-5" /></button>
          </div>
          <div className="my-auto flex flex-col items-center gap-8 py-6">
            <div className="w-[min(82vw,54dvh,440px)] aspect-square rounded-full border-[8px] border-[#B7F535] overflow-hidden">
              <QRScanner round onScan={onScan} onClose={() => onScanning(false)} />
            </div>
            <button type="button" onClick={() => { onScanning(false); setTimeout(() => field.current?.focus(), 0); }} data-scan-type
              className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-full text-[15px] font-semibold hover:bg-white/10 transition">
              <Keyboard className="w-5 h-5" />{t('dash.scanner.typeId', { defaultValue: 'Type customer ID' })}
            </button>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}

/** Branch or person on shift: plain text that opens a list. */
export function HomePick({ icon: Icon, label, value, options, onChange }: {
  icon: LucideIcon; label: string; value: string; options: Array<[id: string, name: string]>; onChange: (id: string) => void;
}) {
  return (
    <label className="relative inline-flex items-center gap-1.5 min-h-[32px] max-w-full text-sm font-medium text-gray-500 hover:text-[#373942]">
      <Icon className="w-4 h-4 shrink-0" />
      <span className="truncate">{(options.find(([id]) => id === value) ?? options[0])[1]}</span>
      <ChevronDown className="w-4 h-4 shrink-0" />
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 w-full opacity-0 cursor-pointer text-base">
        {options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select>
    </label>
  );
}
