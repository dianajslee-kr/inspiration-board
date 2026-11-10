"use client";
// Import screens. Files are read in your browser; only the links/notes are sent.
import { useState, useTransition } from "react";
import Link from "next/link";
import { importEntries, type ImportEntry } from "./actions";

/** Pulls every Instagram post/reel link out of the export JSON, whatever its exact shape. */
function parseInstagramExport(json: unknown): ImportEntry[] {
  const out = new Map<string, ImportEntry>();
  const walk = (node: unknown, ctx: { title?: string; ts?: number }) => {
    if (Array.isArray(node)) return node.forEach((n) => walk(n, ctx));
    if (!node || typeof node !== "object") return;
    const o = node as Record<string, unknown>;
    const next = { ...ctx };
    if (typeof o.title === "string") next.title = o.title;
    if (typeof o.timestamp === "number") next.ts = o.timestamp;
    for (const v of Object.values(o)) {
      if (typeof v === "string" && /instagram\.com\/(p|reel|tv)\//.test(v)) {
        const url = v.split("?")[0];
        if (!out.has(url))
          out.set(url, {
            text: url,
            note: next.title ? `Saved on Instagram · @${next.title}` : "Saved on Instagram",
            savedAt: next.ts ? new Date(next.ts * 1000).toISOString() : null,
          });
      } else walk(v, next);
    }
  };
  walk(json, {});
  return [...out.values()];
}

function splitNotes(text: string, mode: "blank" | "dashes" | "lines") {
  const parts = mode === "dashes" ? text.split(/^\s*-{3,}\s*$/m) : mode === "lines" ? text.split("\n") : text.split(/\n\s*\n/);
  return parts.map((p) => p.trim()).filter((p) => p.length > 1);
}

export function ImportForms() {
  const [ig, setIg] = useState<ImportEntry[] | null>(null);
  const [igErr, setIgErr] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [mode, setMode] = useState<"blank" | "dashes" | "lines">("blank");
  const [pending, start] = useTransition();
  const [result, setResult] = useState<string | null>(null);
  const noteList = splitNotes(notes, mode);

  const run = (kind: "instagram_export" | "bulk_paste", entries: ImportEntry[]) =>
    start(async () => {
      const r = await importEntries(kind, entries);
      setResult(
        r.ok
          ? `Imported ${r.added}${r.skipped ? ` · skipped ${r.skipped} you already had` : ""}. They'll be tagged 10 at a time: press “Tag pending” in the Inbox.`
          : `Import failed: ${r.error}`,
      );
      if (r.ok) {
        if (kind === "instagram_export") setIg(null);
        else setNotes("");
      }
    });

  return (
    <div className="flex flex-col gap-6">
      {result && (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {result} <Link href="/" className="underline">Go to Inbox</Link>
        </p>
      )}

      <section className="rounded-2xl border border-stone-200 bg-white p-5">
        <h2 className="font-medium text-stone-900">📸 Instagram saved posts</h2>
        <ol className="mt-2 list-decimal pl-5 text-sm text-stone-600">
          <li>Instagram → Settings → <b>Accounts Center → Your information and permissions → Export your information</b>.</li>
          <li>Choose <b>Some of your information → Saved</b>, format <b>JSON</b>, date range <b>All time</b>. Instagram emails you a link (can take hours).</li>
          <li>Unzip it and pick <code>your_instagram_activity/saved/saved_posts.json</code> below.</li>
        </ol>
        <input
          type="file"
          accept=".json,application/json"
          className="mt-3 text-sm"
          onChange={async (e) => {
            setIgErr(null);
            setIg(null);
            const f = e.target.files?.[0];
            if (!f) return;
            try {
              const found = parseInstagramExport(JSON.parse(await f.text()));
              if (!found.length) setIgErr("No Instagram post links found in that file. Is it saved_posts.json?");
              setIg(found);
            } catch {
              setIgErr("That file isn't valid JSON. Pick saved_posts.json from the unzipped export.");
            }
          }}
        />
        {igErr && <p className="mt-2 text-sm text-red-600">{igErr}</p>}
        {ig && ig.length > 0 && (
          <div className="mt-3 text-sm">
            <p className="text-stone-700">
              Found <b>{ig.length}</b> saved posts{ig.length > 500 && " (the first 500 will be imported; run it again for the rest)"}.
            </p>
            <ul className="mt-1 max-h-32 overflow-y-auto text-xs text-stone-500">
              {ig.slice(0, 8).map((x) => (
                <li key={x.text} className="truncate">
                  {x.savedAt?.slice(0, 10)} · {x.note} · {x.text}
                </li>
              ))}
              {ig.length > 8 && <li>…and {ig.length - 8} more</li>}
            </ul>
            <button
              disabled={pending}
              onClick={() => run("instagram_export", ig)}
              className="mt-2 rounded-lg bg-stone-900 px-3 py-1.5 text-white disabled:opacity-50"
            >
              {pending ? "Importing…" : `Import ${Math.min(ig.length, 500)} posts`}
            </button>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-stone-200 bg-white p-5">
        <h2 className="font-medium text-stone-900">📝 Many notes at once</h2>
        <p className="mt-1 text-sm text-stone-500">Paste a list, a journal or old notes (KakaoTalk, Notion, Notes…). Each part becomes its own card.</p>
        <div className="mt-2 flex flex-wrap gap-3 text-xs text-stone-600">
          {[
            ["blank", "Split at empty lines"],
            ["dashes", "Split at --- lines"],
            ["lines", "One note per line"],
          ].map(([m, label]) => (
            <label key={m} className="flex items-center gap-1">
              <input type="radio" checked={mode === m} onChange={() => setMode(m as typeof mode)} /> {label}
            </label>
          ))}
        </div>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={8}
          placeholder={"First idea…\n\nSecond idea… https://link.com\n\n세 번째 메모…"}
          className="mt-2 w-full rounded-lg border border-stone-200 bg-stone-50 px-2 py-1.5 text-sm outline-none focus:bg-white"
        />
        <div className="mt-2 flex items-center gap-3 text-sm">
          <button
            disabled={pending || noteList.length === 0}
            onClick={() => run("bulk_paste", noteList.map((t) => ({ text: t })))}
            className="rounded-lg bg-stone-900 px-3 py-1.5 text-white disabled:opacity-40"
          >
            {pending ? "Importing…" : `Import ${noteList.length} note${noteList.length === 1 ? "" : "s"}`}
          </button>
          <span className="text-xs text-stone-400">No confidential client or participant data: tagging uses free Gemini.</span>
        </div>
      </section>
    </div>
  );
}
