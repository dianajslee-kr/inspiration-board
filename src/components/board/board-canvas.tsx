"use client";

// THE BOARD: a Mural-style canvas.
//  - Sticky notes, colored by Type, sit inside theme groups ("Unsorted" for the rest).
//  - Drag a note into another group → its theme changes (your choice, saved as confirmed).
//  - Drag from a note's dot to another note → draws a link. Click a link to change its meaning.
//  - Double-click empty space → write your own idea there.
//  - Click a note → details panel. "Table" at the bottom → same items as a list.
import "@xyflow/react/dist/style.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Background,
  ConnectionMode,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import { createClient } from "@/lib/supabase/client";
import { afterCapture } from "@/app/actions";
import { ItemCard, type ItemView } from "@/components/item-card";
import { ROLE_INFO } from "@/lib/roles";
import { themeToIdea } from "@/app/board/actions";
import type { CatalogTag } from "@/components/tag-chips";
import { AutoRefresh } from "@/components/auto-refresh";

export type ThemeRow = { id: string; name: string; canvas_x: number | null; canvas_y: number | null; color: string | null };
export type LinkRow = {
  id: string;
  from_item_id: string;
  to_item_id: string;
  label: string;
  origin: string;
  confirmed?: boolean;
  reason?: string | null;
};

const NOTE_W = 200;
const NOTE_H = 132;
const GAP = 16;
const PAD = 20;
const HEADER = 44;
const COLS = 3;
const GROUP_W = PAD * 2 + COLS * NOTE_W + (COLS - 1) * GAP;
const UNSORTED = "group-unsorted";
const LABELS = ["related", "supports", "causes", "contradicts"] as const;

type NoteData = { item: ItemView; typeColor: string; typeName: string };
type GroupData = { label: string; themeId: string | null; count: number };
type NoteNode = Node<NoteData, "note">;
type GroupNode = Node<GroupData, "group">;
type AnyNode = NoteNode | GroupNode;

// ---------- node looks ----------
function NoteCard({ data, selected }: NodeProps<NoteNode>) {
  const { item } = data;
  const thumb = item.attachments.find((a) => a.kind !== "pdf" && a.url)?.url ?? item.preview?.image;
  const title =
    item.title || item.raw_content?.slice(0, 80) || item.preview?.title || (item.source_url ?? "Untitled");
  const why = item.why_polished || item.why_answer;
  return (
    <div
      className={`flex h-full w-full flex-col overflow-hidden rounded-md shadow-sm ring-1 ${
        selected ? "ring-2 ring-stone-900" : "ring-black/10"
      }`}
      style={{ background: data.typeColor }}
      title={data.typeName}
    >
      {["top", "right", "bottom", "left"].map((side) => (
        <Handle
          key={side}
          id={side}
          type="source"
          position={side as Position}
          className="!h-2 !w-2 !border-white !bg-stone-500"
        />
      ))}
      <div className="flex min-h-0 flex-1 gap-2 p-2.5">
        <div className="min-w-0 flex-1">
          <p className="line-clamp-3 text-[13px] font-medium leading-snug text-stone-900">{title}</p>
          {why && <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-stone-700">“{why}”</p>}
        </div>
        {thumb && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={thumb} alt="" referrerPolicy="no-referrer" className="h-12 w-12 shrink-0 rounded object-cover" />
        )}
      </div>
      <div className="flex items-center justify-between px-2.5 pb-1.5 text-[10px] text-stone-600">
        <span>
          {item.role ? `${ROLE_INFO[item.role].icon} ` : ""}
          {data.typeName}
        </span>
        {item.ai_status === "pending" && <span>tagging…</span>}
      </div>
    </div>
  );
}

function GroupBox({ data }: NodeProps<GroupNode>) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <div className="h-full w-full rounded-2xl border border-dashed border-stone-300 bg-white/60">
      <div className="flex items-center gap-2 px-4 pt-3 text-sm">
        <span
          className={`font-semibold ${data.themeId ? "text-violet-900" : "text-stone-500"}`}
          title={data.themeId ? "Double-click to rename" : ""}
        >
          {data.label}
        </span>
        <span className="text-xs text-stone-400">{data.count}</span>
        {data.themeId && data.count > 0 && (
          <button
            className="nodrag ml-auto rounded-full px-2 py-0.5 text-xs text-violet-700 hover:bg-violet-100"
            title="Make this whole theme one idea and open it in Develop"
            disabled={busy}
            onClick={async () => {
              if (!confirm(`Turn "${data.label}" (${data.count} notes) into one idea to develop?`)) return;
              setBusy(true);
              const r = await themeToIdea(data.themeId!);
              setBusy(false);
              if (r.ok) router.push(`/develop/${r.id}`);
              else alert(r.error);
            }}
          >
            {busy ? "Creating…" : "→ Develop as one idea"}
          </button>
        )}
      </div>
    </div>
  );
}

