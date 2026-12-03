// Generated schema types will live here once `supabase gen types` runs
// against a real project. Until then this is a hand-shaped stub that
// mirrors supabase/migrations/0001_init.sql.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Visibility = "world" | "gm_only" | "custom";
export type WorldRole = "owner" | "gm" | "player";

type Row<T> = T;
type Insert<T> = Partial<T> & Record<string, unknown>;
type Update<T> = Partial<T>;

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: { id: string; display_name: string; email: string; created_at: string };
        Insert: Insert<Database["public"]["Tables"]["profiles"]["Row"]>;
        Update: Update<Database["public"]["Tables"]["profiles"]["Row"]>;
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
        Insert: Insert<Database["public"]["Tables"]["worlds"]["Row"]>;
        Update: Update<Database["public"]["Tables"]["worlds"]["Row"]>;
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
        Insert: Insert<Database["public"]["Tables"]["world_memberships"]["Row"]>;
        Update: Update<Database["public"]["Tables"]["world_memberships"]["Row"]>;
      };
      world_invitations: {
        Row: {
          id: string;
          world_id: string;
          email: string;
          role: WorldRole;
          invited_by: string;
          created_at: string;
          expires_at: string;
          accepted_at: string | null;
        };
        Insert: Insert<Database["public"]["Tables"]["world_invitations"]["Row"]>;
        Update: Update<Database["public"]["Tables"]["world_invitations"]["Row"]>;
      };
      eras: {
        Row: {
          id: string;
          world_id: string;
          name: string;
          short_label: string | null;
          from_year: number;
          to_year: number;
          color: string | null;
          visibility_level: Visibility;
          visible_to: string[];
        };
        Insert: Insert<Row<Database["public"]["Tables"]["eras"]["Row"]>>;
        Update: Update<Database["public"]["Tables"]["eras"]["Row"]>;
      };
      events: {
        Row: {
          id: string;
          world_id: string;
          era_id: string | null;
          era_year: number | null;
          title: string;
          description: string | null;
          kind: string | null;
          place: string | null;
          visibility_level: Visibility;
          visible_to: string[];
        };
        Insert: Insert<Database["public"]["Tables"]["events"]["Row"]>;
        Update: Update<Database["public"]["Tables"]["events"]["Row"]>;
      };
      articles: {
        Row: {
          id: string;
          world_id: string;
          created_by: string | null;
          title: string;
          subtitle: string | null;
          tagline: string | null;
          kind: string | null;
          color: string | null;
          image_url: string | null;
          facts: Json;
          body: Json;
          attachments: Json;
          links: string[];
          updated_at: string;
          visibility_level: Visibility;
          visible_to: string[];
        };
        Insert: Insert<Database["public"]["Tables"]["articles"]["Row"]>;
        Update: Update<Database["public"]["Tables"]["articles"]["Row"]>;
      };
      ideas: {
        Row: {
          id: string;
          world_id: string;
          captured_by: string | null;
          title: string;
          note: string | null;
          image_url: string | null;
          glyph: string | null;
          color: string | null;
          captured_at: string;
          filed: boolean;
          section: string | null;
          suggested_links: Json | null;
          visibility_level: Visibility;
          visible_to: string[];
        };
        Insert: Insert<Database["public"]["Tables"]["ideas"]["Row"]>;
        Update: Update<Database["public"]["Tables"]["ideas"]["Row"]>;
      };
      maps: {
        Row: {
          id: string;
          world_id: string;
          name: string;
          image_url: string;
          width: number | null;
          height: number | null;
          visibility_level: Visibility;
          visible_to: string[];
        };
        Insert: Insert<Database["public"]["Tables"]["maps"]["Row"]>;
        Update: Update<Database["public"]["Tables"]["maps"]["Row"]>;
      };
      locations: {
        Row: {
          id: string;
          map_id: string;
          article_id: string | null;
          x: number;
          y: number;
          label: string | null;
          visibility_level: Visibility;
          visible_to: string[];
        };
        Insert: Insert<Database["public"]["Tables"]["locations"]["Row"]>;
        Update: Update<Database["public"]["Tables"]["locations"]["Row"]>;
      };
      edges: {
        Row: {
          id: string;
          world_id: string;
          from_kind: string;
          from_id: string;
          rel_type: string;
          to_kind: string;
          to_id: string;
          from_year: number | null;
          to_year: number | null;
          visibility_level: Visibility;
          visible_to: string[];
          created_by: string | null;
          created_at: string;
        };
        Insert: Insert<Database["public"]["Tables"]["edges"]["Row"]>;
        Update: Update<Database["public"]["Tables"]["edges"]["Row"]>;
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
