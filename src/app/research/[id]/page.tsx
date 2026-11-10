// Research brief for one idea: verdict, 6 sections with numbered sources, scores, competitors, history.
import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { AppNav } from "@/components/app-nav";
import { ResearchControls, RateSection } from "@/components/research/controls";
import { SECTIONS, VERDICTS, SCORE_KEYS, type Point, type Source, type Verdict } from "@/agents/research/brief";

const VERDICT_STYLE: Record<Verdict, string> = {
  crowded: "bg-red-100 text-red-800",
  proven_beatable: "bg-emerald-100 text-emerald-800",
  open_space: "bg-sky-100 text-sky-800",
  dead_for_reason: "bg-stone-200 text-stone-700",
};
const MONEY: Record<string, string> = { revenue: "💰 revenue", funding: "🏦 funding", traction: "📈 traction", failed: "🪦 failed", unknown: "?" };

/** True when a date is more than `days` ago (server-side, per request). */
function olderThanDays(iso: string | null | undefined, days: number) {
  return iso ? Date.now() - new Date(iso).getTime() > days * 86_400_000 : false;
}

type Run = {
  id: string;
  status: string;
  created_at: string;
  finished_at: string | null;
  queries: string[] | null;
  brief: { sections: Record<string, Point[]>; verdict_reason: Point | null; changed_since_last: string | null; notes: string[] } | null;
  verdict: Verdict | null;
  suggested_scores: Record<string, { value: number; note: string; sources: number[] }> | null;
  sources: Source[] | null;
  section_ratings: Record<string, string> | null;
  ran_with: string | null;
  error: string | null;
};

function Cites({ p, sources }: { p: Point; sources: Source[] }) {
  if (p.inference || !p.sources.length)
    return <span className="ml-1 rounded bg-violet-50 px-1 text-[10px] text-violet-700">AI inference</span>;
  return (
    <>
      {p.sources.map((n) => {
        const s = sources.find((x) => x.n === n);
        return (
          <a key={n} href={s?.url} target="_blank" rel="noreferrer" title={s?.title} className="ml-0.5 align-super text-[10px] text-sky-700 hover:underline">
            [{n}]
          </a>
        );
      })}
    </>
  );
}

