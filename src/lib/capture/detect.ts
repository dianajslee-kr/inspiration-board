// Works out what kind of capture this is from the text, link and files.

export type SourcePlatform =
  | "instagram" | "threads" | "kakaotalk" | "line" | "notion" | "email" | "web" | "other";
export type SourceType = "note" | "journal" | "social" | "article" | "image" | "my_idea" | "other";

const URL_RE = /https?:\/\/[^\s<>"']+/i;

export function firstUrl(text: string): string | null {
  const m = text.match(URL_RE);
  return m ? m[0].replace(/[),.]+$/, "") : null;
}

export function platformOf(url: string | null): SourcePlatform | null {
  if (!url) return null;
  let host = "";
  try {
    host = new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
  if (host.endsWith("instagram.com")) return "instagram";
  if (host.endsWith("threads.net") || host.endsWith("threads.com")) return "threads";
  if (host.endsWith("notion.so") || host.endsWith("notion.site")) return "notion";
  if (host.endsWith("line.me")) return "line";
  if (host.endsWith("kakao.com")) return "kakaotalk";
  return "web";
}

export function detectCapture(text: string, fileCount: number) {
  const trimmed = text.trim();
  const url = firstUrl(trimmed);
  const platform = platformOf(url);
  const onlyLink = !!url && trimmed === url;

  let sourceType: SourceType = "note";
  if (!trimmed && fileCount > 0) sourceType = "image";
  else if (platform === "instagram" || platform === "threads") sourceType = "social";
  else if (onlyLink) sourceType = "article";

  return {
    raw_content: trimmed || null,
    source_url: url,
    source_platform: platform,
    source_type: sourceType,
  };
}

/** Instagram / Threads URL → embeddable iframe URL (public posts only). */
export function embedUrl(url: string | null): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");
    if (host.endsWith("instagram.com")) {
      const m = u.pathname.match(/^\/(?:[^/]+\/)?(p|reel|tv)\/([^/]+)/);
      return m ? `https://www.instagram.com/${m[1]}/${m[2]}/embed` : null;
    }
    if (host.endsWith("threads.net") || host.endsWith("threads.com")) {
      const m = u.pathname.match(/^\/(@[^/]+)\/post\/([^/]+)/);
      return m ? `https://www.threads.com/${m[1]}/post/${m[2]}/embed` : null;
    }
  } catch {
    return null;
  }
  return null;
}
