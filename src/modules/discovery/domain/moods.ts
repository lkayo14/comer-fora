import type { Occasion } from "@/modules/restaurants/domain/vocabulary";
import { normalizeFilters, type SearchFilters } from "./search-filters";

export interface ExperiencePreset {
  slug: string;
  mood: Occasion;
  title: string;
  subtitle: string;
  imageUrl: string;
  filters: Partial<SearchFilters>;
}

export interface MoodDefinition {
  id: Occasion;
  label: string;
  shortLabel: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
  iconName:
    | "Heart"
    | "Users"
    | "Baby"
    | "MoonStar"
    | "Coffee"
    | "Sparkles"
    | "Compass";
}

export const MOODS: readonly MoodDefinition[] = [
  {
    id: "date",
    label: "Date a dois",
    shortLabel: "Date a dois",
    description: "Clima acolhedor, luz baixa e boa mesa para curtir a dois.",
    imageUrl:
      "https://images.unsplash.com/photo-1544148103-0773bf10d330?auto=format&fit=crop&w=800&q=80",
    imageAlt:
      "Mesa intimista de madeira à luz de vela com flores e iluminação acolhedora para um jantar a dois",
    iconName: "Heart",
  },
  {
    id: "friends",
    label: "Com a galera",
    shortLabel: "Com a galera",
    description: "Mesas animadas, pratos para dividir e conversa alta.",
    imageUrl:
      "https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&w=800&q=80",
    imageAlt:
      "Grupo de amigos reunidos sorrindo e compartilhando pratos e bebidas em mesa descontraída",
    iconName: "Users",
  },
  {
    id: "family",
    label: "Com a família",
    shortLabel: "Com a família",
    description: "Espaço confortável para todas as idades e programas leves.",
    imageUrl:
      "https://images.unsplash.com/photo-1576506295286-5cda18df43e7?auto=format&fit=crop&w=800&q=80",
    imageAlt:
      "Sorvete artesanal na casquinha em passeio gastronômico acolhedor para aproveitar em família",
    iconName: "Baby",
  },
  {
    id: "night_out",
    label: "Curtir a noite",
    shortLabel: "Curtir a noite",
    description: "Drinques, música ao vivo, rooftops e energia noturna.",
    imageUrl:
      "https://images.unsplash.com/photo-1566417713940-fe7c737a9ef2?auto=format&fit=crop&w=800&q=80",
    imageAlt:
      "Bartender preparando drinque em balcão de bar com iluminação noturna vibrante",
    iconName: "MoonStar",
  },
  {
    id: "coffee",
    label: "Café e conversa",
    shortLabel: "Café e conversa",
    description: "Grãos especiais, brunch e cantinhos tranquilos sem pressa.",
    imageUrl:
      "https://images.unsplash.com/photo-1445116572660-236099ec97a0?auto=format&fit=crop&w=800&q=80",
    imageAlt:
      "Mesa de madeira com prensa francesa, xícaras de café e plantas em cafeteria tranquila",
    iconName: "Coffee",
  },
  {
    id: "celebration",
    label: "Comemorar",
    shortLabel: "Comemorar",
    description: "Aniversários, conquistas e brindes que pedem um lugar especial.",
    imageUrl:
      "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=800&q=80",
    imageAlt:
      "Pessoas erguendo taças de vinho em um brinde festivo para comemorar uma ocasião especial",
    iconName: "Sparkles",
  },
  {
    id: "new_experiences",
    label: "Experiências novas",
    shortLabel: "Experiências",
    description: "Sabores autorais, cozinhas do mundo e ambientes temáticos.",
    imageUrl:
      "https://images.unsplash.com/photo-1529543544282-ea669407fca3?auto=format&fit=crop&w=800&q=80",
    imageAlt:
      "Prato autoral com apresentação gastronômica diferenciada harmonizado com taças de vinho",
    iconName: "Compass",
  },
];

