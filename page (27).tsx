import Link from 'next/link';
import { requireBusiness } from '@/lib/business';
import { planFor } from '@/lib/plans';
import { Assistant } from '@/components/Assistant';
import { Icon } from '@/components/Icon';

export const metadata = { title: 'Assistant' };

export default async function AssistantPage() {
  const { business } = await requireBusiness();
  const allowed = !!planFor(business.plan)?.assistant;
  return (
    <div className="stack" style={{ maxWidth: 760 }}>
      <div>
        <h1>Ask GROW</h1>
        <p className="muted" style={{ marginTop: 4 }}>Your marketing manager. It answers from your own leads, ads and revenue.</p>
      </div>
      {allowed ? (
        <Assistant />
      ) : (
        <div className="card raised stack tight">
          <div className="row"><h3>The assistant is on Growth and Pro</h3><Icon name="lock" /></div>
          <p className="muted">Ask things like “Which ads bring paying jobs?” or “Who should I follow up with today?” and get straight answers from your numbers.</p>
          <Link href="/plans" className="btn primary">See plans</Link>
        </div>
      )}
    </div>
  );
}
