import { NextResponse } from 'next/server';
import type Stripe from 'stripe';
import { stripe, planFromPrice } from '@/lib/stripe';
import { supabaseAdmin } from '@/lib/supabase/admin';

// Keeps each business's plan in sync with Stripe.
// In Stripe, add a webhook endpoint for https://YOUR-DOMAIN/api/stripe/webhook with these events:
// checkout.session.completed, customer.subscription.created, customer.subscription.updated, customer.subscription.deleted
export async function POST(req: Request) {
  const sig = req.headers.get('stripe-signature');
  const raw = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(raw, sig!, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch {
    return NextResponse.json({ error: 'Bad signature' }, { status: 400 });
  }

  const db = supabaseAdmin();

  async function applySubscription(sub: Stripe.Subscription) {
    const price = sub.items.data[0]?.price?.id;
    const plan = ['active', 'trialing', 'past_due'].includes(sub.status) ? planFromPrice(price) : 'none';
    const customer = typeof sub.customer === 'string' ? sub.customer : sub.customer.id;
    await db
      .from('businesses')
      .update({ plan, plan_status: sub.status, stripe_subscription_id: sub.id })
      .eq('stripe_customer_id', customer);
  }

  switch (event.type) {
    case 'checkout.session.completed': {
      const s = event.data.object as Stripe.Checkout.Session;
      if (s.subscription) {
        const sub = await stripe.subscriptions.retrieve(typeof s.subscription === 'string' ? s.subscription : s.subscription.id);
        await applySubscription(sub);
      }
      break;
    }
    case 'customer.subscription.created':
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted':
      await applySubscription(event.data.object as Stripe.Subscription);
      break;
  }
  return NextResponse.json({ received: true });
}
