import { NextResponse } from 'next/server';
import { getBusinessForApi } from '@/lib/business';
import { googleAuthUrl } from '@/lib/google';
import { makeState } from '@/lib/tokens';
import { appUrl } from '@/lib/api';

export async function GET() {
  const ctx = await getBusinessForApi();
  if (!ctx) return NextResponse.redirect(appUrl('/login'));
  if (!process.env.GOOGLE_CLIENT_ID) return NextResponse.redirect(appUrl('/settings?error=' + encodeURIComponent('Google Ads is not set up yet.') + '#connections'));
  return NextResponse.redirect(googleAuthUrl(makeState(ctx.business.id), appUrl('/api/google/callback')));
}
