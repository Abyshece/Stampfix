import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle, Bold, Check, Eye, Italic, Link2, List, ListOrdered, Loader2, MousePointerClick, PenLine, RemoveFormatting, Send, Store, Underline,
} from 'lucide-react';
import { useToast } from './ToastProvider';
import { ConfirmDialog, Dialog } from './addonsUi';
import { btnDark, btnLight, inputCls } from './adminUi';
import { CONSENT_COUNTRIES } from '../lib/outreach';
import { demoUrl } from '../lib/demoPages';
import { demoEmailInfo, editorToHtml, saveDemoEmailTemplate, sendDemoEmail, type DemoEmailInfo } from '../lib/demoEmail';
import { buildDemoEmail, DEMO_EMAIL_TEMPLATES, isSafeHref } from '../../supabase/functions/demo-send-email/render';

// Admin > Demo pages: write and send the shop its demo by email. The text is
// the team's own (a ready-made German and English text to start from), with
// bold, italic, links and lists, the shop's name, the demo's link and a
// button to it. Where the law asks for the shop's consent first, sending
// waits for the admin to confirm it.

const label = 'block text-xs font-medium text-gray-500 mb-1';
const COUNTRIES: Array<[string, string]> = [
  ['DE', 'Germany'], ['AT', 'Austria'], ['CH', 'Switzerland'], ['IT', 'Italy'], ['DK', 'Denmark'], ['PL', 'Poland'],
  ['CA', 'Canada'], ['US', 'United States'], ['GB', 'United Kingdom'], ['IN', 'India'], ['XX', 'Another country'],
];
const STATUS: Record<string, string> = { sending: 'Sending', sent: 'Sent', failed: 'Not sent', bounced: 'Bounced', complained: 'Reported as spam' };
const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const emailOk = (s: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s.trim());
/** Lines go into the editor as <div>s, the way browsers write them: lists then work as expected. */
const toEditor = (html: string) => html.replace(/<p>/g, '<div>').replace(/<\/p>/g, '</div>');

