-- Migration 001: Catálogo de estabelecimentos demonstrativos
-- Vocabulário fechado garantido por constraints CHECK em sincronia com o domínio TS e schema Gemini.

create table if not exists public.restaurants (
  id uuid primary key,
  slug text not null unique,
  name text not null,
  description text not null,
  cuisine text not null,
  neighborhood text not null,
  city text not null default 'São Paulo, SP',
  occasions text[] not null default '{}',
  ambience_tags text[] not null default '{}',
  price_level smallint not null,
  average_ticket_min integer not null,
  average_ticket_max integer not null,
  benefit_available boolean not null default false,
  demo_benefit_title text,
  demo_benefit_description text,
  reservation_available boolean not null default false,
  remote_queue_available boolean not null default false,
  family_friendly boolean not null default false,
  image_url text not null,
  gallery_urls text[] not null default '{}',
  is_demo boolean not null default true,
  created_at timestamptz not null default now(),

  constraint restaurants_slug_format check (slug ~ '^[a-z0-9-]{2,80}$'),
  constraint restaurants_price_level_range check (price_level between 1 and 4),
  constraint restaurants_ticket_positive check (average_ticket_min > 0 and average_ticket_max >= average_ticket_min),
  constraint restaurants_cuisine_vocab check (
    cuisine in (
      'italian', 'japanese', 'burger', 'steakhouse', 'cafe', 'brunch',
      'bakery', 'ice_cream', 'bar', 'mexican', 'brazilian', 'contemporary',
      'french', 'vegetarian', 'pizza', 'mediterranean'
    )
  ),
  constraint restaurants_neighborhood_vocab check (
    neighborhood in (
      'Pinheiros', 'Vila Madalena', 'Jardins', 'Moema', 'Itaim Bibi', 'Vila Mariana'
    )
  ),
  constraint restaurants_occasions_non_empty check (cardinality(occasions) > 0),
  constraint restaurants_occasions_vocab check (
    occasions <@ array[
      'date', 'friends', 'family', 'night_out', 'coffee', 'celebration', 'new_experiences'
    ]::text[]
  ),
  constraint restaurants_ambience_vocab check (
    ambience_tags <@ array[
      'romantic', 'intimate', 'quiet', 'lively', 'cozy', 'modern', 'outdoor',
      'rooftop', 'live_music', 'sophisticated', 'group_friendly', 'kids_space',
      'themed', 'scenic_view'
    ]::text[]
  ),
  constraint restaurants_benefit_consistency check (
    (benefit_available = false and demo_benefit_title is null and demo_benefit_description is null)
    or
    (benefit_available = true and demo_benefit_title is not null and demo_benefit_description is not null)
  )
);

create index if not exists idx_restaurants_occasions on public.restaurants using gin (occasions);
create index if not exists idx_restaurants_ambience on public.restaurants using gin (ambience_tags);
create index if not exists idx_restaurants_neighborhood on public.restaurants (neighborhood);
create index if not exists idx_restaurants_cuisine on public.restaurants (cuisine);
create index if not exists idx_restaurants_benefit on public.restaurants (benefit_available) where benefit_available = true;
