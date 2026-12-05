export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      restaurants: {
        Row: {
          id: string;
          slug: string;
          name: string;
          description: string;
          cuisine: string;
          neighborhood: string;
          city: string;
          occasions: string[];
          ambience_tags: string[];
          price_level: number;
          average_ticket_min: number;
          average_ticket_max: number;
          benefit_available: boolean;
          demo_benefit_title: string | null;
          demo_benefit_description: string | null;
          reservation_available: boolean;
          remote_queue_available: boolean;
          family_friendly: boolean;
          image_url: string;
          gallery_urls: string[];
          is_demo: boolean;
          created_at: string;
        };
        Insert: {
          id: string;
          slug: string;
          name: string;
          description: string;
          cuisine: string;
          neighborhood: string;
          city?: string;
          occasions: string[];
          ambience_tags: string[];
          price_level: number;
          average_ticket_min: number;
          average_ticket_max: number;
          benefit_available?: boolean;
          demo_benefit_title?: string | null;
          demo_benefit_description?: string | null;
          reservation_available?: boolean;
          remote_queue_available?: boolean;
          family_friendly?: boolean;
          image_url: string;
          gallery_urls?: string[];
          is_demo?: boolean;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurants"]["Insert"]>;
        Relationships: [];
      };
      favorites: {
        Row: {
          id: string;
          user_id: string;
          restaurant_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          restaurant_id: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["favorites"]["Insert"]>;
        Relationships: [];
      };
      benefit_interests: {
        Row: {
          id: string;
          user_id: string;
          restaurant_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          restaurant_id: string;
          created_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["benefit_interests"]["Insert"]
        >;
        Relationships: [];
      };
      reservation_intents: {
        Row: {
          id: string;
          user_id: string;
          restaurant_id: string;
          party_size: number;
          desired_date: string;
          period: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          restaurant_id: string;
          party_size: number;
          desired_date: string;
          period: string;
          created_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["reservation_intents"]["Insert"]
        >;
        Relationships: [];
      };
      user_events: {
        Row: {
          id: string;
          user_id: string;
          restaurant_id: string | null;
          event_type: string;
          normalized_filters: Json | null;
          results_count: number | null;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          restaurant_id?: string | null;
          event_type: string;
          normalized_filters?: Json | null;
          results_count?: number | null;
          metadata?: Json;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["user_events"]["Insert"]>;
        Relationships: [];
      };
      ai_interpretations: {
        Row: {
          id: string;
          user_id: string;
          model: string;
          prompt_version: string;
          source: string;
          status: string;
          gemini_called: boolean;
          cache_hit: boolean;
          attempts: number;
          error_code: string | null;
          fallback_reason: string | null;
          input_tokens: number | null;
          output_tokens: number | null;
          thinking_tokens: number | null;
          total_tokens: number | null;
          latency_ms: number;
          input_chars: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          model: string;
          prompt_version: string;
          source: string;
          status: string;
          gemini_called?: boolean;
          cache_hit?: boolean;
          attempts?: number;
          error_code?: string | null;
          fallback_reason?: string | null;
          input_tokens?: number | null;
          output_tokens?: number | null;
          thinking_tokens?: number | null;
          total_tokens?: number | null;
          latency_ms: number;
          input_chars: number;
          created_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["ai_interpretations"]["Insert"]
        >;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
