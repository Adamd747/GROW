import 'server-only';
import { NextResponse } from 'next/server';

export function fail(error: string, status = 400) {
  return NextResponse.json({ error }, { status });
}

export function appUrl(path = '') {
  return (process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/$/, '') + path;
}

// Very small in-memory rate limit per key (per server instance).
const hits = new Map<string, number[]>();
export function limited(key: string, max = 20, windowMs = 60_000) {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(key, list);
  return list.length > max;
}
