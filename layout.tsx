import { requireBusiness, hasActivePlan } from '@/lib/business';
import { Nav } from '@/components/Nav';
import { Mark } from '@/components/Icon';
import Link from 'next/link';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { business } = await requireBusiness();
  return (
    <div className="shell">
      <Nav businessName={business.name} />
      <main className="main">
        <div className="topbar mobile-only">
          <Link href="/dashboard" className="brand"><Mark />GROW</Link>
        </div>
        {!hasActivePlan(business) && (
          <Link href="/plans" className="banner warn" style={{ marginBottom: 18 }}>
            <span style={{ flex: 1 }}>You are exploring GROW without a plan. Start your free trial to launch ads and unlock the assistant.</span>
            <b>See plans</b>
          </Link>
        )}
        {children}
      </main>
    </div>
  );
}
