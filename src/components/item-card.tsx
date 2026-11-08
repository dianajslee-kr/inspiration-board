"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { embedUrl } from "@/lib/capture/detect";
import { retagItem } from "@/app/actions";
import { TagChips, type TagView, type CatalogTag } from "./tag-chips";
import { setArchived } from "@/app/tag-actions";
import { WhyPrompt } from "./why-prompt";
import { RoleBar, type LinkOut } from "./role-bar";
import { DEVELOP_ROLES, type Role } from "@/lib/roles";

export type ItemView = {
  id: string;
  created_at: string;
  raw_content: string | null;
  source_url: string | null;
  source_type: string;
  source_platform: string | null;
  preview: { title?: string; description?: string; image?: string; site?: string } | null;
  title: string | null;
  summary: string | null;
  ai_status: string;
  ai_error: string | null;
  why_question: string | null;
  why_answer: string | null;
  why_polished?: string | null;
  why_answered_at: string | null;
  tags: TagView[];
  themes: { id: string; name: string }[];
  canvas_x?: number | null;
  canvas_y?: number | null;
  pinned_by_user?: boolean;
  role?: Role | null;
  role_confidence?: number | null;
  role_confirmed?: boolean;
  links_out?: LinkOut[];
  attachments: { id: string; storage_path: string; mime_type: string | null; kind: string; url: string | null }[];
};

