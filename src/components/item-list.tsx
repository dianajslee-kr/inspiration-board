// Inbox: newest captures first. Server component (reads with your sign-in).
import { createClient } from "@/lib/supabase/server";
import { loadCatalog, loadItems } from "@/lib/items";
import { ItemCard } from "./item-card";
import { TagPendingButton } from "./tag-pending-button";
import { FilterBar } from "./filter-bar";
import { AutoRefresh } from "./auto-refresh";

export type Filters = { type?: string; lens?: string; view?: string };

export async function ItemList({ filtersPromise }: { filtersPromise: Promise<Filters> }) {
  const filters = await filtersPromise;
  const supabase = await createClient();
  const archivedView = filters.view === "archived";
  const [catalog, { views, error, pending }] = await Promise.all([
    loadCatalog(supabase),
    loadItems(supabase, { archived: archivedView }),
  ]);

  if (error) return <p className="text-sm text-red-600">Couldn&apos;t load items: {error}</p>;
  const filterBar = <FilterBar catalog={catalog} filters={filters} />;
  if (!views.length)
    return (
      <>
        {filterBar}
        <p className="py-10 text-center text-sm text-stone-400">
          {archivedView ? "No archived items." : "Nothing yet. Your first idea goes in the box above."}
        </p>
      </>
    );

  // Filter by Type / Lens (names), done here: fine at personal scale.
  const shown = views.filter((v) => {
    if (filters.type && !v.tags.some((t) => t.kind === "type" && t.name_en === filters.type)) return false;
    if (filters.lens && !v.tags.some((t) => t.kind === "lens" && !t.parent_id && t.name_en === filters.lens)) return false;
    return true;
  });

  const waiting = views.filter((i) => i.ai_status !== "done").length;
  return (
    <div className="flex flex-col gap-3">
      {filterBar}
      <AutoRefresh active={pending} />
      {waiting > 0 && !archivedView && <TagPendingButton count={waiting} />}
      {shown.length === 0 && <p className="py-6 text-center text-sm text-stone-400">No items match this filter.</p>}
      {shown.map((item) => (
        <ItemCard key={item.id} item={item} catalog={catalog} archived={archivedView} />
      ))}
    </div>
  );
}
