// RANK AGENT: two single calls, only when Diana presses a button.
//  - suggestRank: gate answers + scores → saved as "ai_suggested" (she accepts or changes them)
//  - draftBrief:  the 1-page Promote brief → returned to the form, not saved until she promotes
import type { SupabaseClient } from "@supabase/supabase-js";
import { generateJSON } from "@/lib/ai";
import { researchContext, SECTIONS, type Brief } from "@/agents/research/brief";
import { CRITERIA, GATES, LENSES } from "@/lib/rank";
import { BRIEF_INSTRUCTIONS, SUGGEST_INSTRUCTIONS } from "./instructions";

const SUGGESTABLE = ["proven_spend", "reachable_buyers", "mvp_weekends", "low_upkeep", "seen_it"] as const;

async function rankContext(db: SupabaseClient, itemId: string) {
  const { item, text } = await researchContext(db, itemId);
  const [{ data: enr }, { data: links }, { data: scores }, { data: gates }] = await Promise.all([
    db
      .from("enrichments")
      .select("verdict, brief, sources")
      .eq("item_id", itemId)
      .eq("status", "done")
      .order("finished_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    db
      .from("links")
      .select("label, from:items!links_from_item_id_fkey(title, raw_content, why_answer, role)")
      .eq("to_item_id", itemId),
    db.from("scores").select("criterion, value, note, origin").eq("item_id", itemId).eq("origin", "user").order("scored_at", { ascending: false }),
    db.from("gate_checks").select("gate, passed, note, origin").eq("item_id", itemId).eq("origin", "user").order("checked_at", { ascending: false }),
  ]);
  const one = <T,>(x: T | T[] | null) => (Array.isArray(x) ? x[0] : x);
  const brief = enr?.brief as { sections?: Brief["sections"] } | null;
  const research = brief?.sections
    ? `RESEARCH BRIEF (verdict: ${enr?.verdict ?? "-"}):\n${SECTIONS.flatMap((s) =>
        (brief.sections?.[s.key] ?? []).map((p) => `- [${s.label}] ${p.text}${p.inference ? " (AI inference)" : ""}`),
      )
        .join("\n")
        .slice(0, 4000)}`
    : "RESEARCH BRIEF: none yet";
  const evidence = (links ?? [])
    .map((l) => {
      const f = one(l.from);
      return f ? `- (${l.label}) ${f.title ?? f.raw_content?.slice(0, 100)}${f.why_answer ? ` — her why: ${f.why_answer}` : ""}` : null;
    })
    .filter(Boolean)
    .join("\n");
  const seenS = new Set<string>();
  const latestScores = (scores ?? []).filter((s) => (seenS.has(s.criterion) ? false : (seenS.add(s.criterion), true)));
  const seenG = new Set<string>();
  const latestGates = (gates ?? []).filter((g) => (seenG.has(g.gate) ? false : (seenG.add(g.gate), true)));
  const labels: Record<string, string> = { ...Object.fromEntries(Object.entries(CRITERIA).map(([k, v]) => [k, v.label])), ...Object.fromEntries(Object.entries(LENSES).map(([k, v]) => [k, v.label])) };
  return {
    item,
    text: [
      text,
      research,
      `LINKED EVIDENCE & REFERENCES:\n${evidence || "(none)"}`,
      `HER GATE ANSWERS: ${latestGates.map((g) => `${GATES[g.gate as keyof typeof GATES]?.label}: ${g.passed ? "yes" : "no"}${g.note ? ` (${g.note})` : ""}`).join("; ") || "(none yet)"}`,
      `HER SCORES: ${latestScores.map((s) => `${labels[s.criterion] ?? s.criterion}: ${s.value}/5${s.note ? ` (${s.note})` : ""}`).join("; ") || "(none yet)"}`,
    ].join("\n\n"),
  };
}

type Suggest = {
  gates: { gate: "unfair_access" | "bridge_advantage"; passed: boolean; reason: string }[];
  scores: { criterion: (typeof SUGGESTABLE)[number]; value: number; reason: string }[];
};

export async function suggestRank(db: SupabaseClient, itemId: string) {
  const { item, text } = await rankContext(db, itemId);
  const { data } = await generateJSON<Suggest>({
    system: SUGGEST_INSTRUCTIONS,
    parts: [{ text }],
    schema: {
      type: "object",
      properties: {
        gates: {
          type: "array",
          items: {
            type: "object",
            properties: {
              gate: { type: "string", enum: ["unfair_access", "bridge_advantage"] },
              passed: { type: "boolean" },
              reason: { type: "string" },
            },
            required: ["gate", "passed", "reason"],
          },
        },
        scores: {
          type: "array",
          items: {
            type: "object",
            properties: {
              criterion: { type: "string", enum: [...SUGGESTABLE] },
              value: { type: "integer", minimum: 1, maximum: 5 },
              reason: { type: "string" },
            },
            required: ["criterion", "value", "reason"],
          },
        },
      },
      required: ["gates", "scores"],
    },
  });
  // No timestamps here: the database stamps them, so "newest" is always judged by one clock.
  const gates = (data.gates ?? []).filter((g) => g.gate in GATES);
  const scores = (data.scores ?? []).filter((s) => SUGGESTABLE.includes(s.criterion) && s.value >= 1 && s.value <= 5);
  if (gates.length)
    await db.from("gate_checks").insert(
      gates.map((g) => ({ user_id: item.user_id, item_id: itemId, gate: g.gate, passed: g.passed, note: g.reason.slice(0, 400), origin: "ai_suggested" })),
    );
  if (scores.length)
    await db.from("scores").insert(
      scores.map((s) => ({ user_id: item.user_id, item_id: itemId, criterion: s.criterion, value: Math.round(s.value), note: s.reason.slice(0, 400), origin: "ai_suggested" })),
    );
  return { gates: gates.length, scores: scores.length };
}

export type BriefDraft = {
  problem: string;
  observation: string;
  why_me: string;
  riskiest_assumption: string;
  kill_finding: string;
  cheapest_next_step: string;
};

export async function draftBrief(db: SupabaseClient, itemId: string) {
  const { text } = await rankContext(db, itemId);
  const keys = ["problem", "observation", "why_me", "riskiest_assumption", "kill_finding", "cheapest_next_step"] as const;
  const { data } = await generateJSON<BriefDraft>({
    system: BRIEF_INSTRUCTIONS,
    parts: [{ text }],
    schema: {
      type: "object",
      properties: Object.fromEntries(keys.map((k) => [k, { type: "string" }])),
      required: [...keys],
    },
  });
  return data;
}
