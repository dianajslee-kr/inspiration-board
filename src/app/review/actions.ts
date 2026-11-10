"use server";
import { createClient } from "@/lib/supabase/server";

export async function markReviewed(summary: Record<string, unknown>) {
  const supabase = await createClient();
  const { error } = await supabase.from("reviews").insert({ summary });
  return error ? { ok: false, error: error.message } : { ok: true };
}
