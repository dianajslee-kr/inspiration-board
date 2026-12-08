// Save to Board — background worker.
//  1) Toolbar button / ⌥⇧Z: opens the Board's save window with this page + selected text (signed-in session).
//  2) Dog buddy (content.js): saves dropped pictures/links straight to the Board with your capture key
//     (set in Options), then gets keyword bubbles. The key lives only in this browser's extension storage.
const BOARD = "https://inspiration-board-one.vercel.app";

chrome.action.onClicked.addListener(async (tab) => {
  let selected = "";
  try {
    const [res] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => String(getSelection()).slice(0, 1500) });
    selected = res?.result ?? "";
  } catch {}
  const url = tab.url && /^https?:/.test(tab.url) ? tab.url : "";
  chrome.windows.create({ url: `${BOARD}/capture?url=${encodeURIComponent(url)}&text=${encodeURIComponent(selected)}`, type: "popup", width: 560, height: 680 });
});

// Right-click any image → "Save image to Board" (for images you can't drag).
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({ id: "saveImage", title: "Save image to Board", contexts: ["image"] });
});
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== "saveImage" || !tab?.id) return;
  const tell = (msg) => chrome.tabs.sendMessage(tab.id, msg).catch(() => {});
  tell({ type: "busy" });
  const r = await save({ imageUrl: info.srcUrl, link: info.linkUrl || "", pageUrl: info.pageUrl || tab.url, title: tab.title });
  tell(r.ok ? { type: "savedElsewhere", id: r.id, thumb: info.srcUrl, title: tab.title } : r.needKey ? { type: "needKey" } : { type: "failed", error: r.error });
});

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  handle(msg).then(reply, (e) => reply({ ok: false, error: String(e?.message || e) }));
  return true; // answer asynchronously
});

const settings = () => chrome.storage.local.get({ key: "", collection: "" });

async function handle(msg) {
  if (msg.type === "save") return save(msg);
  if (msg.type === "keywords") return api("/api/keywords", { id: msg.id, exclude: msg.exclude || [] });
  if (msg.type === "saveKeywords") return api("/api/keywords", { id: msg.id, save: msg.words || [] });
  if (msg.type === "openOptions") { chrome.runtime.openOptionsPage(); return { ok: true }; }
  return { ok: false, error: "Unknown request" };
}

async function api(path, body) {
  const { key } = await settings();
  if (!key) return { ok: false, needKey: true };
  const r = await fetch(BOARD + path, { method: "POST", headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401) return { ok: false, needKey: true };
  return r.ok ? { ok: true, ...j } : { ok: false, error: j.error || "Error " + r.status };
}

// Shrink to max 1600px JPEG so uploads stay well under the server's 4.5 MB limit.
async function toJpeg(blob) {
  const bmp = await createImageBitmap(blob);
  const s = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = new OffscreenCanvas(Math.max(1, Math.round(bmp.width * s)), Math.max(1, Math.round(bmp.height * s)));
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  return c.convertToBlob({ type: "image/jpeg", quality: 0.82 });
}

async function save(m) {
  const { key, collection } = await settings();
  if (!key) return { ok: false, needKey: true };
  const form = new FormData();
  form.append("source", "buddy");
  if (collection) form.append("collection", collection);
  const link = m.link || m.pageUrl || "";
  if (link) form.append("url", link);
  form.append("text", (m.text || m.title || "").slice(0, 1500));
  let hasImage = false;
  try {
    let blob = null;
    if (m.dataUrl) blob = await (await fetch(m.dataUrl)).blob();
    else if (m.imageUrl) { const r = await fetch(m.imageUrl); if (r.ok) blob = await r.blob(); }
    if (blob && blob.type.startsWith("image/")) { form.append("file", await toJpeg(blob), "buddy.jpg"); hasImage = true; }
  } catch { /* couldn't read the picture: save the link instead */ }
  if (!hasImage && !link && !m.text) return { ok: false, error: "Nothing I can save from that" };
  const r = await fetch(BOARD + "/api/capture", { method: "POST", headers: { Authorization: "Bearer " + key }, body: form });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401) return { ok: false, needKey: true };
  return r.ok ? { ok: true, id: j.id, hasImage } : { ok: false, error: j.error || "Error " + r.status };
}
