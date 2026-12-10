import { NextResponse } from 'next/server';
import { getBusinessForApi } from '@/lib/business';
import { tiktokAuthUrl } from '@/lib/tiktok';
import { makeState } from '@/lib/tokens';
import { appUrl } from '@/lib/api';

export async function GET() {
  const ctx = await getBusinessForApi();
  if (!ctx) return NextResponse.redirect(appUrl('/login'));
  if (!process.env.TIKTOK_APP_ID) return NextResponse.redirect(appUrl('/settings?error=' + encodeURIComponent('TikTok is not set up yet.') + '#connections'));
  return NextResponse.redirect(tiktokAuthUrl(makeState(ctx.business.id), appUrl('/api/tiktok/callback')));
}
