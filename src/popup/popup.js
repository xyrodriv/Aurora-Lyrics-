// Aurora Lyrics — toolbar popup.
//
// The Add-ons tab is a compact version of the YouTube Music marketplace: same
// catalogue, categories, install/toggle flow and settings, sized for the popup.
// The other two tabs answer the two
// questions that make someone click the icon: "is it working on this song?" and
// "what do I send when it isn't?" (one read-only diagnostics snapshot).
const $ = (id) => document.getElementById(id);

const ui = {
  ver: $("ver"),
  status: $("status"),
  statusText: $("statusText"),
  now: $("now"),
  art: $("art"),
  artFallback: $("artFallback"),
  title: $("trackTitle"),
  artist: $("trackArtist"),
  facts: $("facts"),
  renderer: $("fRenderer"),
  panel: $("fPanel"),
  addons: $("fAddons"),
  errorRow: $("errorRow"),
  error: $("fError"),
  openBtn: $("openBtn"),
  copyBtn: $("copyBtn"),
  tabBar: document.querySelector(".tabs"),
  pages: $("pages"),
  pagesTrack: $("pagesTrack"),
  mk: $("mk"),
  mkOff: $("mkOff"),
  mkOffOpen: $("mkOffOpen"),
  embedSwitch: $("embedSwitch"),
  mkDetailView: $("mkDetailView"),
  mkTabs: $("mkTabs"),
  mkRows: $("mkRows"),
  mkDetail: $("mkDetail"),
  mkBack: $("mkBack"),
  whatsNew: $("whatsNew"),
};

const SITE = "https://music.youtube.com/";
const COPY_RESET_MS = 1500;
const YT_URL = "https://music.youtube.com/*";

let snapshot = null; // last reply from the page, also the copy payload
let tabId = null;

function setActionsEnabled(on) {
  // The marketplace now lives in this popup, so its button must still work when
  // no YouTube Music tab is open; it simply falls back to the Add-ons tab.
  ui.openBtn.disabled = false;
  ui.copyBtn.disabled = !on;
}

/* ---- version ------------------------------------------------------------ */
// Read from the manifest rather than hardcoding: a version string that can drift
// from manifest.json is worse than none.
try {
  const manifest = chrome.runtime.getManifest();
  if (manifest && manifest.version) ui.ver.textContent = "v" + manifest.version;
} catch (_) {
  /* Opened outside the extension (or a stale context): leave the chip empty. */
}

/* ---- rendering ---------------------------------------------------------- */
function paintTrack(track) {
  const hasTrack = !!(track && track.title);
  ui.now.hidden = false;
  ui.title.textContent = hasTrack ? track.title : "Nothing playing";
  ui.artist.textContent = hasTrack ? (track.artist || "Unknown artist") : "Start a song to inspect its lyrics";

  const art = hasTrack && track.art ? track.art : "";
  // Monogram fallback: a broken <img> is the one thing that makes a popup look
  // abandoned, and the player bar's art URL can go stale mid-track.
  ui.now.classList.toggle("no-art", !art);
  ui.artFallback.textContent = hasTrack ? (track.title.trim().charAt(0) || "?").toUpperCase() : "?";
  if (!art) {
    ui.art.removeAttribute("src");
    ui.art.hidden = true;
    return;
  }
  ui.art.hidden = false;
  ui.art.onerror = () => ui.now.classList.add("no-art");
  ui.art.src = art;
}

function rendererLabel(renderer) {
  if (renderer === "amll") return "Apple Music style";
  if (renderer === "braccato") return "Better Lyrics";
  return "Standard";
}

function paintFacts(snap) {
  ui.renderer.textContent = rendererLabel(snap.renderer);
  ui.panel.textContent = !snap.panel ? "Not mounted" : (snap.fullscreen ? "Fullscreen" : "Mounted");

  const addons = snap.addons || { installed: 0, enabled: 0, names: [] };
  ui.addons.textContent = addons.installed
    ? addons.enabled + " of " + addons.installed + " on"
    : "None installed";
  if (addons.names && addons.names.length) ui.addons.title = addons.names.join(", ");

  const err = snap.error;
  if (err && err.text) {
    ui.error.textContent = err.text;
    ui.error.title = (err.kind ? "[" + err.kind + "] " : "") + err.text;
    ui.errorRow.hidden = false;
  } else {
    ui.errorRow.hidden = true;
  }

  ui.facts.hidden = false;
}

/* ---- copy block --------------------------------------------------------- */
function relTime(ms) {
  if (!ms) return "";
  const secs = Math.max(0, Math.round((Date.now() - ms) / 1000));
  if (secs < 60) return "just now";
  const mins = Math.round(secs / 60);
  if (mins < 60) return mins + " min ago";
  return Math.round(mins / 60) + " h ago";
}

function browserVersion() {
  const match = /(?:Chrome|Chromium)\/(\d+(?:\.\d+)?)/.exec(navigator.userAgent || "");
  return match ? "Chrome " + match[1] : (navigator.userAgent || "unknown");
}

