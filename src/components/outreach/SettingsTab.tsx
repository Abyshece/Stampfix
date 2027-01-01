import { useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useToast } from '../ToastProvider';
import { Switch } from '../addonsUi';
import { inputCls, btnDark, filterPill } from '../adminUi';
import { saveOutreachSettings, sendGapMinutes, type OutreachSettings } from '../../lib/outreach';
import { errorText } from './common';
import { EmailFormatBar } from './EmailFormatBar';
import { outreachEmail } from '../../../supabase/functions/outreach-send/render';
import { useHiddenDemoPills } from '../../lib/demoPills';

/** The texts India has its own version of, as in_<name>. */
type Tpl = 'subject_tpl' | 'body_tpl' | 'followup_subject_tpl' | 'followup_tpl' | 'footer' | 'ig_tpl';

/** Limits, sending hours and the wording of emails and Instagram messages. */
export function SettingsTab({ settings, readOnly, onSaved }: { settings: OutreachSettings; readOnly: boolean; onSaved: () => void }) {
  const toast = useRef(useToast()).current;
  const [f, setF] = useState<OutreachSettings>(settings);
  const hiddenPills = useHiddenDemoPills();
  const [busy, setBusy] = useState(false);
  const [india, setIndia] = useState(false);
  /** The setting a text field edits: India's own version while India is picked. */
  const own = (k: Tpl) => (india ? `in_${k}` as const : k);
  const text = (k: Tpl) => f[own(k)] ?? '';
  const set = <K extends keyof OutreachSettings>(k: K, v: OutreachSettings[K]) => setF((o) => ({ ...o, [k]: v }));
  const changed = JSON.stringify(f) !== JSON.stringify(settings);
  const save = async () => {
    setBusy(true);
    try {
      const { paused: _p, pause_reason: _r, ...rest } = f;
      await saveOutreachSettings(rest);
      toast.success('Settings saved');
      onSaved();
    } catch (e) {
      const m = String((e as Error)?.message);
      toast.error(/outreach_in_footer_ok/.test(m) ? 'The India footer must keep {email_source}, {stop_link} and the link to stampfix.app/india-privacy.' : /check|violat/i.test(String((e as Error)?.message)) ? 'Some values are out of range (daily limit 1 to 30, end hour after start hour).' : errorText(e));
    } finally {
      setBusy(false);
    }
  };
  const label = 'block text-xs font-medium text-gray-500 mb-1';
  const hours = Array.from({ length: 25 }, (_, h) => h);
  const area = (k: 'ig_tpl' | 'footer', rows: number) => (
    <textarea id={`os-${k}`} rows={rows} value={text(k)} disabled={readOnly} onChange={(e) => set(own(k), e.target.value)} className={`${inputCls} resize-y font-mono text-xs leading-relaxed`} />
  );
  /** An email template with formatting buttons above it and, when it has formatting, how it looks below it. */
  const emailArea = (k: 'body_tpl' | 'followup_tpl', subject: string, rows: number) => {
    const sample = (t: string) => t.replace(/\{business\}/g, 'Maple Grounds Coffee').replace(/\{first_line\}/g, f.default_first_line.replace(/\{business\}/g, 'Maple Grounds Coffee').replace(/\{category\}/g, 'cafés').replace(/\{city\}/g, 'Surrey'))
      .replace(/\{city\}/g, 'Surrey').replace(/\{category\}/g, 'cafés').replace(/\{demo_link\}/g, 'https://stampfix.app/4821');
    const foot = sample(text('footer')).replace(/\{email_source\}/g, 'https://maplegrounds.example/contact').replace(/\{stop_link\}/g, 'https://stampfix.app/stop-emails');
    const html = outreachEmail(`${sample(text(k))}\n\n${foot}`, sample(subject), foot, null, hiddenPills).html;
    return (
      <>
        {!readOnly && <EmailFormatBar targetId={`os-${k}`} />}
        <textarea id={`os-${k}`} rows={rows} value={text(k)} disabled={readOnly} onChange={(e) => set(own(k), e.target.value)}
          className={`${inputCls} resize-y font-mono text-xs leading-relaxed ${readOnly ? '' : 'rounded-t-none'}`} />
        {html && (
          <details className="mt-2" open>
            <summary className="text-xs font-medium text-gray-500 cursor-pointer">How it looks (sample shop)</summary>
            <iframe title="Email preview" sandbox="" srcDoc={html} className="mt-2 w-full h-[420px] rounded-2xl border notion-border bg-white" data-template-preview={k} />
          </details>
        )}
      </>
    );
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <section className="rounded-3xl border notion-border bg-white p-4 sm:p-5 space-y-4">
        <h3 className="text-lg font-serif-display font-semibold text-[#373942]">Sending</h3>
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className={label} htmlFor="os-cap">Emails per day (at most)</label>
            <input id="os-cap" type="number" min={1} max={100} value={f.daily_cap} disabled={readOnly} onChange={(e) => set('daily_cap', Number(e.target.value))} className={inputCls} />
            <p className="text-[11px] text-gray-600 mt-1 font-medium" data-pace-hint>Spread evenly: about one every {sendGapMinutes(f.daily_cap, f.window_start, f.window_end)} minutes during sending hours.</p>
            <p className="text-[11px] text-gray-500 mt-1">Up to 100. Resend’s free plan allows 100 a day in total, the app’s own emails included (sign-ups, card recovery), so leave a little room.</p>
          </div>
          <div>
            <label className={label}>Sending hours (shop’s local time)</label>
            <div className="flex items-center gap-2">
              <select aria-label="From" value={f.window_start} disabled={readOnly} onChange={(e) => set('window_start', Number(e.target.value))} className={inputCls}>
                {hours.slice(0, 24).map((h) => <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>)}
              </select>
              <span className="text-gray-500">to</span>
              <select aria-label="Until" value={f.window_end} disabled={readOnly} onChange={(e) => set('window_end', Number(e.target.value))} className={inputCls}>
                {hours.slice(1).map((h) => <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className={label} htmlFor="os-fu">Follow-up after (days)</label>
            <input id="os-fu" type="number" min={2} max={30} value={f.followup_days} disabled={readOnly} onChange={(e) => set('followup_days', Number(e.target.value))} className={inputCls} />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Switch on={f.weekdays_only} disabled={readOnly} onChange={() => set('weekdays_only', !f.weekdays_only)} label="Weekdays only" />
          <span className="text-sm text-[#373942]">Weekdays only</span>
        </div>
      </section>

      {f.in_body_tpl != null && (
        <section className="rounded-3xl border notion-border bg-white p-4 sm:p-5 space-y-2">
          <h3 className="text-lg font-serif-display font-semibold text-[#373942]">Texts for</h3>
          <div className="flex gap-1.5 flex-wrap" data-texts-for>
            <button type="button" aria-pressed={!india} className={filterPill(!india)} onClick={() => setIndia(false)}>All other countries</button>
            <button type="button" aria-pressed={india} className={filterPill(india)} onClick={() => setIndia(true)}>India</button>
          </div>
          {india && <p className="text-xs text-gray-500">Shops in India get the subjects, emails, footer and Instagram message below. They are only emailed at an address seen on a web page: use “Check websites” under Shops, or add the page when you edit a shop.</p>}
        </section>
      )}

      <section className="rounded-3xl border notion-border bg-white p-4 sm:p-5 space-y-4">
        <h3 className="text-lg font-serif-display font-semibold text-[#373942]">Email</h3>
        <p className="text-xs text-gray-500">Fields: <code>{'{business}'}</code> <code>{'{first_line}'}</code> <code>{'{city}'}</code> <code>{'{category}'}</code> <code>{'{demo_link}'}</code> <code>{'{demo_pills}'}</code>. <code>{'{demo_link}'}</code> is the shop's page from Demo pages; shops without one are skipped. <code>{'{demo_pills}'}</code> (on a line of its own) becomes colourful links to the sample page of each kind of shop (stampfix.app/demo/cafe and so on); that email also gets an HTML version, where a line like <code>[Set up my page](https://stampfix.app/?signup=1)</code> on its own becomes a button. The buttons above each email add bold, italic, underline, links, headings, lists and buttons; any of them also gives the email an HTML version. Otherwise plain text works best: short, one link, no images.</p>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className={label} htmlFor="os-from">Sender name</label>
            <input id="os-from" value={f.from_name} maxLength={60} disabled={readOnly} onChange={(e) => set('from_name', e.target.value)} className={inputCls} />
            <p className="text-[11px] text-gray-500 mt-1">Sent from hello@stampfix.app; replies come back there.</p>
          </div>
          <div>
            <label className={label} htmlFor="os-first">Default first line</label>
            <input id="os-first" value={f.default_first_line} maxLength={300} disabled={readOnly} onChange={(e) => set('default_first_line', e.target.value)} className={inputCls} />
            <p className="text-[11px] text-gray-500 mt-1">Used when a shop has no personal first line.</p>
          </div>
        </div>
        <div>
          <label className={label} htmlFor="os-subj">Subject</label>
          <input id="os-subj" value={text('subject_tpl')} maxLength={150} disabled={readOnly} onChange={(e) => set(own('subject_tpl'), e.target.value)} className={inputCls} />
        </div>
        <div><label className={label} htmlFor="os-body_tpl">First email</label>{emailArea('body_tpl', text('subject_tpl'), 14)}</div>
        <div>
          <label className={label} htmlFor="os-fsubj">Follow-up subject</label>
          <input id="os-fsubj" value={text('followup_subject_tpl')} maxLength={150} disabled={readOnly} onChange={(e) => set(own('followup_subject_tpl'), e.target.value)} className={inputCls} />
        </div>
        <div><label className={label} htmlFor="os-followup_tpl">Follow-up email</label>{emailArea('followup_tpl', text('followup_subject_tpl'), 7)}</div>
        <div>
          <label className={label} htmlFor="os-footer">Footer under every email</label>
          {area('footer', india ? 6 : 3)}
          {india && <p className="text-[11px] text-gray-500 mt-1"><code>{'{email_source}'}</code> is the page the address was found on, <code>{'{stop_link}'}</code> the shop’s own unsubscribe link. India’s data law is the reason for both and for the link to stampfix.app/india-privacy, so the footer can’t be saved without them.</p>}
          <p className="text-[11px] text-gray-500 mt-1">Required by anti-spam laws (Canada’s CASL, the US CAN-SPAM Act): your business name, a postal address you get mail at, and how to opt out.</p>
        </div>
      </section>

      <section className="rounded-3xl border notion-border bg-white p-4 sm:p-5 space-y-4">
        <h3 className="text-lg font-serif-display font-semibold text-[#373942]">Instagram</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className={label} htmlFor="os-iga">Our Instagram name</label>
            <input id="os-iga" value={f.ig_account ?? ''} disabled={readOnly} onChange={(e) => set('ig_account', e.target.value)} className={inputCls} placeholder="stampfix.app" />
          </div>
          <div>
            <label className={label} htmlFor="os-igl">Suggested messages per day</label>
            <input id="os-igl" type="number" min={1} max={100} value={f.ig_daily_limit} disabled={readOnly} onChange={(e) => set('ig_daily_limit', Number(e.target.value))} className={inputCls} />
          </div>
        </div>
        <div><label className={label} htmlFor="os-ig_tpl">Message</label>{area('ig_tpl', 5)}</div>
      </section>

      {!readOnly && (
        <div className="sticky bottom-4 flex justify-end">
          <button type="button" className={`${btnDark} shadow-lg`} disabled={busy || !changed} onClick={() => void save()}>
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}Save settings
          </button>
        </div>
      )}
    </div>
  );
}
