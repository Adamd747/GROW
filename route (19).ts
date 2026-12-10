import { NextResponse } from 'next/server';
import { getBusinessForApi } from '@/lib/business';
import { listAdAccounts, listPages } from '@/lib/meta';
import { getToken, saveConnection } from '@/lib/tokens';
import { fail } from '@/lib/api';

// Lists the owner's Meta ad accounts and Pages so they can pick which to use.
export async function GET() {
  const ctx = await getBusinessForApi();
  if (!ctx) return fail('Please sign in again.', 401);
  const tok = await getToken(ctx.business.id, 'meta');
  if (!tok) return fail('Meta is not connected.', 400);
  try {
    const [accounts, pages] = await Promise.all([listAdAccounts(tok.access_token), listPages(tok.access_token)]);
    return NextResponse.json({ accounts, pages });
  } catch (e: any) {
    return fail(e?.message || 'Could not load your Meta accounts.', 502);
  }
}

export async function POST(req: Request) {
  const ctx = await getBusinessForApi();
  if (!ctx) return fail('Please sign in again.', 401);
  const tok = await getToken(ctx.business.id, 'meta');
  if (!tok) return fail('Meta is not connected.', 400);
  const { accountId, pageId } = await req.json().catch(() => ({}));
  const [accounts, pages] = await Promise.all([listAdAccounts(tok.access_token), listPages(tok.access_token)]);
  const a = accounts.find((x) => x.id === accountId);
  const p = pages.find((x) => x.id === pageId);
  if (!a || !p) return fail('Pick an ad account and a Page you manage.');
  await saveConnection(ctx.business.id, 'meta', { account_id: a.id, account_name: a.name, page_id: p.id, page_name: p.name });
  return NextResponse.json({ ok: true });
}
