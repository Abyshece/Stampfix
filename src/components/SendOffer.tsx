import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Check, Clock, ListChecks, Gift, Heart, Loader2, Pencil, Send, Stamp, Target, Zap, type LucideIcon } from 'lucide-react';
import {
  MAX_MESSAGE, createMarketingCampaign, campaignReturns, browserTimeZone, estimateReach, launchMarketingCampaign, listMarketingCampaigns,
  deleteMarketingCampaign, setMarketingCampaignStatus, type MarketingCampaign, type Segment, type TriggerType,
} from '../lib/marketingCampaigns';
import { useToast } from './ToastProvider';
import { BackLink, BigSwitch, Chip, EasyAsk, EasyField, EasyLink, EasyList, EasyTitle, bigDark, bigInput, bigLine } from './easyUi';

// "Send an offer" in three taps: what to say, who gets it, send. Planned and
// sent offers, and the messages that go out by themselves, are one tap away.

interface Offer { key: string; icon: LucideIcon; tint: string; name: string; message: string; who: Segment[] }
const SEGMENTS: Segment[] = ['all', 'active', 'new', 'inactive_14', 'inactive_30', 'inactive_60', 'close', 'reward_ready'];
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** A message that goes to each customer once, by itself, when it fits. */
interface Auto { key: string; icon: LucideIcon; tint: string; trigger: TriggerType; value: number | null; name: string; message: string; when: string }

const two = (n: number) => String(n).padStart(2, '0');
const dayInput = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;

