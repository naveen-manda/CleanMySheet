-- Run this in the Supabase SQL editor.

create table if not exists public.waitlist (
  email text primary key,
  source text not null check (source in ('signin', 'upgrade')),
  created_at timestamptz not null default now()
);

alter table public.waitlist enable row level security;
