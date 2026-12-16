"use strict";
const { AVAILABLE, APPLE_THEME_ID, DEFAULT_YT_PREFS, defaultEnabledFor } = window.AURORA_ADDONS;
const $ = (selector) => document.querySelector(selector);
const view = $("#view");
const storage = chrome.storage.local;
const site = "https://music.youtube.com/";
const mkState = { registry: {}, settings: {} };
const labels = {
  market: "Add-ons",
  installed: "Installed",
  settings: "Settings",
  updates: "What’s new",
  diagnostics: "Diagnostics",
  community: "Community",
};
const byId = (id) => AVAILABLE.find((ext) => ext.id === id);
const installed = (ext) => ext.id === APPLE_THEME_ID || !!mkState.registry[ext.id];
const enabled = (ext) => ext.id === APPLE_THEME_ID || !!mkState.registry[ext.id]?.enabled;
const page = () => location.hash.slice(1) || "market";
const motion = matchMedia("(prefers-reduced-motion:no-preference)");
let motionPreference = localStorage.getItem("marketMotion") || "system";
const motionEnabled = () =>
  motionPreference === "full" || (motionPreference === "system" && motion.matches);
function paintMotion() {
  document.documentElement.classList.toggle("still", !motionEnabled());
}
paintMotion();
motion.addEventListener("change", paintMotion);
const escapeHTML = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
let prefs,
  mode,
  layout,
  trackTab,
  snapshot,
  noticeTimer,
  category = "All",
  busy = false;
let lastPage = page(),
  previous = "market",
  previousScroll = 0;
