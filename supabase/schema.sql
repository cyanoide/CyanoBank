-- CyanoBank : à appliquer sur le projet Supabase.
-- Idempotent. Les tables sont préfixées pour cohabiter avec les autres applications.
-- Sécurité : RLS, chaque utilisateur ne voit et ne modifie que ses propres lignes.

create table if not exists public.cyanobank_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null default 'expense' check (kind in ('expense', 'income')),
  title text not null,
  amount numeric(12, 2) not null check (amount >= 0),
  date date not null,
  category text,
  icon text,
  color text,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.cyanobank_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null default 'expense' check (kind in ('expense', 'income')),
  name text not null,
  amount numeric(12, 2) not null check (amount >= 0),
  cycle text not null default 'monthly' check (cycle in ('weekly', 'monthly', 'quarterly', 'yearly')),
  start_date date not null,
  end_date date,
  category text,
  icon text,
  color text,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.cyanobank_icons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  data text not null check (data like 'data:image/%' and length(data) < 400000),
  created_at timestamptz not null default now()
);

-- Devise de chaque ligne (les lignes existantes sont en euros).
alter table public.cyanobank_transactions add column if not exists currency text not null default 'EUR' check (currency in ('EUR', 'USD', 'CNY'));
alter table public.cyanobank_subscriptions add column if not exists currency text not null default 'EUR' check (currency in ('EUR', 'USD', 'CNY'));

do $$
declare t text;
begin
  foreach t in array array['cyanobank_transactions', 'cyanobank_subscriptions', 'cyanobank_icons'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create index if not exists %I on public.%I (user_id)', t || '_user_idx', t);
    execute format('drop policy if exists %I on public.%I', t || '_own', t);
    execute format(
      'create policy %I on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)',
      t || '_own', t);
  end loop;
end $$;
