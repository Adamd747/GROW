import { NextResponse } from 'next/server';
import { getBusinessForApi } from '@/lib/business';
import { stripe } from '@/lib/stripe';
import { stripePriceFor, PLANS } from '@/lib/plans';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { appUrl } from '@/lib/api';

// Starts Stripe Checkout for a plan, with a 7-day free trial.
export async function POST(req: Request) {
  const ctx = await getBusinessForApi();
  if (!ctx) return NextResponse.redirect(appUrl('/login'), 303);
  const form = await req.formData();
  const plan = PLANS.find((p) => p.id === form.get('plan'));
  const price = plan && stripePriceFor(plan.id);
  if (!plan || !price || !process.env.STRIPE_SECRET_KEY) {
    return NextResponse.redirect(appUrl('/plans?error=' + encodeURIComponent('Billing is not set up yet. Add your Stripe keys and price IDs.')), 303);
  }

  let customer = ctx.business.stripe_customer_id;
  if (!customer) {
    const c = await stripe.customers.create({ email: ctx.user.email, name: ctx.business.name, metadata: { business_id: ctx.business.id } });
    customer = c.id;
    await supabaseAdmin().from('businesses').update({ stripe_customer_id: customer }).eq('id', ctx.business.id);
  }

  // Already subscribed: send them to the billing portal to switch plans.
  if (ctx.business.stripe_subscription_id && ['active', 'trialing', 'past_due'].includes(ctx.business.plan_status)) {
    const portal = await stripe.billingPortal.sessions.create({ customer, return_url: appUrl('/settings#billing') });
    return NextResponse.redirect(portal.url, 303);
  }

  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    customer,
    line_items: [{ price, quantity: 1 }],
    subscription_data: { trial_period_days: 7, metadata: { business_id: ctx.business.id } },
    allow_promotion_codes: true,
    success_url: appUrl('/dashboard?welcome=1'),
    cancel_url: appUrl('/plans'),
    metadata: { business_id: ctx.business.id },
  });
  return NextResponse.redirect(session.url!, 303);
}
