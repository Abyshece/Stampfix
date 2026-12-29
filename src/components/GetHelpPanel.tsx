import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Loader2 } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { submitTicket } from '../services/admin';
import { EasyList, EasyTitle, bigDark, bigInput } from './easyUi';

interface MyTicketRow {
  id: string;
  subject: string;
  status: 'open' | 'in_progress' | 'resolved' | 'dismissed';
  admin_notes: string | null;
  created_at: string;
}

/**
 * "Do it for me": one box to write in. The message lands in the admin panel's
 * B2B Reports; the shop's own messages and our answers are listed below it
 * (row level security shows a shop only its own).
 */
export function GetHelpPanel() {
  const { user } = useAuth();
  const { t, i18n } = useTranslation();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(false);
  const [mine, setMine] = useState<MyTicketRow[]>([]);

  const load = async () => {
    if (!user) return;
    const { data, error: e } = await supabase
      .from('support_tickets')
      .select('id, subject, status, admin_notes, created_at')
      .eq('source_type', 'merchant')
      .eq('merchant_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50);
    if (e) console.error('[get-help] history load failed', e);
    else setMine((data ?? []) as MyTicketRow[]);
  };
  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const send = async () => {
    const body = text.trim();
    if (!user || !body) return;
    setBusy(true); setError(false);
    try {
      // The admin list shows a subject: the message's first words.
      await submitTicket({ sourceType: 'merchant', merchantId: user.id, category: 'other', subject: body.length > 80 ? `${body.slice(0, 80)}…` : body, body });
      setText(''); setSent(true);
      await load();
    } catch { setError(true); } finally { setBusy(false); }
  };

  return (
    <div className="max-w-xl" data-help>
      <EasyTitle>{t('dash.easy.doIt', { defaultValue: 'Do it for me' })}</EasyTitle>
      {sent ? (
        <div className="rounded-2xl border border-green-200 bg-green-50 p-5" data-help-sent>
          <p className="flex items-center gap-2.5 text-[15px] font-semibold"><Check className="w-5 h-5 text-green-700" />{t('dash.ask.sent', { defaultValue: 'We got it' })}</p>
          <p className="mt-1.5 text-sm leading-snug break-words">{t('dash.ask.sentText', { email: user?.email ?? '', defaultValue: 'We answer by email to {{email}}, usually within one working day.' })}</p>
          <button type="button" onClick={() => setSent(false)} className="mt-3 text-sm font-medium underline underline-offset-2">{t('dash.ask.again', { defaultValue: 'Write another message' })}</button>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void send(); }}>
          <label className="block text-sm font-semibold">{t('dash.ask.what', { defaultValue: 'What do you need?' })}
            <textarea value={text} rows={5} onChange={(e) => setText(e.target.value)} data-help-text
              placeholder={t('dash.ask.ph', { defaultValue: 'Please put my menu on my page.' })} className={`${bigInput} mt-1.5 font-normal resize-none`} />
          </label>
          {error && <p className="text-sm text-red-600" role="alert">{t('dash.offer.error', { defaultValue: 'That didn’t work. Please try again.' })}</p>}
          <button type="submit" disabled={busy || !text.trim()} data-help-send className={bigDark}>{busy && <Loader2 className="w-5 h-5 animate-spin" />}{t('dash.ask.send', { defaultValue: 'Send' })}</button>
        </form>
      )}
      {mine.length > 0 && (
        <>
          <h2 className="mt-8 mb-2.5 text-[15px] font-semibold">{t('dash.ask.mine', { defaultValue: 'My messages' })}</h2>
          <EasyList>
            {mine.map((m) => (
              <div key={m.id} className="px-4 py-3" data-help-mine={m.status}>
                <p className="text-[15px] leading-snug break-words">{m.subject}</p>
                <p className="mt-0.5 text-sm text-gray-600">{new Date(m.created_at).toLocaleDateString(i18n.language, { day: 'numeric', month: 'long' })} · {m.status === 'resolved' || m.status === 'dismissed'
                  ? <span className="font-medium text-green-700">{t('dash.ask.done', { defaultValue: 'Done' })}</span> : t('dash.ask.open', { defaultValue: 'We’re on it' })}</p>
                {m.admin_notes && <p className="mt-2 rounded-xl bg-[#F4F5F9] px-3 py-2.5 text-sm leading-snug whitespace-pre-wrap break-words">{m.admin_notes}</p>}
              </div>
            ))}
          </EasyList>
        </>
      )}
    </div>
  );
}
