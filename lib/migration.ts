"use client";

import { createClient } from "./supabase/client";

// ============================================================================
// localStorage → Supabase one-shot migration.
//
// Flow:
//   1. User signs in to Supabase for the first time.
//   2. We check `wbt:migrated:<userId>` — if set, nothing to do.
//   3. We read all `wbt:*` keys into one JSON blob.
//   4. We offer them a download of the blob (safety net) BEFORE any writes.
//   5. We upload: worlds → eras → events → articles → ideas, in that order.
//   6. We mark `wbt:migrated:<userId>` so we never do it twice.
// ============================================================================

const MIGRATED_KEY = (userId: string) => `wbt:migrated:${userId}`;

type Dump = {
  version: 1;
  exportedAt: string;
  users: unknown;
  currentUser: unknown;
  worlds: unknown;
  byWorld: Record<
    string,
    { eras: unknown; events: unknown; articles: unknown; ideas: unknown }
  >;
};

export function alreadyMigrated(userId: string): boolean {
  if (typeof window === "undefined") return true;
  return localStorage.getItem(MIGRATED_KEY(userId)) === "1";
}

export function markMigrated(userId: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem(MIGRATED_KEY(userId), "1");
}

export function dumpLocalStorage(): Dump {
  const read = (k: string, fallback: unknown) => {
    try {
      const raw = localStorage.getItem(k);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  };

  const worlds = read("wbt:worlds", []) as Array<{ id: string }>;
  const byWorld: Dump["byWorld"] = {};
  for (const w of worlds) {
    byWorld[w.id] = {
      eras: read(`wbt:eras:${w.id}`, []),
      events: read(`wbt:events:${w.id}`, []),
      articles: read(`wbt:articles:${w.id}`, []),
      ideas: read(`wbt:ideas:${w.id}`, []),
    };
  }

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    users: read("wbt:users", []),
    currentUser: read("wbt:currentUser", null),
    worlds,
    byWorld,
  };
}

export function downloadDump(dump: Dump) {
  const blob = new Blob([JSON.stringify(dump, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `wbt-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export type MigrationResult = {
  ok: boolean;
  worldsImported: number;
  itemsImported: number;
  errors: string[];
};

export async function migrateLocalToSupabase(userId: string): Promise<MigrationResult> {
  const supabase = createClient();
  const dump = dumpLocalStorage();
  const errors: string[] = [];
  let worldsImported = 0;
  let itemsImported = 0;

  const worlds = dump.worlds as Array<{
    id: string;
    name: string;
    genre?: string;
    tagline?: string;
    eraLabel?: string;
    negLabel?: string;
    posLabel?: string;
    cover?: string;
    createdAt?: string;
  }>;

  for (const w of worlds) {
    // Insert world owned by the signed-in user. We let Postgres mint a fresh
    // uuid so the localStorage id (crypto.randomUUID) is remapped — otherwise
    // two users migrating the same browser would collide.
    const { data: inserted, error } = await supabase
      .from("worlds")
      .insert({
        owner_id: userId,
        name: w.name,
        genre: w.genre ?? null,
        tagline: w.tagline ?? null,
        era_label: w.eraLabel ?? "Era",
        neg_label: w.negLabel ?? "BF",
        pos_label: w.posLabel ?? "AF",
        cover: w.cover ?? null,
      })
      .select("id")
      .single();

    if (error || !inserted) {
      errors.push(`world "${w.name}": ${error?.message ?? "insert failed"}`);
      continue;
    }

    worldsImported += 1;
    const newWorldId = inserted.id;
    const bucket = dump.byWorld[w.id];
    if (!bucket) continue;

    // Owner also needs a membership row with role=owner.
    await supabase
      .from("world_memberships")
      .insert({
        world_id: newWorldId,
        user_id: userId,
        role: "owner",
        joined_at: new Date().toISOString(),
      })
      .select()
      .maybeSingle();

    // Eras keep their id→new-id mapping so events can point back to them.
    const eras = bucket.eras as Array<{
      id: string;
      name: string;
      shortLabel?: string;
      from: number;
      to: number;
      color?: string;
    }>;
    const eraIdMap = new Map<string, string>();
    for (const e of eras) {
      const { data, error } = await supabase
        .from("eras")
        .insert({
          world_id: newWorldId,
          name: e.name,
          short_label: e.shortLabel ?? null,
          from_year: e.from,
          to_year: e.to,
          color: e.color ?? null,
        })
        .select("id")
        .single();
      if (!error && data) {
        eraIdMap.set(e.id, data.id);
        itemsImported += 1;
      } else if (error) {
        errors.push(`era "${e.name}" in "${w.name}": ${error.message}`);
      }
    }

    const events = bucket.events as Array<{
      eraYear: number;
      title: string;
      desc: string;
      kind: string;
      eraId: string;
      place?: string;
    }>;
    if (events.length) {
      const rows = events.map((ev) => ({
        world_id: newWorldId,
        era_id: eraIdMap.get(ev.eraId) ?? null,
        era_year: ev.eraYear,
        title: ev.title,
        description: ev.desc,
        kind: ev.kind,
        place: ev.place ?? null,
      }));
      const { error } = await supabase.from("events").insert(rows);
      if (error) errors.push(`events in "${w.name}": ${error.message}`);
      else itemsImported += rows.length;
    }

    const articles = bucket.articles as Array<{
      title: string;
      subtitle?: string;
      tagline?: string;
      kind: string;
      color?: string;
      imageUrl?: string;
      facts?: unknown;
      body?: unknown;
      attachments?: unknown;
    }>;
    if (articles.length) {
      const rows = articles.map((a) => ({
        world_id: newWorldId,
        created_by: userId,
        title: a.title,
        subtitle: a.subtitle ?? null,
        tagline: a.tagline ?? null,
        kind: a.kind,
        color: a.color ?? null,
        image_url: a.imageUrl ?? null,
        facts: a.facts ?? [],
        body: a.body ?? [],
        attachments: a.attachments ?? [],
      }));
      const { error } = await supabase.from("articles").insert(rows);
      if (error) errors.push(`articles in "${w.name}": ${error.message}`);
      else itemsImported += rows.length;
    }

    const ideas = bucket.ideas as Array<{
      title: string;
      note?: string;
      imageUrl?: string;
      glyph?: string;
      color?: string;
      filed?: boolean;
      section?: string;
    }>;
    if (ideas.length) {
      const rows = ideas.map((i) => ({
        world_id: newWorldId,
        captured_by: userId,
        title: i.title,
        note: i.note ?? null,
        image_url: i.imageUrl ?? null,
        glyph: i.glyph ?? null,
        color: i.color ?? null,
        filed: i.filed ?? false,
        section: i.section ?? null,
      }));
      const { error } = await supabase.from("ideas").insert(rows);
      if (error) errors.push(`ideas in "${w.name}": ${error.message}`);
      else itemsImported += rows.length;
    }
  }

  const ok = errors.length === 0;
  if (ok) markMigrated(userId);
  return { ok, worldsImported, itemsImported, errors };
}
