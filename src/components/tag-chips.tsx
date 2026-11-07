// Shows an item's tags. Type = colored pill. Lens (+ sub-tags), topics, signals follow.
// AI tags are suggestions until you confirm them (Phase 4); low-confidence ones look faded.
export type TagView = {
  id: string;
  name_en: string;
  name_ko: string | null;
  kind: string;
  parent_id: string | null;
  color: string | null;
  origin: string;
  confidence: number | null;
  confirmed: boolean;
};

export function TagChips({ tags }: { tags: TagView[] }) {
  const type = tags.find((t) => t.kind === "type");
  const lenses = tags.filter((t) => t.kind === "lens" && !t.parent_id);
  const subs = tags.filter((t) => t.kind === "lens" && t.parent_id);
  const topics = tags.filter((t) => t.kind === "topic");
  const signals = tags.filter((t) => t.kind === "signal");
  const faded = (t: TagView) => (t.origin === "ai" && !t.confirmed && (t.confidence ?? 1) < 0.5 ? "opacity-50" : "");

  return (
    <div className="my-2 flex flex-wrap items-center gap-1.5 text-xs">
      {type && (
        <span
          title={type.name_ko ?? ""}
          className={`rounded-full px-2 py-0.5 font-medium text-stone-800 ${faded(type)}`}
          style={{ backgroundColor: type.color ?? "#e7e5e4" }}
        >
          {type.name_en}
        </span>
      )}
      {lenses.map((l) => {
        const mine = subs.filter((s) => s.parent_id === l.id);
        return (
          <span key={l.id} title={l.name_ko ?? ""} className={`rounded-full border border-stone-300 px-2 py-0.5 text-stone-700 ${faded(l)}`}>
            {l.name_en}
            {mine.length > 0 && <span className="text-stone-400"> · {mine.map((s) => s.name_en).join(", ")}</span>}
          </span>
        );
      })}
      {topics.map((t) => (
        <span key={t.id} title={t.name_ko ?? ""} className={`text-stone-500 ${faded(t)}`}>
          #{t.name_en}
        </span>
      ))}
      {signals.map((s) => (
        <span key={s.id} title={s.name_ko ?? ""} className="rounded bg-stone-100 px-1.5 py-0.5 text-stone-500">
          {s.name_en}
        </span>
      ))}
    </div>
  );
}
