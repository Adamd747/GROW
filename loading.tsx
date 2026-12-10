export default function Loading() {
  return (
    <div className="stack" aria-busy="true" aria-label="Loading">
      <div style={{ height: 38, width: '40%', borderRadius: 10, background: 'var(--surface-2)' }} />
      <div className="kpis">
        {[0, 1, 2, 3].map((i) => <div key={i} className="kpi" style={{ height: 84, background: 'var(--surface-2)', borderColor: 'transparent' }} />)}
      </div>
      <div style={{ height: 220, borderRadius: 16, background: 'var(--surface-2)' }} />
    </div>
  );
}
