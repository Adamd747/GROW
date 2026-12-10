import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { syncBusiness } from '@/lib/sync';

// Runs on a schedule (see vercel.json) to refresh every connected account's results.
export const maxDuration = 300;

export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const db = supabaseAdmin();
  const { data } = await db.from('ad_connections').select('business_id').eq('status', 'connected');
  const ids: string[] = [...new Set<string>((data ?? []).map((r: { business_id: string }) => r.business_id))];
  let ok = 0;
  for (const id of ids) {
    const r = await syncBusiness(id).catch(() => []);
    if (r.every((x) => x.ok)) ok++;
  }
  return NextResponse.json({ businesses: ids.length, ok });
}
