import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { createLeadFor } from '@/lib/leads';
import { fail, limited } from '@/lib/api';
import type { Business } from '@/lib/types';

// Lets a website form, Zapier, or a lead ad tool send leads straight into the CRM.
// POST /api/leads/inbound?key=YOUR_LEAD_KEY with JSON or form fields:
// name, phone, email, address, message (or need), source, value
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, X-Grow-Key' };

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

export async function POST(req: Request) {
  const url = new URL(req.url);
  const key = url.searchParams.get('key') || req.headers.get('x-grow-key') || '';
  if (!/^[a-f0-9]{32}$/.test(key)) return fail('Invalid key', 401);
  if (limited(`inbound:${key}`, 60)) return fail('Too many requests', 429);

  const db = supabaseAdmin();
  const { data: business } = await db.from('businesses').select('*').eq('lead_webhook_key', key).maybeSingle();
  if (!business) return fail('Invalid key', 401);

  let body: Record<string, any> = {};
  const type = req.headers.get('content-type') || '';
  if (type.includes('application/json')) body = await req.json().catch(() => ({}));
  else body = Object.fromEntries((await req.formData().catch(() => new FormData())).entries());

  // Hidden honeypot field for website forms: bots fill it, people don't.
  if (body.company_website) return NextResponse.json({ ok: true });

  const name = String(body.name || `${body.first_name ?? ''} ${body.last_name ?? ''}`).trim();
  if (!name && !body.phone && !body.email) return fail('Send at least a name, phone or email.');

  const lead = await createLeadFor(db, business as Business, {
    name: name || 'Website lead',
    phone: body.phone,
    email: body.email,
    address: body.address,
    need: body.need || body.message,
    source: body.source || 'Website form',
    value: body.value,
  });

  const redirect = typeof body.redirect === 'string' && /^https:\/\//.test(body.redirect) ? body.redirect : null;
  if (redirect) return NextResponse.redirect(redirect, 303);
  return NextResponse.json({ ok: true, id: lead.id }, { headers: CORS });
}