const nodeTypes = { note: NoteCard, group: GroupBox };

// ---------- layout: data → nodes ----------
function groupHeight(rows: number) {
  return HEADER + PAD + Math.max(1, rows) * (NOTE_H + GAP) - GAP + PAD;
}

function readLocal(key: string) {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as { x: number; y: number }) : null;
  } catch {
    return null;
  }
}

function buildNodes(items: ItemView[], themes: ThemeRow[], catalog: CatalogTag[]): AnyNode[] {
  const typeOf = (i: ItemView) => i.tags.find((t) => t.kind === "type");
  const fallbackColor = "#e7e5e4";
  const themeIds = new Set(themes.map((t) => t.id));
  const members = new Map<string, ItemView[]>([[UNSORTED, []]]);
  themes.forEach((t) => members.set(t.id, []));
  for (const item of items) {
    const th = item.themes.find((t) => themeIds.has(t.id));
    members.get(th ? th.id : UNSORTED)!.push(item);
  }

  const groups: { id: string; label: string; themeId: string | null; saved: { x: number; y: number } | null }[] = [
    { id: UNSORTED, label: "Unsorted", themeId: null, saved: readLocal("board.unsorted") },
    ...themes.map((t) => ({
      id: t.id,
      label: t.name,
      themeId: t.id,
      saved: t.canvas_x != null && t.canvas_y != null ? { x: t.canvas_x, y: t.canvas_y } : null,
    })),
  ];

  const nodes: AnyNode[] = [];
  const notes: NoteNode[] = [];
  // Phones: one column of groups. Wider screens: two.
  const colHeights = typeof window !== "undefined" && window.innerWidth < 768 ? [0] : [0, 0];
  for (const g of groups) {
    const list = members.get(g.id) ?? [];
    if (g.id === UNSORTED && list.length === 0 && themes.length > 0) continue;
    let maxX = GROUP_W;
    let maxY = groupHeight(Math.ceil(list.length / COLS));
    list.forEach((item, i) => {
      const pinned = item.pinned_by_user && item.canvas_x != null && item.canvas_y != null;
      const pos = pinned
        ? { x: item.canvas_x as number, y: item.canvas_y as number }
        : { x: PAD + (i % COLS) * (NOTE_W + GAP), y: HEADER + PAD + Math.floor(i / COLS) * (NOTE_H + GAP) };
      maxX = Math.max(maxX, pos.x + NOTE_W + PAD);
      maxY = Math.max(maxY, pos.y + NOTE_H + PAD);
      const type = typeOf(item);
      notes.push({
        id: item.id,
        type: "note",
        parentId: g.id,
        position: pos,
        data: { item, typeColor: type?.color ?? fallbackColor, typeName: type?.name_en ?? "Not tagged yet" },
        style: { width: NOTE_W, height: NOTE_H },
      });
    });
    // Default spot: two columns of groups, stacked.
    const col = colHeights.length > 1 && colHeights[1] < colHeights[0] ? 1 : 0;
    const position = g.saved ?? { x: col * (GROUP_W + 80), y: colHeights[col] };
    if (!g.saved) colHeights[col] += maxY + 60;
    nodes.push({
      id: g.id,
      type: "group",
      position,
      data: { label: g.label, themeId: g.themeId, count: list.length },
      style: { width: maxX, height: maxY },
      zIndex: -1,
      dragHandle: undefined,
    });
  }
  void catalog;
  return [...nodes, ...notes]; // groups first so notes can sit inside them
}

const edgeStyle = (label: string) => {
  switch (label) {
    case "supports":
      return { stroke: "#16a34a" };
    case "contradicts":
      return { stroke: "#dc2626", strokeDasharray: "6 4" };
    case "causes":
      return { stroke: "#1c1917" };
    case "used_for":
      return { stroke: "#0284c7", strokeDasharray: "2 4" };
    default:
      return { stroke: "#a8a29e" };
  }
};

// AI-suggested links are dotted with "?" until accepted (click). Delete = dismiss (never suggested again).
const isSuggestion = (l: LinkRow) => l.origin === "ai" && l.confirmed === false;

