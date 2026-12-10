'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Icon } from './Icon';

export function CampaignToggle({ adId, live }: { adId: string; live: boolean }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function go() {
    if (!live && !confirm) return setConfirm(true);
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/meta/status', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ adId, on: !live }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setConfirm(false);
      router.refresh();
    } catch (e: any) {
      setError(e?.message || 'Could not change the campaign.');
    }
    setBusy(false);
  }

  return (
    <div className="card stack tight">
      <div className="row"><h3>On Facebook & Instagram</h3><span className={`pill ${live ? 'live' : 'paused'}`}><span className="dot" />{live ? 'Running' : 'Paused'}</span></div>
      <p className="muted small">{live ? 'This campaign is spending from your Meta ad account.' : 'This campaign is ready and paused. Nothing spends until you turn it on.'}</p>
      <button className={`btn ${live ? '' : 'primary'}`} onClick={go} disabled={busy}>
        {busy ? <span className="spin" /> : <Icon name={live ? 'pause' : 'play'} size={18} />}
        {live ? 'Pause campaign' : confirm ? 'Tap again to start spending' : 'Turn on'}
      </button>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
