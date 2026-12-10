import Link from 'next/link';
import { requireBusiness } from '@/lib/business';
import { customers, isOverdue, replyMinutes, waitingMinutes } from '@/lib/crm';
import { money, ago, duration, shortDate } from '@/lib/format';
import { STAGES, stageLabel, type Lead, type Task, type Stage } from '@/lib/types';
import { Icon } from '@/components/Icon';
import { LeadSearch } from '@/components/LeadSearch';
import { toggleTask, deleteTask, addTask } from '@/app/actions';

export const metadata = { title: 'CRM' };

type View = 'pipeline' | 'customers' | 'followups';

export default async function CrmPage({ searchParams }: { searchParams: Promise<{ view?: string; stage?: string }> }) {
  const sp = await searchParams;
  const view: View = sp.view === 'customers' || sp.view === 'followups' ? sp.view : 'pipeline';
  const stage = STAGES.some((s) => s.id === sp.stage) ? (sp.stage as Stage) : 'all';
  const { supabase, business } = await requireBusiness();
  const [{ data: leads }, { data: tasks }] = await Promise.all([
    supabase.from('leads').select('*').eq('business_id', business.id).order('created_at', { ascending: false }).limit(1000),
    supabase.from('tasks').select('*').eq('business_id', business.id).order('done').order('due_at', { ascending: true, nullsFirst: false }),
  ]);
  const L = (leads ?? []) as Lead[];
  const T = (tasks ?? []) as Task[];
  const openTasks = T.filter((t) => !t.done).length;
  const names = new Map(L.map((l) => [l.id, l.name]));

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>CRM</h1>
          <p className="muted">{L.length} lead{L.length === 1 ? '' : 's'} · {openTasks} open follow-up{openTasks === 1 ? '' : 's'}</p>
        </div>
        <Link href="/crm/new" className="btn primary"><Icon name="plus" size={18} /> Add lead</Link>
      </div>

      <nav className="seg" aria-label="CRM views">
        <Link href="/crm" aria-current={view === 'pipeline'}>Pipeline</Link>
        <Link href="/crm?view=customers" aria-current={view === 'customers'}>Customers</Link>
        <Link href="/crm?view=followups" aria-current={view === 'followups'}>Follow-ups{openTasks ? ` ${openTasks}` : ''}</Link>
      </nav>

      {view === 'pipeline' && <Pipeline leads={L} stage={stage} />}
      {view === 'customers' && <Customers leads={L} />}
      {view === 'followups' && <FollowUps tasks={T} names={names} />}
    </div>
  );
}

function SpeedPill({ l }: { l: Lead }) {
  const w = waitingMinutes(l);
  if (w != null) return <span className={`pill ${w > 5 ? 'late' : 'new'}`}><Icon name="clock" size={13} />Waiting {duration(w)}</span>;
  const r = replyMinutes(l);
  if (r == null) return null;
  return <span className={`pill ${r <= 5 ? 'ok' : ''}`}>Replied in {duration(r)}</span>;
}

