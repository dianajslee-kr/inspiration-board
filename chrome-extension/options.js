// Options: capture key, "collecting for" theme, buddy on/off. Saved in chrome.storage.local (this browser only).
const BOARD = "https://inspiration-board-one.vercel.app";
const $ = (id) => document.getElementById(id);
const status = (t, ok) => { $("status").textContent = t; $("status").className = ok ? "ok" : "bad"; };

chrome.storage.local.get({ key: "", collection: "", buddyOn: true }, (s) => {
  $("key").value = s.key; $("collection").value = s.collection; $("buddyOn").checked = s.buddyOn;
});

$("save").onclick = () => {
  const key = $("key").value.trim();
  if (key && !key.startsWith("ibk_")) return status("That doesn't look like a capture key (it starts with ibk_).", false);
  chrome.storage.local.set({ key, collection: $("collection").value.trim(), buddyOn: $("buddyOn").checked }, () => status("Saved ✓ Reload open tabs to see changes.", true));
};

// A request with a fake item id: 401 = bad key, 400 = key works.
$("test").onclick = async () => {
  const key = $("key").value.trim();
  if (!key) return status("Paste your key first.", false);
  status("Checking…", true);
  try {
    const r = await fetch(BOARD + "/api/keywords", { method: "POST", headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" }, body: "{}" });
    if (r.status === 400) status("Connected ✓ The dog can save to your Board.", true);
    else if (r.status === 401) status("Key not accepted. Check it, or make a new one in Settings.", false);
    else status("Unexpected answer (" + r.status + "). Try again in a minute.", false);
  } catch { status("Couldn't reach the Board. Check your internet.", false); }
};
