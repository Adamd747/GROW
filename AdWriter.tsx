'use client';
import { useState } from 'react';
import { Icon } from './Icon';
import { createAd } from '@/app/actions';
import { SubmitButton } from './SubmitButton';

type Option = { angle: string; headline: string; body: string; cta: string };

const PLATFORMS = [
  { id: 'meta', label: 'Facebook & Instagram' },
  { id: 'google', label: 'Google' },
  { id: 'tiktok', label: 'TikTok' },
];

export function AdWriter({ defaultGoal }: { defaultGoal: string }) {
  const [platform, setPlatform] = useState('meta');
  const [goal, setGoal] = useState(defaultGoal);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [options, setOptions] = useState<Option[]>([]);

  async function write() {
    if (!goal.trim()) return setError('Say what the ad should promote.');
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/ai/ads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ platform, goal }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setOptions(json.options);
    } catch (e: any) {
      setError(e?.message || 'Could not write ads. Try again.');
    }
    setBusy(false);
  }

  return (
    <div className="stack">
      <div className="card stack">
        <div className="field">
          <span className="label">Platform</span>
          <div className="seg" role="group" aria-label="Platform">
            {PLATFORMS.map((p) => (
              <a key={p.id} href="#" role="button" aria-current={platform === p.id} onClick={(e) => { e.preventDefault(); setPlatform(p.id); }}>{p.label}</a>
            ))}
          </div>
        </div>
        <div className="field">
          <label htmlFor="goal">What should this ad get you more of?</label>
          <textarea id="goal" value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="Free roof inspections after the storm last week" />
          <span className="hint">Mention a real offer or deadline if you have one. GROW never makes up prices or guarantees.</span>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="wrap">
          <button className="btn primary" onClick={write} disabled={busy}>
            {busy ? <><span className="spin" /> Writing 3 options</> : <><Icon name="spark" size={18} /> {options.length ? 'Write 3 more' : 'Write 3 options'}</>}
          </button>
          <form action={createAd}>
            <input type="hidden" name="platform" value={platform} />
            <SubmitButton className="btn">Write it myself</SubmitButton>
          </form>
        </div>
      </div>

      {options.length > 0 && (
        <div className="grid">
          {options.map((o, i) => (
            <form key={i} action={createAd} className="card stack tight">
              <span className="pill contacted" style={{ alignSelf: 'flex-start' }}>{o.angle || `Option ${i + 1}`}</span>
              <div className="adprev">
                <div className="h">{o.headline}</div>
                <div className="b">{o.body}</div>
                <span className="c">{o.cta}</span>
              </div>
              <input type="hidden" name="platform" value={platform} />
              <input type="hidden" name="headline" value={o.headline} />
              <input type="hidden" name="body" value={o.body} />
              <input type="hidden" name="cta" value={o.cta} />
              <SubmitButton className="btn primary block">Use this one</SubmitButton>
            </form>
          ))}
        </div>
      )}
    </div>
  );
}
