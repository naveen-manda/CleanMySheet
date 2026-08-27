-- Run this in the Supabase SQL editor.

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  plan text not null default 'free' check (plan in ('free', 'pro')),
  stripe_customer_id text,
  created_at timestamptz not null default now()
);

create table if not exists public.saved_recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  name text not null,
  rules jsonb not null,
  header_fingerprint text,
  created_at timestamptz not null default now()
);

alter table public.users enable row level security;
alter table public.saved_recipes enable row level security;

drop policy if exists "users_own_row" on public.users;
create policy "users_own_row" on public.users
  for all using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "recipes_own_rows" on public.saved_recipes;
create policy "recipes_own_rows" on public.saved_recipes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
