// SERVER ONLY. Best-effort: reads a page's public preview (Open Graph tags).
// Instagram often hides this behind a login, so an empty result is normal.

export type LinkPreview = {
  title?: string;
  description?: string;
  image?: string;
  site?: string;
};

export function isSafePublicUrl(raw: string) {
  try {
    const u = new URL(raw);
    if (!["http:", "https:"].includes(u.protocol)) return false;
    const h = u.hostname;
    if (h === "localhost" || h.endsWith(".local") || h.endsWith(".internal")) return false;
    if (/^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.)/.test(h)) return false;
    if (h.includes(":")) return false; // raw IPv6
    return true;
  } catch {
    return false;
  }
}

function meta(html: string, key: string) {
  const re = new RegExp(
    `<meta[^>]+(?:property|name)=["']${key}["'][^>]*content=["']([^"']*)["']|<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${key}["']`,
    "i",
  );
  const m = html.match(re);
  const v = m?.[1] ?? m?.[2];
  return v ? decode(v).trim() : undefined;
}

function decode(s: string) {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => safeChar(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => safeChar(parseInt(d, 10)))
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function safeChar(code: number) {
  try {
    return String.fromCodePoint(code);
  } catch {
    return "";
  }
}

/** Fixes previews saved before numeric codes (e.g. &#xc758;) were decoded. */
export function decodePreviewText(s: string) {
  return decode(s);
}

export async function fetchLinkPreview(url: string): Promise<LinkPreview | null> {
  if (!isSafePublicUrl(url)) return null;
  try {
    const res = await fetch(url, {
      redirect: "follow",
      signal: AbortSignal.timeout(6000),
      headers: {
        "user-agent": "Mozilla/5.0 (compatible; InspirationBoard/1.0; link preview)",
        "accept-language": "ko,en;q=0.8",
      },
    });
    if (!res.ok || !(res.headers.get("content-type") || "").includes("html")) return null;
    const html = (await res.text()).slice(0, 300_000);
    const preview: LinkPreview = {
      title: meta(html, "og:title") ?? html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.trim(),
      description: meta(html, "og:description") ?? meta(html, "description"),
      image: meta(html, "og:image"),
      site: meta(html, "og:site_name"),
    };
    const empty = !preview.title && !preview.description && !preview.image;
    return empty ? null : preview;
  } catch {
    return null;
  }
}
