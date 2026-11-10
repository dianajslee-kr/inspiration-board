// Download a promoted idea's 1-page brief as Markdown (works with Notion import, Google Docs, etc.).
import { createClient } from "@/lib/supabase/server";
import { CRITERIA, GATES, LENSES } from "@/lib/rank";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const supabase = await createClient();
  const { data: b } = await supabase
    .from("promoted_briefs")
    .select("problem, observation, why_me, riskiest_assumption, kill_finding, cheapest_next_step, score_snapshot, promoted_at, items(title, raw_content)")
    .eq("item_id", id)
    .order("promoted_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!b) return new Response("Not found", { status: 404 });
  const item = Array.isArray(b.items) ? b.items[0] : b.items;
  const title = item?.title || item?.raw_content?.slice(0, 60) || "Idea";
  const snap = (b.score_snapshot ?? {}) as { score?: number; scores?: Record<string, number>; gates?: Record<string, { passed: boolean; note?: string }>; excitement?: number; verdict?: string };
  const md = [
    `# 🚀 ${title}`,
    `Promoted ${b.promoted_at.slice(0, 10)} · Inspiration Board`,
    "",
    `**Score:** ${snap.score ?? "—"}/100${snap.excitement ? ` · **Excitement:** ${snap.excitement}/5` : ""}${snap.verdict ? ` · **Research:** ${snap.verdict.replace(/_/g, " ")}` : ""}`,
    ...Object.entries(snap.gates ?? {}).map(([k, v]) => `- ${GATES[k as keyof typeof GATES]?.label ?? k}: ${v.passed ? "pass" : "fail"}${v.note ? ` (${v.note})` : ""}`),
    ...Object.entries(snap.scores ?? {}).map(([k, v]) => `- ${CRITERIA[k as keyof typeof CRITERIA]?.label ?? LENSES[k as keyof typeof LENSES]?.label ?? k}: ${v}/5`),
    "",
    "## 1. Problem",
    b.problem ?? "",
    "",
    `**Real observation:** ${b.observation ?? ""}`,
    "",
    "## 2. Why me",
    b.why_me ?? "",
    "",
    "## 3. Riskiest assumption",
    b.riskiest_assumption ?? "",
    "",
    `**What would kill it:** ${b.kill_finding ?? ""}`,
    "",
    "## 4. Cheapest next step",
    b.cheapest_next_step ?? "",
    "",
  ].join("\n");
  const file = `${title.replace(/[^\p{L}\p{N} _-]/gu, "").trim().slice(0, 60) || "brief"}.md`;
  return new Response(md, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="brief.md"; filename*=UTF-8''${encodeURIComponent(file)}`,
    },
  });
}
