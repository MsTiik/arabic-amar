"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import type { UserProgress } from "@/lib/types";

export type SyncStatus = "disabled" | "signed-out" | "syncing" | "synced" | "error";

export interface CloudProgressRow {
  user_id: string;
  progress: UserProgress;
  updated_at: string;
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** True when a page address is where an emailed sign-in link lands. */
export function isSignInLinkLanding(href: string): boolean {
  return /[#?&]access_token=/.test(href);
}

// Read on load: Supabase removes the token from the address once it is used.
let signInLinkPending =
  typeof window !== "undefined" && isSignInLinkLanding(window.location.href);

/** Once per emailed-link sign-in: true the first time it is asked, then false. */
export function takeSignInLinkArrival(): boolean {
  const pending = signInLinkPending;
  signInLinkPending = false;
  return pending;
}

let client: SupabaseClient | null = null;

export function isCloudSyncConfigured(): boolean {
  return Boolean(url && anonKey);
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!isCloudSyncConfigured()) return null;
  if (!client) {
    client = createClient(url as string, anonKey as string, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
  }
  return client;
}

export async function signInWithEmail(email: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("Progress sync is not configured.");
  const origin = window.location.origin;
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: origin,
    },
  });
  if (error) throw error;
}

export async function verifyEmailCode(email: string, code: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("Progress sync is not configured.");
  const { error } = await supabase.auth.verifyOtp({
    email,
    token: code,
    type: "email",
  });
  if (error) throw error;
}

/** Signs out on this device only: the person's own phone stays signed in. */
export async function signOutOfSync(): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) throw error;
}

/** When the cloud copy last changed; far smaller to fetch than the copy itself. */
export async function loadCloudUpdatedAt(userId: string): Promise<string | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("user_progress")
    .select("updated_at")
    .eq("user_id", userId)
    .maybeSingle<Pick<CloudProgressRow, "updated_at">>();
  if (error) throw error;
  return data?.updated_at ?? null;
}

export async function loadCloudProgress(userId: string): Promise<UserProgress | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("user_progress")
    .select("progress")
    .eq("user_id", userId)
    .maybeSingle<Pick<CloudProgressRow, "progress">>();
  if (error) throw error;
  return data?.progress ?? null;
}

/** Save this device's copy; returns the time stored with it. */
export async function saveCloudProgress(userId: string, progress: UserProgress): Promise<string | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("user_progress")
    .upsert({
      user_id: userId,
      progress,
      updated_at: new Date().toISOString(),
    })
    .select("updated_at")
    .single<Pick<CloudProgressRow, "updated_at">>();
  if (error) throw error;
  return data.updated_at;
}