function Pipeline({ leads, stage }: { leads: Lead[]; stage: Stage | 'all' }) {
  const list = stage === 'all' ? leads : leads.filter((l) => l.stage === stage);
  const count = (s: Stage) => leads.filter((l) => l.stage === s).length;
  return (
    <>
      <div className="chips" role="navigation" aria-label="Filter by stage">
        <Link href="/crm" className="chip" aria-current={stage === 'all'}>All<span className="n">{leads.length}</span></Link>
        {STAGES.map((s) => (
          <Link key={s.id} href={`/crm?stage=${s.id}`} className="chip" aria-current={stage === s.id}>{s.label}<span className="n">{count(s.id)}</span></Link>
        ))}
      </div>
      {leads.length > 0 && <LeadSearch />}
      {list.length ? (
        <div className="list" id="lead-list">
          {list.map((l) => (
            <Link
              key={l.id}
              href={`/crm/${l.id}`}
              className="item"
              data-find={[l.name, l.phone, l.email, l.address, l.need].filter(Boolean).join(' ').toLowerCase()}
            >
              <div className="row">
                <span className="t">{l.name}</span>
                <span className={`pill ${l.stage}`}>{stageLabel(l.stage)}</span>
              </div>
              {l.need && <div className="d">{l.need}</div>}
              <div className="row" style={{ marginTop: 8 }}>
                <span className="tiny muted">{[l.source, ago(l.created_at), Number(l.value) ? money(Number(l.value)) : ''].filter(Boolean).join(' · ')}</span>
                <SpeedPill l={l} />
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="empty">
          <h3>{leads.length ? 'No leads in this stage' : 'No leads yet'}</h3>
          <p>{leads.length ? 'Try another stage.' : 'Add every inquiry as it comes in, from a call, a text, a form or an ad. Leads from your website form can come in automatically too.'}</p>
          {!leads.length && <Link href="/crm/new" className="btn primary"><Icon name="plus" size={18} /> Add your first lead</Link>}
        </div>
      )}
    </>
  );
}

function Customers({ leads }: { leads: Lead[] }) {
  const list = customers(leads);
  if (!list.length)
    return (
      <div className="empty">
        <h3>No customers yet</h3>
        <p>Leads you mark as won show up here, with how much each customer has spent with you.</p>
      </div>
    );
  const total = list.reduce((a, b) => a + b.revenue, 0);
  return (
    <>
      <div className="kpis">
        <div className="kpi"><div className="l">Customers</div><div className="v">{list.length}</div></div>
        <div className="kpi"><div className="l">Total revenue</div><div className="v">{money(total)}</div></div>
        <div className="kpi"><div className="l">Avg customer value</div><div className="v">{money(total / list.length)}</div></div>
        <div className="kpi"><div className="l">Repeat customers</div><div className="v">{list.filter((c) => c.jobs > 1).length}</div></div>
      </div>
      <div className="list">
        {list.map((c) => (
          <Link key={c.lead.id} href={`/crm/${c.lead.id}`} className="item">
            <div className="row"><span className="t">{c.lead.name}</span><span className="num" style={{ fontWeight: 700 }}>{money(c.revenue)}</span></div>
            <div className="d">{c.jobs} job{c.jobs > 1 ? 's' : ''} · last {ago(new Date(c.last).toISOString())}{c.lead.address ? ` · ${c.lead.address}` : ''}</div>
          </Link>
        ))}
      </div>
      <p className="tiny muted">Past customers are your cheapest source of new work. Open one to draft a review request or a check-in for repeat work.</p>
    </>
  );
}

function FollowUps({ tasks, names }: { tasks: Task[]; names: Map<string, string> }) {
  const today = new Date();
  const tomorrow = new Date(today.getTime() + 864e5);
  const ds = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return (
    <>
      <form action={addTask} className="card stack tight">
        <h3>Add a follow-up</h3>
        <div className="field"><label htmlFor="t-title" className="sr">What to do</label><input id="t-title" name="title" placeholder="Call back about the roof quote" required /></div>
        <div className="cols-2">
          <input type="date" name="due" defaultValue={ds(tomorrow)} aria-label="Due date" />
          <button className="btn primary"><Icon name="plus" size={18} /> Add</button>
        </div>
        <input type="hidden" name="back" value="/crm?view=followups" />
      </form>
      {tasks.length ? (
        <div className="list">
          {tasks.map((t) => {
            const late = isOverdue(t);
            return (
              <div key={t.id} className={`task${t.done ? ' done' : ''}`}>
                <form action={toggleTask}>
                  <input type="hidden" name="id" value={t.id} />
                  <input type="hidden" name="done" value={String(t.done)} />
                  <button className="box" aria-label={t.done ? 'Mark as not done' : 'Mark as done'} aria-pressed={t.done}>{t.done && <Icon name="check" size={16} />}</button>
                </form>
                <div style={{ flex: 1 }}>
                  <div className="t" style={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{t.title}</div>
                  <div className={`tiny ${late ? 'neg' : 'muted'}`}>
                    {t.due_at ? `${late ? 'Overdue · ' : 'Due '}${shortDate(t.due_at)}` : 'No date'}
                    {t.lead_id && names.get(t.lead_id) && <> · <Link className="link" href={`/crm/${t.lead_id}`}>{names.get(t.lead_id)}</Link></>}
                  </div>
                </div>
                <form action={deleteTask}>
                  <input type="hidden" name="id" value={t.id} />
                  <button className="icon-btn" style={{ width: 38, height: 38 }} aria-label="Delete follow-up"><Icon name="trash" size={16} /></button>
                </form>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="empty"><h3>No follow-ups</h3><p>Add one here or from any lead. Overdue follow-ups show up on your Home screen.</p></div>
      )}
    </>
  );
}
