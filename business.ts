import 'server-only';
import { redirect } from 'next/navigation';
import { supabaseServer } from './supabase/server';
import type { Business } from './types';

// Loads the signed-in owner and their business, or sends them to sign in or set up.
export async function requireBusiness() {
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect('/login');
  const { data: business } = await supabase
    .from('businesses')
    .select('*')
    .eq('owner_id', auth.user.id)
    .maybeSingle();
  if (!business) redirect('/onboarding');
  return { supabase, user: auth.user, business: business as Business };
}

// Same, for API routes: returns null instead of redirecting.
export async function getBusinessForApi() {
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const { data: business } = await supabase
    .from('businesses')
    .select('*')
    .eq('owner_id', auth.user.id)
    .maybeSingle();
  if (!business) return null;
  return { supabase, user: auth.user, business: business as Business };
}

export function hasActivePlan(b: Business) {
  return b.plan !== 'none' && ['active', 'trialing'].includes(b.plan_status);
}
