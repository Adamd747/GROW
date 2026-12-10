import 'server-only';

// Google Ads API: connect an account and import campaign results.
// Production use needs Google Ads API access approval (Basic or Standard).
// Google has been changing how API access is granted, so check the current
// requirements at developers.google.com/google-ads/api before you apply.

const V = () => process.env.GOOGLE_ADS_API_VERSION || 'v18';

export function googleAuthUrl(state: string, redirectUri: string) {
  const p = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'https://www.googleapis.com/auth/adwords',
    access_type: 'offline',
    prompt: 'consent',
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${p}`;
}

async function tokenRequest(body: Record<string, string>) {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!, ...body }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error_description || 'Google sign-in failed');
  return json as { access_token: string; refresh_token?: string; expires_in: number };
}

export const exchangeGoogleCode = (code: string, redirectUri: string) =>
  tokenRequest({ code, redirect_uri: redirectUri, grant_type: 'authorization_code' });

export const refreshGoogleToken = (refreshToken: string) => tokenRequest({ refresh_token: refreshToken, grant_type: 'refresh_token' });

function headers(token: string) {
  const h: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    'developer-token': process.env.GOOGLE_ADS_DEVELOPER_TOKEN || '',
    'Content-Type': 'application/json',
  };
  if (process.env.GOOGLE_ADS_LOGIN_CUSTOMER_ID) h['login-customer-id'] = process.env.GOOGLE_ADS_LOGIN_CUSTOMER_ID.replace(/-/g, '');
  return h;
}

export async function listGoogleCustomers(token: string) {
  const res = await fetch(`https://googleads.googleapis.com/${V()}/customers:listAccessibleCustomers`, { headers: headers(token) });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error?.message || 'Could not list Google Ads accounts');
  return (json.resourceNames as string[]).map((r) => r.split('/')[1]);
}

export async function googleCampaignResults(token: string, customerId: string) {
  const res = await fetch(`https://googleads.googleapis.com/${V()}/customers/${customerId}/googleAds:search`, {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify({
      query:
        'SELECT campaign.id, campaign.name, campaign.status, metrics.cost_micros, metrics.clicks, metrics.conversions ' +
        'FROM campaign WHERE campaign.status != REMOVED AND segments.date DURING LAST_30_DAYS',
    }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error?.message || 'Could not read Google Ads results');
  const rows: any[] = json.results ?? [];
  const byId = new Map<string, { id: string; name: string; status: 'live' | 'paused'; spend: number; clicks: number; leads: number }>();
  for (const r of rows) {
    const id = String(r.campaign.id);
    const x = byId.get(id) ?? { id, name: r.campaign.name, status: r.campaign.status === 'ENABLED' ? 'live' : 'paused', spend: 0, clicks: 0, leads: 0 };
    x.spend += Number(r.metrics?.costMicros || 0) / 1e6;
    x.clicks += Number(r.metrics?.clicks || 0);
    x.leads += Math.round(Number(r.metrics?.conversions || 0));
    byId.set(id, x);
  }
  return [...byId.values()];
}
