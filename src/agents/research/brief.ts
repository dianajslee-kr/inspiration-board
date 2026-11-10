// RESEARCH AGENT: load the idea's context, check a brief against the honesty rules, and save it.
// Used by scripts/research.ts (Claude Code skill) and the app's "Paste result" button.
import type { SupabaseClient } from "@supabase/supabase-js";
import { FRAMEWORK_BY_KEY } from "@/agents/develop/frameworks";

export const SECTIONS = [
  { key: "landscape", label: "What's out there" },
  { key: "money", label: "Is anyone making money?" },
  { key: "signals", label: "Recent signals" },
  { key: "counter", label: "Counter-evidence" },
  { key: "fresh_angle", label: "Fresh angle" },
  { key: "open_questions", label: "Open questions" },
] as const;
export type SectionKey = (typeof SECTIONS)[number]["key"];

export const VERDICTS = {
  crowded: "Crowded",
  proven_beatable: "Proven but beatable",
  open_space: "Open space",
  dead_for_reason: "Dead for a reason",
} as const;
export type Verdict = keyof typeof VERDICTS;

export const SCORE_KEYS = {
  proven_spend: "People already pay",
  reachable_buyers: "Reach buyers without ads",
  mvp_weekends: "MVP in 2–4 weekends",
  low_upkeep: "Low upkeep",
} as const;

export type Point = { text: string; sources: number[]; inference: boolean };
export type Source = { n: number; title: string; url: string; publisher?: string; published_at?: string | null; language?: string };
export type Competitor = {
  name: string;
  url?: string;
  markets?: string[];
  pricing_model?: string;
  money_signal?: string;
  evidence_note?: string;
  source?: number;
};
export type Brief = {
  queries: string[];
  sections: Record<SectionKey, Point[]>;
  verdict: Verdict | null;
  verdict_reason: Point | null;
  suggested_scores: Partial<Record<keyof typeof SCORE_KEYS, { value: number; note: string; sources: number[] }>>;
  competitors: Competitor[];
  sources: Source[];
  changed_since_last: string | null;
};

const isTaiwanSource = (url: string) => {
  try {
    const h = new URL(url).hostname.toLowerCase();
    return h.endsWith(".tw");
  } catch {
    return false;
  }
};

/** Pulls JSON out of a pasted chat answer (handles ```json fences and extra words around it). */
export function extractJSON(raw: string): unknown {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = fenced ? fenced[1] : raw;
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error("No JSON found in the pasted text.");
  return JSON.parse(body.slice(start, end + 1));
}

/**
 * Checks a brief against the honesty rules and fixes what it safely can.
 * Returns the cleaned brief plus notes about what was changed (shown to Diana).
 */
