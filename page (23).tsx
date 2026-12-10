import Link from 'next/link';
import { requireBusiness } from '@/lib/business';
import { createLead } from '@/app/actions';
import { SubmitButton } from '@/components/SubmitButton';
import { Icon } from '@/components/Icon';
import { PLATFORM_NAMES, SOURCES, type Ad } from '@/lib/types';

export const metadata = { title: 'Add lead' };

export default async function NewLead({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { supabase, business } = await requireBusiness();
  const { data: ads } = await supabase.from('ads').select('id, platform, headline, status').eq('business_id', business.id).order('created_at', { ascending: false });
  const { error } = await searchParams;

  return (
    <div className="stack" style={{ maxWidth: 640 }}>
      <Link href="/crm" className="muted small wrap"><Icon name="back" size={16} /> CRM</Link>
      <div>
        <h1>Add a lead</h1>
        <p className="muted" style={{ marginTop: 4 }}>Add it the moment it comes in. The reply timer starts now.</p>
      </div>
      <form action={createLead} className="card stack">
        <div className="field"><label htmlFor="name">Name</label><input id="name" name="name" required autoComplete="off" placeholder="Maria Santos" /></div>
        <div className="cols-2">
          <div className="field"><label htmlFor="phone">Phone</label><input id="phone" name="phone" inputMode="tel" autoComplete="off" /></div>
          <div className="field"><label htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="off" /></div>
        </div>
        <div className="field"><label htmlFor="address">Job address</label><input id="address" name="address" autoComplete="off" /></div>
        <div className="field"><label htmlFor="need">What do they need?</label><textarea id="need" name="need" placeholder="Leak over the kitchen after the last storm" /></div>
        <div className="cols-2">
          <div className="field">
            <label htmlFor="source">Where did it come from?</label>
            <select id="source" name="source" defaultValue="Facebook">{SOURCES.map((s) => <option key={s}>{s}</option>)}</select>
          </div>
          <div className="field"><label htmlFor="value">Estimated job value ($)</label><input id="value" name="value" inputMode="decimal" placeholder="0" /></div>
        </div>
        <div className="field">
          <label htmlFor="ad_id">Which ad brought them in?</label>
          <select id="ad_id" name="ad_id" defaultValue="">
            <option value="">Not from an ad / not sure</option>
            {((ads ?? []) as Pick<Ad, 'id' | 'platform' | 'headline'>[]).map((a) => (
              <option key={a.id} value={a.id}>{PLATFORM_NAMES[a.platform]}: {a.headline.slice(0, 50)}</option>
            ))}
          </select>
          <span className="hint">Linking the ad is how GROW learns which ads bring paying jobs.</span>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <SubmitButton className="btn primary block">Add lead</SubmitButton>
      </form>
    </div>
  );
}
