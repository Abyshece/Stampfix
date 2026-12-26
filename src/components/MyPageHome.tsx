import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Camera, Check, ChevronRight, Eye, Loader2, Lock, Palette, Plus, Stamp, Store, X } from 'lucide-react';
import type { FeatureInfo, PageFeature } from '../lib/pageFeatures';
import { Dialog } from './addonsUi';
import { BackLink, BigSwitch, Chip, EasyLink, EasyList, EasyTitle, bigDark, bigLine } from './easyUi';

export interface FeatureState extends FeatureInfo { name: string; on: boolean; locked: boolean }

/** My page: what customers get from it, each with a switch. Tap a name to change it. */
export function MyPageList({ items, busy, canEdit, unread, pageOn, pageBusy, onTogglePage, onToggle, onOpen, onAdd, onOnlyCard, onSee, onLook, onBasics }: {
  items: FeatureState[]; busy: string | null; canEdit: boolean; unread: number;
  /** null: an older database without the switch. */
  pageOn: boolean | null; pageBusy: boolean; onTogglePage: () => void;
  onToggle: (key: PageFeature, on: boolean) => void; onOpen: (key: PageFeature) => void;
  onAdd: (() => void) | null; onOnlyCard: () => void; onSee: () => void; onLook: (() => void) | null; onBasics: () => void;
}) {
  const { t } = useTranslation();
  // Turned off just now: stays in the list, so it can be turned on again right away.
  const [kept, setKept] = useState<string[]>([]);
  const [askCard, setAskCard] = useState(false);
  const shown = items.filter((f) => f.on || kept.includes(f.key));
  const flip = (f: FeatureState, on: boolean) => {
    if (!on) setKept((k) => [...k, f.key]);
    onToggle(f.key, on);
  };
  const card = items.find((f) => f.key === 'card');
  const pageRow = pageOn !== null && (
    <div className="flex items-center gap-3.5 px-4 py-3.5" data-page-status={pageOn ? 'on' : 'off'}>
      <Chip icon={Store} tint="#15803D" off={!pageOn} />
      <span className="flex-1 min-w-0">
        <span className="block text-[17px] font-semibold leading-snug">{pageOn ? t('dash.easy.pageOn', { defaultValue: 'My page is on' }) : t('dash.easy.pageOff', { defaultValue: 'My page is off' })}</span>
        {!pageOn && <span className="block text-[15px] leading-snug text-gray-600 mt-0.5">{t('dash.easy.pageOffHint', { defaultValue: 'Customers who scan your QR code only see the sign-up for your stamp card.' })}</span>}
      </span>
      {pageBusy ? <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
        : <BigSwitch on={pageOn} disabled={!canEdit} onChange={onTogglePage} testId="page" label={t('dash.page.switchAria', { defaultValue: 'Show my Business page to guests' })} />}
    </div>
  );
  return (
    <div data-my-page>
      <EasyTitle>{t('dash.easy.myPage', { defaultValue: 'My page' })}</EasyTitle>
      {pageOn === false && <div className="mb-4 rounded-[20px] border-2 border-amber-300 bg-amber-50">{pageRow}</div>}
      <EasyList>
        {shown.map((f) => {
          const label = <span className={`text-[17px] font-semibold leading-snug ${f.on ? '' : 'text-gray-500'}`}>{f.name}</span>;
          return (
            <div key={f.key} className="flex items-center gap-3 pr-4" data-feature={f.key} data-on={f.on ? '1' : '0'}>
              {f.key === 'game' ? <span className="flex-1 min-w-0 flex items-center gap-3.5 pl-4 py-3.5"><Chip icon={f.icon} tint={f.tint} off={!f.on} />{label}</span> : (
                <button type="button" onClick={() => onOpen(f.key)} className="flex-1 min-w-0 flex items-center gap-3.5 pl-4 py-3.5 text-left" data-feature-open={f.key}>
                  <Chip icon={f.icon} tint={f.tint} off={!f.on} />
                  <span className="min-w-0 flex flex-wrap items-center gap-x-1.5 gap-y-1">
                    {label}<ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
                    {f.key === 'feedback' && unread > 0 && (
                      <span className="rounded-full bg-amber-500 text-white text-[13px] font-bold px-2 py-0.5 whitespace-nowrap" data-feedback-badge>{t('dash.easy.nNew', { n: unread, defaultValue: '{{n}} new' })}</span>
                    )}
                  </span>
                </button>
              )}
              {busy === f.key ? <span className="w-14 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-gray-400" /></span>
                : <BigSwitch on={f.on} disabled={!canEdit} label={f.name} testId={f.key} onChange={() => (f.key === 'card' && f.on ? setAskCard(true) : flip(f, !f.on))} />}
            </div>
          );
        })}
      </EasyList>
      <div className="mt-3 space-y-3">
        {onAdd && canEdit && (
          <button type="button" onClick={onAdd} data-add-something
            className="w-full flex items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#9DB2EE] min-h-[56px] px-4 text-[17px] font-semibold text-[#2F5BD8] hover:bg-blue-50/50 transition">
            <Plus className="w-5 h-5" />{t('dash.easy.add', { defaultValue: 'Add something' })}
          </button>
        )}
        <button type="button" onClick={onSee} data-open-page className={bigLine}><Eye className="w-5 h-5" />{t('dash.easy.seePage', { defaultValue: 'See my page' })}</button>
        {/* For a shop that only wants the stamp card: the rest goes off in one tap (and can be turned on again). */}
        {canEdit && card && items.some((f) => f.on && f.key !== 'card') && (
          <button type="button" disabled={!!busy} data-only-card onClick={() => { setKept((k) => [...k, ...items.filter((f) => f.on).map((f) => f.key)]); onOnlyCard(); }}
            className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] text-[15px] font-semibold text-gray-600 hover:text-[#37352F]">
            {busy === 'only' ? <Loader2 className="w-5 h-5 animate-spin" /> : <Stamp className="w-5 h-5" />}{t('dash.easy.onlyCard', { defaultValue: 'Show only the stamp card' })}
          </button>
        )}
      </div>
      <h2 className="text-[17px] font-bold mt-8 mb-2.5">{t('dash.easy.howItLooks', { defaultValue: 'How it looks' })}</h2>
      <EasyList>
        <EasyLink icon={Camera} tint="#0F766E" label={t('dash.easy.basics', { defaultValue: 'Name, photo and text' })} onClick={onBasics} testId="basics" />
        {onLook && <EasyLink icon={Palette} tint="#B45309" label={t('dash.easy.look', { defaultValue: 'Colours and design' })} onClick={onLook} testId="look" />}
        {pageOn && pageRow}
      </EasyList>

      {askCard && card && (
        <Dialog title={t('dash.easy.cardOffTitle', { defaultValue: 'Turn off the stamp card?' })} onClose={() => setAskCard(false)}>
          <div className="px-5 pb-5" data-card-off-sheet>
            <ul className="space-y-3 text-[17px] leading-snug">
              {([[X, 'text-red-600', t('dash.easy.cardOff1', { defaultValue: 'New customers can’t get a card.' })],
                [Check, 'text-green-700', t('dash.easy.cardOff2', { defaultValue: 'Customers who have a card keep it. You can still give them stamps.' })],
                [Check, 'text-green-700', t('dash.easy.cardOff3', { defaultValue: 'Nothing is deleted. You can turn it on again any time.' })]] as const).map(([Icon, cls, text]) => (
                <li key={text} className="flex gap-3"><Icon className={`w-[22px] h-[22px] shrink-0 mt-px ${cls}`} strokeWidth={2.6} />{text}</li>
              ))}
            </ul>
            <div className="mt-6 space-y-2.5">
              <button type="button" className={bigDark} data-card-off-yes onClick={() => { setAskCard(false); flip(card, false); }}>{t('dash.easy.turnOff', { defaultValue: 'Turn off' })}</button>
              <button type="button" className={bigLine} onClick={() => setAskCard(false)}>{t('dash.easy.keepOn', { defaultValue: 'Keep it on' })}</button>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}

/** Add something: a picture for each thing the page doesn't have yet. */
export function AddSomething({ items, busy, onPick, onBack }: { items: FeatureState[]; busy: string | null; onPick: (f: FeatureState) => void; onBack: () => void }) {
  const { t } = useTranslation();
  return (
    <div data-add-page>
      <BackLink label={t('dash.easy.myPage', { defaultValue: 'My page' })} onClick={onBack} />
      <EasyTitle>{t('dash.easy.add', { defaultValue: 'Add something' })}</EasyTitle>
      {items.length === 0 ? <p className="text-[17px] text-gray-600">{t('dash.easy.addNone', { defaultValue: 'Your page has everything already.' })}</p> : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-3">
          {items.map((f) => (
            <button key={f.key} type="button" disabled={!!busy} onClick={() => onPick(f)} data-add={f.key}
              className="relative rounded-[20px] border-2 border-[#E3E2DF] bg-white min-h-[148px] px-3 py-5 flex flex-col items-center justify-center gap-3 text-[17px] leading-snug font-semibold text-center hover:border-[#37352F] transition">
              {busy === f.key ? <Loader2 className="w-11 h-11 p-2.5 animate-spin text-gray-400" /> : <Chip icon={f.icon} tint={f.tint} />}
              {f.name}
              {f.locked && <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold px-2 py-0.5"><Lock className="w-3 h-3" />Pro</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
