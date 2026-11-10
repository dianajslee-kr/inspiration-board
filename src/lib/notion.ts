// SERVER ONLY. Notion backup (free Notion API). Does nothing until these are set in .env.local / Vercel:
//   NOTION_TOKEN          — from notion.so/profile/integrations (an "internal integration")
//   NOTION_PARENT_PAGE_ID — a Notion page shared with that integration ("Connections → add")
// Two layers (docs/PRD.md "Notion backup"):
//   1) every item → one row in a "Inspiration Board backup" database (nightly + "Back up now")
//   2) each promoted brief → its own Notion page (on Promote)
import type { SupabaseClient } from "@supabase/supabase-js";
import { CRITERIA, GATES, LENSES } from "./rank";

const API = "https://api.notion.com/v1";
const DB_TITLE = "Inspiration Board backup";

export const notionReady = () => !!process.env.NOTION_TOKEN && !!process.env.NOTION_PARENT_PAGE_ID;

async function notion(path: string, method: "GET" | "POST" | "PATCH", body?: unknown) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.NOTION_TOKEN}`,
      "Notion-Version": "2022-06-28",
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Notion ${res.status}: ${json?.message ?? "request failed"}`);
  return json;
}

const text = (s: string | null | undefined) => [{ type: "text", text: { content: (s ?? "").slice(0, 1900) } }];
const para = (s: string) => ({ object: "block", type: "paragraph", paragraph: { rich_text: text(s) } });
const h2 = (s: string) => ({ object: "block", type: "heading_2", heading_2: { rich_text: text(s) } });
/** Accepts a bare page id or any Notion page link (with or without "?pvs=…" at the end). */
const parentId = () => {
  const raw = (process.env.NOTION_PARENT_PAGE_ID ?? "").trim().split("?")[0].replace(/-/g, "").toLowerCase();
  const ids = raw.match(/[0-9a-f]{32}/g);
  return ids ? ids[ids.length - 1] : raw;
};

/** Finds (or creates once) the backup database under the parent page. */
async function backupDatabaseId() {
  const kids = await notion(`/blocks/${parentId()}/children?page_size=100`, "GET");
  const found = (kids.results ?? []).find(
    (b: { type: string; child_database?: { title: string } }) => b.type === "child_database" && b.child_database?.title === DB_TITLE,
  );
  if (found) return found.id as string;
  const db = await notion("/databases", "POST", {
    parent: { type: "page_id", page_id: parentId() },
    title: text(DB_TITLE),
    properties: {
      Title: { title: {} },
      Role: { select: {} },
      Type: { select: {} },
      Stage: { select: {} },
      Why: { rich_text: {} },
      Summary: { rich_text: {} },
      Topics: { multi_select: {} },
      Link: { url: {} },
      Excitement: { number: {} },
      Saved: { date: {} },
      "App ID": { rich_text: {} },
    },
  });
  return db.id as string;
}

