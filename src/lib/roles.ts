// ROLE = what you'll DO with a post (Type = what it IS).
// Decision record: docs/decisions/2026-11-09-sort-by-role.md
export const ROLES = ["idea", "model", "evidence", "reference", "blueprint"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_INFO: Record<Role, { label: string; ko: string; icon: string; hint: string; bg: string; text: string }> = {
  idea: { label: "My idea", ko: "내 아이디어", icon: "💡", hint: "Your own thought. Develop it.", bg: "#fef3c7", text: "#92400e" },
  model: { label: "Business model", ko: "비즈니스 모델", icon: "🔁", hint: "Proven elsewhere. Adapt it.", bg: "#ede9fe", text: "#5b21b6" },
  evidence: { label: "Evidence", ko: "근거·문제 신호", icon: "📌", hint: "Proof a pain or demand is real. Attach it to an idea.", bg: "#ffe4e6", text: "#9f1239" },
  reference: { label: "Reference", ko: "레퍼런스", icon: "🎨", hint: "Design / UX to look at later. Lives in the Library.", bg: "#e0f2fe", text: "#075985" },
  blueprint: { label: "Blueprint", ko: "운영 블루프린트", icon: "🧩", hint: "How to build or run something. Lives in Playbooks.", bg: "#dcfce7", text: "#166534" },
};

/** Roles that get a Develop page. */
export const DEVELOP_ROLES: (Role | null)[] = ["idea", "model", "evidence", null];

/** Below this, an AI-picked role shows up in "Needs sorting". */
export const SURE_ENOUGH = 0.6;

export function needsSorting(i: { role?: string | null; role_confidence?: number | null; role_confirmed?: boolean }) {
  if (i.role_confirmed) return false;
  return !i.role || (i.role_confidence ?? 0) < SURE_ENOUGH;
}

/** Link label when attaching a post to an idea. */
export function linkLabelFor(role: string | null | undefined) {
  return role === "evidence" ? "supports" : "used_for";
}