export function SendOffer({ campaignId, onIntroDone, back, onBack }: {
  campaignId: string; onIntroDone: () => void;
  back?: string; onBack: () => void;
}) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const [step, setStep] = useState<'what' | 'who' | 'send' | 'later' | 'sent' | 'list' | 'auto'>('what');
  const [offer, setOffer] = useState<Offer | null>(null);
  const [message, setMessage] = useState('');
  const [who, setWho] = useState<Segment>('all');
  const [reach, setReach] = useState<Partial<Record<Segment, number>>>({});
  const [items, setItems] = useState<MarketingCampaign[]>([]);
  const [returns, setReturns] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [sent, setSent] = useState<number | null>(null);
  const [day, setDay] = useState('');
  const [time, setTime] = useState('10:00');
  /** Planned: when it goes out, for the last screen. */
  const [planned, setPlanned] = useState<Date | null>(null);
  /** The row being asked about: an offer to delete, or an automatic message to switch on. */
  const [asking, setAsking] = useState<string | null>(null);
  const [autoReach, setAutoReach] = useState<number | null>(null);

  const load = useCallback(() => {
    listMarketingCampaigns(campaignId).then(setItems).catch(() => {});
    campaignReturns(campaignId).then(setReturns).catch(() => {});
    SEGMENTS.forEach((segment) => estimateReach({ campaignId, kind: 'manual', segment, locationIds: [] })
      .then((n) => setReach((r) => ({ ...r, [segment]: n }))).catch(() => {}));
  }, [campaignId]);
  useEffect(() => { load(); }, [load]);

  const anyone: Segment[] = ['all', 'active', 'new', 'inactive_30'];
  const offers: Offer[] = [
    { key: 'miss', icon: Heart, tint: '#DB2777', who: ['inactive_14', 'inactive_30', 'inactive_60'],
      name: t('dash.campaigns.intro.exMissName', { defaultValue: 'We miss you' }),
      message: t('dash.campaigns.intro.exMissMsg', { defaultValue: 'We miss you! Pop in this week and collect your next stamp.' }) },
    { key: 'double', icon: Stamp, tint: '#0EA5E9', who: anyone,
      name: t('dash.campaigns.intro.exWeekendName', { defaultValue: 'Double stamps weekend' }),
      message: t('dash.campaigns.intro.exWeekendMsg', { defaultValue: 'This weekend only: double stamps on every visit!' }) },
    { key: 'close', icon: Target, tint: '#D97706', who: ['close'],
      name: t('dash.campaigns.intro.exCloseName', { defaultValue: 'Almost there' }),
      message: t('dash.campaigns.intro.exCloseMsg', { defaultValue: 'You’re just 1 stamp away from your reward. See you soon!' }) },
    { key: 'reward', icon: Gift, tint: '#16A34A', who: ['reward_ready'],
      name: t('dash.campaigns.sugg.rewardName', { defaultValue: 'Your reward is ready' }),
      message: t('dash.campaigns.sugg.rewardMsg', { defaultValue: 'Your reward is ready! Show your card at the counter to claim it.' }) },
    { key: 'own', icon: Pencil, tint: '#7C3AED', who: anyone,
      name: t('dash.offer.own', { defaultValue: 'Write my own' }), message: '' },
  ];
  const whoLabel: Partial<Record<Segment, string>> = {
    all: t('dash.offer.all', { defaultValue: 'Everyone' }),
    active: t('dash.offer.active', { defaultValue: 'Came in the last month' }),
    new: t('dash.offer.new', { defaultValue: 'New this month' }),
    inactive_14: t('dash.offer.gone14', { defaultValue: 'Not here for 2 weeks' }),
    inactive_30: t('dash.offer.gone30', { defaultValue: 'Not here for a month' }),
    inactive_60: t('dash.offer.gone60', { defaultValue: 'Not here for 2 months' }),
    close: t('dash.offer.close', { defaultValue: 'One stamp left' }),
    reward_ready: t('dash.offer.reward', { defaultValue: 'Reward is ready' }),
  };

  // "Almost there" and "Your reward is ready" are only true for some customers, so there is nobody to pick.
  const pick = (o: Offer) => {
    setOffer(o); setMessage(o.message.slice(0, MAX_MESSAGE)); setError(false);
    if (o.who.length === 1) { setWho(o.who[0]); setStep('send'); } else setStep('who');
  };
  const text = message.trim();
  const name = offer?.key === 'own' ? text.slice(0, 40) : offer?.name ?? '';
  const n = reach[who];

  const send = async () => {
    setBusy(true); setError(false);
    try {
      const now = new Date();
      const c = await createMarketingCampaign({ campaignId, kind: 'manual', name, message: text, locationIds: [], segment: who,
        timezone: browserTimeZone(), startsAt: now, endsAt: new Date(now.getTime() + WEEK_MS) });
      // Saved: it goes out within minutes even if this call fails, so never offer to send it again.
      setSent(await launchMarketingCampaign(c.id).catch(() => null));
      setStep('sent'); onIntroDone(); load();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  const when = (d: Date) => d.toLocaleString(i18n.language, { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  const plan = async () => {
    const at = new Date(`${day}T${time}`);
    setBusy(true); setError(false);
    try {
      await createMarketingCampaign({ campaignId, kind: 'manual', name, message: text, locationIds: [], segment: who, timezone: browserTimeZone(), startsAt: at, endsAt: new Date(at.getTime() + WEEK_MS) });
      setPlanned(at); setStep('sent'); onIntroDone(); load();
    } catch { setError(true); } finally { setBusy(false); }
  };
  /** One change to a planned, sent or automatic message; says so when it failed. */
  const change = async (job: () => Promise<unknown>) => {
    setBusy(true);
    try { await job(); setAsking(null); toast.success(t('dash.easy.saved', { defaultValue: 'Saved' })); }
    catch { toast.error(t('dash.easy.saveError', { defaultValue: 'That didn’t save. Please try again.' })); }
    finally { setBusy(false); load(); }
  };
  const toStart = () => { setAsking(null); setStep('what'); };
  const title = t('dash.easy.sendOffer', { defaultValue: 'Send an offer' });

  if (step === 'list') {
    const mine = items.filter((c) => c.kind === 'manual' && c.status !== 'cancelled');
    const waiting = mine.filter((c) => c.status === 'scheduled');
    const done = mine.filter((c) => c.status !== 'scheduled');
    const row = (c: MarketingCampaign) => (
      <div key={c.id} className="px-4 py-3" data-offer-row={c.status}>
        <div className="text-[15px] leading-snug break-words">{c.message}</div>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm text-gray-600">
          <span>{when(new Date(c.startsAt))}{c.status !== 'scheduled' && <> · {t('dash.offer.got', { n: c.sentCount, defaultValue: '{{n}} got it' })}</>}
            {(returns[c.id] ?? 0) > 0 && <span className="text-green-700 font-medium"> · {t('dash.offer.cameBack', { n: returns[c.id], defaultValue: '{{n}} came back' })}</span>}</span>
          <button type="button" onClick={() => setAsking(c.id)} data-offer-delete className="font-medium text-red-600">{c.status === 'scheduled' ? t('dash.offer.stop', { defaultValue: 'Don’t send' }) : t('dash.offer.delete', { defaultValue: 'Delete' })}</button>
        </div>
        {asking === c.id && (
          <div className="mt-3">
            <EasyAsk testId="offer" busy={busy} no={t('dash.easy.no', { defaultValue: 'No' })} onNo={() => setAsking(null)}
              title={c.status === 'scheduled' ? t('dash.offer.askStop', { defaultValue: 'Don’t send this offer?' }) : t('dash.offer.askDelete', { defaultValue: 'Delete it from this list?' })}
              yes={c.status === 'scheduled' ? t('dash.offer.stop', { defaultValue: 'Don’t send' }) : t('dash.offer.delete', { defaultValue: 'Delete' })}
              onYes={() => void change(() => (c.status === 'scheduled' ? setMarketingCampaignStatus(c.id, 'cancelled') : deleteMarketingCampaign(c.id)))} />
          </div>
        )}
      </div>
    );
    return (
      <div className="max-w-xl" data-offer-step="list">
        <BackLink label={title} onClick={toStart} />
        <EasyTitle>{t('dash.offer.mine', { defaultValue: 'My offers' })}</EasyTitle>
        {mine.length === 0 && <p className="text-[15px] text-gray-600">{t('dash.offer.none', { defaultValue: 'You haven’t sent an offer yet.' })}</p>}
        {waiting.length > 0 && <><h2 className="text-[15px] font-semibold mb-2.5">{t('dash.offer.waiting', { defaultValue: 'Waiting to go out' })}</h2><div className="mb-7"><EasyList>{waiting.map(row)}</EasyList></div></>}
        {done.length > 0 && <><h2 className="text-[15px] font-semibold mb-2.5">{t('dash.offer.past', { defaultValue: 'Sent before' })}</h2><EasyList>{done.map(row)}</EasyList></>}
      </div>
    );
  }

  if (step === 'auto') {
    const autos: Auto[] = [
      { key: 'miss', icon: Heart, tint: '#DB2777', trigger: 'inactive', value: 30, name: offers[0].name, message: offers[0].message, when: t('dash.offer.gone30', { defaultValue: 'Not here for a month' }) },
      { key: 'close', icon: Target, tint: '#D97706', trigger: 'stamps_away', value: 1, name: offers[2].name, message: offers[2].message, when: t('dash.offer.close', { defaultValue: 'One stamp left' }) },
      { key: 'reward', icon: Gift, tint: '#16A34A', trigger: 'reward_ready', value: null, name: offers[3].name, message: offers[3].message, when: t('dash.offer.reward', { defaultValue: 'Reward is ready' }) },
    ];
    const running = items.filter((c) => c.kind === 'automation' && (c.status === 'active' || c.status === 'paused'));
    const saved = (a: Auto) => running.filter((c) => c.triggerType === a.trigger).sort((x, y) => Number(y.status === 'active') - Number(x.status === 'active'))[0];
    // Messages set up earlier for another moment keep their own switch.
    const others = running.filter((c) => !autos.some((a) => saved(a)?.id === c.id));
    const rows = [
      ...autos.map((a) => { const c = saved(a); return { ...a, saved: c, message: c?.message ?? a.message }; }),
      ...others.map((c) => ({ key: c.id, icon: Zap, tint: '#475569', trigger: c.triggerType!, value: c.triggerValue, name: c.name, message: c.message, when: c.name, saved: c })),
    ];
    const flip = (r: (typeof rows)[number]) => {
      if (r.saved?.status === 'active') { const id = r.saved.id; void change(() => setMarketingCampaignStatus(id, 'paused')); return; }
      // Switching on reaches everyone it fits today, so say how many first.
      setAsking(r.key); setAutoReach(null);
      estimateReach({ campaignId, kind: 'automation', triggerType: r.trigger, triggerValue: r.value, locationIds: r.saved?.locationIds ?? [] }).then(setAutoReach).catch(() => {});
    };
    const turnOn = (r: (typeof rows)[number]) => change(async () => {
      if (r.saved) { await setMarketingCampaignStatus(r.saved.id, 'active'); return; }
      const c = await createMarketingCampaign({ campaignId, kind: 'automation', name: r.name, message: r.message, locationIds: [], triggerType: r.trigger, triggerValue: r.value, timezone: browserTimeZone(), startsAt: new Date() });
      await launchMarketingCampaign(c.id).catch(() => null); // it goes out within minutes anyway
    });
    return (
      <div className="max-w-xl" data-offer-step="auto">
        <BackLink label={title} onClick={toStart} />
        <EasyTitle>{t('dash.offer.auto', { defaultValue: 'Automatic messages' })}</EasyTitle>
        <p className="-mt-2 mb-5 text-[15px] leading-snug text-gray-600">{t('dash.offer.autoText', { defaultValue: 'Switch one on, and each customer gets it once, at the right moment.' })}</p>
        <EasyList>
          {rows.map((r) => (
            <div key={r.key} className="px-4 py-3" data-auto={r.key}>
              <div className="flex items-start gap-3.5">
                <Chip icon={r.icon} tint={r.tint} off={r.saved?.status !== 'active'} />
                <div className="flex-1 min-w-0">
                  <p className="text-[15px] font-medium leading-snug">{r.when}</p>
                  <p className="mt-0.5 text-sm leading-snug text-gray-600 break-words">{r.message}</p>
                </div>
                <BigSwitch on={r.saved?.status === 'active'} disabled={busy} label={r.when} testId={`auto-${r.key}`} onChange={() => flip(r)} />
              </div>
              {asking === r.key && (
                <div className="mt-3 rounded-2xl bg-[#F4F5F9] px-4 py-3.5" data-ask="auto">
                  <p className="text-[15px] font-semibold">{t('dash.offer.askOn', { defaultValue: 'Switch it on?' })}</p>
                  {autoReach !== null && <p className="mt-1 text-sm text-gray-600">{t('dash.offer.onNow', { n: autoReach, defaultValue: '{{n}} customers get it today.' })}</p>}
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <button type="button" className={bigLine} disabled={busy} onClick={() => setAsking(null)}>{t('dash.easy.no', { defaultValue: 'No' })}</button>
                    <button type="button" className={bigDark} disabled={busy} data-ask-yes onClick={() => void turnOn(r)}>{t('dash.offer.on', { defaultValue: 'Switch on' })}</button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </EasyList>
      </div>
    );
  }

  if (step === 'sent') {
    return (
      <div className="max-w-md py-10 text-center mx-auto md:mx-0" data-offer-step="sent">
        <span className="mx-auto w-16 h-16 rounded-full bg-[#637BEC] text-white flex items-center justify-center"><Check className="w-8 h-8" strokeWidth={3} /></span>
        <h1 className="mt-5 text-2xl font-serif-display font-semibold">
          {planned ? t('dash.offer.plannedFor', { defaultValue: 'Your offer is planned' }) : sent === null ? t('dash.offer.onItsWay', { defaultValue: 'Your offer is on its way' }) : t('dash.offer.sentTo', { n: sent, defaultValue: 'Sent to {{n}} customers' })}
        </h1>
        <p className="mt-2 text-sm text-gray-600">{planned ? when(planned) : t('dash.offer.sentText', { defaultValue: 'It shows on their phone.' })}</p>
        <button type="button" onClick={() => { setPlanned(null); setStep('what'); }} className={`${bigDark} mt-6`} data-offer-done>{t('dash.offer.done', { defaultValue: 'Done' })}</button>
      </div>
    );
  }

  const total = offer?.who.length === 1 && (step === 'send' || step === 'later') ? 2 : 3;
  const at = step === 'what' ? 1 : step === 'who' ? 2 : total;
  const goBack = () => (step === 'later' ? setStep('send') : step === 'send' && total === 3 ? setStep('who') : setStep('what'));

  return (
    <div className="max-w-xl" data-offer-step={step}>
      {step === 'what' ? back && <BackLink label={back} onClick={onBack} /> : <BackLink label={t('dash.tour.back', { defaultValue: 'Back' })} onClick={goBack} />}
      <div className="flex gap-1.5" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i < at ? 'bg-[#637BEC]' : 'bg-[#E1E3EA]'}`} />)}
      </div>
      <p className="mt-2.5 mb-1 text-sm text-gray-600">{t('dash.tour.count', { n: at, total, defaultValue: 'Step {{n}} of {{total}}' })}</p>

      {step === 'what' && (
        <>
          <EasyTitle>{t('dash.offer.what', { defaultValue: 'What do you want to say?' })}</EasyTitle>
          <EasyList>
            {offers.map((o) => (
              <button key={o.key} type="button" onClick={() => pick(o)} data-offer={o.key} className="w-full flex items-center gap-3.5 px-4 py-3 text-left hover:bg-[#F4F5F9] transition">
                <Chip icon={o.icon} tint={o.tint} />
                <span className="flex-1 min-w-0">
                  <span className="block text-[15px] font-medium leading-snug">{o.name}</span>
                  {o.message && <span className="block mt-0.5 text-sm leading-snug text-gray-600">{o.message}</span>}
                </span>
                <ArrowRight className="w-5 h-5 text-gray-400 shrink-0" />
              </button>
            ))}
          </EasyList>
          <div className="mt-6">
            <EasyList>
              <EasyLink icon={Zap} tint="#CA8A04" testId="offer-auto" label={t('dash.offer.auto', { defaultValue: 'Automatic messages' })} onClick={() => setStep('auto')} />
              <EasyLink icon={ListChecks} tint="#475569" testId="offer-list" label={t('dash.offer.mine', { defaultValue: 'My offers' })} onClick={() => setStep('list')} />
            </EasyList>
          </div>
        </>
      )}

      {step === 'who' && (
        <>
          <EasyTitle>{t('dash.offer.who', { defaultValue: 'Who gets it?' })}</EasyTitle>
          <EasyList>
            {offer?.who.map((s) => (
              <button key={s} type="button" disabled={reach[s] === 0} onClick={() => { setWho(s); setStep('send'); }} data-offer-who={s}
                className="w-full flex items-center gap-3 px-4 min-h-[56px] py-3 text-left hover:bg-[#F4F5F9] transition disabled:opacity-50">
                <span className="flex-1 min-w-0 text-[15px] font-medium leading-snug">{whoLabel[s]}</span>
                <span className="text-sm text-gray-600 tabular-nums">{reach[s] ?? ''}</span>
                <ArrowRight className="w-5 h-5 text-gray-400 shrink-0" />
              </button>
            ))}
          </EasyList>
          <p className="mt-3 text-sm leading-snug text-gray-600">{t('dash.offer.whoCan', { defaultValue: 'The number is how many can get it: customers with your card in Apple Wallet who said yes to offers.' })}</p>
        </>
      )}

      {step === 'send' && (
        <>
          <EasyTitle>{t('dash.offer.check', { defaultValue: 'Check and send' })}</EasyTitle>
          <label className="block text-sm font-medium">{t('dash.offer.message', { defaultValue: 'Your message' })}
            <textarea value={message} maxLength={MAX_MESSAGE} rows={3} onChange={(e) => setMessage(e.target.value)} autoFocus={offer?.key === 'own'} data-offer-message
              placeholder={t('dash.offer.placeholder', { defaultValue: 'Today only: free cake with every coffee!' })} className={`${bigInput} mt-1.5 font-normal resize-none`} />
          </label>
          <p className="mt-1 text-right text-xs text-gray-500 tabular-nums">{message.length} / {MAX_MESSAGE}</p>
          <p className="mt-3 mb-5 rounded-2xl bg-[#F4F5F9] px-4 py-3 text-[15px] leading-snug" data-offer-to>
            <span className="font-semibold">{whoLabel[who]}</span>
            {n !== undefined && <> · {n === 0 ? t('dash.offer.nobody', { defaultValue: 'Nobody can get this right now.' }) : t('dash.offer.customers', { n, defaultValue: '{{n}} customers' })}</>}
          </p>
          {error && <p className="mb-3 text-sm text-red-600" role="alert">{t('dash.offer.error', { defaultValue: 'That didn’t work. Please try again.' })}</p>}
          <div className="space-y-2.5">
            <button type="button" onClick={() => void send()} disabled={busy || !text || n === 0} className={bigDark} data-offer-send>
              {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}{t('dash.offer.send', { defaultValue: 'Send now' })}
            </button>
            <button type="button" onClick={() => { setDay(dayInput(new Date(Date.now() + 24 * 60 * 60 * 1000))); setError(false); setStep('later'); }} disabled={busy || !text} className={bigLine} data-offer-later>
              <Clock className="w-5 h-5" />{t('dash.offer.later', { defaultValue: 'Send later' })}
            </button>
          </div>
        </>
      )}

      {step === 'later' && (
        <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); void plan(); }}>
          <EasyTitle>{t('dash.offer.when', { defaultValue: 'When should it go out?' })}</EasyTitle>
          <EasyField label={t('dash.offer.day', { defaultValue: 'Day' })}><input type="date" required min={dayInput(new Date())} value={day} onChange={(e) => setDay(e.target.value)} className={bigInput} data-offer-day /></EasyField>
          <EasyField label={t('dash.offer.time', { defaultValue: 'Time' })}><input type="time" required value={time} onChange={(e) => setTime(e.target.value)} className={bigInput} data-offer-time /></EasyField>
          {error && <p className="text-sm text-red-600" role="alert">{t('dash.offer.error', { defaultValue: 'That didn’t work. Please try again.' })}</p>}
          <button type="submit" disabled={busy || !(new Date(`${day}T${time}`).getTime() > Date.now())} className={bigDark} data-offer-plan>{t('dash.offer.plan', { defaultValue: 'Send it then' })}</button>
        </form>
      )}
    </div>
  );
}
