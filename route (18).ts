import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { parseSignedRequest } from '@/lib/meta';
import { appUrl } from '@/lib/api';

// Meta's "Data Deletion Request" callback. Set this URL in your Meta app settings:
//   https://YOUR-DOMAIN/api/meta/data-deletion
// Meta sends a signed request when someone removes GROW from their Facebook settings.
// GROW never stores Facebook user profiles; tokens are deleted when the owner disconnects
// or deletes their account. The response points the person to the deletion instructions.
export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const signed = String(form?.get('signed_request') || '');
  const data = parseSignedRequest(signed);
  if (!data) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  const code = crypto.randomBytes(8).toString('hex');
  return NextResponse.json({ url: appUrl(`/data-deletion?code=${code}`), confirmation_code: code });
}
