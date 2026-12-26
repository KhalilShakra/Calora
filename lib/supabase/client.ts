import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let cached: SupabaseClient | null | undefined;

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  const part = token.split(".")[1];
  if (!part) return null;
  try {
    const padded = part.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((part.length + 3) % 4);
    const json =
      typeof atob === "function"
        ? atob(padded)
        : Buffer.from(part, "base64url").toString("utf8");
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function isPublicSupabaseKey(key: string): boolean {
  const trimmed = key.trim();
  if (!trimmed || trimmed.startsWith("sb_secret_")) return false;
  if (trimmed.startsWith("sb_publishable_")) return true;
  return decodeJwtPayload(trimmed)?.role === "anon";
}

export function getSupabase(): SupabaseClient | null {
  if (cached !== undefined) return cached;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  cached =
    url && key && isPublicSupabaseKey(key)
      ? createClient(url, key, {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true,
            storage: typeof window === "undefined" ? undefined : window.localStorage,
          },
        })
      : null;
  return cached;
}

export function isCloudEnabled(): boolean {
  return getSupabase() !== null;
}
