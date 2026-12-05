-- Migration 002: Interações do consumidor (favoritos, interesse em benefício, intenção de reserva)

create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  created_at timestamptz not null default now(),

  constraint favorites_user_restaurant_unique unique (user_id, restaurant_id)
);

create index if not exists idx_favorites_user_created on public.favorites (user_id, created_at desc);

create table if not exists public.benefit_interests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  created_at timestamptz not null default now(),

  constraint benefit_interests_user_restaurant_unique unique (user_id, restaurant_id)
);

create index if not exists idx_benefit_interests_user_created on public.benefit_interests (user_id, created_at desc);

create table if not exists public.reservation_intents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  party_size smallint not null,
  desired_date date not null,
  period text not null,
  created_at timestamptz not null default now(),

  constraint reservation_intents_party_size_range check (party_size between 1 and 20),
  constraint reservation_intents_period_check check (period in ('lunch', 'dinner'))
);

create index if not exists idx_reservation_intents_user_created on public.reservation_intents (user_id, created_at desc);
