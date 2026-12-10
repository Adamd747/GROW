import 'server-only';
import Stripe from 'stripe';

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_missing');

export function planFromPrice(priceId: string | undefined | null) {
  if (!priceId) return 'none' as const;
  if (priceId === process.env.STRIPE_PRICE_STARTER) return 'starter' as const;
  if (priceId === process.env.STRIPE_PRICE_GROWTH) return 'growth' as const;
  if (priceId === process.env.STRIPE_PRICE_PRO) return 'pro' as const;
  return 'none' as const;
}
