"use server";

import { createClient } from "@/lib/supabase/server";
import { fetchLinkPreview } from "@/lib/capture/link-preview";

/** Called right after a capture is saved. Phase 3 will also start AI tagging here. */
export async function afterCapture(itemId: string) {
  const supabase = await createClient();
  const { data: item } = await supabase
    .from("items")
    .select("id, source_url")
    .eq("id", itemId)
    .single();
  if (!item?.source_url) return;
  const preview = await fetchLinkPreview(item.source_url);
  if (preview) await supabase.from("items").update({ preview }).eq("id", itemId);
}
