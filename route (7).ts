import { NextResponse } from 'next/server';
import { getBusinessForApi } from '@/lib/business';
import { sendText, smsEnabled } from '@/lib/sms';
import { fail, limited } from '@/lib/api';
import { clean } from '@/lib/format';

export async function POST(req: Request) {
  const ctx = await getBusinessForApi();
  if (!ctx) return fail('Please sign in again.', 401);
  if (!smsEnabled()) return fail('Texting is not set up yet. Copy the message instead.', 400);
  if (limited(`sms:${ctx.business.id}`, 30)) return fail('Too many texts at once. Wait a minute.', 429);
  const { leadId, text } = await req.json().catch(() => ({}));
  const body = clean(text, 600);
  if (!body) return fail('Write a message first.');
  const { data: lead } = await ctx.supabase.from('leads').select('*').eq('id', leadId).maybeSingle();
  if (!lead?.phone) return fail('This lead has no phone number.');
  const ok = await sendText(lead.phone, body);
  if (!ok) return fail('The text did not send. Check the phone number and try again.', 502);
  const now = new Date().toISOString();
  await ctx.supabase.from('activities').insert({ business_id: ctx.business.id, lead_id: lead.id, type: 'text', body: `Sent: ${body}` });
  if (!lead.first_reply_at) {
    await ctx.supabase
      .from('leads')
      .update({ first_reply_at: now, ...(lead.stage === 'new' ? { stage: 'contacted', stage_changed_at: now } : {}) })
      .eq('id', lead.id);
  }
  return NextResponse.json({ ok: true });
}
