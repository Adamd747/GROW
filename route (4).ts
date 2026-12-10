import { NextResponse } from 'next/server';
import { getBusinessForApi } from '@/lib/business';
import { draftMessage, type MessageKind } from '@/lib/ai';
import { fail, limited } from '@/lib/api';
import type { Activity, Lead } from '@/lib/types';

const KINDS: MessageKind[] = ['first', 'quote', 'booked', 'review', 'winback'];

export async function POST(req: Request) {
  const ctx = await getBusinessForApi();
  if (!ctx) return fail('Please sign in again.', 401);
  if (limited(`draft:${ctx.business.id}`, 20)) return fail('Too many requests. Wait a minute and try again.', 429);
  const { leadId, kind } = await req.json().catch(() => ({}));
  const { data: lead } = await ctx.supabase.from('leads').select('*').eq('id', leadId).maybeSingle();
  if (!lead) return fail('Lead not found.', 404);
  const { data: acts } = await ctx.supabase.from('activities').select('*').eq('lead_id', leadId).order('created_at', { ascending: false }).limit(6);
  try {
    const text = await draftMessage(ctx.business, lead as Lead, KINDS.includes(kind) ? kind : 'first', (acts ?? []) as Activity[]);
    return NextResponse.json({ text });
  } catch {
    return fail('Could not write a message right now. Try again.', 502);
  }
}
