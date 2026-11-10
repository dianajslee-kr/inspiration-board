"use server";

import { createClient } from "@/lib/supabase/server";
import { enrichLink } from "@/lib/capture/enrich-link";
import { runCaptureAgent } from "@/agents/capture/run";

/** Runs right after a capture is saved: link preview first, then the Capture agent.
 *  Returns the tailored why-question for the pop-up. */
export async function afterCapture(itemId: string): Promise<{ whyQuestion: string | null }> {
  const supabase = await createClient();
  const { data: item } = await supabase.from("items").select("id").eq("id", itemId).single();
  if (!item) return { whyQuestion: null };
  await enrichLink(supabase, itemId);
  await runCaptureAgent(supabase, itemId);
  const { data: after } = await supabase.from("items").select("why_question").eq("id", itemId).single();
  return { whyQuestion: after?.why_question ?? null };
}

/** Saves Diana's why-answer (her words, never edited), then re-tags with it as the strongest signal. */
export async function saveWhyAnswer(itemId: string, answer: string, question: string | null) {
  const text = answer.trim();
  if (!text) return { ok: false };
  const supabase = await createClient();
  await supabase
    .from("items")
    .update({
      why_answer: text,
      why_answered_at: new Date().toISOString(),
      ...(question ? { why_question: question } : {}),
    })
    .eq("id", itemId);
  return runCaptureAgent(supabase, itemId);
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
    await enrichLink(supabase, i.id); // imported links get their preview + picture first
    const r = await runCaptureAgent(supabase, i.id);
    if (r.ok) done++;
  }
  return { done, total: items?.length ?? 0 };
}
