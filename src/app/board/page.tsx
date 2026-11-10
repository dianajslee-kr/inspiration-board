// Board: the visual canvas. Sticky notes grouped by theme; drag, connect, add ideas.
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { loadCatalog, loadItems } from "@/lib/items";
import { AppNav } from "@/components/app-nav";
import { BoardCanvas, type ThemeRow, type LinkRow } from "@/components/board/board-canvas";

async function BoardData() {
  const supabase = await createClient();
  const [catalog, { views, error, pending }, themesRes, linksRes] = await Promise.all([
    loadCatalog(supabase),
    loadItems(supabase, { limit: 300 }),
    supabase.from("themes").select("id, name, canvas_x, canvas_y, color").order("created_at"),
    supabase.from("links").select("id, from_item_id, to_item_id, label, origin, confirmed, reason").eq("dismissed", false),
  ]);
  if (error) return <p className="p-4 text-sm text-red-600">Couldn&apos;t load: {error}</p>;
  return (
    <BoardCanvas
      items={views}
      catalog={catalog}
      themes={(themesRes.data ?? []) as ThemeRow[]}
      links={(linksRes.data ?? []) as LinkRow[]}
      pending={pending}
    />
  );
}

export default function BoardPage() {
  return (
    <main className="flex h-dvh flex-col">
      <div className="px-4">
        <AppNav active="board" />
      </div>
      <div className="min-h-0 flex-1">
        <Suspense fallback={<p className="p-4 text-sm text-stone-400">Loading your board…</p>}>
          <BoardData />
        </Suspense>
      </div>
    </main>
  );
}
