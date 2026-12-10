'use client';
import { useState } from 'react';
import { Icon } from './Icon';

export function CopyField({ label, value, multiline }: { label: string; value: string; multiline?: boolean }) {
  const [done, setDone] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setDone(true);
      setTimeout(() => setDone(false), 2000);
    } catch {
      /* the field is selectable as a fallback */
    }
  }
  return (
    <div className="field">
      <span className="label">{label}</span>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        {multiline ? (
          <textarea readOnly value={value} rows={8} style={{ fontFamily: 'ui-monospace, monospace', fontSize: 13 }} onFocus={(e) => e.currentTarget.select()} />
        ) : (
          <input readOnly value={value} style={{ fontFamily: 'ui-monospace, monospace', fontSize: 13 }} onFocus={(e) => e.currentTarget.select()} />
        )}
        <button type="button" className="btn" onClick={copy} aria-label={`Copy ${label}`}>
          <Icon name={done ? 'check' : 'copy'} size={18} />
          {done ? 'Copied' : 'Copy'}
        </button>
      </div>
    </div>
  );
}
