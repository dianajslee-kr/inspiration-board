"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { hashKey, newCaptureKey } from "@/lib/capture/keys";

export async function createCaptureKey(label: string) {
  const supabase = await createClient();
  const key = newCaptureKey();
  const { error } = await supabase
    .from("capture_keys")
    .insert({ key_hash: hashKey(key), label: label.trim() || "My capture key" });
  if (error) return { error: error.message };
  revalidatePath("/settings");
  return { key }; // shown once, never stored in plain text
}

export async function revokeCaptureKey(id: string) {
  const supabase = await createClient();
  await supabase.from("capture_keys").update({ revoked_at: new Date().toISOString() }).eq("id", id);
  revalidatePath("/settings");
}

/** "Back up to Notion now" (same as the nightly backup, for your items only). */
export async function backUpToNotionNow() {
  const { syncItemsToNotion } = await import("@/lib/notion");
  const supabase = await createClient();
  try {
    return await syncItemsToNotion(supabase, 40);
  } catch (e) {
    return { ok: false as const, error: e instanceof Error ? e.message : String(e) };
  }
}