function buildEdges(links: LinkRow[]): Edge[] {
  return links.map((l) => ({
    id: l.id,
    source: l.from_item_id,
    target: l.to_item_id,
    label: `${l.label === "used_for" ? "used for" : l.label}${isSuggestion(l) ? " ?" : ""}`,
    data: { label: l.label, suggestion: isSuggestion(l), reason: l.reason ?? null },
    type: "smoothstep",
    style: { ...edgeStyle(l.label), strokeWidth: 1.75, ...(isSuggestion(l) ? { strokeDasharray: "3 5", opacity: 0.7 } : {}) },
    labelStyle: { fontSize: 11, fill: "#57534e" },
    labelBgStyle: { fill: "#fafaf9" },
    markerEnd: l.label === "causes" || l.label === "supports" || l.label === "used_for" ? { type: MarkerType.ArrowClosed } : undefined,
  }));
}

// ---------- the canvas ----------
function Canvas(props: {
  items: ItemView[];
  catalog: CatalogTag[];
  themes: ThemeRow[];
  links: LinkRow[];
  pending: boolean;
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const flow = useReactFlow<AnyNode, Edge>();
  const [nodes, setNodes, onNodesChange] = useNodesState<AnyNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [tableOpen, setTableOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const fitted = useRef(false);
  useEffect(() => {
    setNodes(buildNodes(props.items, props.themes, props.catalog));
    setEdges(buildEdges(props.links));
    // Zoom to show everything once, after the first notes are placed.
    if (!fitted.current && props.items.length) {
      fitted.current = true;
      setTimeout(() => flow.fitView({ padding: 0.12, maxZoom: 1, duration: 300 }), 80);
    }
  }, [props.items, props.themes, props.links, props.catalog, setNodes, setEdges, flow]);

  const refresh = useCallback(() => router.refresh(), [router]);

  // Which group contains this point (flow coordinates)?
  const groupAt = useCallback(
    (x: number, y: number) =>
      flow
        .getNodes()
        .filter((n) => n.type === "group")
        .find((g) => {
          const w = Number(g.style?.width ?? 0);
          const h = Number(g.style?.height ?? 0);
          return x >= g.position.x && x <= g.position.x + w && y >= g.position.y && y <= g.position.y + h;
        }) as GroupNode | undefined,
    [flow],
  );

  const setTheme = useCallback(
    async (itemId: string, themeId: string | null) => {
      await supabase.from("item_themes").delete().eq("item_id", itemId);
      if (themeId)
        await supabase
          .from("item_themes")
          .insert({ item_id: itemId, theme_id: themeId, origin: "user", confirmed: true });
    },
    [supabase],
  );

  const onNodeDragStop = useCallback(
    async (_: unknown, node: AnyNode) => {
      if (node.type === "group") {
        const g = node as GroupNode;
        if (g.data.themeId)
          await supabase.from("themes").update({ canvas_x: node.position.x, canvas_y: node.position.y }).eq("id", g.data.themeId);
        else localStorage.setItem("board.unsorted", JSON.stringify(node.position));
        return;
      }
      const abs = flow.getInternalNode(node.id)?.internals.positionAbsolute ?? node.position;
      const target = groupAt(abs.x + NOTE_W / 2, abs.y + NOTE_H / 2);
      const targetId = target?.id ?? UNSORTED;
      let rel = node.position;
      if (targetId !== node.parentId) {
        const tg = target ?? (flow.getNode(UNSORTED) as GroupNode | undefined);
        rel = tg ? { x: abs.x - tg.position.x, y: abs.y - tg.position.y } : abs;
        setBusy("Moving…");
        await setTheme(node.id, target?.data.themeId ?? null);
      }
      await supabase
        .from("items")
        .update({ canvas_x: Math.round(rel.x), canvas_y: Math.round(rel.y), pinned_by_user: true })
        .eq("id", node.id);
      setBusy(null);
      if (targetId !== node.parentId) refresh();
    },
    [flow, groupAt, setTheme, supabase, refresh],
  );

  const onConnect = useCallback(
    async (c: Connection) => {
      if (!c.source || !c.target || c.source === c.target) return;
      const { data } = await supabase
        .from("links")
        .insert({ from_item_id: c.source, to_item_id: c.target, label: "related", origin: "user" })
        .select("id, from_item_id, to_item_id, label, origin")
        .single();
      if (data) setEdges((es) => [...es, ...buildEdges([data as LinkRow])]);
    },
    [supabase, setEdges],
  );

  const onEdgeClick = useCallback(
    async (_: unknown, edge: Edge) => {
      const d = (edge.data ?? {}) as { label?: string; suggestion?: boolean; reason?: string | null };
      const current = d.label ?? String(edge.label);
      if (d.suggestion) {
        // Accept the AI's suggestion as it is.
        const ok = confirm(`Keep this suggested link?\n\n${d.reason ?? ""}\n\nOK = keep it · Cancel = leave it for now (select + Delete to dismiss)`);
        if (!ok) return;
        await supabase.from("links").update({ confirmed: true }).eq("id", edge.id);
        setEdges((es) =>
          es.map((e) =>
            e.id === edge.id
              ? buildEdges([{ id: e.id, from_item_id: e.source, to_item_id: e.target, label: current, origin: "ai", confirmed: true }])[0]
              : e,
          ),
        );
        return;
      }
      if (current === "used_for") return; // reference → idea links keep their meaning
      const next = LABELS[(LABELS.indexOf(current as (typeof LABELS)[number]) + 1) % LABELS.length];
      await supabase.from("links").update({ label: next }).eq("id", edge.id);
      setEdges((es) =>
        es.map((e) =>
          e.id === edge.id
            ? buildEdges([{ id: e.id, from_item_id: e.source, to_item_id: e.target, label: next, origin: "user", confirmed: true }])[0]
            : e,
        ),
      );
    },
    [supabase, setEdges],
  );

  const onEdgesDelete = useCallback(
    async (deleted: Edge[]) => {
      const dismiss = deleted.filter((e) => (e.data as { suggestion?: boolean } | undefined)?.suggestion).map((e) => e.id);
      const remove = deleted.filter((e) => !dismiss.includes(e.id)).map((e) => e.id);
      if (dismiss.length) await supabase.from("links").update({ dismissed: true }).in("id", dismiss);
      if (remove.length) await supabase.from("links").delete().in("id", remove);
    },
    [supabase],
  );

  const onNodeDoubleClick = useCallback(
    async (_: unknown, node: AnyNode) => {
      if (node.type !== "group") return;
      const g = node as GroupNode;
      if (!g.data.themeId) return;
      const name = prompt("Rename this theme", g.data.label)?.trim();
      if (!name || name === g.data.label) return;
      await supabase.from("themes").update({ name, origin: "user" }).eq("id", g.data.themeId);
      refresh();
    },
    [supabase, refresh],
  );

  // Double-click empty space → your own idea, placed right there.
  const onPaneDoubleClick = useCallback(
    async (e: React.MouseEvent) => {
      const el = e.target as HTMLElement;
      if (!el.classList.contains("react-flow__pane") && !el.closest(".react-flow__node-group")) return;
      if (el.closest(".react-flow__node-note")) return;
      const text = prompt("Your idea · 아이디어")?.trim();
      if (!text) return;
      const p = flow.screenToFlowPosition({ x: e.clientX, y: e.clientY });
      const g = groupAt(p.x, p.y);
      setBusy("Adding…");
      const { data: item } = await supabase
        .from("items")
        .insert({
          raw_content: text,
          source_type: "my_idea",
          ...(g ? { canvas_x: Math.round(p.x - g.position.x - NOTE_W / 2), canvas_y: Math.round(p.y - g.position.y - 20), pinned_by_user: true } : {}),
        })
        .select("id")
        .single();
      if (item && g?.data.themeId) await setTheme(item.id, g.data.themeId);
      setBusy(null);
      refresh();
      if (item) afterCapture(item.id).then(refresh).catch(() => {});
    },
    [flow, groupAt, supabase, setTheme, refresh],
  );

  const newTheme = useCallback(async () => {
    const name = prompt("New theme name (why it matters to you)")?.trim();
    if (!name) return;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const center = flow.screenToFlowPosition({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
    await supabase
      .from("themes")
      .insert({ user_id: user?.id, name, origin: "user", canvas_x: Math.round(center.x - GROUP_W / 2), canvas_y: Math.round(center.y - 100) });
    refresh();
  }, [supabase, flow, refresh]);

  const selectedItem = props.items.find((i) => i.id === selected) ?? null;

  const focusItem = (id: string) => {
    setSelected(id);
    const n = flow.getInternalNode(id);
    if (n) flow.setCenter(n.internals.positionAbsolute.x + NOTE_W / 2, n.internals.positionAbsolute.y + NOTE_H / 2, { zoom: 1, duration: 400 });
  };

  return (
    <div className="relative flex h-full flex-col">
      <AutoRefresh active={props.pending} />
      <div className="relative min-h-0 flex-1" onDoubleClick={onPaneDoubleClick}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeDragStop={onNodeDragStop}
          onConnect={onConnect}
          onEdgeClick={onEdgeClick}
          onEdgesDelete={onEdgesDelete}
          onNodeClick={(_, n) => n.type === "note" && setSelected(n.id)}
          onNodeDoubleClick={onNodeDoubleClick}
          onPaneClick={() => setSelected(null)}
          connectionMode={ConnectionMode.Loose}
          zoomOnDoubleClick={false}
          fitView
          fitViewOptions={{ padding: 0.15, maxZoom: 1 }}
          minZoom={0.2}
          proOptions={{ hideAttribution: true }}
        >
          <Background gap={24} color="#e7e5e4" />
          <Controls showInteractive={false} position="bottom-right" />
        </ReactFlow>

        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-2">
          <button
            onClick={newTheme}
            className="pointer-events-auto rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-medium text-white shadow"
          >
            + Theme
          </button>
          <span className="rounded-lg bg-white/90 px-2 py-1 text-[11px] text-stone-500 shadow-sm">
            Double-click empty space to add an idea · drag a dot to link notes · click a link to change it
          </span>
          {busy && <span className="rounded-lg bg-amber-100 px-2 py-1 text-[11px] text-amber-900">{busy}</span>}
        </div>

        {selectedItem && (
          <aside className="absolute inset-x-2 bottom-2 max-h-[70%] overflow-y-auto rounded-2xl shadow-2xl md:inset-x-auto md:bottom-auto md:right-3 md:top-3 md:max-h-[calc(100%-1.5rem)] md:w-[380px]">
            <div className="flex justify-end bg-white px-3 pt-2">
              <button onClick={() => setSelected(null)} className="text-sm text-stone-400 hover:text-stone-900">
                Close ✕
              </button>
            </div>
            <ItemCard item={selectedItem} catalog={props.catalog} />
          </aside>
        )}
      </div>

      {/* Table drawer: same items, as a list */}
      <div className="border-t border-stone-200 bg-white">
        <button
          onClick={() => setTableOpen((v) => !v)}
          className="w-full px-4 py-2 text-left text-xs font-medium text-stone-600 hover:bg-stone-50"
        >
          {tableOpen ? "▼" : "▲"} Table · {props.items.length} items
        </button>
        {tableOpen && (
          <div className="max-h-[40vh] overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-stone-50 text-stone-500">
                <tr>
                  <th className="px-3 py-1.5 font-medium">Title</th>
                  <th className="px-3 py-1.5 font-medium">Type</th>
                  <th className="px-3 py-1.5 font-medium">Theme</th>
                  <th className="hidden px-3 py-1.5 font-medium md:table-cell">Why</th>
                  <th className="px-3 py-1.5 font-medium">Saved</th>
                </tr>
              </thead>
              <tbody>
                {props.items.map((i) => {
                  const type = i.tags.find((t) => t.kind === "type");
                  return (
                    <tr key={i.id} onClick={() => focusItem(i.id)} className="cursor-pointer border-t border-stone-100 hover:bg-stone-50">
                      <td className="max-w-[220px] truncate px-3 py-1.5 text-stone-900">
                        {i.title || i.raw_content?.slice(0, 60) || i.source_url || "Untitled"}
                      </td>
                      <td className="px-3 py-1.5">
                        {type && (
                          <span className="rounded-full px-1.5 py-0.5 text-stone-800" style={{ background: type.color ?? "#eee" }}>
                            {type.name_en}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-1.5 text-violet-800">{i.themes[0]?.name ?? "—"}</td>
                      <td className="hidden max-w-[260px] truncate px-3 py-1.5 text-stone-600 md:table-cell">
                        {i.why_polished || i.why_answer || ""}
                      </td>
                      <td className="whitespace-nowrap px-3 py-1.5 text-stone-400">
                        {new Date(i.created_at).toLocaleDateString("ko-KR", { month: "short", day: "numeric" })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function BoardCanvas(props: {
  items: ItemView[];
  catalog: CatalogTag[];
  themes: ThemeRow[];
  links: LinkRow[];
  pending: boolean;
}) {
  return (
    <ReactFlowProvider>
      <Canvas {...props} />
    </ReactFlowProvider>
  );
}
