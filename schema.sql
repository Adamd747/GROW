-- GROW database schema for Supabase (PostgreSQL).
-- Run this once in Supabase: SQL Editor > New query > paste > Run.

create extension if not exists pgcrypto;

-- One business per owner account.
create table if not exists businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null,
  industry text,
  service_area text,
  offer text,
  ideal_customer text,
  phone text,
  monthly_budget numeric not null default 0,
  auto_text_new_leads boolean not null default false,
  lead_webhook_key text not null unique default encode(gen_random_bytes(16), 'hex'),
  plan text not null default 'none' check (plan in ('none','starter','growth','pro')),
  plan_status text not null default 'inactive',
  stripe_customer_id text,
  stripe_subscription_id text,
  created_at timestamptz not null default now()
);

-- Which ad accounts a business has connected (safe for the owner to read).
create table if not exists ad_connections (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  platform text not null check (platform in ('meta','google','tiktok')),
  account_id text,
  account_name text,
  page_id text,          -- Meta: the Facebook Page ads run from
  page_name text,
  status text not null default 'connected',
  last_synced_at timestamptz,
  created_at timestamptz not null default now(),
  unique (business_id, platform)
);

-- Access tokens. No client policies: only the server (service role) can read these.
create table if not exists ad_tokens (
  business_id uuid not null references businesses(id) on delete cascade,
  platform text not null check (platform in ('meta','google','tiktok')),
  access_token text not null,
  refresh_token text,
  expires_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (business_id, platform)
);

create table if not exists ads (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  platform text not null check (platform in ('meta','google','tiktok')),
  headline text not null,
  body text not null,
  cta text not null default 'Learn more',
  status text not null default 'draft' check (status in ('draft','live','paused')),
  external_campaign_id text,
  daily_budget numeric,
  spend numeric not null default 0,
  clicks integer not null default 0,
  platform_leads integer not null default 0,
  last_synced_at timestamptz,
  created_at timestamptz not null default now(),
  unique (business_id, platform, external_campaign_id)
);

-- The CRM. One row per job opportunity.
create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  name text not null,
  phone text,
  email text,
  address text,
  need text,
  source text,
  ad_id uuid references ads(id) on delete set null,
  value numeric not null default 0,
  stage text not null default 'new' check (stage in ('new','contacted','quoted','booked','won','lost')),
  first_reply_at timestamptz,
  stage_changed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists activities (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  lead_id uuid not null references leads(id) on delete cascade,
  type text not null check (type in ('note','call','text','email','visit','stage','auto')),
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  lead_id uuid references leads(id) on delete set null,
  title text not null,
  due_at timestamptz,
  done boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists leads_business_idx on leads (business_id, created_at desc);
create index if not exists ads_business_idx on ads (business_id, created_at desc);
create index if not exists tasks_business_idx on tasks (business_id, done, due_at);
create index if not exists activities_lead_idx on activities (lead_id, created_at desc);

-- Row level security: each owner sees only their own business's rows.
create or replace function owns_business(bid uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from businesses where id = bid and owner_id = auth.uid());
$$;

alter table businesses enable row level security;
alter table ad_connections enable row level security;
alter table ad_tokens enable row level security;
alter table ads enable row level security;
alter table leads enable row level security;
alter table activities enable row level security;
alter table tasks enable row level security;

drop policy if exists own_business on businesses;
create policy own_business on businesses for all
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists own_rows on ad_connections;
create policy own_rows on ad_connections for select using (owns_business(business_id));

drop policy if exists own_rows on ads;
create policy own_rows on ads for all using (owns_business(business_id)) with check (owns_business(business_id));

drop policy if exists own_rows on leads;
create policy own_rows on leads for all using (owns_business(business_id)) with check (owns_business(business_id));

drop policy if exists own_rows on activities;
create policy own_rows on activities for all using (owns_business(business_id)) with check (owns_business(business_id));

drop policy if exists own_rows on tasks;
create policy own_rows on tasks for all using (owns_business(business_id)) with check (owns_business(business_id));

-- Owners must not change their own plan or billing fields from the browser.
create or replace function protect_billing() returns trigger
language plpgsql as $$
begin
  if auth.role() <> 'service_role' then
    new.plan := old.plan;
    new.plan_status := old.plan_status;
    new.stripe_customer_id := old.stripe_customer_id;
    new.stripe_subscription_id := old.stripe_subscription_id;
    new.lead_webhook_key := old.lead_webhook_key;
  end if;
  return new;
end $$;

drop trigger if exists protect_billing on businesses;
create trigger protect_billing before update on businesses
  for each row execute function protect_billing();
