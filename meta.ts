import 'server-only';
import crypto from 'crypto';

// Meta Marketing API (Facebook + Instagram ads).
// Needs Advanced Access to ads_management and ads_read through Meta App Review before
// other businesses can connect. Until then it works with your own test accounts.

const V = () => process.env.META_API_VERSION || 'v21.0';
const GRAPH = () => `https://graph.facebook.com/${V()}`;

export const META_SCOPES = ['ads_management', 'ads_read', 'business_management', 'pages_show_list', 'pages_read_engagement'];

export function metaAuthUrl(state: string, redirectUri: string) {
  const p = new URLSearchParams({
    client_id: process.env.META_APP_ID!,
    redirect_uri: redirectUri,
    state,
    scope: META_SCOPES.join(','),
    response_type: 'code',
  });
  return `https://www.facebook.com/${V()}/dialog/oauth?${p}`;
}

async function call<T = any>(path: string, token: string, init?: { method?: 'GET' | 'POST'; params?: Record<string, unknown> }): Promise<T> {
  const method = init?.method ?? 'GET';
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(init?.params ?? {})) {
    if (v === undefined || v === null) continue;
    params.set(k, typeof v === 'object' ? JSON.stringify(v) : String(v));
  }
  params.set('access_token', token);
  const url = `${GRAPH()}${path}${method === 'GET' ? `?${params}` : ''}`;
  const res = await fetch(url, method === 'POST' ? { method, body: params } : { cache: 'no-store' });
  const json = await res.json();
  if (!res.ok || json.error) throw new Error(json.error?.error_user_msg || json.error?.message || `Meta request failed (${res.status})`);
  return json as T;
}

export async function exchangeCode(code: string, redirectUri: string) {
  const q = new URLSearchParams({ client_id: process.env.META_APP_ID!, client_secret: process.env.META_APP_SECRET!, redirect_uri: redirectUri, code });
  const short = await (await fetch(`${GRAPH()}/oauth/access_token?${q}`)).json();
  if (short.error) throw new Error(short.error.message);
  // Swap for a long-lived token (about 60 days).
  const l = new URLSearchParams({
    grant_type: 'fb_exchange_token',
    client_id: process.env.META_APP_ID!,
    client_secret: process.env.META_APP_SECRET!,
    fb_exchange_token: short.access_token,
  });
  const long = await (await fetch(`${GRAPH()}/oauth/access_token?${l}`)).json();
  if (long.error) throw new Error(long.error.message);
  return { access_token: long.access_token as string, expires_in: (long.expires_in as number) ?? 60 * 86400 };
}

export async function listAdAccounts(token: string) {
  const r = await call<{ data: { id: string; name: string; account_status: number }[] }>('/me/adaccounts', token, {
    params: { fields: 'id,name,account_status', limit: 50 },
  });
  return r.data.filter((a) => a.account_status === 1);
}

export async function listPages(token: string) {
  const r = await call<{ data: { id: string; name: string }[] }>('/me/accounts', token, { params: { fields: 'id,name', limit: 50 } });
  return r.data;
}

export async function searchCities(token: string, q: string) {
  const r = await call<{ data: { key: string; name: string; region: string; country_code: string }[] }>('/search', token, {
    params: { type: 'adgeolocation', q, location_types: ['city'], country_code: 'US', limit: 8 },
  });
  return r.data;
}

const CTA_TYPES = ['LEARN_MORE', 'GET_QUOTE', 'CONTACT_US', 'SIGN_UP', 'BOOK_TRAVEL', 'CALL_NOW', 'SHOP_NOW'] as const;

export interface LaunchInput {
  adAccountId: string; // act_123
  pageId: string;
  name: string;
  headline: string;
  body: string;
  link: string;
  imageUrl: string;
  cta: (typeof CTA_TYPES)[number];
  dailyBudget: number; // dollars
  cityKey: string;
  radiusMiles: number;
  ageMin: number;
  ageMax: number;
  instagram: boolean;
}