function tell(message) {
  const bar = $("#notice");
  bar.textContent = message;
  bar.classList.add("show");
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => bar.classList.remove("show"), 3600);
}
function mkButton(text, action) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "mk-btn";
  btn.textContent = text;
  btn.onclick = action;
  return btn;
}
async function tabs() {
  return (await chrome.tabs.query({ url: site + "*" })).sort(
    (a, b) => Number(b.audible) - Number(a.audible) || b.lastAccessed - a.lastAccessed,
  );
}
async function send(tab, message) {
  try {
    return await chrome.tabs.sendMessage(tab.id, message);
  } catch {
    return null;
  }
}
async function broadcast(message) {
  const targets = await tabs();
  if (!targets.length) return false;
  const replies = await Promise.all(targets.map((tab) => send(tab, message)));
  if (replies.some((reply) => !reply?.ok))
    throw Error("Refresh YouTube Music to reconnect Aurora, then try again.");
  return true;
}
async function change(ext, action) {
  if (busy) return;
  const id = ext.id;
  if (mode === "low" && id === "ytmod-smooth-motion" && action !== "remove")
    return tell("Choose Normal or Ultra performance in Settings to use Aurora Flow.");
  if (action === "remove" && !confirm("Remove " + ext.name + " and its saved settings?")) return;
  busy = true;
  try {
    const on = action === "install" ? defaultEnabledFor(ext) : !enabled(ext);
    const message = {
      type: "ytmod-" + { install: "install", toggle: "setEnabled", remove: "uninstall" }[action],
      id,
      on,
    };
    if (!(await broadcast(message))) {
      const { ytmod_registry: reg = {}, ytmod_settings: settings = {} } = await storage.get([
        "ytmod_registry",
        "ytmod_settings",
      ]);
      if (action === "remove") {
        delete reg[id];
        delete settings[id];
      } else reg[id] = { installedAt: Date.now(), ...reg[id], version: ext.version, enabled: on };
      await storage.set({
        ytmod_registry: reg,
        ...(action === "remove" ? { ytmod_settings: settings } : {}),
      });
    }
    await load();
    render(false);
    tell(
      ext.name +
        (action === "remove"
          ? " removed."
          : action === "install"
            ? " installed" + (on ? "." : " and switched off.")
            : on
              ? " enabled."
              : " disabled."),
    );
  } catch (e) {
    tell(e.message);
  } finally {
    busy = false;
  }
}
let saves = Promise.resolve();
function mksaveValues(ext, values) {
  const data = structuredClone(values);
  mkState.settings[ext.id] = data;
  if (ext.id === "ytmod-winter") paintLights();
  saves = saves
    .then(async () => {
      if (!(await broadcast({ type: "ytmod-saveSettings", id: ext.id, values: data }))) {
        const { ytmod_settings: all = {} } = await storage.get("ytmod_settings");
        await storage.set({ ytmod_settings: { ...all, [ext.id]: data } });
      }
    })
    .catch((e) => {
      tell(e.message);
      return load();
    });
  return saves;
}
function fileControl(el, values, sync) {
  const file = document.createElement("input");
  file.type = "file";
  file.accept = "image/*";
  file.hidden = true;
  const pick = mkButton("Choose image", () => file.click()),
    clear = mkButton("Clear", () => save(null));
  function paint() {
    pick.textContent = values.customBg ? "Replace image" : "Choose image";
    clear.hidden = !values.customBg;
  }
  async function save(blob) {
    pick.disabled = clear.disabled = true;
    try {
      let image = "";
      if (blob) {
        if (blob.size > 25 * 1024 * 1024) throw Error("Choose an image under 25 MB.");
        const bitmap = await createImageBitmap(blob);
        const canvas = document.createElement("canvas"),
          scale = Math.min(1, 2560 / Math.max(bitmap.width, bitmap.height));
        canvas.width = bitmap.width * scale;
        canvas.height = bitmap.height * scale;
        canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        bitmap.close();
        image = canvas.toDataURL("image/webp", 0.91);
      }
      if (!(await broadcast({ type: "aurora-background", image, name: blob?.name })))
        throw Error("Open YouTube Music to change the background.");
      values.customBg = !!image;
      await mksaveValues(byId("ytmod-dynamic"), values);
      sync();
      paint();
    } catch (e) {
      tell(e.message);
    } finally {
      pick.disabled = clear.disabled = false;
      file.value = "";
    }
  }
  file.onchange = () => {
    if (file.files.length) save(file.files[0]);
  };
  el.append(pick, clear, file);
  paint();
}
function action(ext) {
  if (ext.id === APPLE_THEME_ID) return "";
  if (!installed(ext))
    return (
      '<button class="install" data-act="install" data-id="' +
      ext.id +
      '" aria-label="Add ' +
      escapeHTML(ext.name) +
      '">Add</button>'
    );
  return (
    '<button class="switch" data-act="toggle" data-id="' +
    ext.id +
    '" role="switch" aria-label="Enable ' +
    escapeHTML(ext.name) +
    '" aria-checked="' +
    enabled(ext) +
    '"></button>'
  );
}
// Group by the part of YouTube Music people want to change. The catalog
// keeps its extension/theme/snippet types for the embedded panel.
const groupsByUse = {
  Lyrics: ["ytmod-spicy-lyrics", "ytmod-pip-lyrics"],
  Appearance: [
    APPLE_THEME_ID,
    "ytmod-dynamic",
    "ytmod-winter",
    "ytmod-animated-art",
    "ytmod-smooth-motion",
    "snippet-centered-home",
    "snippet-npv-panel",
  ],
  Playback: ["ytmod-sleep-timer", "ytmod-next-up", "snippet-arrow-seek", "snippet-gapless-playback"],
  Tools: ["ytmod-song-notes", "snippet-track-toast"],
};
function groupFor(ext) {
  return Object.keys(groupsByUse).find((group) => groupsByUse[group].includes(ext.id)) || "Tools";
}
function setupSummary() {
  const added = AVAILABLE.filter((ext) => installed(ext) && ext.id !== APPLE_THEME_ID);
  const active = added.filter(enabled).length;
  return (
    '<div class="setup-summary"><span>' +
    active +
    " on</span><span>" +
    (added.length - active) +
    " off</span><span>1 built-in</span></div>"
  );
}
function toolbar() {
  return (
    '<div class="filters">' +
    ["All", ...Object.keys(groupsByUse)]
      .map(
        (name) =>
          '<button data-filter="' +
          name +
          '" aria-pressed="' +
          (category === name) +
          '">' +
          name +
          "</button>",
      )
      .join("") +
    "<span></span>" +
    ["market", "list"]
      .map(
        (id, i) =>
          '<button class="layout" aria-label="' +
          (i ? "List" : "Grid") +
          ' view" data-layout="' +
          id +
          '" aria-pressed="' +
          (layout === id) +
          '">' +
          icon(id) +
          "</button>",
      )
      .join("") +
    "</div>"
  );
}
function collection() {
  const selected = AVAILABLE.filter(
    (ext) =>
      (page() !== "installed" || installed(ext)) && (category === "All" || category === groupFor(ext)),
  );
  const order = [
    "ytmod-spicy-lyrics",
    "ytmod-dynamic",
    "ytmod-winter",
    "apple-music",
    "ytmod-animated-art",
    "ytmod-smooth-motion",
  ];
  const rank = (ext) => (order.includes(ext.id) ? order.indexOf(ext.id) : 99);
  selected.sort((a, b) => rank(a) - rank(b));
  if (!selected.length)
    return '<div class="empty"><h2>No installed add-ons in this category</h2><button id="reset">All add-ons</button></div>';
  return (
    '<div class="collection ' +
    layout +
    '-view">' +
    selected
      .map(
        (ext) =>
          '<article data-card="' +
          ext.id +
          '"><a href="#' +
          ext.id +
          '">' +
          cover(ext) +
          '<div class="about"><h3>' +
          ext.name +
          "</h3><span>" +
          groupFor(ext) +
          (ext.id === APPLE_THEME_ID
            ? " · Built in"
            : installed(ext)
              ? " · " + (enabled(ext) ? "Enabled" : "Off")
              : "") +
          "</span><p>" +
          escapeHTML(visuals[ext.id]?.[2] || ext.description) +
          "</p></div></a>" +
          action(ext) +
          "</article>",
      )
      .join("") +
    "</div>"
  );
}
function browse() {
  return (page() === "installed" ? setupSummary() : "") + toolbar() + collection();
}
function animateCards() {
  const old = new Map(
    [...view.querySelectorAll("article")].map((el) => [el.dataset.card, [el, el.getBoundingClientRect()]]),
  );
  const node = $(".collection,.empty");
  node.outerHTML = collection();
  if (!motionEnabled()) return;
  for (const el of view.querySelectorAll("article")) {
    const id = el.dataset.card,
      r = el.getBoundingClientRect(),
      s = old.get(id)?.[1];
    old.delete(id);
    el.animate(
      [
        {
          opacity: s ? 0.8 : 0,
          transform: s
            ? "translate(" + (s.left - r.left) + "px," + (s.top - r.top) + "px)"
            : "translateY(18px)",
        },
        { opacity: 1, transform: "none" },
      ],
      { duration: 420, easing: "cubic-bezier(.19,.8,.24,1)" },
    );
  }
  for (const [el, r] of old.values()) {
    el.inert = true;
    el.classList.add("ghost");
    Object.assign(el.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px" });
    document.body.append(el);
    el.animate([{ opacity: 1 }, { opacity: 0, transform: "translateY(-15px) scale(.97)" }], {
      duration: 175,
      fill: "forwards",
    }).onfinish = () => el.remove();
  }
}
const applePrefs = {
  "Player bar": {
    darkBar: "Dark frosted player bar",
    customIcons: "Custom icons",
    playCircle: "Circle behind play and pause",
    dock: "Center playback controls",
    compact: "Compact header and player",
    volume: "Always show volume",
  },
  "Song view": { songWide: "Wider lyrics column", songTabs: "Sliding tab indicator" },
  Appearance: {
    font: "Spicy Lyrics font",
    scale: "Interface text size",
    glassChrome: "Glass top bar and sidebar",
  },
};
const sitePrefs = {
  "Song view": {
    songLayout: "Player layout",
    smoothProgress: "Smooth progress bar",
    noDividers: "Hide dividers",
  },
  Home: {
    noChips: "Hide filter chips",
    tightHome: "Compact spacing",
    noCaptions: "Hide captions",
    wideShelves: "Wider shelves",
    smallTitles: "Smaller headings",
  },
  Library: { libHideEmpty: "Hide empty playlists", libBig: "Larger covers", libWide: "Wider library" },
  Explore: {
    exploreWide: "Wider shelves",
    exploreMoods: "Compact moods grid",
    exploreNoShortcuts: "Hide shortcuts",
  },
};
function row(key, label) {
  const control =
    key === "songLayout"
      ? '<select data-pref="songLayout">' +
        ["Default", "Lyrics left", "Lyrics only", "Cover art only"]
          .map((n, i) => {
            const value = ["default", "split", "lyrics", "art"][i];
            return (
              '<option value="' +
              value +
              '" ' +
              (prefs[key] === value ? "selected" : "") +
              ">" +
              n +
              "</option>"
            );
          })
          .join("") +
        "</select>"
      : key === "scale"
        ? '<input type="range" min="0.85" max="1.2" step="0.05" value="' +
          prefs.scale +
          '" data-pref="scale"><output>' +
          Math.round(100 * prefs.scale) +
          "%</output>"
        : '<button class="switch" role="switch" data-pref="' +
          key +
          '" aria-label="' +
          label +
          '" aria-checked="' +
          prefs[key] +
          '"></button>';
  return '<label class="pref"><span>' + label + "</span>" + control + "</label>";
}
function groups(data) {
  return Object.entries(data)
    .map(
      ([name, items]) =>
        '<section class="section"><h2>' +
        name +
        "</h2>" +
        Object.entries(items)
          .map(([k, l]) => row(k, l))
          .join("") +
        "</section>",
    )
    .join("");
}
async function pref(key, value) {
  prefs[key] = value;
  const latest = await storage.get("ytmod_youtube_prefs");
  await storage.set({
    ytmod_youtube_prefs: { ...DEFAULT_YT_PREFS, ...latest.ytmod_youtube_prefs, [key]: value },
    ytmod_youtube_defaults_rev: 1,
  });
}
function settings() {
  return (
    '<div class="narrow"><section class="section"><h2>Playback & effects</h2><label class="pref"><span>Performance<small>Low turns off Aurora Flow and reduces background effects.</small></span><select id="performance">' +
    ["ultra", "normal", "low"]
      .map(
        (n) =>
          "<option " +
          (n === mode ? "selected" : "") +
          ' value="' +
          n +
          '">' +
          n[0].toUpperCase() +
          n.slice(1) +
          "</option>",
      )
      .join("") +
    "</select></label></section>" +
    groups(sitePrefs) +
    '<section class="section"><h2>Add-ons page</h2><label class="pref"><span>Motion<small>Controls transitions, moving backgrounds and video previews.</small></span><select id="market-motion">' +
    Object.entries({ system: "Use system setting", full: "Full motion", reduce: "Reduced motion" })
      .map(
        ([key, label]) =>
          '<option value="' +
          key +
          '" ' +
          (key === motionPreference ? "selected" : "") +
          ">" +
          label +
          "</option>",
      )
      .join("") +
    "</select></label>Aurora Lyrics " +
    chrome.runtime.getManifest().version +
    "</section></div>"
  );
}
// Only rearrange the full-tab controls. Keep their shared bindings, conditional
// visibility and defaults intact, including any new settings added to the catalog.
const settingsLayout = {
  "ytmod-spicy-lyrics": {
    "Lyric renderers": [
      "wordRenderer",
      "lineRenderer",
      "braccatoLetterWave",
      "braccatoGlow",
      "braccatoSatoshi",
    ],
    "Text & readability": ["size", "legibilityBackdrop", "fadePreviousLines", "autoTranslate"],
    Fullscreen: ["fullscreenLyricsGradient", "fullscreenInPage"],
    Scrolling: ["smoothScrolling", "scrollLeadEnabled", "scrollLeadMs"],
  },
  "ytmod-dynamic": {
    Artwork: ["kawarpCoverArtOnly", "artworkAccent"],
    "Color & light": ["brightness", "contrast", "saturation"],
    "Movement & texture": ["warpIntensity", "blurPasses", "dithering"],
    "Audio reaction": ["audioReactive", "audioReactiveThreshold"],
  },
  "ytmod-winter": {
    Snowfall: ["pageSnow", "intensity", "wind"],
    "Cold Lyrics": ["coldLyrics", "coldLyricsAllSongs"],
    Decorations: ["lights"],
  },
  "ytmod-next-up": { "Queue preview": ["showArt"] },
  "snippet-npv-panel": { "Panel appearance": ["kawarp"] },
  "snippet-arrow-seek": { "Keyboard seeking": ["step"] },
  "snippet-gapless-playback": { "Silence trimming": ["trimSilence", "trimEndSilence"] },
};
function settingsSections(ext) {
  const block = mkBuildSettings(ext, fileControl);
  const rows = new Map(
    [...block.querySelectorAll(":scope > [data-setting]")].map((row) => [row.dataset.setting, row]),
  );
  const sections = [];
  function add(title, keys) {
    const section = document.createElement("section");
    section.className = "setting-group";
    const heading = document.createElement("h3");
    heading.textContent = title;
    section.append(heading);
    for (const key of keys) {
      if (!rows.has(key)) continue;
      section.append(rows.get(key));
      rows.delete(key);
    }
    if (section.childElementCount > 1) sections.push(section);
  }
  for (const [title, keys] of Object.entries(settingsLayout[ext.id] || {})) add(title, keys);
  add("Options", [...rows.keys()]);
  block.querySelectorAll(":scope > h3").forEach((heading) => heading.remove());
  block.prepend(...sections);
  return block;
}
function detail(ext) {
  const builtin = ext.id === APPLE_THEME_ID,
    added = installed(ext);
  const hasControls = builtin || (added && ext.settings?.length);
  const adjustable = hasControls && (builtin || ext.settings.length > 3);
  const actions = builtin
    ? ""
    : '<div class="actions">' +
      action(ext) +
      (added
        ? "<span>" +
          (enabled(ext) ? "Enabled" : "Disabled") +
          '</span><button class="remove" data-act="remove" data-id="' +
          ext.id +
          '">Remove</button>'
        : "") +
      "</div>";
  const info =
    '<div class="info"><small>' +
    groupFor(ext) +
    (builtin ? " · Built in" : "") +
    (ext.author && ext.author !== "Aurora Lyrics" ? " · " + escapeHTML(ext.author) : "") +
    "</small><h2>" +
    escapeHTML(ext.name) +
    "</h2><p>" +
    escapeHTML(
      ext.id === "ytmod-winter"
        ? "Bring snowfall to YouTube Music and fullscreen lyrics. Turn on Winter to decorate the Add-ons page, too."
        : ext.description,
    ) +
    "</p>" +
    actions +
    (ext.disclaimer ? '<p class="disclaimer">' + escapeHTML(ext.disclaimer) + "</p>" : "") +
    "</div>";
  view.innerHTML =
    '<div class="detail ' +
    (adjustable ? "editor" : "compact-detail") +
    '"><div class="spot">' +
    cover(ext) +
    (adjustable ? info : "") +
    '</div><div class="options">' +
    (adjustable ? "" : info) +
    '<div id="controls"></div></div></div>';
  const controls = $("#controls");
  if (builtin) controls.innerHTML = groups(applePrefs);
  else if (hasControls) controls.append(settingsSections(ext));
}

function mkRenderDetail() {
  render(false);
}
async function releases() {
  const res = await fetch(chrome.runtime.getURL("changelog.json"));
  const { releases } = await res.json();
  if (page() !== "updates") return;
  const notes = (items, label) =>
    !items?.length
      ? ""
      : "<h3>" +
        label +
        "</h3><ul>" +
        items
          .map((item) => {
            const text = typeof item === "string" ? item : item.text || item.title;
            return (
              "<li>" +
              escapeHTML(text)
                .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
                .replace(/\[([^\]]+)\]\(https?:\/\/[^)]+\)/g, "$1") +
              "</li>"
            );
          })
          .join("") +
        "</ul>";
  let expanded = false;
  view.innerHTML =
    '<div class="timeline">' +
    releases
      .map((r, index) => {
        const body = notes(r.features, "New features") + notes(r.improvements, "Improvements") + notes(r.fixes, "Fixes");
        const date = new Date(r.date + "T12:00:00");
        const stamp = isNaN(date)
          ? escapeHTML(r.date)
          : date.toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" });
        const open = body && !expanded;
        if (open) expanded = true;
        return (
          '<section><div class="stamp"><b>v' +
          escapeHTML(r.version) +
          "</b><time>" +
          stamp +
          "</time></div>" +
          (body
            ? "<details " +
              (open ? "open" : "") +
              "><summary>" +
              escapeHTML(r.title) +
              icon("right") +
              "</summary>" +
              body +
              "</details>"
            : "<h2>" + escapeHTML(r.title) + "</h2>") +
          "</section>"
        );
      })
      .join("") +
    "</div>";
}
function diagnostics() {
  const s = snapshot;
  const connection = s ? "Connected" : trackTab ? "Refresh YouTube Music" : "YouTube Music is closed";
  const installedIds = Object.keys(mkState.registry);
  const groups = {
    Playback: {
      Track: s?.track?.title || "Nothing playing",
      Artist: s?.track?.artist || "—",
      Player: s?.track?.title ? (s.paused ? "Paused" : "Playing") : "Idle",
    },
    Lyrics: {
      "Lyrics renderer":
        { amll: "Apple Music", braccato: "Better Lyrics", standard: "Spicy Lyrics" }[s?.renderer] ||
        s?.renderer ||
        "—",
      "Lyrics panel": s ? (s.panel ? "Mounted" : "Inactive") : "—",
      Viewport: s?.viewport || "—",
    },
    Extension: {
      Version: chrome.runtime.getManifest().version,
      Performance: mode,
      "Installed add-ons": installedIds.length,
      "Enabled add-ons": installedIds.filter((id) => mkState.registry[id].enabled).length,
    },
  };
  const error = s?.error?.text || s?.error?.message;
  const stats = { "YouTube Music": connection, ...groups, "Last error": error || "None" };
  view.innerHTML =
    '<div class="report"><div class="health ' +
    (s ? "online" : "") +
    '"><div><small>YouTube Music</small><h2>' +
    connection +
    '</h2></div><button id="copy">Copy diagnostics</button></div>' +
    '<div class="checks">' +
    Object.entries(groups)
      .map(
        ([title, rows]) =>
          "<section><h3>" +
          title +
          "</h3><dl>" +
          Object.entries(rows)
            .map(([key, value]) => "<dt>" + key + "</dt><dd>" + escapeHTML(value) + "</dd>")
            .join("") +
          "</dl></section>",
      )
      .join("") +
    "</div>" +
    '<div class="issue"><h3>Last error</h3><p>' +
    escapeHTML(error || (s ? "No errors reported." : "Connect a YouTube Music tab to see player errors.")) +
    "</p></div></div>";

  $("#copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(stats, null, 2));
      tell("Diagnostics copied.");
    } catch {
      tell("Clipboard unavailable.");
    }
  };
}
let lastPlayer = "";
async function poll() {
  if (document.hidden) return;
  const list = await tabs();
  trackTab = list[0];
  snapshot = trackTab ? await send(trackTab, { type: "ytmod-diagnostics" }) : null;
  const t = snapshot?.track;
  updateBackdrop(t?.art);
  const signature = JSON.stringify([
    t,
    snapshot?.paused,
    trackTab?.id,
    !!snapshot,
    snapshot?.renderer,
    snapshot?.panel,
    snapshot?.error?.at,
  ]);
  if (lastPlayer === signature) return;
  lastPlayer = signature;
  const player = $("#player");
  if (t?.title) {
    player.innerHTML =
      '<button class="song" data-play="open"><span class="artwork">' +
      icon("music") +
      "</span><span><b>" +
      escapeHTML(t.title) +
      "</b><small>" +
      escapeHTML(t.artist) +
      '</small></span></button><div class="playback"><button aria-label="Previous track" data-play="prev">' +
      icon("prev") +
      '</button><button aria-label="' +
      (snapshot.paused ? "Play" : "Pause") +
      '" data-play="toggle">' +
      icon(snapshot.paused ? "play" : "pause") +
      '</button><button aria-label="Next track" data-play="next">' +
      icon("next") +
      "</button></div>";
    player.style.removeProperty("--art");
    if (/^https:\/\//.test(t.art)) {
      const img = new Image();
      img.alt = "";
      img.referrerPolicy = "no-referrer";
      img.src = t.art;
      img.onload = () => {
        if (lastPlayer === signature) {
          $(".artwork").replaceChildren(img);
          player.style.setProperty("--art", "url(" + JSON.stringify(img.src) + ")");
        }
      };
    }
  } else {
    player.style.removeProperty("--art");
    player.innerHTML =
      '<button class="openMusic" data-play="open">' +
      icon("music") +
      "<span>" +
      (trackTab && !snapshot ? "Refresh music tab" : "YouTube Music") +
      "</span>" +
      icon("external") +
      "</button>";
  }
  if (lastPage === "diagnostics") diagnostics();
}
async function playback(cmd) {
  if (cmd === "open") {
    if (!trackTab) return chrome.tabs.create({ url: site });
    await chrome.windows.update(trackTab.windowId, { focused: true });
    await chrome.tabs.update(trackTab.id, { active: true });
    return;
  }
  if (!trackTab || !(await send(trackTab, { type: "aurora-player", command: cmd }))?.ok)
    tell("Open a song in YouTube Music first.");
  setTimeout(poll, 280);
}
async function load() {
  const data = await storage.get([
    "ytmod_registry",
    "ytmod_settings",
    "ytmod_youtube_prefs",
    "ytmod_performance_mode",
    "marketLayout",
  ]);
  mkState.registry = data.ytmod_registry || {};
  mkState.settings = data.ytmod_settings || {};
  prefs = { ...DEFAULT_YT_PREFS, ...data.ytmod_youtube_prefs };
  mode = data.ytmod_performance_mode || "ultra";
  layout = data.marketLayout || "market";
}
const gate = $("#discord-gate");
const channels = {
  tools: "https://discord.com/channels/1562268121857794089/1566562075222867978",
  syncs: "https://discord.com/channels/1562268121857794089/1566239584306733187",
};
// Public, approved syncs only. Cache within this page to keep navigation cheap.
let communityRead,
  communityExpiry = 0;
