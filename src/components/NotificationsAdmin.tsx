import { useState, useEffect } from 'react';
import { Send, Trash2 } from 'lucide-react';
import { adminListNotifications, adminCreateNotification, adminDeleteNotification, type NotificationRow } from '../lib/db';
import { listMerchants, type MerchantRow } from '../services/admin';

export function NotificationsAdmin() {
  const [items, setItems] = useState<NotificationRow[]>([]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [merchantId, setMerchantId] = useState('');
  const [merchants, setMerchants] = useState<MerchantRow[]>([]);
  const [msgErr, setMsgErr] = useState(false);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const load = () => adminListNotifications().then(setItems).catch(() => {});
  useEffect(() => { load(); listMerchants('', 500).then(setMerchants).catch(() => {}); }, []);

  const send = async () => {
    if (!title.trim() || !body.trim()) return;
    const target = merchantId.trim();
    // Typed a name but never picked it from the list: don't fall back to
    // sending it to every merchant.
    if (!target && search.trim()) {
      setMsgErr(true);
      setMsg('Pick the merchant from the list, or clear the box to send to all merchants.');
      return;
    }
    const targetName = merchants.find((m) => m.id === target)?.business_name;
    setBusy(true); setMsg(null); setMsgErr(false);
    try {
      await adminCreateNotification(title.trim(), body.trim(), target || undefined);
      setTitle(''); setBody(''); setMerchantId(''); setSearch('');
      setMsg(target ? `Sent to ${targetName ?? 'that merchant'}.` : 'Sent to all merchants.');
      load();
    } catch (e) { setMsgErr(true); setMsg(e instanceof Error ? e.message : 'Failed to send'); }
    finally { setBusy(false); }
  };

  const remove = async (id: string) => {
    if (!confirm('Delete this notification for everyone?')) return;
    try { await adminDeleteNotification(id); load(); }
    catch (e) { setMsgErr(true); setMsg(e instanceof Error ? e.message : 'Failed to delete'); }
  };

  const pickMerchant = (m: MerchantRow | null) => {
    if (!m) { setMerchantId(''); setSearch(''); }
    else { setMerchantId(m.id); setSearch(`${m.business_name} (${m.merchant_code})`); }
    setOpen(false);
  };
  const q = search.trim().toLowerCase();
  const filtered = (q
    ? merchants.filter((m) =>
        (m.business_name ?? '').toLowerCase().includes(q) ||
        (m.merchant_code ?? '').toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q))
    : merchants
  ).slice(0, 40);

  const inp = 'w-full bg-white border border-[#E1E3EA] rounded-2xl px-3.5 py-2 text-sm focus:outline-none focus:border-[#373942]';

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-serif-display font-semibold">Notifications</h1>
        <p className="text-sm text-gray-500">Send an announcement to every merchant&rsquo;s dashboard bell.</p>
      </div>

      <div className="rounded-3xl border notion-border bg-white p-4 space-y-3">
        <input className={inp} value={title} maxLength={80} placeholder="Title (e.g. New feature: geo-notifications)" onChange={(e) => setTitle(e.target.value)} />
        <textarea className={inp} rows={4} value={body} maxLength={500} placeholder="Message to merchants…" onChange={(e) => setBody(e.target.value)} />
        <div className="relative">
          <input
            className={inp}
            value={search}
            placeholder="Search a merchant by name or code — leave empty to send to all"
            onChange={(e) => { setSearch(e.target.value); setMerchantId(''); setOpen(true); }}
            onFocus={() => setOpen(true)}
            onBlur={() => setOpen(false)}
          />
          {open && (
            <div className="absolute z-10 mt-1 w-full max-h-56 overflow-y-auto rounded-2xl border notion-border bg-white shadow-lg">
              <button type="button" onMouseDown={() => pickMerchant(null)} className="w-full text-left px-3 py-2 text-sm hover:bg-[#F4F5F9] border-b notion-border">
                All merchants <span className="text-gray-500">(broadcast)</span>
              </button>
              {filtered.map((m) => (
                <button key={m.id} type="button" onMouseDown={() => pickMerchant(m)} className="w-full text-left px-3 py-2 text-sm hover:bg-[#F4F5F9]">
                  {m.business_name} <span className="text-gray-500">({m.merchant_code})</span>
                </button>
              ))}
              {filtered.length === 0 && <div className="px-3 py-2 text-sm text-gray-500">No matches</div>}
            </div>
          )}
        </div>
        <div className="flex items-center gap-3">
          <button onClick={send} disabled={busy} className="inline-flex items-center gap-1.5 bg-[#373942] text-white px-4 py-2 rounded-full text-sm font-medium hover:bg-[#2A2C34] transition disabled:opacity-50">
            <Send className="w-4 h-4" /> {busy ? 'Sending\u2026' : (merchantId.trim() ? 'Send to this merchant' : 'Send to all merchants')}
          </button>
          {msg && <span className={`text-xs ${msgErr ? 'text-red-600' : 'text-green-700'}`}>{msg}</span>}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-[#373942] mb-2">Sent ({items.length})</h3>
        <div className="space-y-2">
          {items.map((n) => (
            <div key={n.id} className="flex items-start gap-3 rounded-2xl border notion-border bg-white px-3 py-2">
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-[#373942]">{n.title}</div>
                <div className="text-xs text-gray-500 whitespace-pre-wrap">{n.body}</div>
                <div className="text-[11px] text-gray-500 mt-1">
                  {new Date(n.created_at).toLocaleString()} · {n.merchant_id
                    ? `To ${merchants.find((m) => m.id === n.merchant_id)?.business_name ?? 'one merchant'}`
                    : 'To all merchants'}
                </div>
              </div>
              <button onClick={() => remove(n.id)} className="text-gray-400 hover:text-red-600 flex-shrink-0" aria-label="Delete"><Trash2 className="w-4 h-4" /></button>
            </div>
          ))}
          {items.length === 0 && <p className="text-sm text-gray-500">None sent yet.</p>}
        </div>
      </div>
    </div>
  );
}
