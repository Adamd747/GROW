import Link from 'next/link';
import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';
import { Icon, Mark } from '@/components/Icon';
import { PLANS } from '@/lib/plans';

const FEATURES = [
  { icon: 'spark', t: 'Ads that write themselves', d: 'Tell GROW what you want more of. It writes ad options for Facebook, Instagram and Google in seconds.' },
  { icon: 'bolt', t: 'Reply in under a minute', d: 'New leads get an instant text back, so they hear from you before they call the next company.' },
  { icon: 'crm', t: 'A CRM you will actually use', d: 'Every lead, call, quote and follow-up in one place, moved from new to won with a tap.' },
  { icon: 'home', t: 'See what really makes money', d: 'GROW tracks which ads turn into paying jobs, not just clicks, and tells you where to put your budget.' },
] as const;

export default async function Landing() {
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getUser();
  if (data.user) redirect('/dashboard');

  return (
    <div className="landing">
      <header className="row">
        <div className="brand"><Mark />GROW</div>
        <div className="wrap">
          <Link href="/login" className="btn ghost sm">Sign in</Link>
          <Link href="/login?mode=signup" className="btn primary sm">Start free</Link>
        </div>
      </header>

      <section className="hero-band">
        <div>
          <h1>Your marketing team, in your pocket.</h1>
          <p className="lead">GROW runs your ads, answers every lead fast, and shows exactly which ads bring in paying jobs. No agency needed.</p>
          <div className="wrap" style={{ marginTop: 26 }}>
            <Link href="/login?mode=signup" className="btn primary">Start your 7-day free trial <Icon name="arrow" size={18} /></Link>
          </div>
          <p className="tiny muted" style={{ marginTop: 12 }}>Built for roofers, HVAC, plumbers, landscapers and other local service businesses.</p>
        </div>

        <div className="phone" aria-label="Sample of the GROW home screen">
          <div className="screen">
            <p className="tiny muted">Sample screen</p>
            <div className="hero" style={{ padding: 16 }}>
              <div>
                <div className="l">Profit this month</div>
                <div className="v" style={{ fontSize: 38 }}>$4,820</div>
              </div>
            </div>
            <div className="attn urgent"><Icon name="bolt" /><span className="small">2 new leads waiting for a reply</span></div>
            <div className="item">
              <div className="row"><span className="t">Roof leak repair</span><span className="pill ok">Replied in 1 min</span></div>
              <div className="d">Facebook ad · $1,900 job</div>
            </div>
            <div className="item">
              <div className="row"><span className="t">Full roof replacement</span><span className="pill won">Won</span></div>
              <div className="d">Google ad · $14,500 job</div>
            </div>
          </div>
        </div>
      </section>

      <section className="features">
        {FEATURES.map((f) => (
          <div key={f.t} className="card">
            <span className="mark" style={{ width: 38, height: 38, marginBottom: 12 }}><Icon name={f.icon} size={20} /></span>
            <h3>{f.t}</h3>
            <p className="muted small" style={{ marginTop: 6 }}>{f.d}</p>
          </div>
        ))}
      </section>

      <section style={{ marginTop: 56 }}>
        <h2 style={{ fontSize: 28, marginBottom: 6 }}>Simple pricing</h2>
        <p className="muted" style={{ marginBottom: 18 }}>Every plan starts with a 7-day free trial. Ad spend is paid to Meta, Google or TikTok directly.</p>
        <div className="grid">
          {PLANS.map((p) => (
            <div key={p.id} className={`plan${p.id === 'growth' ? ' best' : ''}`}>
              <div className="row"><h3>{p.name}</h3>{p.id === 'growth' && <span className="pill contacted">Most popular</span>}</div>
              <div><span className="price">${p.price}</span><span className="muted">/month</span></div>
              <ul>{p.features.map((x) => <li key={x}><Icon name="check" size={16} />{x}</li>)}</ul>
              <Link href="/login?mode=signup" className={`btn block ${p.id === 'growth' ? 'primary' : ''}`}>Start free trial</Link>
            </div>
          ))}
        </div>
      </section>

      <footer className="footer">
        <span>© {new Date().getFullYear()} GROW</span>
        <Link href="/privacy">Privacy policy</Link>
        <Link href="/terms">Terms</Link>
        <Link href="/data-deletion">Delete my data</Link>
      </footer>
    </div>
  );
}