function buildCopyText(snap) {
  const track = snap.track || {};
  const addons = snap.addons || { installed: 0, enabled: 0, names: [] };
  const lines = [
    "Aurora Lyrics " + (ui.ver.textContent || "v?"),
    "URL:      " + (snap.url || "-"),
    "Track:    " + (track.title ? track.title + " - " + (track.artist || "unknown artist") : "nothing playing"),
    "Renderer: " + rendererLabel(snap.renderer),
    "Panel:    " + (!snap.panel ? "not mounted" : (snap.fullscreen ? "fullscreen" : "mounted")),
    "Add-ons:  " + addons.enabled + " of " + addons.installed + " on" +
      (addons.names && addons.names.length ? " (" + addons.names.join(", ") + ")" : ""),
    "Viewport: " + (snap.viewport || "?") + (snap.dpr ? " @" + snap.dpr + "x" : ""),
  ];
  if (snap.error && snap.error.text) {
    const when = relTime(snap.error.at);
    lines.push("Error:    [" + (snap.error.kind || "error") + "] " + snap.error.text + (when ? " (" + when + ")" : ""));
  }
  lines.push("Browser:  " + browserVersion());
  return lines.join("\n");
}

async function copyText(text) {
  // Extension pages are secure contexts, and a click is a user gesture, so the
  // async clipboard path normally just works. The textarea fallback covers the
  // cases where the document lost focus while the message round-trip ran.
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (_) {}
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-1000px";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  } catch (_) {
    return false;
  }
}

let copyTimer = 0;
function flashCopied(ok) {
  if (copyTimer) window.clearTimeout(copyTimer);
  if (!ok) {
    const idle = ui.copyBtn.querySelector(".swap-idle");
    if (idle) {
      idle.textContent = "Copy failed";
      copyTimer = window.setTimeout(() => { idle.textContent = "Copy diagnostics"; }, COPY_RESET_MS);
    }
    return;
  }
  ui.copyBtn.classList.add("copied");
  ui.copyBtn.setAttribute("aria-label", "Diagnostics copied");
  copyTimer = window.setTimeout(() => {
    ui.copyBtn.classList.remove("copied");
    ui.copyBtn.setAttribute("aria-label", "Copy diagnostics");
  }, COPY_RESET_MS);
}

/* ---- wire up ------------------------------------------------------------ */
ui.copyBtn.addEventListener("click", async () => {
  if (!snapshot) return;
  flashCopied(await copyText(buildCopyText(snapshot)));
});

ui.openBtn.addEventListener("click", () => {
  // On YouTube Music this opens the full in-page panel. Everywhere else it
  // switches to the compact marketplace that lives in this popup.
  if (tabId != null && chrome.tabs) {
    try {
      chrome.tabs.sendMessage(tabId, { type: "ytmod-open" }, () => {
        void chrome.runtime.lastError;
      });
    } catch (_) {}
    window.setTimeout(() => window.close(), 90);
    return;
  }
  selectTab("addons");
});

const extensionContext = typeof chrome !== "undefined" && chrome.tabs && chrome.runtime;
if (!extensionContext) {
  setActionsEnabled(false);
} else {
  setActionsEnabled(false);
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs && tabs[0];
    // tab.url is readable exactly when the tab matches our host permissions, so
    // an undefined url is itself the "not on YouTube Music" signal.
    const onSite = !!(tab && typeof tab.url === "string" && tab.url.startsWith(SITE));

    if (!onSite) {
      return;
    }

    tabId = tab.id;
    // The first page is What's new, but a reload can land on Add-ons; that list
    // only exists once the tab id does.
    if (activeTab === "addons") loadMarketplace();

    if (tabId == null) {
      return;
    }

    try {
      chrome.tabs.sendMessage(tabId, { type: "ytmod-diagnostics" }, (reply) => {
        // A missed reply is a stale content script (page loaded before an
        // extension reload). Say so plainly instead of spinning forever.
        if (chrome.runtime.lastError || !reply) {
          return;
        }
        snapshot = reply;
        paintTrack(reply.track);
        paintFacts(reply);
        setActionsEnabled(true);
      });
    } catch (_) {}
  });
}
/* ---- tabs --------------------------------------------------------------- */
// Three pages in one horizontal track. Switching SLIDES the track: the pages are
// laid side by side and only the frame moves, so nothing fades or re-enters.
const TABS = {};
const PAGES = {};
Array.prototype.forEach.call(ui.tabBar.querySelectorAll(".tab"), (btn) => {
  TABS[btn.getAttribute("data-page")] = btn;
});
Array.prototype.forEach.call(ui.pagesTrack.children, (page) => {
  PAGES[page.getAttribute("data-page")] = page;
});
const ORDER = Object.keys(TABS);
// The compact marketplace is the point of this popup; release notes and
// diagnostics are one click away, not the landing page.
let activeTab = TABS.addons ? "addons" : (ORDER[0] || "whatsnew");

// The track is as tall as its TALLEST page, so the frame is pinned to the page
// that is showing and animated between the heights; otherwise the popup would be
// permanently as tall as the longest list.
function resizePages() {
  const page = PAGES[activeTab];
  if (!page) return;
  ui.pages.style.height = page.offsetHeight + "px";
}