async function ResearchView({ paramsPromise }: { paramsPromise: Promise<{ id: string }> }) {
  const { id } = await paramsPromise;
  const supabase = await createClient();
  const [{ data: item }, runsRes, { data: comps }] = await Promise.all([
    supabase.from("items").select("id, title, raw_content, source_url, why_answer, why_polished, role").eq("id", id).maybeSingle(),
    supabase
      .from("enrichments")
      .select("id, status, created_at, finished_at, queries, brief, verdict, suggested_scores, sources, section_ratings, ran_with, error")
      .eq("item_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("competitors")
      .select("id, enrichment_id, name, url, markets, pricing_model, money_signal, evidence_note, source_url, source_date")
      .eq("item_id", id)
      .order("created_at", { ascending: false }),
  ]);
  if (!item) return <p className="text-sm text-stone-500">Idea not found.</p>;
  if (runsRes.error)
    return <p className="text-sm text-red-600">Research isn&apos;t set up yet: run supabase/migrations/0005_research.sql in Supabase.</p>;

  const runs = (runsRes.data ?? []) as Run[];
  const open = runs.find((r) => r.status === "queued" || r.status === "running" || r.status === "failed");
  const done = runs.filter((r) => r.status === "done");
  const latest = done[0];
  const sources = latest?.sources ?? [];
  const ratings = latest?.section_ratings ?? {};
  // Competitors: newest mention of each name, across all runs.
  const seen = new Set<string>();
  const competitors = (comps ?? []).filter((c) => (seen.has(c.name.toLowerCase()) ? false : (seen.add(c.name.toLowerCase()), true)));

  return (
    <div className="flex flex-col gap-4">
      <div>
        <div className="flex items-center gap-3 text-xs text-stone-500">
          <Link href={`/develop/${id}`} className="hover:text-stone-900">← Develop</Link>
          <Link href="/develop" className="hover:text-stone-900">All ideas</Link>
        </div>
        <h1 className="mt-1 text-lg font-semibold text-stone-900">🔎 {item.title || item.raw_content?.slice(0, 80) || "Untitled"}</h1>
        {(item.why_polished || item.why_answer) && <p className="text-sm text-amber-800">Why · {item.why_polished || item.why_answer}</p>}
      </div>

      <ResearchControls
        itemId={id}
        status={(open?.status as "queued" | "running" | "failed" | undefined) ?? null}
        lastRun={latest?.finished_at ?? null}
        stale={olderThanDays(latest?.finished_at, 30)}
      />

      {!latest && (
        <p className="py-6 text-center text-sm text-stone-400">
          No research yet. Press <b>Research this</b>, then run <code>/research-item</code> in Claude Code — or copy the prompt into the Gemini app.
        </p>
      )}

      {latest && latest.brief && (
        <>
          <div className="rounded-xl border border-stone-200 bg-white p-4">
            <div className="flex flex-wrap items-center gap-2">
              {latest.verdict && (
                <span className={`rounded-full px-3 py-1 text-sm font-semibold ${VERDICT_STYLE[latest.verdict]}`}>{VERDICTS[latest.verdict]}</span>
              )}
              <span className="text-xs text-stone-400">
                {latest.finished_at?.slice(0, 10)} · {latest.ran_with} · {sources.length} sources
              </span>
              <RateSection enrichmentId={latest.id} section="verdict" rating={ratings.verdict ?? null} />
            </div>
            {latest.brief.verdict_reason && (
              <p className="mt-2 text-sm text-stone-800">
                {latest.brief.verdict_reason.text}
                <Cites p={latest.brief.verdict_reason} sources={sources} />
              </p>
            )}
            {latest.brief.changed_since_last && (
              <p className="mt-2 rounded-lg bg-sky-50 px-2 py-1.5 text-sm text-sky-900">
                <b>What changed since last time:</b> {latest.brief.changed_since_last}
              </p>
            )}
            {(latest.brief.notes ?? []).length > 0 && (
              <details className="mt-2 text-xs text-stone-500">
                <summary className="cursor-pointer">Checks made on this brief ({latest.brief.notes.length})</summary>
                <ul className="mt-1 list-disc pl-4">{latest.brief.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>
              </details>
            )}
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {SECTIONS.map((s) => {
              const pts = latest.brief!.sections[s.key] ?? [];
              return (
                <section key={s.key} className="rounded-xl border border-stone-200 bg-white p-3">
                  <div className="mb-1 flex items-center">
                    <h2 className="text-sm font-semibold text-stone-900">{s.label}</h2>
                    <RateSection enrichmentId={latest.id} section={s.key} rating={ratings[s.key] ?? null} />
                  </div>
                  {pts.length === 0 ? (
                    <p className="text-xs text-stone-400">Nothing found.</p>
                  ) : (
                    <ul className="flex flex-col gap-1.5 text-sm text-stone-700">
                      {pts.map((p, i) => (
                        <li key={i} className="leading-snug">
                          • {p.text}
                          <Cites p={p} sources={sources} />
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>

          {latest.suggested_scores && Object.keys(latest.suggested_scores).length > 0 && (
            <section className="rounded-xl border border-stone-200 bg-white p-3">
              <h2 className="text-sm font-semibold text-stone-900">Suggested scores</h2>
              <p className="text-xs text-stone-400">Only sourced ones. You confirm them in Rank (next session).</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {Object.entries(latest.suggested_scores).map(([k, v]) => (
                  <div key={k} className="rounded-lg bg-stone-50 p-2 text-sm">
                    <p className="flex justify-between">
                      <span className="text-stone-700">{SCORE_KEYS[k as keyof typeof SCORE_KEYS] ?? k}</span>
                      <span className="font-semibold text-stone-900">{v.value}/5</span>
                    </p>
                    <p className="text-xs text-stone-500">
                      {v.note}
                      <Cites p={{ text: "", sources: v.sources, inference: false }} sources={sources} />
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {competitors.length > 0 && (
            <section className="rounded-xl border border-stone-200 bg-white p-3">
              <h2 className="text-sm font-semibold text-stone-900">Competitors ({competitors.length})</h2>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-stone-400">
                    <tr>
                      <th className="py-1 pr-3 font-normal">Name</th>
                      <th className="py-1 pr-3 font-normal">Markets</th>
                      <th className="py-1 pr-3 font-normal">Pricing</th>
                      <th className="py-1 pr-3 font-normal">Money</th>
                      <th className="py-1 font-normal">Evidence</th>
                    </tr>
                  </thead>
                  <tbody className="text-stone-700">
                    {competitors.map((c) => (
                      <tr key={c.id} className="border-t border-stone-100 align-top">
                        <td className="py-1.5 pr-3 font-medium">
                          {c.url ? <a href={c.url} target="_blank" rel="noreferrer" className="hover:underline">{c.name}</a> : c.name}
                        </td>
                        <td className="py-1.5 pr-3">{(c.markets ?? []).join(", ")}</td>
                        <td className="py-1.5 pr-3">{c.pricing_model}</td>
                        <td className="py-1.5 pr-3 whitespace-nowrap">{MONEY[c.money_signal ?? "unknown"]}</td>
                        <td className="py-1.5">
                          {c.evidence_note}
                          {c.source_url && (
                            <a href={c.source_url} target="_blank" rel="noreferrer" className="ml-1 text-sky-700 hover:underline">
                              source{c.source_date ? ` (${c.source_date})` : ""}
                            </a>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          <section className="rounded-xl border border-stone-200 bg-white p-3 text-xs">
            <h2 className="text-sm font-semibold text-stone-900">Sources</h2>
            <ol className="mt-1 flex flex-col gap-1">
              {sources.map((s) => (
                <li key={s.n} className="text-stone-600">
                  [{s.n}]{" "}
                  <a href={s.url} target="_blank" rel="noreferrer" className="text-sky-700 hover:underline">{s.title}</a>
                  {s.publisher && ` · ${s.publisher}`}
                  {` · ${s.published_at || "no date"}`}
                  {s.language && ` · ${s.language}`}
                </li>
              ))}
            </ol>
            {(latest.queries ?? []).length > 0 && (
              <p className="mt-2 text-stone-400">Searched: {(latest.queries ?? []).join(" · ")}</p>
            )}
          </section>

          {done.length > 1 && (
            <p className="text-xs text-stone-400">
              Earlier runs: {done.slice(1).map((r) => `${r.finished_at?.slice(0, 10)} (${r.verdict ? VERDICTS[r.verdict] : "-"})`).join(", ")}
            </p>
          )}
        </>
      )}
    </div>
  );
}

export default function ResearchPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="mx-auto max-w-4xl px-4 pb-16">
      <AppNav active="develop" />
      <Suspense fallback={<p className="text-sm text-stone-400">Loading research…</p>}>
        <ResearchView paramsPromise={params} />
      </Suspense>
    </main>
  );
}
