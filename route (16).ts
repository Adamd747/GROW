import { NextResponse } from 'next/server';
import { getBusinessForApi } from '@/lib/business';
import { exchangeCode, listAdAccounts, listPages } from '@/lib/meta';
import { readState, saveToken, saveConnection } from '@/lib/tokens';
import { syncBusiness } from '@/lib/sync';
import { appUrl } from '@/lib/api';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const back = (msg: string, ok = false) =>
    NextResponse.redirect(appUrl(`/settings?${ok ? 'connected' : 'error'}=${encodeURIComponent(msg)}#connections`));

  const ctx = await getBusinessForApi();
  const bid = readState(url.searchParams.get('state'));
  if (!ctx || !bid || bid !== ctx.business.id) return back('That sign-in link expired. Try connecting again.');
  const code = url.searchParams.get('code');
  if (!code) return back('Facebook connection was cancelled.');

  try {
    const token = await exchangeCode(code, appUrl('/api/meta/callback'));
    await saveToken(bid, 'meta', token);
    const [accounts, pages] = await Promise.all([listAdAccounts(token.access_token), listPages(token.access_token)]);
    await saveConnection(bid, 'meta', {
      account_id: accounts[0]?.id ?? null,
      account_name: accounts[0]?.name ?? null,
      page_id: pages[0]?.id ?? null,
      page_name: pages[0]?.name ?? null,
    });
    if (!accounts.length) return back('Connected, but no active ad account was found. Create one in Meta Business Suite.');
    if (!pages.length) return back('Connected, but no Facebook Page was found. Ads need a Page to run from.');
    await syncBusiness(bid).catch(() => null);
    return back('Facebook and Instagram are connected.', true);
  } catch (e: any) {
    return back(e?.message || 'Could not connect to Facebook.');
  }
}
