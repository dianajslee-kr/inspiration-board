// Filter the Inbox by Type (colored) and Lens. Uses the page URL (?type=…&lens=…),
// so a filtered view can be bookmarked.
import Link from "next/link";
import type { CatalogTag } from "./tag-chips";
import type { Filters } from "./item-list";
import { ROLES, ROLE_INFO } from "@/lib/roles";

function href(f: Filters) {
  const p = new URLSearchParams();
  if (f.type) p.set("type", f.type);
  if (f.lens) p.set("lens", f.lens);
  if (f.view) p.set("view", f.view);
  if (f.role) p.set("role", f.role);
  const q = p.toString();
  return q ? `/?${q}` : "/";
}

export function FilterBar({ catalog, filters, toSort = 0 }: { catalog: CatalogTag[]; filters: Filters; toSort?: number }) {
  const types = catalog.filter((t) => t.kind === "type");
  const lenses = catalog.filter((t) => t.kind === "lens" && !t.parent_id);
  const any = filters.type || filters.lens || filters.role;

  return (
    <div className="flex flex-col gap-2 text-xs">
      {/* Role: what you'll do with it. "Needs sorting" = AI wasn't sure. */}
      <div className="flex flex-wrap gap-1.5">
        {toSort > 0 && (
          <Link
            href={href({ ...filters, role: filters.role === "sort" ? undefined : "sort" })}
            className={`rounded-full border px-2 py-0.5 font-medium ${filters.role === "sort" ? "border-amber-700 bg-amber-600 text-white" : "border-amber-300 bg-amber-50 text-amber-800"}`}
          >
            Needs sorting · {toSort}
          </Link>
        )}
        {ROLES.map((r) => {
          const on = filters.role === r;
          const info = ROLE_INFO[r];
          return (
            <Link
              key={r}
              href={href({ ...filters, role: on ? undefined : r })}
              title={info.ko}
              className={`rounded-full border px-2 py-0.5 ${on ? "border-stone-800" : "border-transparent opacity-80 hover:opacity-100"}`}
              style={{ background: info.bg, color: info.text }}
            >
              {info.icon} {info.label}
            </Link>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {types.map((t) => {
          const on = filters.type === t.name_en;
          return (
            <Link
              key={t.id}
              href={href({ ...filters, type: on ? undefined : t.name_en })}
              title={t.name_ko ?? ""}
              className={`rounded-full border px-2 py-0.5 text-stone-800 ${on ? "border-stone-800" : "border-transparent opacity-70 hover:opacity-100"}`}
              style={{ backgroundColor: t.color ?? "#eee" }}
            >
              {t.name_en}
            </Link>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {lenses.map((l) => {
          const on = filters.lens === l.name_en;
          return (
            <Link
              key={l.id}
              href={href({ ...filters, lens: on ? undefined : l.name_en })}
              title={l.name_ko ?? ""}
              className={`rounded-full border px-2 py-0.5 ${on ? "border-stone-800 bg-stone-800 text-white" : "border-stone-300 text-stone-600 hover:border-stone-500"}`}
            >
              {l.name_en}
            </Link>
          );
        })}
        <span className="ml-auto flex gap-3 text-stone-400">
          {any && <Link href={href({ view: filters.view })} className="hover:text-stone-800">Clear filters</Link>}
          <Link
            href={href({ ...filters, view: filters.view === "archived" ? undefined : "archived" })}
            className="hover:text-stone-800"
          >
            {filters.view === "archived" ? "← Inbox" : "Archived"}
          </Link>
        </span>
      </div>
    </div>
  );
}
