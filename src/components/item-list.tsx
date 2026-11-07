// Inbox: newest captures first. Server component (reads with your sign-in).
import { createClient } from "@/lib/supabase/server";
import { ItemCard, type ItemView } from "./item-card";

export async function ItemList() {
  const supabase = await createClient();
  const { data: items, error } = await supabase
    .from("items")
    .select(
      "id, created_at, raw_content, source_url, source_type, source_platform, preview, title, ai_status, why_answer, attachments(id, storage_path, mime_type, kind, position)",
    )
    .neq("stage", "archived")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) return <p className="text-sm text-red-600">Couldn&apos;t load items: {error.message}</p>;
  if (!items?.length)
    return (
      <p className="py-10 text-center text-sm text-stone-400">
        Nothing yet. Your first idea goes in the box above.
      </p>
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
    attachments: (i.attachments ?? [])
      .sort((a, b) => a.position - b.position)
      .map((a) => ({ ...a, url: urlByPath.get(a.storage_path) ?? null })),
  }));

  return (
    <div className="flex flex-col gap-3">
      {views.map((item) => (
        <ItemCard key={item.id} item={item} />
      ))}
    </div>
  );
}
