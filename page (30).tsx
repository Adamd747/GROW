import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireBusiness } from '@/lib/business';
import { adAttribution } from '@/lib/crm';
import { money, ago } from '@/lib/format';
import { PLATFORM_NAMES, type Ad, type Lead } from '@/lib/types';
import { Icon } from '@/components/Icon';
import { SubmitButton } from '@/components/SubmitButton';
import { MetaLaunch } from '@/components/MetaLaunch';
import { CampaignToggle } from '@/components/CampaignToggle';
import { updateAd, recordResults, setAdStatus, deleteAd } from '@/app/actions';

export const metadata = { title: 'Ad' };

export default async function AdPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; created?: string; error?: string; launched?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase, business } = await requireBusiness();
  const [{ data: ad }, { data: leads }, { data: meta }] = await Promise.all([
    supabase.from('ads').select('*').eq('id', id).maybeSingle(),
    supabase.from('leads').select('*').eq('ad_id', id).order('created_at', { ascending: false }),
    supabase.from('ad_connections').select('*').eq('business_id', business.id).eq('platform', 'meta').maybeSingle(),
  ]);
  if (!ad) notFound();
  const a = ad as Ad;
  const L = (leads ?? []) as Lead[];
  const x = adAttribution(L, [a])[0];
  const spend = Number(a.spend) || 0;
  const daily = Math.max(5, Math.round((Number(business.monthly_budget) || 300) / 30));

  return (
    <div className="stack" style={{ maxWidth: 860 }}>
      <Link href="/ads" className="muted small wrap"><Icon name="back" size={16} /> Ads</Link>
      <div className="page-head" style={{ marginBottom: 0 }}>
        <div>
          <p className="muted small">{PLATFORM_NAMES[a.platform]}</p>
          <h1>{a.headline}</h1>
        </div>
        <span className={`pill ${a.status}`} style={{ fontSize: 14, padding: '6px 12px' }}><span className="dot" />{a.status[0].toUpperCase() + a.status.slice(1)}</span>
      </div>

      {sp.created && <div className="banner"><Icon name="check" size={18} /> Saved as a draft. Review it, then launch it below.</div>}
      {sp.launched && <div className="banner"><Icon name="check" size={18} /> Campaign created in your Meta ad account, paused. Turn it on when you are ready.</div>}
      {sp.saved && <div className="banner"><Icon name="check" size={18} /> Saved.</div>}
      {sp.error && <div className="banner bad">{sp.error}</div>}

      <div className="kpis">
        <div className="kpi"><div className="l">Spent</div><div className="v">{money(spend)}</div></div>
        <div className="kpi"><div className="l">Won jobs</div><div className="v">{x.won}</div></div>
        <div className="kpi"><div className="l">Won revenue</div><div className="v">{money(x.revenue)}</div></div>
        <div className="kpi"><div className="l">Cost per won job</div><div className="v">{x.won && spend ? money(spend / x.won) : '—'}</div></div>
      </div>

      <div className="grid">
        <section className="card stack">
          <h3>Ad text</h3>
          <form action={updateAd} className="stack tight">
            <input type="hidden" name="id" value={a.id} />
            <div className="field"><label htmlFor="headline">Headline</label><input id="headline" name="headline" defaultValue={a.headline} maxLength={90} required /></div>
            <div className="field"><label htmlFor="body">Text</label><textarea id="body" name="body" defaultValue={a.body} maxLength={300} required /></div>
            <div className="field"><label htmlFor="cta">Button</label><input id="cta" name="cta" defaultValue={a.cta} maxLength={24} /></div>
            <SubmitButton className="btn">Save text</SubmitButton>
          </form>
        </section>

        <section className="stack">
          {a.platform === 'meta' && a.external_campaign_id ? (
            <CampaignToggle adId={a.id} live={a.status === 'live'} />
          ) : a.platform === 'meta' ? (
            <MetaLaunch adId={a.id} connected={!!meta?.account_id && !!meta?.page_id} defaultBudget={daily} />
          ) : (
            <div className="card stack tight">
              <h3>Launch on {PLATFORM_NAMES[a.platform]}</h3>
              <p className="muted small">Launching {PLATFORM_NAMES[a.platform]} ads from GROW is on the roadmap. For now, copy this ad into {PLATFORM_NAMES[a.platform]} Ads, then connect the account in Settings so results flow in.</p>
              <form action={setAdStatus} className="wrap">
                <input type="hidden" name="id" value={a.id} />
                <input type="hidden" name="status" value={a.status === 'live' ? 'paused' : 'live'} />
                <button className="btn sm">Mark as {a.status === 'live' ? 'paused' : 'live'}</button>
              </form>
            </div>
          )}

          <div className="card stack tight">
            <h3>Results</h3>
            {a.last_synced_at ? (
              <p className="muted small">Updated automatically from your ad account {ago(a.last_synced_at)}. {a.clicks} clicks, {a.platform_leads} platform leads.</p>
            ) : (
              <form action={recordResults} className="stack tight">
                <p className="muted small">Not connected yet, so enter results from your Ads Manager.</p>
                <input type="hidden" name="id" value={a.id} />
                <div className="cols-2">
                  <div className="field"><label htmlFor="spend">Spent ($)</label><input id="spend" name="spend" inputMode="decimal" defaultValue={spend || ''} /></div>
                  <div className="field"><label htmlFor="clicks">Clicks</label><input id="clicks" name="clicks" inputMode="numeric" defaultValue={a.clicks || ''} /></div>
                </div>
                <SubmitButton className="btn">Save results</SubmitButton>
              </form>
            )}
          </div>
        </section>
      </div>

      <section className="card stack tight">
        <div className="row"><h3>Leads from this ad</h3><span className="muted small">{L.length}</span></div>
        {L.length ? (
          <div className="list">
            {L.map((l) => (
              <Link key={l.id} href={`/crm/${l.id}`} className="item row">
                <span className="t">{l.name}</span>
                <span className="wrap"><span className="tiny muted">{Number(l.value) ? money(Number(l.value)) : ''}</span><span className={`pill ${l.stage}`}>{l.stage}</span></span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="muted small">No leads linked yet. When you add a lead, choose this ad under “Which ad brought them in?”.</p>
        )}
      </section>

      <form action={deleteAd}>
        <input type="hidden" name="id" value={a.id} />
        <button className="btn danger"><Icon name="trash" size={16} /> Delete ad</button>
      </form>
    </div>
  );
}
