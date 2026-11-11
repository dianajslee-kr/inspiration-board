// Save to Board: opens the Board's capture window with this page's link + any selected text.
// Same as the bookmark button, but works with a keyboard shortcut (⌥⇧S) and on pages that block bookmarklets.
// It only reads the page you're on, only when you press it (Chrome's "activeTab" permission).
const BOARD = "https://inspiration-board-one.vercel.app";

chrome.action.onClicked.addListener(async (tab) => {
  let selected = "";
  try {
    const [res] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => String(getSelection()).slice(0, 1500),
    });
    selected = res?.result ?? "";
  } catch {
    // Chrome's own pages (chrome://, the Web Store) can't be read; save just the link.
  }
  const url = tab.url && /^https?:/.test(tab.url) ? tab.url : "";
  const target = `${BOARD}/capture?url=${encodeURIComponent(url)}&text=${encodeURIComponent(selected)}`;
  chrome.windows.create({ url: target, type: "popup", width: 560, height: 680 });
});
