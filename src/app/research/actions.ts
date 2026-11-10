"use server";
// Research buttons. The research itself runs in Claude Code (/research-item) or a chat app you paste from.
import { createClient } from "@/lib/supabase/server";
import { buildResearchPrompt } from "@/agents/research/instructions";
import { extractJSON, researchContext, saveBrief, SECTIONS } from "@/agents/research/brief";

export async function queueResearch(itemId: string) {
  const supabase = await createClient();
  const { data: open } = await supabase
    .from("enrichments")
    .select("id")
    .eq("item_id", itemId)
    .in("status", ["queued", "running"])
    .limit(1)
    .maybeSingle();
  if (open) return { ok: true };
  const { error } = await supabase.from("enrichments").insert({ item_id: itemId, status: "queued", trigger: "manual" });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function cancelResearch(itemId: string) {
  const supabase = await createClient();
  await supabase.from("enrichments").delete().eq("item_id", itemId).in("status", ["queued", "running", "failed"]);
  return { ok: true };
}

/** The prompt to paste into the Gemini app / any chat with web search. */
export async function getResearchPrompt(itemId: string) {
  const supabase = await createClient();
  const { text } = await researchContext(supabase, itemId);
  return buildResearchPrompt(text, "chat");
}

/** Saves a brief pasted back from a chat app. Same honesty checks as Claude Code. */
export async function savePastedBrief(itemId: string, pasted: string) {
  try {
    const supabase = await createClient();
    const raw = extractJSON(pasted);
    const { item, previousId } = await researchContext(supabase, itemId);
    const { data: open } = await supabase
      .from("enrichments")
      .select("id")
      .eq("item_id", itemId)
      .in("status", ["queued", "running"])
      .limit(1)
      .maybeSingle();
    const { notes } = await saveBrief(supabase, {
      itemId,
      userId: item.user_id,
      raw,
      ranWith: "Chat app (pasted)",
      trigger: "pasted",
      enrichmentId: open?.id ?? null,
      previousId,
    });
    return { ok: true as const, notes };
  } catch (e) {
    return { ok: false as const, error: e instanceof SyntaxError ? "That isn't valid JSON. Copy the whole code block." : e instanceof Error ? e.message : String(e) };
  }
}

export async function rateSection(enrichmentId: string, section: string, rating: "up" | "down" | null) {
  if (!SECTIONS.some((s) => s.key === section) && section !== "verdict") return { ok: false };
  const supabase = await createClient();
  const { data } = await supabase.from("enrichments").select("section_ratings").eq("id", enrichmentId).single();
  const ratings = { ...((data?.section_ratings as Record<string, string>) ?? {}) };
  if (rating) ratings[section] = rating;
  else delete ratings[section];
  await supabase.from("enrichments").update({ section_ratings: ratings }).eq("id", enrichmentId);
  return { ok: true };
}
