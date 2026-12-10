import Link from 'next/link';
import { requireBusiness } from '@/lib/business';
import { stats, adAttribution, needsAttention } from '@/lib/crm';
import { money, duration, greeting } from '@/lib/format';
import { Icon } from '@/components/Icon';
import { PLATFORM_NAMES, type Ad, type Lead, type Task } from '@/lib/types';

export const metadata = { title: 'Home' };

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const { welcome } = await searchParams;
  const { supabase, business } = await requireBusiness();
  const [{ data: leads }, { data: ads }, { data: tasks }] = await Promise.all([
    supabase.from('leads').select('*').eq('business_id', business.id).order('created_at', { ascending: false }).limit(1000),
    supabase.from('ads').select('*').eq('business_id', business.id).order('created_at', { ascending: false }),
    supabase.from('tasks').select('*').eq('business_id', business.id).eq('done', false),
  ]);
  const L = (leads ?? []) as Lead[];
  const A = (ads ?? []) as Ad[];
  const T = (tasks ?? []) as Task[];
  const st = stats(L, A);
  const attn = needsAttention(L, A, T);
  const ranked = adAttribution(L, A).filter((x) => x.leads > 0 || Number(x.ad.spend) > 0).slice(0, 5);
  const fresh = !L.length && !A.length;
  const max = Math.max(1, st.byStage.new, st.byStage.contacted, st.byStage.quoted, st.byStage.booked, st.byStage.won);

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <p className="muted">{greeting()}</p>
          <h1>{business.name}</h1>
        </div>
        <Link href="/crm/new" className="btn primary"><Icon name="plus" size={18} /> Add lead</Link>
      </div>

      {welcome && <div className="banner"><Icon name="check" size={18} /> You are all set. Your free trial has started.</div>}

      <div className="kpis">
        <div className="hero">
          <div>
            <div className="l">Profit from marketing</div>
            <div className="v">{money(st.profit)}</div>
            <div className="l" style={{ marginTop: 4 }}>Won jobs minus ad spend</div>
          </div>
          <div className="side-stats">
            <div><span className="l">Won revenue</span><b className="num">{money(st.revenue)}</b></div>
            <div><span className="l">Ad spend</span><b className="num">{money(st.spend)}</b></div>
          </div>
        </div>
        <div className="kpi"><div className="l">Return on ad spend</div><div className="v">{st.roas == null ? '—' : `${st.roas.toFixed(1)}x`}</div></div>
        <div className="kpi"><div className="l">Leads</div><div className="v">{st.leads}</div></div>
        <div className="kpi"><div className="l">Avg reply time</div><div className={`v ${st.avgReply != null && st.avgReply > 5 ? 'neg' : ''}`}>{st.avgReply == null ? '—' : duration(st.avgReply)}</div></div>
        <div className="kpi"><div className="l">Close rate</div><div className="v">{st.closeRate == null ? '—' : `${st.closeRate}%`}</div></div>
      </div>

      {fresh && (
        <div className="card raised stack">
          <h2>Let’s get your first results in</h2>
          <Link href="/settings#connections" className="attn"><Icon name="link" /><span>Connect your Facebook, Google or TikTok ad account</span><Icon name="arrow" size={18} /></Link>
          <Link href="/ads/new" className="attn"><Icon name="spark" /><span>Write your first ad with AI</span><Icon name="arrow" size={18} /></Link>
          <Link href="/crm/new" className="attn"><Icon name="crm" /><span>Add a lead you are working on</span><Icon name="arrow" size={18} /></Link>
        </div>
      )}

      <div className="grid">
        <section className="stack tight">
          <h2>Needs your attention</h2>
          {attn.length ? (
            attn.map((a, i) => (
              <Link key={i} href={a.href} className={`attn ${a.tone === 'urgent' ? 'urgent' : ''}`}>
                <Icon name={a.tone === 'urgent' ? 'bolt' : 'clock'} />
                <span>{a.text}</span>
                <Icon name="arrow" size={18} />
              </Link>
            ))
          ) : (
            <div className="attn"><Icon name="check" /><span>You are all caught up.</span></div>
          )}

          <div className="card" style={{ marginTop: 6 }}>
            <div className="row"><h3>Lead pipeline</h3><Link href="/crm" className="link small">Open CRM</Link></div>
            <div className="funnel" style={{ marginTop: 14 }}>
              {(['new', 'contacted', 'quoted', 'booked', 'won'] as const).map((k) => (
                <FunnelRow key={k} label={{ new: 'New', contacted: 'Contacted', quoted: 'Quoted', booked: 'Booked', won: 'Won' }[k]} n={st.byStage[k]} max={max} />
              ))}
            </div>
          </div>
        </section>

        <section className="card">
          <div className="row"><h3>Which ads bring paying jobs</h3><Link href="/ads" className="link small">All ads</Link></div>
          {ranked.length ? (
            <div style={{ marginTop: 8 }}>
              {ranked.map((x) => (
                <div key={x.ad.id} className="rank">
                  <Link href={`/ads/${x.ad.id}`} style={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{x.ad.headline}</Link>
                  <span className={`num ${x.profit < 0 ? 'neg' : 'pos'}`} style={{ fontWeight: 700 }}>{money(x.profit)}</span>
                  <span className="tiny muted">{PLATFORM_NAMES[x.ad.platform]} · {x.won} won of {x.leads} leads</span>
                  <span className="tiny muted num">{x.roas == null ? 'No spend yet' : `${x.roas.toFixed(1)}x return`}</span>
                </div>
              ))}
              <p className="tiny muted" style={{ marginTop: 10 }}>Profit is won revenue minus ad spend, from leads linked to each ad.</p>
            </div>
          ) : (
            <p className="muted small">When you add a lead, pick the ad it came from. Once those leads are won, GROW ranks your ads by real revenue, not clicks.</p>
          )}
        </section>
      </div>
    </div>
  );
}

function FunnelRow({ label, n, max }: { label: string; n: number; max: number }) {
  return (
    <>
      <span>{label}</span>
      <span className="bar"><i style={{ width: `${Math.round((n / max) * 100)}%` }} /></span>
      <span className="num" style={{ textAlign: 'right' }}>{n}</span>
    </>
  );
}
