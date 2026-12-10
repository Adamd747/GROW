'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Icon } from './Icon';

const KINDS = [
  { id: 'first', label: 'First reply' },
  { id: 'quote', label: 'Quote follow-up' },
  { id: 'booked', label: 'Appointment reminder' },
  { id: 'review', label: 'Review request' },
  { id: 'winback', label: 'Check-in for repeat work' },
] as const;

export function DraftMessage({ leadId, defaultKind, canSend }: { leadId: string; defaultKind: string; canSend: boolean }) {
  const router = useRouter();
  const [kind, setKind] = useState(defaultKind);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState<'' | 'draft' | 'send'>('');
  const [note, setNote] = useState('');

  async function draft() {
    setBusy('draft');
    setNote('');
    try {
      const res = await fetch('/api/ai/draft', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ leadId, kind }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setText(json.text);
    } catch (e: any) {
      setNote(e?.message || 'Could not draft a message. Try again.');
    }
    setBusy('');
  }

  async function send() {
    setBusy('send');
    setNote('');
    try {
      const res = await fetch('/api/sms/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ leadId, text }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setNote('Text sent and logged.');
      setText('');
      router.refresh();
    } catch (e: any) {
      setNote(e?.message || 'The text did not send.');
    }
    setBusy('');
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setNote('Copied. Paste it into your messages app.');
    } catch {
      setNote('Select the text and copy it.');
    }
  }

  return (
    <section className="card stack tight">
      <div className="row"><h3>Message</h3><Icon name="spark" size={18} /></div>
      <div className="field">
        <label htmlFor="kind">What to send</label>
        <select id="kind" value={kind} onChange={(e) => setKind(e.target.value)}>
          {KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
        </select>
      </div>
      <button className="btn primary" onClick={draft} disabled={!!busy}>
        {busy === 'draft' ? <><span className="spin" /> Writing</> : <><Icon name="spark" size={18} /> {text ? 'Write another' : 'Write it for me'}</>}
      </button>
      {text && (
        <>
          <textarea value={text} onChange={(e) => setText(e.target.value)} aria-label="Message text" rows={5} />
          <div className="wrap">
            {canSend && (
              <button className="btn primary sm" onClick={send} disabled={!!busy}>
                {busy === 'send' ? <span className="spin" /> : <Icon name="send" size={16} />} Send text
              </button>
            )}
            <button className="btn sm" onClick={copy}><Icon name="copy" size={16} /> Copy</button>
          </div>
        </>
      )}
      {note && <p className="tiny muted" role="status">{note}</p>}
    </section>
  );
}