async function communityData(path) {
  const response = await fetch("https://api.aurora-lyrics.com/v1/" + path, {
    credentials: "omit",
    signal: AbortSignal.timeout(6500),
  });
  if (!response.ok) throw Error("Community unavailable");
  const { data } = await response.json();
  if (!data) throw Error("Missing community data");
  return data;
}
async function readCommunity() {
  const stats = await communityData("stats");
  // Older workers return only the newest track. Merge the first page of
  // public profiles until recentTracks is available. Never fan out beyond 10.
  if (!Array.isArray(stats.recentTracks)) {
    const profiles = await Promise.allSettled(
      (stats.makers || []).slice(0, 10).map(async (maker) => {
        const profile = await communityData("profile/" + encodeURIComponent(maker.id));
        return profile.songs.map((song) => ({ ...song, maker }));
      }),
    );
    stats.recentTracks = [
      stats.latest,
      ...profiles.flatMap((p) => (p.status === "fulfilled" ? p.value : [])),
    ].filter(Boolean);
  }
  return stats;
}
function profileLink(maker) {
  try {
    const url = new URL(maker.url);
    if (url.origin === "https://aurora-lyrics.com") return escapeHTML(url.href);
  } catch {}
  return "https://aurora-lyrics.com/";
}
function syncTile(track) {
  const title = escapeHTML(track.title || "Untitled");
  const artist = escapeHTML((track.artist || "").replace(/ - Topic$/i, ""));
  const maker = track.maker;
  const credit = maker?.username
    ? '<a class="sync-credit" target="_blank" rel="noopener noreferrer" href="' +
      profileLink(maker) +
      '">By ' +
      escapeHTML(maker.username) +
      "</a>"
    : "";
  return (
    '<div class="sync-tile"><a href="https://music.youtube.com/watch?v=' +
    track.videoId +
    '" target="_blank" rel="noopener noreferrer"><div class="sync-cover">' +
    icon("music") +
    '<img loading="lazy" referrerpolicy="no-referrer" alt="" src="https://i.ytimg.com/vi/' +
    track.videoId +
    '/hqdefault.jpg"><i>' +
    icon("play") +
    '</i></div><strong title="' +
    title +
    '">' +
    title +
    "</strong><span>" +
    artist +
    "</span></a>" +
    credit +
    "</div>"
  );
}
async function tintSpotlight(avatar) {
  try {
    await avatar.decode();
    if (!avatar.isConnected) return;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 24;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(avatar, 0, 0, 24, 24);
    const pixels = ctx.getImageData(0, 0, 24, 24).data;
    const rgb = [0, 0, 0];
    // Favor colorful pixels within the visible circular crop over shadows and highlights.
    for (let i = 0; i < pixels.length; i += 4) {
      const x = ((i / 4) % 24) - 11.5,
        y = Math.floor(i / 96) - 11.5;
      if (x * x + y * y > 144) continue;
      const [r, g, b, a] = pixels.subarray(i, i + 4);
      const weight = a * (Math.max(r, g, b) - Math.min(r, g, b) + 5);
      rgb[0] += r * weight;
      rgb[1] += g * weight;
      rgb[2] += b * weight;
    }
    const peak = Math.max(...rgb);
    if (peak)
      avatar.parentElement.style.setProperty(
        "--avatar-rgb",
        rgb.map((c) => Math.round((210 * c) / peak)).join(" "),
      );
  } catch {
    // Keep the neutral background for unreadable or missing avatars.
  }
}

