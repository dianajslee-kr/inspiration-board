// Dog buddy: floats in the corner of every page. Drop a picture, link or image file on it → saved to the Board.
// Then optional keyword bubbles (tap several, ↻ other words, + my own). Lives in a shadow root so pages
// can't restyle it. Tuck it away per site with the small × (remembered).
(() => {
  if (window.top !== window || window.__boardBuddy) return;
  window.__boardBuddy = true;
  if (location.hostname === "inspiration-board-one.vercel.app") return;

  const DOG = `<svg viewBox="0 0 200 200" aria-hidden="true"><g class="dog">
    <ellipse cx="100" cy="188" rx="58" ry="8" fill="#000" opacity=".12"/>
    <path class="tail" d="M150 150 q30 -10 26 -40" stroke="#9a6232" stroke-width="12" fill="none" stroke-linecap="round"/>
    <ellipse cx="100" cy="150" rx="56" ry="38" fill="#c98a4b"/><ellipse cx="100" cy="160" rx="30" ry="22" fill="#f3dcc2"/>
    <rect x="64" y="168" width="18" height="22" rx="9" fill="#9a6232"/><rect x="118" y="168" width="18" height="22" rx="9" fill="#9a6232"/>
    <circle cx="100" cy="88" r="50" fill="#c98a4b"/>
    <path d="M56 62 q-22 10 -14 56 q14 6 22 -14 z" fill="#9a6232"/><path d="M144 62 q22 10 14 56 q-14 6 -22 -14 z" fill="#9a6232"/>
    <ellipse cx="100" cy="108" rx="30" ry="22" fill="#f3dcc2"/>
    <g class="eyes"><circle cx="82" cy="82" r="6" fill="#1f1b17"/><circle cx="118" cy="82" r="6" fill="#1f1b17"/><circle cx="84" cy="80" r="2" fill="#fff"/><circle cx="120" cy="80" r="2" fill="#fff"/></g>
    <path class="happy" d="M75 84 q7 -8 14 0 M111 84 q7 -8 14 0" stroke="#1f1b17" stroke-width="4" fill="none" stroke-linecap="round"/>
    <ellipse cx="100" cy="98" rx="9" ry="6" fill="#1f1b17"/>
    <g class="jaw"><ellipse class="mouth" cx="100" cy="116" rx="10" ry="3" fill="#7a2f2f"/></g>
    <circle cx="74" cy="104" r="6" fill="#f2a3a3" opacity=".7"/><circle cx="126" cy="104" r="6" fill="#f2a3a3" opacity=".7"/></g></svg>`;

  const host = document.createElement("div");
  host.style.cssText = "all:initial;position:fixed;right:16px;bottom:16px;z-index:2147483647;";
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `<style>
    *{box-sizing:border-box}
    .wrap{font:14px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;color:#1f1b17;display:flex;flex-direction:column;align-items:flex-end;gap:8px}
    .panel{display:none;width:min(320px,calc(100vw - 32px));background:#fff;border:1px solid #ece6df;border-radius:16px;padding:12px;box-shadow:0 12px 32px rgba(0,0,0,.16)}
    .panel.on{display:block}
    .head{display:flex;gap:10px;align-items:center;margin-bottom:8px}
    .thumb{width:44px;height:44px;border-radius:8px;object-fit:cover;background:#f4efe9;flex:none}
    .ttl{font-weight:600;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .sub{font-size:12px;color:#6b625a}
    .chips{display:flex;flex-wrap:wrap;gap:6px;min-height:34px}
    .chip{all:unset;cursor:pointer;border:1px solid #ece6df;background:#f4efe9;border-radius:999px;padding:6px 11px;font-size:13px;color:#1f1b17}
    .chip.on{background:#c98a4b;border-color:#c98a4b;color:#fff}
    .chip:focus-visible,.btn:focus-visible{outline:2px solid #c98a4b;outline-offset:2px}
    .wait{color:#6b625a;font-size:13px;padding:6px 0}
    .row{display:flex;flex-wrap:wrap;gap:4px;margin-top:10px;align-items:center}
    .btn{all:unset;cursor:pointer;font-size:13px;color:#6b625a;padding:6px 8px;border-radius:8px}
    .btn:hover{color:#1f1b17;background:#f4efe9}
    .done{margin-left:auto;background:#1f1b17;color:#fff;padding:6px 14px;border-radius:999px}
    .done:hover{background:#000;color:#fff}
    form{display:none;gap:6px;margin-top:8px}form.on{display:flex}
    input{flex:1;font:inherit;font-size:14px;padding:6px 10px;border:1px solid #ece6df;border-radius:999px;outline:none}
    .say{opacity:0;transform:translateY(6px);transition:.2s;background:#fff;border:1px solid #ece6df;border-radius:12px 12px 4px 12px;padding:5px 11px;font-weight:600;font-size:13px;box-shadow:0 4px 14px rgba(0,0,0,.1);max-width:260px}
    .say.on{opacity:1;transform:none}
    .dogbox{position:relative;width:112px;height:112px}
    .dogbtn{all:unset;cursor:pointer;display:block;width:100%;height:100%;border-radius:50%}
    .dogbtn.over{transform:scale(1.08)}
    .dogbtn svg{width:100%;height:100%;overflow:visible}
    .count{position:absolute;top:6px;left:6px;background:#2f8f5b;color:#fff;font-size:12px;font-weight:700;border-radius:999px;padding:1px 7px;display:none}
    .count.on{display:block}
    .tuck{all:unset;cursor:pointer;position:absolute;top:0;right:0;width:22px;height:22px;border-radius:50%;background:#fff;border:1px solid #ece6df;color:#6b625a;font-size:13px;text-align:center;line-height:22px;opacity:0;transition:.15s}
    .dogbox:hover .tuck{opacity:1}
    .tab{all:unset;cursor:pointer;display:none;background:#c98a4b;color:#fff;font-weight:600;font-size:12px;padding:6px 12px;border-radius:999px;box-shadow:0 4px 14px rgba(0,0,0,.15)}
    .tucked .dogbox,.tucked .say,.tucked .panel{display:none}.tucked .tab{display:block}
    .happy{opacity:0}.ate .happy{opacity:1}.ate .eyes{opacity:0}
    .jaw{transform-origin:100px 112px}
    @media(prefers-reduced-motion:no-preference){.dog{animation:bob 2.6s ease-in-out infinite}.tail{animation:wag .5s ease-in-out infinite alternate;transform-origin:150px 150px}.ate .jaw{animation:chew .16s ease-in-out 4 alternate}}
    @keyframes bob{50%{transform:translateY(-5px)}}@keyframes wag{from{transform:rotate(-14deg)}to{transform:rotate(16deg)}}@keyframes chew{to{transform:scaleY(.4)}}
  </style>
  <div class="wrap">
    <section class="panel" aria-live="polite">
      <div class="head"><img class="thumb" alt=""><div style="min-width:0"><div class="ttl"></div><div class="sub">Why did it catch your eye? Optional.</div></div></div>
      <div class="chips"></div>
      <form><input maxlength="30" placeholder="Your own word" aria-label="Your own word"><button class="btn done" type="submit">Add</button></form>
      <div class="row"><button class="btn" data-a="more">↻ Other words</button><button class="btn" data-a="own">+ My own</button><button class="btn done" data-a="done">Done</button></div>
    </section>
    <div class="say"></div>
    <div class="dogbox"><button class="dogbtn" aria-label="Dog buddy: drop a picture or link here to save it to your Board">${DOG}</button><span class="count"></span><button class="tuck" title="Hide on this site" aria-label="Hide the dog on this site">×</button></div>
    <button class="tab" title="Show the dog buddy">Board buddy</button>
  </div>`;
  document.documentElement.appendChild(host);

  const $ = (s) => root.querySelector(s);
  const wrap = $(".wrap"), panel = $(".panel"), chipsEl = $(".chips"), say = $(".say"), dogBtn = $(".dogbtn"), form = $("form"), input = $("input");
  const send = (msg) => new Promise((res) => { try { chrome.runtime.sendMessage(msg, (r) => res(r || { ok: false, error: chrome.runtime.lastError?.message || "No answer" })); } catch (e) { res({ ok: false, error: "Reload the page (extension was updated)" }); } });
  let cur = null, saves = 0, sayT;

  const talk = (t, ms = 1800) => { say.textContent = t; say.classList.add("on"); clearTimeout(sayT); sayT = setTimeout(() => say.classList.remove("on"), ms); };
  const mouth = (open) => { const m = $(".mouth"); m.setAttribute("ry", open ? 12 : 3); m.setAttribute("rx", open ? 14 : 10); };
  const happy = () => { dogBtn.classList.add("ate"); setTimeout(() => dogBtn.classList.remove("ate"), 1400); };

  // Show/hide per site
  const site = location.hostname;
  chrome.storage.local.get({ hiddenOn: [], buddyOn: true }, ({ hiddenOn, buddyOn }) => {
    if (!buddyOn) host.remove();
    else if (hiddenOn.includes(site)) wrap.classList.add("tucked");
  });
  $(".tuck").onclick = (e) => { e.stopPropagation(); wrap.classList.add("tucked"); chrome.storage.local.get({ hiddenOn: [] }, ({ hiddenOn }) => chrome.storage.local.set({ hiddenOn: [...new Set([...hiddenOn, site])] })); };
  $(".tab").onclick = () => { wrap.classList.remove("tucked"); chrome.storage.local.get({ hiddenOn: [] }, ({ hiddenOn }) => chrome.storage.local.set({ hiddenOn: hiddenOn.filter((h) => h !== site) })); };
  dogBtn.onclick = () => { armedUntil = Date.now() + 30000; talk("Paste an image now (⌘V), or drag one onto me.", 4000); };

  // What was dropped?
  const abs = (u) => { try { return new URL(u, location.href).href; } catch { return null; } };
  const isImg = (u) => /\.(jpe?g|png|webp|gif|avif)(\?|#|$)/i.test(u) || /pinimg\.com|cdninstagram\.com|fbcdn\.net|googleusercontent\.com|twimg\.com/i.test(u);
  function parse(dt) {
    const out = { files: [...dt.files].filter((f) => f.type.startsWith("image/")), imageUrl: null, link: null, text: "" };
    const html = dt.getData("text/html"), plain = (dt.getData("text/plain") || "").trim();
    if (html) {
      const d = new DOMParser().parseFromString(html, "text/html");
      const img = d.querySelector("img[src]"), a = d.querySelector("a[href]");
      if (img) out.imageUrl = abs(img.getAttribute("src"));
      if (a) out.link = abs(a.getAttribute("href"));
    }
    for (const u of (dt.getData("text/uri-list") || "").split(/\r?\n/).filter((l) => l && !l.startsWith("#"))) {
      if (!out.imageUrl && isImg(u)) out.imageUrl = u; else if (!out.link && /^https?:/.test(u) && u !== out.imageUrl) out.link = u;
    }
    if (!out.link && !out.imageUrl && /^https?:\/\/\S+$/.test(plain)) out.link = plain;
    if (!out.link && !out.imageUrl && !out.files.length && plain) out.text = plain.slice(0, 1500);
    if (out.imageUrl && out.imageUrl.startsWith("data:") && out.imageUrl.length > 8_000_000) out.imageUrl = null;
    return out;
  }
  const readFile = (f) => new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => res(null); r.readAsDataURL(f); });

  ["dragenter", "dragover"].forEach((ev) => dogBtn.addEventListener(ev, (e) => { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; dogBtn.classList.add("over"); mouth(true); }));
  dogBtn.addEventListener("dragleave", () => { dogBtn.classList.remove("over"); mouth(false); });
  dogBtn.addEventListener("drop", async (e) => {
    e.preventDefault(); dogBtn.classList.remove("over"); mouth(false);
    const d = parse(e.dataTransfer);
    const dataUrl = d.files[0] ? await readFile(d.files[0]) : null;
    if (!dataUrl && !d.imageUrl && !d.link && !d.text) return talk("Hmm, I can't eat that one.");
    await finishPrevious();
    happy(); talk("Nom… saving!", 4000);
    const thumb = dataUrl || d.imageUrl || "";
    const r = await send({ type: "save", dataUrl, imageUrl: dataUrl ? null : d.imageUrl, link: d.link, text: d.text, pageUrl: location.href, title: document.title });
    afterSave(r, thumb, d.text ? d.text.slice(0, 60) : document.title || "Saved");
  });

  function afterSave(r, thumb, title) {
    if (r.needKey) return needKey();
    if (!r.ok) return talk("Oops: " + (r.error || "couldn't save"), 4000);
    saves++; const c = $(".count"); c.textContent = saves; c.classList.add("on");
    talk(["Yum, got it!", "Saved!", "Ooh, nice one.", "Got it, keep going!"][saves % 4]);
    cur = { id: r.id, shown: [], picked: [], own: [] };
    const t = $(".thumb"); t.src = thumb || ""; t.style.visibility = thumb ? "visible" : "hidden";
    $(".ttl").textContent = title || "Saved";
    form.classList.remove("on"); panel.classList.add("on");
    loadWords();
  }

  // Right-click "Save image to Board" happens in the background; show the result here.
  chrome.runtime.onMessage.addListener(async (m) => {
    if (m.type === "busy") { wrap.classList.remove("tucked"); await finishPrevious(); happy(); talk("Nom… saving!", 4000); }
    if (m.type === "savedElsewhere") afterSave({ ok: true, id: m.id }, m.thumb, m.title);
    if (m.type === "needKey") needKey();
    if (m.type === "failed") talk("Oops: " + (m.error || "couldn't save"), 4000);
  });

  // Click the dog, then ⌘V: for images you can only copy (or a ⌃⌘⇧4 screenshot).
  let armedUntil = 0;
  document.addEventListener("paste", async (e) => {
    if (Date.now() > armedUntil) return;
    const f = [...(e.clipboardData?.files || [])].find((x) => x.type.startsWith("image/"));
    if (!f) { talk("No image on the clipboard. Right-click the image → Copy Image, or ⌃⌘⇧4."); return; }
    e.preventDefault(); e.stopPropagation(); armedUntil = 0;
    const dataUrl = await readFile(f);
    await finishPrevious(); happy(); talk("Nom… saving!", 4000);
    const r = await send({ type: "save", dataUrl, pageUrl: location.href, title: document.title });
    afterSave(r, dataUrl, document.title || "Pasted image");
  }, true);

  async function loadWords() {
    const mine = cur; chipsEl.innerHTML = '<span class="wait">Thinking of words…</span>';
    const r = await send({ type: "keywords", id: mine.id, exclude: mine.shown });
    if (cur !== mine) return;
    if (!r.ok) { chipsEl.innerHTML = ""; const w = document.createElement("span"); w.className = "wait"; w.textContent = r.error || "No words right now. Add your own or tap Done."; chipsEl.append(w); return; }
    mine.set = r.keywords || []; mine.shown.push(...mine.set); renderChips();
  }
  function renderChips() {
    const words = [...new Set([...cur.picked, ...(cur.set || []), ...cur.own])];
    chipsEl.innerHTML = "";
    for (const w of words) { const b = document.createElement("button"); b.className = "chip" + (cur.picked.includes(w) ? " on" : ""); b.textContent = w; b.onclick = () => { cur.picked = cur.picked.includes(w) ? cur.picked.filter((x) => x !== w) : [...cur.picked, w]; renderChips(); }; chipsEl.append(b); }
  }
  root.querySelector('[data-a="more"]').onclick = () => cur && loadWords();
  root.querySelector('[data-a="own"]').onclick = () => { form.classList.toggle("on"); input.focus(); };
  form.onsubmit = (e) => { e.preventDefault(); const v = input.value.trim().toLowerCase(); if (!v || !cur) return; if (!cur.own.includes(v)) cur.own.push(v); if (!cur.picked.includes(v)) cur.picked.push(v); input.value = ""; renderChips(); };
  root.querySelector('[data-a="done"]').onclick = async () => { const had = cur?.picked.length; await finishPrevious(); panel.classList.remove("on"); talk(had ? "Tagged. Thanks!" : "No worries, tag it later."); };
  async function finishPrevious() { const p = cur; cur = null; if (p && p.picked.length) await send({ type: "saveKeywords", id: p.id, words: p.picked }); }
  function needKey() {
    panel.classList.add("on"); $(".thumb").style.visibility = "hidden"; $(".ttl").textContent = "Connect me to your Board first";
    chipsEl.innerHTML = ""; const b = document.createElement("button"); b.className = "chip on"; b.textContent = "Open settings"; b.onclick = () => send({ type: "openOptions" }); chipsEl.append(b);
    talk("I need your capture key!", 3000);
  }
})();
