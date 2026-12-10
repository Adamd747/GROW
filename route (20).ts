import { NextResponse } from 'next/server';
import { getBusinessForApi } from '@/lib/business';
import { launchCampaign, type LaunchInput } from '@/lib/meta';
import { getToken } from '@/lib/tokens';
import { fail, limited } from '@/lib/api';
import { planFor } from '@/lib/plans';
import type { Ad } from '@/lib/types';

const CTAS: LaunchInput['cta'][] = ['LEARN_MORE', 'GET_QUOTE', 'CONTACT_US', 'SIGN_UP', 'CALL_NOW', 'SHOP_NOW'];

export async function POST(req: Request) {
  const ctx = await getBusinessForApi();
  if (!ctx) return fail('Please sign in again.', 401);
  if (!planFor(ctx.business.plan)) return fail('Start a plan to launch ads from GROW.', 403);
  if (limited(`launch:${ctx.business.id}`, 5)) return fail('Too many launches at once. Wait a minute.', 429);
  const b = await req.json().catch(() => ({}));

  const { data: ad } = await ctx.supabase.from('ads').select('*').eq('id', b.adId).maybeSingle();
  if (!ad) return fail('Ad not found.', 404);
  const a = ad as Ad;
  if (a.external_campaign_id) return fail('This ad is already launched.');

  const { data: conn } = await ctx.supabase.from('ad_connections').select('*').eq('business_id', ctx.business.id).eq('platform', 'meta').maybeSingle();
  const tok = await getToken(ctx.business.id, 'meta');
  if (!conn?.account_id || !conn?.page_id || !tok) return fail('Connect your Meta ad account and Facebook Page in Settings first.');

  const link = String(b.link || '');
  const imageUrl = String(b.imageUrl || '');
  if (!/^https:\/\/\S+$/.test(link) || !/^https:\/\/\S+$/.test(imageUrl)) return fail('The landing page and image must be https:// links.');
  const budget = Number(b.budget);
  if (!(budget >= 1 && budget <= 10000)) return fail('Enter a daily budget between $1 and $10,000.');
  const ageMin = Math.min(65, Math.max(18, Math.round(Number(b.ageMin) || 18)));
  const ageMax = Math.min(65, Math.max(ageMin, Math.round(Number(b.ageMax) || 65)));

  try {
    const { campaignId } = await launchCampaign(tok.access_token, {
      adAccountId: conn.account_id,
      pageId: conn.page_id,
      name: `GROW · ${a.headline.slice(0, 40)}`,
      headline: a.headline,
      body: a.body,
      link,
      imageUrl,
      cta: CTAS.includes(b.cta) ? b.cta : 'LEARN_MORE',
      dailyBudget: budget,
      cityKey: String(b.cityKey || ''),
      radiusMiles: Number(b.radius) || 15,
      ageMin,
      ageMax,
      instagram: b.instagram !== false,
    });
    await ctx.supabase.from('ads').update({ external_campaign_id: campaignId, status: 'paused', daily_budget: budget }).eq('id', a.id);
    return NextResponse.json({ ok: true, campaignId });
  } catch (e: any) {
    return fail(`Meta said: ${e?.message || 'the campaign could not be created'}. Check Meta Ads Manager before trying again, in case part of it was created.`, 502);
  }
}
