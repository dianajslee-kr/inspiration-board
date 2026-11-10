// Loads everything Rank needs for a set of ideas, in a few queries.
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  computeScore,
  CRITERIA,
  decayFor,
  DEFAULT_WEIGHTS,
  evidenceLevel,
  GATES,
  LENSES,
  quadrant,
  type Criterion,
  type Gate,
  type LensKey,
  type ScoreMap,
  type Weights,
} from "./rank";

type ScoreRow = { item_id: string; criterion: Criterion | LensKey; value: number; note: string | null; origin: string; scored_at: string };
type GateRow = { item_id: string; gate: Gate; passed: boolean; note: string | null; origin: string; checked_at: string };

export type Suggestion = { value: number; note: string; from: "research" | "ai" };
export type RankRow = {
  id: string;
  title: string;
  why: string | null;
  role: string | null;
  stage: string;
  typeName: string | null;
  typeColor: string | null;
  excitement: number | null;
  worthIt: string | null;
  notPromotedReason: string | null;
  scores: ScoreMap;
  notes: Partial<Record<Criterion | LensKey, string>>;
  history: ScoreRow[];
  gates: Partial<Record<Gate, { passed: boolean; note: string | null }>>;
  gateSuggestions: Partial<Record<Gate, { passed: boolean; note: string | null }>>;
  suggestions: Partial<Record<Criterion | LensKey, Suggestion>>;
  verdict: string | null;
  supportLinks: number;
  score: ReturnType<typeof computeScore>; // score.score already has decay taken off
  rawScore: number | null;
  decay: { points: number; days: number };
  lastEvidenceAt: string | null;
  gatesPassed: boolean;
  evidence: "high" | "low" | null;
  quadrant: ReturnType<typeof quadrant>;
  promotedAt: string | null;
};

export async function loadWeights(db: SupabaseClient): Promise<Weights> {
  const { data } = await db.from("rubric_weights").select("criterion, weight");
  const w = { ...DEFAULT_WEIGHTS };
  for (const r of data ?? []) if (r.criterion in w) w[r.criterion as Criterion] = Number(r.weight);
  return w;
}

