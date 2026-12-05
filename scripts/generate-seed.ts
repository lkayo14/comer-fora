import { writeFileSync } from "node:fs";
import path from "node:path";
import { DEMO_RESTAURANTS } from "../src/modules/restaurants/infrastructure/demo-catalog";

function sqlString(value: string | null): string {
  if (value === null) return "null";
  return `'${value.replace(/'/g, "''")}'`;
}

function sqlTextArray(values: readonly string[]): string {
  if (values.length === 0) return "array[]::text[]";
  return `array[${values.map((v) => sqlString(v)).join(", ")}]::text[]`;
}

const rows = DEMO_RESTAURANTS.map(
  (r) => `(
  ${sqlString(r.id)}::uuid,
  ${sqlString(r.slug)},
  ${sqlString(r.name)},
  ${sqlString(r.description)},
  ${sqlString(r.cuisine)},
  ${sqlString(r.neighborhood)},
  ${sqlString(r.city)},
  ${sqlTextArray(r.occasions)},
  ${sqlTextArray(r.ambienceTags)},
  ${r.priceLevel},
  ${r.averageTicketMin},
  ${r.averageTicketMax},
  ${r.benefitAvailable},
  ${sqlString(r.demoBenefitTitle)},
  ${sqlString(r.demoBenefitDescription)},
  ${r.reservationAvailable},
  ${r.remoteQueueAvailable},
  ${r.familyFriendly},
  ${sqlString(r.imageUrl)},
  ${sqlTextArray(r.galleryUrls)},
  ${r.isDemo}
)`
);

const sql = `-- Seed reproduzível e idempotente gerado a partir de src/modules/restaurants/infrastructure/demo-catalog.ts
-- Execute via: npm run db:seed:generate

insert into public.restaurants (
  id,
  slug,
  name,
  description,
  cuisine,
  neighborhood,
  city,
  occasions,
  ambience_tags,
  price_level,
  average_ticket_min,
  average_ticket_max,
  benefit_available,
  demo_benefit_title,
  demo_benefit_description,
  reservation_available,
  remote_queue_available,
  family_friendly,
  image_url,
  gallery_urls,
  is_demo
)
values
${rows.join(",\n")}
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  cuisine = excluded.cuisine,
  neighborhood = excluded.neighborhood,
  city = excluded.city,
  occasions = excluded.occasions,
  ambience_tags = excluded.ambience_tags,
  price_level = excluded.price_level,
  average_ticket_min = excluded.average_ticket_min,
  average_ticket_max = excluded.average_ticket_max,
  benefit_available = excluded.benefit_available,
  demo_benefit_title = excluded.demo_benefit_title,
  demo_benefit_description = excluded.demo_benefit_description,
  reservation_available = excluded.reservation_available,
  remote_queue_available = excluded.remote_queue_available,
  family_friendly = excluded.family_friendly,
  image_url = excluded.image_url,
  gallery_urls = excluded.gallery_urls,
  is_demo = excluded.is_demo;
`;

const outputPath = path.resolve(process.cwd(), "supabase/seed.sql");
writeFileSync(outputPath, sql, "utf-8");
console.log(`Seed gerado em ${outputPath} com ${DEMO_RESTAURANTS.length} estabelecimentos demonstrativos.`);
