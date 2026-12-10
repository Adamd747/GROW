import Link from 'next/link';
import { requireBusiness } from '@/lib/business';
import { AdWriter } from '@/components/AdWriter';
import { Icon } from '@/components/Icon';

export const metadata = { title: 'New ad' };

export default async function NewAd() {
  const { business } = await requireBusiness();
  return (
    <div className="stack" style={{ maxWidth: 760 }}>
      <Link href="/ads" className="muted small wrap"><Icon name="back" size={16} /> Ads</Link>
      <div>
        <h1>Write a new ad</h1>
        <p className="muted" style={{ marginTop: 4 }}>Say what you want more of. GROW writes three options, each from a different angle.</p>
      </div>
      <AdWriter defaultGoal={business.offer ?? ''} />
    </div>
  );
}
