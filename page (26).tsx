import Link from 'next/link';
import { requireBusiness } from '@/lib/business';
import { planFor } from '@/lib/plans';
import { smsEnabled } from '@/lib/sms';
import { ago } from '@/lib/format';
import { appUrl } from '@/lib/api';
import { PLATFORM_NAMES, type AdConnection, type Platform } from '@/lib/types';
import { Icon } from '@/components/Icon';
import { SubmitButton } from '@/components/SubmitButton';
import { CopyField } from '@/components/CopyField';
import { MetaPicker } from '@/components/MetaPicker';
import { updateBusiness, signOut, deleteAccount, disconnectPlatform } from '@/app/actions';

export const metadata = { title: 'Settings' };

export default async function Settings({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string; connected?: string }> }) {
  const sp = await searchParams;
  const { supabase, business, user } = await requireBusiness();
  const { data: conns } = await supabase.from('ad_connections').select('*').eq('business_id', business.id);
  const C = new Map(((conns ?? []) as AdConnection[]).map((c) => [c.platform, c]));
  const plan = planFor(business.plan);
  const inbound = appUrl(`/api/leads/inbound?key=${business.lead_webhook_key}`);
  const formSnippet = `<form action="${inbound}" method="post">
  <input name="name" placeholder="Name" required>
  <input name="phone" placeholder="Phone">
  <input name="email" type="email" placeholder="Email">
  <textarea name="message" placeholder="What do you need?"></textarea>
  <input name="company_website" style="display:none" tabindex="-1" autocomplete="off">
  <input type="hidden" name="redirect" value="https://YOUR-SITE.com/thank-you">
  <button>Request a quote</button>
</form>`;

  return (
    <div className="stack" style={{ maxWidth: 820 }}>
      <h1>Settings</h1>
      {sp.saved && <div className="banner"><Icon name="check" size={18} /> Saved.</div>}
      {sp.connected && <div className="banner"><Icon name="check" size={18} /> {sp.connected}</div>}
      {sp.error && <div className="banner bad">{sp.error}</div>}

      <section className="card stack" id="billing">
        <div className="row">
          <h2>Plan</h2>
          {plan ? <span className={`pill ${business.plan_status === 'past_due' ? 'late' : 'won'}`}>{business.plan_status === 'trialing' ? 'Free trial' : business.plan_status === 'past_due' ? 'Payment due' : 'Active'}</span> : <span className="pill">No plan</span>}
        </div>
        <p className="muted">{plan ? `${plan.name}, $${plan.price}/month. Up to ${plan.liveAds} live ads.` : 'Pick a plan to launch ads and unlock the assistant.'}</p>
        <div className="wrap">
          <Link href="/plans" className="btn primary">{plan ? 'Change plan' : 'See plans'}</Link>
          {business.stripe_customer_id && (
            <form action="/api/stripe/portal" method="post"><button className="btn">Billing and invoices</button></form>
          )}
        </div>
      </section>

      <section className="card stack" id="connections">
        <h2>Ad accounts</h2>
        <p className="muted small">Connect each platform so GROW can launch ads and pull in spend, clicks and leads every day.</p>
        {(['meta', 'google', 'tiktok'] as Platform[]).map((p) => {
          const c = C.get(p);
          return (
            <div key={p} className="item stack tight">
              <div className="row">
                <div>
                  <div className="t">{PLATFORM_NAMES[p]}</div>
                  <div className="tiny muted">
                    {c ? [c.account_name, c.page_name, c.last_synced_at ? `updated ${ago(c.last_synced_at)}` : ''].filter(Boolean).join(' · ') : p === 'meta' ? 'Launch ads and track results' : 'Track results'}
                  </div>
                </div>
                {c ? (
                  <span className={`pill ${c.status === 'error' ? 'error' : 'won'}`}>{c.status === 'error' ? 'Needs attention' : 'Connected'}</span>
                ) : (
                  <a href={`/api/${p}/connect`} className="btn sm primary">Connect</a>
                )}
              </div>
              {c && (
                <div className="wrap">
                  {p === 'meta' && <MetaPicker />}
                  {c.status === 'error' && <a href={`/api/${p}/connect`} className="btn sm">Reconnect</a>}
                  <form action={disconnectPlatform}>
                    <input type="hidden" name="platform" value={p} />
                    <button className="btn sm ghost">Disconnect</button>
                  </form>
                </div>
              )}
            </div>
          );
        })}
      </section>

      <section className="card stack">
        <h2>Business profile</h2>
        <form action={updateBusiness} className="stack">
          <div className="field"><label htmlFor="s-name">Business name</label><input id="s-name" name="name" defaultValue={business.name} required /></div>
          <div className="cols-2">
            <div className="field"><label htmlFor="s-ind">Type of business</label><input id="s-ind" name="industry" defaultValue={business.industry ?? ''} /></div>
            <div className="field"><label htmlFor="s-area">Where you work</label><input id="s-area" name="service_area" defaultValue={business.service_area ?? ''} /></div>
          </div>
          <div className="field"><label htmlFor="s-offer">What you want more customers for</label><textarea id="s-offer" name="offer" defaultValue={business.offer ?? ''} /></div>
          <div className="field"><label htmlFor="s-cust">Ideal customer</label><input id="s-cust" name="ideal_customer" defaultValue={business.ideal_customer ?? ''} /></div>
          <div className="cols-2">
            <div className="field"><label htmlFor="s-budget">Monthly ad budget ($)</label><input id="s-budget" name="monthly_budget" inputMode="decimal" defaultValue={Number(business.monthly_budget) || ''} /></div>
            <div className="field"><label htmlFor="s-phone">Business phone</label><input id="s-phone" name="phone" inputMode="tel" defaultValue={business.phone ?? ''} /></div>
          </div>
          <div className="item stack tight">
            <label className="toggle">
              <input type="checkbox" name="auto_text_new_leads" defaultChecked={business.auto_text_new_leads} disabled={!plan?.autoText || !smsEnabled()} />
              Text new leads back instantly
            </label>
            <p className="tiny muted">
              {!smsEnabled()
                ? 'Texting is not set up yet. Add your Twilio keys to turn this on.'
                : !plan?.autoText
                  ? 'Included on the Growth and Pro plans.'
                  : 'When a lead with a phone number comes in, GROW sends a friendly reply within seconds and starts the conversation for you.'}
            </p>
          </div>
          <SubmitButton className="btn primary">Save profile</SubmitButton>
        </form>
      </section>

      <section className="card stack">
        <h2>Get leads from your website</h2>
        <p className="muted small">Send leads from your website form, Zapier or any lead tool straight into your CRM. Keep this link private.</p>
        <CopyField label="Your lead link" value={inbound} />
        <details>
          <summary className="link" style={{ cursor: 'pointer' }}>Show a ready-made website form</summary>
          <div style={{ marginTop: 10 }}><CopyField label="Paste this into your website" value={formSnippet} multiline /></div>
        </details>
      </section>

      <section className="card stack">
        <h2>Account</h2>
        <p className="muted small">Signed in as {user.email}</p>
        <div className="wrap">
          <form action={signOut}><button className="btn"><Icon name="logout" size={18} /> Sign out</button></form>
          <Link href="/privacy" className="btn ghost">Privacy policy</Link>
        </div>
        <details>
          <summary className="neg" style={{ cursor: 'pointer', fontWeight: 600 }}>Delete my account and data</summary>
          <form action={deleteAccount} className="stack tight" style={{ marginTop: 12 }}>
            <p className="small muted">This permanently deletes your business, leads, ads, follow-ups and ad connections. Cancel your plan in Billing first. Type DELETE to confirm.</p>
            <input name="confirm" placeholder="DELETE" aria-label="Type DELETE to confirm" autoComplete="off" />
            <SubmitButton className="btn danger" pendingText="Deleting">Delete everything</SubmitButton>
          </form>
        </details>
      </section>
    </div>
  );
}
