"use server";

import { createClient } from "@/lib/supabase/server";
import { fetchLinkPreview } from "@/lib/capture/link-preview";
import { runCaptureAgent } from "@/agents/capture/run";

/** Runs right after a capture is saved: link preview first, then the Capture agent. */
export async function afterCapture(itemId: string) {
  const supabase = await createClient();
  const { data: item } = await supabase.from("items").select("id, source_url").eq("id", itemId).single();
  if (!item) return;
  if (item.source_url) {
    const preview = await fetchLinkPreview(item.source_url);
    if (preview) await supabase.from("items").update({ preview }).eq("id", itemId);
  }
  await runCaptureAgent(supabase, itemId);
}

/** "Retry" on one card. */
export async function retagItem(itemId: string) {
  const supabase = await createClient();
  return runCaptureAgent(supabase, itemId);
}

/** Tags items still waiting (e.g. saved while the AI was busy). Up to 10 per click. */
export async function tagPending() {
  const supabase = await createClient();
  const { data: items } = await supabase
    .from("items")
    .select("id")
    .in("ai_status", ["pending", "failed"])
    .order("created_at", { ascending: true })
    .limit(10);
  let done = 0;
  for (const i of items ?? []) {
    const r = await runCaptureAgent(supabase, i.id);
    if (r.ok) done++;
  }
  return { done, total: items?.length ?? 0 };
}
