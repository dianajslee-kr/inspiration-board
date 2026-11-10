// Rank tab: Next to Build (promoted) · Leaderboard · side-by-side compare · weights.
import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { AppNav } from "@/components/app-nav";
import { loadRankRows, type RankRow } from "@/lib/rank-data";
import { CRITERIA, GATES, LENSES, type Criterion, type Gate, type LensKey } from "@/lib/rank";
import { WeightsEditor } from "@/components/rank/weights";

type Q = { c?: string | string[] };
const VERDICT: Record<string, string> = {
  crowded: "Crowded",
  proven_beatable: "Proven, beatable",
  open_space: "Open space",
  dead_for_reason: "Dead",
};
const TONE: Record<string, string> = {
  emerald: "bg-emerald-50 text-emerald-800",
  amber: "bg-amber-50 text-amber-800",
  sky: "bg-sky-50 text-sky-800",
  stone: "bg-stone-100 text-stone-500",
};

const stars = (n: number | null) => (n ? "★".repeat(n) : "—");
const gateMarks = (r: RankRow) =>
  (Object.keys(GATES) as Gate[]).map((g) => (r.gates[g] ? (r.gates[g]!.passed ? "✓" : "✗") : "·")).join(" ");

async function Leaderboard({ qPromise }: { qPromise: Promise<Q> }) {
  const q = await qPromise;
  const compareIds = (Array.isArray(q.c) ? q.c : q.c ? [q.c] : []).slice(0, 4);
  const supabase = await createClient();
  const { rows, weights, error } = await loadRankRows(supabase);
  if (error)
    return <p className="text-sm text-red-600">Couldn&apos;t load: {error}{/scores|gate|rubric/.test(error) && " — run supabase/migrations/0006_rank.sql in Supabase."}</p>;

  const promoted = rows.filter((r) => r.stage === "promoted").sort((a, b) => (b.promotedAt ?? "").localeCompare(a.promotedAt ?? ""));
  const scored = rows
    .filter((r) => r.stage !== "promoted" && r.score.score != null)
    .sort((a, b) => (b.score.score ?? 0) - (a.score.score ?? 0));
  const unscored = rows.filter((r) => r.stage !== "promoted" && r.score.score == null);
  const compare = compareIds.map((id) => rows.find((r) => r.id === id)).filter((r): r is RankRow => !!r);

  return (
    <div className="flex flex-col gap-5">
      {/* Next to Build */}
      <section>
        <h2 className="mb-2 text-sm font-semibold text-stone-900">🚀 Next to Build</h2>
        {promoted.length === 0 ? (
          <p className="text-sm text-stone-400">Nothing promoted yet. Promote 1–3 ideas that pass both gates.</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-3">
            {promoted.map((r, i) => (
              <Link
                key={r.id}
                href={`/rank/${r.id}`}
                className={`rounded-xl border-2 bg-white p-3 hover:border-emerald-500 ${i < 3 ? "border-emerald-300" : "border-stone-200 opacity-70"}`}
              >
                <p className="text-sm font-medium text-stone-900">{r.title}</p>
                <p className="mt-1 text-xs text-stone-500">
                  Score {r.score.score ?? "—"} · {stars(r.excitement)} · promoted {r.promotedAt?.slice(0, 10)}
                </p>
              </Link>
            ))}
          </div>
        )}
        {promoted.length > 3 && (
          <p className="mt-1 text-xs text-amber-700">More than 3 promoted. The rule is 1–3 at a time: re-open the extras for ranking.</p>
        )}
      </section>

      {/* Compare */}
      {compare.length >= 2 && (
        <section className="rounded-xl border border-stone-200 bg-white p-3">
          <div className="mb-2 flex items-center">
            <h2 className="text-sm font-semibold text-stone-900">Side by side</h2>
            <Link href="/rank" className="ml-auto text-xs text-stone-400 hover:text-stone-800">Close</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr>
                  <th className="py-1 pr-3 font-normal text-stone-400"></th>
                  {compare.map((r) => (
                    <th key={r.id} className="py-1 pr-3 align-bottom font-medium text-stone-900">
                      <Link href={`/rank/${r.id}`} className="hover:underline">{r.title}</Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="text-stone-700">
                <CompareRow label="Score" cells={compare.map((r) => <b key={r.id}>{r.score.score ?? "—"}</b>)} />
                {(Object.keys(GATES) as Gate[]).map((g) => (
                  <CompareRow key={g} label={GATES[g].label} cells={compare.map((r) => (r.gates[g] ? (r.gates[g]!.passed ? "✓ yes" : "✗ no") : "—"))} />
                ))}
                {(Object.keys(CRITERIA) as Criterion[]).map((k) => (
                  <CompareRow key={k} label={`${CRITERIA[k].label} (${weights[k]}%)`} cells={compare.map((r) => r.scores[k] ?? "—")} />
                ))}
                {(Object.keys(LENSES) as LensKey[]).map((k) => (
                  <CompareRow key={k} label={LENSES[k].label} cells={compare.map((r) => r.scores[k] ?? "—")} />
                ))}
                <CompareRow label="Conviction" cells={compare.map((r) => stars(r.excitement))} />
                <CompareRow label="Research" cells={compare.map((r) => (r.verdict ? VERDICT[r.verdict] : "—"))} />
                <CompareRow label="Evidence posts" cells={compare.map((r) => r.supportLinks)} />
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Leaderboard */}
      <section>
        <h2 className="mb-2 text-sm font-semibold text-stone-900">Leaderboard</h2>
        <form action="/rank" className="flex flex-col gap-1.5">
          {scored.length === 0 && <p className="text-sm text-stone-400">No scored ideas yet. Open one below and score it.</p>}
          {scored.map((r, i) => (
            <div key={r.id} className="flex items-center gap-3 rounded-xl border border-stone-200 bg-white px-3 py-2">
              <input type="checkbox" name="c" value={r.id} defaultChecked={compareIds.includes(r.id)} title="Compare" className="shrink-0" />
              <span className="w-5 shrink-0 text-right text-sm text-stone-400">{i + 1}</span>
              <Link href={`/rank/${r.id}`} className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-stone-900">{r.title}</p>
                <p className="truncate text-xs text-stone-400">
                  Gates {gateMarks(r)} · {stars(r.excitement)}
                  {r.verdict && ` · ${VERDICT[r.verdict]}`}
                  {r.notPromotedReason && ` · passed: ${r.notPromotedReason}`}
                </p>
              </Link>
              {r.quadrant && <span className={`hidden shrink-0 rounded-full px-2 py-0.5 text-[11px] sm:inline ${TONE[r.quadrant.tone]}`}>{r.quadrant.label}</span>}
              <span className="w-12 shrink-0 text-right">
                <span className="text-lg font-semibold text-stone-900">{r.score.score}</span>
                {!r.score.complete && <span className="block text-[10px] text-stone-400">{r.score.scored}/5</span>}
                {r.decay.points > 0 && <span className="block text-[10px] text-amber-700">−{r.decay.points} stale</span>}
              </span>
            </div>
          ))}
          {scored.length >= 2 && (
            <button className="self-start rounded-lg bg-stone-100 px-3 py-1 text-xs text-stone-700 hover:bg-stone-200">
              Compare checked (2–4)
            </button>
          )}
        </form>
      </section>

      {unscored.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-semibold text-stone-900">Not scored yet</h2>
          <div className="flex flex-col gap-1">
            {unscored.map((r) => (
              <Link key={r.id} href={`/rank/${r.id}`} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-stone-700 hover:bg-white">
                <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: r.typeColor ?? "#e7e5e4" }} />
                <span className="truncate">{r.title}</span>
                <span className="ml-auto shrink-0 text-xs text-stone-400">{r.role === "model" ? "🔁 model" : r.role === "idea" ? "💡 idea" : r.stage}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <WeightsEditor weights={weights} />
    </div>
  );
}

function CompareRow({ label, cells }: { label: string; cells: React.ReactNode[] }) {
  return (
    <tr className="border-t border-stone-100">
      <td className="py-1.5 pr-3 text-stone-400">{label}</td>
      {cells.map((c, i) => (
        <td key={i} className="py-1.5 pr-3">{c}</td>
      ))}
    </tr>
  );
}

export default function RankPage({ searchParams }: { searchParams: Promise<Q> }) {
  return (
    <main className="mx-auto max-w-3xl px-4 pb-16">
      <AppNav active="rank" />
      <p className="mb-4 text-sm text-stone-500">
        Hard gates first, then the money score. Your conviction sits beside the score, never inside it.
      </p>
      <Suspense fallback={<p className="text-sm text-stone-400">Loading…</p>}>
        <Leaderboard qPromise={searchParams} />
      </Suspense>
    </main>
  );
}