function communitySkeleton() {
  const tile = '<div class="sync-tile"><div class="sync-cover"></div><i></i><i></i><i></i></div>';
  return (
    '<div class="sync-heading"><h2>Recently synced</h2><span></span></div>' +
    '<div class="sync-strip" aria-hidden="true">' +
    tile.repeat(5) +
    "</div>" +
    '<div class="sync-maker" aria-hidden="true"><i></i><i></i></div>'
  );
}

async function fillCommunity(root) {
  root.setAttribute("aria-busy", "true");
  root.setAttribute("aria-label", "Community syncs");
  root.innerHTML = communitySkeleton();
  try {
    if (!communityRead || Date.now() > communityExpiry) {
      communityExpiry = Date.now() + 300000;
      communityRead = readCommunity().catch((error) => {
        communityRead = null;
        throw error;
      });
    }
    const data = await communityRead;
    if (!root.isConnected) return;
    const seen = new Set();
    const tracks = data.recentTracks
      .filter((t) => /^[\w-]{11}$/.test(t?.videoId))
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .filter((t) => !seen.has(t.videoId) && seen.add(t.videoId))
      .slice(0, 12);
    const count = (value, word) =>
      Number(value).toLocaleString() + " " + word + (Number(value) === 1 ? "" : "s");
    const maker = data.topMaker;
    let spotlight = "";
    if (maker) {
      const avatar = /^https:\/\/cdn\.discordapp\.com\/avatars\//.test(maker.avatar)
        ? '<img alt="" crossorigin="anonymous" referrerpolicy="no-referrer" src="' +
          escapeHTML(maker.avatar) +
          '">'
        : "";
      spotlight =
        '<a class="sync-maker" target="_blank" rel="noopener noreferrer" href="' +
        profileLink(maker) +
        '">' +
        avatar +
        "<span><small>Contributor spotlight</small><b>" +
        escapeHTML(maker.username) +
        "</b></span><span>" +
        count(maker.syncs, "sync") +
        " · " +
        count(maker.views, "view") +
        "</span>" +
        icon("external") +
        "</a>";
    }
    root.innerHTML =
      '<div class="sync-heading"><h2>Recently synced</h2><span>' +
      count(data.totals.syncs, "sync") +
      " · " +
      count(data.totals.makers, "contributor") +
      '</span><div><button aria-label="Previous songs">' +
      icon("left") +
      '</button><button aria-label="Next songs">' +
      icon("right") +
      "</button></div></div>" +
      '<div class="sync-strip">' +
      (tracks.map(syncTile).join("") || "No published syncs yet.") +
      "</div>" +
      spotlight;
    for (const img of root.querySelectorAll("img")) img.onerror = () => img.remove();
    const avatar = root.querySelector(".sync-maker img");
    if (avatar) tintSpotlight(avatar);
    const strip = root.querySelector(".sync-strip");
    const [prev, next] = root.querySelectorAll("button");
    const update = () => {
      prev.disabled = strip.scrollLeft < 2;
      next.disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 2;
      prev.parentElement.hidden = strip.scrollWidth <= strip.clientWidth + 2;
    };
    for (const button of [prev, next])
      button.onclick = () =>
        strip.scrollBy({
          left: strip.clientWidth * (button === prev ? -1 : 1),
          behavior: motionEnabled() ? "smooth" : "instant",
        });
    strip.onscroll = update;
    const resize = new ResizeObserver(() => {
      if (!root.isConnected) return resize.disconnect();
      update();
    });
    resize.observe(strip);
    update();
  } catch {
    if (!root.isConnected) return;
    root.innerHTML = 'Couldn’t load community syncs. <button class="sync-retry">Try again</button>';
    root.querySelector("button").onclick = () => fillCommunity(root);
  } finally {
    root.removeAttribute("aria-busy");
  }
}
function community() {
  function row(symbol, name, note, destination) {
    const member = Object.hasOwn(channels, destination);
    const tag = member ? "button" : "a";
    const attrs = member
      ? 'data-channel="' + destination + '" aria-haspopup="dialog"'
      : 'href="' + destination + '" target="_blank" rel="noopener noreferrer"';
    return (
      "<" +
      tag +
      " " +
      attrs +
      ">" +
      icon(symbol) +
      "<span>" +
      name +
      "<small>" +
      note +
      "</small></span>" +
      icon(member ? "right" : "external") +
      "</" +
      tag +
      ">"
    );
  }
  return (
    '<div id="sync-feed"></div><div class="community-links"><div><h2>Get involved</h2><section>' +
    row("globe", "Aurora Lyrics", "aurora-lyrics.com", "https://aurora-lyrics.com/") +
    row("community", "Join our Discord", "Meet other listeners and lyric syncers", $("#join-server").href) +
    "</section></div><div><h2>Discord channels</h2><section>" +
    row("channel", "Extra Tools", "Find tools shared in our Discord", "tools") +
    row("music", "Apply to create community syncs", "Help time lyrics to your favourite songs", "syncs") +
    "</section></div></div>"
  );
}
gate.addEventListener("click", (event) => {
  if (event.target === gate || event.target.closest("#open-channel")) gate.close();
});
view.addEventListener("click", (event) => {
  const key = event.target.closest("[data-channel]")?.dataset.channel;
  if (!Object.hasOwn(channels, key)) return;
  const link = $("#open-channel");
  link.href = channels[key];
  link.textContent = key === "tools" ? "Open Extra Tools" : "Open applications";
  gate.showModal();
});

