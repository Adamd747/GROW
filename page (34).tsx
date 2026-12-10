import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';
import { Mark } from '@/components/Icon';
import { createBusiness } from '@/app/actions';
import { SubmitButton } from '@/components/SubmitButton';

export const metadata = { title: 'Set up your business' };

export default async function Onboarding({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect('/login');
  const { data: existing } = await supabase.from('businesses').select('id').eq('owner_id', data.user.id).maybeSingle();
  if (existing) redirect('/dashboard');
  const { error } = await searchParams;

  return (
    <main className="center-page">
      <form action={createBusiness} className="card raised stack" style={{ width: 'min(560px, 100%)' }}>
        <div className="brand"><Mark />GROW</div>
        <div className="steps" aria-hidden="true"><i className="on" /><i /><i /></div>
        <div>
          <h1 style={{ fontSize: 28 }}>Tell GROW about your business</h1>
          <p className="muted" style={{ marginTop: 6 }}>GROW uses this to write ads and messages that sound like you. You can change it any time.</p>
        </div>
        <div className="field">
          <label htmlFor="name">Business name</label>
          <input id="name" name="name" required placeholder="Summit Roofing" autoComplete="organization" />
        </div>
        <div className="cols-2">
          <div className="field">
            <label htmlFor="industry">Type of business</label>
            <input id="industry" name="industry" required placeholder="Roofing" list="industries" />
            <datalist id="industries">
              {['Roofing', 'HVAC', 'Plumbing', 'Electrical', 'Landscaping', 'Painting', 'Cleaning', 'Pest control', 'Remodeling', 'Restaurant', 'Catering'].map((x) => <option key={x} value={x} />)}
            </datalist>
          </div>
          <div className="field">
            <label htmlFor="service_area">Where you work</label>
            <input id="service_area" name="service_area" required placeholder="Worcester, MA" />
          </div>
        </div>
        <div className="field">
          <label htmlFor="offer">What do you want more customers for?</label>
          <textarea id="offer" name="offer" required placeholder="Roof repairs and full replacements, with free inspections" />
        </div>
        <div className="field">
          <label htmlFor="ideal_customer">Who is your ideal customer?</label>
          <input id="ideal_customer" name="ideal_customer" placeholder="Homeowners with roofs over 15 years old" />
        </div>
        <div className="cols-2">
          <div className="field">
            <label htmlFor="monthly_budget">Monthly ad budget ($)</label>
            <input id="monthly_budget" name="monthly_budget" inputMode="decimal" placeholder="1000" />
          </div>
          <div className="field">
            <label htmlFor="phone">Business phone</label>
            <input id="phone" name="phone" inputMode="tel" placeholder="(508) 555-0100" autoComplete="tel" />
          </div>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <SubmitButton className="btn primary block">Continue</SubmitButton>
      </form>
    </main>
  );
}
