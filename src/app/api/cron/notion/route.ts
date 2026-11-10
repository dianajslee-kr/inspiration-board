// Nightly Notion backup (Vercel Cron, see vercel.json). Vercel sends: Authorization: Bearer $CRON_SECRET
import { createAdminClient } from "@/lib/supabase/admin";
import { notionReady, syncItemsToNotion } from "@/lib/notion";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`)
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (!notionReady()) return Response.json({ ok: true, skipped: "Notion not connected" });
  const result = await syncItemsToNotion(createAdminClient(), 100);
  return Response.json(result);
}
