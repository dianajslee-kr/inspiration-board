// One idea's Develop workspace: frameworks · fields · Challenger/Expander · conviction.
import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { AppNav } from "@/components/app-nav";
import { DevelopWorkspace, type DevRow, type MsgRow, type IdeaHeader } from "@/components/develop/workspace";

async function Workspace({ paramsPromise, searchPromise }: {
  paramsPromise: Promise<{ id: string }>;
  searchPromise: Promise<{ f?: string }>;
}) {
  const [{ id }, { f }] = await Promise.all([paramsPromise, searchPromise]);
  const supabase = await createClient();
  const [itemRes, devRes, msgRes, resRes] = await Promise.all([
    supabase
      .from("items")
      .select(
        "id, title, summary, raw_content, source_url, preview, role, why_answer, why_polished, conviction_excitement, conviction_worth_it, item_tags(tags(name_en, kind, color)), attachments(storage_path, kind, position)",
      )
      .eq("id", id)
      .maybeSingle(),
    supabase.from("developments").select("framework_key, field_key, content, origin, confirmed, updated_at").eq("item_id", id),
    supabase
      .from("develop_messages")
      .select("id, thread, framework_key, field_key, role, content, created_at")
      .eq("item_id", id)
      .order("created_at"),
    supabase.from("enrichments").select("status, verdict").eq("item_id", id).order("created_at", { ascending: false }).limit(5),
  ]);
  const item = itemRes.data;
  if (!item) return <p className="text-sm text-stone-500">Idea not found. <Link href="/develop" className="underline">Back</Link></p>;
  if (devRes.error)
    return (
      <p className="text-sm text-red-600">
        Develop isn&apos;t set up yet: run <code>supabase/migrations/0003_develop.sql</code> in Supabase → SQL Editor.
      </p>
    );

  const one = <T,>(x: T | T[] | null) => (Array.isArray(x) ? x[0] : x);
  const type = (item.item_tags ?? []).map((t) => one(t.tags)).find((t) => t?.kind === "type");
  const pic = [...(item.attachments ?? [])].sort((a, b) => a.position - b.position).find((a) => a.kind !== "pdf");
  let thumb: string | null = null;
  if (pic) {
    const { data } = await supabase.storage.from("captures").createSignedUrl(pic.storage_path, 60 * 60);
    thumb = data?.signedUrl ?? null;
  }
  const preview = item.preview as { title?: string } | null;

  const header: IdeaHeader = {
    id: item.id,
    title: item.title || item.raw_content?.slice(0, 80) || preview?.title || item.source_url || "Untitled",
    summary: item.summary,
    why: item.why_polished || item.why_answer,
    sourceUrl: item.source_url,
    typeName: type?.name_en ?? null,
    typeColor: type?.color ?? null,
    thumb,
    excitement: item.conviction_excitement,
    worthIt: item.conviction_worth_it,
    role: item.role ?? null,
    research: (() => {
      const rows = resRes.data ?? [];
      if (!rows.length) return null;
      const done = rows.find((r) => r.status === "done");
      return { verdict: done?.verdict ?? null, status: rows[0].status };
    })(),
  };

  return (
    <DevelopWorkspace
      idea={header}
      devs={(devRes.data ?? []) as DevRow[]}
      messages={(msgRes.data ?? []) as MsgRow[]}
      initialFramework={f ?? null}
    />
  );
}

export default function DevelopItemPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ f?: string }>;
}) {
  return (
    <main className="mx-auto max-w-6xl px-4 pb-16">
      <AppNav active="develop" />
      <Suspense fallback={<p className="text-sm text-stone-400">Loading idea…</p>}>
        <Workspace paramsPromise={params} searchPromise={searchParams} />
      </Suspense>
    </main>
  );
}
