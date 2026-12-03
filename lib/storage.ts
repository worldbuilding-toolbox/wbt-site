// Unified storage adapter.
//
// Wraps the original localStorage store (components/store.ts) and the
// Supabase data layer (lib/supabase/data.ts) behind one async surface so
// App.tsx / Dashboard.tsx don't have to branch per-call.
//
// Scope for Phase 1b: the top-level flow — current user, listing/
// creating/deleting worlds. Timeline, articles and ideas still call
// components/store.ts directly for now; they migrate in later ticks.

"use client";

import {
  createWorld as localCreateWorld,
  deleteWorld as localDeleteWorld,
  getCurrentUser as localGetCurrentUser,
  getWorlds as localGetWorlds,
  seedWorld as localSeedWorld,
  signOut as localSignOut,
  type User,
  type World,
} from "@/components/store";
import { isSupabaseMode } from "./mode";
import {
  createWorldRow,
  deleteWorldRow,
  listMyWorlds,
  type WorldRow,
} from "./supabase/data";
import {
  getSessionUser as supaGetSessionUser,
  signOut as supaSignOut,
} from "./supabase/auth";

const WORLD_COVERS = [
  "linear-gradient(135deg, #0b0e14 0%, #11151d 50%, #0d1219 100%)",
  "linear-gradient(135deg, #0b0e14 0%, #131924 50%, #0b1220 100%)",
  "linear-gradient(135deg, #060810 0%, #0e1520 50%, #0b0e14 100%)",
];

const ERA_COLORS = ["#7fdbff", "#6ad6a3", "#f0b860", "#e86464", "#a06a1d", "#7a2e2a"];

function worldRowToWorld(row: WorldRow, index: number): World {
  return {
    id: row.id,
    userId: row.owner_id,
    name: row.name,
    genre: row.genre ?? "Science Fiction",
    tagline: row.tagline ?? "",
    color: ERA_COLORS[index % ERA_COLORS.length],
    eraLabel: row.era_label,
    negLabel: row.neg_label,
    posLabel: row.pos_label,
    cover: row.cover ?? WORLD_COVERS[index % WORLD_COVERS.length],
    createdAt: row.created_at,
  };
}

export async function getCurrentUser(): Promise<User | null> {
  if (isSupabaseMode) {
    const u = await supaGetSessionUser();
    if (!u) return null;
    const meta = (u.user_metadata ?? {}) as { display_name?: string };
    return {
      id: u.id,
      name: meta.display_name ?? u.email?.split("@")[0] ?? "You",
      email: u.email ?? "",
      passwordHash: "",
    };
  }
  return localGetCurrentUser();
}

export async function getWorlds(userId: string): Promise<World[]> {
  if (isSupabaseMode) {
    const rows = await listMyWorlds();
    return rows.map((row, i) => worldRowToWorld(row, i));
  }
  return localGetWorlds(userId);
}

export async function createWorld(
  userId: string,
  name: string,
  genre: string,
  tagline: string,
): Promise<World> {
  if (isSupabaseMode) {
    const row = await createWorldRow({ ownerId: userId, name, genre, tagline });
    // No server-side seed for now — a new Supabase world starts empty.
    // Users can add their own first era/event. (Local-mode seeding was
    // a demo affordance and arguably should go away there too.)
    return worldRowToWorld(row, 0);
  }
  const world = localCreateWorld(userId, name, genre, tagline);
  localSeedWorld(world);
  return world;
}

export async function deleteWorld(worldId: string): Promise<void> {
  if (isSupabaseMode) {
    await deleteWorldRow(worldId);
    return;
  }
  localDeleteWorld(worldId);
}

export async function signOut(): Promise<void> {
  if (isSupabaseMode) {
    await supaSignOut();
    return;
  }
  localSignOut();
}
