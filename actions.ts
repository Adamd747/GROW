'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { requireBusiness } from '@/lib/business';
import { createLeadFor } from '@/lib/leads';
import { planFor } from '@/lib/plans';
import { clean, toNumber } from '@/lib/format';
import { STAGES, type Stage, type Platform } from '@/lib/types';

const s = (f: FormData, k: string, max = 300) => clean(f.get(k), max);

function refresh() {
  revalidatePath('/', 'layout');
}

/* ---------- Business ---------- */

export async function createBusiness(f: FormData) {
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect('/login');
  const name = s(f, 'name', 80);
  if (!name) redirect('/onboarding?error=' + encodeURIComponent('Enter your business name.'));
  const { error } = await supabase.from('businesses').insert({
    owner_id: data.user.id,
    name,
    industry: s(f, 'industry', 60),
    service_area: s(f, 'service_area', 80),
    offer: s(f, 'offer', 400),
    ideal_customer: s(f, 'ideal_customer', 160),
    phone: s(f, 'phone', 40),
    monthly_budget: Math.max(0, toNumber(f.get('monthly_budget'))),
  });
  if (error) redirect('/onboarding?error=' + encodeURIComponent('Could not save. Please try again.'));
  redirect('/plans?welcome=1');
}

export async function updateBusiness(f: FormData) {
  const { supabase, business } = await requireBusiness();
  await supabase
    .from('businesses')
    .update({
      name: s(f, 'name', 80) || business.name,
      industry: s(f, 'industry', 60),
      service_area: s(f, 'service_area', 80),
      offer: s(f, 'offer', 400),
      ideal_customer: s(f, 'ideal_customer', 160),
      phone: s(f, 'phone', 40),
      monthly_budget: Math.max(0, toNumber(f.get('monthly_budget'))),
      auto_text_new_leads: f.get('auto_text_new_leads') === 'on',
    })
    .eq('id', business.id);
  refresh();
  redirect('/settings?saved=1');
}

export async function signOut() {
  const supabase = await supabaseServer();
  await supabase.auth.signOut();
  redirect('/');
}

// Deletes the business (and with it every lead, ad, task and token) and the login.
export async function deleteAccount(f: FormData) {
  const { business, user } = await requireBusiness();
  if (s(f, 'confirm') !== 'DELETE') redirect('/settings?error=' + encodeURIComponent('Type DELETE to confirm.'));
  const admin = supabaseAdmin();
  await admin.from('businesses').delete().eq('id', business.id);
  await admin.auth.admin.deleteUser(user.id);
  const supabase = await supabaseServer();
  await supabase.auth.signOut();
  redirect('/?deleted=1');
}

/* ---------- Leads ---------- */

export async function createLead(f: FormData) {
  const { supabase, business } = await requireBusiness();
  const name = s(f, 'name', 80);
  if (!name) redirect('/crm/new?error=' + encodeURIComponent('Enter a name.'));
  const lead = await createLeadFor(supabase, business, {
    name,
    phone: s(f, 'phone', 40),
    email: s(f, 'email', 120),
    address: s(f, 'address', 160),
    need: s(f, 'need', 600),
    source: s(f, 'source', 40),
    ad_id: s(f, 'ad_id', 60) || null,
    value: s(f, 'value', 20),
  });
  refresh();
  redirect(`/crm/${lead.id}?created=1`);
}

export async function updateLead(f: FormData) {
  const { supabase } = await requireBusiness();
  const id = s(f, 'id', 60);
  await supabase
    .from('leads')
    .update({
      name: s(f, 'name', 80) || 'Unnamed lead',
      phone: s(f, 'phone', 40) || null,
      email: s(f, 'email', 120) || null,
      address: s(f, 'address', 160) || null,
      need: s(f, 'need', 600) || null,
      source: s(f, 'source', 40) || null,
      ad_id: s(f, 'ad_id', 60) || null,
      value: Math.max(0, toNumber(f.get('value'))),
    })
    .eq('id', id);
  refresh();
  redirect(`/crm/${id}?saved=1`);
}

export async function setStage(f: FormData) {
  const { supabase, business } = await requireBusiness();
  const id = s(f, 'id', 60);
  const stage = s(f, 'stage', 20) as Stage;
  if (!STAGES.some((x) => x.id === stage)) return;
  const { data: lead } = await supabase.from('leads').select('stage, first_reply_at').eq('id', id).single();
  if (!lead || lead.stage === stage) return;
  const now = new Date().toISOString();
  await supabase
    .from('leads')
    .update({ stage, stage_changed_at: now, ...(stage !== 'new' && !lead.first_reply_at ? { first_reply_at: now } : {}) })
    .eq('id', id);
  await supabase.from('activities').insert({
    business_id: business.id,
    lead_id: id,
    type: 'stage',
    body: `Moved to ${STAGES.find((x) => x.id === stage)!.label}`,
  });
  refresh();
}

