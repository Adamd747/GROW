import Link from 'next/link';
import { requireBusiness } from '@/lib/business';
import { adAttribution } from '@/lib/crm';
import { money, ago } from '@/lib/format';
import { planFor } from '@/lib/plans';
import { PLATFORM_NAMES, type Ad, type AdConnection, type Lead } from '@/lib/types';
import { Icon } from '@/components/Icon';
import { SyncButton } from '@/components/SyncButton';

export const metadata = { title: 'Ads' };

export default async function AdsPage() {
  const { supabase, business } = await requireBusiness();
  const [{ data: ads }, { data: leads }, { data: conns }] = await Promise.all([
    supabase.from('ads').select('*').eq('business_id', business.id).order('created_at', { ascending: false }),
    supabase.from('leads').select('id, ad_id, stage, value, created_at').eq('business_id', business.id),
    supabase.from('ad_connections').select('*').eq('business_id', business.id),
  ]);
  const A = (ads ?? []) as Ad[];
  const C = (conns ?? []) as AdConnection[];
  const attr = new Map(adAttribution((leads ?? []) as Lead[], A).map((x) => [x.ad.id, x]));
  const plan = planFor(business.plan);
  const live = A.filter((a) => a.status === 'live').length;
  const lastSync = C.map((c) => c.last_synced_at).filter(Boolean).sort().pop();

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>Ads</h1>
          <p className="muted">{live} of {plan?.liveAds ?? 0} live ads on your plan{lastSync ? ` · results updated ${ago(lastSync)}` : ''}</p>
        </div>
        <div className="wrap">
          {C.length > 0 && <SyncButton />}
          <Link href="/ads/new" className="btn primary"><Icon name="spark" size={18} /> New ad</Link>
        </div>
      </div>

      {!C.length && (
        <Link href="/settings#connections" className="card raised row" style={{ alignItems: 'center' }}>
          <div>
            <h3>Connect your ad accounts</h3>
            <p className="muted small" style={{ marginTop: 4 }}>Link Facebook and Instagram, Google or TikTok so GROW can launch ads and pull in results automatically.</p>
          </div>
          <Icon name="arrow" />
        </Link>
      )}

      {A.length ? (
        <div className="grid">
          {A.map((a) => {
            const x = attr.get(a.id);
            const spend = Number(a.spend) || 0;
            return (
              <Link key={a.id} href={`/ads/${a.id}`} className="item stack tight" style={{ padding: 16 }}>
                <div className="row">
                  <span className="pill">{PLATFORM_NAMES[a.platform]}</span>
                  <span className={`pill ${a.status}`}><span className="dot" />{a.status[0].toUpperCase() + a.status.slice(1)}</span>
                </div>
                <div className="adprev" style={{ border: 0, padding: 0 }}>
                  <div className="h">{a.headline}</div>
                  <div className="b small">{a.body}</div>
                </div>
                <div className="cols-2 tiny" style={{ borderTop: '1px solid var(--line)', paddingTop: 10 }}>
                  <div><span className="muted">Spent</span><br /><b className="num">{money(spend)}</b></div>
                  <div><span className="muted">Won jobs</span><br /><b className="num">{x?.won ?? 0} · {money(x?.revenue ?? 0)}</b></div>
                  <div><span className="muted">Clicks</span><br /><b className="num">{a.clicks}</b></div>
                  <div><span className="muted">Return</span><br /><b className={`num ${x && x.profit < 0 ? 'neg' : ''}`}>{x?.roas == null ? '—' : `${x.roas.toFixed(1)}x`}</b></div>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="empty">
          <h3>No ads yet</h3>
          <p>Tell GROW what you want more of and it will write three ad options for you.</p>
          <Link href="/ads/new" className="btn primary"><Icon name="spark" size={18} /> Write my first ad</Link>
        </div>
      )}
    </div>
  );
}
