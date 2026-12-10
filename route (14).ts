import { NextResponse } from 'next/server';
import { getBusinessForApi } from '@/lib/business';
import { searchCities } from '@/lib/meta';
import { getToken } from '@/lib/tokens';
import { fail } from '@/lib/api';

export async function GET(req: Request) {
  const ctx = await getBusinessForApi();
  if (!ctx) return fail('Please sign in again.', 401);
  const q = (new URL(req.url).searchParams.get('q') || '').slice(0, 60);
  if (!q) return NextResponse.json({ cities: [] });
  const tok = await getToken(ctx.business.id, 'meta');
  if (!tok) return fail('Meta is not connected.');
  try {
    const cities = await searchCities(tok.access_token, q);
    return NextResponse.json({ cities: cities.map((c) => ({ key: c.key, name: c.name, region: c.region })) });
  } catch (e: any) {
    return fail(e?.message || 'Could not search cities.', 502);
  }
}
