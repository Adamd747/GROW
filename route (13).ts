import { NextResponse } from 'next/server';
import { getBusinessForApi } from '@/lib/business';
import { stripe } from '@/lib/stripe';
import { appUrl } from '@/lib/api';

export async function POST() {
  const ctx = await getBusinessForApi();
  if (!ctx) return NextResponse.redirect(appUrl('/login'), 303);
  if (!ctx.business.stripe_customer_id) return NextResponse.redirect(appUrl('/plans'), 303);
  const portal = await stripe.billingPortal.sessions.create({ customer: ctx.business.stripe_customer_id, return_url: appUrl('/settings#billing') });
  return NextResponse.redirect(portal.url, 303);
}
