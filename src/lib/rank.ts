// RANK: the scoring rules from docs/PRD.md ("Rank: gates, rubric, conviction").
// Plain numbers on purpose — change weights here or in the app (Rank → Weights).

export const GATES = {
  unfair_access: { label: "Unfair access", q: "Can I reach these users faster than most founders?" },
  bridge_advantage: { label: "Bridge advantage", q: "Does it sit between Korea and the West, or between research and product?" },
} as const;
export type Gate = keyof typeof GATES;

export const CRITERIA = {
  proven_spend: { label: "People already pay", q: "People already pay for something like this", weight: 30 },
  reachable_buyers: { label: "Reach buyers without ads", q: "You can reach buyers without ads", weight: 25 },
  mvp_weekends: { label: "MVP in 2–4 weekends", q: "An MVP is buildable in 2–4 weekends", weight: 20 },
  low_upkeep: { label: "Low upkeep", q: "Low upkeep: no support load, no liability data", weight: 15 },
  enjoy: { label: "I'd enjoy it", q: "You'd enjoy building and running it", weight: 10 },
} as const;
export type Criterion = keyof typeof CRITERIA;

// Weighted lenses: add a small bonus, never block.
export const LENSES = {
  seen_it: { label: "Seen it, not imagined it", q: "I've seen real people with this problem (not just imagined it)" },
  values_check: { label: "Values check", q: "I'd be proud to explain how it makes money" },
} as const;
export type LensKey = keyof typeof LENSES;

export type ScoreMap = Partial<Record<Criterion | LensKey, number>>;
export type Weights = Record<Criterion, number>;

export const DEFAULT_WEIGHTS: Weights = Object.fromEntries(
  Object.entries(CRITERIA).map(([k, v]) => [k, v.weight]),
) as Weights;

/**
 * 0–100 money score from the 1–5 rubric (weighted), plus up to +5 per lens.
 * Unscored criteria are left out of the average; `complete` says whether all 5 are scored.
 */
export function computeScore(scores: ScoreMap, weights: Weights = DEFAULT_WEIGHTS) {
  let sum = 0;
  let wsum = 0;
  let scored = 0;
  for (const k of Object.keys(CRITERIA) as Criterion[]) {
    const v = scores[k];
    if (!v) continue;
    scored++;
    sum += (weights[k] ?? 0) * v;
    wsum += weights[k] ?? 0;
  }
  if (!wsum) return { score: null as number | null, rubric: null as number | null, bonus: 0, complete: false, scored };
  const avg = sum / wsum; // 1..5
  const rubric = Math.round(((avg - 1) / 4) * 100);
  let bonus = 0;
  for (const k of Object.keys(LENSES) as LensKey[]) {
    const v = scores[k];
    if (v) bonus += ((v - 1) / 4) * 5;
  }
  bonus = Math.round(bonus);
  return { score: rubric + bonus, rubric, bonus, complete: scored === Object.keys(CRITERIA).length, scored };
}

/** Conviction vs evidence, shown side by side (never merged into the score). */
export function quadrant(excitement: number | null, evidence: "high" | "low" | null) {
  if (!excitement || !evidence) return null;
  const hiC = excitement >= 4;
  if (hiC && evidence === "high") return { label: "Move to validation", tone: "emerald" };
  if (hiC && evidence === "low") return { label: "Test it: what the Validation Board is for", tone: "amber" };
  if (!hiC && evidence === "high") return { label: "Good business, maybe not yours: second look", tone: "sky" };
  return { label: "Low on both", tone: "stone" };
}

/** Evidence level from what's linked and scored. */
export function evidenceLevel(opts: { provenSpend?: number; seenIt?: number; supportLinks: number; verdict: string | null }) {
  const signals =
    (opts.provenSpend && opts.provenSpend >= 4 ? 1 : 0) +
    (opts.seenIt && opts.seenIt >= 4 ? 1 : 0) +
    (opts.supportLinks >= 2 ? 1 : 0) +
    (opts.verdict === "proven_beatable" || opts.verdict === "open_space" ? 1 : 0);
  if (signals === 0 && !opts.provenSpend && !opts.seenIt && !opts.supportLinks && !opts.verdict) return null;
  return signals >= 2 ? "high" : "low";
}

/**
 * Decay: ideas with no new evidence slowly drop in rank (PRD "Over time").
 * 4 weeks grace, then −1 point every 2 weeks, at most −15. New scores, supporting posts,
 * research runs or Develop answers reset the clock.
 */
export function decayFor(lastEvidenceAt: string | null, now: number) {
  if (!lastEvidenceAt) return { points: 0, days: 0 };
  const days = Math.floor((now - new Date(lastEvidenceAt).getTime()) / 86_400_000);
  if (days <= 28) return { points: 0, days };
  return { points: Math.min(15, Math.floor((days - 28) / 14) + 1), days };
}