function selectTab(name, focus) {
  if (!PAGES[name]) return;
  activeTab = name;
  ORDER.forEach((key) => {
    const on = key === name;
    TABS[key].setAttribute("aria-selected", on ? "true" : "false");
    TABS[key].tabIndex = on ? 0 : -1;
    PAGES[key].classList.toggle("current", on);
    PAGES[key].setAttribute("aria-hidden", on ? "false" : "true");
  });
  ui.pagesTrack.style.transform = "translateX(-" + ORDER.indexOf(name) * 100 + "%)";
  // The tab chip is one pill; moving this index slides it to the selected tab.
  ui.tabBar.style.setProperty("--i", ORDER.indexOf(name));
  ui.tabBar.style.removeProperty("--peek-left");
  ui.tabBar.style.removeProperty("--peek-right");
  resizePages();
  if (focus) TABS[name].focus();
  // Each page re-reads itself on the way in, so a switch flipped on another tab is
  // reflected everywhere without a poll.
  if (name === "addons") loadMarketplace();
  else if (name === "diagnostics") refreshDiagnostics();
  else if (name === "whatsnew") loadWhatsNew();
}

// Hovering the tab beside the active one stretches the chip toward it; the
// index is re-read on every enter so the preview follows the current tab.
function setTabPeek(hovered) {
  const active = ORDER.indexOf(activeTab);
  const index = hovered == null ? -1 : ORDER.indexOf(hovered);
  if (index >= 0 && index === active - 1) ui.tabBar.style.setProperty("--peek-left", 1);
  else ui.tabBar.style.removeProperty("--peek-left");
  if (index >= 0 && index === active + 1) ui.tabBar.style.setProperty("--peek-right", 1);
  else ui.tabBar.style.removeProperty("--peek-right");
}

ORDER.forEach((key) => {
  TABS[key].addEventListener("click", () => selectTab(key));
  TABS[key].addEventListener("pointerenter", () => setTabPeek(key));
  TABS[key].addEventListener("pointerleave", () => setTabPeek(null));
});

// A tablist is one tab stop; arrows move within it, as on any real tab strip.
if (ui.tabBar) {
  ui.tabBar.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const step = e.key === "ArrowRight" ? 1 : ORDER.length - 1;
    const next = ORDER[(ORDER.indexOf(activeTab) + step) % ORDER.length];
    selectTab(next, true);
    e.preventDefault();
  });
}

/* ---- diagnostics refresh ------------------------------------------------ */
// The bootstrap below runs once on open; this is the same request again, so
// coming back to Diagnostics never shows a stale count.
function refreshDiagnostics() {
  if (tabId == null) return;
  try {
    chrome.tabs.sendMessage(tabId, { type: "ytmod-diagnostics" }, (reply) => {
      if (chrome.runtime.lastError || !reply) return;
      snapshot = reply;
      paintTrack(reply.track);
      paintFacts(reply);
      setActionsEnabled(true);
      if (activeTab === "diagnostics") resizePages();
    });
  } catch (_) {}
}

/* ---- what's new --------------------------------------------------------- */
// Read straight from the bundled changelog.json. It is an extension resource, so
// the popup can fetch it from its own origin with no host permission and no
// message to the page.
let whatsNewState = "idle";

