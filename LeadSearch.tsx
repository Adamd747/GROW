'use client';
import { useState } from 'react';
import { Icon } from './Icon';

// Filters the lead list in place as the owner types.
export function LeadSearch() {
  const [q, setQ] = useState('');
  function onChange(v: string) {
    setQ(v);
    const needle = v.trim().toLowerCase();
    document.querySelectorAll<HTMLElement>('#lead-list > [data-find]').forEach((el) => {
      el.hidden = !!needle && !(el.dataset.find ?? '').includes(needle);
    });
  }
  return (
    <div style={{ position: 'relative' }}>
      <span style={{ position: 'absolute', left: 14, top: 14, color: 'var(--muted)' }}><Icon name="crm" size={18} /></span>
      <input
        type="search"
        value={q}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search name, phone, address or job"
        aria-label="Search leads"
        style={{ paddingLeft: 42 }}
      />
    </div>
  );
}
