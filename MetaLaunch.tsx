'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Icon } from './Icon';

type City = { key: string; name: string; region: string };

const CTAS = [
  ['GET_QUOTE', 'Get quote'],
  ['LEARN_MORE', 'Learn more'],
  ['CONTACT_US', 'Contact us'],
  ['CALL_NOW', 'Call now'],
  ['SIGN_UP', 'Sign up'],
  ['SHOP_NOW', 'Shop now'],
] as const;

export function MetaLaunch({ adId, connected, defaultBudget }: { adId: string; connected: boolean; defaultBudget: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [cities, setCities] = useState<City[]>([]);
  const [city, setCity] = useState('');
  const [busy, setBusy] = useState<'' | 'find' | 'launch'>('');
  const [error, setError] = useState('');
  const [f, setF] = useState({ link: '', imageUrl: '', budget: String(defaultBudget), radius: '15', ageMin: '25', ageMax: '65', cta: 'GET_QUOTE', instagram: true });

  if (!connected)
    return (
      <div className="card stack tight">
        <h3>Launch on Facebook & Instagram</h3>
        <p className="muted small">Connect your Meta ad account and Facebook Page first. GROW creates campaigns paused, so nothing spends until you turn it on.</p>
        <Link href="/settings#connections" className="btn primary"><Icon name="link" size={18} /> Connect Meta</Link>
      </div>
    );

  async function find() {
    if (!q.trim()) return;
    setBusy('find');
    setError('');
    try {
      const res = await fetch(`/api/meta/cities?q=${encodeURIComponent(q)}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setCities(json.cities);
      setCity(json.cities[0]?.key ?? '');
      if (!json.cities.length) setError('No matching city. Try another spelling.');
    } catch (e: any) {
      setError(e?.message || 'Could not search cities.');
    }
    setBusy('');
  }

  async function launch() {
    setError('');
    if (!/^https:\/\/\S+$/.test(f.link)) return setError('Enter your landing page, starting with https://');
    if (!/^https:\/\/\S+$/.test(f.imageUrl)) return setError('Enter a public image link, starting with https://');
    if (!city) return setError('Search for your city and pick it.');
    if (!(Number(f.budget) >= 1)) return setError('Enter a daily budget of at least $1.');
    setBusy('launch');
    try {
      const res = await fetch('/api/meta/launch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adId, ...f, cityKey: city }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      router.replace(`/ads/${adId}?launched=1`);
      router.refresh();
    } catch (e: any) {
      setError(e?.message || 'Could not create the campaign. Check Meta Ads Manager before trying again.');
      setBusy('');
    }
  }

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF({ ...f, [k]: e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value });

  if (!open)
    return (
      <div className="card stack tight">
        <h3>Launch on Facebook & Instagram</h3>
        <p className="muted small">GROW creates the campaign in your Meta ad account, paused. Nothing spends until you turn it on.</p>
        <button className="btn primary" onClick={() => setOpen(true)}><Icon name="arrow" size={18} /> Set up launch</button>
      </div>
    );

  return (
    <div className="card stack tight">
      <h3>Launch on Facebook & Instagram</h3>
      <div className="field"><label htmlFor="ml-link">Landing page</label><input id="ml-link" inputMode="url" placeholder="https://yourbusiness.com/free-inspection" value={f.link} onChange={set('link')} /></div>
      <div className="field"><label htmlFor="ml-img">Image link</label><input id="ml-img" inputMode="url" placeholder="https://yourbusiness.com/photos/job.jpg" value={f.imageUrl} onChange={set('imageUrl')} /><span className="hint">A real photo of your work performs best.</span></div>
      <div className="field">
        <label htmlFor="ml-city">City to reach</label>
        <div className="row" style={{ alignItems: 'stretch' }}>
          <input id="ml-city" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Worcester" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); find(); } }} />
          <button className="btn" onClick={find} disabled={busy === 'find'}>{busy === 'find' ? <span className="spin" /> : 'Find'}</button>
        </div>
        {cities.length > 0 && (
          <select value={city} onChange={(e) => setCity(e.target.value)} aria-label="Pick a city">
            {cities.map((c) => <option key={c.key} value={c.key}>{c.name}, {c.region}</option>)}
          </select>
        )}
      </div>
      <div className="cols-2">
        <div className="field"><label htmlFor="ml-r">Radius (miles)</label><input id="ml-r" inputMode="numeric" value={f.radius} onChange={set('radius')} /></div>
        <div className="field"><label htmlFor="ml-b">Daily budget ($)</label><input id="ml-b" inputMode="decimal" value={f.budget} onChange={set('budget')} /></div>
        <div className="field"><label htmlFor="ml-a1">Age from</label><input id="ml-a1" inputMode="numeric" value={f.ageMin} onChange={set('ageMin')} /></div>
        <div className="field"><label htmlFor="ml-a2">Age to</label><input id="ml-a2" inputMode="numeric" value={f.ageMax} onChange={set('ageMax')} /></div>
      </div>
      <div className="field">
        <label htmlFor="ml-cta">Button</label>
        <select id="ml-cta" value={f.cta} onChange={set('cta')}>{CTAS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      </div>
      <label className="toggle"><input type="checkbox" checked={f.instagram} onChange={set('instagram')} /> Also show on Instagram</label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn primary" onClick={launch} disabled={busy === 'launch'}>
        {busy === 'launch' ? <><span className="spin" /> Creating campaign</> : 'Create paused campaign'}
      </button>
      <p className="tiny muted">Meta reviews new ads before they run, and bills your ad account directly. GROW never charges for ad spend.</p>
    </div>
  );
}
