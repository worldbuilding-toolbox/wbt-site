"use client";

import { createClient } from "./client";
import type { Visibility, WorldRole } from "./types";

// Row shapes that mirror supabase/migrations/0001_init.sql, kept thin so the
// UI can import them without the hand-stub Database type leaking through.

export type WorldRow = {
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

export type EraRow = {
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

export type EventRow = {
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

export type ArticleRow = {
  id: string;
  world_id: string;
  created_by: string | null;
  title: string;
  subtitle: string | null;
  tagline: string | null;
  kind: string | null;
  color: string | null;
  image_url: string | null;
  facts: unknown;
  body: unknown;
  attachments: unknown;
  links: string[];
  updated_at: string;
  visibility_level: Visibility;
  visible_to: string[];
};

export type IdeaRow = {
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
  suggested_links: unknown;
  visibility_level: Visibility;
  visible_to: string[];
};

export type MembershipRow = {
  world_id: string;
  user_id: string;
  role: WorldRole;
  player_group: string | null;
  invited_at: string;
  joined_at: string | null;
};

export type MapRow = {
  id: string;
  world_id: string;
  name: string;
  image_url: string;
  width: number | null;
  height: number | null;
  visibility_level: Visibility;
  visible_to: string[];
};

// ============================================================================
// Maps
// ============================================================================

export async function listMaps(worldId: string): Promise<MapRow[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("maps")
    .select("*")
    .eq("world_id", worldId);
  if (error) throw error;
  return (data ?? []) as MapRow[];
}

export async function uploadMap(input: {
  worldId: string;
  name: string;
  file: File;
}): Promise<MapRow> {
  const supabase = createClient();
  const ext = input.file.name.split(".").pop() ?? "png";
  const path = `${input.worldId}/${crypto.randomUUID()}.${ext}`;

  const { error: upErr } = await supabase.storage
    .from("maps")
    .upload(path, input.file, { cacheControl: "3600", upsert: false });
  if (upErr) throw upErr;

  // Signed URL for private bucket — short-lived read links the client refreshes.
  const { data: signed, error: signErr } = await supabase.storage
    .from("maps")
    .createSignedUrl(path, 60 * 60 * 24 * 7);
  if (signErr) throw signErr;

  const { data, error } = await supabase
    .from("maps")
    .insert({
      world_id: input.worldId,
      name: input.name,
      image_url: signed.signedUrl,
    })
    .select("*")
    .single();
  if (error) throw error;
  return data as MapRow;
}

export async function deleteMap(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("maps").delete().eq("id", id);
  if (error) throw error;
}

// ============================================================================
// Worlds
// ============================================================================

export async function listMyWorlds(): Promise<WorldRow[]> {
  const supabase = createClient();
  // RLS limits the result to worlds the user is a member of.
  const { data, error } = await supabase
    .from("worlds")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as WorldRow[];
}

export async function createWorldRow(input: {
  ownerId: string;
  name: string;
  genre?: string;
  tagline?: string;
}): Promise<WorldRow> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("worlds")
    .insert({
      owner_id: input.ownerId,
      name: input.name,
      genre: input.genre ?? null,
      tagline: input.tagline ?? null,
    })
    .select("*")
    .single();
  if (error) throw error;

  // Creator must also hold a membership row with role=owner for RLS to
  // treat later reads as world-member reads. The 0001 migration's member-cap
  // trigger allows this (first row for the world).
  await supabase
    .from("world_memberships")
    .insert({
      world_id: (data as WorldRow).id,
      user_id: input.ownerId,
      role: "owner",
      joined_at: new Date().toISOString(),
    })
    .select()
    .maybeSingle();

  return data as WorldRow;
}

export async function updateWorldRow(id: string, patch: Partial<WorldRow>): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("worlds").update(patch).eq("id", id);
  if (error) throw error;
}

export async function deleteWorldRow(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("worlds").delete().eq("id", id);
  if (error) throw error;
}

// ============================================================================
// Memberships
// ============================================================================

export async function listMembers(worldId: string): Promise<MembershipRow[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("world_memberships")
    .select("*")
    .eq("world_id", worldId);
  if (error) throw error;
  return (data ?? []) as MembershipRow[];
}

export type InvitationRow = {
  id: string;
  world_id: string;
  email: string;
  role: WorldRole;
  invited_by: string;
  created_at: string;
  expires_at: string;
  accepted_at: string | null;
};

export async function listInvitations(worldId: string): Promise<InvitationRow[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("world_invitations")
    .select("*")
    .eq("world_id", worldId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as InvitationRow[];
}

export async function createInvitation(input: {
  worldId: string;
  email: string;
  role: WorldRole;
  invitedBy: string;
}): Promise<InvitationRow> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("world_invitations")
    .insert({
      world_id: input.worldId,
      email: input.email.trim().toLowerCase(),
      role: input.role,
      invited_by: input.invitedBy,
    })
    .select("*")
    .single();
  if (error) throw error;
  return data as InvitationRow;
}

export async function deleteInvitation(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("world_invitations").delete().eq("id", id);
  if (error) throw error;
}

// ============================================================================
// Eras
// ============================================================================

export async function listEras(worldId: string): Promise<EraRow[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("eras")
    .select("*")
    .eq("world_id", worldId)
    .order("from_year", { ascending: true });
  if (error) throw error;
  return (data ?? []) as EraRow[];
}

export async function createEraRow(input: {
  worldId: string;
  name: string;
  shortLabel?: string;
  fromYear: number;
  toYear: number;
  color?: string;
  visibility?: Visibility;
  visibleTo?: string[];
}): Promise<EraRow> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("eras")
    .insert({
      world_id: input.worldId,
      name: input.name,
      short_label: input.shortLabel ?? null,
      from_year: input.fromYear,
      to_year: input.toYear,
      color: input.color ?? null,
      visibility_level: input.visibility ?? "world",
      visible_to: input.visibleTo ?? [],
    })
    .select("*")
    .single();
  if (error) throw error;
  return data as EraRow;
}

