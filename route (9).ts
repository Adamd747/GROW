import { NextResponse } from 'next/server';
import { getBusinessForApi } from '@/lib/business';
import { exchangeGoogleCode, listGoogleCustomers } from '@/lib/google';
import { readState, saveToken, saveConnection } from '@/lib/tokens';
import { syncBusiness } from '@/lib/sync';
import { appUrl } from '@/lib/api';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const back = (msg: string, ok = false) => NextResponse.redirect(appUrl(`/settings?${ok ? 'connected' : 'error'}=${encodeURIComponent(msg)}#connections`));
  const ctx = await getBusinessForApi();
  const bid = readState(url.searchParams.get('state'));
  if (!ctx || !bid || bid !== ctx.business.id) return back('That sign-in link expired. Try connecting again.');
  const code = url.searchParams.get('code');
  if (!code) return back('Google connection was cancelled.');
  try {
    const tok = await exchangeGoogleCode(code, appUrl('/api/google/callback'));
    await saveToken(bid, 'google', tok);
    const customers = await listGoogleCustomers(tok.access_token);
    await saveConnection(bid, 'google', { account_id: customers[0] ?? null, account_name: customers[0] ? `Google Ads ${customers[0]}` : null });
    if (!customers.length) return back('Connected, but no Google Ads account was found.');
    await syncBusiness(bid).catch(() => null);
    return back('Google Ads is connected.', true);
  } catch (e: any) {
    return back(e?.message || 'Could not connect to Google Ads.');
  }
}