function render(scroll = true) {
  if (page() !== lastPage) return;
  const id = page(),
    ext = byId(id);
  if (!ext && !labels[id]) {
    location.replace("#market");
    return;
  }
  document.body.classList.toggle("winter-scene", id === "ytmod-winter");
  document.body.classList.toggle("winter-active", enabled(byId("ytmod-winter")));
  paintLights();
  $("#back").hidden = !ext;
  $("h1").textContent = ext ? labels[previous] || "Add-ons" : labels[id];
  document.title = (ext?.name || labels[id]) + " · Aurora Lyrics";
  for (const link of document.querySelectorAll("aside nav a")) {
    if (link.hash === "#" + (ext ? previous : id)) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  if (ext) detail(ext);
  else if (id === "community") {
    view.innerHTML = community();
    fillCommunity($("#sync-feed"));
  } else if (id === "settings") view.innerHTML = settings();
  else if (id === "updates") {
    view.replaceChildren();
    releases().catch(() => tell("Could not read the changelog."));
  } else if (id === "diagnostics") diagnostics();
  else view.innerHTML = browse();
  syncVideos();
  if (scroll) window.scrollTo(0, 0);
}
history.scrollRestoration = "manual";
// Move live elements only. Snapshot transitions freeze hit testing and blend
// the old page into the new one, including the translucent background.
const main = $("main");
let leaving = null;

// The sidebar stays interactive. Reuse the outgoing animation on rapid clicks
// and read the latest destination only when the old content has finished moving.

const resting = { transform: "translateY(0px)", filter: "blur(0px)", opacity: 1 };
function stopMotion() {
  const style = getComputedStyle(main);
  const frame = { transform: style.transform, filter: style.filter, opacity: style.opacity };
  main.getAnimations().forEach((a) => a.cancel());
  leaving = null;
  main.inert = false;
  return frame;
}
function arrive(start = { transform: "translateY(20px)", filter: "blur(6px)", opacity: 0 }) {
  main.animate([start, resting], {
    duration: 380,
    easing: "cubic-bezier(.2,.65,.25,1)",
    fill: "backwards",
  });
}
function navigate() {
  if (gate.open) gate.close();
  const animate = motionEnabled() && !document.hidden;
  if (page() === lastPage) {
    if (leaving) {
      const frame = stopMotion();
      if (animate) arrive(frame);
    }
    return;
  }
  if (leaving) return;
  const start = stopMotion();
  if (!animate) return showPage();
  main.inert = true;
  const exit = (leaving = main.animate(
    [start, { transform: "translateY(-18px)", filter: "blur(6px)", opacity: 0 }],
    { duration: 235, easing: "cubic-bezier(.4,0,.65,1)", fill: "both" },
  ));
  exit.onfinish = () => {
    if (leaving !== exit) return;
    stopMotion();
    showPage();
    if (motionEnabled() && !document.hidden) {
      arrive();
      const cover = view.querySelector(".spot .cover");
      cover?.animate([{ transform: "scale(.94)" }, { transform: "scale(1)" }], {
        duration: 480,
        easing: "cubic-bezier(.2,.75,.25,1)",
      });
    }
  };
}

function showPage() {
  const id = page(),
    from = lastPage;
  if (id === from) return;
  const returning = byId(from) && previous === id;
  if (byId(id) && labels[from]) {
    previous = from === "installed" ? "installed" : "market";
    previousScroll = previous === from ? scrollY : 0;
  }
  if (!returning && !byId(id)) {
    category = "All";
  }
  lastPage = id;
  view.getAnimations().forEach((animation) => animation.cancel());
  render();
  if (returning) scrollTo(0, previousScroll);
}

document.addEventListener("click", async (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const d = b.dataset;
  if (d.act) return change(byId(d.id), d.act);
  if (d.filter || d.layout) {
    if (d.filter) category = d.filter;
    if (d.layout) {
      if (layout === d.layout) return;
      layout = d.layout;
      storage.set({ marketLayout: layout });
    }
    for (const btn of document.querySelectorAll(".filters button"))
      btn.setAttribute("aria-pressed", btn.dataset.filter === category || btn.dataset.layout === layout);
    if (d.layout) switchLayout();
    else animateCards();
    return;
  }
  if (d.play) playback(d.play).catch(() => tell("Reopen YouTube Music to reconnect."));
  if (d.pref) {
    const v = !prefs[d.pref];
    b.setAttribute("aria-checked", v);
    await pref(d.pref, v);
  }
  if (b.id === "back") {
    if (history.state?.fromMarket) history.back();
    else location.hash = previous;
  }
  if (b.id === "reset") {
    category = "All";
    location.hash = "market";
  }
});
document.addEventListener("change", async (e) => {
  const el = e.target;
  if (el.dataset.pref) await pref(el.dataset.pref, el.type === "range" ? +el.value : el.value);
  if (el.id === "market-motion") {
    motionPreference = el.value;
    localStorage.setItem("marketMotion", motionPreference);
    paintMotion();
    animateBackdrop();
    syncVideos();
  }
  if (el.id === "performance") {
    try {
      if (!(await broadcast({ type: "ytmod-performance", mode: el.value })))
        await storage.set({ ytmod_performance_mode: el.value });
      mode = el.value;
      animateBackdrop();
      syncVideos();
    } catch (err) {
      el.value = mode;
      tell(err.message);
    }
  }
});
document.addEventListener("input", (e) => {
  if (e.target.dataset.pref === "scale")
    e.target.nextElementSibling.value = Math.round(e.target.value * 100) + "%";
});
document.onkeydown = (e) => {
  if (e.key === "Escape" && byId(page())) $("#back").click();
};
function navigation(items) {
  return items
    .map(
      (id) =>
        '<a href="#' +
        id +
        '" aria-label="' +
        labels[id] +
        '">' +
        icon(id) +
        "<span>" +
        labels[id] +
        "</span></a>",
    )
    .join("");
}

function enterView() {
  if (!motionEnabled()) return;
  const ease = "cubic-bezier(.18,.78,.2,1)";
  view.animate([{ transform: "translateY(38px)" }, { transform: "none" }], {
    duration: 410,
    easing: ease,
  });
  // A short stagger keeps the new page at full brightness while its rows settle.
  const parts = view.querySelectorAll(
    ".collection article, .narrow > .section, .report > *, .setting-group, #controls > .section",
  );
  let index = 0;
  for (const item of parts) {
    const rect = item.getBoundingClientRect();
    if (rect.top > innerHeight || rect.bottom < 0) continue;
    item.animate([{ transform: "translateY(24px)" }, { transform: "none" }], {
      duration: 360,
      easing: ease,
      delay: Math.min(index++, 6) * 21,
      fill: "backwards",
    });
  }
}
// Follow Winter's garland preference even when its player effects are off.
function paintLights() {
  const garland = $("#garland");
  garland.dataset.lights = mkValuesFor(byId("ytmod-winter")).lights;
  if (garland.childElementCount) return;
  for (let i = 0; i < 23; i++) {
    const light = document.createElement("i");
    const t = (i + 0.5) / 23;
    light.style.left = t * 100 + "%";
    light.style.top = 7 + 35 * Math.sin(Math.PI * t * 2) ** 2 + "%";
    light.style.animationDelay = -i * 1.37 + "s";
    garland.append(light);
  }
}

async function start() {
  $("#nav").innerHTML = navigation(["market", "installed"]);
  $("#tools").innerHTML = navigation(["community", "updates", "diagnostics", "settings"]);
  $("#back").innerHTML = icon("back");
  await window.AURORA_ADDONS.seedDefaults();
  await load();
  render();
  enterView();
  poll();

  addEventListener("hashchange", () => {
    if (byId(page()) && labels[lastPage]) history.replaceState({ fromMarket: true }, "");
    navigate();
  });
  setInterval(poll, 3000);
  document.addEventListener("visibilitychange", poll);
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes.ytmod_settings) {
      mkState.settings = changes.ytmod_settings.newValue || {};
      paintLights();
    }
    if (changes.ytmod_youtube_prefs)
      prefs = { ...DEFAULT_YT_PREFS, ...changes.ytmod_youtube_prefs.newValue };
    if (changes.ytmod_performance_mode) {
      mode = changes.ytmod_performance_mode.newValue || "ultra";
      animateBackdrop();
      syncVideos();
    }
    if (changes.ytmod_registry) {
      mkState.registry = changes.ytmod_registry.newValue || {};
      if (!busy) render(false);
    }
  });
  addEventListener("focus", async () => {
    if (busy) return;
    await load();
    if (
      !document.activeElement.matches("input,select,button") &&
      !document.querySelector(".mk-set-collapse.open")
    )
      render(false);
    poll();
  });
}
start().catch((err) => {
  console.error(err);
  tell("Reopen Aurora Lyrics to load your add-ons.");
});