export function cleanBrief(input: unknown): { brief: Brief; notes: string[] } {
  if (!input || typeof input !== "object") throw new Error("The brief must be a JSON object.");
  const b = input as Record<string, unknown>;
  const notes: string[] = [];

  // Sources: drop Taiwan / non-http sources, renumber nothing (numbers are what points cite).
  const sources: Source[] = [];
  for (const s of (Array.isArray(b.sources) ? b.sources : []) as Source[]) {
    if (!s || typeof s.url !== "string" || !/^https?:\/\//.test(s.url) || typeof s.n !== "number") continue;
    if (isTaiwanSource(s.url)) {
      notes.push(`Removed a Taiwan source (${s.url}) — English and Korean sources only.`);
      continue;
    }
    sources.push({
      n: s.n,
      title: String(s.title ?? s.url).slice(0, 300),
      url: s.url,
      publisher: s.publisher ? String(s.publisher).slice(0, 120) : undefined,
      published_at: s.published_at ? String(s.published_at).slice(0, 40) : null,
      language: s.language ? String(s.language) : undefined,
    });
  }
  const valid = new Set(sources.map((s) => s.n));

  // A point keeps only real source numbers; with none left it becomes "AI inference".
  const fixPoint = (p: unknown): Point | null => {
    if (!p || typeof p !== "object") return null;
    const o = p as Partial<Point>;
    const text = String(o.text ?? "").trim();
    if (!text) return null;
    const cited = (Array.isArray(o.sources) ? o.sources : []).filter((n): n is number => typeof n === "number" && valid.has(n));
    const inference = cited.length === 0 ? true : !!o.inference;
    if (cited.length === 0 && o.inference === false) notes.push(`Marked as AI inference (no valid source): "${text.slice(0, 60)}…"`);
    return { text: text.slice(0, 1200), sources: cited, inference };
  };

  const rawSections = (b.sections ?? {}) as Record<string, unknown>;
  const sections = {} as Record<SectionKey, Point[]>;
  for (const { key } of SECTIONS) {
    const list = Array.isArray(rawSections[key]) ? (rawSections[key] as unknown[]) : [];
    sections[key] = list.map(fixPoint).filter((x): x is Point => !!x).slice(0, 10);
  }

  const verdict = (typeof b.verdict === "string" && b.verdict in VERDICTS ? b.verdict : null) as Verdict | null;
  if (b.verdict && !verdict) notes.push(`Unknown verdict "${String(b.verdict)}" removed.`);

  // Scores: rule = an AI inference never sets a score alone → scores need a valid source.
  const suggested_scores: Brief["suggested_scores"] = {};
  const rawScores = (b.suggested_scores ?? {}) as Record<string, { value?: unknown; note?: unknown; sources?: unknown }>;
  for (const key of Object.keys(SCORE_KEYS) as (keyof typeof SCORE_KEYS)[]) {
    const s = rawScores[key];
    if (!s) continue;
    const value = Number(s.value);
    const cited = (Array.isArray(s.sources) ? s.sources : []).filter((n): n is number => typeof n === "number" && valid.has(n));
    if (!(value >= 1 && value <= 5)) continue;
    if (!cited.length) {
      notes.push(`Dropped the "${SCORE_KEYS[key]}" score: it had no source.`);
      continue;
    }
    suggested_scores[key] = { value: Math.round(value), note: String(s.note ?? "").slice(0, 400), sources: cited };
  }

  const competitors: Competitor[] = [];
  for (const c of (Array.isArray(b.competitors) ? b.competitors : []) as Competitor[]) {
    if (!c?.name) continue;
    if (c.url && isTaiwanSource(c.url)) continue;
    competitors.push({
      name: String(c.name).slice(0, 120),
      url: c.url && /^https?:\/\//.test(c.url) ? c.url : undefined,
      markets: Array.isArray(c.markets) ? c.markets.map(String).slice(0, 8) : [],
      pricing_model: c.pricing_model ? String(c.pricing_model).slice(0, 120) : undefined,
      money_signal: ["revenue", "funding", "traction", "failed", "unknown"].includes(String(c.money_signal))
        ? String(c.money_signal)
        : "unknown",
      evidence_note: c.evidence_note ? String(c.evidence_note).slice(0, 400) : undefined,
      source: typeof c.source === "number" && valid.has(c.source) ? c.source : undefined,
    });
  }

  const total = SECTIONS.reduce((n, s) => n + sections[s.key].length, 0);
  if (total === 0) throw new Error("The brief has no points in any section.");
  if (!sources.length) notes.push("No usable sources: every point is AI inference. Treat this brief as a guess.");

  return {
    brief: {
      queries: (Array.isArray(b.queries) ? b.queries : []).map(String).slice(0, 8),
      sections,
      verdict,
      verdict_reason: fixPoint(b.verdict_reason),
      suggested_scores,
      competitors: competitors.slice(0, 30),
      sources,
      changed_since_last: b.changed_since_last ? String(b.changed_since_last).slice(0, 800) : null,
    },
    notes,
  };
}

/** Plain-text context about the idea for the Research agent. */
export async function researchContext(db: SupabaseClient, itemId: string) {
  const { data: item } = await db
    .from("items")
    .select(
      "id, user_id, title, summary, raw_content, source_url, preview, role, why_answer, item_tags(tags(name_en, kind)), item_themes(themes(name)), attachments(extracted_text, image_description)",
    )
    .eq("id", itemId)
    .single();
  if (!item) throw new Error("Item not found");
  const one = <T,>(x: T | T[] | null) => (Array.isArray(x) ? x[0] : x);
  const tags = (item.item_tags ?? []).map((t) => one(t.tags)).filter(Boolean) as { name_en: string; kind: string }[];
  const [{ data: devs }, { data: themes }, { data: prev }] = await Promise.all([
    db.from("developments").select("framework_key, field_key, content").eq("item_id", itemId).neq("content", ""),
    db.from("themes").select("name").eq("user_id", item.user_id),
    db
      .from("enrichments")
      .select("id, finished_at, verdict, brief")
      .eq("item_id", itemId)
      .eq("status", "done")
      .order("finished_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  const preview = item.preview as { title?: string; description?: string } | null;
  const developed = (devs ?? [])
    .map((d) => {
      const fw = FRAMEWORK_BY_KEY.get(d.framework_key);
      return `- [${fw?.name ?? d.framework_key}] ${fw?.fields.find((f) => f.key === d.field_key)?.question ?? d.field_key} → ${d.content}`;
    })
    .join("\n");
  const prevBrief = prev?.brief as Brief | undefined;
  const text = [
    `TITLE: ${item.title ?? "(none)"}`,
    `ROLE: ${item.role ?? "?"}   TYPE: ${tags.find((t) => t.kind === "type")?.name_en ?? "?"}   TOPICS: ${tags.filter((t) => t.kind === "topic").map((t) => t.name_en).join(", ") || "-"}`,
    `SUMMARY: ${item.summary ?? "(none)"}`,
    `ORIGINAL NOTE: ${(item.raw_content ?? "").slice(0, 2000) || "(none)"}`,
    `LINK: ${item.source_url ?? "(none)"}${preview?.title ? ` — ${preview.title.slice(0, 300)}` : ""}`,
    `IMAGES: ${(item.attachments ?? []).map((a) => [a.image_description, a.extracted_text].filter(Boolean).join(" / ")).join(" | ").slice(0, 1200) || "(none)"}`,
    `WHY DIANA SAVED IT: ${item.why_answer ?? "(not answered)"}`,
    `THEMES OF THIS IDEA: ${(item.item_themes ?? []).map((t) => one(t.themes)?.name).filter(Boolean).join(", ") || "-"}`,
    `ALL OF DIANA'S THEMES: ${(themes ?? []).map((t) => t.name).join(" | ") || "-"}`,
    `WHAT SHE HAS DEVELOPED SO FAR:\n${developed || "(nothing yet)"}`,
    prevBrief
      ? `PREVIOUS BRIEF (${prev?.finished_at?.slice(0, 10)}): verdict ${prev?.verdict}. Points:\n${SECTIONS.flatMap((s) =>
          (prevBrief.sections?.[s.key] ?? []).map((p) => `- [${s.label}] ${p.text}`),
        )
          .join("\n")
          .slice(0, 3000)}`
      : "PREVIOUS BRIEF: none",
  ].join("\n");
  return { item, text, previousId: prev?.id ?? null };
}

/** Saves a checked brief + its competitors. Reuses a queued/running row when given. */
export async function saveBrief(
  db: SupabaseClient,
  opts: { itemId: string; userId: string; raw: unknown; ranWith: string; trigger?: "manual" | "pasted"; enrichmentId?: string | null; previousId?: string | null },
) {
  const { brief, notes } = cleanBrief(opts.raw);
  const row = {
    user_id: opts.userId,
    item_id: opts.itemId,
    status: "done",
    trigger: opts.trigger ?? "manual",
    finished_at: new Date().toISOString(),
    queries: brief.queries,
    brief: { sections: brief.sections, verdict_reason: brief.verdict_reason, changed_since_last: brief.changed_since_last, notes },
    verdict: brief.verdict,
    suggested_scores: brief.suggested_scores,
    sources: brief.sources,
    previous_enrichment_id: opts.previousId ?? null,
    ran_with: opts.ranWith,
    error: null,
  };
  let id = opts.enrichmentId ?? null;
  if (id) {
    const { error } = await db.from("enrichments").update(row).eq("id", id);
    if (error) throw new Error(error.message);
  } else {
    const { data, error } = await db.from("enrichments").insert(row).select("id").single();
    if (error || !data) throw new Error(error?.message ?? "Save failed");
    id = data.id;
  }
  // Any other queued request for this idea is now answered.
  await db.from("enrichments").delete().eq("item_id", opts.itemId).eq("status", "queued").neq("id", id);

  if (brief.competitors.length) {
    const byN = new Map(brief.sources.map((s) => [s.n, s]));
    await db.from("competitors").insert(
      brief.competitors.map((c) => ({
        user_id: opts.userId,
        enrichment_id: id,
        item_id: opts.itemId,
        name: c.name,
        url: c.url ?? null,
        markets: c.markets ?? [],
        pricing_model: c.pricing_model ?? null,
        money_signal: c.money_signal ?? "unknown",
        evidence_note: c.evidence_note ?? null,
        source_url: c.source ? byN.get(c.source)?.url ?? null : null,
        source_date: c.source ? byN.get(c.source)?.published_at ?? null : null,
      })),
    );
  }
  return { id, notes, brief };
}
