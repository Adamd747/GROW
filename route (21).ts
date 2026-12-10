import { NextResponse } from 'next/server';
import { getBusinessForApi } from '@/lib/business';
import { syncBusiness } from '@/lib/sync';
import { fail, limited } from '@/lib/api';

export async function POST() {
  const ctx = await getBusinessForApi();
  if (!ctx) return fail('Please sign in again.', 401);
  if (limited(`sync:${ctx.business.id}`, 4)) return fail('Results were just updated. Try again in a minute.', 429);
  const results = await syncBusiness(ctx.business.id);
  return NextResponse.json({ results });
}
