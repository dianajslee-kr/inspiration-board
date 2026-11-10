"use client";
// Backups: full JSON download (always works) + Notion (once connected).
import { useState, useTransition } from "react";
import { backUpToNotionNow } from "./actions";

export function BackupPanel({ notionConnected }: { notionConnected: boolean }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-3 text-sm">
      <a href="/api/export/all" className="self-start rounded-lg bg-stone-900 px-3 py-1.5 text-white">
        Download full backup (.json)
      </a>
      {notionConnected ? (
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() =>
              start(async () => {
                const r = await backUpToNotionNow();
                setMsg(
                  r.ok
                    ? `Backed up ${r.done} item${r.done === 1 ? "" : "s"}${r.remaining ? ` · ${r.remaining} left, press again` : " · all up to date ✓"}`
                    : `Notion: ${r.error}`,
                );
              })
            }
            className="rounded-lg border border-stone-300 px-3 py-1.5 text-stone-800 hover:bg-stone-100"
          >
            {pending ? "Backing up…" : "Back up to Notion now"}
          </button>
          <span className="text-xs text-stone-500">Also runs every night. Promoted briefs get their own Notion page.</span>
        </div>
      ) : (
        <p className="text-xs text-stone-500">
          Notion isn&apos;t connected yet. Add <code>NOTION_TOKEN</code> and <code>NOTION_PARENT_PAGE_ID</code> (see the setup steps
          in docs/BUILD-PLAN.md), and every item will be copied to a Notion database each night.
        </p>
      )}
      {msg && <p className="text-xs text-stone-600">{msg}</p>}
    </div>
  );
}