/** Backs up items changed since their last sync (max `limit` per run, to stay under Notion's rate limit). */
export async function syncItemsToNotion(db: SupabaseClient, limit = 40) {
  if (!notionReady()) return { ok: false as const, error: "Notion isn't connected yet." };
  const databaseId = await backupDatabaseId();
  const { data: items } = await db
    .from("items")
    .select(
      "id, created_at, updated_at, title, raw_content, summary, source_url, role, stage, why_answer, conviction_excitement, notion_page_id, notion_synced_at, item_tags(tags(name_en, kind))",
    )
    .order("updated_at", { ascending: true })
    .limit(1000);
  // Writing notion_synced_at also bumps updated_at (database trigger), so allow 10 seconds of slack.
  const changed = (i: { updated_at: string; notion_synced_at: string | null }) =>
    !i.notion_synced_at || new Date(i.updated_at).getTime() > new Date(i.notion_synced_at).getTime() + 10_000;
  const pending = (items ?? []).filter(changed);
  const todo = pending.slice(0, limit);
  const one = <T,>(x: T | T[] | null) => (Array.isArray(x) ? x[0] : x);
  let done = 0;
  for (const i of todo) {
    const tags = (i.item_tags ?? []).map((t) => one(t.tags)).filter(Boolean) as { name_en: string; kind: string }[];
    const sel = (v: string | null | undefined) => (v ? { select: { name: v.slice(0, 90).replace(/,/g, " ") } } : { select: null });
    const properties = {
      Title: { title: text(i.title || i.raw_content?.slice(0, 100) || i.source_url || "Untitled") },
      Role: sel(i.role),
      Type: sel(tags.find((t) => t.kind === "type")?.name_en),
      Stage: sel(i.stage),
      Why: { rich_text: text(i.why_answer) },
      Summary: { rich_text: text(i.summary ?? i.raw_content) },
      Topics: { multi_select: tags.filter((t) => t.kind === "topic").slice(0, 10).map((t) => ({ name: t.name_en.slice(0, 90).replace(/,/g, " ") })) },
      Link: { url: i.source_url ?? null },
      Excitement: { number: i.conviction_excitement ?? null },
      Saved: { date: { start: i.created_at } },
      "App ID": { rich_text: text(i.id) },
    };
    try {
      let pageId = i.notion_page_id as string | null;
      if (pageId) await notion(`/pages/${pageId}`, "PATCH", { properties });
      else pageId = (await notion("/pages", "POST", { parent: { database_id: databaseId }, properties })).id;
      await db.from("items").update({ notion_page_id: pageId, notion_synced_at: new Date().toISOString() }).eq("id", i.id);
      done++;
      await new Promise((r) => setTimeout(r, 350)); // Notion allows ~3 requests/second
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : String(e), done };
    }
  }
  return { ok: true as const, done, remaining: Math.max(0, pending.length - done) };
}

/** One Notion page per promoted brief (frozen copy). */
export async function pushBriefToNotion(db: SupabaseClient, briefId: string) {
  if (!notionReady()) return null;
  const { data: b } = await db
    .from("promoted_briefs")
    .select("id, item_id, problem, observation, why_me, riskiest_assumption, kill_finding, cheapest_next_step, score_snapshot, promoted_at, items(title, raw_content)")
    .eq("id", briefId)
    .single();
  if (!b) return null;
  const item = Array.isArray(b.items) ? b.items[0] : b.items;
  const snap = (b.score_snapshot ?? {}) as { score?: number; scores?: Record<string, number>; gates?: Record<string, { passed: boolean }>; excitement?: number };
  const title = `🚀 ${item?.title || item?.raw_content?.slice(0, 60) || "Idea"} — ${b.promoted_at.slice(0, 10)}`;
  const scoreLine = [
    snap.score != null ? `Score ${snap.score}/100` : null,
    ...Object.entries(snap.scores ?? {}).map(([k, v]) => `${CRITERIA[k as keyof typeof CRITERIA]?.label ?? LENSES[k as keyof typeof LENSES]?.label ?? k}: ${v}/5`),
    ...Object.entries(snap.gates ?? {}).map(([k, v]) => `${GATES[k as keyof typeof GATES]?.label ?? k}: ${v.passed ? "pass" : "fail"}`),
    snap.excitement ? `Excitement ${snap.excitement}/5` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const page = await notion("/pages", "POST", {
    parent: { page_id: parentId() },
    properties: { title: { title: text(title) } },
    children: [
      para(`Promoted ${b.promoted_at.slice(0, 10)} · frozen copy from Inspiration Board`),
      para(scoreLine),
      h2("1. Problem"),
      para(b.problem ?? ""),
      para(`Observation: ${b.observation ?? ""}`),
      h2("2. Why me"),
      para(b.why_me ?? ""),
      h2("3. Riskiest assumption"),
      para(b.riskiest_assumption ?? ""),
      para(`What would kill it: ${b.kill_finding ?? ""}`),
      h2("4. Cheapest next step"),
      para(b.cheapest_next_step ?? ""),
    ],
  });
  await db.from("promoted_briefs").update({ notion_page_url: page.url }).eq("id", briefId);
  return page.url as string;
}
