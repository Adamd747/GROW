import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireBusiness } from '@/lib/business';
import { replyMinutes, waitingMinutes, isOverdue } from '@/lib/crm';
import { ago, digits, duration, money, shortDate } from '@/lib/format';
import { STAGES, PLATFORM_NAMES, SOURCES, stageLabel, type Activity, type Ad, type Lead, type Task } from '@/lib/types';
import { Icon, type IconName } from '@/components/Icon';
import { SubmitButton } from '@/components/SubmitButton';
import { DraftMessage } from '@/components/DraftMessage';
import { setStage, updateLead, logActivity, addTask, toggleTask, deleteLead } from '@/app/actions';
import { smsEnabled } from '@/lib/sms';

export const metadata = { title: 'Lead' };

const ACT_ICON: Record<Activity['type'], IconName> = { note: 'copy', call: 'phone', text: 'text', email: 'mail', visit: 'home', stage: 'arrow', auto: 'bolt' };
const ACT_LABEL: Record<Activity['type'], string> = { note: 'Note', call: 'Call', text: 'Text', email: 'Email', visit: 'Visit', stage: 'Stage', auto: 'Auto-reply' };

export default async function LeadPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; created?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase, business } = await requireBusiness();
  const [{ data: lead }, { data: acts }, { data: tasks }, { data: ads }] = await Promise.all([
    supabase.from('leads').select('*').eq('id', id).maybeSingle(),
    supabase.from('activities').select('*').eq('lead_id', id).order('created_at', { ascending: false }),
    supabase.from('tasks').select('*').eq('lead_id', id).order('done').order('due_at'),
    supabase.from('ads').select('id, platform, headline').eq('business_id', business.id).order('created_at', { ascending: false }),
  ]);
  if (!lead) notFound();
  const l = lead as Lead;
  const A = (acts ?? []) as Activity[];
  const T = (tasks ?? []) as Task[];
  const tel = digits(l.phone);
  const wait = waitingMinutes(l);
  const reply = replyMinutes(l);
  const in2 = new Date(Date.now() + 2 * 864e5);
  const due = `${in2.getFullYear()}-${String(in2.getMonth() + 1).padStart(2, '0')}-${String(in2.getDate()).padStart(2, '0')}`;
  const defaultKind = ({ new: 'first', contacted: 'quote', quoted: 'quote', booked: 'booked', won: 'review', lost: 'winback' } as const)[l.stage];

  return (
    <div className="stack" style={{ maxWidth: 820 }}>
      <Link href="/crm" className="muted small wrap"><Icon name="back" size={16} /> CRM</Link>

      <div className="page-head" style={{ marginBottom: 0 }}>
        <div>
          <h1>{l.name}</h1>
          <p className="muted">{[l.source, `came in ${ago(l.created_at)}`, Number(l.value) ? money(Number(l.value)) : ''].filter(Boolean).join(' · ')}</p>
        </div>
        <span className={`pill ${l.stage}`} style={{ fontSize: 14, padding: '6px 12px' }}>{stageLabel(l.stage)}</span>
      </div>

      {sp.created && <div className="banner"><Icon name="check" size={18} /> Lead added. Reply fast: leads answered within 5 minutes are far more likely to book.</div>}
      {sp.saved && <div className="banner"><Icon name="check" size={18} /> Saved.</div>}
      {wait != null && (
        <div className={`banner ${wait > 5 ? 'bad' : 'warn'}`}><Icon name="clock" size={18} /> Waiting {duration(wait)} for a reply. Call or text now, then log it below.</div>
      )}

      <div className="card stack tight">
        {l.need && <p style={{ fontSize: 17 }}>{l.need}</p>}
        {l.address && <p className="muted small">{l.address}</p>}
        {(tel || l.email) && (
          <>
            <div className="quick">
              {tel && <a className="btn" href={`tel:${tel}`}><Icon name="phone" size={18} /> Call</a>}
              {tel && <a className="btn" href={`sms:${tel}`}><Icon name="text" size={18} /> Text</a>}
              {l.email && <a className="btn" href={`mailto:${l.email}`}><Icon name="mail" size={18} /> Email</a>}
            </div>
            <p className="tiny muted">{[l.phone, l.email].filter(Boolean).join(' · ')}</p>
          </>
        )}
        {reply != null && <p className="tiny muted">First reply {duration(reply)} after the inquiry.</p>}
      </div>

      <div className="field">
        <span className="label">Stage</span>
        <div className="chips">
          {STAGES.map((s) => (
            <form key={s.id} action={setStage}>
              <input type="hidden" name="id" value={l.id} />
              <input type="hidden" name="stage" value={s.id} />
              <button className={`chip${l.stage === s.id ? ' on' : ''}`} aria-pressed={l.stage === s.id}>{s.label}</button>
            </form>
          ))}
        </div>
        {l.stage === 'won' && !Number(l.value) && <p className="hint">Add the job value below so this counts as revenue.</p>}
      </div>

      <div className="grid">
        <DraftMessage leadId={l.id} defaultKind={defaultKind} canSend={smsEnabled() && !!tel} />

        <section className="card stack tight">
          <h3>Follow-ups</h3>
          {T.length ? (
            T.map((t) => (
              <div key={t.id} className={`task${t.done ? ' done' : ''}`} style={{ padding: '10px 12px' }}>
                <form action={toggleTask}>
                  <input type="hidden" name="id" value={t.id} />
                  <input type="hidden" name="done" value={String(t.done)} />
                  <button className="box" aria-label={t.done ? 'Mark as not done' : 'Mark as done'}>{t.done && <Icon name="check" size={16} />}</button>
                </form>
                <div style={{ flex: 1 }}>
                  <div className="t small" style={{ fontWeight: 600 }}>{t.title}</div>
                  {t.due_at && <div className={`tiny ${isOverdue(t) ? 'neg' : 'muted'}`}>{isOverdue(t) ? 'Overdue · ' : 'Due '}{shortDate(t.due_at)}</div>}
                </div>
              </div>
            ))
          ) : (
            <p className="muted small">No follow-ups yet.</p>
          )}
          <form action={addTask} className="stack tight">
            <input type="hidden" name="lead_id" value={l.id} />
            <input type="hidden" name="back" value={`/crm/${l.id}`} />
            <input name="title" placeholder="Call back about the quote" aria-label="New follow-up" required />
            <div className="cols-2">
              <input type="date" name="due" defaultValue={due} aria-label="Due date" />
              <SubmitButton className="btn" pendingText="Adding"><Icon name="plus" size={16} /> Add</SubmitButton>
            </div>
          </form>
        </section>
      </div>

      <section className="card stack">
        <h3>Activity</h3>
        <form action={logActivity} className="stack tight">
          <input type="hidden" name="lead_id" value={l.id} />
          <div className="row" style={{ alignItems: 'stretch' }}>
            <select name="type" defaultValue="call" aria-label="Activity type" style={{ width: 'auto', flex: 'none' }}>
              <option value="call">Call</option>
              <option value="text">Text</option>
              <option value="email">Email</option>
              <option value="visit">Visit</option>
              <option value="note">Note</option>
            </select>
            <input name="body" placeholder="What happened?" aria-label="What happened" required />
            <SubmitButton className="btn primary" pendingText="">Log</SubmitButton>
          </div>
        </form>
        <div className="timeline">
          {A.map((a) => (
            <div key={a.id} className="ev">
              <div className="small" style={{ overflowWrap: 'anywhere' }}>
                <b className="wrap" style={{ display: 'inline-flex', gap: 6 }}><Icon name={ACT_ICON[a.type]} size={14} />{ACT_LABEL[a.type]}</b> {a.body}
              </div>
              <div className="w">{ago(a.created_at)}</div>
            </div>
          ))}
          <div className="ev">
            <div className="small"><b>Inquiry</b> came in{l.source ? ` from ${l.source}` : ''}</div>
            <div className="w">{ago(l.created_at)}</div>
          </div>
        </div>
      </section>

      <details className="card">
        <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Edit details</summary>
        <form action={updateLead} className="stack" style={{ marginTop: 14 }}>
          <input type="hidden" name="id" value={l.id} />
          <div className="field"><label htmlFor="e-name">Name</label><input id="e-name" name="name" defaultValue={l.name} required /></div>
          <div className="cols-2">
            <div className="field"><label htmlFor="e-phone">Phone</label><input id="e-phone" name="phone" inputMode="tel" defaultValue={l.phone ?? ''} /></div>
            <div className="field"><label htmlFor="e-email">Email</label><input id="e-email" name="email" type="email" defaultValue={l.email ?? ''} /></div>
          </div>
          <div className="field"><label htmlFor="e-address">Job address</label><input id="e-address" name="address" defaultValue={l.address ?? ''} /></div>
          <div className="field"><label htmlFor="e-need">What they need</label><textarea id="e-need" name="need" defaultValue={l.need ?? ''} /></div>
          <div className="cols-2">
            <div className="field"><label htmlFor="e-value">Job value ($)</label><input id="e-value" name="value" inputMode="decimal" defaultValue={Number(l.value) || ''} /></div>
            <div className="field">
              <label htmlFor="e-source">Source</label>
              <select id="e-source" name="source" defaultValue={l.source ?? 'Other'}>{SOURCES.map((s) => <option key={s}>{s}</option>)}</select>
            </div>
          </div>
          <div className="field">
            <label htmlFor="e-ad">Came from ad</label>
            <select id="e-ad" name="ad_id" defaultValue={l.ad_id ?? ''}>
              <option value="">Not from an ad / not sure</option>
              {((ads ?? []) as Pick<Ad, 'id' | 'platform' | 'headline'>[]).map((a) => (
                <option key={a.id} value={a.id}>{PLATFORM_NAMES[a.platform]}: {a.headline.slice(0, 50)}</option>
              ))}
            </select>
          </div>
          <SubmitButton className="btn primary">Save details</SubmitButton>
        </form>
      </details>

      <form action={deleteLead}>
        <input type="hidden" name="id" value={l.id} />
        <button className="btn danger"><Icon name="trash" size={16} /> Delete lead</button>
      </form>
    </div>
  );
}