// Creates campaign, ad set, creative and ad. Everything starts PAUSED so nothing spends
// until the owner turns it on.
export async function launchCampaign(token: string, i: LaunchInput) {
  const act = i.adAccountId.startsWith('act_') ? i.adAccountId : `act_${i.adAccountId}`;
  const campaign = await call<{ id: string }>(`/${act}/campaigns`, token, {
    method: 'POST',
    params: {
      name: i.name,
      objective: 'OUTCOME_TRAFFIC',
      status: 'PAUSED',
      special_ad_categories: [],
      is_adset_budget_sharing_enabled: false,
    },
  });
  const adset = await call<{ id: string }>(`/${act}/adsets`, token, {
    method: 'POST',
    params: {
      name: `${i.name} ad set`,
      campaign_id: campaign.id,
      daily_budget: Math.round(i.dailyBudget * 100),
      billing_event: 'IMPRESSIONS',
      optimization_goal: 'LINK_CLICKS',
      bid_strategy: 'LOWEST_COST_WITHOUT_CAP',
      destination_type: 'WEBSITE',
      status: 'PAUSED',
      targeting: {
        geo_locations: { cities: [{ key: i.cityKey, radius: Math.min(50, Math.max(10, i.radiusMiles)), distance_unit: 'mile' }] },
        age_min: i.ageMin,
        age_max: i.ageMax,
        publisher_platforms: i.instagram ? ['facebook', 'instagram'] : ['facebook'],
      },
    },
  });
  const creative = await call<{ id: string }>(`/${act}/adcreatives`, token, {
    method: 'POST',
    params: {
      name: `${i.name} creative`,
      object_story_spec: {
        page_id: i.pageId,
        link_data: {
          link: i.link,
          message: i.body,
          name: i.headline,
          picture: i.imageUrl,
          call_to_action: { type: i.cta, value: { link: i.link } },
        },
      },
    },
  });
  await call(`/${act}/ads`, token, {
    method: 'POST',
    params: { name: `${i.name} ad`, adset_id: adset.id, creative: { creative_id: creative.id }, status: 'PAUSED' },
  });
  return { campaignId: campaign.id };
}

export async function setCampaignStatus(token: string, campaignId: string, status: 'ACTIVE' | 'PAUSED') {
  await call(`/${campaignId}`, token, { method: 'POST', params: { status } });
}

// All campaigns in the account with lifetime spend, clicks and leads.
export async function campaignResults(token: string, adAccountId: string) {
  const act = adAccountId.startsWith('act_') ? adAccountId : `act_${adAccountId}`;
  const r = await call<{ data: any[] }>(`/${act}/campaigns`, token, {
    params: { fields: 'id,name,effective_status,insights.date_preset(maximum){spend,clicks,actions}', limit: 100 },
  });
  return r.data.map((c) => {
    const ins = c.insights?.data?.[0] ?? {};
    const leads = (ins.actions ?? [])
      .filter((a: any) => ['lead', 'onsite_conversion.lead_grouped', 'offsite_conversion.fb_pixel_lead'].includes(a.action_type))
      .reduce((s: number, a: any) => s + Number(a.value || 0), 0);
    return {
      id: String(c.id),
      name: String(c.name),
      status: c.effective_status === 'ACTIVE' ? ('live' as const) : ('paused' as const),
      spend: Number(ins.spend || 0),
      clicks: Number(ins.clicks || 0),
      leads,
    };
  });
}

// Verifies Meta's signed_request (used by the data deletion callback).

export function parseSignedRequest(signed: string): { user_id?: string } | null {
  const [sig, payload] = signed.split('.');
  if (!sig || !payload) return null;
  const expected = crypto.createHmac('sha256', process.env.META_APP_SECRET || '').update(payload).digest('base64url');
  if (expected !== sig.replace(/=+$/, '')) return null;
  try {
    return JSON.parse(Buffer.from(payload, 'base64url').toString());
  } catch {
    return null;
  }
}