// Same small Markdown subset as the in-page update card: **bold**, *italic*,
// `code` and [label](https://url) links. DOM nodes only, never innerHTML.
function appendRichText(parent, raw, depth) {
  const text = typeof raw === "string" ? raw : "";
  if (!text) return;
  if ((depth || 0) > 3) {
    parent.appendChild(document.createTextNode(text));
    return;
  }
  const re = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|\*\*([^*]+)\*\*|`([^`]+)`|\*([^*\n]+)\*/g;
  let last = 0;
  let match;
  while ((match = re.exec(text))) {
    if (match.index > last) {
      parent.appendChild(document.createTextNode(text.slice(last, match.index)));
    }
    if (match[1]) {
      const link = document.createElement("a");
      link.href = match[2];
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      appendRichText(link, match[1], (depth || 0) + 1);
      parent.appendChild(link);
    } else if (match[3]) {
      const strong = document.createElement("strong");
      appendRichText(strong, match[3], (depth || 0) + 1);
      parent.appendChild(strong);
    } else if (match[4]) {
      const code = document.createElement("code");
      code.textContent = match[4];
      parent.appendChild(code);
    } else if (match[5]) {
      const em = document.createElement("em");
      appendRichText(em, match[5], (depth || 0) + 1);
      parent.appendChild(em);
    }
    last = re.lastIndex;
  }
  if (last < text.length) {
    parent.appendChild(document.createTextNode(text.slice(last)));
  }
}

function bulletList(label, entries) {
  const items = (entries || [])
    .map((e) => (typeof e === "string" ? e : (e && (e.text || e.title)) || ""))
    .filter(Boolean);
  if (!items.length) return [];
  const sub = document.createElement("h3");
  sub.className = "wn-sub";
  sub.textContent = label;
  const list = document.createElement("ul");
  list.className = "wn-list";
  items.forEach((text) => {
    const li = document.createElement("li");
    appendRichText(li, text);
    list.appendChild(li);
  });
  return [sub, list];
}

function paintWhatsNew(data) {
  const releases = data && Array.isArray(data.releases) ? data.releases : [];
  const release = releases.filter((r) => r && !r.skipped)[0] || null;
  ui.whatsNew.replaceChildren();

  if (!release) {
    const empty = document.createElement("p");
    empty.className = "wn-empty";
    empty.textContent = "No release notes available.";
    ui.whatsNew.appendChild(empty);
    if (activeTab === "whatsnew") resizePages();
    return;
  }

  const head = document.createElement("div");
  head.className = "wn-head";
  const ver = document.createElement("span");
  ver.className = "wn-ver";
  ver.textContent = "v" + (release.version || "?");
  const date = document.createElement("span");
  date.className = "wn-date";
  date.textContent = release.date || "";
  head.append(ver, date);

  const title = document.createElement("h2");
  title.className = "wn-title";
  title.textContent = release.title || "What's new";
  ui.whatsNew.append(head, title);

  bulletList("New", release.features).forEach((n) => ui.whatsNew.appendChild(n));
  bulletList("Improvements", release.improvements).forEach((n) => ui.whatsNew.appendChild(n));
  bulletList("Fixes", release.fixes).forEach((n) => ui.whatsNew.appendChild(n));

  // The five before the newest, one collapsed line each: the release itself in
  // full, the recent history behind it.
  const older = releases.filter((r) => r && !r.skipped && r !== release).slice(0, 5);
  if (older.length) {
    const earlier = document.createElement("h3");
    earlier.className = "wn-sub";
    earlier.textContent = "Earlier";
    ui.whatsNew.appendChild(earlier);
    older.forEach((r) => ui.whatsNew.appendChild(olderRelease(r)));
  }

  if (activeTab === "whatsnew") resizePages();
}

// One earlier release: a closed line that opens into the same New/Fixes block the
// newest one gets. Deliberately instant. The height animation could not be kept in
// step with the popup's own frame height, so the list jittered as it opened.
function olderRelease(release) {
  const box = document.createElement("details");
  box.className = "wn-item";
  const sum = document.createElement("summary");
  sum.className = "wn-sum";
  const ver = document.createElement("span");
  ver.className = "wn-item-ver";
  ver.textContent = "v" + (release.version || "?");
  const title = document.createElement("span");
  title.className = "wn-item-title";
  title.textContent = release.title || "";
  sum.append(ver, title);
  box.appendChild(sum);
  bulletList("New", release.features).forEach((n) => box.appendChild(n));
  bulletList("Improvements", release.improvements).forEach((n) => box.appendChild(n));
  bulletList("Fixes", release.fixes).forEach((n) => box.appendChild(n));
  // The frame is pinned to the page's height, so an opened block needs the frame
  // to follow it; without this the extra lines are clipped.
  box.addEventListener("toggle", () => {
    if (activeTab === "whatsnew") resizePages();
  });
  return box;
}

function loadWhatsNew() {
  if (whatsNewState !== "idle") return;
  whatsNewState = "loading";
  // A placeholder, so the frame is not 0px tall for the one frame before the
  // bundled JSON arrives — otherwise the popup visibly grows on open.
  const reading = document.createElement("p");
  reading.className = "wn-empty";
  reading.textContent = "Reading release notes…";
  ui.whatsNew.replaceChildren(reading);
  if (activeTab === "whatsnew") resizePages();
  let url = "";
  try {
    url = chrome.runtime.getURL("changelog.json");
  } catch (_) {}
  if (!url || typeof fetch !== "function") {
    whatsNewState = "done";
    paintWhatsNew(null);
    return;
  }
  fetch(url)
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      whatsNewState = "done";
      paintWhatsNew(data);
    })
    .catch(() => {
      whatsNewState = "done";
      paintWhatsNew(null);
    });
}

/* ---- compact marketplace ------------------------------------------------ */
// Same catalogue and settings schema as the YouTube Music panel, laid out for
// 400px. The full offering is still the page panel; this is the quick version:
// category tabs, names, install/enable, and the settings most people
// touch.
const MK_GROUPS = ["Extensions", "Themes", "Snippets"];
// The embedded marketplace's category switch: both lists ride one 380ms reel,
// the outgoing one leaving in the direction of travel and the incoming one
// following it in from the opposite edge.
const MK_REEL_MS = 380;
const MK_REEL_EASE = "cubic-bezier(.32,.72,0,1)";
const MK_REGISTRY_KEY = "ytmod_registry";
const MK_SETTINGS_KEY = "ytmod_settings";
const MK_EMBED_KEY = "ytmod_popup_embedded";
const MK_PANEL_SURFACE_KEY = "ytmod_panel_surface";
let mkEmbedOn = true;
const MK_APPLE_ID = window.AURORA_ADDONS ? window.AURORA_ADDONS.APPLE_THEME_ID : "apple-music";
const MK_AVAILABLE = window.AURORA_ADDONS ? window.AURORA_ADDONS.AVAILABLE : [];
const mkState = { group: "Extensions", selected: "", registry: {}, settings: {} };

function mkById(id) {
  return MK_AVAILABLE.find((ext) => ext.id === id);
}

function mkBuiltin(ext) {
  return ext.id === MK_APPLE_ID;
}

function mkInstalled(ext) {
  return mkBuiltin(ext) || Boolean(mkState.registry[ext.id]);
}

function mkEnabled(ext) {
  return mkBuiltin(ext) || Boolean(mkState.registry[ext.id] && mkState.registry[ext.id].enabled);
}

function mkShortLine(ext) {
  const text = String(ext.description || "").split(/(?<=\.)\s/)[0].replace(/\.$/, "");
  return text.length > 70 ? text.slice(0, 67).trimEnd() + "…" : text;
}

function mkButton(label, onClick, primary) {
  const node = document.createElement("button");
  node.type = "button";
  node.className = "mk-btn" + (primary ? " primary" : "");
  node.textContent = label;
  node.addEventListener("click", onClick);
  return node;
}

function mkWithTab(callback) {
  try {
    chrome.tabs.query({ url: YT_URL }, (tabs) => {
      void chrome.runtime.lastError;
      callback(tabs && tabs[0] ? tabs[0] : null);
    });
  } catch (_) {
    callback(null);
  }
}

function mkSend(tab, message) {
  try {
    chrome.tabs.sendMessage(tab.id, message, () => {
      void chrome.runtime.lastError;
    });
  } catch (_) {}
}

function mkBroadcast(message) {
  try {
    chrome.tabs.query({ url: YT_URL }, (tabs) => {
      void chrome.runtime.lastError;
      for (const tab of tabs || []) mkSend(tab, message);
    });
  } catch (_) {}
}

function mkWriteRegistry() {
  if (!chrome.storage || !chrome.storage.local) return;
  chrome.storage.local.set({ [MK_REGISTRY_KEY]: mkState.registry }, () => {
    void chrome.runtime.lastError;
  });
}

function mkEnsureSelection() {
  if (MK_AVAILABLE.some((ext) => ext.id === mkState.selected && ext.category === mkState.group)) return;
  const first = MK_AVAILABLE.find((ext) => ext.category === mkState.group) || MK_AVAILABLE[0];
  mkState.selected = first ? first.id : "";
}

let mkReelSeq = 0;

function mkPrefersReducedMotion() {
  return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}

// A second category click can land mid-reel. Its incoming box is the one on
// screen, so settle it before the next render reads the rows.
function mkSettleReel() {
  mkReelSeq += 1;
  const host = ui.mkRows;
  const reel = host && host.querySelector(".mk-reel");
  if (!reel) return;
  const boxes = reel.querySelectorAll(".mk-reelbox");
  const keep = boxes[boxes.length - 1];
  boxes.forEach((box) => {
    if (box.getAnimations) box.getAnimations().forEach((a) => a.cancel());
  });
  if (keep) host.replaceChildren(...Array.from(keep.children));
}

function mkReelRows(dir, rebuild) {
  const host = ui.mkRows;
  if (!host) return;
  mkSettleReel();
  if (mkPrefersReducedMotion() || typeof host.animate !== "function") {
    rebuild();
    return;
  }
  // Snapshot the list that is leaving, then rebuild the live one underneath.
  const snapshot = host.cloneNode(true);
  rebuild();
  const oldBox = document.createElement("div");
  oldBox.className = "mk-reelbox";
  while (snapshot.firstChild) oldBox.appendChild(snapshot.firstChild);
  const newBox = document.createElement("div");
  newBox.className = "mk-reelbox";
  while (host.firstChild) newBox.appendChild(host.firstChild);
  const reel = document.createElement("div");
  reel.className = "mk-reel";
  reel.append(oldBox, newBox);
  host.appendChild(reel);
  host.scrollTop = 0;
  const width = reel.clientWidth || 360;
  const t = (v) => "translateX(" + v + "px)";
  const seq = ++mkReelSeq;
  const leaving = oldBox.animate(
    [{ transform: t(0) }, { transform: t(-dir * width) }],
    { duration: MK_REEL_MS, easing: MK_REEL_EASE, fill: "forwards" }
  );
  const arriving = newBox.animate(
    [{ transform: t(dir * width) }, { transform: t(0) }],
    { duration: MK_REEL_MS, easing: MK_REEL_EASE, fill: "forwards" }
  );
  // Same beat, opposite directions: the list leaving dissolves as it goes and
  // the incoming one fades up as it arrives. Ease-in-out so the crossfade is
  // still visible halfway through, instead of being over in the first frames.
  oldBox.animate([{ opacity: 1 }, { opacity: 0 }],
    { duration: MK_REEL_MS, easing: "cubic-bezier(.4, 0, .2, 1)", fill: "forwards" });
  newBox.animate([{ opacity: 0 }, { opacity: 1 }],
    { duration: MK_REEL_MS, easing: "cubic-bezier(.4, 0, .2, 1)", fill: "backwards" });
  let done = false;
  const finish = () => {
    // A storage update or detail view can rebuild the list mid-reel; that render
    // is newer than this one, and the reel is already gone from the host.
    if (done || seq !== mkReelSeq || !host.contains(reel)) return;
    done = true;
    host.replaceChildren(...Array.from(newBox.children));
  };
  leaving.onfinish = finish;
  arriving.onfinish = finish;
  window.setTimeout(finish, MK_REEL_MS + 90);
}

// The category chip gets the same hover preview as the main one.
function mkPeekTab(group) {
  if (!ui.mkTabs) return;
  const active = MK_GROUPS.indexOf(mkState.group);
  const index = group == null ? -1 : MK_GROUPS.indexOf(group);
  if (index >= 0 && index === active - 1) ui.mkTabs.style.setProperty("--peek-left", 1);
  else ui.mkTabs.style.removeProperty("--peek-left");
  if (index >= 0 && index === active + 1) ui.mkTabs.style.setProperty("--peek-right", 1);
  else ui.mkTabs.style.removeProperty("--peek-right");
}

function mkRenderTabs() {
  if (!ui.mkTabs) return;
  ui.mkTabs.replaceChildren();
  ui.mkTabs.style.setProperty("--i", MK_GROUPS.indexOf(mkState.group));
  ui.mkTabs.style.removeProperty("--peek-left");
  ui.mkTabs.style.removeProperty("--peek-right");
  for (const group of MK_GROUPS) {
    const tab = document.createElement("button");
    tab.type = "button";
    tab.className = "mk-tab" + (group === mkState.group ? " on" : "");
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-selected", group === mkState.group ? "true" : "false");
    tab.textContent = group;
    tab.addEventListener("pointerenter", () => mkPeekTab(group));
    tab.addEventListener("pointerleave", () => mkPeekTab(null));
    tab.addEventListener("click", () => {
      if (group === mkState.group) return;
      const dir = MK_GROUPS.indexOf(group) > MK_GROUPS.indexOf(mkState.group) ? 1 : -1;
      mkState.group = group;
      mkEnsureSelection();
      mkRenderTabs();
      mkReelRows(dir, mkRenderRows);
    });
    ui.mkTabs.append(tab);
  }
}

function mkVisibleItems() {
  return MK_AVAILABLE.filter((ext) => ext.category === mkState.group);
}

function mkSwitch(ext) {
  const enabled = mkEnabled(ext);
  const sw = document.createElement("button");
  sw.type = "button";
  sw.className = "switch";
  sw.setAttribute("role", "switch");
  sw.setAttribute("aria-checked", enabled ? "true" : "false");
  sw.setAttribute("aria-label", (enabled ? "Disable " : "Enable ") + ext.name);
  sw.addEventListener("click", (event) => {
    event.stopPropagation();
    mkSetEnabled(ext, !mkEnabled(ext));
  });
  return sw;
}

function mkOpenDetail(id) {
  mkState.selected = id;
  mkRenderDetail();
  ui.mkDetail.scrollTop = 0;
  if (!ui.mkDetailView) return;
  // The sheet covers the whole popup, but the list stays mounted underneath:
  // closing rebuilds it only after the fade, so nothing snaps in mid-fade.
  ui.mkDetailView.classList.add("open");
  ui.mkDetailView.setAttribute("aria-hidden", "false");
  document.body.classList.add("mk-detail-open");
  const shell = document.querySelector(".shell");
  if (shell) shell.inert = true;
  if (ui.mkBack) ui.mkBack.focus();
}

function mkCloseDetail() {
  if (!ui.mkDetailView) return;
  // Close any disclosures left open in the sheet. The sheet itself fades to
  // visibility:hidden, but an open collapse body sets visibility:visible and
  // pointer-events:auto, so it would survive as an invisible click-catcher over
  // the list underneath. That is what made every add-on row unclickable after
  // leaving Kawarp with its settings open.
  ui.mkDetail.querySelectorAll(".mk-set-collapse.open").forEach((body) => {
    body.classList.remove("open");
    body.setAttribute("aria-hidden", "true");
    body.setAttribute("inert", "");
  });
  ui.mkDetail.querySelectorAll('.mk-settings-toggle[aria-expanded="true"], .mk-set-toggle[aria-expanded="true"]').forEach((head) => {
    head.setAttribute("aria-expanded", "false");
    head.classList.remove("is-open");
  });
  ui.mkDetailView.classList.remove("open");
  ui.mkDetailView.setAttribute("aria-hidden", "true");
  document.body.classList.remove("mk-detail-open");
  const shell = document.querySelector(".shell");
  if (shell) shell.inert = false;
  window.setTimeout(() => {
    if (ui.mkDetailView.classList.contains("open")) return;
    mkRenderRows();
  }, 240);
}

// The sheet is aria-modal, so Escape has to close it while it is open.
if (ui.mkDetailView) {
  ui.mkDetailView.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !ui.mkDetailView.classList.contains("open")) return;
    event.preventDefault();
    mkCloseDetail();
  });
}

function mkRenderRows() {
  if (!ui.mkRows) return;
  ui.mkRows.replaceChildren();
  const items = mkVisibleItems();
  if (!items.length) {
    const empty = document.createElement("p");
    empty.className = "mk-empty";
    empty.textContent = "Nothing here yet.";
    ui.mkRows.append(empty);
    return;
  }

  for (const ext of items) {
    const installed = mkInstalled(ext);
    const row = document.createElement("div");
    row.className = "mk-row" + (ext.id === mkState.selected ? " on" : "");

    // The row's own click target is the main column, NOT the whole row: the tail
    // holds real buttons (switch / Install), and a button-role row containing
    // them is invalid and swallows their labels. Focus and keyboard behaviour
    // live on the main column, so the tail stays independently operable.
    const main = document.createElement("div");
    main.className = "mk-row-main";
    main.setAttribute("role", "button");
    main.tabIndex = 0;
    main.setAttribute("aria-label", "Open " + ext.name + " details");
    main.addEventListener("click", () => mkOpenDetail(ext.id));
    main.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      mkOpenDetail(ext.id);
    });
    const name = document.createElement("div");
    name.className = "mk-name";
    name.textContent = ext.name;
    const line = document.createElement("div");
    line.className = "mk-line";
    line.textContent = mkShortLine(ext);
    main.append(name, line);

    const tail = document.createElement("div");
    tail.className = "mk-tail";

    if (mkBuiltin(ext)) {
      // The state label already says "Built in"; no second badge needed.
    } else if (installed) {
      tail.append(mkSwitch(ext));
    } else {
      const get = document.createElement("button");
      get.type = "button";
      get.className = "mk-get";
      get.textContent = "Add";
      get.addEventListener("click", (event) => {
        event.stopPropagation();
        mkInstall(ext);
      });
      tail.append(get);
    }

    row.append(main, tail);
    ui.mkRows.append(row);
  }
}

function mksaveValues(ext, values) {
  mkState.settings[ext.id] = values;
  if (!chrome.storage || !chrome.storage.local) return;
  chrome.storage.local.set({ [MK_SETTINGS_KEY]: mkState.settings }, () => {
    void chrome.runtime.lastError;
  });
  mkBroadcast({ type: "ytmod-saveSettings", id: ext.id, values });
}

function mkDefaultEnabled(ext) {
  const policy = window.AURORA_ADDONS && window.AURORA_ADDONS.defaultEnabledFor;
  return typeof policy === "function" ? policy(ext) : !ext || ext.defaultEnabled !== false;
}

function mkInstall(ext) {
  const enabled = mkDefaultEnabled(ext);
  mkWithTab((tab) => {
    if (tab) {
      // Install and enable/disable in the content script so a seasonal add-on
      // can arrive off instead of flashing its effect first.
      mkBroadcast({ type: "ytmod-install", id: ext.id });
      window.setTimeout(loadMarketplace, 500);
      return;
    }
    mkState.registry[ext.id] = {
      enabled,
      version: ext.version || "?",
      installedAt: Date.now(),
    };
    mkWriteRegistry();
    mkRenderRows();
    mkRenderDetail();
  });
}

function mkSetEnabled(ext, on) {
  const record = mkState.registry[ext.id];
  if (!record) return;
  record.enabled = on;
  mkWithTab((tab) => {
    if (tab) {
      mkBroadcast({ type: "ytmod-setEnabled", id: ext.id, on });
      window.setTimeout(loadMarketplace, 420);
    } else {
      mkWriteRegistry();
    }
  });
  mkRenderRows();
  if (ui.mkDetailView && ui.mkDetailView.classList.contains("open")) mkRenderDetail();
}

function mkLocalRemove(ext) {
  delete mkState.registry[ext.id];
  delete mkState.settings[ext.id];
  if (chrome.storage && chrome.storage.local) {
    chrome.storage.local.set({
      [MK_REGISTRY_KEY]: mkState.registry,
      [MK_SETTINGS_KEY]: mkState.settings,
    }, () => {
      void chrome.runtime.lastError;
    });
  }
  mkCloseDetail();
  mkRenderRows();
}

function mkRemove(ext) {
  if (mkBuiltin(ext)) return;
  if (!window.confirm("Remove " + ext.name + "? Its settings will be deleted. YouTube Music needs a reload to finish removing it.")) return;
  mkWithTab((tab) => {
    if (!tab) {
      mkLocalRemove(ext);
      return;
    }
    mkBroadcast({ type: "ytmod-uninstall", id: ext.id });
    window.setTimeout(() => loadMarketplace(() => {
      if (mkState.registry[ext.id]) mkLocalRemove(ext);
    }), 1000);
  });
}

function mkOpenPanel() {
  mkWithTab((tab) => {
    if (tab) {
      chrome.tabs.update(tab.id, { active: true });
      if (tab.windowId != null && chrome.windows?.update) {
        chrome.windows.update(tab.windowId, { focused: true });
      }
      mkSend(tab, { type: "ytmod-open" });
      window.setTimeout(() => window.close(), 110);
      return;
    }
    // No page is open yet. Ask the content script to open the full panel as
    // soon as the new YouTube Music tab boots (see ytmod_open_panel_once).
    // Write the one-shot flag first, then create the tab. The popup stays open
    // for the storage callback, so the tab can never boot before the flag.
    const open = () => {
      chrome.tabs.create({ url: "https://music.youtube.com/" });
      window.setTimeout(() => window.close(), 110);
    };
    if (chrome.storage && chrome.storage.local) {
      chrome.storage.local.set({ ytmod_open_panel_once: true }, () => {
        void chrome.runtime.lastError;
        open();
      });
    } else {
      open();
    }
  });
}

function mkRenderDetail() {
  if (!ui.mkDetail) return;
  const ext = mkById(mkState.selected);
  ui.mkDetail.replaceChildren();
  if (!ext) {
    const empty = document.createElement("p");
    empty.className = "mk-empty";
    empty.textContent = "Choose an add-on to see what it does.";
    ui.mkDetail.append(empty);
    return;
  }

  const installed = mkInstalled(ext);
  const builtin = mkBuiltin(ext);
  const title = document.createElement("h2");
  title.className = "mk-dt-title";
  title.textContent = ext.name;
  ui.mkDetail.append(title);

  const meta = document.createElement("p");
  meta.className = "mk-dt-meta";
  meta.textContent = [ext.author !== "Aurora Lyrics" && ext.author, ext.category].filter(Boolean).join(" · ");
  ui.mkDetail.append(meta);

  const actions = document.createElement("div");
  actions.className = "mk-actions";
  if (builtin) {
    const built = document.createElement("span");
    built.className = "mk-action-note";
    built.textContent = "Built in";
    actions.append(built, mkButton("Open full panel", mkOpenPanel));
  } else if (!installed) {
    actions.append(mkButton("Add", () => mkInstall(ext), true));
    const note = document.createElement("span");
    note.className = "mk-action-note";
    note.textContent = "Free · stored locally";
    actions.append(note);
  } else {
    actions.append(mkSwitch(ext));
    const remove = mkButton("Remove", () => mkRemove(ext));
    remove.classList.add("danger");
    actions.append(remove);
  }
  if (ext.github) {
    const source = document.createElement("a");
    source.className = "mk-link";
    source.href = ext.github;
    source.target = "_blank";
    source.rel = "noopener noreferrer";
    source.textContent = "Source";
    actions.append(source);
  }
  ui.mkDetail.append(actions);

  const desc = document.createElement("p");
  desc.className = "mk-dt-desc";
  desc.textContent = ext.description || "";
  ui.mkDetail.append(desc);
  if (ext.disclaimer) {
    const disclaimer = document.createElement("p");
    disclaimer.className = "mk-note";
    disclaimer.textContent = ext.disclaimer;
    ui.mkDetail.append(disclaimer);
  }

  const settingsHead = document.createElement("h3");
  settingsHead.className = "mk-settings-head";
  settingsHead.textContent = "Settings";
  ui.mkDetail.append(settingsHead);

  if (builtin) {
    const note = document.createElement("p");
    note.className = "mk-note";
    note.textContent = "Its page controls live in YouTube Music, under YouTube modifications in the full panel.";
    ui.mkDetail.append(note);
    return;
  }
  if (!installed) {
    const note = document.createElement("p");
    note.className = "mk-note";
    note.textContent = "Add this to change its settings.";
    ui.mkDetail.append(note);
    return;
  }
  if (!(ext.settings || []).length) {
    const note = document.createElement("p");
    note.className = "mk-note";
    note.textContent = "No settings — it just works.";
    ui.mkDetail.append(note);
    return;
  }
  ui.mkDetail.append(mkBuildSettings(ext));
}

function mkApplyEmbedded(on) {
  mkEmbedOn = on;
  requestAnimationFrame(resizePages);
  if (ui.mk) ui.mk.hidden = !on;
  if (ui.mkOff) ui.mkOff.hidden = on;
  if (ui.embedSwitch) ui.embedSwitch.setAttribute("aria-checked", on ? "true" : "false");
}

function mkPersistEmbedded(on) {
  if (!chrome.storage || !chrome.storage.local) return;
  chrome.storage.local.set({
    [MK_EMBED_KEY]: on,
    // The content script watches this key to mount or remove the top-bar
    // launcher. Keeping both keys in one write avoids a half-switched state.
    [MK_PANEL_SURFACE_KEY]: on ? "popup" : "page",
  }, () => { void chrome.runtime.lastError; });
}

function mkLoadEmbedded() {
  if (!chrome.storage || !chrome.storage.local) {
    // Off by default: the embedded list only appears once the switch is turned on.
    mkApplyEmbedded(false);
    return;
  }
  chrome.storage.local.get([MK_EMBED_KEY, MK_PANEL_SURFACE_KEY], (data) => {
    void chrome.runtime.lastError;
    const saved = data && data[MK_EMBED_KEY];
    const surface = data && data[MK_PANEL_SURFACE_KEY];
    // No switch value yet: OFF. Only an explicit "popup" surface (the user
    // turned this on in an earlier build) shows the switch as on.
    const on = saved == null ? surface === "popup" : saved !== false;
    mkApplyEmbedded(on);
    const desired = on ? "popup" : "page";
    if (surface !== desired) {
      chrome.storage.local.set({ [MK_PANEL_SURFACE_KEY]: desired }, () => { void chrome.runtime.lastError; });
    }
  });
}

async function loadMarketplace(done) {
  if (!chrome.storage || !chrome.storage.local) {
    mkEnsureSelection();
    mkRenderTabs();
    mkRenderRows();
    if (done) done();
    return;
  }
  await window.AURORA_ADDONS.seedDefaults();
  chrome.storage.local.get([MK_REGISTRY_KEY, MK_SETTINGS_KEY], (data) => {
    void chrome.runtime.lastError;
    mkState.registry = (data && data[MK_REGISTRY_KEY]) || {};
    mkState.settings = (data && data[MK_SETTINGS_KEY]) || {};
    mkEnsureSelection();
    mkRenderTabs();
    if (ui.mkDetailView && ui.mkDetailView.classList.contains("open") && mkState.selected) mkRenderDetail();
    else if (ui.mkRows) mkRenderRows();
    if (done) done();
  });
}

if (ui.mkTabs) {
  if (ui.mkBack) ui.mkBack.addEventListener("click", mkCloseDetail);
  if (chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      let structural = false;
      if (changes[MK_REGISTRY_KEY]) {
        mkState.registry = changes[MK_REGISTRY_KEY].newValue || {};
        structural = true;
      }
      if (changes[MK_SETTINGS_KEY]) mkState.settings = changes[MK_SETTINGS_KEY].newValue || {};
      if (!structural) return;
      mkRenderTabs();
      if (ui.mkDetailView && ui.mkDetailView.classList.contains("open") && mkState.selected) mkRenderDetail();
      else mkRenderRows();
    });
  }
}

// The switch chooses the panel surface. On keeps the compact marketplace in
// the popup; off mounts the waffle in YouTube Music's top bar, next to Cast,
// and lets the full page marketplace open from there.
if (ui.embedSwitch) {
  ui.embedSwitch.addEventListener("click", () => {
    const next = !mkEmbedOn;
    mkApplyEmbedded(next);
    mkPersistEmbedded(next);
  });
}
if (ui.mkOffOpen) ui.mkOffOpen.addEventListener("click", mkOpenPanel);
mkLoadEmbedded();

/* ---- first paint -------------------------------------------------------- */
selectTab(activeTab);
window.addEventListener("resize", resizePages);
