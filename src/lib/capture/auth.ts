// Checks "Authorization: Bearer ibk_…" (capture key) for the doors that work without a browser sign-in:
// iPhone Shortcut, Chrome extension (dog buddy), Gmail script.
import type { SupabaseClient } from "@supabase/supabase-js";
import { hashKey } from "./keys";

export async function checkCaptureKey(db: SupabaseClient, request: Request) {
  const auth = request.headers.get("authorization") ?? "";
  const key = auth.replace(/^Bearer\s+/i, "").trim();
  if (!key.startsWith("ibk_")) return null;
  const { data } = await db.from("capture_keys").select("id, user_id, revoked_at").eq("key_hash", hashKey(key)).maybeSingle();
  if (!data || data.revoked_at) return null;
  return data as { id: string; user_id: string; revoked_at: string | null };
}

/** "Collecting for: Personal brand IG" → the save joins that theme (made once, reused after). */
export async function addToCollection(db: SupabaseClient, userId: string, itemId: string, name: string) {
  const clean = name.trim().slice(0, 80);
  if (!clean) return;
  const { data: found } = await db.from("themes").select("id").eq("user_id", userId).ilike("name", clean).limit(1).maybeSingle();
  let themeId = found?.id as string | undefined;
  if (!themeId) {
    const { data: made } = await db.from("themes").insert({ user_id: userId, name: clean, origin: "user" }).select("id").single();
    themeId = made?.id;
  }
  if (themeId)
    await db.from("item_themes").upsert({ item_id: itemId, theme_id: themeId, origin: "user", confirmed: true }, { onConflict: "item_id,theme_id" });
}