const PLATFORM_LABEL: Record<string, string> = {
  instagram: "Instagram",
  threads: "Threads",
  notion: "Notion",
  kakaotalk: "KakaoTalk",
  line: "LINE",
  email: "Email",
  web: "Web",
};

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function ItemCard({ item, catalog, archived = false }: { item: ItemView; catalog: CatalogTag[]; archived?: boolean }) {
  const router = useRouter();
  const [showEmbed, setShowEmbed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [tagging, setTagging] = useState(false);
  const [askWhy, setAskWhy] = useState(false);
  const [showWhy, setShowWhy] = useState(false);

  async function retag() {
    setTagging(true);
    await retagItem(item.id);
    setTagging(false);
    router.refresh();
  }
  const embed = embedUrl(item.source_url);
  const textWithoutLink =
    item.raw_content && item.source_url ? item.raw_content.replace(item.source_url, "").trim() : item.raw_content;
  const date = new Date(item.created_at).toLocaleString("ko-KR", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  async function remove() {
    if (!confirm("Delete this item and its images? This can't be undone.")) return;
    setBusy(true);
    const supabase = createClient();
    const paths = item.attachments.map((a) => a.storage_path);
    if (paths.length) await supabase.storage.from("captures").remove(paths);
    await supabase.from("items").delete().eq("id", item.id);
    router.refresh();
  }

  return (
    <article id={item.id} className={`group relative scroll-mt-4 rounded-2xl border border-stone-200 bg-white p-4 ${busy ? "opacity-50" : ""}`}>
      <div className="mb-2 flex items-center gap-2 text-xs text-stone-400">
        {item.source_platform && (
          <span className="rounded-full bg-stone-100 px-2 py-0.5 text-stone-600">
            {PLATFORM_LABEL[item.source_platform] ?? item.source_platform}
          </span>
        )}
        <span>{date}</span>
        {(tagging || item.ai_status === "pending") && <span className="text-stone-400">· tagging…</span>}
        {!tagging && item.ai_status === "failed" && (
          <button onClick={retag} className="text-amber-700 hover:underline" title={item.ai_error ?? ""}>
            · tagging failed, retry
          </button>
        )}
        {!tagging && item.ai_status === "done" && (
          <button onClick={retag} className="text-stone-300 hover:text-stone-600">· re-tag</button>
        )}
        {item.why_answer ? (
          <button
            onClick={() => setShowWhy((v) => !v)}
            className="ml-auto rounded-full bg-stone-100 px-2 py-0.5 text-stone-600 hover:bg-stone-200"
          >
            Why
          </button>
        ) : (
          item.ai_status === "done" && (
            <button
              onClick={() => setAskWhy((v) => !v)}
              className="ml-auto rounded-full bg-amber-100 px-2 py-0.5 text-amber-800 hover:bg-amber-200"
            >
              why?
            </button>
          )
        )}
        {!archived && DEVELOP_ROLES.includes(item.role ?? null) && (
          <Link href={`/develop/${item.id}`} className="font-medium text-stone-500 hover:text-stone-900">
            Develop →
          </Link>
        )}
        <button
          onClick={async () => {
            setBusy(true);
            await setArchived(item.id, !archived);
            router.refresh();
          }}
          className="text-stone-300 hover:text-stone-700"
        >
          {archived ? "Restore" : "Archive"}
        </button>
        <button
          onClick={remove}
          className={`${item.why_answer || item.ai_status === "done" ? "" : "ml-auto"} text-stone-300 hover:text-red-600`}
          aria-label="Delete item"
          title="Delete forever"
        >
          Delete
        </button>
      </div>

      {item.why_answer && (
        <div
          className={`absolute right-3 top-10 z-10 w-72 rounded-xl border border-stone-200 bg-white p-3 text-sm shadow-lg ${
            showWhy ? "block" : "hidden md:group-hover:block"
          }`}
        >
          <p className="text-xs text-stone-400">Why I saved it · {date}</p>
          <p className="mt-1 whitespace-pre-wrap text-stone-800">{item.why_polished || item.why_answer}</p>
          {item.why_polished && item.why_polished !== item.why_answer && (
            <details className="mt-1 text-xs text-stone-400">
              <summary className="cursor-pointer">Your original words</summary>
              <p className="mt-1 whitespace-pre-wrap text-stone-500">{item.why_answer}</p>
            </details>
          )}
          {(item.themes?.length ?? 0) > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {(item.themes ?? []).map((t) => (
                <span key={t.id} className="rounded-full bg-violet-50 px-2 py-0.5 text-xs text-violet-800">
                  {t.name}
                </span>
              ))}
            </div>
          )}
          {item.source_url && <p className="mt-2 truncate text-xs text-stone-400">{hostOf(item.source_url)}</p>}
        </div>
      )}

      {askWhy && !item.why_answer && (
        <div className="mb-2">
          <WhyPrompt
            compact
            itemId={item.id}
            question={item.why_question}
            onDone={(answered) => {
              setAskWhy(false);
              if (answered) router.refresh();
            }}
          />
        </div>
      )}

      {item.title && <h3 className="font-medium text-stone-900">{item.title}</h3>}
      {item.why_answer && (
        <p className="mt-1 rounded-lg bg-amber-50 px-2.5 py-1.5 text-sm text-amber-950">
          <span className="mr-1 text-xs text-amber-700">Why ·</span>
          {item.why_polished || item.why_answer}
        </p>
      )}
      {item.summary && <p className="mb-1 mt-1 text-sm text-stone-500">{item.summary}</p>}
      {item.ai_status !== "pending" && (
        <div className="mt-2">
          <RoleBar itemId={item.id} role={item.role ?? null} confirmed={!!item.role_confirmed} links={item.links_out ?? []} />
        </div>
      )}
      {((item.tags?.length ?? 0) > 0 || item.ai_status !== "pending") && (
        <TagChips itemId={item.id} tags={item.tags ?? []} catalog={catalog} />
      )}
      {textWithoutLink && <p className="whitespace-pre-wrap text-[15px] text-stone-800">{textWithoutLink}</p>}

      {item.source_url && (
        <div className="mt-2 overflow-hidden rounded-xl border border-stone-200">
          <a href={item.source_url} target="_blank" rel="noreferrer" className="flex gap-3 p-3 hover:bg-stone-50">
            {item.preview?.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.preview.image} alt="" className="h-16 w-16 shrink-0 rounded-lg object-cover" referrerPolicy="no-referrer" />
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-stone-800">
                {item.preview?.title ?? hostOf(item.source_url)}
              </p>
              {item.preview?.description && (
                <p className="line-clamp-2 text-xs text-stone-500">{item.preview.description}</p>
              )}
              {!item.preview && <p className="truncate text-xs text-stone-400">{item.source_url}</p>}
            </div>
          </a>
          {embed && (
            <div className="border-t border-stone-200">
              <button
                onClick={() => setShowEmbed((v) => !v)}
                className="w-full px-3 py-2 text-left text-xs text-stone-500 hover:bg-stone-50"
              >
                {showEmbed ? "Hide post" : "Show post"}
              </button>
              {showEmbed && (
                <iframe src={embed} className="h-[560px] w-full border-0" loading="lazy" title="Embedded post" />
              )}
            </div>
          )}
        </div>
      )}

      {item.attachments.length > 0 && (
        <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
          {item.attachments.map((a) =>
            a.kind === "pdf" ? (
              <a
                key={a.id}
                href={a.url ?? "#"}
                target="_blank"
                rel="noreferrer"
                className="flex h-28 w-24 shrink-0 items-center justify-center rounded-lg border border-stone-200 bg-stone-50 text-xs text-stone-500"
              >
                PDF
              </a>
            ) : (
              <a key={a.id} href={a.url ?? "#"} target="_blank" rel="noreferrer" className="shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={a.url ?? ""} alt="" className="h-28 w-auto max-w-[200px] rounded-lg border border-stone-200 object-cover" />
              </a>
            ),
          )}
        </div>
      )}

      {item.source_url && !item.preview && item.attachments.length === 0 && !textWithoutLink && (
        <p className="mt-2 text-xs text-amber-700">Add a screenshot for better tagging</p>
      )}
    </article>
  );
}