export function DemoEmailDialog({ demoId, onClose, onSent }: { demoId: string; onClose: () => void; onSent: () => void }) {
  const toast = useRef(useToast()).current;
  const [info, setInfo] = useState<DemoEmailInfo | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [to, setTo] = useState('');
  const [country, setCountry] = useState('');
  const [consent, setConsent] = useState(false);
  const [lang, setLang] = useState<'de' | 'en'>('de');
  const [subject, setSubject] = useState('');
  const [html, setHtml] = useState('');
  /** The text the editor was last filled with: anything else means the admin changed it. */
  const [start, setStart] = useState({ subject: '', html: '' });
  const [tab, setTab] = useState<'write' | 'preview'>('write');
  const [busy, setBusy] = useState<'send' | 'test' | 'save' | null>(null);
  const [linkAsk, setLinkAsk] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<null | { what: 'close' } | { what: 'lang'; to: 'de' | 'en' }>(null);
  const editor = useRef<HTMLDivElement>(null);
  const saved = useRef<Range | null>(null);

  const fill = (i: DemoEmailInfo, l: 'de' | 'en') => {
    const t = i.templates[l] ?? { subject: DEMO_EMAIL_TEMPLATES[l].subject, body_html: DEMO_EMAIL_TEMPLATES[l].html };
    setLang(l);
    setSubject(t.subject);
    setStart({ subject: t.subject, html: t.body_html });
    if (editor.current) editor.current.innerHTML = toEditor(t.body_html);
    setHtml(editor.current ? editorToHtml(editor.current) : t.body_html);
  };
  const load = async () => {
    setLoadError(null);
    try {
      const i = await demoEmailInfo(demoId);
      setInfo(i);
      return i;
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : String(e));
      return null;
    }
  };
  useEffect(() => {
    void load().then((i) => {
      if (!i) return;
      setTo(i.lead?.email ?? '');
      const c = (i.lead?.country ?? '').toUpperCase();
      setCountry(c);
      fill(i, i.demo.lang);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demoId]);
  // The editor appears with the info: put the text in once it's there.
  useEffect(() => {
    if (info && editor.current && !editor.current.innerHTML) {
      editor.current.innerHTML = toEditor(start.html);
      setHtml(editorToHtml(editor.current));
    }
  }, [info, start.html, tab]);

  const dirty = subject !== start.subject || (html !== '' && editor.current !== null && html !== editorToHtmlOf(start.html));
  // In India also, unless the address is the one we saw on a web page of the shop.
  const published = info?.lead?.email?.toLowerCase() === to.trim().toLowerCase() && /^https?:/i.test(info?.lead?.email_source ?? '');
  const needsConsent = !country || CONSENT_COUNTRIES.has(country) || (country === 'IN' && !published);
  const options = useMemo(() => (country && !COUNTRIES.some(([c]) => c === country) ? [...COUNTRIES, [country, country] as [string, string]] : COUNTRIES), [country]);
  const preview = useMemo(() => info ? buildDemoEmail({
    subject, html, business: info.demo.business_name, link: demoUrl(info.demo.code), lang, unsubUrl: 'https://stampfix.app/stop-emails', india: country === 'IN',
  }) : null, [info, subject, html, lang, country]);

  const sync = () => { if (editor.current) setHtml(editorToHtml(editor.current)); };
  const run = (cmd: string, value?: string) => {
    editor.current?.focus();
    const at = editor.current ? caretAt(editor.current) : null;
    document.execCommand('defaultParagraphSeparator', false, 'div');
    document.execCommand(cmd, false, value);
    // Chrome puts the cursor at the start of the line after making a list: put it back.
    if (/List$/.test(cmd) && at !== null && editor.current) putCaret(editor.current, at);
    sync();
  };
  const insert = (text: string) => run('insertText', text);
  const rememberSelection = () => {
    const sel = window.getSelection();
    saved.current = sel && sel.rangeCount && editor.current?.contains(sel.anchorNode) ? sel.getRangeAt(0).cloneRange() : null;
  };
  const addLink = () => {
    const url = (linkAsk ?? '').trim();
    const href = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(url) ? `mailto:${url}` : /^https?:\/\//i.test(url) ? url.replace(/^http:/i, 'https:') : `https://${url}`;
    if (!url || !isSafeHref(href)) { toast.error('Please enter a web address (https://…) or an email address.'); return; }
    editor.current?.focus();
    const sel = window.getSelection();
    if (saved.current && sel) { sel.removeAllRanges(); sel.addRange(saved.current); }
    if (sel && !sel.isCollapsed) document.execCommand('createLink', false, href);
    else document.execCommand('insertHTML', false, `<a href="${href.replace(/"/g, '&quot;')}">${url.replace(/[<>&"]/g, '')}</a>`);
    setLinkAsk(null);
    sync();
  };

  const close = () => { if (dirty && busy !== 'send') setConfirm({ what: 'close' }); else onClose(); };
  const switchLang = (l: 'de' | 'en') => {
    if (!info || l === lang) return;
    if (dirty) setConfirm({ what: 'lang', to: l });
    else fill(info, l);
  };

  const send = async (test: boolean) => {
    if (!info) return;
    if (!test && !emailOk(to)) { toast.error("That email address doesn't look right."); return; }
    if (!test && needsConsent && !consent) { toast.error('Tick that the shop agreed to get this email first.'); return; }
    if (preview?.missing.length) { toast.error(`Fill in or remove ${preview.missing.map((f) => `{${f}}`).join(', ')} first.`); return; }
    setBusy(test ? 'test' : 'send');
    try {
      const r = await sendDemoEmail({
        demo_id: demoId, subject, html, lang,
        ...(test ? { test: true, country: country || null } : { to: to.trim(), country: country || null, consent: needsConsent ? consent : false, key: crypto.randomUUID() }),
      });
      if (test) toast.success(`Test sent to ${r.to}`);
      else {
        toast.success(`Sent to ${r.to}`);
        onSent();
        onClose();
        return;
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
      if (!test) void load();
    }
    setBusy(null);
  };

  const saveDefault = async (reset: boolean) => {
    setBusy('save');
    try {
      await saveDemoEmailTemplate(lang, reset ? null : subject.trim(), reset ? null : html);
      const i = await load();
      if (reset && i) fill(i, lang);
      else setStart({ subject, html });
      toast.success(reset ? 'Back to the ready-made text' : `Saved as the ${lang === 'de' ? 'German' : 'English'} default`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    }
    setBusy(null);
  };

  const lead = info?.lead;
  const last = info?.history[0];
  const openedSince = !!(last && info?.demo.last_viewed_at && new Date(info.demo.last_viewed_at) > new Date(last.created_at));
  const tool = 'p-1.5 rounded-full text-gray-500 hover:text-[#373942] hover:bg-[#F0F1F6] disabled:opacity-30';
  const chip = 'inline-flex items-center gap-1 rounded-full border notion-border bg-white px-2.5 py-1 text-xs font-medium text-[#373942] hover:bg-[#F4F5F9]';

  return (
    <Dialog title={info ? `Email ${info.demo.business_name} their demo` : 'Email the shop'} onClose={close} wide>
      <div className="px-5 pb-5 space-y-4" data-demo-email>
        {loadError ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800" data-demo-email-error>
            {loadError} <button type="button" className="ml-1 underline" onClick={() => void load()}>Try again</button>
          </div>
        ) : !info ? (
          <div className="py-16 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-gray-300" /></div>
        ) : (
          <>
            {info.demo.expired && (
              <p className="rounded-2xl bg-red-50 px-3 py-2 text-sm text-red-800">This demo is switched off. Extend it from the list before emailing it.</p>
            )}
            {lead && (lead.outreach_queued || ['sent', 'followup_queued', 'followed_up', 'replied'].includes(lead.email_status)) && (
              <p className="flex gap-2 rounded-2xl bg-amber-50 px-3 py-2 text-sm text-amber-900" data-demo-email-outreach>
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                {lead.outreach_queued
                  ? 'An Outreach email to this shop is waiting to go out. Cancel it in Outreach if this email replaces it.'
                  : 'Outreach already emailed this shop. Make sure a second email is welcome.'}
              </p>
            )}
            {lead?.suppressed && (
              <p className="rounded-2xl bg-red-50 px-3 py-2 text-sm text-red-800">The lead's address unsubscribed, bounced or reported spam before. It can't be emailed again.</p>
            )}

            <div className="grid sm:grid-cols-[minmax(0,1fr)_200px_140px] gap-3">
              <div>
                <label className={label} htmlFor="demo-email-to">To</label>
                <input id="demo-email-to" type="email" value={to} onChange={(e) => setTo(e.target.value)} placeholder="hello@their-shop.de" className={inputCls} data-demo-email-to />
              </div>
              <div>
                <label className={label} htmlFor="demo-email-country">Shop's country</label>
                <select id="demo-email-country" value={country} onChange={(e) => { setCountry(e.target.value); setConsent(false); }} className={inputCls} data-demo-email-country>
                  <option value="">Choose</option>
                  {options.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
                </select>
              </div>
              <div>
                <label className={label} htmlFor="demo-email-lang">Language</label>
                <select id="demo-email-lang" value={lang} onChange={(e) => switchLang(e.target.value as 'de' | 'en')} className={inputCls} data-demo-email-lang>
                  <option value="de">German</option><option value="en">English</option>
                </select>
              </div>
            </div>

            {needsConsent && (
              <label className="flex items-start gap-2.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-950 cursor-pointer" data-demo-email-consent>
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mo-cb mt-0.5" />
                <span>
                  <span className="font-medium">This shop agreed to get this demo by email</span> (in person, on the phone or by message).
                  <span className="block text-xs text-amber-900/80 mt-0.5">
                    {country === 'IN'
                      ? 'We have no web page where this shop publishes the address, so in India it has to agree first. Your answer is saved with the email.'
                      : country
                      ? 'In this country a business has to agree before it gets an advertising email. Your answer is saved with the email.'
                      : "Choose the shop's country, or confirm it agreed. Your answer is saved with the email."}
                  </span>
                </span>
              </label>
            )}

            <div>
              <label className={label} htmlFor="demo-email-subject">Subject</label>
              <input id="demo-email-subject" value={subject} maxLength={200} onChange={(e) => setSubject(e.target.value)} className={inputCls} data-demo-email-subject />
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                <div className="flex gap-1 rounded-2xl bg-[#F0F1F6] p-1">
                  {(['write', 'preview'] as const).map((k) => (
                    <button key={k} type="button" onClick={() => { sync(); setTab(k); }} data-demo-email-tab={k}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium ${tab === k ? 'bg-white shadow-sm text-[#373942]' : 'text-gray-500'}`}>
                      {k === 'write' ? <PenLine className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}{k === 'write' ? 'Write' : 'Preview'}
                    </button>
                  ))}
                </div>
                {tab === 'write' && (
                  <div className="flex flex-wrap gap-1.5" data-demo-email-insert>
                    <button type="button" className={chip} onMouseDown={(e) => e.preventDefault()} onClick={() => insert('{business}')}><Store className="w-3.5 h-3.5" />Shop name</button>
                    <button type="button" className={chip} onMouseDown={(e) => e.preventDefault()} onClick={() => insert('{demo_link}')}><Link2 className="w-3.5 h-3.5" />Demo link</button>
                    <button type="button" className={chip} onMouseDown={(e) => e.preventDefault()} onClick={() => insert('{demo_button}')} data-demo-email-button><MousePointerClick className="w-3.5 h-3.5" />Demo button</button>
                  </div>
                )}
              </div>

              <div className={tab === 'write' ? '' : 'hidden'}>
                <div className="rounded-t-lg border notion-border border-b-0 bg-[#FBFBFD] px-1.5 py-1 flex flex-wrap items-center gap-0.5" role="toolbar" aria-label="Formatting" data-demo-email-toolbar>
                  {([
                    ['bold', Bold, 'Bold'], ['italic', Italic, 'Italic'], ['underline', Underline, 'Underline'],
                    ['insertUnorderedList', List, 'Bulleted list'], ['insertOrderedList', ListOrdered, 'Numbered list'],
                  ] as const).map(([cmd, Icon, name]) => (
                    <button key={cmd} type="button" className={tool} title={name} aria-label={name} onMouseDown={(e) => e.preventDefault()} onClick={() => run(cmd)} data-demo-email-cmd={cmd}>
                      <Icon className="w-4 h-4" />
                    </button>
                  ))}
                  <button type="button" className={tool} title="Link" aria-label="Link" onMouseDown={(e) => e.preventDefault()}
                    onClick={() => { rememberSelection(); setLinkAsk(''); }} data-demo-email-cmd="link"><Link2 className="w-4 h-4" /></button>
                  <button type="button" className={tool} title="Clear formatting" aria-label="Clear formatting" onMouseDown={(e) => e.preventDefault()}
                    onClick={() => { run('removeFormat'); run('unlink'); }}><RemoveFormatting className="w-4 h-4" /></button>
                  {linkAsk !== null && (
                    <div className="flex items-center gap-1.5 ml-1 flex-1 min-w-[220px]">
                      <input autoFocus value={linkAsk} onChange={(e) => setLinkAsk(e.target.value)} placeholder="https://… or an email address" className={`${inputCls} py-1`} data-demo-email-link-url
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addLink(); } if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setLinkAsk(null); } }} />
                      <button type="button" className={`${btnLight} py-1`} onClick={addLink} data-demo-email-link-add>Add</button>
                    </div>
                  )}
                </div>
                <div ref={editor} contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label="Message" spellCheck
                  className="min-h-[260px] max-h-[48vh] overflow-y-auto rounded-b-lg border notion-border bg-white px-4 py-3 text-[15px] leading-relaxed text-[#373942] focus:outline-none focus:ring-2 focus:ring-[#373942]/10 [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-6 [&_ol]:pl-6 [&_a]:underline"
                  onInput={sync} onBlur={sync} data-demo-email-body
                  onPaste={(e) => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); sync(); }} />
                <p className="text-[11px] text-gray-500 mt-1">
                  {'{business}'} becomes the shop's name, {'{demo_link}'} the demo's address and {'{demo_button}'} a button to it. Our address and an unsubscribe link are added at the end.
                </p>
              </div>
              {tab === 'preview' && preview && (
                <div className="rounded-2xl border notion-border overflow-hidden" data-demo-email-preview>
                  <div className="bg-[#FBFBFD] border-b notion-border px-4 py-2 text-sm">
                    <span className="text-gray-500">Subject:</span> <span className="font-medium text-[#373942]" data-demo-email-preview-subject>{preview.subject}</span>
                  </div>
                  <iframe title="Email preview" sandbox="" srcDoc={preview.html} className="w-full h-[460px] bg-white" />
                </div>
              )}
              {preview && preview.missing.length > 0 && (
                <p className="text-xs text-red-700 mt-1" data-demo-email-missing>Fill in or remove {preview.missing.map((f) => `{${f}}`).join(', ')} before sending.</p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button type="button" className={`${btnLight} text-xs`} disabled={!!busy || !subject.trim()} onClick={() => void saveDefault(false)} data-demo-email-save>
                {busy === 'save' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}Save as {lang === 'de' ? 'German' : 'English'} default
              </button>
              {info.templates[lang] && (
                <button type="button" className="text-xs text-gray-500 underline disabled:opacity-40" disabled={!!busy} onClick={() => void saveDefault(true)} data-demo-email-reset>
                  Back to the ready-made text
                </button>
              )}
              <div className="flex-1" />
              <button type="button" className={btnLight} disabled={!!busy} onClick={() => void send(true)} data-demo-email-test>
                {busy === 'test' ? <Loader2 className="w-4 h-4 animate-spin" /> : null}Send me a test
              </button>
              <button type="button" className={btnDark} data-demo-email-send
                disabled={!!busy || info.demo.expired || !emailOk(to) || !subject.trim() || (needsConsent && !consent) || !!preview?.missing.length}
                onClick={() => void send(false)}>
                {busy === 'send' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}Send to shop
              </button>
            </div>

            {info.history.length > 0 && (
              <div className="border-t notion-border pt-3" data-demo-email-history>
                <div className="text-xs font-medium text-gray-500 mb-1.5">
                  Emails for this demo
                  {openedSince && <span className="ml-2 font-semibold text-green-700" data-demo-email-opened>Opened the demo after the last one</span>}
                </div>
                <ul className="space-y-1">
                  {info.history.map((h) => (
                    <li key={h.id} className="flex flex-wrap items-baseline gap-x-2 text-xs text-[#373942]">
                      <span className="text-gray-500 w-28 shrink-0">{when(h.created_at)}</span>
                      <span className={h.status === 'sent' ? 'text-green-700' : h.status === 'sending' ? 'text-gray-500' : 'text-red-700'}>{STATUS[h.status] ?? h.status}</span>
                      <span className="break-all">{h.to}</span>
                      <span className="text-gray-500 min-w-0 truncate">· {h.subject}</span>
                      {h.consent && <span className="text-gray-500">· agreed</span>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>
      {confirm && (
        <ConfirmDialog
          title={confirm.what === 'close' ? 'Close without sending?' : `Switch to ${confirm.to === 'de' ? 'German' : 'English'}?`}
          body={confirm.what === 'close' ? 'Your changes to this email will be lost.' : 'The subject and message are replaced with the text for that language. Your changes will be lost.'}
          confirmLabel={confirm.what === 'close' ? 'Close' : 'Switch'} busy={false}
          onClose={() => setConfirm(null)}
          onConfirm={() => {
            const c = confirm;
            setConfirm(null);
            if (c.what === 'close') onClose();
            else if (info) fill(info, c.to);
          }} />
      )}
    </Dialog>
  );
}

/** Where the cursor is, counted in characters from the start of the text. */
function caretAt(root: Node): number | null {
  const sel = window.getSelection();
  if (!sel?.rangeCount) return null;
  const r = sel.getRangeAt(0);
  if (!root.contains(r.endContainer)) return null;
  const before = document.createRange();
  before.selectNodeContents(root);
  before.setEnd(r.endContainer, r.endOffset);
  return before.toString().length;
}

/** The cursor back at that many characters from the start. */
function putCaret(root: Node, at: number) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let left = at;
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const len = n.textContent?.length ?? 0;
    if (left <= len) { window.getSelection()?.collapse(n, left); return; }
    left -= len;
  }
}

/** How the editor writes a saved text, to tell whether the admin changed it. */
function editorToHtmlOf(html: string): string {
  const div = document.createElement('div');
  div.innerHTML = html;
  return editorToHtml(div);
}
