import 'server-only';
import crypto from 'crypto';
import { supabaseAdmin } from './supabase/admin';
import type { Platform } from './types';

export async function saveToken(businessId: string, platform: Platform, t: { access_token: string; refresh_token?: string | null; expires_in?: number | null }) {
  const db = supabaseAdmin();
  const { error } = await db.from('ad_tokens').upsert({
    business_id: businessId,
    platform,
    access_token: t.access_token,
    refresh_token: t.refresh_token ?? null,
    expires_at: t.expires_in ? new Date(Date.now() + t.expires_in * 1000).toISOString() : null,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}

export async function getToken(businessId: string, platform: Platform) {
  const db = supabaseAdmin();
  const { data } = await db.from('ad_tokens').select('*').eq('business_id', businessId).eq('platform', platform).maybeSingle();
  return data as { access_token: string; refresh_token: string | null; expires_at: string | null } | null;
}

export async function saveConnection(
  businessId: string,
  platform: Platform,
  c: { account_id?: string | null; account_name?: string | null; page_id?: string | null; page_name?: string | null; status?: string },
) {
  const db = supabaseAdmin();
  const { error } = await db
    .from('ad_connections')
    .upsert({ business_id: businessId, platform, status: 'connected', ...c }, { onConflict: 'business_id,platform' });
  if (error) throw error;
}

export async function removeConnection(businessId: string, platform: Platform) {
  const db = supabaseAdmin();
  await db.from('ad_tokens').delete().eq('business_id', businessId).eq('platform', platform);
  await db.from('ad_connections').delete().eq('business_id', businessId).eq('platform', platform);
}

// Signed state value for OAuth redirects, so a callback can't be forged.
const SECRET = () => process.env.SUPABASE_SERVICE_ROLE_KEY || 'dev-secret';

export function makeState(businessId: string) {
  const payload = `${businessId}.${Date.now()}`;
  const sig = crypto.createHmac('sha256', SECRET()).update(payload).digest('hex').slice(0, 32);
  return Buffer.from(`${payload}.${sig}`).toString('base64url');
}

export function readState(state: string | null): string | null {
  if (!state) return null;
  const [bid, ts, sig] = Buffer.from(state, 'base64url').toString().split('.');
  if (!bid || !ts || !sig) return null;
  const expect = crypto.createHmac('sha256', SECRET()).update(`${bid}.${ts}`).digest('hex').slice(0, 32);
  if (sig !== expect || Date.now() - Number(ts) > 15 * 60 * 1000) return null;
  return bid;
}
