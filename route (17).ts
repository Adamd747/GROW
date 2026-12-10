import { NextResponse } from 'next/server';
import { getBusinessForApi } from '@/lib/business';
import { setCampaignStatus } from '@/lib/meta';
import { getToken } from '@/lib/tokens';
import { fail } from '@/lib/api';
import { planFor } from '@/lib/plans';

// Turns a GROW-created Meta campaign on or off.
export async function POST(req: Request) {
  const ctx = await getBusinessForApi();
  if (!ctx) return fail('Please sign in again.', 401);
  const { adId, on } = await req.json().catch(() => ({}));
  const { data: ad } = await ctx.supabase.from('ads').select('*').eq('id', adId).maybeSingle();
  if (!ad?.external_campaign_id) return fail('This ad has not been launched yet.');
  const tok = await getToken(ctx.business.id, 'meta');
  if (!tok) return fail('Reconnect Meta in Settings.');

  if (on) {
    const plan = planFor(ctx.business.plan);
    const { count } = await ctx.supabase.from('ads').select('id', { count: 'exact', head: true }).eq('business_id', ctx.business.id).eq('status', 'live');
    if ((count ?? 0) >= (plan?.liveAds ?? 0)) return fail(`Your plan allows ${plan?.liveAds ?? 0} live ads. Pause one or upgrade.`, 403);
  }
  try {
    await setCampaignStatus(tok.access_token, ad.external_campaign_id, on ? 'ACTIVE' : 'PAUSED');
    await ctx.supabase.from('ads').update({ status: on ? 'live' : 'paused' }).eq('id', ad.id);
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return fail(e?.message || 'Meta did not accept the change.', 502);
  }
}
