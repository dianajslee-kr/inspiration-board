// Develop tab: ideas you're working on, then ideas you could start on.
import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { AppNav } from "@/components/app-nav";
import { FRAMEWORKS } from "@/agents/develop/frameworks";
import { DEVELOP_ROLES, ROLE_INFO, type Role } from "@/lib/roles";

type Row = {
  id: string;
  title: string | null;
  raw_content: string | null;
  source_url: string | null;
  stage: string;
  created_at: string;
  why_answer: string | null;
  role: string | null;
  conviction_excitement: number | null;
  conviction_worth_it: string | null;
  item_tags: { tags: { name_en: string; kind: string; color: string | null } | null }[];
  developments: { framework_key: string; content: string }[];
};

const WORTH: Record<string, string> = { yes: "Worth testing", not_yet: "Not yet", no: "No" };

async function DevelopList() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("items")
    .select(
      "id, title, raw_content, source_url, stage, created_at, why_answer, role, conviction_excitement, conviction_worth_it, item_tags(tags(name_en, kind, color)), developments(framework_key, content)",
    )
    .neq("stage", "archived")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error)
    return (
      <p className="text-sm text-red-600">
        Couldn&apos;t load: {error.message}
        {/developments/.test(error.message) && " — run supabase/migrations/0003_develop.sql in Supabase first."}
      </p>
    );
  const rows = (data ?? []) as unknown as Row[];
  const developing = rows.filter((r) => r.stage === "developing" || r.developments.some((d) => d.content));
  // Only ideas, business models and evidence are worth developing. References and blueprints live in the Library.
  const fresh = rows.filter((r) => !developing.includes(r) && DEVELOP_ROLES.includes((r.role ?? null) as Role | null));
  const skipped = rows.filter((r) => !developing.includes(r) && !fresh.includes(r)).length;

  const card = (r: Row) => {
    const type = r.item_tags.map((t) => t.tags).find((t) => t?.kind === "type");
    const filled = new Set(r.developments.filter((d) => d.content).map((d) => d.framework_key));
    const fields = r.developments.filter((d) => d.content).length;
    return (
      <Link
        key={r.id}
        href={`/develop/${r.id}`}
        className="flex items-start gap-3 rounded-xl border border-stone-200 bg-white p-3 hover:border-stone-400"
      >
        <span className="mt-1 h-3 w-3 shrink-0 rounded-sm" style={{ background: type?.color ?? "#e7e5e4" }} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-stone-900">
            {r.title || r.raw_content?.slice(0, 80) || r.source_url || "Untitled"}
          </p>
          {r.why_answer && <p className="truncate text-xs text-amber-800">Why · {r.why_answer}</p>}
          <p className="mt-1 text-xs text-stone-400">
            {r.role && ROLE_INFO[r.role as Role] ? `${ROLE_INFO[r.role as Role].icon} ${ROLE_INFO[r.role as Role].label} · ` : ""}
            {type?.name_en ?? "No type"}
            {fields > 0 &&
              ` · ${fields} answers in ${filled.size} framework${filled.size > 1 ? "s" : ""} (${[...filled]
                .map((k) => FRAMEWORKS.find((f) => f.key === k)?.name)
                .join(", ")})`}
          </p>
        </div>
        {(r.conviction_excitement || r.conviction_worth_it) && (
          <div className="shrink-0 text-right text-xs text-stone-500">
            {r.conviction_excitement && <p>{"★".repeat(r.conviction_excitement)}</p>}
            {r.conviction_worth_it && <p>{WORTH[r.conviction_worth_it]}</p>}
          </div>
        )}
      </Link>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <section>
        <h2 className="mb-2 text-sm font-semibold text-stone-900">In progress</h2>
        {developing.length ? (
          <div className="flex flex-col gap-2">{developing.map(card)}</div>
        ) : (
          <p className="text-sm text-stone-400">Nothing yet. Pick an idea below to start.</p>
        )}
      </section>
      <section>
        <h2 className="mb-2 text-sm font-semibold text-stone-900">Start developing</h2>
        <div className="flex flex-col gap-2">{fresh.slice(0, 50).map(card)}</div>
        {skipped > 0 && (
          <p className="mt-2 text-xs text-stone-400">
            {skipped} references and blueprints are in the <Link href="/library" className="underline">Library</Link> instead.
          </p>
        )}
      </section>
    </div>
  );
}

export default function DevelopPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 pb-16">
      <AppNav active="develop" />
      <p className="mb-4 text-sm text-stone-500">
        Open an idea, pick a framework, and fill it in: write it yourself, let AI draft it, or let AI ask you questions.
      </p>
      <Suspense fallback={<p className="text-sm text-stone-400">Loading…</p>}>
        <DevelopList />
      </Suspense>
    </main>
  );
}