// Reuse the player renderer at a lower resolution behind the marketplace.
let warp,
  artSource = "",
  readyArt = "";
const backdrop = $("#ambience");
function animateBackdrop() {
  if (!warp) return;
  warp.setMaxFps(mode === "low" ? 16 : mode === "normal" ? 24 : 30);
  if (document.hidden || !motionEnabled() || !readyArt) warp.stop();
  else warp.start();
}
async function updateBackdrop(art) {
  const src = art?.startsWith("https://") ? art : "";
  animateBackdrop();
  if (artSource === src) return;
  artSource = src;
  backdrop.style.backgroundImage = src ? "url(" + JSON.stringify(src) + ")" : "";
  backdrop.classList.toggle("visible", !!src);
  if (!src) {
    readyArt = "";
    animateBackdrop();
    return;
  }

  try {
    const { Kawarp } = await import("../extensions/kawarp-core.js");
    if (artSource !== src) return;
    warp ??= new Kawarp(backdrop.firstElementChild, {
      transitionDuration: 850,
      animationSpeed: 0.65,
      blurPasses: 4,
      warpIntensity: 0.95,
      saturation: 1,
    });
    warp.transitionDuration = motionEnabled() && warp.isPlaying ? 850 : 0;
    await warp.loadImage(src, () => artSource === src);
    if (artSource !== src) return;
    warp.renderFrame();
    readyArt = src;
    backdrop.classList.add("ready");
    animateBackdrop();
  } catch {
    if (artSource === src) {
      readyArt = "";
      backdrop.classList.remove("ready");
      animateBackdrop();
    }
  }
}
document.addEventListener("visibilitychange", animateBackdrop);
motion.addEventListener("change", animateBackdrop);
window.addEventListener("pagehide", () => warp?.stop());
window.addEventListener("pageshow", animateBackdrop);

