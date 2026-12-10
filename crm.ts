import type { Ad, Lead, Task, Stage } from './types';

// Minutes between a lead arriving and the first reply.
export function replyMinutes(l: Lead): number | null {
  if (!l.first_reply_at) return null;
  return Math.max(0, Math.round((new Date(l.first_reply_at).getTime() - new Date(l.created_at).getTime()) / 60000));
}

export function waitingMinutes(l: Lead): number | null {
  if (l.first_reply_at || l.stage !== 'new') return null;
  return Math.floor((Date.now() - new Date(l.created_at).getTime()) / 60000);
}

export function stats(leads: Lead[], ads: Ad[]) {
  const byStage: Record<Stage, number> = { new: 0, contacted: 0, quoted: 0, booked: 0, won: 0, lost: 0 };
  let revenue = 0;
  for (const l of leads) {
    byStage[l.stage]++;
    if (l.stage === 'won') revenue += Number(l.value) || 0;
  }
  const spend = ads.reduce((s, a) => s + (Number(a.spend) || 0), 0);
  const replies = leads.map(replyMinutes).filter((m): m is number => m != null);
  const closed = byStage.won + byStage.lost;
  return {
    revenue,
    spend,
    profit: revenue - spend,
    roas: spend > 0 ? revenue / spend : null,
    byStage,
    leads: leads.length,
    avgReply: replies.length ? Math.round(replies.reduce((a, b) => a + b, 0) / replies.length) : null,
    closeRate: closed ? Math.round((byStage.won / closed) * 100) : null,
  };
}

// Revenue each ad produced, from leads linked to it and marked won.
export function adAttribution(leads: Lead[], ads: Ad[]) {
  const map = new Map<string, { ad: Ad; leads: number; won: number; revenue: number }>();
  for (const a of ads) map.set(a.id, { ad: a, leads: 0, won: 0, revenue: 0 });
  for (const l of leads) {
    const x = l.ad_id ? map.get(l.ad_id) : undefined;
    if (!x) continue;
    x.leads++;
    if (l.stage === 'won') {
      x.won++;
      x.revenue += Number(l.value) || 0;
    }
  }
  return [...map.values()]
    .map((x) => ({ ...x, profit: x.revenue - (Number(x.ad.spend) || 0), roas: Number(x.ad.spend) > 0 ? x.revenue / Number(x.ad.spend) : null }))
    .sort((a, b) => b.profit - a.profit);
}

export function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function isOverdue(t: Task) {
  return !t.done && !!t.due_at && new Date(t.due_at).getTime() < startOfToday();
}

export interface Attention {
  text: string;
  href: string;
  tone: 'urgent' | 'normal';
}

export function needsAttention(leads: Lead[], ads: Ad[], tasks: Task[]): Attention[] {
  const out: Attention[] = [];
  const waiting = leads.filter((l) => waitingMinutes(l) != null);
  if (waiting.length) {
    const late = waiting.filter((l) => (waitingMinutes(l) ?? 0) > 5).length;
    out.push({
      text: `${waiting.length} new lead${waiting.length > 1 ? 's' : ''} waiting for a reply${late ? ` (${late} over 5 min)` : ''}`,
      href: '/crm?stage=new',
      tone: late ? 'urgent' : 'normal',
    });
  }
  const overdue = tasks.filter(isOverdue).length;
  if (overdue) out.push({ text: `${overdue} overdue follow-up${overdue > 1 ? 's' : ''}`, href: '/crm?view=followups', tone: 'urgent' });
  for (const l of leads) {
    if (l.stage === 'quoted' && Date.now() - new Date(l.stage_changed_at).getTime() > 3 * 864e5) {
      out.push({ text: `Quote for ${l.name} has had no answer for 3+ days`, href: `/crm/${l.id}`, tone: 'normal' });
    }
  }
  const wonNoValue = leads.filter((l) => l.stage === 'won' && !Number(l.value)).length;
  if (wonNoValue) out.push({ text: `${wonNoValue} won job${wonNoValue > 1 ? 's' : ''} missing a job value`, href: '/crm?stage=won', tone: 'normal' });
  const drafts = ads.filter((a) => a.status === 'draft').length;
  if (drafts) out.push({ text: `${drafts} draft ad${drafts > 1 ? 's' : ''} not launched yet`, href: '/ads', tone: 'normal' });
  return out.slice(0, 6);
}

// Group won jobs into customers by phone, email or name.
export function customers(leads: Lead[]) {
  const g = new Map<string, { lead: Lead; jobs: number; revenue: number; last: number }>();
  for (const l of leads) {
    if (l.stage !== 'won') continue;
    const key = (l.phone || l.email || l.name).toLowerCase().replace(/[^a-z0-9@]/g, '');
    const t = new Date(l.created_at).getTime();
    const x = g.get(key) ?? { lead: l, jobs: 0, revenue: 0, last: 0 };
    x.jobs++;
    x.revenue += Number(l.value) || 0;
    if (t >= x.last) {
      x.last = t;
      x.lead = l;
    }
    g.set(key, x);
  }
  return [...g.values()].sort((a, b) => b.revenue - a.revenue);
}
