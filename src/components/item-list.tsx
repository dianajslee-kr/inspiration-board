// Inbox: newest captures first. Server component (reads with your sign-in).
import { createClient } from "@/lib/supabase/server";
import { ItemCard, type ItemView } from "./item-card";
import { TagPendingButton } from "./tag-pending-button";
import { FilterBar } from "./filter-bar";
import { AutoRefresh } from "./auto-refresh";
import type { CatalogTag } from "./tag-chips";

export type Filters = { type?: string; lens?: string; view?: string };

export async function ItemList({ filtersPromise }: { filtersPromise: Promise<Filters> }) {
  const filters = await filtersPromise;
  const supabase = await createClient();
  const { data: catalogRows } = await supabase
    .from("tags")
    .select("id, name_en, name_ko, kind, parent_id, color")
    .order("name_en");
  const catalog = (catalogRows ?? []) as CatalogTag[];
  const archivedView = filters.view === "archived";
  const { data: items, error } = await supabase
    .from("items")
    .select(
      "id, created_at, raw_content, source_url, source_type, source_platform, preview, title, summary, ai_status, ai_error, why_question, why_answer, why_polished, item_tags(origin, confidence, confirmed, tags(id, name_en, name_ko, kind, parent_id, color)), item_themes(origin, themes(id, name)), why_answered_at, attachments(id, storage_path, mime_type, kind, position)",
    )
    .filter("stage", archivedView ? "eq" : "neq", "archived")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) return <p className="text-sm text-red-600">Couldn&apos;t load items: {error.message}</p>;
  const filterBar = <FilterBar catalog={catalog} filters={filters} />;
  if (!items?.length)
    return (
      <>
        {filterBar}
        <p className="py-10 text-center text-sm text-stone-400">
          {archivedView ? "No archived items." : "Nothing yet. Your first idea goes in the box above."}
        </p>
      </>
    );

  // Images are private, so make short-lived signed links to show them.
  const paths = items.flatMap((i) => (i.attachments ?? []).map((a) => a.storage_path));
  const urlByPath = new Map<string, string>();
  if (paths.length) {
    const { data: signed } = await supabase.storage.from("captures").createSignedUrls(paths, 60 * 60);
    signed?.forEach((s) => s.path && s.signedUrl && urlByPath.set(s.path, s.signedUrl));
  }

  const views: ItemView[] = items.map((i) => ({
    ...i,
    tags: (i.item_tags ?? [])
      .map((it) => {
        const t = Array.isArray(it.tags) ? it.tags[0] : it.tags;
        return t ? { ...t, origin: it.origin, confidence: it.confidence, confirmed: it.confirmed } : null;
      })
      .filter((t): t is NonNullable<typeof t> => t !== null),
    themes: (i.item_themes ?? [])
      .map((it) => (Array.isArray(it.themes) ? it.themes[0] : it.themes))
      .filter((t): t is { id: string; name: string } => !!t),
    attachments: (i.attachments ?? [])
      .sort((a, b) => a.position - b.position)
      .map((a) => ({ ...a, url: urlByPath.get(a.storage_path) ?? null })),
  }));

  // Filter by Type / Lens (names), done here: fine at personal scale.
  const shown = views.filter((v) => {
    if (filters.type && !v.tags.some((t) => t.kind === "type" && t.name_en === filters.type)) return false;
    if (filters.lens && !v.tags.some((t) => t.kind === "lens" && !t.parent_id && t.name_en === filters.lens)) return false;
    return true;
  });

  const waiting = items.filter((i) => i.ai_status !== "done").length;
  return (
    <div className="flex flex-col gap-3">
      {filterBar}
      <AutoRefresh active={items.some((i) => i.ai_status === "pending")} />
      {waiting > 0 && !archivedView && <TagPendingButton count={waiting} />}
      {shown.length === 0 && <p className="py-6 text-center text-sm text-stone-400">No items match this filter.</p>}
      {shown.map((item) => (
        <ItemCard key={item.id} item={item} catalog={catalog} archived={archivedView} />
      ))}
    </div>
  );
}