// Animate the actual media bounds so changing aspect and text layout never stretches the type.
function switchLayout() {
  const grid = $(".collection");
  if (!grid) return;
  const cards = [...grid.querySelectorAll("article")];
  const from = cards.map((card) => card.querySelector(".cover").getBoundingClientRect());
  grid.classList.toggle("list-view", layout === "list");
  grid.classList.toggle("market-view", layout === "market");
  if (!motionEnabled()) return;
  const covers = cards.map((card) => card.querySelector(".cover"));
  for (const el of covers) el.getAnimations().forEach((a) => a.cancel());
  const to = covers.map((el) => el.getBoundingClientRect());
  cards.forEach((card, i) => {
    const a = from[i],
      b = to[i];
    if (
      !a.width ||
      !b.width ||
      Math.min(a.top, b.top) > innerHeight + 60 ||
      Math.max(a.bottom, b.bottom) < 0
    )
      return;
    const delay = Math.min(i, 7) * 14;
    covers[i].animate(
      [
        {
          transformOrigin: "0 0",
          transform:
            "translate(" +
            (a.left - b.left) +
            "px," +
            (a.top - b.top) +
            "px) scale(" +
            a.width / b.width +
            ")",
        },
        { transformOrigin: "0 0", transform: "none" },
      ],
      { duration: 475, delay, easing: "cubic-bezier(.22,.82,.24,1)", fill: "backwards" },
    );
    for (const el of card.querySelectorAll(".about, :scope > button")) {
      el.getAnimations().forEach((a) => a.cancel());
      el.animate(
        [
          { opacity: 0, transform: "translateY(8px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 240, delay: delay + 155, fill: "backwards", easing: "ease-out" },
      );
    }
  });
}

function syncVideos() {
  for (const v of view.querySelectorAll(".cover video")) {
    const box = v.getBoundingClientRect();
    const active =
      motionEnabled() && !document.hidden && box.bottom > 0 && box.top < innerHeight && box.width > 0;
    if (active) {
      if (v.paused && !v.error) {
        v.onerror = () => v.classList.remove("playing");
        v.muted = true;
        v.play()
          .then(() => {
            if (!v.paused) v.classList.add("playing");
          })
          .catch(() => {});
      }
    } else {
      v.pause();
      v.classList.remove("playing");
    }
  }
}
let mediaTick = 0;
function scheduleMedia() {
  if (!mediaTick)
    mediaTick = requestAnimationFrame(() => {
      mediaTick = 0;
      syncVideos();
    });
}
// Filters and route changes can insert covers without a pointer or scroll event.
new MutationObserver(scheduleMedia).observe(view, { childList: true, subtree: true });
new ResizeObserver(scheduleMedia).observe(view);
window.addEventListener("resize", scheduleMedia);
window.addEventListener("scroll", scheduleMedia, { passive: true });
motion.addEventListener("change", syncVideos);
document.addEventListener("visibilitychange", syncVideos);
