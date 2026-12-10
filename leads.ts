import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Business, Lead } from './types';
import { instantReply } from './ai';
import { sendText, smsEnabled } from './sms';
import { planFor } from './plans';
import { clean, toNumber } from './format';

export interface NewLead {
  name: string;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  need?: string | null;
  source?: string | null;
  ad_id?: string | null;
  value?: number | string | null;
}

// Creates a lead and, if the owner turned it on, texts them back within seconds.
export async function createLeadFor(db: SupabaseClient, b: Business, input: NewLead) {
  const row = {
    business_id: b.id,
    name: clean(input.name, 80) || 'New lead',
    phone: clean(input.phone, 40) || null,
    email: clean(input.email, 120) || null,
    address: clean(input.address, 160) || null,
    need: clean(input.need, 600) || null,
    source: clean(input.source, 40) || null,
    ad_id: input.ad_id || null,
    value: Math.max(0, toNumber(input.value)),
  };
  const { data, error } = await db.from('leads').insert(row).select('*').single();
  if (error) throw error;
  const lead = data as Lead;

  const plan = planFor(b.plan);
  if (b.auto_text_new_leads && plan?.autoText && lead.phone && smsEnabled()) {
    const msg = await instantReply(b, lead);
    if (await sendText(lead.phone, msg)) {
      const now = new Date().toISOString();
      await db.from('leads').update({ first_reply_at: now, stage: 'contacted', stage_changed_at: now }).eq('id', lead.id);
      await db.from('activities').insert({ business_id: b.id, lead_id: lead.id, type: 'auto', body: `Instant text sent: ${msg}` });
    }
  }
  return lead;
}
