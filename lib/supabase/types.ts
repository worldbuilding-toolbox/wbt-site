// Generated schema types will live here once `supabase gen types` runs against
// a real project. Until then this is a hand-shaped stub that mirrors
// supabase/migrations/0001_init.sql so downstream code can import a Database
// type without the migrations having been applied anywhere.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Visibility = "world" | "gm_only" | "custom";
export type WorldRole = "owner" | "gm" | "player";

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: { id: string; display_name: string; email: string; created_at: string };
        Insert: { id: string; display_name: string; email: string; created_at?: string };
        Update: Partial<{ display_name: string; email: string }>;
      };
      worlds: {
        Row: {
          id: string;
          owner_id: string;
          name: string;
          genre: string | null;
          tagline: string | null;
          era_label: string;
          neg_label: string;
          pos_label: string;
          cover: string | null;
          created_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["worlds"]["Row"], "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["worlds"]["Row"]>;
      };
      world_memberships: {
        Row: {
          world_id: string;
          user_id: string;
          role: WorldRole;
          player_group: string | null;
          invited_at: string;
          joined_at: string | null;
        };
        Insert: Omit<
          Database["public"]["Tables"]["world_memberships"]["Row"],
          "invited_at"
        > & { invited_at?: string };
        Update: Partial<Database["public"]["Tables"]["world_memberships"]["Row"]>;
      };
    };
    Views: Record<string, never>;
    Functions: {
      can_read_row: {
        Args: { p_world_id: string; p_level: Visibility; p_visible_to: string[] };
        Returns: boolean;
      };
      can_write_world: { Args: { p_world_id: string }; Returns: boolean };
      is_world_member: { Args: { p_world_id: string }; Returns: boolean };
    };
    Enums: {
      world_role: WorldRole;
      visibility_level: Visibility;
    };
  };
};
