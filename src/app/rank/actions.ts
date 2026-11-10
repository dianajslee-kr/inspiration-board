"use server";
// Rank + Promote buttons. Every score/gate change adds a row (history is kept).
import { createClient } from "@/lib/supabase/server";
import { CRITERIA, GATES, LENSES, type Criterion, type Gate, type LensKey } from "@/lib/rank";
import { loadRankRows } from "@/lib/rank-data";
import { draftBrief, suggestRank, type BriefDraft } from "@/agents/rank/run";

type R<T = unknown> = { ok: true; data?: T } | { ok: false; error: string };
const fail = (e: unknown): { ok: false; error: string } => {
  const m = e instanceof Error ? e.message : String(e);
  return { ok: false, error: /429|quota|rate/i.test(m) ? "AI is busy (free daily limit). Try again in a minute." : m };
};

async function markRanked(supabase: Awaited<ReturnType<typeof createClient>>, itemId: string) {
  await supabase.from("items").update({ stage: "ranked" }).eq("id", itemId).in("stage", ["raw", "enriched", "developing"]);
}

export async function setGate(itemId: string, gate: Gate, passed: boolean, note: string | null): Promise<R> {
  if (!(gate in GATES)) return { ok: false, error: "Unknown gate" };
  const supabase = await createClient();
  const { error } = await supabase.from("gate_checks").insert({ item_id: itemId, gate, passed, note: note?.trim() || null, origin: "user" });
  if (error) return { ok: false, error: error.message };
  await markRanked(supabase, itemId);
  return { ok: true };
}

export async function setScore(itemId: string, criterion: Criterion | LensKey, value: number, note: string | null): Promise<R> {
  if (!(criterion in CRITERIA) && !(criterion in LENSES)) return { ok: false, error: "Unknown criterion" };
  if (!(value >= 1 && value <= 5)) return { ok: false, error: "1–5 only" };
  const supabase = await createClient();
  const { error } = await supabase.from("scores").insert({ item_id: itemId, criterion, value: Math.round(value), note: note?.trim() || null, origin: "user" });
  if (error) return { ok: false, error: error.message };
  await markRanked(supabase, itemId);
  return { ok: true };
}

export async function aiSuggest(itemId: string): Promise<R<{ gates: number; scores: number }>> {
  try {
    const supabase = await createClient();
    return { ok: true, data: await suggestRank(supabase, itemId) };
  } catch (e) {
    return fail(e);
  }
}

export async function saveWeights(weights: Record<string, number>): Promise<R> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not signed in" };
  const rows = Object.entries(weights)
    .filter(([k, v]) => k in CRITERIA && v >= 0 && v <= 100)
    .map(([criterion, weight]) => ({ user_id: user.id, criterion, weight }));
  const { error } = await supabase.from("rubric_weights").upsert(rows, { onConflict: "user_id,criterion" });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function aiDraftBrief(itemId: string): Promise<R<BriefDraft>> {
  try {
    const supabase = await createClient();
    return { ok: true, data: await draftBrief(supabase, itemId) };
  } catch (e) {
    return fail(e);
  }
}

/** Promote: only when both hard gates pass. Freezes a dated brief + a snapshot of the scores. */
export async function promote(itemId: string, brief: BriefDraft): Promise<R<{ id: string }>> {
  const supabase = await createClient();
  const { rows } = await loadRankRows(supabase, { itemIds: [itemId] });
  const row = rows[0];
  if (!row) return { ok: false, error: "Idea not found" };
  if (!row.gatesPassed) return { ok: false, error: "Both hard gates must pass before promoting." };
  if (!brief.problem?.trim() || !brief.observation?.trim() || /^\(None yet/i.test(brief.observation.trim()))
    return { ok: false, error: "Add the problem and at least one real observation first." };
  const { data, error } = await supabase
    .from("promoted_briefs")
    .insert({
      item_id: itemId,
      problem: brief.problem.trim(),
      observation: brief.observation.trim(),
      why_me: brief.why_me?.trim() || null,
      riskiest_assumption: brief.riskiest_assumption?.trim() || null,
      kill_finding: brief.kill_finding?.trim() || null,
      cheapest_next_step: brief.cheapest_next_step?.trim() || null,
      score_snapshot: {
        score: row.score.score,
        rubric: row.score.rubric,
        bonus: row.score.bonus,
        scores: row.scores,
        gates: row.gates,
        excitement: row.excitement,
        worth_it: row.worthIt,
        verdict: row.verdict,
      },
    })
    .select("id")
    .single();
  if (error || !data) return { ok: false, error: error?.message ?? "Save failed" };
  await supabase.from("items").update({ stage: "promoted", not_promoted_reason: null, not_promoted_at: null }).eq("id", itemId);
  // Notion copy is best-effort; never blocks promoting.
  try {
    const { pushBriefToNotion } = await import("@/lib/notion");
    await pushBriefToNotion(supabase, data.id);
  } catch {}
  return { ok: true, data: { id: data.id } };
}

export async function unpromote(itemId: string): Promise<R> {
  const supabase = await createClient();
  await supabase.from("items").update({ stage: "ranked" }).eq("id", itemId).eq("stage", "promoted");
  return { ok: true };
}

/** Not promoting: one line why, so blind spots show up later. */
export async function passOn(itemId: string, reason: string): Promise<R> {
  if (!reason.trim()) return { ok: false, error: "Write one line why." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("items")
    .update({ not_promoted_reason: reason.trim().slice(0, 300), not_promoted_at: new Date().toISOString(), stage: "ranked" })
    .eq("id", itemId);
  return error ? { ok: false, error: error.message } : { ok: true };
}
