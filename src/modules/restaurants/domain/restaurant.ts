import type {
  AmbienceTag,
  Cuisine,
  Neighborhood,
  Occasion,
  PriceLevel,
} from "./vocabulary";

export interface Restaurant {
  id: string;
  slug: string;
  name: string;
  description: string;
  cuisine: Cuisine;
  neighborhood: Neighborhood;
  city: string;
  occasions: readonly Occasion[];
  ambienceTags: readonly AmbienceTag[];
  priceLevel: PriceLevel;
  averageTicketMin: number;
  averageTicketMax: number;
  benefitAvailable: boolean;
  demoBenefitTitle: string | null;
  demoBenefitDescription: string | null;
  reservationAvailable: boolean;
  remoteQueueAvailable: boolean;
  familyFriendly: boolean;
  imageUrl: string;
  galleryUrls: readonly string[];
  isDemo: boolean;
  createdAt: string;
}

export interface RestaurantCandidateQuery {
  occasion?: Occasion | null;
  cuisines?: readonly Cuisine[];
  neighborhoods?: readonly Neighborhood[];
  budgetMaxPerPerson?: number | null;
  requireBenefit?: boolean;
  requireReservation?: boolean;
  requireFamilyFriendly?: boolean;
}
