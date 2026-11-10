// The "one door" for captures that don't come from the signed-in web page:
// iPhone Shortcut, bookmarklet, and later email forwarding.
//
// POST /api/capture
//   Header:  Authorization: Bearer ibk_...   (your capture key)
//   Body:    multipart/form-data  — text, url, why, image (one or more files)
//        or  application/json     — { text, url, why }
import { NextResponse, after } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hashKey } from "@/lib/capture/keys";
import { detectCapture } from "@/lib/capture/detect";
import { enrichLink } from "@/lib/capture/enrich-link";
import { runCaptureAgent } from "@/agents/capture/run";

const MAX_BYTES = 10 * 1024 * 1024;

export async function POST(request: Request) {
  const auth = request.headers.get("authorization") ?? "";
  const key = auth.replace(/^Bearer\s+/i, "").trim();
  if (!key.startsWith("ibk_")) return NextResponse.json({ error: "Missing capture key" }, { status: 401 });

  const db = createAdminClient();
  const { data: keyRow } = await db
    .from("capture_keys")
    .select("id, user_id, revoked_at")
    .eq("key_hash", hashKey(key))
    .maybeSingle();
  if (!keyRow || keyRow.revoked_at) return NextResponse.json({ error: "Invalid capture key" }, { status: 401 });

  let text = "";
  let url = "";
  let why = "";
  let source = "";
  const files: File[] = [];
  const type = request.headers.get("content-type") ?? "";
  if (type.includes("multipart/form-data")) {
    const form = await request.formData();
    text = String(form.get("text") ?? "");
    url = String(form.get("url") ?? "");
    why = String(form.get("why") ?? "");
    source = String(form.get("source") ?? "");
    // Accept files under any field name (iPhone Shortcuts may send "image", "image[]", "file"…).
    for (const [, v] of form.entries()) if (v instanceof File && v.size > 0) files.push(v);
  } else {
    const body = await request.json().catch(() => ({}));
    text = String(body.text ?? "");
    url = String(body.url ?? "");
    why = String(body.why ?? "");
    source = String(body.source ?? "");
  }
  const fromEmail = source === "email"; // Gmail script: keep text as the note and keep attachments

  // Shortcuts sometimes send the *name* of a variable instead of its value. Ignore those.
  const placeholder = /^(ask for input|provided input|shortcut input|text|why)$/i;
  if (placeholder.test(text.trim())) text = "";
  if (placeholder.test(why.trim())) why = "";
  // iPhone sometimes appends the photo's file name (e.g. "IMG_4725") to typed answers.
  const stripFileNames = (s: string) =>
    s.replace(/(?:IMG|IMAGE|SCREENSHOT|PHOTO)[_-]?\d+(?:\.(?:heic|jpe?g|png|webp))?/gi, "").replace(/\s{2,}/g, " ").trim();
  why = stripFileNames(why);
  text = files.length ? stripFileNames(text) : text;
  // Shared a LINK (e.g. from Instagram): iPhone's "Get Images" then photographs the
  // web page, which for Instagram is just a login wall. Keep the link, drop those pictures.
  const sharedLink = /https?:\/\//i.test(url) || /https?:\/\//i.test(text);
  if (!fromEmail && files.length > 0 && sharedLink && !files.some((f) => f.type === "application/pdf")) files.length = 0;

  // From the image branch, any plain text (no link) is her "why" answer, not a note.
  if (!fromEmail && files.length > 0 && !why.trim() && text.trim() && !/https?:\/\//i.test(text)) {
    why = text;
    text = "";
  }

  const combined = [text, url && !text.includes(url) ? url : ""].filter(Boolean).join("\n");
  if (!combined.trim() && files.length === 0)
    return NextResponse.json({ error: "Nothing to save" }, { status: 400 });

  const fields = detectCapture(combined, files.length);
  const { data: item, error } = await db
    .from("items")
    .insert({
      ...fields,
      ...(fromEmail ? { source_platform: "email" } : {}),
      user_id: keyRow.user_id,
      ...(why.trim() ? { why_answer: why.trim(), why_answered_at: new Date().toISOString() } : {}),
    })
    .select("id")
    .single();
  if (error || !item) return NextResponse.json({ error: error?.message ?? "Save failed" }, { status: 500 });

  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    if (f.size > MAX_BYTES) continue;
    const ext = (f.name.split(".").pop() || f.type.split("/")[1] || "jpg").toLowerCase().replace("jpeg", "jpg");
    const path = `${keyRow.user_id}/${item.id}/${i}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    const { error: upErr } = await db.storage
      .from("captures")
      .upload(path, f, { contentType: f.type || "image/jpeg" });
    if (upErr) continue;
    await db.from("attachments").insert({
      item_id: item.id,
      user_id: keyRow.user_id,
      storage_path: path,
      mime_type: f.type || "image/jpeg",
      kind: f.type === "application/pdf" ? "pdf" : "screenshot",
      position: i,
    });
  }

  await db.from("capture_keys").update({ last_used_at: new Date().toISOString() }).eq("id", keyRow.id);

  // Answer the phone right away; preview + AI tagging finish in the background.
  after(async () => {
    await enrichLink(db, item.id);
    await runCaptureAgent(db, item.id);
  });

  return NextResponse.json({ ok: true, id: item.id, message: "Saved to Board ✓" });
}
