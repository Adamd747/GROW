import { NextResponse } from 'next/server';
import { getBusinessForApi } from '@/lib/business';
import { exchangeTiktokCode } from '@/lib/tiktok';
import { readState, saveToken, saveConnection } from '@/lib/tokens';
import { syncBusiness } from '@/lib/sync';
import { appUrl } from '@/lib/api';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const back = (msg: string, ok = false) => NextResponse.redirect(appUrl(`/settings?${ok ? 'connected' : 'error'}=${encodeURIComponent(msg)}#connections`));
  const ctx = await getBusinessForApi();
  const bid = readState(url.searchParams.get('state'));
  if (!ctx || !bid || bid !== ctx.business.id) return back('That sign-in link expired. Try connecting again.');
  const code = url.searchParams.get('auth_code') || url.searchParams.get('code');
  if (!code) return back('TikTok connection was cancelled.');
  try {
    const tok = await exchangeTiktokCode(code);
    await saveToken(bid, 'tiktok', { access_token: tok.access_token });
    const id = tok.advertiser_ids[0] ?? null;
    await saveConnection(bid, 'tiktok', { account_id: id, account_name: id ? `TikTok ${id}` : null });
    if (!id) return back('Connected, but no TikTok advertiser account was found.');
    await syncBusiness(bid).catch(() => null);
    return back('TikTok is connected.', true);
  } catch (e: any) {
    return back(e?.message || 'Could not connect to TikTok.');
  }
}
