import 'server-only';
import { supabaseAdmin } from './supabase/admin';
import { getToken, saveToken } from './tokens';
import { campaignResults } from './meta';
import { googleCampaignResults, refreshGoogleToken } from './google';
import { tiktokCampaignResults } from './tiktok';
import type { Platform } from './types';

type Row = { id: string; name: string; status: 'live' | 'paused'; spend: number; clicks: number; leads: number };

// Pulls the latest spend, clicks and leads from each connected platform into the ads table.
// Campaigns created outside GROW are imported too, so the owner can link leads to them.
export async function syncBusiness(businessId: string) {
  const db = supabaseAdmin();
  const { data: conns } = await db.from('ad_connections').select('*').eq('business_id', businessId);
  const results: { platform: Platform; ok: boolean; error?: string; count?: number }[] = [];

  for (const c of conns ?? []) {
    const platform = c.platform as Platform;
    try {
      const tok = await getToken(businessId, platform);
      if (!tok || !c.account_id) throw new Error('Not fully connected');
      let rows: Row[] = [];
      if (platform === 'meta') rows = await campaignResults(tok.access_token, c.account_id);
      if (platform === 'google') {
        let access = tok.access_token;
        if (tok.expires_at && new Date(tok.expires_at).getTime() < Date.now() + 60_000 && tok.refresh_token) {
          const fresh = await refreshGoogleToken(tok.refresh_token);
          await saveToken(businessId, 'google', { access_token: fresh.access_token, refresh_token: tok.refresh_token, expires_in: fresh.expires_in });
          access = fresh.access_token;
        }
        rows = await googleCampaignResults(access, c.account_id);
      }
      if (platform === 'tiktok') rows = await tiktokCampaignResults(tok.access_token, c.account_id);

      const now = new Date().toISOString();
      for (const r of rows) {
        const { data: existing } = await db
          .from('ads')
          .select('id')
          .eq('business_id', businessId)
          .eq('platform', platform)
          .eq('external_campaign_id', r.id)
          .maybeSingle();
        const metrics = { spend: r.spend, clicks: r.clicks, platform_leads: r.leads, status: r.status, last_synced_at: now };
        if (existing) await db.from('ads').update(metrics).eq('id', existing.id);
        else
          await db.from('ads').insert({
            business_id: businessId,
            platform,
            external_campaign_id: r.id,
            headline: r.name.slice(0, 80),
            body: 'Imported from your ad account',
            ...metrics,
          });
      }
      await db.from('ad_connections').update({ last_synced_at: now, status: 'connected' }).eq('id', c.id);
      results.push({ platform, ok: true, count: rows.length });
    } catch (e: any) {
      await db.from('ad_connections').update({ status: 'error' }).eq('id', c.id);
      results.push({ platform, ok: false, error: String(e?.message || e).slice(0, 200) });
    }
  }
  return results;
}
