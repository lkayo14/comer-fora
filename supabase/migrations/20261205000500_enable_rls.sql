-- Migration 005: Row Level Security (RLS) e privilégios mínimos em todas as tabelas expostas
-- Usuários anônimos do Supabase Auth usam a role `authenticated` (com claim is_anonymous = true).

-- 1. Habilitar RLS em todas as tabelas
alter table public.restaurants enable row level security;
alter table public.favorites enable row level security;
alter table public.benefit_interests enable row level security;
alter table public.reservation_intents enable row level security;
alter table public.user_events enable row level security;
alter table public.ai_interpretations enable row level security;

-- 2. Revogar privilégios amplos de escrita do role anon
revoke insert, update, delete on public.restaurants from anon, authenticated;
revoke all on public.favorites from anon;
revoke all on public.benefit_interests from anon;
revoke all on public.reservation_intents from anon;
revoke all on public.user_events from anon;
revoke all on public.ai_interpretations from anon;

-- 3. Restaurantes: leitura pública (anon e authenticated); nenhuma escrita pela API
drop policy if exists "restaurants_public_read" on public.restaurants;
create policy "restaurants_public_read"
  on public.restaurants
  for select
  to anon, authenticated
  using (true);

-- 4. Favoritos: dono lê, insere e remove
drop policy if exists "favorites_select_own" on public.favorites;
create policy "favorites_select_own"
  on public.favorites
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "favorites_insert_own" on public.favorites;
create policy "favorites_insert_own"
  on public.favorites
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "favorites_delete_own" on public.favorites;
create policy "favorites_delete_own"
  on public.favorites
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 5. Interesses em benefício: dono lê e insere (sem update/delete)
drop policy if exists "benefit_interests_select_own" on public.benefit_interests;
create policy "benefit_interests_select_own"
  on public.benefit_interests
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "benefit_interests_insert_own" on public.benefit_interests;
create policy "benefit_interests_insert_own"
  on public.benefit_interests
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

-- 6. Intenções de reserva: dono lê e insere (sem update/delete)
drop policy if exists "reservation_intents_select_own" on public.reservation_intents;
create policy "reservation_intents_select_own"
  on public.reservation_intents
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "reservation_intents_insert_own" on public.reservation_intents;
create policy "reservation_intents_insert_own"
  on public.reservation_intents
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

-- 7. Eventos do funil: append-only; dono só pode inserir eventos diretos (derivados vêm de triggers)
drop policy if exists "user_events_select_own" on public.user_events;
create policy "user_events_select_own"
  on public.user_events
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "user_events_insert_own_direct" on public.user_events;
create policy "user_events_insert_own_direct"
  on public.user_events
  for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and event_type in ('search_submitted', 'search_results_shown', 'restaurant_viewed')
  );

-- 8. Telemetria e cota de IA: dono lê (para contagem da cota) e insere; sem update nem delete
drop policy if exists "ai_interpretations_select_own" on public.ai_interpretations;
create policy "ai_interpretations_select_own"
  on public.ai_interpretations
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "ai_interpretations_insert_own" on public.ai_interpretations;
create policy "ai_interpretations_insert_own"
  on public.ai_interpretations
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);
