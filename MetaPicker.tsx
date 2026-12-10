'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

type Opt = { id: string; name: string };

// Lets the owner choose which Meta ad account and Facebook Page GROW uses.
export function MetaPicker() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [accounts, setAccounts] = useState<Opt[]>([]);
  const [pages, setPages] = useState<Opt[]>([]);
  const [acct, setAcct] = useState('');
  const [page, setPage] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    setOpen(true);
    setBusy(true);
    setMsg('');
    try {
      const res = await fetch('/api/meta/accounts');
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setAccounts(json.accounts);
      setPages(json.pages);
      setAcct(json.accounts[0]?.id ?? '');
      setPage(json.pages[0]?.id ?? '');
    } catch (e: any) {
      setMsg(e?.message || 'Could not load accounts.');
    }
    setBusy(false);
  }

  async function save() {
    setBusy(true);
    const res = await fetch('/api/meta/accounts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ accountId: acct, pageId: page }) });
    const json = await res.json();
    setBusy(false);
    if (!res.ok) return setMsg(json.error);
    setOpen(false);
    router.refresh();
  }

  if (!open) return <button className="btn sm" onClick={load}>Change account or Page</button>;
  return (
    <div className="stack tight" style={{ width: '100%' }}>
      {busy && !accounts.length ? <span className="spin" /> : (
        <>
          <div className="cols-2">
            <select value={acct} onChange={(e) => setAcct(e.target.value)} aria-label="Ad account">{accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
            <select value={page} onChange={(e) => setPage(e.target.value)} aria-label="Facebook Page">{pages.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          </div>
          <div className="wrap">
            <button className="btn sm primary" onClick={save} disabled={busy || !acct || !page}>Save</button>
            <button className="btn sm ghost" onClick={() => setOpen(false)}>Cancel</button>
          </div>
        </>
      )}
      {msg && <p className="error">{msg}</p>}
    </div>
  );
}
