import 'server-only';

// TikTok Marketing API: connect an advertiser account and import campaign results.
// Requires an approved TikTok for Business developer app.

const API = 'https://business-api.tiktok.com/open_api/v1.3';

export function tiktokAuthUrl(state: string, redirectUri: string) {
  const p = new URLSearchParams({ app_id: process.env.TIKTOK_APP_ID!, state, redirect_uri: redirectUri });
  return `https://business-api.tiktok.com/portal/auth?${p}`;
}

export async function exchangeTiktokCode(authCode: string) {
  const res = await fetch(`${API}/oauth2/access_token/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ app_id: process.env.TIKTOK_APP_ID, secret: process.env.TIKTOK_APP_SECRET, auth_code: authCode }),
  });
  const json = await res.json();
  if (json.code !== 0) throw new Error(json.message || 'TikTok sign-in failed');
  return { access_token: json.data.access_token as string, advertiser_ids: (json.data.advertiser_ids ?? []) as string[] };
}

export async function tiktokCampaignResults(token: string, advertiserId: string) {
  const p = new URLSearchParams({
    advertiser_id: advertiserId,
    report_type: 'BASIC',
    data_level: 'AUCTION_CAMPAIGN',
    dimensions: JSON.stringify(['campaign_id']),
    metrics: JSON.stringify(['campaign_name', 'spend', 'clicks', 'conversion']),
    query_lifetime: 'true',
    page_size: '200',
  });
  const res = await fetch(`${API}/report/integrated/get/?${p}`, { headers: { 'Access-Token': token } });
  const json = await res.json();
  if (json.code !== 0) throw new Error(json.message || 'Could not read TikTok results');
  return (json.data?.list ?? []).map((r: any) => ({
    id: String(r.dimensions.campaign_id),
    name: String(r.metrics.campaign_name || 'TikTok campaign'),
    status: 'live' as const,
    spend: Number(r.metrics.spend || 0),
    clicks: Number(r.metrics.clicks || 0),
    leads: Number(r.metrics.conversion || 0),
  }));
}
