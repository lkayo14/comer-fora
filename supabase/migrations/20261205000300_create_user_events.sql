-- Migration 003: Log de eventos do funil de descoberta + triggers atômicos para eventos derivados
-- Nunca armazena o texto livre digitado pelo usuário nem PII.

create table if not exists public.user_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  restaurant_id uuid references public.restaurants (id) on delete set null,
  event_type text not null,
  normalized_filters jsonb,
  results_count integer,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),

  constraint user_events_type_check check (
    event_type in (
      'search_submitted',
      'search_results_shown',
      'restaurant_viewed',
      'favorite_added',
      'favorite_removed',
      'benefit_interest_saved',
      'reservation_intent_created'
    )
  ),
  constraint user_events_results_count_non_negative check (
    results_count is null or results_count >= 0
  )
);

create index if not exists idx_user_events_user_type_created
  on public.user_events (user_id, event_type, created_at desc);
create index if not exists idx_user_events_type_created
  on public.user_events (event_type, created_at desc);
create index if not exists idx_user_events_user_created
  on public.user_events (user_id, created_at desc);

-- Triggers SECURITY DEFINER garantem atomicidade e impedem que o client forje eventos derivados.

create or replace function public.log_favorite_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (tg_op = 'INSERT') then
    insert into public.user_events (user_id, restaurant_id, event_type, metadata)
    values (new.user_id, new.restaurant_id, 'favorite_added', jsonb_build_object('source', 'trigger'));
    return new;
  elsif (tg_op = 'DELETE') then
    insert into public.user_events (user_id, restaurant_id, event_type, metadata)
    values (old.user_id, old.restaurant_id, 'favorite_removed', jsonb_build_object('source', 'trigger'));
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_favorites_insert_event on public.favorites;
create trigger trg_favorites_insert_event
  after insert on public.favorites
  for each row execute function public.log_favorite_event();

drop trigger if exists trg_favorites_delete_event on public.favorites;
create trigger trg_favorites_delete_event
  after delete on public.favorites
  for each row execute function public.log_favorite_event();

create or replace function public.log_benefit_interest_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.user_events (user_id, restaurant_id, event_type, metadata)
  values (new.user_id, new.restaurant_id, 'benefit_interest_saved', jsonb_build_object('source', 'trigger'));
  return new;
end;
$$;

drop trigger if exists trg_benefit_interests_insert_event on public.benefit_interests;
create trigger trg_benefit_interests_insert_event
  after insert on public.benefit_interests
  for each row execute function public.log_benefit_interest_event();

create or replace function public.log_reservation_intent_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.user_events (user_id, restaurant_id, event_type, metadata)
  values (
    new.user_id,
    new.restaurant_id,
    'reservation_intent_created',
    jsonb_build_object(
      'source', 'trigger',
      'party_size', new.party_size,
      'period', new.period,
      'desired_date', new.desired_date
    )
  );
  return new;
end;
$$;

drop trigger if exists trg_reservation_intents_insert_event on public.reservation_intents;
create trigger trg_reservation_intents_insert_event
  after insert on public.reservation_intents
  for each row execute function public.log_reservation_intent_event();
