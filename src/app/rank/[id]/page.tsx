// Rank one idea.
import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { AppNav } from "@/components/app-nav";
import { loadRankRows } from "@/lib/rank-data";
import { RankPanel, type PromotedBrief } from "@/components/rank/panel";

async function RankOne({ paramsPromise }: { paramsPromise: Promise<{ id: string }> }) {
  const { id } = await paramsPromise;
  const supabase = await createClient();
  const [{ rows, weights, error }, { data: brief }] = await Promise.all([
    loadRankRows(supabase, { itemIds: [id] }),
    supabase
      .from("promoted_briefs")
      .select("id, problem, observation, why_me, riskiest_assumption, kill_finding, cheapest_next_step, promoted_at, notion_page_url")
      .eq("item_id", id)
      .order("promoted_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  if (error)
    return <p className="text-sm text-red-600">Couldn&apos;t load: {error}{/scores|gate/.test(error) && " — run supabase/migrations/0006_rank.sql in Supabase."}</p>;
  const row = rows[0];
  if (!row) return <p className="text-sm text-stone-500">Idea not found.</p>;
  return (
    <div className="flex flex-col gap-3">
      <div>
        <div className="flex gap-3 text-xs text-stone-500">
          <Link href="/rank" className="hover:text-stone-900">← Leaderboard</Link>
          <Link href={`/develop/${id}`} className="hover:text-stone-900">Develop</Link>
        </div>
        <h1 className="mt-1 text-lg font-semibold text-stone-900">🏁 {row.title}</h1>
        {row.why && <p className="text-sm text-amber-800">Why · {row.why}</p>}
      </div>
      <RankPanel row={row} weights={weights} brief={(brief as PromotedBrief | null) ?? null} />
    </div>
  );
}

export default function RankItemPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="mx-auto max-w-3xl px-4 pb-16">
      <AppNav active="rank" />
      <Suspense fallback={<p className="text-sm text-stone-400">Loading…</p>}>
        <RankOne paramsPromise={params} />
      </Suspense>
    </main>
  );
}
