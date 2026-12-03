"use client";

import { createBrowserClient } from "@supabase/ssr";

// Drop the Database generic until we can run `supabase gen types` against a
// real project. The hand-shaped stub in ./types.ts is kept as documentation
// of intent and will be swapped in later.
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
