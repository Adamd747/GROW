'use client';
import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icon';

type Turn = { role: 'user' | 'assistant'; content: string };

const SUGGESTIONS = ['Which ads bring paying jobs?', 'Where should I move my budget?', 'Who should I follow up with today?', 'How fast am I replying to leads?'];

export function Assistant() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [turns, busy]);

  async function ask(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    const next: Turn[] = [...turns, { role: 'user', content: q }];
    setTurns(next);
    setInput('');
    setBusy(true);
    try {
      const res = await fetch('/api/ai/assistant', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ turns: next }) });
      const json = await res.json();
      setTurns([...next, { role: 'assistant', content: res.ok ? json.text : json.error || 'Something went wrong. Try again.' }]);
    } catch {
      setTurns([...next, { role: 'assistant', content: 'Could not reach the assistant. Check your connection and try again.' }]);
    }
    setBusy(false);
  }

  return (
    <div className="card stack">
      <div className="chat" aria-live="polite">
        {!turns.length && (
          <div className="stack tight">
            <p className="muted small">Try one of these:</p>
            <div className="wrap">
              {SUGGESTIONS.map((s) => <button key={s} className="chip" onClick={() => ask(s)}>{s}</button>)}
            </div>
          </div>
        )}
        {turns.map((t, i) => <div key={i} className={`bubble ${t.role === 'user' ? 'u' : 'a'}`}>{t.content}</div>)}
        {busy && <div className="bubble a"><span className="spin" /></div>}
        <div ref={end} />
      </div>
      <form className="row" style={{ alignItems: 'flex-end' }} onSubmit={(e) => { e.preventDefault(); ask(input); }}>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(input); } }}
          placeholder="Ask about your leads, ads or profit"
          aria-label="Your question"
          rows={1}
          style={{ minHeight: 48 }}
        />
        <button className="btn primary" disabled={busy || !input.trim()} aria-label="Send"><Icon name="send" size={18} /></button>
      </form>
    </div>
  );
}
