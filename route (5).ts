import { NextResponse } from 'next/server';
import { getBusinessForApi } from '@/lib/business';
import { writeAds } from '@/lib/ai';
import { fail, limited } from '@/lib/api';

export async function POST(req: Request) {
  const ctx = await getBusinessForApi();
  if (!ctx) return fail('Please sign in again.', 401);
  if (limited(`ads:${ctx.business.id}`, 10)) return fail('Too many requests. Wait a minute and try again.', 429);
  const { platform, goal } = await req.json().catch(() => ({}));
  if (!goal || typeof goal !== 'string') return fail('Say what the ad should promote.');
  try {
    const options = await writeAds(ctx.business, ['meta', 'google', 'tiktok'].includes(platform) ? platform : 'meta', goal);
    return NextResponse.json({ options });
  } catch {
    return fail('Could not write ads right now. Try again.', 502);
  }
}
