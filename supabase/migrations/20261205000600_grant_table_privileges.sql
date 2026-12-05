-- Migration 006: Concessão explícita de privilégios mínimos por tabela (alinhados às políticas RLS)

grant usage on schema public to anon, authenticated;

-- Catálogo: somente leitura pública
grant select on public.restaurants to anon, authenticated;

-- Favoritos: leitura, inserção e remoção apenas para authenticated (isolados por RLS)
grant select, insert, delete on public.favorites to authenticated;

-- Interesses em benefício e intenções de reserva: somente leitura e inserção
grant select, insert on public.benefit_interests to authenticated;
grant select, insert on public.reservation_intents to authenticated;

-- Eventos e telemetria/cota da IA: append-only (sem UPDATE/DELETE)
grant select, insert on public.user_events to authenticated;
grant select, insert on public.ai_interpretations to authenticated;
