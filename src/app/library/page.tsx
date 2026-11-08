// Library: things you keep to LOOK AT or USE, not to develop.
//  References = picture grid (filter by design tag / topic, search)
//  Playbooks  = blueprints (how to build or run something)
//  Evidence   = proof a pain or demand is real
import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { loadCatalog, loadItems } from "@/lib/items";
import { AppNav } from "@/components/app-nav";
import { ItemCard, type ItemView } from "@/components/item-card";
import { ROLE_INFO } from "@/lib/roles";

type Q = { tab?: string; tag?: string; q?: string };
const TABS = [
  { key: "references", role: "reference", label: "🎨 References" },
  { key: "playbooks", role: "blueprint", label: "🧩 Playbooks" },
  { key: "evidence", role: "evidence", label: "📌 Evidence" },
] as const;

function href(q: Q) {
  const p = new URLSearchParams(Object.entries(q).filter(([, v]) => v) as [string, string][]);
  const s = p.toString();
  return s ? `/library?${s}` : "/library";
}

function matches(v: ItemView, q?: string) {
  if (!q) return true;
  const hay = [v.title, v.summary, v.why_answer, v.raw_content, ...v.tags.map((t) => t.name_en)]
    .join(" ")
    .toLowerCase();
  return hay.includes(q.toLowerCase());
}

async function Library({ qPromise }: { qPromise: Promise<Q> }) {
  const q = await qPromise;
  const tab = TABS.find((t) => t.key === q.tab) ?? TABS[0];
  const supabase = await createClient();
  const [catalog, { views, error }] = await Promise.all([loadCatalog(supabase), loadItems(supabase, { limit: 300 })]);
  if (error)
    return (
      <p className="text-sm text-red-600">
        Couldn&apos;t load: {error}
        {/role/.test(error) && " — run supabase/migrations/0004_roles.sql in Supabase first."}
      </p>
    );

  const inTab = views.filter((v) => v.role === tab.role);
  // Filter chips: the design sub-tags and topics actually used in this tab.
  const tagCounts = new Map<string, number>();
  for (const v of inTab)
    for (const t of v.tags)
      if (t.kind === "topic" || (t.kind === "lens" && t.parent_id)) tagCounts.set(t.name_en, (tagCounts.get(t.name_en) ?? 0) + 1);
  const chips = [...tagCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 24);
  const shown = inTab.filter((v) => (!q.tag || v.tags.some((t) => t.name_en === q.tag)) && matches(v, q.q));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-1 text-sm">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={href({ tab: t.key })}
            className={`rounded-lg px-3 py-1.5 ${t.key === tab.key ? "bg-stone-900 text-white" : "text-stone-500 hover:bg-stone-100"}`}
          >
            {t.label} <span className="opacity-60">{views.filter((v) => v.role === t.role).length}</span>
          </Link>
        ))}
        <form action="/library" className="ml-auto">
          <input type="hidden" name="tab" value={tab.key} />
          <input
            name="q"
            defaultValue={q.q ?? ""}
            placeholder="Search…"
            className="w-40 rounded-lg border border-stone-200 bg-white px-2 py-1 text-sm outline-none focus:border-stone-400"
          />
        </form>
      </div>
      <p className="text-xs text-stone-400">{ROLE_INFO[tab.role].hint}</p>

      {chips.length > 0 && (
        <div className="flex flex-wrap gap-1.5 text-xs">
          {chips.map(([name, n]) => (
            <Link
              key={name}
              href={href({ tab: tab.key, q: q.q, tag: q.tag === name ? undefined : name })}
              className={`rounded-full border px-2 py-0.5 ${q.tag === name ? "border-stone-800 bg-stone-800 text-white" : "border-stone-300 text-stone-600"}`}
            >
              {name} <span className="opacity-60">{n}</span>
            </Link>
          ))}
        </div>
      )}

      {shown.length === 0 && (
        <p className="py-10 text-center text-sm text-stone-400">
          Nothing here yet. Posts the AI sorts as {ROLE_INFO[tab.role].label.toLowerCase()} show up here.
        </p>
      )}

      {tab.key === "references" ? (
        <div className="columns-2 gap-3 sm:columns-3 lg:columns-4">
          {shown.map((v) => (
            <RefTile key={v.id} v={v} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {shown.map((v) => (
            <ItemCard key={v.id} item={v} catalog={catalog} />
          ))}
        </div>
      )}
    </div>
  );
}

function RefTile({ v }: { v: ItemView }) {
  const pic = v.attachments.find((a) => a.kind !== "pdf" && a.url)?.url ?? v.preview?.image ?? null;
  const usedFor = (v.links_out ?? []).filter((l) => l.label === "used_for");
  const open = v.source_url ?? pic ?? undefined;
  return (
    <div className="mb-3 break-inside-avoid overflow-hidden rounded-xl border border-stone-200 bg-white">
      {pic && (
        <a href={open} target="_blank" rel="noreferrer">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={pic} alt={v.title ?? ""} referrerPolicy="no-referrer" className="w-full" />
        </a>
      )}
      <div className="p-2">
        <p className="text-sm font-medium text-stone-900">{v.title ?? "Untitled"}</p>
        {(v.why_polished || v.why_answer) && <p className="mt-0.5 text-xs text-amber-800">Why · {v.why_polished || v.why_answer}</p>}
        {usedFor.length > 0 && (
          <p className="mt-1 text-[11px] text-stone-500">Used for → {usedFor.map((l) => l.to?.title).join(", ")}</p>
        )}
        <Link href={`/?role=reference#${v.id}`} className="mt-1 block text-[11px] text-stone-400 hover:text-stone-700">
          Edit tags / link to idea
        </Link>
      </div>
    </div>
  );
}

export default function LibraryPage({ searchParams }: { searchParams: Promise<Q> }) {
  return (
    <main className="mx-auto max-w-5xl px-4 pb-16">
      <AppNav active="library" />
      <Suspense fallback={<p className="text-sm text-stone-400">Loading library…</p>}>
        <Library qPromise={searchParams} />
      </Suspense>
    </main>
  );
}