export const EXPERIENCE_PRESETS: readonly ExperiencePreset[] = [
  // Date a dois
  {
    slug: "jantar-romantico",
    mood: "date",
    title: "Jantar romântico",
    subtitle: "Meia-luz e mesa sem pressa",
    imageUrl:
      "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=800&q=80",
    filters: { occasion: "date", ambience: ["romantic"] },
  },
  {
    slug: "vinho-e-conversa",
    mood: "date",
    title: "Vinho e conversa",
    subtitle: "Salões intimistas e acolhedores",
    imageUrl:
      "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80",
    filters: { occasion: "date", ambience: ["intimate", "cozy"] },
  },
  {
    slug: "vista-especial",
    mood: "date",
    title: "Vista especial",
    subtitle: "Rooftops e cenário de pôr do sol",
    imageUrl:
      "https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=800&q=80",
    filters: { occasion: "date", ambience: ["scenic_view", "rooftop"] },
  },
  {
    slug: "menu-degustacao",
    mood: "date",
    title: "Menu degustação",
    subtitle: "Cozinha autoral e sofisticada",
    imageUrl:
      "https://images.unsplash.com/photo-1550966871-3ed3cdb5ed0c?auto=format&fit=crop&w=800&q=80",
    filters: { occasion: "date", ambience: ["sophisticated"] },
  },

  // Com a galera
  {
    slug: "hamburguer",
    mood: "friends",
    title: "Hambúrguer",
    subtitle: "Na chapa, artesanal e descontraído",
    imageUrl:
      "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80",
    filters: { occasion: "friends", cuisines: ["burger"] },
  },
  {
    slug: "boteco-e-petiscos",
    mood: "friends",
    title: "Boteco e petiscos",
    subtitle: "Para dividir no centro da mesa",
    imageUrl:
      "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=800&q=80",
    filters: { occasion: "friends", cuisines: ["bar", "mexican", "brazilian"] },
  },
  {
    slug: "happy-hour",
    mood: "friends",
    title: "Happy hour",
    subtitle: "Clima animado depois do expediente",
    imageUrl:
      "https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=800&q=80",
    filters: { occasion: "friends", ambience: ["lively", "outdoor"] },
  },
  {
    slug: "mesa-grande",
    mood: "friends",
    title: "Mesa grande",
    subtitle: "Espaço garantido para toda a turma",
    imageUrl:
      "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80",
    filters: { occasion: "friends", ambience: ["group_friendly"] },
  },

  // Com a família
  {
    slug: "sorveteria-e-doces",
    mood: "family",
    title: "Sorveteria e doces",
    subtitle: "Gelatos e fornadas para a tarde",
    imageUrl:
      "https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=800&q=80",
    filters: { occasion: "family", cuisines: ["ice_cream", "bakery"] },
  },
  {
    slug: "almoco-de-domingo",
    mood: "family",
    title: "Almoço de domingo",
    subtitle: "Pratos fartos para compartilhar",
    imageUrl:
      "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80",
    filters: { occasion: "family", cuisines: ["italian", "brazilian", "steakhouse"] },
  },
  {
    slug: "pizza-em-familia",
    mood: "family",
    title: "Pizza em família",
    subtitle: "Forno a lenha e mesas acolhedoras",
    imageUrl:
      "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80",
    filters: { occasion: "family", cuisines: ["pizza", "italian"] },
  },
  {
    slug: "espaco-kids",
    mood: "family",
    title: "Espaço kids",
    subtitle: "Ambiente preparado para crianças",
    imageUrl:
      "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80",
    filters: {
      occasion: "family",
      ambience: ["kids_space"],
      requirements: { benefit: false, reservation: false, familyFriendly: true },
    },
  },

  // Curtir a noite
  {
    slug: "bar-e-drinks",
    mood: "night_out",
    title: "Bar e drinks",
    subtitle: "Coquetelaria e boa companhia",
    imageUrl:
      "https://images.unsplash.com/photo-1470337458703-46ad1756a187?auto=format&fit=crop&w=800&q=80",
    filters: { occasion: "night_out", cuisines: ["bar", "contemporary", "mexican"] },
  },
  {
    slug: "musica-ao-vivo",
    mood: "night_out",
    title: "Música ao vivo",
    subtitle: "Som no salão e clima vibrante",
    imageUrl:
      "https://images.unsplash.com/photo-1543007630-9710e4a00a20?auto=format&fit=crop&w=800&q=80",
    filters: { occasion: "night_out", ambience: ["live_music"] },
  },
  {
    slug: "rooftop",
    mood: "night_out",
    title: "Rooftop",
    subtitle: "Drinques no alto com vista da cidade",
    imageUrl:
      "https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=800&q=80",
    filters: { occasion: "night_out", ambience: ["rooftop", "scenic_view"] },
  },
  {
    slug: "noite-happy-hour",
    mood: "night_out",
    title: "Noite animada",
    subtitle: "Energia alta para estender o rolê",
    imageUrl:
      "https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?auto=format&fit=crop&w=800&q=80",
    filters: { occasion: "night_out", ambience: ["lively"] },
  },

  // Café e conversa
  {
    slug: "cafe-especial",
    mood: "coffee",
    title: "Café especial",
    subtitle: "Métodos filtrados e microtorrefação",
    imageUrl:
      "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=800&q=80",
    filters: { occasion: "coffee", cuisines: ["cafe"] },
  },
  {
    slug: "brunch",
    mood: "coffee",
    title: "Brunch",
    subtitle: "Manhãs demoradas e pães frescos",
    imageUrl:
      "https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?auto=format&fit=crop&w=800&q=80",
    filters: { occasion: "coffee", cuisines: ["brunch", "bakery"] },
  },
  {
    slug: "padaria-de-bairro",
    mood: "coffee",
    title: "Padaria de bairro",
    subtitle: "Fermentação natural e clima acolhedor",
    imageUrl:
      "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80",
    filters: { occasion: "coffee", cuisines: ["bakery", "cafe"], ambience: ["cozy"] },
  },
  {
    slug: "cantinho-tranquilo",
    mood: "coffee",
    title: "Cantinho tranquilo",
    subtitle: "Boa acústica para pôr o papo em dia",
    imageUrl:
      "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&q=80",
    filters: { occasion: "coffee", ambience: ["quiet"] },
  },

  // Comemorar
  {
    slug: "aniversario",
    mood: "celebration",
    title: "Aniversário",
    subtitle: "Clima festivo para reunir amigos",
    imageUrl:
      "https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=800&q=80",
    filters: { occasion: "celebration", ambience: ["lively", "group_friendly"] },
  },
  {
    slug: "brinde-especial",
    mood: "celebration",
    title: "Brinde especial",
    subtitle: "Cenário marcante para celebrar",
    imageUrl:
      "https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=800&q=80",
    filters: { occasion: "celebration", ambience: ["scenic_view", "rooftop", "romantic"] },
  },
  {
    slug: "grupo-grande",
    mood: "celebration",
    title: "Grupo grande",
    subtitle: "Mesas amplas e pratos compartilháveis",
    imageUrl:
      "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80",
    filters: { occasion: "celebration", ambience: ["group_friendly"] },
  },
  {
    slug: "sofisticado",
    mood: "celebration",
    title: "Sofisticado",
    subtitle: "Alta gastronomia para datas memoráveis",
    imageUrl:
      "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80",
    filters: { occasion: "celebration", ambience: ["sophisticated"] },
  },

  // Experiências novas
  {
    slug: "cozinha-do-mundo",
    mood: "new_experiences",
    title: "Cozinha do mundo",
    subtitle: "Sabores do Japão ao Mediterrâneo",
    imageUrl:
      "https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?auto=format&fit=crop&w=800&q=80",
    filters: {
      occasion: "new_experiences",
      cuisines: ["japanese", "mexican", "mediterranean", "french"],
    },
  },
  {
    slug: "omakase",
    mood: "new_experiences",
    title: "Balcão japonês",
    subtitle: "Omakase e izakaya autênticos",
    imageUrl:
      "https://images.unsplash.com/photo-1553621042-f6e147245754?auto=format&fit=crop&w=800&q=80",
    filters: { occasion: "new_experiences", cuisines: ["japanese"] },
  },
  {
    slug: "vegetariano-criativo",
    mood: "new_experiences",
    title: "Vegetariano e leve",
    subtitle: "Ingredientes sazonais e frescos",
    imageUrl:
      "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80",
    filters: { occasion: "new_experiences", cuisines: ["vegetarian", "mediterranean"] },
  },
  {
    slug: "lugar-tematico",
    mood: "new_experiences",
    title: "Lugar temático",
    subtitle: "Ambientação imersiva e fora do óbvio",
    imageUrl:
      "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=800&q=80",
    filters: { occasion: "new_experiences", ambience: ["themed"] },
  },
];

