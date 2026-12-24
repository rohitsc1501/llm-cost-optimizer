-- TokenTrim database schema for Supabase (PostgreSQL)
-- Run this in the Supabase SQL Editor before deploying with SUPABASE_* env vars.

create table if not exists public.reports (
  id text primary key,
  created_at timestamptz not null default now(),
  lines jsonb not null,
  result jsonb not null
);

create table if not exists public.leads (
  id bigserial primary key,
  report_id text not null references public.reports(id) on delete cascade,
  email text not null,
  company text,
  role text,
  spend_band text,
  kind text not null check (kind in ('report', 'price_alert', 'call')),
  created_at timestamptz not null default now()
);

create index if not exists leads_report_id_idx on public.leads(report_id);
create index if not exists leads_created_at_idx on public.leads(created_at desc);

create table if not exists public.rate_events (
  id bigserial primary key,
  key text not null,
  created_at timestamptz not null default now()
);

create index if not exists rate_events_key_created_at_idx on public.rate_events(key, created_at desc);

create table if not exists public.llm_spend (
  day date primary key,
  usd numeric(10, 6) not null default 0
);

create or replace function public.add_llm_spend(p_day date, p_usd numeric)
returns void
language plpgsql
security definer
as $$
begin
  insert into public.llm_spend (day, usd)
  values (p_day, p_usd)
  on conflict (day)
  do update set usd = public.llm_spend.usd + excluded.usd;
end;
$$;

-- Enable RLS on all tables (server uses SUPABASE_SERVICE_ROLE_KEY which bypasses RLS).
alter table public.reports enable row level security;
alter table public.leads enable row level security;
alter table public.rate_events enable row level security;
alter table public.llm_spend enable row level security;
