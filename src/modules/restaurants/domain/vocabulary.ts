export const OCCASIONS = [
  "date",
  "friends",
  "family",
  "night_out",
  "coffee",
  "celebration",
  "new_experiences",
] as const;

export type Occasion = (typeof OCCASIONS)[number];

export const OCCASION_LABELS: Record<Occasion, string> = {
  date: "Date a dois",
  friends: "Com a galera",
  family: "Com a família",
  night_out: "Curtir a noite",
  coffee: "Café e conversa",
  celebration: "Comemorar",
  new_experiences: "Experiências novas",
};

export const AMBIENCE_TAGS = [
  "romantic",
  "intimate",
  "quiet",
  "lively",
  "cozy",
  "modern",
  "outdoor",
  "rooftop",
  "live_music",
  "sophisticated",
  "group_friendly",
  "kids_space",
  "themed",
  "scenic_view",
] as const;

export type AmbienceTag = (typeof AMBIENCE_TAGS)[number];

export const AMBIENCE_LABELS: Record<AmbienceTag, string> = {
  romantic: "Romântico",
  intimate: "Intimista",
  quiet: "Tranquilo",
  lively: "Animado",
  cozy: "Acolhedor",
  modern: "Moderno",
  outdoor: "Ao ar livre",
  rooftop: "Rooftop",
  live_music: "Música ao vivo",
  sophisticated: "Sofisticado",
  group_friendly: "Para grupos",
  kids_space: "Espaço kids",
  themed: "Temático",
  scenic_view: "Vista especial",
};

export const CUISINES = [
  "italian",
  "japanese",
  "burger",
  "steakhouse",
  "cafe",
  "brunch",
  "bakery",
  "ice_cream",
  "bar",
  "mexican",
  "brazilian",
  "contemporary",
  "french",
  "vegetarian",
  "pizza",
  "mediterranean",
] as const;

export type Cuisine = (typeof CUISINES)[number];

export const CUISINE_LABELS: Record<Cuisine, string> = {
  italian: "Italiana",
  japanese: "Japonesa",
  burger: "Hamburgueria",
  steakhouse: "Parrilla e carnes",
  cafe: "Café",
  brunch: "Brunch",
  bakery: "Padaria artesanal",
  ice_cream: "Sorveteria e doces",
  bar: "Bar e petiscos",
  mexican: "Mexicana",
  brazilian: "Brasileira",
  contemporary: "Contemporânea",
  french: "Francesa",
  vegetarian: "Vegetariana",
  pizza: "Pizzaria",
  mediterranean: "Mediterrânea",
};

export const NEIGHBORHOODS = [
  "Pinheiros",
  "Vila Madalena",
  "Jardins",
  "Moema",
  "Itaim Bibi",
  "Vila Mariana",
] as const;

export type Neighborhood = (typeof NEIGHBORHOODS)[number];

export const WHEN_OPTIONS = ["today", "tonight", "tomorrow", "weekend"] as const;
export type WhenOption = (typeof WHEN_OPTIONS)[number];

export const WHEN_LABELS: Record<WhenOption, string> = {
  today: "Hoje",
  tonight: "Hoje à noite",
  tomorrow: "Amanhã",
  weekend: "Fim de semana",
};

export const PRICE_LEVELS = [1, 2, 3, 4] as const;
export type PriceLevel = (typeof PRICE_LEVELS)[number];

export function formatPriceLevel(level: PriceLevel): string {
  return "$".repeat(level);
}
