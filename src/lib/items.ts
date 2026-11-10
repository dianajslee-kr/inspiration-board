// Loads items the same way for the Inbox list and the Board canvas.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ItemView } from "@/components/item-card";
import type { CatalogTag } from "@/components/tag-chips";

const ITEM_FIELDS =
  "id, created_at, raw_content, source_url, source_type, source_platform, preview, title, summary, ai_status, ai_error, why_question, why_answer, why_polished, why_answered_at, canvas_x, canvas_y, pinned_by_user, role, role_confidence, role_confirmed, links_out:links!links_from_item_id_fkey(id, label, origin, confirmed, reason, dismissed, to:items!links_to_item_id_fkey(id, title)), item_tags(origin, confidence, confirmed, tags(id, name_en, name_ko, kind, parent_id, color)), item_themes(origin, themes(id, name)), attachments(id, storage_path, mime_type, kind, position)";

export async function loadCatalog(supabase: SupabaseClient) {
  const { data } = await supabase.from("tags").select("id, name_en, name_ko, kind, parent_id, color").order("name_en");
  return (data ?? []) as CatalogTag[];
}

export async function loadItems(supabase: SupabaseClient, opts: { archived?: boolean; limit?: number } = {}) {
  const { data: items, error } = await supabase
    .from("items")
    .select(ITEM_FIELDS)
    .filter("stage", opts.archived ? "eq" : "neq", "archived")
    .order("created_at", { ascending: false })
    .limit(opts.limit ?? 100);
  if (error || !items) return { views: [] as ItemView[], error: error?.message ?? null, pending: false };

  // Images are private, so make short-lived signed links to show them.
  const paths = items.flatMap((i) => (i.attachments ?? []).map((a) => a.storage_path));
  const urlByPath = new Map<string, string>();
  if (paths.length) {
    const { data: signed } = await supabase.storage.from("captures").createSignedUrls(paths, 60 * 60);
    signed?.forEach((s) => s.path && s.signedUrl && urlByPath.set(s.path, s.signedUrl));
  }

  const views: ItemView[] = items.map((i) => ({
    ...i,
    links_out: (i.links_out ?? []).map((l) => ({ ...l, to: Array.isArray(l.to) ? l.to[0] ?? null : l.to })),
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
  return { views, error: null, pending: items.some((i) => i.ai_status === "pending") };
}
