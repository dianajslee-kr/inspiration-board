// DEVELOP: the framework library (from docs/PRD.md). Edit freely: add a framework,
// reword a question, change which ones get suggested for each Type.

export type Field = { key: string; question: string; help?: string };
export type Framework = { key: string; group: string; name: string; fields: Field[] };

export const FRAMEWORKS: Framework[] = [
  {
    key: "problem_framing",
    group: "Problem",
    name: "Problem framing",
    fields: [
      { key: "who", question: "Who has this problem?", help: "Be specific: a person you could find this week." },
      { key: "when", question: "When does it happen?", help: "The moment or situation that triggers it." },
      { key: "today", question: "How do they solve it today?", help: "Apps, workarounds, people, or nothing." },
      { key: "cost", question: "What does it cost them?", help: "Time, money, stress, missed chances." },
    ],
  },
  {
    key: "five_whys",
    group: "Problem",
    name: "5 Whys",
    fields: [
      { key: "surface", question: "What is the surface problem?" },
      { key: "why1", question: "Why does that happen?" },
      { key: "why2", question: "And why does that happen?" },
      { key: "why3", question: "And why?" },
      { key: "why4", question: "And why?" },
      { key: "why5", question: "And why?" },
      { key: "root", question: "So what is the root cause?" },
    ],
  },
  {
    key: "jtbd",
    group: "Problem",
    name: "Jobs to be done",
    fields: [
      { key: "when_i", question: "When I…", help: "The situation." },
      { key: "i_want", question: "I want to…", help: "What they are trying to get done." },
      { key: "so_i_can", question: "So I can…", help: "The deeper outcome." },
      { key: "blocker", question: "What gets in the way?" },
    ],
  },
  {
    key: "how_do_we_know",
    group: "Theory of Knowledge",
    name: "How do we know?",
    fields: [
      { key: "evidence", question: "What is my evidence?" },
      { key: "kind", question: "Is it something I saw, felt, or a statistic?" },
      { key: "missing_view", question: "Whose view is missing?" },
      { key: "prove_wrong", question: "What would prove me wrong?" },
    ],
  },
  {
    key: "knowers_bias",
    group: "Theory of Knowledge",
    name: "Knower's bias",
    fields: [
      { key: "why_me_notice", question: "Why do I notice this?" },
      { key: "am_i_target", question: "Am I the target user?" },
      { key: "who_differs", question: "Who sees it differently?" },
    ],
  },
  {
    key: "discipline_scan",
    group: "Academic",
    name: "Discipline scan",
    fields: [
      { key: "fields", question: "Which fields study this?" },
      { key: "theories", question: "What are the key theories?" },
      { key: "findings", question: "What has research found?", help: "AI drafts here may be wrong. Check before trusting." },
      { key: "gaps", question: "What gaps are still open?" },
    ],
  },
  {
    key: "theory_fit",
    group: "Academic",
    name: "Theory fit",
    fields: [
      { key: "theory", question: "Pick a theory." },
      { key: "predicts", question: "What does it predict here?" },
      { key: "breaks", question: "Where does the idea break it?" },
    ],
  },
  {
    key: "landscape",
    group: "Market research",
    name: "Landscape",
    fields: [
      { key: "direct", question: "Who are the direct competitors?" },
      { key: "substitutes", question: "What are the substitutes?" },
      { key: "workarounds", question: "What workarounds do people use?" },
      { key: "failed", question: "Who tried and failed, and why?" },
    ],
  },
  {
    key: "demand_signals",
    group: "Market research",
    name: "Demand signals",
    fields: [
      { key: "signals", question: "What search or social signals are there?" },
      { key: "paying", question: "Is anyone paying for this now?" },
      { key: "why_now", question: "Why now?" },
    ],
  },
  {
    key: "sizing",
    group: "Market research",
    name: "Sizing (rough)",
    fields: [
      { key: "who_pays", question: "Who pays?" },
      { key: "how_many", question: "How many of them are there?" },
      { key: "math", question: "Price × count = ?" },
    ],
  },
  {
    key: "adapt_it",
    group: "Business",
    name: "Adapt it",
    fields: [
      { key: "where_works", question: "Where does this already work, and for whom?" },
      { key: "why_works", question: "Why does it work there?", help: "The real reason: habit, law, price, culture, timing." },
      { key: "target_market", question: "Which market would I bring it to?", help: "KR, TW, NA, JP… and which group of people there." },
      { key: "fit", question: "What fits there, and what doesn't?", help: "Culture, payment habits, rules, existing players." },
      { key: "change", question: "What has to change to make it work there?" },
      { key: "my_edge", question: "Why could I do this better than a local copycat?" },
    ],
  },
  {
    key: "model_sketch",
    group: "Business",
    name: "Model sketch",
    fields: [
      { key: "who_pays", question: "Who pays?" },
      { key: "for_what", question: "For what?" },
      { key: "how_often", question: "How often?" },
      { key: "cost", question: "What does it cost to serve them?" },
    ],
  },
  {
    key: "why_me",
    group: "Founder fit",
    name: "Why me?",
    fields: [
      { key: "unfair", question: "What is my unfair advantage?" },
      { key: "year_two", question: "Will I still care in year 2?" },
      { key: "who_i_know", question: "Who do I already know who has this problem?" },
    ],
  },
  {
    key: "assumption_map",
    group: "Assumptions",
    name: "Assumption map",
    fields: [
      { key: "riskiest", question: "What are the riskiest assumptions?" },
      { key: "known", question: "Which do I already know are true?" },
      { key: "unknown", question: "Which are unknown, and how could I test one cheaply?" },
    ],
  },
];

export const FRAMEWORK_BY_KEY = new Map(FRAMEWORKS.map((f) => [f.key, f]));

// Free suggestion rule (no AI call): based on the item's Type.
const BY_TYPE: Record<string, string[]> = {
  "App Concept": ["problem_framing", "why_me", "assumption_map"],
  "Observed Problem": ["problem_framing", "five_whys", "jtbd"],
  "Market Trend": ["demand_signals", "landscape", "how_do_we_know"],
  "Business Model": ["model_sketch", "landscape", "sizing"],
  "Signal/Evidence": ["how_do_we_know", "knowers_bias", "demand_signals"],
  Inspiration: ["jtbd", "why_me", "theory_fit"],
};

// Role decides first (a business model to adapt always starts with "Adapt it").
const BY_ROLE: Record<string, string[]> = {
  model: ["adapt_it", "landscape", "why_me"],
  evidence: ["how_do_we_know", "problem_framing", "demand_signals"],
};

/** 2–3 frameworks to start with, skipping ones already complete. */
export function suggestFrameworks(type: string | undefined, filled: Map<string, number>, role?: string | null) {
  const base = BY_ROLE[role ?? ""] ?? BY_TYPE[type ?? ""] ?? ["problem_framing", "how_do_we_know", "why_me"];
  const notDone = (k: string) => (filled.get(k) ?? 0) < (FRAMEWORK_BY_KEY.get(k)?.fields.length ?? 0);
  const picks = base.filter(notDone);
  if (picks.length < 2)
    for (const f of FRAMEWORKS) if (picks.length < 3 && !picks.includes(f.key) && notDone(f.key)) picks.push(f.key);
  return picks.slice(0, 3);
}