export async function logActivity(f: FormData) {
  const { supabase, business } = await requireBusiness();
  const id = s(f, 'lead_id', 60);
  const type = s(f, 'type', 10);
  const body = s(f, 'body', 600);
  if (!body || !['note', 'call', 'text', 'email', 'visit'].includes(type)) return;
  await supabase.from('activities').insert({ business_id: business.id, lead_id: id, type, body });
  if (type !== 'note') {
    const { data: lead } = await supabase.from('leads').select('stage, first_reply_at').eq('id', id).single();
    if (lead && !lead.first_reply_at) {
      const now = new Date().toISOString();
      await supabase
        .from('leads')
        .update({ first_reply_at: now, ...(lead.stage === 'new' ? { stage: 'contacted', stage_changed_at: now } : {}) })
        .eq('id', id);
    }
  }
  refresh();
}

export async function deleteLead(f: FormData) {
  const { supabase } = await requireBusiness();
  await supabase.from('leads').delete().eq('id', s(f, 'id', 60));
  refresh();
  redirect('/crm');
}

/* ---------- Follow-ups ---------- */

function dueFrom(v: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  return new Date(`${v}T09:00:00`).toISOString();
}

export async function addTask(f: FormData) {
  const { supabase, business } = await requireBusiness();
  const title = s(f, 'title', 160);
  if (!title) return;
  await supabase.from('tasks').insert({
    business_id: business.id,
    lead_id: s(f, 'lead_id', 60) || null,
    title,
    due_at: dueFrom(s(f, 'due', 10)),
  });
  refresh();
  const back = s(f, 'back', 200);
  if (back.startsWith('/')) redirect(back);
}

export async function toggleTask(f: FormData) {
  const { supabase } = await requireBusiness();
  await supabase.from('tasks').update({ done: f.get('done') !== 'true' }).eq('id', s(f, 'id', 60));
  refresh();
}

export async function deleteTask(f: FormData) {
  const { supabase } = await requireBusiness();
  await supabase.from('tasks').delete().eq('id', s(f, 'id', 60));
  refresh();
}

/* ---------- Ads ---------- */

export async function createAd(f: FormData) {
  const { supabase, business } = await requireBusiness();
  const platform = (s(f, 'platform', 10) || 'meta') as Platform;
  const { data, error } = await supabase
    .from('ads')
    .insert({
      business_id: business.id,
      platform,
      headline: s(f, 'headline', 90) || 'New ad',
      body: s(f, 'body', 300) || 'Describe your offer in one or two sentences.',
      cta: s(f, 'cta', 24) || 'Learn more',
    })
    .select('id')
    .single();
  if (error) throw error;
  refresh();
  redirect(`/ads/${data.id}?created=1`);
}

export async function updateAd(f: FormData) {
  const { supabase } = await requireBusiness();
  const id = s(f, 'id', 60);
  await supabase.from('ads').update({ headline: s(f, 'headline', 90), body: s(f, 'body', 300), cta: s(f, 'cta', 24) }).eq('id', id);
  refresh();
  redirect(`/ads/${id}?saved=1`);
}

export async function recordResults(f: FormData) {
  const { supabase } = await requireBusiness();
  const id = s(f, 'id', 60);
  await supabase
    .from('ads')
    .update({
      spend: Math.max(0, toNumber(f.get('spend'))),
      clicks: Math.max(0, Math.round(toNumber(f.get('clicks')))),
    })
    .eq('id', id);
  refresh();
  redirect(`/ads/${id}?saved=1`);
}

export async function setAdStatus(f: FormData) {
  const { supabase, business } = await requireBusiness();
  const id = s(f, 'id', 60);
  const status = s(f, 'status', 10);
  if (!['draft', 'live', 'paused'].includes(status)) return;
  if (status === 'live') {
    const plan = planFor(business.plan);
    const { count } = await supabase.from('ads').select('id', { count: 'exact', head: true }).eq('business_id', business.id).eq('status', 'live');
    if ((count ?? 0) >= (plan?.liveAds ?? 0)) redirect(`/ads/${id}?error=` + encodeURIComponent(`Your plan allows ${plan?.liveAds ?? 0} live ads. Pause one or upgrade.`));
  }
  await supabase.from('ads').update({ status }).eq('id', id);
  refresh();
}

export async function deleteAd(f: FormData) {
  const { supabase } = await requireBusiness();
  await supabase.from('ads').delete().eq('id', s(f, 'id', 60));
  refresh();
  redirect('/ads');
}

/* ---------- Ad connections ---------- */

export async function disconnectPlatform(f: FormData) {
  const { business } = await requireBusiness();
  const platform = s(f, 'platform', 10) as Platform;
  if (!['meta', 'google', 'tiktok'].includes(platform)) return;
  const { removeConnection } = await import('@/lib/tokens');
  await removeConnection(business.id, platform);
  refresh();
}
