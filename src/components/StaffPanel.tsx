import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, KeyRound, Loader2, LogIn, Plus, Stamp, UserRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  listStaff, createStaff, setStaffActive, setStaffPin, deleteStaff, ownerPinIsSet, setOwnerPin,
  listStaffLogins, getStaffSession, clearStaffSession, setStaffSections, STAFF_HIDEABLE_SECTIONS,
  type StaffMember, type StaffLogin,
} from '../services/staff';
import { detectAnomalies, type Flag } from '../services/anomalies';
import { getDailyCap, setDailyCap } from '../services/stampGuard';
import { useToast } from './ToastProvider';
import { BackLink, BigSwitch, EasyAsk, EasyChoice, EasyField, EasyLink, EasyList, EasyTitle, bigDark, bigInput, bigLine } from './easyUi';

// Section key -> the dashboard's own words for that screen.
const SECTION_KEY: Record<string, string> = {
  ORDERS: 'orders', CUSTOMERS: 'customers', DEALS: 'deals', STAFF: 'staff', SHARE: 'businessPage', ADDONS: 'menuOrdering', SETTINGS: 'settings', HELP: 'getHelp',
};
const LIMITS = [1, 2, 3, 5, 0];

type View = 'home' | 'add' | 'owner' | 'limit' | 'checks' | 'log' | { person: string };

