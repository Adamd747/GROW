import { NextResponse } from 'next/server';
import { getBusinessForApi } from '@/lib/business';
import { assistant, type AssistantTurn } from '@/lib/ai';
import { fail, limited } from '@/lib/api';
import { planFor } from '@/lib/plans';
import { stats, adAttribution, isOverdue } from '@/lib/crm';
import { stageLabel, type Ad, type Lead, type Task } from '@/lib/types';

export async function POST(req: Request) {
  const ctx = await getBusinessForApi();
  if (!ctx) return fail('Please sign in again.', 401);
  if (!planFor(ctx.business.plan)?.assistant) return fail('The assistant is included on the Growth and Pro plans.', 403);
  if (limited(`asst:${ctx.business.id}`, 15)) return fail('Too many questions at once. Wait a minute and try again.', 429);
  const { turns } = await req.json().catch(() => ({ turns: [] }));
  if (!Array.isArray(turns) || !turns.length) return fail('Ask a question.');

  const id = ctx.business.id;
  const [{ data: leads }, { data: ads }, { data: tasks }] = await Promise.all([
    ctx.supabase.from('leads').select('*').eq('business_id', id).order('created_at', { ascending: false }).limit(500),
    ctx.supabase.from('ads').select('*').eq('business_id', id),
    ctx.supabase.from('tasks').select('*').eq('business_id', id).eq('done', false),
  ]);
  const L = (leads ?? []) as Lead[];
  const A = (ads ?? []) as Ad[];
  const T = (tasks ?? []) as Task[];
  const st = stats(L, A);
  const data = {
    today: new Date().toDateString(),
    business: { name: ctx.business.name, industry: ctx.business.industry, area: ctx.business.service_area, monthlyBudget: ctx.business.monthly_budget },
    totals: { wonRevenue: Math.round(st.revenue), adSpend: Math.round(st.spend), profit: Math.round(st.profit), leads: st.leads, leadsByStage: st.byStage, avgReplyMinutes: st.avgReply, closeRatePercent: st.closeRate },
    ads: adAttribution(L, A).slice(0, 20).map((x) => ({
      platform: x.ad.platform, headline: x.ad.headline, status: x.ad.status, spend: Math.round(Number(x.ad.spend)), clicks: x.ad.clicks,
      crmLeads: x.leads, wonJobs: x.won, wonRevenue: Math.round(x.revenue),
    })),
    openFollowUps: T.slice(0, 15).map((t) => ({ title: t.title, due: t.due_at?.slice(0, 10), overdue: isOverdue(t) })),
    recentLeads: L.slice(0, 15).map((l) => ({ name: l.name, stage: stageLabel(l.stage), source: l.source, value: Number(l.value), daysOld: Math.floor((Date.now() - new Date(l.created_at).getTime()) / 864e5), replied: !!l.first_reply_at })),
  };
  const clean: AssistantTurn[] = turns
    .filter((t: any) => (t.role === 'user' || t.role === 'assistant') && typeof t.content === 'string')
    .map((t: any) => ({ role: t.role, content: t.content }));
  try {
    const text = await assistant(ctx.business, data, clean);
    return NextResponse.json({ text });
  } catch {
    return fail('The assistant is not available right now. Try again.', 502);
  }
}
