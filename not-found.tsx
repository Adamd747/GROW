import Link from 'next/link';
import { Mark } from '@/components/Icon';

export default function NotFound() {
  return (
    <main className="center-page">
      <div className="card raised stack auth-card" style={{ textAlign: 'center', alignItems: 'center' }}>
        <Mark size={40} />
        <h1 style={{ fontSize: 26 }}>We couldn’t find that</h1>
        <p className="muted">It may have been deleted, or the link is wrong.</p>
        <Link href="/dashboard" className="btn primary">Go to Home</Link>
      </div>
    </main>
  );
}