/** My team: the people, and one short screen behind each row. */
export function StaffPanel({ title, backLabel, onBack, campaignId, onSwitchStaff }: { title: string; backLabel: string; onBack: () => void; campaignId: string; onSwitchStaff: () => void }) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const [view, setView] = useState<View>('home');
  const [staff, setStaff] = useState<StaffMember[] | null>(null);
  const [logins, setLogins] = useState<StaffLogin[]>([]);
  const [flags, setFlags] = useState<Flag[] | null>(null);
  const [cap, setCap] = useState(1);
  const [ownerSet, setOwnerSet] = useState(false);
  const [name, setName] = useState('');
  const [pin, setPin] = useState('');
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const current = getStaffSession(campaignId);

  const refresh = () => listStaff(campaignId).then(setStaff).catch(() => setStaff((s) => s ?? []));
  useEffect(() => {
    refresh();
    listStaffLogins(campaignId).then(setLogins).catch(() => {});
    detectAnomalies(campaignId).then(setFlags).catch(() => {});
    getDailyCap(campaignId).then(setCap).catch(() => {});
    ownerPinIsSet(campaignId).then(setOwnerSet).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campaignId]);

  const go = (v: View) => { setView(v); setName(''); setPin(''); setAsking(false); };
  /** Runs one change; says so when it failed. */
  const run = async (job: () => Promise<unknown>, done?: () => void) => {
    setBusy(true);
    try { await job(); toast.success(t('dash.easy.saved', { defaultValue: 'Saved' })); done?.(); }
    catch (e) { toast.error(e instanceof Error ? e.message : t('dash.easy.saveError', { defaultValue: 'That didn’t save. Please try again.' })); }
    finally { setBusy(false); }
  };
  const when = (d: Date) => d.toLocaleString(i18n.language, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const pinOk = /^\d{4,8}$/.test(pin);
  const pinField = (label: string) => (
    <EasyField label={label} hint={t('dash.team.pinHint', { defaultValue: '4 to 8 numbers.' })}>
      <input value={pin} inputMode="numeric" autoComplete="off" onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 8))} className={bigInput} data-f="pin" />
    </EasyField>
  );
  const limitLabel = (n: number) => (n === 0 ? t('dash.team.noLimit', { defaultValue: 'No limit' }) : t('dash.team.perDay', { n, defaultValue: '{{n}} a day' }));
  const screen = (heading: string, body: React.ReactNode) => (
    <div className="max-w-xl" data-team>
      <BackLink label={title} onClick={() => go('home')} />
      <EasyTitle>{heading}</EasyTitle>
      <div className="space-y-5">{body}</div>
    </div>
  );

  if (view === 'add') return screen(t('dash.team.add', { defaultValue: 'Add a person' }), (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); run(() => createStaff(campaignId, name.trim(), pin).then(refresh), () => go('home')); }}>
      <EasyField label={t('dash.team.name', { defaultValue: 'Name' })}><input value={name} onChange={(e) => setName(e.target.value)} className={bigInput} data-f="name" /></EasyField>
      {pinField(t('dash.team.pin', { defaultValue: 'Their PIN' }))}
      <button type="submit" disabled={busy || !name.trim() || !pinOk} data-save className={bigDark}>{t('dash.team.addNow', { defaultValue: 'Add' })}</button>
    </form>
  ));

  if (view === 'owner') return screen(t('dash.team.owner', { defaultValue: 'My owner PIN' }), <>
    <p className="text-[15px] leading-snug text-gray-600">{t('dash.team.ownerText', { defaultValue: 'With this PIN, only you can open the dashboard without choosing a name.' })}</p>
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); run(() => setOwnerPin(campaignId, pin), () => { setOwnerSet(true); go('home'); }); }}>
      {pinField(ownerSet ? t('dash.team.newPin', { defaultValue: 'New PIN' }) : t('dash.team.myPin', { defaultValue: 'My PIN' }))}
      <button type="submit" disabled={busy || !pinOk} data-save className={bigDark}>{t('dash.easy.save', { defaultValue: 'Save' })}</button>
    </form>
    {ownerSet && (asking
      ? <EasyAsk testId="owner" busy={busy} title={t('dash.team.askOwner', { defaultValue: 'Remove your owner PIN?' })} text={t('dash.team.askOwnerText', { defaultValue: 'Then anyone can open the dashboard as you.' })}
          yes={t('dash.team.remove', { defaultValue: 'Remove' })} no={t('dash.easy.no', { defaultValue: 'No' })} onNo={() => setAsking(false)}
          onYes={() => run(() => setOwnerPin(campaignId, null), () => { setOwnerSet(false); go('home'); })} />
      : <button type="button" onClick={() => setAsking(true)} className="text-sm font-medium text-red-600">{t('dash.team.removePin', { defaultValue: 'Remove my PIN' })}</button>)}
  </>);

  if (view === 'limit') return screen(t('dash.team.limit', { defaultValue: 'Stamps per customer' }), <>
    <p className="text-[15px] leading-snug text-gray-600">{t('dash.team.limitText', { defaultValue: 'So nobody fills a card in one day. Your team can still give more, with a reason.' })}</p>
    <EasyChoice testId="limit" value={String(cap)} options={[...new Set([...LIMITS, cap])].map((n) => ({ id: String(n), label: limitLabel(n) }))}
      onChange={(v) => { const before = cap; setCap(Number(v)); run(() => setDailyCap(campaignId, Number(v)).catch((e) => { setCap(before); throw e; })); }} />
  </>);

  if (view === 'checks') return screen(t('dash.team.checks', { defaultValue: 'Anything unusual?' }), flags?.length ? (
    <EasyList>
      {flags.map((f) => (
        <div key={f.id} className="px-4 py-3">
          <p className="text-[15px] font-medium leading-snug">{f.title}</p>
          <p className="mt-0.5 text-sm text-gray-600">{f.staffName} · {when(f.at)}</p>
        </div>
      ))}
    </EasyList>
  ) : <p className="text-[15px] text-gray-600">{t('dash.team.fine', { defaultValue: 'Everything looks normal in the last 7 days.' })}</p>);

  if (view === 'log') return screen(t('dash.team.log', { defaultValue: 'Who signed in when' }), logins.length ? (
    <EasyList>
      {logins.map((l) => <div key={l.id} className="flex flex-wrap justify-between gap-x-4 px-4 py-3 text-[15px]"><span className="font-medium">{l.staffName}</span><span className="text-gray-600">{when(l.at)}</span></div>)}
    </EasyList>
  ) : <p className="text-[15px] text-gray-600">{t('dash.team.noLog', { defaultValue: 'Nobody has signed in yet.' })}</p>);

  const person = typeof view === 'object' ? staff?.find((s) => s.id === view.person) : undefined;
  if (person) return screen(person.name, <>
    <EasyList>
      <div className="flex items-center justify-between gap-4 px-4 py-3">
        <span className="text-[15px] font-medium">{t('dash.team.canWork', { defaultValue: 'Can sign in' })}</span>
        <BigSwitch on={person.active} disabled={busy} label={t('dash.team.canWork', { defaultValue: 'Can sign in' })} testId="active" onChange={() => run(() => setStaffActive(person.id, !person.active).then(refresh))} />
      </div>
    </EasyList>
    <form className="flex items-end gap-3" onSubmit={(e) => { e.preventDefault(); run(() => setStaffPin(person.id, pin), () => setPin('')); }}>
      <div className="flex-1 min-w-0">
        <EasyField label={t('dash.team.newPin', { defaultValue: 'New PIN' })}>
          <input value={pin} inputMode="numeric" autoComplete="off" placeholder={t('dash.team.pinHint', { defaultValue: '4 to 8 numbers.' })} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 8))} className={bigInput} data-f="pin" />
        </EasyField>
      </div>
      <button type="submit" disabled={busy || !pinOk} className={`${bigLine} !w-auto shrink-0`}>{t('dash.easy.save', { defaultValue: 'Save' })}</button>
    </form>
    <div>
      <p className="mb-2 text-sm font-semibold">{t('dash.team.sees', { name: person.name, defaultValue: 'What {{name}} can see' })}</p>
      <EasyList>
        {STAFF_HIDEABLE_SECTIONS.map(({ key, label }) => {
          const on = !person.hiddenSections.includes(key);
          const text = SECTION_KEY[key] ? t(`dash.nav.${SECTION_KEY[key]}`, { defaultValue: label }) : t(`dash.team.see${key}`, { defaultValue: label });
          return (
            <div key={key} className="flex items-center justify-between gap-4 px-4 py-3">
              <span className="text-[15px] font-medium">{text}</span>
              <BigSwitch on={on} disabled={busy} label={text} testId={key}
                onChange={() => run(() => setStaffSections(person.id, on ? [...person.hiddenSections, key] : person.hiddenSections.filter((k) => k !== key)).then(refresh))} />
            </div>
          );
        })}
      </EasyList>
    </div>
    {asking
      ? <EasyAsk testId="person" busy={busy} title={t('dash.team.askRemove', { name: person.name, defaultValue: 'Remove {{name}}?' })} text={t('dash.team.askRemoveText', { defaultValue: 'The stamps they gave stay.' })}
          yes={t('dash.team.remove', { defaultValue: 'Remove' })} no={t('dash.easy.no', { defaultValue: 'No' })} onNo={() => setAsking(false)} onYes={() => run(() => deleteStaff(person.id).then(refresh), () => go('home'))} />
      : <button type="button" onClick={() => setAsking(true)} data-person-remove className="text-sm font-medium text-red-600">{t('dash.team.removeName', { name: person.name, defaultValue: 'Remove {{name}}' })}</button>}
  </>);

  return (
    <div className="max-w-xl" data-team>
      <BackLink label={backLabel} onClick={onBack} />
      <EasyTitle>{title}</EasyTitle>
      <div className="space-y-5">
        {staff === null ? <Loader2 className="w-5 h-5 animate-spin text-gray-400" /> : staff.length === 0
          ? <p className="text-[15px] leading-snug text-gray-600">{t('dash.team.none', { defaultValue: 'Give everyone their own PIN. Then you see who gave which stamp.' })}</p>
          : (
            <EasyList>
              {staff.map((s) => <EasyLink key={s.id} icon={UserRound} tint="#7C3AED" label={s.name} testId="person" onClick={() => go({ person: s.id })}
                badge={!s.active ? <span className="text-sm text-gray-500">{t('dash.team.off', { defaultValue: 'Off' })}</span> : undefined} />)}
            </EasyList>
          )}
        <button type="button" onClick={() => go('add')} data-person-add className={bigDark}><Plus className="w-5 h-5" />{t('dash.team.add', { defaultValue: 'Add a person' })}</button>
        <EasyList>
          <EasyLink icon={LogIn} tint="#0EA5E9" testId="till" onClick={() => { clearStaffSession(); onSwitchStaff(); }}
            label={current ? t('dash.team.atTill', { name: current.name, defaultValue: '{{name}} is working now' }) : t('dash.team.signIn', { defaultValue: 'Sign someone in' })}
            text={current ? t('dash.team.change', { defaultValue: 'Change' }) : undefined} />
          <EasyLink icon={KeyRound} tint="#CA8A04" testId="owner" label={t('dash.team.owner', { defaultValue: 'My owner PIN' })} text={ownerSet ? undefined : t('dash.team.notSet', { defaultValue: 'Not set yet' })} onClick={() => go('owner')} />
          <EasyLink icon={Stamp} tint="#16A34A" testId="limit" label={t('dash.team.limit', { defaultValue: 'Stamps per customer' })} text={limitLabel(cap)} onClick={() => go('limit')} />
          <EasyLink icon={flags?.length ? AlertTriangle : CheckCircle2} tint={flags?.length ? '#DC2626' : '#16A34A'} testId="checks" label={t('dash.team.checks', { defaultValue: 'Anything unusual?' })}
            text={flags ? (flags.length ? t('dash.team.toCheck', { n: flags.length, defaultValue: '{{n}} to look at' }) : t('dash.team.allFine', { defaultValue: 'All normal' })) : undefined} onClick={() => go('checks')} />
          <EasyLink icon={Clock} tint="#475569" testId="log" label={t('dash.team.log', { defaultValue: 'Who signed in when' })} onClick={() => go('log')} />
        </EasyList>
      </div>
    </div>
  );
}
