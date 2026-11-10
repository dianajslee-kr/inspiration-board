"use client";
// Role chip (what you'll do with this post) + "Used for → / Supports →" links to ideas.
//  - Dashed + "?" = AI guess not checked yet. Tap the chip to change it, or ✓ to confirm.
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ROLES, ROLE_INFO, linkLabelFor, type Role } from "@/lib/roles";
import { acceptLink, confirmRole, dismissLink, linkToIdea, listIdeas, setRole, unlink } from "@/app/role-actions";

export type LinkOut = {
  id: string;
  label: string;
  origin?: string;
  confirmed?: boolean;
  reason?: string | null;
  dismissed?: boolean;
  to: { id: string; title: string | null } | null;
};

export function RoleBar({
  itemId,
  role,
  confirmed,
  links,
}: {
  itemId: string;
  role: Role | null;
  confirmed: boolean;
  links: LinkOut[];
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [menu, setMenu] = useState(false);
  const [picker, setPicker] = useState<{ id: string; title: string; role: string | null }[] | null>(null);
  const run = (fn: () => Promise<unknown>) =>
    start(async () => {
      await fn();
      router.refresh();
    });

  const info = role ? ROLE_INFO[role] : null;
  const canLink = role === "reference" || role === "blueprint" || role === "evidence";
  const linkWord = role === "evidence" ? "Supports" : "Used for";
  const isSuggestion = (l: LinkOut) => l.origin === "ai" && l.confirmed === false;
  const mine = links.filter((l) => !l.dismissed && !isSuggestion(l) && (l.label === "used_for" || l.label === "supports"));
  const suggested = links.filter((l) => !l.dismissed && isSuggestion(l));

  return (
    <div className={`relative flex flex-wrap items-center gap-1.5 text-xs ${pending ? "opacity-60" : ""}`}>
      <button
        onClick={() => setMenu((v) => !v)}
        title={info ? `${info.ko} · ${info.hint}` : "Pick what you'll do with this"}
        className={`rounded-full border px-2 py-0.5 font-medium ${confirmed ? "border-transparent" : "border-dashed border-stone-400"}`}
        style={info ? { background: info.bg, color: info.text } : { background: "#f5f5f4", color: "#57534e" }}
      >
        {info ? `${info.icon} ${info.label}` : "Sort this"}
        {!confirmed && role && " ?"} ▾
      </button>
      {role && !confirmed && (
        <button onClick={() => run(() => confirmRole(itemId))} className="text-emerald-700 hover:underline" title="The AI got it right">
          ✓
        </button>
      )}

      {menu && (
        <div className="absolute left-0 top-7 z-20 w-64 rounded-xl border border-stone-200 bg-white p-1 shadow-lg">
          {ROLES.map((r) => (
            <button
              key={r}
              onClick={() => {
                setMenu(false);
                run(() => setRole(itemId, r));
              }}
              className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-stone-50"
            >
              <span>{ROLE_INFO[r].icon}</span>
              <span>
                <span className="text-stone-800">{ROLE_INFO[r].label}</span>{" "}
                <span className="text-stone-400">{ROLE_INFO[r].ko}</span>
                <span className="block text-[11px] text-stone-400">{ROLE_INFO[r].hint}</span>
              </span>
            </button>
          ))}
        </div>
      )}

      {mine.map((l) => (
        <span key={l.id} className="rounded-full bg-stone-100 px-2 py-0.5 text-stone-600">
          {l.label === "supports" ? "Supports" : "Used for"} → {l.to?.title ?? "idea"}
          <button onClick={() => run(() => unlink(l.id))} className="ml-1 text-stone-300 hover:text-red-600" aria-label="Remove link">
            ×
          </button>
        </span>
      ))}

      {canLink && (
        <button
          onClick={async () => setPicker(picker ? null : await listIdeas(itemId))}
          className="rounded-full px-2 py-0.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
        >
          + {linkWord} →
        </button>
      )}

      {picker && (
        <div className="absolute left-0 top-7 z-20 max-h-72 w-72 overflow-y-auto rounded-xl border border-stone-200 bg-white p-1 shadow-lg">
          <p className="px-2 py-1 text-[11px] text-stone-400">{linkWord} which idea?</p>
          {picker.length === 0 && <p className="px-2 py-1 text-stone-500">No ideas or models yet.</p>}
          {picker.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                setPicker(null);
                run(() => linkToIdea(itemId, p.id, linkLabelFor(role)));
              }}
              className="block w-full truncate rounded-lg px-2 py-1.5 text-left text-stone-800 hover:bg-stone-50"
            >
              {p.role === "model" ? "🔁" : "💡"} {p.title}
            </button>
          ))}
        </div>
      )}
      {suggested.length > 0 && (
        <div className="mt-1 flex w-full flex-col gap-1">
          {suggested.map((l) => (
            <span key={l.id} className="flex flex-wrap items-center gap-1.5 rounded-lg bg-violet-50 px-2 py-1 text-violet-900">
              <span className="text-[11px] text-violet-500">AI: {l.label} →</span>
              <span className="font-medium">{l.to?.title ?? "another save"}</span>
              {l.reason && <span className="text-violet-700/80">· {l.reason}</span>}
              <button onClick={() => run(() => acceptLink(l.id))} className="ml-auto text-emerald-700 hover:underline">
                ✓ Keep
              </button>
              <button onClick={() => run(() => dismissLink(l.id))} className="text-stone-400 hover:text-red-600">
                ✕
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
