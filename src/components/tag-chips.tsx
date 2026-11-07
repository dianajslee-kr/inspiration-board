"use client";

// An item's tags, editable in one click.
//  - Dashed border = AI suggestion not confirmed yet. Click a chip to confirm it.
//  - × removes a tag.  Click the Type pill to change it.
//  - "✓ Looks right" confirms everything.  "+ tag" adds a lens, signal or topic.
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  addNewTopic,
  addTag,
  confirmAllTags,
  confirmTag,
  removeTag,
  setType,
} from "@/app/tag-actions";

export type CatalogTag = {
  id: string;
  name_en: string;
  name_ko: string | null;
  kind: string;
  parent_id: string | null;
  color: string | null;
};

export type TagView = CatalogTag & {
  origin: string;
  confidence: number | null;
  confirmed: boolean;
};

export function TagChips({ itemId, tags, catalog }: { itemId: string; tags: TagView[]; catalog: CatalogTag[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [typeOpen, setTypeOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [newTopic, setNewTopic] = useState("");

  const run = (fn: () => Promise<unknown>) =>
    start(async () => {
      await fn();
      router.refresh();
    });

  const type = tags.find((t) => t.kind === "type");
  const lenses = tags.filter((t) => t.kind === "lens" && !t.parent_id);
  const subs = tags.filter((t) => t.kind === "lens" && t.parent_id);
  const topics = tags.filter((t) => t.kind === "topic");
  const signals = tags.filter((t) => t.kind === "signal");
  const has = new Set(tags.map((t) => t.id));
  const unconfirmed = tags.some((t) => !t.confirmed);

  const pendingStyle = (t: TagView) =>
    t.confirmed ? "border-solid" : `border-dashed ${(t.confidence ?? 1) < 0.5 ? "opacity-60" : ""}`;

  const X = ({ id }: { id: string }) => (
    <button
      onClick={(e) => {
        e.stopPropagation();
        run(() => removeTag(itemId, id));
      }}
      className="ml-1 text-stone-300 hover:text-red-600"
      aria-label="Remove tag"
    >
      ×
    </button>
  );

  const types = catalog.filter((t) => t.kind === "type");
  const lensTop = catalog.filter((t) => t.kind === "lens" && !t.parent_id);

  return (
    <div className={`my-2 text-xs ${pending ? "opacity-60" : ""}`}>
      <div className="flex flex-wrap items-center gap-1.5">
        {/* Type: one per item, click to change */}
        <div className="relative">
          <button
            onClick={() => setTypeOpen((v) => !v)}
            title={type?.name_ko ?? "Choose a type"}
            className={`rounded-full border border-stone-400/40 px-2 py-0.5 font-medium text-stone-800 ${type ? pendingStyle(type) : "border-dashed"}`}
            style={{ backgroundColor: type?.color ?? "#f5f5f4" }}
          >
            {type?.name_en ?? "Set type"} ▾
          </button>
          {typeOpen && (
            <div className="absolute left-0 top-7 z-20 w-48 rounded-xl border border-stone-200 bg-white p-1 shadow-lg">
              {types.map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    setTypeOpen(false);
                    run(() => setType(itemId, t.id));
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-stone-50"
                >
                  <span className="h-3 w-3 rounded-full" style={{ backgroundColor: t.color ?? "#ddd" }} />
                  <span className="text-stone-800">{t.name_en}</span>
                  <span className="ml-auto text-stone-400">{t.name_ko}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {lenses.map((l) => {
          const mine = subs.filter((s) => s.parent_id === l.id);
          return (
            <span
              key={l.id}
              onClick={() => !l.confirmed && run(() => confirmTag(itemId, l.id))}
              title={l.confirmed ? l.name_ko ?? "" : "AI suggestion · click to confirm"}
              className={`cursor-pointer rounded-full border border-stone-300 px-2 py-0.5 text-stone-700 ${pendingStyle(l)}`}
            >
              {l.name_en}
              {mine.map((s) => (
                <span key={s.id} className="text-stone-400">
                  {" "}· {s.name_en}
                  <X id={s.id} />
                </span>
              ))}
              <X id={l.id} />
            </span>
          );
        })}

        {topics.map((t) => (
          <span
            key={t.id}
            onClick={() => !t.confirmed && run(() => confirmTag(itemId, t.id))}
            title={t.confirmed ? t.name_ko ?? "" : "AI suggestion · click to confirm"}
            className={`cursor-pointer rounded-full border border-transparent px-1 text-stone-500 ${t.confirmed ? "" : "border-stone-200 border-dashed"}`}
          >
            #{t.name_en}
            <X id={t.id} />
          </span>
        ))}

        {signals.map((s) => (
          <span
            key={s.id}
            onClick={() => !s.confirmed && run(() => confirmTag(itemId, s.id))}
            title={s.name_ko ?? ""}
            className={`cursor-pointer rounded border border-stone-200 bg-stone-50 px-1.5 py-0.5 text-stone-500 ${pendingStyle(s)}`}
          >
            {s.name_en}
            <X id={s.id} />
          </span>
        ))}

        <button onClick={() => setAddOpen((v) => !v)} className="rounded-full px-2 py-0.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700">
          + tag
        </button>
        {unconfirmed && (
          <button
            onClick={() => run(() => confirmAllTags(itemId))}
            className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700 hover:bg-emerald-100"
          >
            ✓ Looks right
          </button>
        )}
      </div>

      {addOpen && (
        <div className="mt-2 rounded-xl border border-stone-200 bg-stone-50 p-3">
          {lensTop.map((l) => (
            <div key={l.id} className="mb-1.5 flex flex-wrap items-center gap-1">
              <button
                disabled={has.has(l.id)}
                onClick={() => run(() => addTag(itemId, l.id))}
                className="rounded-full border border-stone-300 bg-white px-2 py-0.5 font-medium text-stone-700 disabled:opacity-40"
              >
                {l.name_en}
              </button>
              {catalog
                .filter((s) => s.parent_id === l.id)
                .map((s) => (
                  <button
                    key={s.id}
                    disabled={has.has(s.id)}
                    onClick={() => run(() => addTag(itemId, s.id))}
                    className="rounded-full px-1.5 py-0.5 text-stone-500 hover:bg-white disabled:opacity-30"
                  >
                    {s.name_en}
                  </button>
                ))}
            </div>
          ))}
          <div className="mt-2 flex flex-wrap gap-1">
            {catalog
              .filter((t) => t.kind === "signal")
              .map((s) => (
                <button
                  key={s.id}
                  disabled={has.has(s.id)}
                  onClick={() => run(() => addTag(itemId, s.id))}
                  className="rounded border border-stone-200 bg-white px-1.5 py-0.5 text-stone-600 disabled:opacity-30"
                >
                  {s.name_en}
                </button>
              ))}
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            {catalog
              .filter((t) => t.kind === "topic" && !has.has(t.id))
              .slice(0, 30)
              .map((t) => (
                <button key={t.id} onClick={() => run(() => addTag(itemId, t.id))} className="text-stone-500 hover:text-stone-900">
                  #{t.name_en}
                </button>
              ))}
          </div>
          <form
            className="mt-2 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const name = newTopic;
              setNewTopic("");
              run(() => addNewTopic(itemId, name));
            }}
          >
            <input
              value={newTopic}
              onChange={(e) => setNewTopic(e.target.value)}
              placeholder="New topic, e.g. language learning"
              className="min-w-0 flex-1 rounded-lg border border-stone-200 bg-white px-2 py-1 outline-none"
            />
            <button className="rounded-lg bg-stone-900 px-2 py-1 text-white">Add</button>
          </form>
        </div>
      )}
    </div>
  );
}
