import Link from 'next/link';
import { requireBusiness } from '@/lib/business';
import { PLANS } from '@/lib/plans';
import { Icon, Mark } from '@/components/Icon';
import { SubmitButton } from '@/components/SubmitButton';

export const metadata = { title: 'Choose a plan' };

export default async function Plans({ searchParams }: { searchParams: Promise<{ welcome?: string; error?: string }> }) {
  const { business } = await requireBusiness();
  const sp = await searchParams;
  return (
    <main className="landing">
      <header className="row">
        <Link href="/dashboard" className="brand"><Mark />GROW</Link>
        <Link href="/dashboard" className="btn ghost sm">{sp.welcome ? 'Look around first' : 'Back to app'}</Link>
      </header>
      <section style={{ padding: '36px 0 22px' }}>
        {sp.welcome && <div className="steps" style={{ maxWidth: 200, marginBottom: 18 }} aria-hidden="true"><i className="on" /><i className="on" /><i /></div>}
        <h1 style={{ fontSize: 'clamp(30px, 5vw, 44px)' }}>{sp.welcome ? `Welcome, ${business.name}. Pick your plan.` : 'Plans'}</h1>
        <p className="muted" style={{ marginTop: 8, fontSize: 18 }}>Free for 7 days on every plan. Cancel any time. Ad spend is paid to Meta, Google or TikTok directly.</p>
      </section>
      {sp.error && <div className="banner bad" style={{ marginBottom: 16 }}>{sp.error}</div>}
      <div className="grid">
        {PLANS.map((p) => {
          const current = business.plan === p.id;
          return (
            <form key={p.id} action="/api/stripe/checkout" method="post" className={`plan${p.id === 'growth' ? ' best' : ''}`}>
              <input type="hidden" name="plan" value={p.id} />
              <div className="row"><h3>{p.name}</h3>{current ? <span className="pill won">Current plan</span> : p.id === 'growth' && <span className="pill contacted">Most popular</span>}</div>
              <div><span className="price">${p.price}</span><span className="muted">/month</span></div>
              <ul>{p.features.map((x) => <li key={x}><Icon name="check" size={16} />{x}</li>)}</ul>
              <SubmitButton className={`btn block ${p.id === 'growth' ? 'primary' : ''}`} pendingText="Opening checkout">
                {current ? 'Manage plan' : 'Start 7-day free trial'}
              </SubmitButton>
            </form>
          );
        })}
      </div>
    </main>
  );
}
