import Link from 'next/link';
import { Mark } from '@/components/Icon';

export const metadata = { title: 'Delete your data' };

export default async function DataDeletion({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { code } = await searchParams;
  return (
    <main className="prose">
      <Link href="/" className="brand" style={{ marginBottom: 28 }}><Mark />GROW</Link>
      <h1>Delete your data</h1>
      {code && <div className="banner" style={{ margin: '16px 0' }}>We received your request. Confirmation code: {code.replace(/[^a-z0-9]/gi, '').slice(0, 32)}</div>}
      <p>You can delete all data GROW holds about you, including data received from Facebook, Instagram, Google and TikTok, in any of these ways:</p>
      <ol>
        <li>In GROW, go to <b>Settings &gt; Account &gt; Delete my account and data</b>, type DELETE and confirm. This deletes everything right away.</li>
        <li>Email [privacy email] with the subject “Delete my data” from the email address on your account.</li>
        <li>To remove GROW’s access from Facebook, open Facebook <b>Settings &amp; privacy &gt; Settings &gt; Apps and websites</b>, select GROW and choose Remove. Then use option 1 or 2 to delete data GROW already holds.</li>
      </ol>
      <p>We complete deletion requests within 30 days.</p>
    </main>
  );
}
