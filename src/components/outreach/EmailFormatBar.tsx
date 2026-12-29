import type { ReactNode } from 'react';
import { Bold, Italic, Underline, Link2, Heading, List, ListOrdered, RectangleHorizontal, Undo2, Redo2, Braces } from 'lucide-react';

// Formatting buttons above an outreach template. They write the marks the
// email renderer understands (supabase/functions/outreach-send/render.ts):
// **bold**, *italic*, __underline__, [words](https://...), "# " heading,
// "- " and "1. " lists, and a button line. Changes go through the browser's
// own typing, so Ctrl+Z / Cmd+Z undoes them like anything typed.

const FIELDS = ['{business}', '{demo_pills}', '{first_line}', '{city}', '{category}', '{demo_link}'];

export function EmailFormatBar({ targetId, disabled, fields = FIELDS }: { targetId: string; disabled?: boolean; fields?: string[] }) {
  const area = () => document.getElementById(targetId) as HTMLTextAreaElement | null;

  /** Replaces the selection (or inserts at the cursor) and selects `select` within the new text. */
  const put = (text: string, select?: [number, number]) => {
    const el = area();
    if (!el) return;
    el.focus();
    const start = el.selectionStart;
    document.execCommand('insertText', false, text);
    if (select) el.setSelectionRange(start + select[0], start + select[1]);
  };
  const selected = () => {
    const el = area();
    return el ? el.value.slice(el.selectionStart, el.selectionEnd) : '';
  };

  const wrap = (mark: string, placeholder: string) => {
    const s = selected() || placeholder;
    put(`${mark}${s}${mark}`, [mark.length, mark.length + s.length]);
  };
  /** Puts a mark at the start of every selected line (or the cursor's line). */
  const lines = (mark: (i: number) => string) => {
    const el = area();
    if (!el) return;
    const from = el.value.lastIndexOf('\n', el.selectionStart - 1) + 1;
    const nl = el.value.indexOf('\n', el.selectionEnd);
    const to = nl === -1 ? el.value.length : nl;
    el.setSelectionRange(from, to);
    const text = el.value.slice(from, to).split('\n').map((l, i) => `${mark(i)}${l.replace(/^(#{1,3}\s+|[-•] |\d{1,2}\. )/, '')}`).join('\n');
    put(text);
  };
  const link = () => {
    const s = selected() || 'link text';
    put(`[${s}](https://)`, [s.length + 3, s.length + 11]);
  };
  const button = () => {
    const label = 'Set up my page';
    put(`\n\n[${label}](https://stampfix.app/?signup=1)\n\n`, [3, 3 + label.length]);
  };

  const b = 'inline-flex items-center justify-center w-8 h-8 rounded-full text-gray-600 hover:bg-white hover:text-[#373942] disabled:opacity-40';
  const tool = (label: string, icon: ReactNode, onClick: () => void) => (
    <button type="button" className={b} title={label} aria-label={label} disabled={disabled}
      onMouseDown={(e) => e.preventDefault()} onClick={onClick}>{icon}</button>
  );
  const sep = <span className="w-px h-5 bg-gray-300 mx-1" />;
  const i = 'w-4 h-4';

  return (
    <div className="flex items-center flex-wrap gap-0.5 rounded-t-lg border border-b-0 notion-border bg-[#F4F5F9] px-1.5 py-1" data-format-bar={targetId}>
      {tool('Bold (**text**)', <Bold className={i} />, () => wrap('**', 'bold text'))}
      {tool('Italic (*text*)', <Italic className={i} />, () => wrap('*', 'italic text'))}
      {tool('Underline (__text__)', <Underline className={i} />, () => wrap('__', 'underlined text'))}
      {tool('Link', <Link2 className={i} />, link)}
      {sep}
      {tool('Heading', <Heading className={i} />, () => lines(() => '# '))}
      {tool('Bullet list', <List className={i} />, () => lines(() => '- '))}
      {tool('Numbered list', <ListOrdered className={i} />, () => lines((n) => `${n + 1}. `))}
      {tool('Button', <RectangleHorizontal className={i} />, button)}
      {sep}
      <label className="inline-flex items-center gap-1 text-xs text-gray-600 pl-1">
        <Braces className={i} />
        <select aria-label="Insert a field" className="bg-transparent text-xs py-1 pr-1 focus:outline-none" value="" disabled={disabled}
          onChange={(e) => { if (e.target.value) put(e.target.value); }}>
          <option value="">Insert field</option>
          {fields.map((f) => <option key={f} value={f}>{f}</option>)}
        </select>
      </label>
      {sep}
      {tool('Undo', <Undo2 className={i} />, () => { area()?.focus(); document.execCommand('undo'); })}
      {tool('Redo', <Redo2 className={i} />, () => { area()?.focus(); document.execCommand('redo'); })}
    </div>
  );
}