export async function loadRankRows(db: SupabaseClient, opts: { itemIds?: string[]; now?: number } = {}) {
  const now = opts.now ?? Date.now();
  let q = db
    .from("items")
    .select(
      "id, title, raw_content, why_answer, why_polished, role, stage, conviction_excitement, conviction_worth_it, not_promoted_reason, item_tags(tags(name_en, kind, color))",
    )
    .neq("stage", "archived");
  if (opts.itemIds) q = q.in("id", opts.itemIds);
  else q = q.or("role.in.(idea,model),stage.in.(developing,ranked,promoted)");
  const { data: items, error } = await q.order("created_at", { ascending: false }).limit(300);
  if (error) return { rows: [] as RankRow[], weights: DEFAULT_WEIGHTS, error: error.message };
  const ids = (items ?? []).map((i) => i.id);
  if (!ids.length) return { rows: [] as RankRow[], weights: DEFAULT_WEIGHTS, error: null };

  const [weights, scoresRes, gatesRes, enrRes, linksRes, briefsRes] = await Promise.all([
    loadWeights(db),
    db.from("scores").select("item_id, criterion, value, note, origin, scored_at").in("item_id", ids).order("scored_at", { ascending: false }),
    db.from("gate_checks").select("item_id, gate, passed, note, origin, checked_at").in("item_id", ids).order("checked_at", { ascending: false }),
    db
      .from("enrichments")
      .select("item_id, verdict, suggested_scores, finished_at")
      .in("item_id", ids)
      .eq("status", "done")
      .order("finished_at", { ascending: false }),
    db.from("links").select("to_item_id, label, created_at, confirmed").in("to_item_id", ids).eq("label", "supports"),
    db.from("promoted_briefs").select("item_id, promoted_at").in("item_id", ids).order("promoted_at", { ascending: false }),
  ]);
  const { data: devRows } = await db.from("developments").select("item_id, updated_at").in("item_id", ids).neq("content", "");
  if (scoresRes.error) return { rows: [] as RankRow[], weights, error: scoresRes.error.message };

  const one = <T,>(x: T | T[] | null) => (Array.isArray(x) ? x[0] : x);
  const rows: RankRow[] = (items ?? []).map((i) => {
    const mine = ((scoresRes.data ?? []) as ScoreRow[]).filter((s) => s.item_id === i.id);
    const scores: ScoreMap = {};
    const notes: RankRow["notes"] = {};
    const suggestions: RankRow["suggestions"] = {};
    const keys = [...Object.keys(CRITERIA), ...Object.keys(LENSES)] as (Criterion | LensKey)[];
    for (const k of keys) {
      const user = mine.find((s) => s.criterion === k && s.origin === "user");
      if (user) {
        scores[k] = user.value;
        if (user.note) notes[k] = user.note;
      }
      const ai = mine.find((s) => s.criterion === k && s.origin === "ai_suggested");
      if (ai && (!user || ai.scored_at > user.scored_at)) suggestions[k] = { value: ai.value, note: ai.note ?? "", from: "ai" };
    }
    const enr = (enrRes.data ?? []).find((e) => e.item_id === i.id);
    const rs = (enr?.suggested_scores ?? {}) as Record<string, { value: number; note: string }>;
    for (const [k, v] of Object.entries(rs))
      if (k in CRITERIA && !scores[k as Criterion] && !suggestions[k as Criterion])
        suggestions[k as Criterion] = { value: v.value, note: v.note, from: "research" };

    const gRows = ((gatesRes.data ?? []) as GateRow[]).filter((g) => g.item_id === i.id);
    const gates: RankRow["gates"] = {};
    const gateSuggestions: RankRow["gateSuggestions"] = {};
    for (const g of Object.keys(GATES) as Gate[]) {
      const user = gRows.find((r) => r.gate === g && r.origin === "user");
      if (user) gates[g] = { passed: user.passed, note: user.note };
      const ai = gRows.find((r) => r.gate === g && r.origin === "ai_suggested");
      if (ai && (!user || ai.checked_at > user.checked_at)) gateSuggestions[g] = { passed: ai.passed, note: ai.note };
    }

    const tags = (i.item_tags ?? []).map((t) => one(t.tags)).filter(Boolean) as { name_en: string; kind: string; color: string | null }[];
    const type = tags.find((t) => t.kind === "type");
    const supports = (linksRes.data ?? []).filter((l) => l.to_item_id === i.id && l.confirmed !== false);
    const supportLinks = supports.length;
    const lastEvidenceAt =
      [
        ...mine.filter((s) => s.origin === "user").map((s) => s.scored_at),
        ...gRows.filter((g) => g.origin === "user").map((g) => g.checked_at),
        ...supports.map((l) => l.created_at as string),
        ...(enrRes.data ?? []).filter((e) => e.item_id === i.id).map((e) => e.finished_at as string),
        ...(devRows ?? []).filter((d) => d.item_id === i.id).map((d) => d.updated_at as string),
      ]
        .filter(Boolean)
        .sort()
        .pop() ?? null;
    const base = computeScore(scores, weights);
    const decay = i.stage === "promoted" ? { points: 0, days: 0 } : decayFor(lastEvidenceAt, now);
    const score = { ...base, score: base.score == null ? null : Math.max(0, base.score - decay.points) };
    const verdict = enr?.verdict ?? null;
    const evidence = evidenceLevel({ provenSpend: scores.proven_spend, seenIt: scores.seen_it, supportLinks, verdict });
    return {
      id: i.id,
      title: i.title || i.raw_content?.slice(0, 80) || "Untitled",
      why: i.why_polished || i.why_answer,
      role: i.role,
      stage: i.stage,
      typeName: type?.name_en ?? null,
      typeColor: type?.color ?? null,
      excitement: i.conviction_excitement,
      worthIt: i.conviction_worth_it,
      notPromotedReason: i.not_promoted_reason,
      scores,
      notes,
      history: mine,
      gates,
      gateSuggestions,
      suggestions,
      verdict,
      supportLinks,
      score,
      rawScore: base.score,
      decay,
      lastEvidenceAt,
      gatesPassed: !!gates.unfair_access?.passed && !!gates.bridge_advantage?.passed,
      evidence,
      quadrant: quadrant(i.conviction_excitement, evidence),
      promotedAt: (briefsRes.data ?? []).find((b) => b.item_id === i.id)?.promoted_at ?? null,
    };
  });
  return { rows, weights, error: null };
}
