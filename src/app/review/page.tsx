// Weekly review: what came in since last time, old ideas that came back, what needs a decision.
import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { AppNav } from "@/components/app-nav";
import { loadRankRows } from "@/lib/rank-data";
import { needsSorting, ROLE_INFO, type Role } from "@/lib/roles";
import { MarkReviewed } from "@/components/review/mark-reviewed";

const DAY = 86_400_000;

/** Window start: last review, or 7 days ago if never reviewed (at most 30 days back). Server-side, per request. */
function windowStart(lastReviewedAt: string | null) {
  const now = Date.now();
  const last = lastReviewedAt ? new Date(lastReviewedAt).getTime() : now - 7 * DAY;
  return { now, since: new Date(Math.max(last, now - 30 * DAY)).toISOString() };
}

async function Review() {
  const supabase = await createClient();
  const { data: lastRev } = await supabase.from("reviews").select("reviewed_at").order("reviewed_at", { ascending: false }).limit(1).maybeSingle();
  const { now, since } = windowStart(lastRev?.reviewed_at ?? null);

  const [{ data: fresh }, { data: aiLinks }, { data: allOpen }, rank] = await Promise.all([
    supabase.from("items").select("id, title, raw_content, role, why_answer, created_at").neq("stage", "archived").gte("created_at", since).order("created_at", { ascending: false }),
    supabase
      .from("links")
      .select("id, label, reason, confirmed, created_at, from:items!links_from_item_id_fkey(id, title, created_at), to:items!links_to_item_id_fkey(id, title, role, created_at)")
      .eq("origin", "ai")
      .eq("dismissed", false)
      .gte("created_at", since),
    supabase.from("items").select("id, title, raw_content, role, role_confidence, role_confirmed, why_answer, ai_status").neq("stage", "archived").limit(500),
    loadRankRows(supabase, { now }),
  ]);

  const one = <T,>(x: T | T[] | null) => (Array.isArray(x) ? x[0] : x);
  const newItems = fresh ?? [];
  const links = (aiLinks ?? []).map((l) => ({ ...l, from: one(l.from), to: one(l.to) }));
  const matched = new Set(links.map((l) => l.from?.id).filter((id) => id && newItems.some((n) => n.id === id)));
  // Resurfacing: a new save connected to an idea/model saved 30+ days before it.
  const resurfaced = links.filter(
    (l) =>
      l.to &&
      l.from &&
      (l.to.role === "idea" || l.to.role === "model") &&
      new Date(l.from.created_at).getTime() - new Date(l.to.created_at).getTime() > 30 * DAY,
  );
  const open = allOpen ?? [];
  const toSort = open.filter((i) => i.ai_status === "done" && needsSorting(i));
  const noWhy = open.filter((i) => !i.why_answer && (i.role === "idea" || i.role === "model"));
  const pendingLinks = links.filter((l) => !l.confirmed);
  const stale = rank.rows.filter((r) => r.decay.points >= 3 && r.stage !== "promoted");
  const byRole = new Map<string, number>();
  for (const n of newItems) byRole.set(n.role ?? "unsorted", (byRole.get(n.role ?? "unsorted") ?? 0) + 1);
  const title = (i: { title: string | null; raw_content?: string | null }) => i.title || i.raw_content?.slice(0, 70) || "Untitled";

  const summary = {
    since,
    added: newItems.length,
    matched: matched.size,
    resurfaced: resurfaced.length,
    to_sort: toSort.length,
    stale: stale.length,
  };

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-2xl border border-stone-200 bg-white p-4">
        <p className="text-xs text-stone-400">
          {lastRev ? `Since your last review (${lastRev.reviewed_at.slice(0, 10)})` : "In the last 7 days"}
        </p>
        <p className="mt-1 text-lg text-stone-900">
          You added <b>{newItems.length}</b> item{newItems.length === 1 ? "" : "s"}
          {newItems.length > 0 && (
            <>
              ; <b>{matched.size}</b> connect{matched.size === 1 ? "s" : ""} to things you already saved
            </>
          )}
          .
        </p>
        {byRole.size > 0 && (
          <p className="mt-1 text-sm text-stone-500">
            {[...byRole.entries()]
              .map(([r, n]) => `${ROLE_INFO[r as Role]?.icon ?? "❔"} ${n} ${ROLE_INFO[r as Role]?.label.toLowerCase() ?? "unsorted"}`)
              .join(" · ")}
          </p>
        )}
      </section>

      {resurfaced.length > 0 && (
        <section className="rounded-2xl border-2 border-violet-200 bg-white p-4">
          <h2 className="text-sm font-semibold text-violet-900">🔁 Old ideas that came back</h2>
          <ul className="mt-2 flex flex-col gap-2 text-sm">
            {resurfaced.map((l) => (
              <li key={l.id}>
                <Link href={`/develop/${l.to!.id}`} className="font-medium text-stone-900 hover:underline">
                  {title(l.to!)}
                </Link>{" "}
                <span className="text-stone-400">(saved {l.to!.created_at.slice(0, 10)})</span>
                <p className="text-xs text-stone-500">
                  New save “{title(l.from!)}” {l.label === "supports" ? "supports it" : l.label === "contradicts" ? "contradicts it" : "relates to it"}
                  {l.reason ? `: ${l.reason}` : ""}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="rounded-2xl border border-stone-200 bg-white p-4">
        <h2 className="text-sm font-semibold text-stone-900">Quick decisions</h2>
        <ul className="mt-2 flex flex-col gap-1.5 text-sm">
          <Row n={toSort.length} href="/?role=sort" text="posts need sorting (AI wasn't sure of the role)" />
          <Row n={pendingLinks.length} href="/board" text="suggested links to keep or dismiss (dotted on the Board)" />
          <Row n={noWhy.length} href="/develop" text="ideas without a why: one line each makes tagging and ranking better" />
          <Row n={stale.length} href="/rank" text="ranked ideas going stale: add evidence, or pass on them" />
        </ul>
        {stale.length > 0 && (
          <ul className="mt-2 flex flex-col gap-0.5 pl-4 text-xs text-stone-500">
            {stale.slice(0, 5).map((r) => (
              <li key={r.id}>
                <Link href={`/rank/${r.id}`} className="hover:text-stone-900">
                  {r.title}
                </Link>{" "}
                · −{r.decay.points} ({Math.floor(r.decay.days / 7)} weeks without new evidence)
              </li>
            ))}
          </ul>
        )}
      </section>

      {newItems.length > 0 && (
        <section className="rounded-2xl border border-stone-200 bg-white p-4">
          <h2 className="text-sm font-semibold text-stone-900">New this period</h2>
          <ul className="mt-2 flex flex-col gap-1 text-sm">
            {newItems.slice(0, 20).map((n) => (
              <li key={n.id} className="flex gap-2">
                <span>{ROLE_INFO[n.role as Role]?.icon ?? "❔"}</span>
                <a href={`/#${n.id}`} className="truncate text-stone-700 hover:text-stone-900">
                  {title(n)}
                </a>
                {matched.has(n.id) && <span className="shrink-0 text-xs text-violet-600">connected</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <MarkReviewed summary={summary} />
    </div>
  );
}

function Row({ n, href, text }: { n: number; href: string; text: string }) {
  return (
    <li className={n ? "" : "text-stone-300"}>
      {n ? (
        <Link href={href} className="hover:underline">
          <b>{n}</b> {text} →
        </Link>
      ) : (
        <>✓ 0 {text}</>
      )}
    </li>
  );
}

export default function ReviewPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 pb-16">
      <AppNav active="review" />
      <h1 className="mb-3 text-lg font-semibold text-stone-900">Weekly review</h1>
      <Suspense fallback={<p className="text-sm text-stone-400">Loading…</p>}>
        <Review />
      </Suspense>
    </main>
  );
}
