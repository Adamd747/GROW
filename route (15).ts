import { NextResponse } from 'next/server';
import { getBusinessForApi } from '@/lib/business';
import { metaAuthUrl } from '@/lib/meta';
import { makeState } from '@/lib/tokens';
import { appUrl } from '@/lib/api';

export async function GET() {
  const ctx = await getBusinessForApi();
  if (!ctx) return NextResponse.redirect(appUrl('/login'));
  if (!process.env.META_APP_ID) return NextResponse.redirect(appUrl('/settings?error=' + encodeURIComponent('Meta is not set up yet. Add META_APP_ID and META_APP_SECRET.') + '#connections'));
  return NextResponse.redirect(metaAuthUrl(makeState(ctx.business.id), appUrl('/api/meta/callback')));
}
