import type { PlanId } from './types';

export interface Plan {
  id: Exclude<PlanId, 'none'>;
  name: string;
  price: number;
  liveAds: number;
  assistant: boolean;
  autoText: boolean;
  features: string[];
}

export const PLANS: Plan[] = [
  {
    id: 'starter',
    name: 'Starter',
    price: 29,
    liveAds: 2,
    assistant: false,
    autoText: false,
    features: ['AI ad writer', 'Up to 2 live ads', 'Full CRM with follow-ups', 'Profit and revenue tracking'],
  },
  {
    id: 'growth',
    name: 'Growth',
    price: 79,
    liveAds: 10,
    assistant: true,
    autoText: true,
    features: ['Everything in Starter', 'Up to 10 live ads', 'Instant text reply to new leads', 'AI assistant that knows your numbers'],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 149,
    liveAds: 50,
    assistant: true,
    autoText: true,
    features: ['Everything in Growth', 'Up to 50 live ads', 'Google and TikTok reporting', 'Priority support'],
  },
];

export function planFor(id: PlanId) {
  return PLANS.find((p) => p.id === id) ?? null;
}

export function stripePriceFor(id: Plan['id']) {
  return {
    starter: process.env.STRIPE_PRICE_STARTER,
    growth: process.env.STRIPE_PRICE_GROWTH,
    pro: process.env.STRIPE_PRICE_PRO,
  }[id];
}
