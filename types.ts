export type Platform = 'meta' | 'google' | 'tiktok';
export type Stage = 'new' | 'contacted' | 'quoted' | 'booked' | 'won' | 'lost';
export type PlanId = 'none' | 'starter' | 'growth' | 'pro';

export interface Business {
  id: string;
  owner_id: string;
  name: string;
  industry: string | null;
  service_area: string | null;
  offer: string | null;
  ideal_customer: string | null;
  phone: string | null;
  monthly_budget: number;
  auto_text_new_leads: boolean;
  lead_webhook_key: string;
  plan: PlanId;
  plan_status: string;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  created_at: string;
}

export interface Ad {
  id: string;
  business_id: string;
  platform: Platform;
  headline: string;
  body: string;
  cta: string;
  status: 'draft' | 'live' | 'paused';
  external_campaign_id: string | null;
  daily_budget: number | null;
  spend: number;
  clicks: number;
  platform_leads: number;
  last_synced_at: string | null;
  created_at: string;
}

export interface Lead {
  id: string;
  business_id: string;
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  need: string | null;
  source: string | null;
  ad_id: string | null;
  value: number;
  stage: Stage;
  first_reply_at: string | null;
  stage_changed_at: string;
  created_at: string;
}

export interface Activity {
  id: string;
  lead_id: string;
  type: 'note' | 'call' | 'text' | 'email' | 'visit' | 'stage' | 'auto';
  body: string;
  created_at: string;
}

export interface Task {
  id: string;
  lead_id: string | null;
  title: string;
  due_at: string | null;
  done: boolean;
  created_at: string;
}

export interface AdConnection {
  platform: Platform;
  account_id: string | null;
  account_name: string | null;
  page_id?: string | null;
  page_name?: string | null;
  status: string;
  last_synced_at: string | null;
}

export const STAGES: { id: Stage; label: string }[] = [
  { id: 'new', label: 'New' },
  { id: 'contacted', label: 'Contacted' },
  { id: 'quoted', label: 'Quote sent' },
  { id: 'booked', label: 'Booked' },
  { id: 'won', label: 'Won' },
  { id: 'lost', label: 'Lost' },
];

export const PLATFORM_NAMES: Record<Platform, string> = {
  meta: 'Facebook & Instagram',
  google: 'Google',
  tiktok: 'TikTok',
};

export const SOURCES = ['Facebook', 'Instagram', 'Google', 'TikTok', 'Website form', 'Phone call', 'Referral', 'Repeat customer', 'Other'];

export function stageLabel(s: Stage) {
  return STAGES.find((x) => x.id === s)?.label ?? s;
}
