'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Icon } from './Icon';

export function SyncButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  async function sync() {
    setBusy(true);
    setMsg('');
    try {
      const res = await fetch('/api/sync', { method: 'POST' });
      const json = await res.json();
      const bad = (json.results ?? []).filter((r: any) => !r.ok);
      setMsg(bad.length ? `Could not update ${bad.map((b: any) => b.platform).join(', ')}. Check Settings.` : 'Results updated');
      router.refresh();
    } catch {
      setMsg('Could not update results. Try again.');
    }
    setBusy(false);
  }
  return (
    <span className="wrap">
      <button className="btn" onClick={sync} disabled={busy}>
        {busy ? <span className="spin" /> : <Icon name="refresh" size={18} />} Update results
      </button>
      {msg && <span className="tiny muted" role="status">{msg}</span>}
    </span>
  );
}
