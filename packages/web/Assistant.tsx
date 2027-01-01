// A conversation with one of the assistants. The answer is shown as text only, never as a page.
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { SendHorizontal } from 'lucide-react';
import { api, errorText } from './api';
import type { Source } from './insights';
import { Button } from './ui';

export type Answer = { source: Source; reply: string; next: string[]; looked_at?: string[] };
type Said<A> = { role: 'user' | 'assistant'; text: string; answer?: A; failed?: boolean };

export function Assistant<A extends Answer = Answer>({ url, hello, starters, placeholder, extra, first }: {
  url: string; hello: string; starters: string[]; placeholder: string;
  /** Shown under an answer, such as cards of the dishes */ extra?: (answer: A) => ReactNode;
  /** Asked right away */ first?: string;
}) {
  const [said, setSaid] = useState<Said<A>[]>([]);
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState('');
  const end = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  const ask = async (question: string) => {
    const clean = question.trim();
    if (!clean || busy) return;
    const asked: Said<A>[] = [...said.filter((s) => !s.failed), { role: 'user', text: clean }];
    setSaid(asked);
    setText('');
    setBusy(true);
    try {
      const { data } = await api.post<A>(url, { messages: asked.slice(-9).map((s) => ({ role: s.role, text: s.text })) }, { timeout: 90000 });
      setSaid([...asked, { role: 'assistant', text: data.reply, answer: data }]);
    } catch (e) {
      setSaid([...asked, { role: 'assistant', text: errorText(e, 'I could not answer that. Please try again.'), failed: true }]);
    }
    setBusy(false);
  };
  useEffect(() => { if (first && !started.current) { started.current = true; void ask(first); } });
  useEffect(() => { if (said.length) end.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [said, busy]);

  const last = said.at(-1);
  const next = last ? (last.failed ? [] : last.answer?.next ?? []) : starters;
  return (
    <div className="chat">
      <div className="chat" role="log" aria-live="polite">
        <p className="said theirs">{hello}</p>
        {said.map((s, i) => (
          <div key={i} style={{ display: 'grid', gap: 10, minWidth: 0 }}>
            <p className={`said ${s.role === 'user' ? 'mine' : 'theirs'}`} style={s.failed ? { color: 'var(--danger)' } : undefined}>{s.text}</p>
            {s.answer && extra?.(s.answer)}
            {s.answer && <small>{s.answer.source === 'ai' ? 'AI answer. It can be wrong.' : 'Answered by fixed rules, without AI.'}{s.answer.looked_at?.length ? ` Looked at: ${s.answer.looked_at.join(', ')}.` : ''}</small>}
          </div>
        ))}
        {busy && <p className="said theirs"><span className="thinking" role="status" aria-label="Thinking"><i /><i /><i /></span></p>}
      </div>
      {!busy && next.length > 0 && <div className="actions">{next.map((n) => <Button key={n} kind="soft" onClick={() => void ask(n)}>{n}</Button>)}</div>}
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); void ask(text); }}>
        <input aria-label={placeholder} placeholder={placeholder} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} />
        <Button type="submit" icon={SendHorizontal} disabled={!text.trim() || busy} aria-label="Ask">Ask</Button>
      </form>
      <div ref={end} />
    </div>
  );
}
