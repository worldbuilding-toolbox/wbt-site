"use client";

import { createClient } from "./client";

export type AuthResult = { ok: true } | { ok: false; error: string };

export async function signUpWithEmail(
  email: string,
  password: string,
  displayName: string,
): Promise<AuthResult> {
  const supabase = createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: displayName },
      emailRedirectTo:
        typeof window === "undefined" ? undefined : `${window.location.origin}/auth/callback`,
    },
  });
  if (error) return { ok: false, error: error.message };

  // Mirror into profiles — RLS allows a user to insert their own row.
  if (data.user) {
    await supabase
      .from("profiles")
      .insert({ id: data.user.id, display_name: displayName, email })
      .select()
      .maybeSingle();
  }
  return { ok: true };
}

export async function signInWithPassword(email: string, password: string): Promise<AuthResult> {
  const supabase = createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function signInWithMagicLink(email: string): Promise<AuthResult> {
  const supabase = createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo:
        typeof window === "undefined" ? undefined : `${window.location.origin}/auth/callback`,
    },
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function signOut(): Promise<void> {
  const supabase = createClient();
  await supabase.auth.signOut();
}

export async function getSessionUser() {
  const supabase = createClient();
  const { data } = await supabase.auth.getUser();
  return data.user ?? null;
}