// ============================================================================
// Events
// ============================================================================

export async function listEvents(worldId: string): Promise<EventRow[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("world_id", worldId);
  if (error) throw error;
  return (data ?? []) as EventRow[];
}

export async function createEventRow(input: {
  worldId: string;
  eraId?: string;
  eraYear: number;
  title: string;
  description?: string;
  kind?: string;
  place?: string;
  visibility?: Visibility;
  visibleTo?: string[];
}): Promise<EventRow> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("events")
    .insert({
      world_id: input.worldId,
      era_id: input.eraId ?? null,
      era_year: input.eraYear,
      title: input.title,
      description: input.description ?? null,
      kind: input.kind ?? null,
      place: input.place ?? null,
      visibility_level: input.visibility ?? "world",
      visible_to: input.visibleTo ?? [],
    })
    .select("*")
    .single();
  if (error) throw error;
  return data as EventRow;
}

// ============================================================================
// Articles
// ============================================================================

export async function listArticles(worldId: string): Promise<ArticleRow[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("articles")
    .select("*")
    .eq("world_id", worldId)
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as ArticleRow[];
}

export async function createArticleRow(input: {
  worldId: string;
  createdBy: string;
  title: string;
  kind: string;
  visibility?: Visibility;
  visibleTo?: string[];
}): Promise<ArticleRow> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("articles")
    .insert({
      world_id: input.worldId,
      created_by: input.createdBy,
      title: input.title,
      kind: input.kind,
      visibility_level: input.visibility ?? "world",
      visible_to: input.visibleTo ?? [],
    })
    .select("*")
    .single();
  if (error) throw error;
  return data as ArticleRow;
}

export async function updateArticleRow(id: string, patch: Partial<ArticleRow>): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("articles").update(patch).eq("id", id);
  if (error) throw error;
}

// ============================================================================
// Ideas
// ============================================================================

export async function listIdeas(worldId: string): Promise<IdeaRow[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("ideas")
    .select("*")
    .eq("world_id", worldId)
    .order("captured_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as IdeaRow[];
}

export async function listUnfiledIdeas(worldId: string): Promise<IdeaRow[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("ideas")
    .select("*")
    .eq("world_id", worldId)
    .eq("filed", false)
    .order("captured_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as IdeaRow[];
}

export async function createIdeaRow(input: {
  worldId: string;
  capturedBy: string;
  title: string;
  note?: string;
  imageUrl?: string;
  visibility?: Visibility;
  visibleTo?: string[];
}): Promise<IdeaRow> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("ideas")
    .insert({
      world_id: input.worldId,
      captured_by: input.capturedBy,
      title: input.title,
      note: input.note ?? null,
      image_url: input.imageUrl ?? null,
      visibility_level: input.visibility ?? "world",
      visible_to: input.visibleTo ?? [],
    })
    .select("*")
    .single();
  if (error) throw error;
  return data as IdeaRow;
}

export async function markIdeaFiled(id: string, section?: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("ideas")
    .update({ filed: true, section: section ?? null })
    .eq("id", id);
  if (error) throw error;
}
