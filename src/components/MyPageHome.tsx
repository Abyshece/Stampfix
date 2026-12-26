import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Camera, Check, ChevronRight, Eye, Loader2, Palette, Stamp, Store, X } from 'lucide-react';
import type { FeatureInfo, PageFeature } from '../lib/pageFeatures';
import { Dialog } from './addonsUi';
import { BackLink, BigSwitch, Chip, EasyLink, EasyList, EasyTitle, bigDark, bigLine } from './easyUi';

export interface FeatureState extends FeatureInfo { name: string; on: boolean; locked: boolean; loading: boolean }

/** My page: everything it can show, each with a switch. Nothing leaves the list when it is off. Tap a name to change it. */
export function MyPageList({ items, busy, canEdit, unread, pageOn, pageBusy, onTogglePage, onToggle, onOpen, onOnlyCard, onSee, onLook, onBasics }: {
  items: FeatureState[]; busy: string[]; canEdit: boolean; unread: number;
  /** null: an older database without the switch. */
  pageOn: boolean | null; pageBusy: boolean; onTogglePage: () => void;
  onToggle: (f: FeatureState, on: boolean) => void; onOpen: (key: PageFeature) => void;
  onOnlyCard: () => void; onSee: () => void; onLook: (() => void) | null; onBasics: () => void;
}) {
  const { t } = useTranslation();
  const [ask, setAsk] = useState<'card' | 'only' | null>(null);
  const others = items.filter((f) => f.on && f.key !== 'card');
  const card = items.find((f) => f.key === 'card');
  const pageRow = pageOn !== null && (
    <div className="flex items-center gap-3.5 px-4 py-3.5" data-page-status={pageOn ? 'on' : 'off'}>
      <Chip icon={Store} tint="#15803D" off={!pageOn} />
      <span className="flex-1 min-w-0">
        <span className="block text-[15px] font-medium leading-snug">{pageOn ? t('dash.easy.pageOn', { defaultValue: 'My page is on' }) : t('dash.easy.pageOff', { defaultValue: 'My page is off' })}</span>
        {!pageOn && <span className="block text-sm leading-snug text-gray-600 mt-0.5">{t('dash.easy.pageOffHint', { defaultValue: 'Customers who scan your QR code only see the sign-up for your stamp card.' })}</span>}
      </span>
      {pageBusy ? <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
        : <BigSwitch on={pageOn} disabled={!canEdit} onChange={onTogglePage} testId="page" label={t('dash.page.switchAria', { defaultValue: 'Show my Business page to guests' })} />}
    </div>
  );
  return (
    <div data-my-page>
      <EasyTitle>{t('dash.easy.myPage', { defaultValue: 'My page' })}</EasyTitle>
      {pageOn === false && <div className="mb-4 rounded-2xl border border-amber-300 bg-amber-50">{pageRow}</div>}
      <EasyList>
        {items.map((f) => {
          const label = <span className={`text-[15px] font-medium leading-snug ${f.on ? '' : 'text-gray-500'}`}>{f.name}</span>;
          return (
            <div key={f.key} className="flex items-center gap-3 pr-4" data-feature={f.key} data-on={f.on ? '1' : '0'}>
              {f.key === 'game' ? <span className="flex-1 min-w-0 flex items-center gap-3.5 pl-4 py-3.5"><Chip icon={f.icon} tint={f.tint} off={!f.on} />{label}</span> : (
                <button type="button" onClick={() => onOpen(f.key)} className="flex-1 min-w-0 flex items-center gap-3.5 pl-4 py-3.5 text-left" data-feature-open={f.key}>
                  <Chip icon={f.icon} tint={f.tint} off={!f.on} />
                  <span className="min-w-0 flex flex-wrap items-center gap-x-1.5 gap-y-1">
                    {label}<ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
                    {f.locked && <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-900 text-xs font-bold px-2 py-0.5">Pro</span>}
                    {f.key === 'feedback' && unread > 0 && (
                      <span className="rounded-full bg-amber-500 text-white text-[13px] font-bold px-2 py-0.5 whitespace-nowrap" data-feedback-badge>{t('dash.easy.nNew', { n: unread, defaultValue: '{{n}} new' })}</span>
                    )}
                  </span>
                </button>
              )}
              {busy.includes(f.key) || f.loading ? <span className="w-14 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-gray-400" /></span>
                : <BigSwitch on={f.on} disabled={!canEdit} label={f.name} testId={f.key} onChange={() => (f.key === 'card' && f.on ? setAsk('card') : onToggle(f, !f.on))} />}
            </div>
          );
        })}
      </EasyList>
      <div className="mt-3 space-y-3">
        <button type="button" onClick={onSee} data-open-page className={bigLine}><Eye className="w-5 h-5" />{t('dash.easy.seePage', { defaultValue: 'See my page' })}</button>
        {/* For a shop that only wants the stamp card: the rest goes off in one tap (and can be turned on again). */}
        {canEdit && card && others.length > 0 && (
          <button type="button" disabled={busy.length > 0} data-only-card onClick={() => setAsk('only')}
            className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] text-sm font-semibold text-gray-600 hover:text-[#37352F]">
            {busy.includes('only') ? <Loader2 className="w-5 h-5 animate-spin" /> : <Stamp className="w-5 h-5" />}{t('dash.easy.onlyCard', { defaultValue: 'Show only the stamp card' })}
          </button>
        )}
      </div>
      <h2 className="text-[15px] font-semibold mt-8 mb-2.5">{t('dash.easy.howItLooks', { defaultValue: 'How it looks' })}</h2>
      <EasyList>
        <EasyLink icon={Camera} tint="#0F766E" label={t('dash.easy.basics', { defaultValue: 'Name, photo and text' })} onClick={onBasics} testId="basics" />
        {onLook && <EasyLink icon={Palette} tint="#B45309" label={t('dash.easy.look', { defaultValue: 'Colours and design' })} onClick={onLook} testId="look" />}
        {pageOn && pageRow}
      </EasyList>

      {ask === 'only' && (
        <Dialog title={t('dash.easy.onlyTitle', { defaultValue: 'Show only the stamp card?' })} onClose={() => setAsk(null)}>
          <div className="px-5 pb-5" data-only-card-sheet>
            <p className="text-[15px] leading-snug">{t('dash.easy.onlyOff', { list: others.map((f) => f.name).join(', '), defaultValue: 'This turns off: {{list}}.' })}</p>
            <p className="mt-2 text-[15px] leading-snug text-gray-600">{t('dash.easy.onlySafe', { defaultValue: 'Nothing is deleted. You can turn everything on again any time.' })}</p>
            <div className="mt-6 space-y-2.5">
              <button type="button" className={bigDark} data-only-card-yes onClick={() => { setAsk(null); onOnlyCard(); }}>{t('dash.easy.onlyYes', { defaultValue: 'Only the stamp card' })}</button>
              <button type="button" className={bigLine} onClick={() => setAsk(null)}>{t('dash.easy.onlyNo', { defaultValue: 'Leave it as it is' })}</button>
            </div>
          </div>
        </Dialog>
      )}
      {ask === 'card' && card && (
        <Dialog title={t('dash.easy.cardOffTitle', { defaultValue: 'Turn off the stamp card?' })} onClose={() => setAsk(null)}>
          <div className="px-5 pb-5" data-card-off-sheet>
            <ul className="space-y-3 text-[15px] leading-snug">
              {([[X, 'text-red-600', t('dash.easy.cardOff1', { defaultValue: 'New customers can’t get a card.' })],
                [Check, 'text-green-700', t('dash.easy.cardOff2', { defaultValue: 'Customers who have a card keep it. You can still give them stamps.' })],
                [Check, 'text-green-700', t('dash.easy.cardOff3', { defaultValue: 'Nothing is deleted. You can turn it on again any time.' })]] as const).map(([Icon, cls, text]) => (
                <li key={text} className="flex gap-3"><Icon className={`w-[22px] h-[22px] shrink-0 mt-px ${cls}`} strokeWidth={2.6} />{text}</li>
              ))}
            </ul>
            <div className="mt-6 space-y-2.5">
              <button type="button" className={bigDark} data-card-off-yes onClick={() => { setAsk(null); onToggle(card, false); }}>{t('dash.easy.turnOff', { defaultValue: 'Turn off' })}</button>
              <button type="button" className={bigLine} onClick={() => setAsk(null)}>{t('dash.easy.keepOn', { defaultValue: 'Keep it on' })}</button>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}
