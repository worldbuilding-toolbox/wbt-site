// Which storage backend the app is using right now.
//
// `local` — the original client-only prototype (localStorage).
// `supabase` — Supabase auth + Postgres. Enabled only when both env vars
// are present at build time so the prototype keeps running in
// environments without a Supabase project.

export type StorageMode = "local" | "supabase";

export function storageMode(): StorageMode {
  if (
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return "supabase";
  }
  return "local";
}

export const isSupabaseMode = storageMode() === "supabase";
