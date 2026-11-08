// SERVER ONLY. After a link is saved: read its preview, then keep a copy of the
// preview picture in your own storage. Instagram's picture links expire after a
// few days, and a stored copy also lets the AI "see" the post when it tags.
import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchLinkPreview, isSafePublicUrl } from "./link-preview";

const MAX_IMAGE = 5 * 1024 * 1024;

export async function enrichLink(db: SupabaseClient, itemId: string) {
  const { data: item } = await db
    .from("items")
    .select("id, user_id, source_url, preview, attachments(id)")
    .eq("id", itemId)
    .single();
  if (!item?.source_url) return;

  let preview = item.preview as { image?: string } | null;
  if (!preview) {
    preview = await fetchLinkPreview(item.source_url);
    if (preview) await db.from("items").update({ preview }).eq("id", itemId);
  }
  if (preview?.image && !(item.attachments ?? []).length) await savePreviewImage(db, item, preview.image);
}

export async function savePreviewImage(
  db: SupabaseClient,
  item: { id: string; user_id: string },
  imageUrl: string,
) {
  if (!isSafePublicUrl(imageUrl)) return false;
  try {
    const res = await fetch(imageUrl, { signal: AbortSignal.timeout(8000) });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !type.startsWith("image/")) return false;
    const buf = await res.arrayBuffer();
    if (buf.byteLength === 0 || buf.byteLength > MAX_IMAGE) return false;
    const ext = type.includes("png") ? "png" : type.includes("webp") ? "webp" : "jpg";
    const path = `${item.user_id}/${item.id}/preview-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    const { error } = await db.storage.from("captures").upload(path, buf, { contentType: type });
    if (error) return false;
    await db.from("attachments").insert({
      item_id: item.id,
      user_id: item.user_id,
      storage_path: path,
      mime_type: type,
      kind: "image",
      position: 0,
    });
    return true;
  } catch {
    return false;
  }
}