export function getExperiencesForMood(mood: Occasion): ExperiencePreset[] {
  return EXPERIENCE_PRESETS.filter((preset) => preset.mood === mood);
}

export function findExperienceBySlug(slug: string | null | undefined): ExperiencePreset | null {
  if (!slug) return null;
  return EXPERIENCE_PRESETS.find((preset) => preset.slug === slug) ?? null;
}

export function expandExperiencePreset(slug: string): SearchFilters | null {
  const preset = findExperienceBySlug(slug);
  if (!preset) return null;
  return normalizeFilters(preset.filters);
}

export interface QuickSearchSuggestion {
  label: string;
  query: string;
}

export const QUICK_SEARCH_SUGGESTIONS: readonly QuickSearchSuggestion[] = [
  {
    label: "Um date romântico",
    query:
      "Quero sair para um date romântico em um lugar intimista e tranquilo com desconto",
  },
  {
    label: "Um rolê com amigos",
    query: "Quero encontrar uma hamburgueria ou bar animado para sair com amigos",
  },
  {
    label: "Um café tranquilo",
    query: "Quero um café tranquilo para conversar",
  },
  {
    label: "Um programa em família",
    query: "Quero levar minha família para conhecer uma sorveteria ou restaurante acolhedor",
  },
];

export const EXAMPLE_QUERIES: readonly string[] = QUICK_SEARCH_SUGGESTIONS.map(
  (item) => item.query
);
