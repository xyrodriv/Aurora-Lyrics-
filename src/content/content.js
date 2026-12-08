/*
 * Aurora Lyrics — content script (injected into music.youtube.com) v1.7.1
 *
 * Our own injector. The Aurora Lyrics API, the registry, and the marketplace UI
 * are unchanged in spirit from v0.3.0; only the entry point and storage
 * differ (GM_setValue -> chrome.storage.local, GM_addStyle -> injected <style>).
 *
 * v0.5.0 redesigns the marketplace to mirror Spicetify's marketplace:
 *   - Top: tab bar (Extensions / Themes / Installed).
 *   - Top-right: view + density + floating toggles.
 *   - Body: responsive grid of cards (thumbnail / name / author / stars /
 *     description / tags / last-updated) with Install / Coming-soon / toggle
 *     actions per card.
 *
 * TRUSTED TYPES: YouTube Music enforces a TrustedHTML policy that blocks EVERY
 * string-to-HTML/XML sink — innerHTML, insertAdjacentHTML, AND DOMParser for
 * both text/html and application/xml. So ALL DOM is built with
 * createElement/appendChild/textContent/createElementNS only. Never use innerHTML.
 */

(() => {
  "use strict";
  // Console branding: a red Aurora badge on every log, shaped like the
  // coloured tags Better Lyrics prints. Bound helpers keep the real call
  // site in DevTools instead of pointing at a wrapper.
  const AURORA_BADGE = "background:#dc2626;color:#fff;padding:1px 5px;border-radius:3px;font-weight:600";
  const alLog = console.log.bind(console, "%cAurora Lyrics", AURORA_BADGE);
  const alDebug = console.debug.bind(console, "%cAurora Lyrics", AURORA_BADGE);


  /* ---- DOM helpers (Trusted-Types safe) ---- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  // Expose the extension root to PAGE-world snippets (they are injected as
  // <script src> and have no chrome.runtime). data-* is readable across worlds.
  try { document.documentElement.dataset.ymExtBase = chrome.runtime.getURL(""); } catch (_) {}

  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v == null) continue;
      if (k === "class") e.className = v;
      else if (k === "text") e.textContent = v;
      else if (k.startsWith("on") && typeof v === "function") e.addEventListener(k.slice(2).toLowerCase(), v);
      else e.setAttribute(k, v);
    }
    for (const kid of kids) {
      if (kid == null) continue;
      e.appendChild(typeof kid === "string" ? document.createTextNode(kid) : kid);
    }
    return e;
  }

  function svgIcon(d) {
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    const p = document.createElementNS(NS, "path");
    p.setAttribute("d", d);
    p.setAttribute("fill-rule", "evenodd");
    svg.appendChild(p);
    return svg;
  }

  const ICON_APPS = "M4 8h4V4H4v4zm6 12h4v-4h-4v4zm-6 0h4v-4H4v4zm0-6h4v-4H4v4zm6 0h4v-4h-4v4zm6-10v4h4V4h-4zm-6 4h4V4h-4v4zm6 6h4v-4h-4v4zm0 6h4v-4h-4v4z";
  const ICON_CLOSE = "M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z";
  const ICON_BACK = "M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z";
  const ICON_FLOAT = "M4 4h16v16H4V4zm2 2v12h12V6H6zm2 2h8v2H8V8zm0 4h5v2H8v-2z";
  const ICON_CHEVRON = "M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z";
  // Sliders, drawn as three line + knob pairs. The lines STOP short of each knob:
  // every icon svg here is filled with fill-rule="evenodd", so a line crossing a
  // knob would punch a hole through it instead of passing underneath. This is the
  // Settings button's glyph, not an add-on's tile, so it is drawn here rather than
  // taken from MK_GLYPH.
  const ICON_SETTINGS =
    "M4 6h8.8v2H4z M17.2 6H20v2h-2.8z M15 4.9a2.1 2.1 0 1 0 0 4.2 2.1 2.1 0 0 0 0-4.2z " +
    "M4 12h2.8v2H4z M11.2 12H20v2h-8.8z M9 10.9a2.1 2.1 0 1 0 0 4.2 2.1 2.1 0 0 0 0-4.2z " +
    "M4 18h10.8v2H4z M19.2 18H20v2h-.8z M17 16.9a2.1 2.1 0 1 0 0 4.2 2.1 2.1 0 0 0 0-4.2z";

  function makeIconButton(iconPath, onClick, title) {
    const b = h("button", { class: "ym-icon-btn", title: title || "", "aria-label": title || "" });
    b.appendChild(svgIcon(iconPath));
    b.addEventListener("click", onClick);
    return b;
  }

  /* ---- storage (chrome.storage.local; async) ----
     Every read goes through safeStorageGet, because the plain
     `chrome.storage.local.get(key, cb)` form has a failure mode that leaves the
     callback NEVER called.

     Once the extension is reloaded or updated, the content script already running
     in an open tab is orphaned. From that moment every chrome.* call either throws
     "Extension context invalidated" or silently drops its callback. The dropped
     callback is the dangerous half: `renderSection()` awaits getReg() and has
     already cleared #ym-section by then, so the marketplace is left as an empty
     panel — no cards, no empty-state message. That is indistinguishable from
     "no extensions installed", so it reads as the extension being broken rather
     than stale, and reloading the extension with a tab open reproduces it every
     single time.

     So: never trust the callback to arrive. Check lastError, catch the synchronous
     throw, and time the read out. A wrong-but-rendered panel always beats a blank
     one, and `storageReadFailed` lets the caller say WHY it is empty.

     The two permanent-lyrics helpers below are the deliberate exception: they
     reject so the UI can report a failed read, and safeStorageGet only resolves. */
  const STORAGE_TIMEOUT_MS = 1500;
  let storageReadFailed = false;
  function safeStorageGet(key, fallback) {
    return new Promise((resolve) => {
      let settled = false;
      let timer = 0;
      const done = (value) => {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        resolve(value);
      };
      const fail = (why) => {
        storageReadFailed = true;
        console.warn(`[YTMod] chrome.storage read of "${key}" failed (${why}). The extension was probably reloaded — refresh this tab.`);
        done(fallback);
      };
      timer = setTimeout(() => fail("timed out, callback never fired"), STORAGE_TIMEOUT_MS);
      try {
        chrome.storage.local.get(key, (r) => {
          if (chrome.runtime.lastError) {
            fail(chrome.runtime.lastError.message);
            return;
          }
          const value = r ? r[key] : undefined;
          done(value == null ? fallback : value);
        });
      } catch (err) {
        // "Extension context invalidated" throws synchronously, right here.
        fail((err && err.message) || "context invalidated");
      }
    });
  }
  function safeStorageSet(payload) {
    return new Promise((resolve) => {
      let settled = false;
      let timer = 0;
      const done = () => {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        resolve();
      };
      timer = setTimeout(() => {
        console.warn("[YTMod] chrome.storage write timed out; the extension was probably reloaded.");
        done();
      }, STORAGE_TIMEOUT_MS);
      try {
        chrome.storage.local.set(payload, () => {
          if (chrome.runtime.lastError) {
            console.warn("[YTMod] chrome.storage write failed:", chrome.runtime.lastError.message);
          }
          done();
        });
      } catch (err) {
        console.warn("[YTMod] chrome.storage write threw:", (err && err.message) || err);
        done();
      }
    });
  }
  const getReg = () => safeStorageGet("ytmod_registry", {});
  const setReg = (reg) => safeStorageSet({ ytmod_registry: reg });
  // Where the add-ons panel lives. "popup" is the standalone window opened from
  // the toolbar; "page" keeps the original in-page overlay. The setting is read
  // at boot and watched by chrome.storage.onChanged, so the toolbar popup can
  // move the panel without reloading YouTube Music.
  const PANEL_SURFACE_KEY = "ytmod_panel_surface";
  const PANEL_SURFACE_POPUP = "popup";
  const PANEL_SURFACE_PAGE = "page";
  // OFF BY DEFAULT. Add-ons live in the in-page marketplace (the waffle beside
  // Cast) unless the popup's "Embedded UI" switch has been turned on, which is
  // the only thing that ever stores "popup". An unknown or missing value is the
  // page surface, so a fresh install never mounts the embedded browser.
  let panelSurface = PANEL_SURFACE_PAGE;
  const normalizePanelSurface = (value) =>
    value === PANEL_SURFACE_POPUP ? PANEL_SURFACE_POPUP : PANEL_SURFACE_PAGE;
  // Persisted marketplace preferences (view, density, floating mode, and position).
  const setUI = (patch) => safeStorageSet({
    ytmod_ui: Object.assign({
      view: ui.view,
      density: ui.density,
      floating: ui.floating,
      floatX: ui.floatX,
      floatY: ui.floatY,
    }, patch),
  });
  // Performance mode. GLOBAL, not per add-on: one governor over
  // the three Kawarp backdrops (page, Now Playing rail, fullscreen), so it is
  // stored once and mirrored into every add-on's settings envelope by
  // postExtensionSettings(). Add-ons treat it as a cap on top of their own
  // toggles; nothing here flips a user's add-on switch behind their back.
  const PERFORMANCE_KEY = "ytmod_performance_mode";
  const PERFORMANCE_MODES = ["ultra", "normal", "low"];
  // Add-ons Low mode takes out entirely. Aurora Flow is pure motion — page
  // transitions, panel reflow, micro-interactions — so it is the one add-on
  // where a slower machine buys back real frames by losing it. It has no on/off
  // switch of its own (once installed it is always on), so a "disabled" record
  // would leave a row that still says Installed with nothing running; Low
  // UNINSTALLS it instead and remembers that it did, so Normal/Ultra puts it
  // back and nothing the user removed themselves is ever reinstalled

  const LOW_MODE_SUSPENDED = ["ytmod-smooth-motion"];
  const PERF_SUSPENDED_KEY = "ytmod_perf_suspended";
  let performanceMode = "ultra";
  let performanceModeReady = null;
  const normalizePerformanceMode = (value) => {
    const mode = String(value || "").toLowerCase();
    return PERFORMANCE_MODES.indexOf(mode) === -1 ? "ultra" : mode;
  };
  const lowModeBlocks = (id) =>
    performanceMode === "low" && LOW_MODE_SUSPENDED.indexOf(id) !== -1;
  const lowModeNotice = (id) => {
    const ext = findAvail(id);
    return "Performance mode is set to Low. Choose Normal or Ultra in Settings to use " +
      (ext ? ext.name : "this add-on") + ".";
  };
  const getPerformanceSuspended = () => safeStorageGet(PERF_SUSPENDED_KEY, {});
  const setPerformanceSuspended = (map) => safeStorageSet({ [PERF_SUSPENDED_KEY]: map });
  // Removes an add-on without the "restart required" notice: the governor is not
  // the user uninstalling something, and its teardown is the same one the normal
  // path sends. Mirrors uninstall() minus the UI, the toast and the scrim.
  async function suspendAddon(id) {
    const reg = await getReg();
    if (!reg[id]) return;
    applyExtension(id, false);
    delete reg[id];
    await setReg(reg);
    await removeExtensionSettings(id);
    await bgDel(id);
  }

  // Puts back one Low removed. Re-added at enabled:true because that is the only
  // state Aurora Flow ever has.
  async function restoreSuspendedAddon(id) {
    const ext = findAvail(id);
    const reg = await getReg();
    if (!ext || reg[id]) return;
    reg[id] = { enabled: true, version: ext.version || "?", installedAt: Date.now() };
    await setReg(reg);
    applyExtension(id, true);
  }

  // Applies the mode's add-on restrictions: out on the way into Low, back on the
  // way out. Runs BEFORE the registry is applied at boot, so Low never mounts an
  // add-on just to tear it down.
  async function applyPerformanceRestrictions(mode) {
    const suspended = (await getPerformanceSuspended()) || {};
    const reg = await getReg();
    let dirty = false;
    if (mode === "low") {
      for (const id of LOW_MODE_SUSPENDED) {
        if (!reg[id]) continue;
        // Quiet: the mode toast is the notification, not a second one.
        await suspendAddon(id);
        suspended[id] = true;
        dirty = true;
      }
    } else {
      const ids = Object.keys(suspended);
      for (const id of ids) {
        // Only what Low removed — the map never holds anything the user
        // uninstalled for their own reasons.
        if (!reg[id]) await restoreSuspendedAddon(id);
        delete suspended[id];
      }
      if (ids.length) dirty = true;
    }
    if (dirty) await setPerformanceSuspended(suspended);
  }
  const loadPerformanceMode = () => {
    if (!performanceModeReady) {
      performanceModeReady = safeStorageGet(PERFORMANCE_KEY, "ultra").then((value) => {
        performanceMode = normalizePerformanceMode(value);
        return performanceMode;
      });
    }
    return performanceModeReady;
  };
  const storePerformanceMode = (value) => {
    performanceMode = normalizePerformanceMode(value);
    performanceModeReady = Promise.resolve(performanceMode);
    return safeStorageSet({ [PERFORMANCE_KEY]: performanceMode });
  };
  // Re-post every enabled add-on's settings so a mode change lands immediately
  // instead of on the next track change or reload.
  const pushPerformanceMode = async () => {
    const reg = await getReg();
    for (const id of Object.keys(reg)) {
      if (!reg[id] || !reg[id].enabled) continue;
      const ext = findAvail(id);
      if (!ext) continue;
      const settings = await getExtensionSettings(ext);
      postExtensionSettings(id, settings);
    }
  };
  // Set by the Settings page while it is on screen, so a value that lands late
  // (storage read, or a change made elsewhere) repaints the chosen mode.
  let performancePaint = null;
  const performanceLabel = (mode) => mode.charAt(0).toUpperCase() + mode.slice(1);
  // Called straight from the Settings page — no message round-trip: the page and
  // the store live in this same script, and a postMessage would only be read
  // back by the page world, which has no use for it.
  async function choosePerformanceMode(raw) {
    const mode = normalizePerformanceMode(raw);
    await storePerformanceMode(mode);
    await pushPerformanceMode();
    // Off/on for the add-ons Low does not run, then a quiet re-render so the
    // rail greys those rows out (or un-greys them) immediately.
    await applyPerformanceRestrictions(mode);
    renderSection(true);
    if (performancePaint) performancePaint(mode);
    toast("Performance: " + performanceLabel(mode));
  }

  const EXT_SETTINGS_KEY = "ytmod_settings";
  // Audio reaction shipped its threshold at 50% and then 30% while it was being
  // tuned; the final default is 65%. Profiles that enabled it before this
  // change have one of those old defaults saved, so move that untouched old
  // default once instead of leaving them on a value they never chose.
  const KAWARP_AUDIO_DEFAULT_KEY = "ytmod_kawarp_audio_default_65";
  let kawarpAudioDefaultMigration = null;
  let extensionSettingsStore = null;
  let extensionSettingsWrite = Promise.resolve();
  const getExtensionSettingsStore = () => {
    if (extensionSettingsStore) return Promise.resolve(extensionSettingsStore);
    return safeStorageGet(EXT_SETTINGS_KEY, {}).then((value) => {
      extensionSettingsStore = value || {};
      return extensionSettingsStore;
    });
  };
  const migrateKawarpAudioDefault = () => {
    if (kawarpAudioDefaultMigration) return kawarpAudioDefaultMigration;
    // Queue behind any settings write that is already in flight, and keep the
    // marker and the rewritten store in one storage write. If that write fails
    // or times out, neither lands, so the next read retries instead of leaving
    // the old 50% value marked as migrated.
    const task = extensionSettingsWrite.then(async () => {
      const migrated = await safeStorageGet(KAWARP_AUDIO_DEFAULT_KEY, false);
      if (migrated) return;
      const store = await getExtensionSettingsStore();
      // A failed storage read falls back to an empty object. Never write that
      // back: it would erase every add-on's settings along with the migration.
      if (storageReadFailed) return;
      const saved = store["ytmod-dynamic"] || {};
      const next = Object.assign({}, store);
      const savedThreshold = Number(saved.audioReactiveThreshold);
      if (savedThreshold === 0.3 || savedThreshold === 0.5) {
        next["ytmod-dynamic"] = Object.assign({}, saved, { audioReactiveThreshold: 0.65 });
        extensionSettingsStore = next;
      }
      await safeStorageSet({
        [KAWARP_AUDIO_DEFAULT_KEY]: true,
        [EXT_SETTINGS_KEY]: next,
      });
    });
    extensionSettingsWrite = task.catch(() => {});
    kawarpAudioDefaultMigration = task.catch(() => {});
    return kawarpAudioDefaultMigration;
  };
  const settingNumber = (setting, value) => {
    const numeric = Number(value);
    const fallback = Number(setting.default);
    const clamped = Number.isFinite(numeric) ? numeric : fallback;
    return Math.min(Number(setting.max), Math.max(Number(setting.min), clamped));
  };
  const settingValue = (setting, value) => {
    if (setting.type === "text") {
      const text = value == null ? "" : String(value);
      return text.slice(0, Number(setting.maxLength) || 200);
    }
    if (setting.type === "toggle") {
      if (typeof value === "string") {
        return !/^(false|0|off|no)$/i.test(value.trim());
      }
      return value == null ? Boolean(setting.default) : Boolean(value);
    }
    if (setting.type === "select") {
      const allowed = (setting.options || []).map((option) => String(option.value));
      const chosen = value == null ? "" : String(value);
      return allowed.indexOf(chosen) !== -1 ? chosen : String(setting.default);
    }
    if (setting.type === "file") {
      // ⭐ Boolean, NOT a number. Without this branch a file setting fell through
      // to settingNumber(), which turns `false` into 0 and then clamps against
      // undefined min/max — producing NaN. NaN is falsy, so the custom background
      // switched itself off the moment settings were re-read (panel reopen, page
      // reload), which looked like "it reverts to Kawarp".
      // The blob itself lives in IndexedDB; this key only means "an image is set".
      if (typeof value === "string") return !/^(false|0|off|no|)$/i.test(value.trim());
      return value === true || value === 1;
    }
    return settingNumber(setting, value);
  };
  const getExtensionDefaults = (ext) => Object.fromEntries(
    (ext.settings || [])
      // Section headers (type:"header") are display-only and have no key, so
      // they must be filtered out before Object.fromEntries or the result
      // would contain a junk `undefined` key that breaks getExtensionSettings.
      .filter((setting) => setting.type !== "header")
      .map((setting) => [setting.key, settingValue(setting, setting.default)])
  );
  const getExtensionSettings = async (ext) => {
    await migrateKawarpAudioDefault();
    const store = await getExtensionSettingsStore();
    const defaults = getExtensionDefaults(ext);
    const saved = store[ext.id] || {};
    const out = Object.fromEntries(
      Object.keys(defaults).map((key) => {
        const setting = ext.settings.find((item) => item.key === key);
        return [key, settingValue(setting, saved[key] == null ? defaults[key] : saved[key])];
      })
    );
    // One-time migration from the old pair of Renderer toggles. The new catalog
    // has wordRenderer/lineRenderer, but an install saved before them still has
    // only the booleans; moving them here means the add-on never sees a default
    // that silently overwrites the user's old choice.
    const savedTrue = (value) => value === true || value === 1 || String(value).toLowerCase() === "true";
    if (saved.wordRenderer == null && savedTrue(saved.amllWordTracks)) out.wordRenderer = "amll";
    if (saved.lineRenderer == null && savedTrue(saved.spicyLineTracks)) out.lineRenderer = "spicy";
    // Keys outside the add-on catalog (the custom font block) have no `setting`
    // descriptor, so the loop above drops them. Without this they vanish on the
    // next open: the panel then claims "default font" while the lyrics still use
    // the custom face, and Default can no longer clear it.
    if (saved.customFont != null) out.customFont = saved.customFont;
    return out;
  };
  /* ---- bridge payload limits ------------------------------------------------
     chrome.storage.local is shared by every add-on, so a page-world script that
     could write arbitrary ids, keys and sizes could fill the quota and break
     every other write (lyric cache, owner tokens, settings) — a functional DoS,
     not just junk. Settings are limited to the keys the catalog declares; caches
     and lyrics files get hard byte caps. */
  const SETTINGS_MAX_BYTES = 64 * 1024;
  const CACHE_MAX_BYTES = 2 * 1024 * 1024;
  const LYRICS_MAX_BYTES = 4 * 1024 * 1024;
  const LYRICS_FILE_MAX_BYTES = 512 * 1024;
  const byteSize = (value) => {
    try { return JSON.stringify(value).length; } catch (_) { return Infinity; }
  };
  const sanitizeExtensionSettings = (id, values) => {
    const ext = findAvail(String(id || ""));
    if (!ext) throw new Error("unknown add-on: " + id);
    if (!values || typeof values !== "object" || Array.isArray(values)) {
      throw new Error("add-on settings must be an object");
    }
    const allowed = new Set(
      (ext.settings || []).filter((s) => s && s.type !== "header" && s.key).map((s) => s.key)
    );
    // The custom-font block writes outside the settings list (see getExtensionSettings).
    allowed.add("customFont");
    const out = {};
    for (const key of Object.keys(values)) {
      if (!allowed.has(key) || values[key] === undefined) continue;
      out[key] = values[key];
    }
    if (byteSize(out) > SETTINGS_MAX_BYTES) throw new Error("add-on settings payload too large");
    return out;
  };
  // Panel controls save on every edit and cannot surface a rejection, but a
  // silent unhandled rejection still lands in the console as an error. Log it
  // once, at the call sites that have nowhere to show it.
  const saveExtensionSettingsQuietly = (id, values) =>
    saveExtensionSettings(id, values).catch((err) => {
      console.warn("[YTMod] settings write rejected:", id, err && err.message ? err.message : err);
    });
  const saveExtensionSettings = (id, values) => {
    // Reachable from the page world (window.YTMod.saveExtensionSettings), so the
    // id and keys are checked before anything reaches chrome.storage.
    let safeValues;
    try {
      safeValues = sanitizeExtensionSettings(id, values);
    } catch (err) {
      return Promise.reject(err);
    }
    extensionSettingsWrite = extensionSettingsWrite.then(async () => {
      const store = await getExtensionSettingsStore();
      extensionSettingsStore = Object.assign({}, store, { [id]: Object.assign({}, safeValues) });
      await new Promise((res) => chrome.storage.local.set({ [EXT_SETTINGS_KEY]: extensionSettingsStore }, res));
    });
    // A theme's settings ARE its styling, so they take effect immediately rather
    // than on the next page load. Saved first, classed second: if the write is
    // interrupted the classes stay consistent with what the panel is showing.
    const ext = findAvail(id);
    if (ext && ext.cssUrl) applyThemeOptions(ext, values);
    return extensionSettingsWrite;
  };
  const removeExtensionSettings = (id) => {
    extensionSettingsWrite = extensionSettingsWrite.then(async () => {
      const store = await getExtensionSettingsStore();
      const next = Object.assign({}, store);
      delete next[id];
      extensionSettingsStore = next;
      await new Promise((res) => chrome.storage.local.set({ [EXT_SETTINGS_KEY]: extensionSettingsStore }, res));
    });
    return extensionSettingsWrite;
  };
  const postExtensionSettings = (id, settings) => {
    if (id === "ytmod-winter" && settings?.lights != null) setWinterGarlandLights(settings.lights);
    // performanceMode rides along in EVERY add-on's envelope: it is one global
    // governor (see PERFORMANCE_KEY above), and this is the only chokepoint every
    // settings post passes through.
    window.postMessage({
      type: "ytmod-settings",
      id,
      settings: Object.assign({}, settings, { performanceMode }),
    }, "*");
  };
  const PERMANENT_LYRICS_KEY = "ytmod_spicy_lyrics_ttml";
  let permanentLyricsWrite = Promise.resolve();
  const getPermanentLyrics = (trackKey) => new Promise((resolve, reject) => {
    chrome.storage.local.get(PERMANENT_LYRICS_KEY, (r) => {
      const error = chrome.runtime.lastError;
      if (error) {
        reject(new Error(error.message));
        return;
      }
      const file = r[PERMANENT_LYRICS_KEY]?.[trackKey];
      // Legacy TTML imports were saved as raw XML strings.
      resolve(typeof file === "string" || ((file?.format === "lrc" || file?.format === "alf" || file?.format === "alrc") && typeof file.text === "string") ? file : null);
    });
  });
  const writePermanentLyrics = (trackKey, file) => {
    if (typeof trackKey !== "string" || !trackKey || trackKey.length > 200) {
      return Promise.reject(new Error("invalid lyrics track key"));
    }
    if (file !== null && (file === undefined || byteSize(file) > LYRICS_FILE_MAX_BYTES)) {
      return Promise.reject(new Error("lyrics payload too large"));
    }
    const write = permanentLyricsWrite.then(() => new Promise((resolve, reject) => {
      chrome.storage.local.get(PERMANENT_LYRICS_KEY, (r) => {
        const error = chrome.runtime.lastError;
        if (error) {
          reject(new Error(error.message));
          return;
        }
        const saved = Object.assign({}, r[PERMANENT_LYRICS_KEY] || {});
        if (file === null) delete saved[trackKey];
        else saved[trackKey] = file;
        if (byteSize(saved) > LYRICS_MAX_BYTES) {
          reject(new Error("stored lyrics are at their size limit"));
          return;
        }
        chrome.storage.local.set({ [PERMANENT_LYRICS_KEY]: saved }, () => {
          const error = chrome.runtime.lastError;
          if (error) reject(new Error(error.message));
          else resolve();
        });
      });
    }));
    permanentLyricsWrite = write.catch(() => {});
    return write;
  };
  // ---- Spicy Lyrics API cache -----------------------------------------------
  // The /v1/lyrics endpoint is rate-limited. Entries carry a 30-day `exp`
  // (SPICY_CACHE_TTL_MS in the page script — the ToS s7 ceiling; upstream's
  // 3-day window was dropped on purpose). This side only stores the object;
  // expiry is enforced by the page script, which sweeps on every read. Stored
  // as one object so
  // a single read/write covers the whole cache; entries carry their own
  // `exp` stamp and are dropped lazily on read.
  const SPICY_CACHE_KEY = "ytmod_spicy_lyrics_cache";
  // The cache is read at most once per page load, so a byte count here is cheap
  // — and it was the only way to tell a genuinely empty cache apart from one
  // that failed to load, which is what a "resolver ran but the API never fired"
  // report looks like from the page world.
  const getSpicyCache = async () => {
    const saved = await safeStorageGet(SPICY_CACHE_KEY, null);
    if (saved && typeof saved === "object" && !Array.isArray(saved)) {
      console.debug(`[YTMod] Spicy cache loaded: ${Object.keys(saved).length} entries.`);
      return saved;
    }
    console.debug("[YTMod] Spicy cache empty or unreadable; starting fresh.");
    return {};
  };
  const setSpicyCache = (cache) => new Promise((res, rej) => {
    if (!cache || typeof cache !== "object" || Array.isArray(cache) || byteSize(cache) > CACHE_MAX_BYTES) {
      rej(new Error("Spicy cache payload rejected"));
      return;
    }
    const count = Object.keys(cache).length;
    chrome.storage.local.set({ [SPICY_CACHE_KEY]: cache }, () => {
      // A dropped entry here means the page world handed us an object it could
      // not serialise (a cycle, or a structured-clone-hostile value), which
      // silently costs a re-fetch on the next play. Reject so the page keeps
      // its dirty bit and can retry instead of assuming the write landed.
      if (chrome.runtime.lastError) {
        const message = chrome.runtime.lastError.message;
        console.warn(`[YTMod] Spicy cache write FAILED (${count} entries):`, message);
        rej(new Error(message));
        return;
      }
      console.debug(`[YTMod] Spicy cache stored: ${count} entries.`);
      res();
    });
  });
  const clearSpicyCache = () => new Promise((res) => {
    chrome.storage.local.remove(SPICY_CACHE_KEY, () => {
      if (chrome.runtime.lastError) {
        console.warn("[YTMod] Spicy cache clear failed:", chrome.runtime.lastError.message);
      } else {
        console.debug("[YTMod] Spicy cache cleared.");
      }
      res();
    });
  });
  // ---- Aurora Community TTML cache -----------------------------------------
  // Kept separate from the Spicy cache: community rows are keyed by YouTube
  // video id and must not be swept by the Spicy cache version. The page script
  // owns the 30-day expiry; this side only stores the object.
  const COMMUNITY_CACHE_KEY = "ytmod_aurora_community_cache";
  const getCommunityCache = async () => {
    const saved = await safeStorageGet(COMMUNITY_CACHE_KEY, null);
    return saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
  };
  const setCommunityCache = (cache) => new Promise((res, rej) => {
    if (!cache || typeof cache !== "object" || Array.isArray(cache) || byteSize(cache) > CACHE_MAX_BYTES) {
      rej(new Error("Aurora Community cache payload rejected"));
      return;
    }
    chrome.storage.local.set({ [COMMUNITY_CACHE_KEY]: cache }, () => {
      if (chrome.runtime.lastError) {
        const message = chrome.runtime.lastError.message;
        console.warn("[YTMod] Aurora Community cache write failed:", message);
        rej(new Error(message));
        return;
      }
      res();
    });
  });
  // ---- Unison TTML/LRC cache -----------------------------------------------
  // Unison is community-fed and can return either TTML or LRC. Keep its cache
  // separate for the same reason as the other stores: a cache-version bump for
  // one provider must not invalidate another provider's rows. The page script
  // owns TTLs and pruning; this side only persists the object.
  const UNISON_CACHE_KEY = "ytmod_unison_lyrics_cache";
  const getUnisonCache = async () => {
    const saved = await safeStorageGet(UNISON_CACHE_KEY, null);
    return saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
  };
  const setUnisonCache = (cache) => new Promise((res, rej) => {
    if (!cache || typeof cache !== "object" || Array.isArray(cache) || byteSize(cache) > CACHE_MAX_BYTES) {
      rej(new Error("Unison cache payload rejected"));
      return;
    }
    chrome.storage.local.set({ [UNISON_CACHE_KEY]: cache }, () => {
      if (chrome.runtime.lastError) {
        const message = chrome.runtime.lastError.message;
        console.warn("[YTMod] Unison cache write failed:", message);
        rej(new Error(message));
        return;
      }
      res();
    });
  });
  const LRCLIB_ORIGIN = "https://lrclib.net";
  const LRCLIB_PATHS = new Set(["/api/get", "/api/search"]);
  const LRCLIB_CLIENT = (() => {
    try {
      const version = chrome.runtime.getManifest().version;
      return version ? `Aurora Lyrics v${version}` : "Aurora Lyrics";
    } catch (_) {
      return "Aurora Lyrics";
    }
  })();
  const UNISON_ORIGIN = "https://unison.boidu.dev";
  const UNISON_PATHS = new Set(["/lyrics"]);
  const fetchLRCLIB = async (rawUrl) => {
    const url = new URL(String(rawUrl || ""));
    if (url.origin !== LRCLIB_ORIGIN || !LRCLIB_PATHS.has(url.pathname)) {
      throw new Error("Unsupported LRCLIB endpoint.");
    }
    const response = await fetch(url.href, {
      headers: { Accept: "application/json", "X-User-Agent": LRCLIB_CLIENT },
      credentials: "omit",
    });
    return {
      ok: response.ok,
      status: response.status,
      data: response.ok ? await response.json() : null,
    };
  };
  const fetchUnison = async (rawUrl) => {
    const url = new URL(String(rawUrl || ""));
    if (url.origin !== UNISON_ORIGIN || !UNISON_PATHS.has(url.pathname)) {
      throw new Error("Unsupported Unison endpoint.");
    }
    const response = await fetch(url.href, {
      headers: { Accept: "application/json" },
      credentials: "omit",
    });
    return {
      ok: response.ok,
      status: response.status,
      data: response.ok ? await response.json() : null,
    };
  };
  /* ---- toast notifications (install / enable / disable) ---- */
  let toastBox;
  function toast(msg) {
    if (!toastBox) {
      toastBox = h("div", { id: "ym-toasts" });
      (overlay || document.body).appendChild(toastBox);
    }
    const t = h("div", { class: "ym-toast", text: msg });
    toastBox.appendChild(t);
    requestAnimationFrame(() => t.classList.add("show"));
    setTimeout(() => {
      t.classList.remove("show");
      setTimeout(() => t.remove(), 320);
    }, 2600);
  }

  // Inject CSS via a <style> element (Trusted-Types safe: textContent, not innerHTML).
  function injectCSS(css) {
    const s = document.createElement("style");
    // Marked so the YouTube page's type scaler never rewrites our own sheets
    // (see ytSheetIsOurs). Theme CSS carries no type today, but a future one
    // could, and silently resizing the panel from YTM's rules is not a trade
    // anyone asked for.
    s.setAttribute("data-ym-owned", "1");
    s.textContent = css;
    (document.head || document.documentElement).appendChild(s);
    return s;
  }

  /* ---- available catalog (later: fetch from a GitHub-hosted marketplace.json) ----
     Entry shape: { id, name, author, category, stars, tags, description, version,
                    lastUpdated, css?, cssUrl?, jsUrl?, comingSoon?, github? }
     github: string URL, OR string[] of URLs, OR {label,url}[] — shown in the detail view.
     categories: Extensions | Themes */
  const CAT_COLOR = { Extensions: "#e01040", Themes: "#8e0b26" };

  // The one theme that is a built-in page rather than a stylesheet (see
  // mkAppleThemePage). It has no jsUrl and no cssUrl: its switches ARE the
  // site's prefs, so there is nothing to install and nothing to enable.
  // Named "Style" on purpose: it is a look inspired by Apple Music, not an
  // Apple product, and the card says so.
  // The catalogue is shared with the toolbar popup; it must be loaded first
  // (see manifest.json and src/popup/popup.html).
  if (!window.AURORA_ADDONS) {
    throw new Error("addons-catalog.js must load before content.js");
  }
  const {
    APPLE_THEME_ID,
    APPLE_THEME_NAME,
    AVAILABLE,
    defaultEnabledFor = (ext) => !ext || ext.defaultEnabled !== false,
  } = window.AURORA_ADDONS;
  const findAvail = (id) => AVAILABLE.find((a) => a.id === id);

  /* ---- applied-style cache (for disable/uninstall) ----
     An extension may ship CSS (injected via injectCSS) and/or JS (a page-world
     script loaded from jsUrl / inline js, so it can use window.YTMod). Both are
     tracked separately and torn down on disable. */
  const applied = {};
  // A theme ships as a FILE (cssUrl) rather than an inline string: a theme is
  // something you write and keep editing, and inlining it here would mean
  // rebuilding the content script for every colour change.
  //
  // It is FETCHED and injected as a <style>, not <link>ed. A <link> to a
  // chrome-extension:// URL is a cross-origin stylesheet request made by the
  // page, and when that is refused the failure is silent: the element sits in
  // the DOM, the file is served, and not one rule applies (the
  // link was present and correct while #player-bar-background kept its 0px
  // border). Fetching from the content script's own origin and writing the text
  // into a <style> is the same path the base stylesheet already takes, and it is
  // the one that demonstrably applies.
  function injectCSSFile(id, url) {
    if (!isBundledAsset(url)) {
      console.warn("[YTMod] refused a theme stylesheet outside the extension:", url);
      return null;
    }
    const style = document.createElement("style");
    style.dataset.ymExt = id;
    (document.head || document.documentElement).appendChild(style);
    fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.text();
      })
      .then((css) => {
        style.textContent = css;
        console.debug("[YTMod] theme stylesheet applied:", id, css.length + " chars");
      })
      .catch((err) => console.warn("[YTMod] theme stylesheet failed to load:", url, err));
    return style;
  }
  /* Only ONE CSS theme may be live at a time: two stylesheets fighting over the
     same player chrome is not a look, it is a bug. Enabling a theme switches off
     any other enabled theme, and the REGISTRY is written before anything is
     applied — otherwise the boot loop would re-apply both after a reload. */
  async function makeThemeExclusive(id) {
    const ext = findAvail(id);
    if (!ext || !ext.cssUrl) return;
    const reg = await getReg();
    let changed = false;
    for (const otherId of Object.keys(reg)) {
      if (otherId === id) continue;
      const other = findAvail(otherId);
      if (!other || !other.cssUrl || !reg[otherId].enabled) continue;
      reg[otherId].enabled = false;
      applyExtension(otherId, false);
      changed = true;
    }
    if (changed) await setReg(reg);
  }
  /* Theme options are CSS classes on <html>, one per toggle setting:
     ym-theme-<key>. Every rule in a theme stylesheet is gated on one, so a part
     that is switched off costs no rules and no repaint, and a second theme could
     ship its own options without touching this code. */
  const THEME_CLASS_PREFIX = "ym-theme-";
  function applyThemeOptions(ext, values) {
    if (!ext || !ext.cssUrl) return;
    const root = document.documentElement;
    for (const setting of ext.settings || []) {
      if (setting.type !== "toggle" || !setting.key) continue;
      root.classList.toggle(THEME_CLASS_PREFIX + setting.key, !!(values && values[setting.key]));
    }
  }
  function clearThemeOptions() {
    const root = document.documentElement;
    for (const name of Array.from(root.classList)) {
      if (name.indexOf(THEME_CLASS_PREFIX) === 0) root.classList.remove(name);
    }
  }
  /* ---- add-on asset trust boundary ------------------------------------------
     window.YTMod is page-world, so ANY script already running on
     music.youtube.com can register an add-on. Without this check that turns a
     single page-world foothold into persistent remote code: install() records
     the id in chrome.storage, so the <script src> below would be re-created on
     every future page load. Only files this extension ships may load, so a
     registration cannot point at a URL the page world controls. */
  function isBundledAsset(value) {
    if (typeof value !== "string" || !value) return false;
    try {
      const base = chrome.runtime.getURL("");
      return new URL(value, base).href.startsWith(base);
    } catch (_) {
      return false;
    }
  }
  function isTrustedAddonManifest(ext) {
    if (!ext || typeof ext !== "object") return false;
    if (ext.jsUrl != null && !isBundledAsset(ext.jsUrl)) return false;
    if (ext.cssUrl != null && !isBundledAsset(ext.cssUrl)) return false;
    if (ext.js != null && typeof ext.js !== "string") return false;
    if (ext.css != null && typeof ext.css !== "string") return false;
    return true;
  }
  function loadExtensionJS(ext) {
    const s = document.createElement("script");
    if (ext.jsUrl) {
      if (!isBundledAsset(ext.jsUrl)) {
        console.warn("[YTMod] refused an add-on script outside the extension:", ext.jsUrl);
        return null;
      }
      s.src = ext.jsUrl;
    }
    else if (ext.js) s.textContent = ext.js;
    else return null;
    s.className = "ym-ext-script";
    s.dataset.ymExt = ext.id;
    // The page-world bundle cannot call chrome.runtime.getManifest(). Stamp the
    // version where it can read it (document.currentScript.dataset).
    try {
      if (chrome.runtime && typeof chrome.runtime.getManifest === "function") {
        s.dataset.ymVersion = chrome.runtime.getManifest().version;
      }
    } catch (_) {}
    (document.head || document.documentElement).appendChild(s);
    return s;
  }
  function applyExtension(id, on) {
    const ext = findAvail(id);
    if (!ext) return;
    if (on) {
      if (ext.css && !applied[id + "_css"]) applied[id + "_css"] = injectCSS(ext.css);
      if (ext.cssUrl && !applied[id + "_css"]) applied[id + "_css"] = injectCSSFile(id, ext.cssUrl);
      if (ext.cssUrl) getExtensionSettings(ext).then((values) => applyThemeOptions(ext, values));
      if ((ext.jsUrl || ext.js) && !applied[id + "_js"]) {
        applied[id + "_js"] = loadExtensionJS(ext);
        window.postMessage({ type: "ytmod-ext", id, action: "enable" }, "*");
      }
    } else {
      if (ext.cssUrl) clearThemeOptions();
      if (applied[id + "_css"]) { try { applied[id + "_css"].remove(); } catch (e) {} delete applied[id + "_css"]; }
      // Post even if this content-script lifecycle did not create the node: an
      // old page-world instance can survive a reload and still owns its listener.
      if (ext.jsUrl || ext.js) {
        window.postMessage({ type: "ytmod-ext", id, action: "disable" }, "*");
      }
      if (applied[id + "_js"]) {
        const node = applied[id + "_js"];
        delete applied[id + "_js"];
        setTimeout(() => { try { node.remove(); } catch (e) {} }, 60);
      }
    }
  }

  function formatSettingValue(setting, value) {
    if (setting.type === "text") return value ? "Configured" : "Not set";
    if (setting.type === "toggle") return value ? "On" : "Off";
    if (setting.type === "select") {
      const option = (setting.options || []).find((item) => String(item.value) === String(value));
      return option ? option.label : String(value || "");
    }
    if (setting.display === "percent") return Math.round(Number(value) * 100) + "%";
    if (setting.display === "passes") return String(value) + " passes";
    if (setting.display === "pixels") return (Number(value) > 0 ? "+" : "") + String(value) + "px";
    if (setting.display === "minutes") return String(Math.round(Number(value))) + " min";
    if (setting.display === "seconds") return String(Math.round(Number(value))) + "s";
    if (setting.display === "milliseconds") return String(Math.round(Number(value))) + "ms";
    return Number(value).toFixed(2);
  }

  function mkInfoList(label, items, kind) {
    const row = h("div", { class: "ym-mk-info-row ym-mk-info-" + kind });
    row.appendChild(h("span", { class: "ym-mk-info-label", text: label }));
    const ul = h("ul", { class: "ym-mk-info-list" });
    (items || []).forEach((t) => ul.appendChild(h("li", { text: t })));
    row.appendChild(ul);
    return row;
  }

  /* ---- Aurora Lyrics: custom lyrics font --------------------
     Upload a font and preview how it reads in BOTH render modes before applying:
       - line-synced : one whole-line fill (line-timed lyrics)
       - word-synced : per-word fill (Syllable / word karaoke)
     Both previews run off the same demo TTML on the same clock, so what you see is
     what you get. Apply persists `customFont` (a data:/https: src, validated again
     on the extension side) via the usual ext-settings channel. The extension
     registers the @font-face and points every lyric font-family at
     `--ym-sl-lyric-font`. */
  const CUSTOM_FONT_MIME = {
    ttf: "font/ttf", otf: "font/otf", woff: "font/woff", woff2: "font/woff2",
  };

  /* ---- preview motion: the renderer's own primitives, ported verbatim ------
     The preview has to MOVE like the lyrics, not just paint like them. These
     are the exact curves and spring tunings from 03-animation-primitives.jsfrag
     (which are themselves copied from upstream Spicy Lyrics v6.3.20). Copying
     the numbers is the whole point: a hand-tuned ease looks close but drifts
     from the real bounce, and can tell. */
  class CfontSpline {
    constructor(points) {
      const sorted = points.slice().sort((a, b) => a.Time - b.Time);
      this.xs = sorted.map((p) => p.Time);
      this.ys = sorted.map((p) => p.Value);
      this.ks = this.solveTangents();
    }
    solveTangents() {
      const xs = this.xs;
      const ys = this.ys;
      const n = xs.length - 1;
      const a = new Array(n + 1).fill(0);
      const b = new Array(n + 1).fill(0);
      const c = new Array(n + 1).fill(0);
      const r = new Array(n + 1).fill(0);
      for (let i = 1; i < n; i++) {
        const hPrev = xs[i] - xs[i - 1];
        const hNext = xs[i + 1] - xs[i];
        a[i] = 1 / hPrev;
        b[i] = 2 * (1 / hPrev + 1 / hNext);
        c[i] = 1 / hNext;
        r[i] = 3 * ((ys[i] - ys[i - 1]) / (hPrev * hPrev) + (ys[i + 1] - ys[i]) / (hNext * hNext));
      }
      const firstH = xs[1] - xs[0];
      a[0] = 1 / firstH;
      b[0] = 2 / firstH;
      c[0] = 1 / firstH;
      r[0] = (3 * (ys[1] - ys[0])) / (firstH * firstH);
      const lastH = xs[n] - xs[n - 1];
      a[n] = 1 / lastH;
      b[n] = 2 / lastH;
      c[n] = 0;
      r[n] = (3 * (ys[n] - ys[n - 1])) / (lastH * lastH);
      for (let i = 1; i <= n; i++) {
        const m = a[i] / b[i - 1];
        b[i] -= m * c[i - 1];
        r[i] -= m * r[i - 1];
      }
      const ks = new Array(n + 1).fill(0);
      ks[n] = r[n] / b[n];
      for (let i = n - 1; i >= 0; i--) ks[i] = (r[i] - c[i] * ks[i + 1]) / b[i];
      return ks;
    }
    at(value) {
      const xs = this.xs;
      const ys = this.ys;
      const ks = this.ks;
      if (value <= xs[0]) return ys[0];
      if (value >= xs[xs.length - 1]) return ys[ys.length - 1];
      let index = 0;
      while (index < xs.length - 2 && value > xs[index + 1]) index++;
      const x0 = xs[index];
      const x1 = xs[index + 1];
      const width = x1 - x0 || 1;
      const t = (value - x0) / width;
      const rise = ys[index + 1] - ys[index];
      const from = ks[index] * width - rise;
      const to = -ks[index + 1] * width + rise;
      return (1 - t) * ys[index] + t * ys[index + 1] + t * (1 - t) * (from * (1 - t) + to * t);
    }
  }
  class CfontSpring {
    constructor(startPosition, frequency, dampingRatio, goal) {
      this.d = dampingRatio;
      this.f = frequency;
      this.g = goal == null ? startPosition : goal;
      this.p = startPosition;
      this.v = 0;
    }
    Step(dt) {
      const d = this.d;
      const f = this.f * (2 * Math.PI);
      const g = this.g;
      let p = this.p;
      let v = this.v;
      if (d === 1) {
        const q = Math.exp(-f * dt);
        const w = dt * q;
        const c0 = q + w * f;
        const c2 = q - w * f;
        const c3 = w * f * f;
        const o = p - g;
        p = o * c0 + v * w + g;
        v = v * c2 - o * c3;
      } else if (d < 1) {
        const q = Math.exp(-d * f * dt);
        const c = Math.sqrt(1 - d * d);
        const i = Math.cos(dt * f * c);
        const j = Math.sin(dt * f * c);
        const z = c > 1e-5 ? j / c : dt * f + (((dt * f) ** 2) * (c ** 4) / 20 - c * c) * (dt * f) ** 3 / 6;
        const y = f * c > 1e-5 ? j / (f * c) : dt + (((dt * f * c) ** 2) * (f * f * c * c) / 20 - f * f * c * c) * dt ** 3 / 6;
        const o = p - g;
        p = (o * (i + z * d) + v * y) * q + g;
        v = (v * (i - z * d) - o * (z * f)) * q;
      } else {
        const c = Math.sqrt(d * d - 1);
        const r1 = -f * (d + c);
        const r2 = -f * (d - c);
        const ec1 = Math.exp(r1 * dt);
        const ec2 = Math.exp(r2 * dt);
        const o = p - g;
        const co2 = (v - o * r1) / (2 * f * c);
        const co1 = ec1 * (o - co2);
        p = co1 + co2 * ec2 + g;
        v = co1 * r1 + co2 * ec2 * r2;
      }
      this.p = p;
      this.v = v;
      return p;
    }
    SetGoal(goal, replacePosition) {
      this.g = goal;
      if (replacePosition) {
        this.p = goal;
        this.v = 0;
      }
    }
  }
  // Upstream's curves: resting scale 0.95, peak 1.0505 at 70%, settle 1; a
  // dip-and-return Y offset peaking at 90%; a glow that snaps on at 15% and
  // fades out by 100%. Spring tunings are upstream's too.
  const CFONT_SCALE_SPLINE = new CfontSpline([
    { Time: 0, Value: 0.95 }, { Time: 0.7, Value: 1.0505 }, { Time: 1, Value: 1 },
  ]);
  const CFONT_Y_SPLINE = new CfontSpline([
    { Time: 0, Value: 0 }, { Time: 0.9, Value: -(1 / 60) }, { Time: 1, Value: 0 },
  ]);
  const CFONT_GLOW_SPLINE = new CfontSpline([
    { Time: 0, Value: 0 }, { Time: 0.15, Value: 1 }, { Time: 0.6, Value: 1 }, { Time: 1, Value: 0 },
  ]);
  const CFONT_SCALE_SPRING = [0.88, 0.64];
  const CFONT_Y_SPRING = [1.45, 0.4];
  const CFONT_GLOW_SPRING = [1.18, 0.56];
  // NORMAL pace (words ~250–450 ms) with deliberate imperfections: glued
  // part-of-word pairs ("shi|ning", "to|night"), a couple of long words, and
  // uneven gaps so the fill reads like a real track rather than a metronome.
  const CUSTOM_FONT_DEMO_TTML = [
    '<tt xmlns="http://www.w3.org/ns/ttml" xmlns:ttm="http://www.w3.org/ns/ttml#metadata"',
    '     xmlns:itunes="http://music.apple.com/lyric-ttml-internal" xml:lang="en">',
    '<body dur="13.60"><div begin="00:00.400" end="00:13.400">',
    '<p begin="00:00.400" end="00:04.900" ttm:agent="v1">',
    '<span begin="00:00.400" end="00:00.760" ttm:role="x-word">we</span>',
    '<span begin="00:00.780" end="00:01.060" ttm:role="x-word">were</span>',
    '<span begin="00:01.140" end="00:01.500" ttm:role="x-word">shi</span><span begin="00:01.500" end="00:01.880" ttm:role="x-word" itunes:part-of-word="1">ning</span>',
    '<span begin="00:01.960" end="00:02.220" ttm:role="x-word">so</span>',
    '<span begin="00:02.260" end="00:02.740" ttm:role="x-word">bright</span>',
    '</p>',
    '<p begin="00:05.100" end="00:09.700" ttm:agent="v1">',
    '<span begin="00:05.100" end="00:05.520" ttm:role="x-word">un</span><span begin="00:05.520" end="00:05.980" ttm:role="x-word" itunes:part-of-word="1">der</span>',
    '<span begin="00:06.040" end="00:06.420" ttm:role="x-word">ne</span><span begin="00:06.420" end="00:06.820" ttm:role="x-word" itunes:part-of-word="1">on</span>',
    '<span begin="00:06.940" end="00:07.360" ttm:role="x-word">lights</span>',
    '<span begin="00:07.420" end="00:07.820" ttm:role="x-word">to</span><span begin="00:07.820" end="00:08.200" ttm:role="x-word" itunes:part-of-word="1">night</span>',
    '<span begin="00:08.420" end="00:09.020" ttm:role="x-word">a</span><span begin="00:09.020" end="00:09.700" ttm:role="x-word" itunes:part-of-word="1">gain</span>',
    '</p>',
    '<p begin="00:10.200" end="00:13.400" ttm:agent="v1">',
    '<span begin="00:10.200" end="00:10.560" ttm:role="x-word">we</span>',
    '<span begin="00:10.580" end="00:10.900" ttm:role="x-word">were</span>',
    '<span begin="00:10.960" end="00:11.300" ttm:role="x-word">dan</span><span begin="00:11.300" end="00:11.760" ttm:role="x-word" itunes:part-of-word="1">cing</span>',
    '<span begin="00:11.840" end="00:12.100" ttm:role="x-word">in</span>',
    '<span begin="00:12.160" end="00:12.420" ttm:role="x-word">the</span>',
    '<span begin="00:12.500" end="00:13.100" ttm:role="x-word">dark</span>',
    '</p></div></body></tt>',
  ].join("");
  const cfontTsToSec = (value) => {
    const s = String(value == null ? "" : value).trim();
    if (!s) return 0;
    if (/^\d+(?:\.\d+)?s$/.test(s)) return parseFloat(s);
    if (/^\d+(?:\.\d+)?m$/.test(s)) return parseFloat(s) * 60;
    if (/^\d+(?:\.\d+)?h$/.test(s)) return parseFloat(s) * 3600;
    const fields = s.split(":");
    let secs = parseFloat(fields.pop());
    if (fields.length && /^\d+$/.test(fields[fields.length - 1])) secs += parseInt(fields.pop(), 10) * 60;
    if (fields.length && /^\d+$/.test(fields[fields.length - 1])) secs += parseInt(fields.pop(), 10) * 3600;
    return Number.isFinite(secs) ? secs : 0;
  };
  const cfontParseDemo = (xml) => {
    const lines = [];
    const lineRe = /<p\b([^>]*)>([\s\S]*?)<\/p>/gi;
    let m;
    while ((m = lineRe.exec(xml))) {
      const start = cfontTsToSec(/\bbegin="([^"]*)"/i.exec(m[1])?.[1]);
      const end = cfontTsToSec(/\bend="([^"]*)"/i.exec(m[1])?.[1]);
      const inner = m[2];
      const words = [];
      const wRe = /<span\b([^>]*)>([\s\S]*?)<\/span>/gi;
      let wm;
      let prevCloseEnd = -1;
      while ((wm = wRe.exec(inner))) {
        const text = wm[2].replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").trim();
        if (!text) continue;
        const wStart = cfontTsToSec(/\bbegin="([^"]*)"/i.exec(wm[1])?.[1]);
        const wEnd = cfontTsToSec(/\bend="([^"]*)"/i.exec(wm[1])?.[1]);
        // Apple TTML marks a syllable that CONTINUES the previous word with
        // itunes:part-of-word="1". We cannot rely on literal whitespace between
        // <span>s — the demo has none, and Apple strips it too — so the
        // attribute is the source of truth: a part-of-word syllable glues to
        // its neighbour (no space), every other syllable starts a new word.
        // Relying on whitespace alone glued every word together ("wewere…).
        const partOfWord = /\b(?:itunes:)?part-of-word="(?:1|true)"/i.test(wm[1]);
        const spaceBefore = prevCloseEnd >= 0 && !partOfWord;
        words.push({ text, start: wStart, end: wEnd, spaceBefore, partOfWord });
        prevCloseEnd = wm.index + wm[0].length;
      }
      if (words.length) lines.push({ start, end, words });
    }
    return lines;
  };
  const cfontReadFile = (file) => new Promise((resolve, reject) => {
    const ext = (file.name.split(".").pop() || "").toLowerCase();
    const mime = CUSTOM_FONT_MIME[ext];
    if (!mime) return reject(new Error("Use a .ttf, .otf, .woff or .woff2 font"));
    if (file.size > 8 * 1024 * 1024) return reject(new Error("Font file is too large (8 MB max)"));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read that file"));
    reader.onload = () => {
      // Re-wrap in a typed Blob so the data: URL carries a real font MIME — a lot
      // of font files arrive with an empty `file.type` and would become
      // `data:;base64`, which the extension's src sanitiser would reject.
      const blob = new Blob([reader.result], { type: mime });
      const asUrl = new FileReader();
      asUrl.onerror = () => reject(new Error("Could not read that file"));
      asUrl.onload = () => resolve({ name: file.name, dataUrl: String(asUrl.result) });
      asUrl.readAsDataURL(blob);
    };
    reader.readAsArrayBuffer(file);
  });
  function buildCustomFontSection(ext, values, commit) {
    let appliedFont = typeof values.customFont === "string" ? values.customFont : "";
    let pendingFont = null;
    // Which side of the Default/Custom switch the user picked. It can be Custom
    // with no face staged yet (the upload controls should still be visible).
    let customMode = !!appliedFont;
    let raf = 0;
    let t0 = 0;
    let lastNow = 0;
    let previewSeq = 0;
    let previewFace = null;

    const demoLines = cfontParseDemo(CUSTOM_FONT_DEMO_TTML);
    const baseTime = demoLines.length ? demoLines[0].start : 0;
    const endTime = demoLines.length ? demoLines[demoLines.length - 1].end : 1;
    const durationMs = Math.max(1200, (endTime - baseTime) * 1000) + 700;

    const block = h("div", { class: "ym-cfont" });
    block.append(h("div", { class: "ym-cfont-head" },
      h("div", { class: "ym-cfont-title", text: "Custom lyrics font" }),
      h("span", { class: "ym-cfont-badge", text: "Live preview" })
    ));
    block.append(h("p", {
      class: "ym-cfont-desc",
      text: "Upload a .ttf, .otf, .woff or .woff2. Both panes render with the real lyrics engine \u2014 line-synced on the left, word-synced on the right \u2014 before you apply it.",
    }));
    // Default vs custom is a real SETTING, not just a Remove button: choosing
    // Default drops the custom face and keeps the size for later.
    const defBtn = h("button", { class: "ym-cfont-mode-opt", type: "button", text: "Default" });
    const cusBtn = h("button", { class: "ym-cfont-mode-opt", type: "button", text: "Custom" });
    const modeRow = h("div", { class: "ym-cfont-mode-row" },
      h("span", { class: "ym-cfont-mode-label", text: "Font" }),
      h("div", { class: "ym-cfont-mode" }, defBtn, cusBtn)
    );
    block.append(modeRow);

    const controls = h("div", { class: "ym-cfont-controls" });
    const uploadBtn = h("button", { class: "ym-cfont-btn ym-cfont-upload", type: "button", text: appliedFont ? "Replace font" : "Upload font" });
    const fileInput = h("input", { type: "file", accept: ".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2", class: "ym-cfont-file" });
    controls.append(uploadBtn, fileInput);
    const statusEl = h("div", { class: "ym-cfont-status" + (appliedFont ? " is-on" : "") });
    const paintStatus = () => {
      const isCustom = customMode || !!appliedFont || !!pendingFont;
      if (pendingFont) {
        statusEl.textContent = "Previewing your font \u2014 press Apply to use it.";
        statusEl.classList.add("is-pending");
        statusEl.classList.remove("is-on");
      } else if (appliedFont) {
        statusEl.textContent = "Using your custom font on the lyrics.";
        statusEl.classList.remove("is-pending");
        statusEl.classList.add("is-on");
      } else if (isCustom) {
        statusEl.textContent = "No custom font yet \u2014 upload one to get started.";
        statusEl.classList.remove("is-pending", "is-on");
      } else {
        statusEl.textContent = "Using the default SpicyLyrics font.";
        statusEl.classList.remove("is-pending", "is-on");
      }
      defBtn.classList.toggle("active", !isCustom);
      cusBtn.classList.toggle("active", isCustom);
      // Default mode hides the upload/size card entirely; it belongs to Custom.
      controls.classList.toggle("is-default", !isCustom);
      uploadBtn.textContent = appliedFont ? "Replace font" : "Upload font";
    };

    const previewWrap = h("div", { class: "ym-cfont-preview hidden" });
    const applyBtn = h("button", { class: "ym-cfont-apply", type: "button", text: "Apply font" });
    const cancelBtn = h("button", { class: "ym-cfont-btn", type: "button", text: "Cancel" });
    const previewActions = h("div", { class: "ym-cfont-actions hidden" }, applyBtn, cancelBtn);

    const stopLoop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; lastNow = 0; };

    // The preview paints AND moves with the same model as the real renderer:
    // each word owns a gradient position (-20% -> 100% across its window), a
    // Scale spring (0.95 rest -> 1.0505 peak -> 1), a Y spring (dip at 90%) and
    // a Glow spring (on at 15%, off by 100%). The line flips
    // NotSung -> Active -> Sung for its alpha. The values are stepped with the
    // renderer's own Spring/Spline primitives, so the bounce matches rather
    // than merely resembling it.
    const paintSweep = (elapsedMs, dt) => {
      const rows = previewWrap.querySelectorAll(".ym-cfont-line");
      for (let r = 0; r < rows.length; r++) {
        const row = rows[r];
        const ls = Number(row.dataset.start);
        const le = Number(row.dataset.end);
        const lineState = elapsedMs < ls ? "NotSung" : elapsedMs > le ? "Sung" : "Active";
        row.classList.toggle("NotSung", lineState === "NotSung");
        row.classList.toggle("Active", lineState === "Active");
        row.classList.toggle("Sung", lineState === "Sung");
        const words = row.querySelectorAll(".word");
        for (let i = 0; i < words.length; i++) {
          const word = words[i];
          const s = Number(word.dataset.start);
          const e = Number(word.dataset.end);
          const prog = elapsedMs <= s ? 0 : elapsedMs >= e ? 1 : (elapsedMs - s) / Math.max(1, e - s);
          const wState = elapsedMs < s ? "NotSung" : elapsedMs > e ? "Sung" : "Active";
          const target = wState === "Active" ? prog : wState === "Sung" ? 1 : 0;
          const store = word._cf;
          if (store) {
            // Line-timed words never bounce (upstream pins scale 1 / Y 0), but
            // they still carry the glow that follows the line's sweep.
            store.scale.SetGoal(store.lineTimed ? 1 : (wState === "Active" ? CFONT_SCALE_SPLINE.at(prog) : wState === "Sung" ? 1 : 0.95));
            store.y.SetGoal(store.lineTimed ? 0 : (wState === "Active" ? CFONT_Y_SPLINE.at(prog) : 0));
            store.glow.SetGoal(CFONT_GLOW_SPLINE.at(target));
            const sc = store.scale.Step(dt);
            const yy = store.y.Step(dt);
            const gl = store.glow.Step(dt);
            word.style.transform = "translate3d(0, calc(1em * " + yy.toFixed(5) + "), 0) scale(" + sc.toFixed(5) + ")";
            word.style.setProperty("--cf-glow", gl.toFixed(4));
          }
          word.style.setProperty("--cf-p", (-20 + 120 * prog).toFixed(2) + "%");
        }
      }
    };
    const tick = (now) => {
      if (!previewWrap.isConnected) { raf = 0; return; }
      const dt = lastNow ? Math.min(0.05, (now - lastNow) / 1000) : 0.016;
      lastNow = now;
      paintSweep(t0 ? (now - t0) % durationMs : 0, dt);
      raf = requestAnimationFrame(tick);
    };
    const startLoop = () => {
      stopLoop();
      if (reducedMotion()) { paintSweep(durationMs + 1, 1); return; }
      t0 = performance.now();
      lastNow = 0;
      raf = requestAnimationFrame(tick);
    };

    const attachSprings = (el, lineTimed) => {
      el._cf = {
        lineTimed,
        scale: new CfontSpring(lineTimed ? 1 : 0.95, CFONT_SCALE_SPRING[0], CFONT_SCALE_SPRING[1]),
        y: new CfontSpring(0, CFONT_Y_SPRING[0], CFONT_Y_SPRING[1]),
        glow: new CfontSpring(0, CFONT_GLOW_SPRING[0], CFONT_GLOW_SPRING[1]),
      };
      return el;
    };
    const makeLine = (line, mode) => {
      const row = h("div", { class: "ym-cfont-line" + (mode === "lsync" ? " line-timed" : "") });
      row.dataset.start = String((line.start - baseTime) * 1000);
      row.dataset.end = String((line.end - baseTime) * 1000);
      if (mode === "lsync") {
        // Line-synced: one .word, one sweep across the whole line window.
        const w = attachSprings(h("span", {
          class: "word",
          text: line.words.map((x, i) => (i && x.spaceBefore ? " " : "") + x.text).join(""),
        }), true);
        w.dataset.start = row.dataset.start;
        w.dataset.end = row.dataset.end;
        row.append(w);
      } else {
        // Word-synced: one .word per syllable; PartOfWord glues continuations.
        // A flex row drops whitespace-only text nodes, so the gap between words
        // must be a real element (the renderer uses .letter.SpaceLetter for the
        // same reason) — without it every word runs together ("ningso).
        // Each WORD is wrapped in a nowrap group so its syllables can never be
        // split across two rows ("to" on one line, "night" on the next).
        let group = null;
        line.words.forEach((w) => {
          if (!w.partOfWord) {
            if (w.spaceBefore) row.append(h("span", { class: "ym-cfont-space", text: " " }));
            group = h("span", { class: "ym-cfont-word-group" });
            row.append(group);
          }
          const el = attachSprings(h("span", { class: "word" + (w.partOfWord ? " PartOfWord" : ""), text: w.text }), false);
          el.dataset.start = String((w.start - baseTime) * 1000);
          el.dataset.end = String((w.end - baseTime) * 1000);
          (group || row).append(el);
        });
      }
      return row;
    };
    const renderPreview = (family) => {
      previewWrap.replaceChildren();
      [["lsync", "Line-synced"], ["wsync", "Word-synced"]].forEach(([mode, label]) => {
        const pane = h("div", { class: "ym-cfont-pane" }, h("div", { class: "ym-cfont-pane-label", text: label }));
        const stage = h("div", { class: "ym-cfont-stage" });
        demoLines.forEach((line) => stage.append(makeLine(line, mode)));
        pane.append(stage);
        previewWrap.append(pane);
      });
      // A pending upload previews under its own temporary family; an applied
      // font previews through --ym-sl-lyric-font — exactly what the lyrics use.
      if (family) previewWrap.style.setProperty("--ym-cfont-family", '"' + family + '"');
      else previewWrap.style.removeProperty("--ym-cfont-family");
      previewWrap.classList.remove("hidden");
      startLoop();
    };

    uploadBtn.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", () => {
      const file = fileInput.files && fileInput.files[0];
      fileInput.value = "";
      if (!file) return;
      cfontReadFile(file)
        .then(({ dataUrl }) => {
          // A fresh family per upload: reusing one name would leave the previous
          // FontFace competing for the same family and the pane could keep the
          // old glyphs after a "Replace".
          const family = "ym-cfont-preview-" + (++previewSeq);
          const face = new FontFace(family, 'url("' + dataUrl + '")');
          return face.load().then((loaded) => {
            if (document.fonts && document.fonts.add) {
              if (previewFace) { try { document.fonts.delete(previewFace); } catch (e) { /* ignore */ } }
              document.fonts.add(loaded);
            }
            previewFace = loaded;
            pendingFont = dataUrl;
            customMode = true;
            renderPreview(family);
            previewActions.classList.remove("hidden");
            paintStatus();
          });
        })
        .catch((err) => toast(err && err.message ? err.message : "Could not read that font"));
    });
    // Show the applied font's own preview (read-only). No pending file means the
    // Apply/Cancel pair has nothing to act on, so it stays hidden.
    const dropPreviewFace = () => {
      if (previewFace && document.fonts) {
        try { document.fonts.delete(previewFace); } catch (e) { /* ignore */ }
      }
      previewFace = null;
    };
    const showApplied = () => {
      previewActions.classList.add("hidden");
      if (appliedFont) renderPreview(null);
      else { previewWrap.classList.add("hidden"); stopLoop(); }
    };

    applyBtn.addEventListener("click", () => {
      if (!pendingFont) return;
      appliedFont = pendingFont;
      pendingFont = null;
      customMode = true;
      commit({ customFont: appliedFont });
      paintStatus();
      showApplied();
      toast("Custom font applied");
    });
    cancelBtn.addEventListener("click", () => {
      pendingFont = null;
      dropPreviewFace();
      paintStatus();
      showApplied();
    });
    // "Default" is the explicit revert setting. It ALWAYS posts the clear, even
    // when the local state looks empty: a panel built before the persistence
    // fix can still be showing "default" while a face is live, and one click
    // must still be enough to get SpicyLyrics back.
    defBtn.addEventListener("click", () => {
      customMode = false;
      appliedFont = "";
      pendingFont = null;
      dropPreviewFace();
      commit({ customFont: "" });
      previewWrap.classList.add("hidden");
      previewActions.classList.add("hidden");
      stopLoop();
      paintStatus();
      toast("Using the default font");
    });
    // "Custom" reveals the upload/size card; it does not force the picker open.
    cusBtn.addEventListener("click", () => {
      customMode = true;
      paintStatus();
    });

    block.append(controls, statusEl, previewWrap, previewActions);
    paintStatus();
    // An already-applied font shows its preview on open, so the section never
    // looks empty after a reload.
    if (appliedFont) showApplied();
    // The section lives inside a collapsed disclosure: only run the rAF loop
    // while it is actually open, or the preview burns frames off-screen.
    const setActive = (open) => {
      if (!open) { stopLoop(); return; }
      if (!previewWrap.classList.contains("hidden")) startLoop();
    };
    // "Reset to defaults" also drops the font; keep this block's local state in
    // sync with the settings object the reset just replaced.
    const reset = () => {
      customMode = false;
      appliedFont = "";
      pendingFont = null;
      dropPreviewFace();
      previewWrap.classList.add("hidden");
      previewActions.classList.add("hidden");
      stopLoop();
      paintStatus();
    };
    stopLoop();
    return { el: block, setActive, reset };
  }

  // ---- Report a problem ------------------------------------
  // A red "Report a problem" button in every add-on's settings opens a frosted,
  // dimmed modal: pick an issue (or Other -> a textarea), then Send -> "Thanks for
  // reporting!". Send posts the report through the background worker (see submitReport). Singleton overlay
  // on <body>, reused across add-ons.
  let reportOverlay = null;
  const reportedExts = new Set(); // ext ids reported this session (per-add-on gate)
  let reportSendCount = 0;        // total reports sent this session
  const REPORT_MAX = 3;           // beyond this, the panel points to Discord only
  let currentReportExtId = "";
  let currentReportExtName = "";    // ext id currently open in the modal
  let reportGen = 0;              // bumped on open; guards stale close/Send callbacks
  const REPORT_DISCORD_URL = "https://discord.gg/wsZxTSnaMa";
  function reportIssuesFor(ext) {
    const byId = {
      "ytmod-spicy-lyrics": ["Lyrics not showing", "Fullscreen", "Lyric sources", "Other"],
      "ytmod-smooth-motion": ["Animations look wrong", "Panel / corner motion", "Performance / lag", "Buttons / controls", "Other"],
      "ytmod-dynamic": ["Cover art animation", "Video background / backdrop", "Gallery dimming", "Performance", "Other"],
      "ytmod-sleep-timer": ["Timer never fires", "Fade / volume", "Pause behaviour", "Other"],
      "ytmod-pip-lyrics": ["Picture-in-picture window", "Lyrics inside PiP", "Controls", "Other"],
    };
    return (ext && byId[ext.id]) || ["Doesn't work", "Visual / layout", "Performance", "Buttons / controls", "Other"];
  }
  // Discord link (inline, with a top-right arrow), shared by the report and
  // feedback views' thanks states.
  function makeReportDiscordLink() {
    const arrowNs = "http://www.w3.org/2000/svg";
    const arrow = document.createElementNS(arrowNs, "svg");
    arrow.setAttribute("viewBox", "0 0 24 24");
    arrow.setAttribute("class", "ym-report-discord-arrow");
    arrow.setAttribute("aria-hidden", "true");
    ["M7 17 17 7", "M8 7h9v9"].forEach((d) => {
      const path = document.createElementNS(arrowNs, "path");
      path.setAttribute("d", d);
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", "currentColor");
      path.setAttribute("stroke-width", "2.5");
      path.setAttribute("stroke-linecap", "round");
      path.setAttribute("stroke-linejoin", "round");
      arrow.appendChild(path);
    });
    return h("a", { class: "ym-report-discord", href: REPORT_DISCORD_URL, target: "_blank", rel: "noopener noreferrer" },
      h("span", { class: "ym-report-discord-text", text: "Join our Discord" }), arrow);
  }
  /* ---- submitting reports and feedback -------------------
     One endpoint, two kinds. The request goes through the service worker: it
     owns the host permission, so the page's CORS policy never applies, and the
     Discord bot token stays on the server — it is never in the extension.
     Nothing identifying is sent: add-on, version, what broke, and the words
     typed in the box. */
  const REPORTS_URL = "https://api.aurora-lyrics.com/v1/reports";
  const REPORT_ERROR_TEXT = "Couldn't send. Check your connection and try again.";
  function reportRequestId() {
    try {
      if (crypto && typeof crypto.randomUUID === "function") return crypto.randomUUID();
    } catch (_) {}
    return String(Date.now()) + "-" + Math.random().toString(36).slice(2, 10);
  }
  function submitReport(payload) {
    return new Promise((resolve) => {
      let settled = false;
      const done = (result) => { if (settled) return; settled = true; resolve(result || { ok: false, status: 0 }); };
      try {
        chrome.runtime.sendMessage(
          { type: "ym-post-report", url: REPORTS_URL, body: JSON.stringify(payload) },
          (response) => {
            if (chrome.runtime.lastError) { done({ ok: false, status: 0 }); return; }
            done(response);
          }
        );
      } catch (_) {
        done({ ok: false, status: 0 });
      }
      // A hung worker must not leave the button on "Sending…" forever.
      window.setTimeout(() => done({ ok: false, status: 0 }), 8000);
    });
  }

  function buildReportProblem() {
    const scrim = h("div", { class: "ym-report-scrim hidden" });
    const card = h("div", { class: "ym-report-card" });
    // Whole PICK view (title + × + sub + options + other + send) fades out as one.
    const pick = h("div", { class: "ym-report-pick" });
    const title = h("div", { class: "ym-report-title" });
    const x = h("button", { class: "ym-report-x", type: "button", "aria-label": "Close", title: "Close", text: "\u00d7" });
    pick.append(h("div", { class: "ym-report-head" }, title, x));
    pick.append(h("div", { class: "ym-report-sub", text: "Pick one of the options below" }));
    const options = h("div", { class: "ym-report-options" });
    const otherWrap = h("div", { class: "ym-report-other hidden" });
    const otherInput = h("textarea", {
      class: "ym-report-other-input",
      placeholder: "Tell us what went wrong\u2026",
      rows: "3",
      maxlength: "1000",
    });
    otherWrap.append(otherInput);
    const send = h("button", { class: "ym-report-send", type: "button", text: "Send" });
    send.disabled = true;
    const sendError = h("div", { class: "ym-report-error hidden" });

    let rows = [];
    // Single source of truth for the Other textarea. It used to
    // be driven ONLY by the Other row's own click, so its visibility could drift
    // out of sync with the row's checked state — e.g. it vanished after another
    // option was picked. Deriving it from the row on EVERY click makes it
    // idempotent, and clearing a stale inline card height on show means a
    // previous collapse can never clip the box.
    let otherVisible = false;
    // Held by reference, never by inline style: a finished forwards-fill animation
    // outranks `card.style.height`, so clearing the style does not end it.
    let cardHAnim = null;
    const syncOther = () => {
      const otherRow = rows.find((r) => r.getAttribute("data-value") === "Other");
      const want = !!(otherRow && otherRow.classList.contains("selected"));
      if (want === otherVisible) return;
      otherVisible = want;
      if (want) {
        if (cardHAnim) { try { cardHAnim.cancel(); } catch (e) {} cardHAnim = null; }
        card.style.height = ""; // a pinned height from a past collapse would clip it
        card.style.overflow = ""; // an interrupted shrink may still be clipping
        // The collapse ended with fill:"forwards", and a finished forwards
        // animation keeps applying its last frame — opacity 0, height 0 — even
        // after `hidden` is gone. That is why picking Other a second time left an
        // empty gap where the textarea used to be.
        if (otherWrap.getAnimations) otherWrap.getAnimations().forEach((a) => a.cancel());
        otherWrap.style.height = "";
        otherWrap.classList.remove("hidden");
        if (!reducedMotion() && otherWrap.animate) {
          otherWrap.animate(
            [{ opacity: 0, height: "0px" }, { opacity: 1, height: otherWrap.scrollHeight + "px" }],
            { duration: 320, easing: "cubic-bezier(.22,1,.36,1)" }
          );
        }
        otherInput.focus();
        return;
      }
      // Smooth OUT: collapse the wrapper AND animate the card's height down in
      // step, so the surface shrinks together instead of the border snapping.
      if (cardHAnim) { try { cardHAnim.cancel(); } catch (e) {} cardHAnim = null; }
      if (otherWrap.getAnimations) otherWrap.getAnimations().forEach((a) => a.cancel());
      card.style.height = "";
      otherWrap.style.height = "";
      const cardH = card.offsetHeight;
      const wrapH = otherWrap.offsetHeight;
      if (!reducedMotion() && otherWrap.animate) {
        track(otherWrap.animate(
          [{ opacity: 1, height: wrapH + "px" }, { opacity: 0, height: "0px" }],
          { duration: 260, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" }
        )).onfinish = () => {
          otherWrap.classList.add("hidden");
          otherWrap.style.height = "";
          // The wrapper is gone, so the card's natural height is the pinned one.
          // Clearing here (not from the card animation's own finish) keeps the two
          // from disagreeing for a frame.
          card.style.height = "";
          card.style.overflow = "";
          cardHAnim = null;
        };
        if (card.animate && wrapH > 0 && cardH > wrapH) {
          // Hiding the wrapper drops its height AND the pick column's gap.
          const gap = parseFloat(getComputedStyle(pick).rowGap) || 0;
          const targetH = cardH - wrapH - gap;
          // Pin the END height and animate into it with no fill: WAAPI outranks the
          // inline style only while it plays, so finishing leaves the pin in charge.
          // A pin that trails the content for a frame raises the card's scrollbar,
          // which steals width and shifts the whole form left as it appears. Clip
          // for the 260ms shrink; the real overflow comes back with the pin.
          card.style.height = targetH + "px";
          card.style.overflow = "hidden";
          cardHAnim = track(card.animate(
            [{ height: cardH + "px" }, { height: targetH + "px" }],
            { duration: 260, easing: "cubic-bezier(.22,1,.36,1)" }
          ));
        }
      } else {
        otherWrap.classList.add("hidden");
      }
    };
    const renderOptions = (issues) => {
      options.replaceChildren();
      // Fresh rows are all unselected and openReportProblem() re-hides the
      // textarea, so the derived flag has to start false — otherwise syncOther()
      // believes it is already in the right state and skips showing it again.
      otherVisible = false;
      rows = issues.map((label) => {
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("viewBox", "0 0 24 24");
        const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
        p.setAttribute("d", "M5 13l4 4L19 7");
        p.setAttribute("fill", "none");
        p.setAttribute("stroke", "currentColor");
        p.setAttribute("stroke-width", "3");
        p.setAttribute("stroke-linecap", "round");
        p.setAttribute("stroke-linejoin", "round");
        svg.appendChild(p);
        const circle = h("span", { class: "ym-report-radio" }, h("span", { class: "ym-report-check" }, svg));
        const row = h("button", {
          class: "ym-report-option", type: "button", role: "checkbox", "aria-checked": "false", "data-value": label,
        }, h("span", { class: "ym-report-option-label", text: label }), circle);
        // MULTI-SELECT: more than one of these is usually true at
        // the same time, so each row toggles independently instead of clearing the
        // others. Send unlocks as soon as ANY row is selected, and the Other
        // textarea follows that row's own checked state rather than the whole form.
        row.addEventListener("click", () => {
          const on = !row.classList.contains("selected");
          row.classList.toggle("selected", on);
          row.setAttribute("aria-checked", on ? "true" : "false");
          send.disabled = !rows.some((r) => r.classList.contains("selected"));
          syncOther();
        });
        options.appendChild(row);
        return row;
      });
    };
    pick.append(options, otherWrap, send, sendError);

    const thanks = h("div", { class: "ym-report-thanks hidden" },
      h("div", { class: "ym-report-thanks-title", text: "Thanks for reporting!" }),
      h("div", { class: "ym-report-thanks-sub" },
        document.createTextNode("Need extra help? "),
        makeReportDiscordLink(),
        document.createTextNode(".")
      ),
      h("button", { class: "ym-report-close", type: "button", text: "Close" })
    );
    // Shown on a LATER re-open, once THIS add-on has already been reported.
    const done = h("div", { class: "ym-report-done hidden" },
      h("div", { class: "ym-report-done-title", text: "You've already reported" }),
      h("div", { class: "ym-report-done-sub" },
        document.createTextNode("If you're experiencing another bug, please "),
        makeReportDiscordLink(),
        document.createTextNode(".")
      ),
      h("button", { class: "ym-report-close", type: "button", text: "Close" })
    );
    // Shown once this session has hit the report cap (Discord only from here).
    const blocked = h("div", { class: "ym-report-done hidden" },
      h("div", { class: "ym-report-done-title", text: "You can't report anymore" }),
      h("div", { class: "ym-report-done-sub" },
        document.createTextNode("You've reached the report limit. Please "),
        makeReportDiscordLink(),
        document.createTextNode(" if you need help.")
      ),
      h("button", { class: "ym-report-close", type: "button", text: "Close" })
    );

    card.append(pick, thanks, done, blocked);
    scrim.appendChild(card);

    // Track + cancel running animations so a re-open never inherits a stale
    // fill:forwards or a stale close timer (the "opens then abruptly closes" bug).
    const lives = [];
    const track = (a) => { if (a) lives.push(a); return a; };
    const cancelAll = () => { lives.forEach((a) => { try { a.cancel(); } catch (_) {} }); lives.length = 0; };
    const resetStyles = () => {
      pick.style.filter = ""; pick.style.opacity = ""; pick.style.transform = "";
      thanks.style.opacity = ""; thanks.style.transform = ""; thanks.style.filter = "";
      done.style.opacity = ""; done.style.transform = ""; done.style.filter = "";
      blocked.style.opacity = ""; blocked.style.transform = ""; blocked.style.filter = "";
      card.style.height = ""; card.style.opacity = ""; card.style.transform = ""; card.style.filter = "";
      card.style.overflow = ""; // a resize cut short by a reopen may still be clipping
    };
    const markReported = () => {
      reportSendCount++;
      if (currentReportExtId) reportedExts.add(currentReportExtId);
    };

    const closeReport = () => {
      const genAtClose = reportGen;
      cancelAll();
      if (reducedMotion() || !scrim.animate) { scrim.classList.add("hidden"); return; }
      const a = track(card.animate(
        [{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(.96) translateY(8px)", filter: "blur(6px)" }],
        { duration: 200, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" }));
      track(scrim.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: "ease-out", fill: "forwards" }));
      // A close scheduled before a re-open must NOT hide the freshly opened modal.
      const finishClose = () => {
        if (genAtClose !== reportGen) return;
        scrim.classList.add("hidden");
        cancelAll();
      };
      a.onfinish = finishClose;
      window.setTimeout(finishClose, 320);
    };
    x.addEventListener("click", closeReport);
    thanks.querySelector(".ym-report-close").addEventListener("click", closeReport);
    done.querySelector(".ym-report-close").addEventListener("click", closeReport);
    blocked.querySelector(".ym-report-close").addEventListener("click", closeReport);
    scrim.addEventListener("click", (e) => { if (e.target === scrim) closeReport(); });

    send.addEventListener("click", async () => {
      if (send.disabled) return;
      const issues = rows.filter((r) => r.classList.contains("selected")).map((r) => r.getAttribute("data-value"));
      const other = otherVisible ? otherInput.value.trim() : "";
      send.disabled = true;
      send.textContent = "Sending…";
      sendError.classList.add("hidden");
      const result = await submitReport({
        kind: "bug",
        addon: currentReportExtId,
        addonName: currentReportExtName,
        version: runningVersion(),
        issues: issues,
        message: other,
        id: reportRequestId(),
        at: Date.now(),
      });
      send.textContent = "Send";
      if (!result.ok) {
        // Nothing was recorded, so the form stays open with what they typed.
        send.disabled = false;
        sendError.textContent = REPORT_ERROR_TEXT;
        sendError.classList.remove("hidden");
        return;
      }
      if (reducedMotion() || !pick.animate) { pick.classList.add("hidden"); thanks.classList.remove("hidden"); markReported(); return; }
      // Track this fade so a re-open's cancelAll() clears it — an untracked
      // fill:forwards would pin `pick` at opacity:0 and render the form invisible
      // (the "blank white panel" on the next open).
      track(pick.animate(
        [{ opacity: 1, transform: "none", filter: "blur(0)" }, { opacity: 0, transform: "translateY(-8px)", filter: "blur(6px)" }],
        { duration: 240, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" }
      )).onfinish = () => {
        const fromH = card.offsetHeight;
        pick.classList.add("hidden");
        pick.style.filter = "";
        thanks.classList.remove("hidden");
        markReported();
        const toH = card.offsetHeight;
        // Smoothly resize the card to the thanks layout. The end
        // height is pinned and the animation runs without `fill`: a forwards frame
        // keeps outranking the inline style, and a pin that trails the content
        // raises the card's scrollbar for a frame, shifting everything sideways.
        if (card.animate && toH > 0 && fromH !== toH) {
          card.style.height = toH + "px";
          card.style.overflow = "hidden";
          const shrink = track(card.animate(
            [{ height: fromH + "px" }, { height: toH + "px" }],
            { duration: 380, easing: "cubic-bezier(.34,1.2,.5,1)" }));
          shrink.onfinish = () => { card.style.height = ""; card.style.overflow = ""; };
        }
        track(thanks.animate(
          [{ opacity: 0, transform: "translateY(12px)", filter: "blur(6px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }],
          { duration: 460, easing: "cubic-bezier(.34,1.4,.5,1)" }));
      };
    });

    document.body.appendChild(scrim);
    reportOverlay = { scrim, title, pick, thanks, done, blocked, options, otherWrap, otherInput, send, sendError, renderOptions, cancelAll, resetStyles };
    return reportOverlay;
  }
  function openReportProblem(ext) {
    const r = reportOverlay || buildReportProblem();
    ++reportGen;               // invalidate any in-flight close/Send callbacks
    r.cancelAll();             // kill stale fill:forwards so nothing looks "closed"
    r.resetStyles();           // clear inline height/opacity/transform from last time
    currentReportExtId = (ext && ext.id) || "";
    currentReportExtName = (ext && ext.name) || "";
    const atLimit = reportSendCount >= REPORT_MAX;
    const alreadyExt = !atLimit && reportedExts.has(currentReportExtId);
    const showingPick = !atLimit && !alreadyExt;
    const nameTitle = `Report a problem with ${ext && ext.name ? ext.name : "Aurora Lyrics"}`;
    r.pick.classList.add("hidden");
    r.thanks.classList.add("hidden");
    r.done.classList.add("hidden");
    r.blocked.classList.add("hidden");
    if (showingPick) {
      // Fresh report (per add-on): show the pick form and build its options.
      r.title.textContent = nameTitle;
      r.pick.classList.remove("hidden");
      r.otherWrap.classList.add("hidden");
      r.otherInput.value = "";
      r.send.disabled = true;
      r.send.textContent = "Send";
      r.sendError.classList.add("hidden");
      r.renderOptions(reportIssuesFor(ext));
    } else if (alreadyExt) {
      // This add-on was already reported this session (others can still report).
      r.title.textContent = nameTitle;
      r.done.classList.remove("hidden");
    } else {
      // Session report cap reached: point to Discord only.
      r.title.textContent = "Report a problem";
      r.blocked.classList.remove("hidden");
    }
    r.scrim.classList.remove("hidden");
    if (reducedMotion() || !r.scrim.animate) return;
    r.scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "ease-out" });
    const card = r.scrim.querySelector(".ym-report-card");
    if (card && card.animate) {
      card.animate(
        [{ opacity: 0, transform: "scale(.96) translateY(10px)", filter: "blur(6px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }],
        { duration: 440, easing: "cubic-bezier(.34,1.4,.5,1)" });
    }
    if (showingPick) {
      Array.from(r.options.children).forEach((row, i) => {
        if (!row.animate) return;
        row.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }],
          { duration: 420, delay: 80 + i * 45, easing: "cubic-bezier(.34,1.4,.5,1)", fill: "backwards" });
      });
    }
  }
  // ---- Discord feedback -----------------------------------
  // Feedback goes straight to the community Discord. No form and no relay:
  // one short callout with the invite shown, shared by the header and the
  // add-on footer.
  let feedbackOverlay = null;
  function buildFeedback() {
    const scrim = h("div", { class: "ym-report-scrim hidden" });
    const card = h("div", { class: "ym-report-card" });
    const form = h("div", { class: "ym-report-pick" });
    const title = h("div", { class: "ym-report-title", text: "Feedback" });
    const x = h("button", { class: "ym-report-x", type: "button", "aria-label": "Close", title: "Close", text: "\u00d7" });
    form.append(h("div", { class: "ym-report-head" }, title, x));
    const sub = h("div", { class: "ym-report-sub", text: "Join our Discord for feedback." });
    const link = h("a", {
      class: "ym-feedback-discord",
      href: REPORT_DISCORD_URL,
      target: "_blank",
      rel: "noopener noreferrer",
    }, h("span", { text: "discord.gg/wsZxTSnaMa" }));
    form.append(sub, link);
    card.append(form);
    scrim.appendChild(card);
    document.body.appendChild(scrim);

    let isOpen = false;
    // A finished forwards-fill would pin the card or the form at opacity 0 on the
    // next open, so every show/close cancels and clears both layers first.
    const clearAnim = (el) => {
      if (!el) return;
      if (el.getAnimations) el.getAnimations().forEach((a) => { try { a.cancel(); } catch (_) {} });
      el.style.opacity = "";
      el.style.transform = "";
      el.style.filter = "";
    };
    const hide = () => {
      scrim.classList.add("hidden");
      clearAnim(card);
      clearAnim(form);
      clearAnim(scrim);
    };
    const close = () => {
      if (!isOpen) return;
      isOpen = false;
      if (reducedMotion() || !card.animate) { hide(); return; }
      const finish = () => hide();
      card.animate(
        [{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(.96) translateY(8px)" }],
        { duration: 200, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" }
      ).onfinish = finish;
      scrim.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: "ease-out", fill: "forwards" });
      window.setTimeout(finish, 320);
    };
    x.addEventListener("click", close);
    scrim.addEventListener("click", (e) => { if (e.target === scrim) close(); });

    return {
      open() {
        isOpen = true;
        clearAnim(card);
        clearAnim(form);
        clearAnim(scrim);
        form.classList.remove("hidden");
        scrim.classList.remove("hidden");
        if (!reducedMotion() && card.animate) {
          scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "ease-out" });
          card.animate(
            [{ opacity: 0, transform: "scale(.96) translateY(10px)" }, { opacity: 1, transform: "none" }],
            { duration: 420, easing: "cubic-bezier(.34,1.4,.5,1)" }
          );
        }
        window.setTimeout(() => { if (isOpen) link.focus(); }, 60);
      },
      close,
    };
  }
  function openFeedback() {
    const r = feedbackOverlay || (feedbackOverlay = buildFeedback());
    r.open();
  }

  // Appends the add-on's footer actions to a detail host: "Feedback" and
  // "Report a problem". EVERY add-on gets both — even ones with no settings —
  // and neither reads as an Uninstall/Action button.
  function mountReportButton(host, ext) {
    const feedback = h("button", { class: "ym-feedback-btn", type: "button", text: "Feedback", title: "Join our Discord for feedback" });
    feedback.addEventListener("click", () => openFeedback());
    const report = h("button", { class: "ym-report-btn", type: "button", text: "Report a problem" });
    report.addEventListener("click", () => openReportProblem(ext));
    host.appendChild(h("div", { class: "ym-report-foot" }, feedback, report));
  }

  /* ===== custom background storage =====================
     A user-uploaded backdrop can be many megabytes, so it lives in IndexedDB —
     localStorage has a ~5MB cap and syncs badly (rule 7 in DEVELOPERS/IDEAS).
     One store, keyed by add-on id. Only the BLOB is stored; the settings row
     keeps a boolean so the extension knows one exists. */
  const BG_DB_NAME = "aurora-bg";
  const BG_DB_STORE = "images";
  const BG_MAX_BYTES = 25 * 1024 * 1024;
  const BG_MAX_EDGE = 2560;
  let bgDbPromise = null;

  function bgDb() {
    if (bgDbPromise) return bgDbPromise;
    bgDbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(BG_DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(BG_DB_STORE)) db.createObjectStore(BG_DB_STORE);
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
        req.onblocked = () => resolve(null);
      } catch (_) { resolve(null); }
    });
    return bgDbPromise;
  }

  async function bgStore(mode, fn) {
    const db = await bgDb();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(BG_DB_STORE, mode);
        const store = tx.objectStore(BG_DB_STORE);
        const req = fn(store);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch (_) { resolve(null); }
    });
  }

  const bgPut = (key, record) => bgStore("readwrite", (st) => st.put(record, key));
  const bgGet = (key) => bgStore("readonly", (st) => st.get(key));
  const bgDel = (key) => bgStore("readwrite", (st) => st.delete(key));

  // Downscale on import so a 40MP photo does not cost 200MB of VRAM. Anything
  // already small enough is stored untouched (no needless re-encode).
  async function bgPrepare(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((resolve, reject) => {
        const i = new Image();
        i.onload = () => resolve(i);
        i.onerror = reject;
        i.src = url;
      });
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      const scale = Math.min(1, BG_MAX_EDGE / Math.max(w, h));
      if (scale >= 1 && file.size <= 8 * 1024 * 1024) return { blob: file, w, h };
      const cw = Math.max(1, Math.round(w * scale));
      const ch = Math.max(1, Math.round(h * scale));
      const canvas = document.createElement("canvas");
      canvas.width = cw;
      canvas.height = ch;
      canvas.getContext("2d").drawImage(img, 0, 0, cw, ch);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
      return { blob: blob || file, w: cw, h: ch };
    } catch (_) {
      return null;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function bgFormatBytes(n) {
    if (!n) return "";
    if (n < 1024 * 1024) return Math.round(n / 1024) + " KB";
    return (n / (1024 * 1024)).toFixed(1) + " MB";
  }

  /* Custom file picker for an image setting. Fully custom chrome — the only
     native part is the OS file dialog itself, which cannot be styled. The
     thumbnail always shows the RAW image (no Kawarp, no blur), so it is a
     faithful preview of what was imported. */
  const FILE_ICON = "M21 19V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2zM8.5 13.5l2.5 3 3.5-4.5 4.5 6H5z";

  function buildFileControl(ext, setting, commit) {
    const row = h("div", { class: "ym-detail-setting-row ym-file-row", "data-key": setting.key });
    row.appendChild(h("div", { class: "ym-detail-setting-label", text: setting.label }));

    const control = h("div", { class: "ym-detail-setting-control ym-file-control" });
    const card = h("div", { class: "ym-file-card" });
    const thumb = h("div", { class: "ym-file-thumb" });
    const info = h("div", { class: "ym-file-info" });
    const nameEl = h("div", { class: "ym-file-name", text: "No image selected" });
    const metaEl = h("div", { class: "ym-file-meta", text: "PNG, JPG or WebP \u00b7 up to 25 MB" });
    info.append(nameEl, metaEl);
    const actions = h("div", { class: "ym-file-actions" });
    const pickBtn = h("button", { class: "ym-file-btn", type: "button", text: "Choose image" });
    const clearBtn = h("button", { class: "ym-file-btn ym-file-btn-quiet", type: "button", text: "Remove" });
    const input = h("input", {
      class: "ym-file-input", type: "file", accept: "image/*",
      tabindex: "-1", "aria-hidden": "true",
    });
    actions.append(pickBtn, clearBtn);
    card.append(thumb, info, actions);
    control.append(card, input);
    row.appendChild(control);

    let previewUrl = "";
    function paint(url, name, meta, animate) {
      if (previewUrl && previewUrl !== url) URL.revokeObjectURL(previewUrl);
      previewUrl = url;
      thumb.replaceChildren();
      if (url) {
        const img = h("img", { class: "ym-file-img", src: url, alt: "" });
        thumb.appendChild(img);
        if (animate && img.animate) {
          img.animate(
            [{ opacity: 0, transform: "scale(.92)" }, { opacity: 1, transform: "none" }],
            { duration: 340, easing: "cubic-bezier(.34,1.3,.5,1)" }
          );
        }
        thumb.classList.add("has-image");
      } else {
        thumb.appendChild(svgIcon(FILE_ICON));
        thumb.classList.remove("has-image");
      }
      nameEl.textContent = name || "No image selected";
      metaEl.textContent = meta || "PNG, JPG or WebP \u00b7 up to 25 MB";
      clearBtn.disabled = !url;
      clearBtn.classList.toggle("is-off", !url);
    }
    paint("", "", "", false);

    // Read any stored blob AFTER the row is in the DOM, so a re-render never
    // leaves the thumbnail permanently empty.
    bgGet(ext.id).then((rec) => {
      if (!row.isConnected) return;
      if (!rec || !rec.blob) return;
      const meta = [
        rec.w && rec.h ? rec.w + " \u00d7 " + rec.h : "",
        bgFormatBytes(rec.bytes || rec.blob.size),
      ].filter(Boolean).join(" \u00b7 ");
      paint(URL.createObjectURL(rec.blob), rec.name || "Background image", meta, false);
    }).catch(() => {});

    pickBtn.addEventListener("click", () => input.click());

    input.addEventListener("change", async () => {
      const file = input.files && input.files[0];
      input.value = "";
      if (!file) return;
      if (!/^image\//.test(file.type)) { toast("That file is not an image"); return; }
      if (file.size > BG_MAX_BYTES) { toast("Image is larger than 25 MB"); return; }
      card.classList.add("is-busy");
      const prepared = await bgPrepare(file);
      card.classList.remove("is-busy");
      if (!prepared) { toast("Could not read that image"); return; }
      await bgPut(ext.id, {
        blob: prepared.blob,
        name: file.name,
        w: prepared.w,
        h: prepared.h,
        bytes: prepared.blob.size,
      });
      const meta = prepared.w + " \u00d7 " + prepared.h + " \u00b7 " + bgFormatBytes(prepared.blob.size);
      paint(URL.createObjectURL(prepared.blob), file.name, meta, true);
      commit({ [setting.key]: true });
    });

    clearBtn.addEventListener("click", async () => {
      if (clearBtn.disabled) return;
      const img = thumb.querySelector(".ym-file-img");
      if (img && img.animate) {
        const a = img.animate(
          [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.92)" }],
          { duration: 220, easing: "cubic-bezier(.4,0,.7,1)", fill: "forwards" }
        );
        await new Promise((resolve) => { a.onfinish = resolve; window.setTimeout(resolve, 300); });
      }
      await bgDel(ext.id);
      paint("", "", "", false);
      commit({ [setting.key]: false });
    });

    return row;
  }

  let addonNumericLabels = null;
  let addonNumericLoad = null;

  function prepareAddonNumericLabels() {
    addonNumericLoad ??= import(chrome.runtime.getURL("src/extensions/numeric-label.js"))
      .then((module) => { addonNumericLabels = module; })
      .catch(() => {});
  }

  function setAddonNumericLabel(label, text, motion, countsDown) {
    if (addonNumericLabels) addonNumericLabels.renderNumericLabel(label, text, motion, countsDown);
    else if (label.textContent !== text) label.textContent = text;
  }

  async function buildSettingsSection(ext) {
    const list = (ext.settings || []).slice();
    if (!list.length) return null;
    let values = await getExtensionSettings(ext);
    const section = h("section", { class: "ym-detail-settings" });
    // Info button: plain-language "what it does / pros / cons" for this add-on.
    const info = MK_INFO[ext.id];
    const infoPanel = h("div", { class: "ym-mk-info hidden" });
    let infoBtn = null;
    if (info) {
      if (info.what) {
        infoPanel.appendChild(h("div", { class: "ym-mk-info-row" },
          h("span", { class: "ym-mk-info-label", text: "What it does" }),
          h("span", { class: "ym-mk-info-text", text: info.what })
        ));
      }
      if (info.pros && info.pros.length) infoPanel.appendChild(mkInfoList("Pros", info.pros, "pro"));
      if (info.cons && info.cons.length) infoPanel.appendChild(mkInfoList("Cons", info.cons, "con"));
      infoBtn = h("button", {
        class: "ym-mk-info-btn",
        type: "button",
        title: "What this add-on does, with pros and cons",
        "aria-label": "About this add-on",
        "aria-expanded": "false",
        text: "i",
      });
      let infoBusy = false;
      let infoCloseAnim = null;
      infoBtn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        if (infoBusy) return;
        const open = infoPanel.classList.contains("hidden");
        infoBtn.setAttribute("aria-expanded", open ? "true" : "false");
        infoBtn.classList.toggle("on", open);
        // Same motion language as switching add-ons: a springy rise on open,
        // a short blur-out on close.
        if (open) {
          // A close animation with fill:forwards keeps holding height:0 and
          // opacity:0. If it is not cancelled the reopened card stays collapsed
          // and only flashes its top edge on the next click.
          if (infoCloseAnim) {
            try { infoCloseAnim.cancel(); } catch (e) {}
            infoCloseAnim = null;
          }
          infoPanel.classList.remove("hidden");
          if (!infoPanel.animate) return;
          infoBusy = true;
          // Grow the block while its rows rise, so the settings below slide
          // down instead of jumping.
          const target = infoPanel.offsetHeight;
          infoPanel.style.overflow = "hidden";
          const grow = infoPanel.animate(
            [{ height: "0px" }, { height: target + "px" }],
            { duration: 420, easing: "cubic-bezier(.22,1,.36,1)" }
          );
          grow.onfinish = () => { infoPanel.style.overflow = ""; };
          // Stagger each row exactly like mkAnimateIn does when you switch
          // add-ons — a single block tween felt stiff.
          Array.from(infoPanel.children).forEach((el, i) => {
            if (!el.animate) return;
            el.animate(
              [{ opacity: 0, transform: "translateY(18px)" }, { opacity: 1, transform: "none" }],
              { duration: 540, delay: 40 + i * 54, easing: "cubic-bezier(.34,1.4,.5,1)", fill: "backwards" }
            );
          });
          const total = 40 + infoPanel.children.length * 54 + 540;
          window.setTimeout(() => { infoBusy = false; }, total);
        } else if (infoPanel.animate) {
          infoBusy = true;
          const h0 = infoPanel.offsetHeight;
          infoPanel.style.overflow = "hidden";
          const a = infoPanel.animate(
            [
              { height: h0 + "px", opacity: 1, transform: "none", filter: "blur(0px)" },
              { height: "0px", opacity: 0, transform: "translateY(-10px)", filter: "blur(6px)" },
            ],
            { duration: 220, easing: "cubic-bezier(.4,0,.35,1)", fill: "forwards" }
          );
          infoCloseAnim = a;
          const done = () => {
            infoPanel.classList.add("hidden");
            infoPanel.style.overflow = "";
            // Cancel AFTER hiding: display:none already holds the collapsed
            // state, so the forwards fill is no longer needed.
            try { a.cancel(); } catch (e) {}
            if (infoCloseAnim === a) infoCloseAnim = null;
            infoBusy = false;
          };
          a.onfinish = done;
          window.setTimeout(done, 260);
        } else {
          infoPanel.classList.add("hidden");
        }
      });
    }
    section.appendChild(h("div", { class: "ym-detail-settings-head" },
      h("div", { class: "ym-detail-settings-titlerow" },
        h("div", { class: "ym-detail-settings-title", text: "Settings" }),
        infoBtn
      ),
      h("div", { class: "ym-detail-settings-subtitle", text: "Changes apply immediately and are saved automatically." })
    ));
    if (info) section.appendChild(infoPanel);
    // Settings are grouped into cards, one per heading in the schema, instead of
    // one long flat list: the flat list read as a single undifferentiated column
    // whatever the headings said. Rows that arrive before any heading get an
    // untitled card, created only if such a row actually exists.
    const groups = h("div", { class: "ym-mk-secs" });
    section.appendChild(groups);
    const controls = new Map();
    let groupRows = null;
    const ensureGroup = () => {
      if (groupRows) return groupRows;
      const box = h("div", { class: "ym-mk-sec" });
      groupRows = h("div", { class: "ym-mk-sec-rows" });
      box.appendChild(groupRows);
      groups.appendChild(box);
      return groupRows;
    };
    const startGroup = (label, opts) => {
      const box = h("div", { class: "ym-mk-sec" });
      if (opts && opts.collapsible) {
        const head = h("button", {
          class: "ym-mk-sec-title ym-mk-sec-toggle",
          type: "button",
          "aria-expanded": "false",
        });
        head.appendChild(h("span", { text: label }));
        const chev = svgIcon(ICON_CHEVRON);
        chev.classList.add("ym-mk-sec-chev");
        head.appendChild(chev);
        const body = h("div", { class: "ym-mk-sec-collapse", "aria-hidden": "true" });
        groupRows = h("div", { class: "ym-mk-sec-rows" });
        body.appendChild(groupRows);
        body.setAttribute("inert", "");
        box.append(head, body);
        head.addEventListener("click", () => {
          const open = head.getAttribute("aria-expanded") !== "true";
          head.setAttribute("aria-expanded", open ? "true" : "false");
          head.classList.toggle("is-open", open);
          body.classList.toggle("open", open);
          body.setAttribute("aria-hidden", open ? "false" : "true");
          if (open) body.removeAttribute("inert");
          else body.setAttribute("inert", "");
        });
      } else {
        box.appendChild(h("div", { class: "ym-mk-sec-title", text: label }));
        groupRows = h("div", { class: "ym-mk-sec-rows" });
        box.appendChild(groupRows);
      }
      groups.appendChild(box);
      return groupRows;
    };
    for (const setting of list) {
      if (setting.type === "header") {
        // Visual-only section heading. No key, no input, no entry in `controls`
        // (so the Reset button ignores it) and no entry in `values` (so
        // postExtensionSettings does not post a junk key to the extension).
        // It opens a new card for the rows that follow it.
        startGroup(setting.label, setting);
        continue;
      }
      if (setting.type === "file") {
        ensureGroup().appendChild(buildFileControl(ext, setting, (patch) => {
          values = Object.assign({}, values, patch);
          postExtensionSettings(ext.id, patch);
          saveExtensionSettingsQuietly(ext.id, values);
        }));
        continue;
      }
      const isText = setting.type === "text";
      const isToggle = setting.type === "toggle";
      const isSelect = setting.type === "select";
      const valueEl = h("output", {
        class: "ym-detail-setting-value" + (isSelect ? " ym-detail-setting-select-value" : ""),
        text: formatSettingValue(setting, values[setting.key]),
      });
      const input = isSelect
        ? h("select", {
            class: "ym-detail-setting-input ym-detail-setting-select",
            "aria-label": setting.label,
          })
        : h("input", {
            class: "ym-detail-setting-input",
            type: isText ? "text" : isToggle ? "checkbox" : "range",
            min: isText || isToggle ? null : setting.min,
            max: isText || isToggle ? null : setting.max,
            step: isText || isToggle ? null : setting.step,
            value: isText || !isToggle ? values[setting.key] : null,
            placeholder: isText ? setting.placeholder : null,
            autocomplete: isText ? "off" : null,
            "aria-label": setting.label,
          });
      if (isSelect) {
        for (const option of setting.options || []) {
          input.appendChild(h("option", { value: option.value, text: option.label }));
        }
        input.value = String(values[setting.key]);
      }
      if (isToggle) input.checked = Boolean(values[setting.key]);
      const isRange = !isText && !isToggle && !isSelect;
      if (isRange) prepareAddonNumericLabels();
      // Drives the filled portion of the track (see the range CSS).
      const syncRangeFill = () => {
        if (!isRange) return;
        const lo = Number(setting.min || 0), hi = Number(setting.max || 100);
        const pct = hi > lo ? ((Number(input.value) - lo) / (hi - lo)) * 100 : 0;
        input.style.setProperty("--val", Math.max(0, Math.min(100, pct)) + "%");
      };
      const updateSetting = () => {
        const value = settingValue(setting, isToggle ? input.checked : input.value);
        const previous = values[setting.key];
        values = Object.assign({}, values, { [setting.key]: value });
        if (isToggle) input.checked = value;
        else input.value = value;
        const text = formatSettingValue(setting, value);
        if (isRange) setAddonNumericLabel(valueEl, text, "live", value < previous);
        else valueEl.textContent = text;
        syncRangeFill();
        postExtensionSettings(ext.id, values);
        saveExtensionSettingsQuietly(ext.id, values);
        // A change can flip another row's disabledWhen condition (e.g. the
        // kawarp toggle locks its blur slider), so re-sync every row. `childOf`
        // rows re-sync here too, which is what makes a parent toggle open and
        // close its child row.
        controls.forEach((entry) => {
          if (entry.syncDisabled) entry.syncDisabled();
          if (entry.syncVisible) entry.syncVisible();
        });
      };
      input.addEventListener(isSelect || isToggle ? "change" : "input", updateSetting);
      syncRangeFill();
      const row = h("div", { class: "ym-detail-setting-row", "data-key": setting.key },
        h("div", { class: "ym-detail-setting-label" },
          setting.label,
          setting.note ? h("span", { class: "ym-detail-setting-note-inline", text: setting.note }) : null
        ),
        h("div", { class: "ym-detail-setting-control" }, input, valueEl)
      );
      // A conditional row stays in the DOM and collapses to zero height, so
      // opening/closing is a CSS transition on the row itself instead of a
      // layout jump. `childOf` follows a parent toggle; `visibleWhen` follows a
      // named value on a select (used by Wavy letters, which only makes sense
      // while Better Lyrics owns word-by-word tracks).
      let syncVisible = null;
      // visibleWhen is either one {key, value} pair or an array of them, which
      // reads as OR: "Glow on sung words" belongs to either Braccato renderer.
      const visibilityRule = setting.visibleWhen
        ? () => {
            const rules = Array.isArray(setting.visibleWhen) ? setting.visibleWhen : [setting.visibleWhen];
            return rules.some((r) => String(values[r.key]) === String(r.value));
          }
        : setting.childOf
          ? () => !!values[setting.childOf]
          : null;
      if (visibilityRule) {
        row.classList.add("ym-detail-setting-child");
        syncVisible = () => {
          const open = visibilityRule();
          row.classList.toggle("collapsed", !open);
          row.setAttribute("aria-hidden", open ? "false" : "true");
          // A collapsed row must not be tabbable or clickable either.
          input.tabIndex = open ? 0 : -1;
          row.style.pointerEvents = open ? "" : "none";
        };
        syncVisible();
      }
      // `disabledWhen`: dim + lock this row while the named setting is truthy
      // (used by the kawarp blur, which the kawarp toggle overrides). Inline
      // styles keep it self-contained -- no conditional-row CSS to extend.
      const syncDisabled = () => {
        const blocked = !!(setting.disabledWhen && values[setting.disabledWhen]);
        row.style.opacity = blocked ? "0.45" : "";
        row.style.pointerEvents = blocked ? "none" : "";
        row.title = blocked ? "Another setting overrides this one" : "";
      };
      syncDisabled();
      controls.set(setting.key, { input, valueEl, setting, syncRangeFill, syncDisabled, syncVisible });
      ensureGroup().appendChild(row);
    }

    let fontCtl = null; // assigned below once the font block is built
    const reset = h("button", { class: "ym-detail-settings-reset", type: "button", text: "Reset to defaults" });
    reset.addEventListener("click", () => {
      // The font lives outside the catalog, so getExtensionDefaults() has no key
      // for it. Clear it explicitly or "reset" would leave a stale face applied.
      values = Object.assign(getExtensionDefaults(ext), { customFont: "" });
      if (fontCtl) fontCtl.reset();
      controls.forEach(({ input, valueEl, setting, syncRangeFill, syncVisible, syncDisabled }) => {
        if (setting.type === "toggle") input.checked = Boolean(values[setting.key]);
        else input.value = values[setting.key];
        setAddonNumericLabel(valueEl, formatSettingValue(setting, values[setting.key]));
        if (syncRangeFill) syncRangeFill();
        // A reset can change the parent select/toggle that a conditional row
        // follows, so re-evaluate both conditions instead of leaving the old
        // open/disabled state until the next manual edit.
        if (syncVisible) syncVisible();
        if (syncDisabled) syncDisabled();
      });
      postExtensionSettings(ext.id, values);
      saveExtensionSettingsQuietly(ext.id, values);
      toast("Settings reset");
    });
    section.appendChild(reset);
    if (ext.id === "ytmod-spicy-lyrics") {
      // Its own block rather than a settings row: upload + previews + apply.
      const commitFont = (patch) => {
        Object.assign(values, patch);
        postExtensionSettings(ext.id, patch);
        saveExtensionSettingsQuietly(ext.id, values);
      };
      const font = buildCustomFontSection(ext, values, commitFont);
      fontCtl = font;
      detailFontCtl = font;
      // The font block is an advanced extra, so it stays collapsed behind a
      // "More" disclosure under all the settings. The grid-rows transition gives
      // it a real height animation (display:none cannot).
      const moreLabel = h("span", { class: "ym-cfont-more-label", text: "More" });
      const moreBtn = h("button", { class: "ym-cfont-more", type: "button", "aria-expanded": "false" }, moreLabel);
      const chev = svgIcon("M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z");
      chev.setAttribute("fill", "currentColor");
      moreBtn.appendChild(chev);
      const collapse = h("div", { class: "ym-cfont-collapse" });
      collapse.append(h("div", { class: "ym-cfont-collapse-inner" }, font.el));
      moreBtn.addEventListener("click", () => {
        const open = !collapse.classList.contains("open");
        collapse.classList.toggle("open", open);
        moreBtn.classList.toggle("is-open", open);
        moreBtn.setAttribute("aria-expanded", open ? "true" : "false");
        moreLabel.textContent = open ? "Less" : "More";
        font.setActive(open);
      });
      section.append(moreBtn, collapse);
    }
    postExtensionSettings(ext.id, values);
    // Cascade the settings in with the SAME motion language the detail pane
    // uses when you switch add-ons, so a block that appears right after
    // "Installing…" lands instead of popping.
    if (section.animate) {
      Array.from(section.children).forEach((el, i) => {
        if (!el.animate) return;
        el.animate(
          [{ opacity: 0, transform: "translateY(18px)" }, { opacity: 1, transform: "none" }],
          { duration: 540, delay: 40 + i * 54, easing: "cubic-bezier(.34,1.4,.5,1)", fill: "backwards" }
        );
      });
    }
    return section;
  }

  /* ---- YTMod API + marketplace state ----
     NOTE: the public `window.YTMod` lives in the PAGE world (src/content/public-api.js),
     injected by boot(). The content script runs in an isolated world, so its own
     window.YTMod is invisible to the console. Player readers + open/install controls
     are bridged to this isolated world via window.postMessage. */
  const ui = {
    category: "Extensions",
    // view / density / floating are PINNED: the toolbar was
    // removed and the panel is now always the centred glass card.
    view: "grid",
    density: "comfortable",
    floating: true,
    floatX: null,
    floatY: null,
  };

  let detailExt = null; // the ext currently rendered by renderDetail, for re-render
  let detailFontCtl = null; // the font section of the open detail, so closing it drops the preview face



  let overlay;
  let floatBtn = null;
  // Detail sheet: the detail view is now a SHEET that morphs
  // out of the clicked card's thumb, instead of swapping the whole section.
  let sheetEl = null, sheetBg = null, sheetCover = null, sheetScrim = null,
      sheetPoster = null, sheetText = null, sheetCloseBtn = null;
  let watermarkEl = null;    // ambient panel background (track cover, else the logo)
  let watermarkAltEl = null; // second layer, cross-faded when the cover changes
  let currentArtUrl = "";
  let LOGO_URL = "";
  let sheetCard = null;      // the card the sheet morphed out of
  let sheetOpen = false;
  let sheetState = "closed"; // closed | opening | open | closing
  let sheetAnims = [];
  let marketplaceCloseTimer = 0;
  let marketplaceCloseHandler = null;
  let marketplaceOpenTimer = 0;

  function openMarketplace() {
    if (!overlay) return;
    if (marketplaceCloseTimer) clearTimeout(marketplaceCloseTimer);
    marketplaceCloseTimer = 0;
    if (marketplaceCloseHandler) {
      overlay.removeEventListener("animationend", marketplaceCloseHandler);
      marketplaceCloseHandler = null;
    }
    overlay.classList.remove("hidden", "ym-leaving", "ym-opening");
    refreshPanelArt();
    startHomeTrackWatch();
    // QUIET refresh: the section was already rendered while the overlay was
    // hidden, and the open animation below fades the whole panel in. A normal
    // renderSection() replays mkAnimateIn()'s stagger on top of that, so the
    // user sees the content, then watches it fade in again.
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      renderSection(true);
      return;
    }
    // Force a fresh animation when reopening quickly after a close.
    void overlay.offsetWidth;
    overlay.classList.add("ym-opening");
    marketplaceOpenTimer = window.setTimeout(() => {
      overlay.classList.remove("ym-opening");
      marketplaceOpenTimer = 0;
    }, 280);
    renderSection(true);
  }

  function closeMarketplace() {
    stopHomeTrackWatch();
    if (!overlay || overlay.classList.contains("hidden") || overlay.classList.contains("ym-leaving")) return;
    // Reset the detail sheet instantly (no morph) so reopening starts clean.
    if (sheetOpen) finishCloseDetail();
    if (marketplaceOpenTimer) clearTimeout(marketplaceOpenTimer);
    marketplaceOpenTimer = 0;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      overlay.classList.add("hidden");
      return;
    }
    overlay.classList.remove("ym-opening");
    overlay.classList.add("ym-leaving");
    const finish = () => {
      if (marketplaceCloseTimer) clearTimeout(marketplaceCloseTimer);
      marketplaceCloseTimer = 0;
      if (marketplaceCloseHandler) {
        overlay.removeEventListener("animationend", marketplaceCloseHandler);
        marketplaceCloseHandler = null;
      }
      overlay.classList.remove("ym-leaving");
      overlay.classList.add("hidden");
    };
    marketplaceCloseHandler = (event) => {
      if (event.target === overlay && event.animationName === "ym-market-close") finish();
    };
    overlay.addEventListener("animationend", marketplaceCloseHandler);
    marketplaceCloseTimer = window.setTimeout(finish, 280);
  }

  function syncFloatButton() {
    if (!floatBtn) return;
    const title = ui.floating ? "Use full-screen marketplace" : "Use floating marketplace";
    floatBtn.replaceChildren(svgIcon(ICON_FLOAT));
    floatBtn.title = title;
    floatBtn.setAttribute("aria-label", title);
    floatBtn.classList.toggle("active", ui.floating);
  }

  // The overlay is a full-screen, transparent centring grid; the CARD inside it
  // (the shell) is what moves. Moving the overlay had no visible effect at all,
  // which is why floating mode could not be dragged.
  function mkSurface() {
    return (overlay && overlay.querySelector(".ym-mk-shell")) || overlay;
  }

  function applyMarketplaceMode(persist) {
    if (!overlay) return;
    overlay.classList.toggle("ym-floating", ui.floating);
    const surface = mkSurface();
    if (ui.floating && surface) {
      if (Number.isFinite(ui.floatX) && Number.isFinite(ui.floatY)) {
        const place = () => {
          if (!overlay || !ui.floating) return;
          // fixed, so the saved coordinates are viewport coordinates
          surface.style.position = "fixed";
          surface.style.margin = "0";
          surface.style.left = ui.floatX + "px";
          surface.style.top = ui.floatY + "px";
          const rect = surface.getBoundingClientRect();
          surface.style.left = Math.max(8, Math.min(window.innerWidth - rect.width - 8, rect.left)) + "px";
          surface.style.top = Math.max(8, Math.min(window.innerHeight - rect.height - 8, rect.top)) + "px";
        };
        if (persist) requestAnimationFrame(place);
        else place();
      }
    } else if (surface) {
      overlay.classList.remove("ym-dragging");
      surface.style.removeProperty("position");
      surface.style.removeProperty("left");
      surface.style.removeProperty("top");
      surface.style.removeProperty("margin");
    }
    syncFloatButton();
    if (persist) setUI({ floating: ui.floating, floatX: ui.floatX, floatY: ui.floatY });
  }

  function enableMarketplaceDrag(handle) {
    let drag = null;
    handle.addEventListener("pointerdown", (event) => {
      if (!ui.floating || event.button !== 0) return;
      // A button, field or link keeps its own press; everything else on the bar
      // is a grip.
      if (event.target.closest("button, input, select, textarea, a")) return;
      const surface = mkSurface();
      if (!surface) return;
      const rect = surface.getBoundingClientRect();
      surface.style.position = "fixed";
      surface.style.margin = "0";
      surface.style.left = rect.left + "px";
      surface.style.top = rect.top + "px";
      drag = {
        pointerId: event.pointerId,
        offsetX: event.clientX - rect.left,
        offsetY: event.clientY - rect.top,
        surface: surface,
      };
      handle.setPointerCapture(event.pointerId);
      overlay.classList.add("ym-dragging");
      event.preventDefault();
    });
    handle.addEventListener("pointermove", (event) => {
      if (!drag || event.pointerId !== drag.pointerId) return;
      const rect = drag.surface.getBoundingClientRect();
      const x = Math.max(8, Math.min(window.innerWidth - rect.width - 8, event.clientX - drag.offsetX));
      const y = Math.max(8, Math.min(window.innerHeight - rect.height - 8, event.clientY - drag.offsetY));
      drag.surface.style.left = x + "px";
      drag.surface.style.top = y + "px";
    });
    const finishDrag = (event) => {
      if (!drag || event.pointerId !== drag.pointerId) return;
      try { handle.releasePointerCapture(event.pointerId); } catch (_) {}
      const rect = drag.surface.getBoundingClientRect();
      ui.floatX = Math.round(rect.left);
      ui.floatY = Math.round(rect.top);
      overlay.classList.remove("ym-dragging");
      setUI({ floatX: ui.floatX, floatY: ui.floatY });
      drag = null;
    };
    handle.addEventListener("pointerup", finishDrag);
    handle.addEventListener("pointercancel", finishDrag);
  }

  async function install(id) {
    const ext = findAvail(id);
    if (!ext || ext.comingSoon) return;
    if (!isTrustedAddonManifest(ext)) {
      console.warn("[YTMod] refused to install an add-on with non-bundled assets:", id);
      return;
    }
    // Defense in depth: the rail, the detail button and the page-world API all
    // arrive here, and Low mode must refuse all three.
    if (lowModeBlocks(id)) { toast(lowModeNotice(id)); return; }
    const reg = await getReg();
    const enabled = defaultEnabledFor(ext);
    reg[id] = { enabled, version: ext.version || "?", installedAt: Date.now() };
    await setReg(reg);
    if (enabled) {
      await makeThemeExclusive(id);
      applyExtension(id, true);
    } else {
      // Clear any script still attached from a previous installation.
      applyExtension(id, false);
    }
    toast((ext.name || id) + (enabled ? " installed" : " installed (off)"));
    renderSection(true);
    console.debug("[YTMod] installed extension:", id, enabled ? "enabled" : "off");
  }

  async function setEnabled(id, on) {
    const reg = await getReg();
    if (!reg[id]) return;
    reg[id].enabled = on;
    await setReg(reg);
    if (on) await makeThemeExclusive(id);
    applyExtension(id, on);
    const e = findAvail(id);
    toast((e ? e.name : id) + (on ? " enabled" : " disabled"));
    console.debug("[YTMod] extension", id, on ? "enabled" : "disabled");
  }

  /* ---- "restart required" notice ---------------------------------------
     Uninstalling sends the add-on a teardown message, but a page-world script
     cannot reliably undo everything it attached: observers, timers, injected
     <style> nodes and patched prototypes all survive their own teardown. A page
     reload is the only honest reset, so we ASK for one instead of claiming the
     removal is complete and leaving the user with half-removed code. */
  let restartScrim = null;
  let restartTextEl = null;

  function hideRestartRequired() {
    if (restartScrim) restartScrim.classList.add("hidden");
  }

  function showRestartRequired(name) {
    if (!restartScrim) {
      restartScrim = h("div", { class: "ym-restart-scrim hidden" });
      const card = h("div", {
        class: "ym-restart-card",
        role: "dialog",
        "aria-modal": "true",
        "aria-labelledby": "ym-restart-title",
      });
      card.appendChild(h("div", { class: "ym-restart-badge", "aria-hidden": "true", text: "\u27f3" }));
      card.appendChild(h("h2", { class: "ym-restart-title", id: "ym-restart-title", text: "Restart YouTube Music" }));
      restartTextEl = h("p", { class: "ym-restart-text" });
      card.appendChild(restartTextEl);
      card.appendChild(h("p", {
        class: "ym-restart-note",
        text: "Everything else you have installed keeps working \u2014 only a reload clears the leftover code.",
      }));
      const actions = h("div", { class: "ym-restart-actions" });
      const later = h("button", { class: "ym-restart-later", type: "button", text: "Later" });
      const now = h("button", { class: "ym-restart-now", type: "button", text: "Restart now" });
      later.addEventListener("click", hideRestartRequired);
      now.addEventListener("click", () => {
        try { location.reload(); } catch (e) {}
      });
      actions.append(later, now);
      card.appendChild(actions);
      restartScrim.appendChild(card);
      // Click-outside and Escape both mean "Later" — never trap the user.
      restartScrim.addEventListener("click", (ev) => {
        if (ev.target === restartScrim) hideRestartRequired();
      });
      document.addEventListener("keydown", (ev) => {
        if (ev.key === "Escape" && restartScrim && !restartScrim.classList.contains("hidden")) {
          hideRestartRequired();
        }
      });
      document.body.appendChild(restartScrim);
    }
    restartTextEl.textContent = (name || "The add-on") +
      " was removed. Some of its code can stay loaded until the page reloads, so restart YouTube Music to finish removing it.";
    restartScrim.classList.remove("hidden");
    const nowBtn = restartScrim.querySelector(".ym-restart-now");
    if (nowBtn && typeof nowBtn.focus === "function") nowBtn.focus();
  }

  async function uninstall(id) {
    const reg = await getReg();
    if (!reg[id]) return;
    const ext = findAvail(id);
    applyExtension(id, false);
    delete reg[id];
    await setReg(reg);
    await removeExtensionSettings(id);
    // Drop any uploaded background too, or the blob outlives the add-on.
    await bgDel(id);
    renderSection(true);
    // AFTER the re-render, so the panel already shows the add-on as available
    // behind the notice instead of the stale "Uninstalling" state.
    showRestartRequired(ext ? ext.name : id);
    console.debug("[YTMod] uninstalled extension:", id);
  }

  // Promote registerExtension to a top-level function so the page-world bridge
  // (which performs the real chrome.storage work) can call it.
  async function registerExtension(manifest) {
    if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) {
      throw new Error("registerExtension needs a manifest object");
    }
    const id = typeof manifest.id === "string" ? manifest.id.trim() : "";
    if (!/^[a-z0-9][a-z0-9._-]{0,63}$/i.test(id)) {
      throw new Error("registerExtension: invalid add-on id");
    }
    // Inline code cannot be checked against anything, so it is refused here: only
    // the bundled catalog may supply it, and nothing in it does. Remote URLs are
    // refused too, which is the whole point of the trust boundary above.
    if (manifest.js != null || manifest.css != null) {
      throw new Error("registerExtension: inline code is not allowed");
    }
    if (manifest.jsUrl != null && !isBundledAsset(manifest.jsUrl)) {
      throw new Error("registerExtension: jsUrl must be a chrome-extension:// asset");
    }
    if (manifest.cssUrl != null && !isBundledAsset(manifest.cssUrl)) {
      throw new Error("registerExtension: cssUrl must be a chrome-extension:// asset");
    }
    if (!findAvail(id)) AVAILABLE.push(Object.assign({}, manifest, { id }));
    return install(id);
  }

  /* ---- marketplace UI (Spicetify-style: tabs + sort + search + grid) ---- */
  // Ambient panel background: the now-playing cover, blurred and
  // dimmed, so the panel picks up the track's colour. Falls back to the logo.
  function currentTrackArt() {
    const img =
      document.querySelector("ytmusic-miniplayer img.ytmusicTrackInfoThumbnail") ||
      document.querySelector("ytmusic-miniplayer img") ||
      document.querySelector("ytmusic-player-bar img.image") ||
      document.querySelector("ytmusic-player-bar img") ||
      document.querySelector("#song-image img") ||
      document.querySelector("ytmusic-player-page img");
    const src = img && img.getAttribute("src");
    return src && /^https?:/.test(src) ? src : "";
  }

  function refreshPanelArt() {
    if (!watermarkEl) return;
    const art = currentTrackArt();
    const url = art || LOGO_URL;
    if (!url || url === currentArtUrl) return;
    currentArtUrl = url;
    const next = 'url("' + url + '")';
    const isCover = !!art;

    if (!watermarkAltEl || reducedMotion()) {
      watermarkEl.style.backgroundImage = next;
      watermarkEl.classList.toggle("is-cover", isCover);
      return;
    }
    // Cross-fade: paint the incoming art on the alt layer, ease it up to the same
    // dimness, then promote it and clear the alt. `background-image` itself cannot
    // be transitioned, hence two layers.
    const targetOp = isCover ? 0.2 : 0.14; // mirrors the CSS (.ym-watermark / .is-cover)
    watermarkAltEl.style.backgroundImage = next;
    watermarkAltEl.classList.toggle("is-cover", isCover);
    const a = watermarkAltEl.animate(
      [{ opacity: 0 }, { opacity: targetOp }],
      { duration: 700, easing: "cubic-bezier(0.32,0.72,0,1)", fill: "both" });
    a.onfinish = () => {
      watermarkEl.style.backgroundImage = next;
      watermarkEl.classList.toggle("is-cover", isCover);
      watermarkAltEl.style.backgroundImage = "";
      try { a.cancel(); } catch (_) {}
    };
  }


  // Switch category with motion: the current list fades OUT, then the new list
  // renders and its cards fade in (the existing ym-card-in stagger via --d).

  function marketKey(e) {
    if (!overlay || overlay.classList.contains("hidden")) return;
    if (e.key === "Escape") {
      e.preventDefault();
      // The YouTube tab's section picker owns ONE level of Escape, so stepping
      // out of a section does not also close the panel.
      if (mkSel === "youtube" && ytBackToPicker) { ytBackToPicker(); return; }
      closeMarketplace();
      return;
    }
    const t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA")) return;
    if (!mkRows) return;
    // :not(.ym-mk-card-discord) — the Discord row is a link, so it must not be
    // reachable with the arrows (they CLICK the card they land on).
    const cards = $$(".ym-mk-card:not(.ym-mk-card-discord)", mkRows);
    if (!cards.length) return;
    const cur = cards.findIndex((c) => c.classList.contains("sel"));
    let i = cur < 0 ? 0 : cur;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); i = Math.min(cards.length - 1, i + 1); }
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft") { e.preventDefault(); i = Math.max(0, i - 1); }
    else if (e.key === "Home") { e.preventDefault(); i = 0; }
    else if (e.key === "End") { e.preventDefault(); i = cards.length - 1; }
    else if (e.key === "Enter") { e.preventDefault(); if (cards[i]) cards[i].click(); return; }
    else return;
    if (cards[i]) cards[i].click();
  }

  // Bridge from the page-world public API (src/content/public-api.js). It posts
  // {type:"ytmod-cmd"} messages; we perform the isolated-world work (chrome.storage,
  // registry, marketplace render) and post {type:"ytmod-resp"} back.
  window.addEventListener("message", (e) => {
    // Only the page-world API (public-api.js) is allowed to drive this bridge.
    // Without the source/origin check a cross-origin iframe could post the same
    // ytmod-cmd messages and write settings or permanent lyrics.
    if (e.source !== window || e.origin !== location.origin) return;
    const d = e.data;
    if (!d) return;
    if (d.type === "ytmod-settings-request" && typeof d.id === "string") {
      const ext = findAvail(d.id);
      if (ext && ext.settings) {
        // The mode must be known BEFORE the first envelope goes out, or an add-on
        // that mounts early would start in Ultra and never be corrected.
        loadPerformanceMode()
          .then(() => getExtensionSettings(ext))
          .then((settings) => postExtensionSettings(d.id, settings));
      }
      return;
    }
    if (d.type !== "ytmod-cmd") return;
    const { id, method, args } = d;
    const respond = (ok, result) => { if (id) window.postMessage({ type: "ytmod-resp", id, ok, result }, "*"); };
    (async () => {
      try {
        let r;
        switch (method) {
          case "openMarketplace": openMarketplace(); r = true; break;
          case "closeMarketplace": closeMarketplace(); r = true; break;
          case "install": await install(args[0]); r = true; break;
          case "setExtensionEnabled": await setEnabled(args[0], args[1]); r = true; break;
          case "saveExtensionSettings": await saveExtensionSettings(args[0], args[1]); r = true; break;
          case "getRegistry": r = await getReg(); break;
          case "getAvailable": r = AVAILABLE.slice(); break;
          case "registerExtension": r = await registerExtension(args[0]); break;
          case "getPermanentLyrics": r = await getPermanentLyrics(args[0]); break;
          case "setPermanentLyrics": await writePermanentLyrics(args[0], args[1]); r = true; break;
          case "removePermanentLyrics": await writePermanentLyrics(args[0], null); r = true; break;
          case "getSpicyCache": r = await getSpicyCache(); break;
          case "setSpicyCache": await setSpicyCache(args[0]); r = true; break;
          case "clearSpicyCache": await clearSpicyCache(); r = true; break;
          case "getCommunityCache": r = await getCommunityCache(); break;
          case "setCommunityCache": await setCommunityCache(args[0]); r = true; break;
          case "getUnisonCache": r = await getUnisonCache(); break;
          case "setUnisonCache": await setUnisonCache(args[0]); r = true; break;
          case "fetchLRCLIB": r = await fetchLRCLIB(args[0]); break;
          case "fetchUnison": r = await fetchUnison(args[0]); break;
          default: throw new Error("unknown method " + method);
        }
        respond(true, r);
      } catch (err) {
        respond(false, String(err && err.message ? err.message : err));
      }
    })();
  });

  // Inject the page-world public API so `window.YTMod` is reachable from the DevTools
  // console (and other page-world scripts). Must run after the bridge listener above
  // is registered.
  function injectPublicAPI() {
    const s = document.createElement("script");
    s.src = chrome.runtime.getURL("src/content/public-api.js");
    s.onload = () => s.remove();
    (document.head || document.documentElement).appendChild(s);
  }

  /* ---- marketplace v2: rail + master–detail ----------
     Replaces the tabs + grid + sheet surface. The registry, install /
     uninstall, settings engine, floating drag and dev gesture are unchanged;
     this block only owns how the catalog is presented. */
  let mkRows = null, mkInd = null, mkDetail = null, mkSegPill = null;
  // The rail opens on Extensions, like the panel design: three tabs, no "All",
  // no Home row — Discord and YouTube moved into the header.
  let mkRegCache = null;
  let mkSel = "", mkFilter = "Extensions";
  let mkAutoCollapsed = false;
  let mkNarrowState = null;

  // Compact rail: auto-collapse below 860px, but only when the breakpoint is
  // actually crossed — otherwise every re-render would undo a manual expand.
  function syncMkCollapse() {
    if (!overlay) return;
    const narrow = !!(window.matchMedia && window.matchMedia("(max-width: 860px)").matches);
    if (mkNarrowState === narrow) return;
    mkNarrowState = narrow;
    if (narrow) {
      if (!overlay.classList.contains("ym-mk-collapsed")) {
        overlay.classList.add("ym-mk-collapsed");
        mkAutoCollapsed = true;
      }
    } else if (mkAutoCollapsed) {
      overlay.classList.remove("ym-mk-collapsed");
      mkAutoCollapsed = false;
    }
  }

  // Only these add-ons carry a preview clip.
  // PiP Lyrics removed entirely: its preview showed real lyric text, and even
  // the logo fallback read as a preview slot.
  // Plain-language "what it does / pros / cons" shown from the info button next
  // to each add-on's Settings heading. Kept short and concrete — this is the
  // text a first-time user actually reads before installing.
  const MK_INFO = {
    "ytmod-dynamic": {
      what: "Replaces the flat page background with a live, blurred version of the current artwork (or music video).",
      pros: ["Ties the whole app to the song you're playing", "Follows the video on music videos", "Adjustable brightness, saturation and warp"],
      cons: ["Uses GPU continuously while playing", "Most visible on pages with large empty areas"],
    },
    "ytmod-winter": {
      what: "Adds falling snow behind YouTube Music and fullscreen. The add-ons panel keeps its garland when Winter is off.",
      pros: ["Snow stays on the page and fullscreen even while the panel is closed", "Snow and wind are adjustable", "Warm, coloured, frost and off light modes"],
      cons: ["Snow is a background layer; opaque YouTube Music surfaces still cover it", "The garland is not drawn outside the add-ons panel"],
    },
    "ytmod-spicy-lyrics": {
      what: "Synced lyrics, word-by-word animation, TTML and LRC imports, offset control and fullscreen layouts.",
      pros: ["Best-in-class word and letter animation", "Local lyrics files and per-track offsets", "Three fullscreen layouts"],
      cons: ["Fullscreen modes are heavier on older hardware"],
    },
    "ytmod-smooth-motion": {
      what: "Animates page, sidebar and player transitions instead of letting YouTube Music snap between states.",
      pros: ["Makes navigation feel fluid", "Covers the guide, player and video resize"],
      cons: ["Adds a short transition you can't skip", "Can feel slower on very low-end machines"],
    },
    "ytmod-sleep-timer": {
      what: "Pauses playback after a set time or at the end of the current track.",
      pros: ["No need to keep the tab focused", "Fades out rather than cutting abruptly"],
      cons: ["Timer state resets if you reload the page", "One timer at a time"],
    },
    "ytmod-pip-lyrics": {
      what: "Shows the current lyric line in a small always-on-top window.",
      pros: ["Lyrics stay visible while you use other apps", "Follows the main renderer's styling"],
      cons: ["Needs a second window open", "Limited to one line of context"],
    },
    "ytmod-next-up": {
      what: "Shows the next track in the player bar, with its cover art.",
      pros: ["See the queue without opening it", "One click to skip straight to that track"],
      cons: ["Reads YouTube's queue, so it follows YTM's own ordering", "Hides itself when the bar has no room for it"],
    },
    "ytmod-song-notes": {
      what: "Lets you attach private notes to a track and read them back later.",
      pros: ["Notes are stored per track", "Useful for references and reminders"],
      cons: ["Stored locally, not synced across devices", "No rich text formatting"],
    },
    "snippet-track-toast": {
      what: "Pops a small notification with the song, artist and cover art whenever a track starts.",
      pros: ["Useful when the player bar is hidden", "Unobtrusive and auto-dismisses"],
      cons: ["Can overlap content briefly", "Duplicates the player bar on the song view"],
    },
    "snippet-centered-home": {
      what: "Centers the home page section headers and filter chips.",
      pros: ["Calmer, more balanced home layout", "No configuration needed"],
      cons: ["Purely cosmetic", "Can look off on very wide screens"],
    },
    "snippet-arrow-seek": {
      what: "Lets the left and right arrow keys scrub the song instead of doing nothing.",
      pros: ["No new buttons to learn", "Shift jumps three times further", "Works on the player page and in fullscreen"],
      cons: ["Claims the arrow keys for the whole page", "The step is a fixed number of seconds, not a percentage"],
    },
    "snippet-npv-panel": {
      what: "A docked side rail with cover art or video, title, artist card, lyrics and the up-next queue.",
      pros: ["Keeps lyrics and queue visible while browsing", "Collapses to a thin edge", "Follows the Kawarp backdrop"],
      cons: ["Takes horizontal space while open", "Feels cramped in a narrow window"],
    },
  };

  // Kawarp's own mark, traced from the supplied 512px SVG. It is inline rather
  // than an extension URL so it paints in the isolated-world panel without a
  // web_accessible_resources entry.
  const KAWARP_LOGO_PATHS = [
    {
      fill: "rgb(242, 12, 50)",
      d: "M 512 256 C 512 397.385 397.385 512 256 512 C 114.615 512 0 397.385 0 256 C 0 114.615 114.615 0 256 0 C 397.385 0 512 114.615 512 256 Z M 216.877 101.494 C 129.312 123.247 77.337 215.006 103.18 301.61 C 121.687 363.631 176.581 409.295 240.38 414.757 C 287.712 418.809 329.728 405.453 364.631 372.705 C 402.973 336.73 419.903 291.754 414.474 239.817 C 408.507 182.738 378.509 140.758 327.553 113.442 C 291.849 96.169 254.947 92.037 216.877 101.494 Z M 111.49 258.009 C 111.657 203.346 135.045 160.293 181.947 132.029 C 257.535 86.476 354.347 118.494 389.27 199.487 C 425.321 283.1 374.187 380.741 284.761 397.772 C 230.539 408.099 184.56 391.825 147.1 351.356 C 123.778 324.1 111.384 293.035 111.49 258.009 Z M 275.782 205.816 C 285.751 205.816 295.066 205.859 304.381 205.802 C 312.272 205.755 316.316 201.706 316.432 193.751 C 316.512 188.253 316.544 182.75 316.422 177.253 C 316.252 169.635 312.169 165.693 304.507 165.667 C 292.342 165.626 280.176 165.637 268.011 165.66 C 259.036 165.678 255.746 169.021 255.743 178.109 C 255.734 207.273 255.743 236.436 255.729 265.6 C 255.729 267.311 255.584 269.021 255.493 271.034 C 252.926 269.96 250.993 269 248.965 268.328 C 234.723 263.608 221.596 265.768 210.09 275.438 C 198.291 285.355 193.507 298.277 196.25 313.409 C 200.094 334.613 218.73 348.223 240.237 346.153 C 260.242 344.228 275.646 326.851 275.757 305.878 C 275.856 287.047 275.781 268.215 275.782 248.883 C 275.782 234.286 275.782 220.188 275.782 205.816 Z",
    },
    {
      fill: "#fff",
      d: "M 216.877 101.494 C 129.312 123.247 77.337 215.006 103.18 301.61 C 121.687 363.631 176.581 409.295 240.38 414.757 C 287.712 418.809 329.728 405.453 364.631 372.705 C 402.973 336.73 419.903 291.754 414.474 239.817 C 408.507 182.738 378.509 140.758 327.553 113.442 C 291.849 96.169 254.947 92.037 216.877 101.494 Z M 111.49 258.009 C 111.657 203.346 135.045 160.293 181.947 132.029 C 257.535 86.476 354.347 118.494 389.27 199.487 C 425.321 283.1 374.187 380.741 284.761 397.772 C 230.539 408.099 184.56 391.825 147.1 351.356 C 123.778 324.1 111.384 293.035 111.49 258.009 Z M 275.782 205.816 C 285.751 205.816 295.066 205.859 304.381 205.802 C 312.272 205.755 316.316 201.706 316.432 193.751 C 316.512 188.253 316.544 182.75 316.422 177.253 C 316.252 169.635 312.169 165.693 304.507 165.667 C 292.342 165.626 280.176 165.637 268.011 165.66 C 259.036 165.678 255.746 169.021 255.743 178.109 C 255.734 207.273 255.743 236.436 255.729 265.6 C 255.729 267.311 255.584 269.021 255.493 271.034 C 252.926 269.96 250.993 269 248.965 268.328 C 234.723 263.608 221.596 265.768 210.09 275.438 C 198.291 285.355 193.507 298.277 196.25 313.409 C 200.094 334.613 218.73 348.223 240.237 346.153 C 260.242 344.228 275.646 326.851 275.757 305.878 C 275.856 287.047 275.781 268.215 275.782 248.883 C 275.782 234.286 275.782 220.188 275.782 205.816 Z",
    },
  ];

  // Material "north-east": a compact outbound cue that reads as "open this
  // somewhere else" without a full external-link glyph beside the host name.
  const ICON_OPEN_NEW = "M9 5v2h6.59L4 18.59 5.41 20 17 8.41V15h2V5H9z";

  function kawarpIcon() {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 512 512");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.classList.add("ym-kawarp-logo");
    for (const path of KAWARP_LOGO_PATHS) {
      const node = document.createElementNS("http://www.w3.org/2000/svg", "path");
      node.setAttribute("d", path.d);
      node.setAttribute("fill", path.fill);
      svg.appendChild(node);
    }
    return svg;
  }

  // Per-add-on glyph + tint for the rail tiles and the detail monogram.
  const MK_GLYPH = {
    "ytmod-dynamic":      { c: "#ff4d6a", d: "M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4z" },
    // A six-point ice star. The dark panel hides the detail monogram, but the
    // tile stays here for the browser-action popup and any future detail layout.
    "ytmod-winter":       { c: "#b9d9f5", d: "M12 1.6l1.45 6.05L19 4.9l-3.1 5.55L22 12l-6.1 1.45L19 19l-5.55-3.1L12 22.4l-1.45-6.3L5 19l3.1-5.55L2 12l6.1-1.45L5 4.9l5.55 2.75z" },
    "ytmod-spicy-lyrics": { c: "#ff5c9e", d: "M12 3v10.55A4 4 0 1014 17V7h4V3h-6z" },
    "ytmod-smooth-motion": { c: "#7aa2ff", d: "M3 12c2-3 4-3 6 0s4 3 6 0 4-3 6 0v3c-2-3-4-3-6 0s-4 3-6 0-4-3-6 0z" },
    "ytmod-sleep-timer":  { c: "#9b8cff", d: "M12 3a9 9 0 108.5 12A7 7 0 1112 3z" },
    "ytmod-pip-lyrics":   { c: "#ffb454", d: "M3 5h18v14H3V5zm2 2v10h14V7H5zm6 4h6v4h-6v-4z" },
    "ytmod-next-up":      { c: "#4fd1c5", d: "M4 6h12v2H4V6zm0 5h12v2H4v-2zm0 5h8v2H4v-2zm14-5l4 3-4 3v-6z" },
    "ytmod-song-notes":   { c: "#f5c542", d: "M4 4h16v12H8l-4 4V4zm3 4h10v2H7V8zm0 4h7v2H7v-2z" },
    "snippet-track-toast":{ c: "#9aa7ff", d: "M12 22a2 2 0 002-2h-4a2 2 0 002 2zm7-6V11a7 7 0 10-14 0v5l-2 2v1h18v-1l-2-2z" },
    "snippet-centered-home": { c: "#a78bfa", d: "M7 5h10v2H7zM5 9h14v2H5zM8 13h8v2H8zM6 17h12v2H6z" },
    "snippet-npv-panel":  { c: "#ff4d6a", d: "M3 4h18v16H3V4zm2 2v12h4V6H5zm6 0v12h8V6h-9z" },
    // Two outward triangles = seek back / forward. Deep accent so it does not
    // read the same as the two #ff4d6a tiles above.
    "snippet-arrow-seek": { c: "#e01040", d: "M10 7v10l-6-5zM14 7v10l6-5z" },
    // The YouTube PAGE (not an add-on card). Brand red, the same sanctioned
    // exception as the Discord row: it has to read as YouTube at a glance.
    youtube: { c: "#ff4a4a", d: "M21.6 7.2a2.5 2.5 0 0 0-1.76-1.77C18.25 5 12 5 12 5s-6.25 0-7.84.43A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.76 1.77C5.75 19 12 19 12 19s6.25 0 7.84-.43a2.5 2.5 0 0 0 1.76-1.77A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15V9l5.2 3z" },
    // A built-in theme rather than an add-on: the note wears Apple Music's pink
    // in the rail, so the row never reads as a missing installed check.
    [APPLE_THEME_ID]: { c: "#fa2d48", d: "M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z" },
  };
  // "#rrggbb" + alpha byte, for the tinted tile background/border.
  const mkTint = (hex, alpha) => hex + alpha;
  // The provider marks the lyrics panel can credit, shown together on the
  // Aurora Lyrics detail page in the add-ons panel.
  // Ordered by OWNERSHIP of the render: Aurora's own community marks come first,
  // then the Spicy engine, then the two external sources it falls back to. Apple
  // Music is deliberately absent - it is not a source, it is a LOOK, and it is
  // drawn tucked behind Spicy Lyrics by mkProviderStrip().
  const MK_PROVIDERS = [
    ["Aurora Community", "provider-aurora-crimson.png"],
    ["Spicy Lyrics", "provider-spicy-lyrics.png"],
    ["Unison", "provider-unison.svg"],
    ["LRCLIB", "provider-lrclib.png"],
  ];
  const AURORA_SITE_URL = "https://aurora-lyrics.com";
  const MK_PLUS = "M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z";
  const MK_CAT_ORDER = { Themes: 0, Extensions: 1, Snippets: 2 };

  // AVAILABLE is not grouped by category (Aurora Flow sits between two
  // Extensions), so a naive "category changed" check emits the same heading
  // twice. Sort by the rail order first — Array#sort is stable, so the catalog
  // order inside each group is preserved.
  // Live value of the search box. Read from the DOM so the filter needs no state
  // of its own and a closed panel is never holding a stale query.
  function mkSearchQuery() {
    const el = overlay && overlay.querySelector(".ym-mk-search");
    return el ? String(el.value || "").trim().toLowerCase() : "";
  }

  const MK_YT_PATH =
    "M23 12s0-3.8-.48-5.6a2.9 2.9 0 0 0-2.05-2.06C18.7 3.86 12 3.86 12 3.86s-6.7 0-8.47.48A2.9 2.9 0 0 0 1.48 6.4C1 8.2 1 12 1 12s0 3.8.48 5.6a2.9 2.9 0 0 0 2.05 2.06c1.77.48 8.47.48 8.47.48s6.7 0 8.47-.48a2.9 2.9 0 0 0 2.05-2.06C23 15.8 23 12 23 12zM9.9 15.4V8.6l5.9 3.4-5.9 3.4z";

  function mkFilteredList() {
    const q = mkSearchQuery();
    return AVAILABLE
      .filter((e) => mkFilter === "All" || e.category === mkFilter)
      .filter((e) => !q || ((e.name || "") + " " + (e.description || "") + " " + (e.category || "")).toLowerCase().indexOf(q) !== -1)
      .slice()
      .sort((a, b) => (MK_CAT_ORDER[a.category] ?? 9) - (MK_CAT_ORDER[b.category] ?? 9));
  }

  // What the row says at its right edge: On / Off once installed, Install before.
  function mkRowState(id, installed) {
    const entry = mkRegCache && mkRegCache[id];
    const on = !!(installed && entry && entry.enabled);
    const avail = findAvail(id);
    // The design labels the three states plainly: built in, not installed, on
    // or off. "Installed" was the old panel's word for two different things.
    if (avail && avail.builtin) return { on: on, text: "Built in" };
    return { on: on, text: installed ? (on ? "On" : "Off") : "Install" };
  }


  // Outline trash with a separate lid group so it can swing open on click.
  function mkTrashIcon() {
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.9");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    const lid = document.createElementNS(NS, "g");
    lid.setAttribute("class", "ym-mk-lid");
    // Same pivot as the mockup. Without it the lid rotates around the SVG
    // origin and visibly detaches from the bin.
    lid.style.transformBox = "view-box";
    lid.style.transformOrigin = "9px 6px";
    for (const d of ["M4 7h16", "M9.5 7V5.2A1.2 1.2 0 0 1 10.7 4h2.6a1.2 1.2 0 0 1 1.2 1.2V7"]) {
      const p = document.createElementNS(NS, "path");
      p.setAttribute("d", d);
      lid.appendChild(p);
    }
    svg.appendChild(lid);
    for (const d of [
      "M6.5 7l.9 12.1A1.5 1.5 0 0 0 8.9 20.5h6.2a1.5 1.5 0 0 0 1.5-1.4L17.5 7",
      "M10 11v6M14 11v6",
    ]) {
      const p = document.createElementNS(NS, "path");
      p.setAttribute("d", d);
      svg.appendChild(p);
    }
    return svg;
  }


  // A row of the ledger: name, one line of description, state at the right. No
  // glyph tile — the red marker down the left edge is the only colour here.
  function mkCard(id, label, monoText, installed, isHome, ext) {
    const card = h("div", {
      class: "ym-mk-card" + (installed ? " installed" : "") + (String(mkSel) === String(id) ? " sel" : ""),
      "data-id": id,
      role: "button",
      tabindex: "0",
    });
    const line = ext ? String(ext.description || "").split("\n")[0].split(/\. /)[0] : "";
    card.appendChild(h("div", { class: "ym-mk-main" },
      h("div", { class: "ym-mk-name", text: label }),
      line ? h("div", { class: "ym-mk-line", text: line }) : null
    ));
    const entry = mkRowState(id, installed);
    card.appendChild(h("div", { class: "ym-mk-state" + (entry.on ? " on" : ""), text: entry.text }));
    // Low performance mode greys the add-ons it will not run and says why on
    // click, instead of opening a page whose Install button cannot work. Low also
    // uninstalls them (see applyPerformanceRestrictions), so the row reads as an
    // ordinary catalog entry plus this class. The rail is re-rendered on every
    // mode change, so `blocked` is always current.
    const blocked = lowModeBlocks(id);
    if (blocked) {
      card.classList.add("ym-mk-card-blocked");
      card.setAttribute("aria-disabled", "true");
    }
    const go = () => {
      if (blocked) { toast(lowModeNotice(id)); return; }
      mkSelect(id);
    };
    card.addEventListener("click", go);
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); }
    });
    return card;
  }


  function mkBuildRows(list, reg) {
    if (!mkRows || !mkInd) return;
    mkRegCache = reg;
    mkRows.replaceChildren(mkInd);
    for (const ext of list) {
      mkRows.appendChild(mkCard(ext.id, ext.name, (ext.name || "?").charAt(0).toUpperCase(), !!reg[ext.id], false, ext));
    }
    if (!list.length) {
      mkRows.appendChild(h("p", { class: "ym-mk-rows-empty", text: "Nothing in " + mkFilter + " matches that search. Clear it to see the rest." }));
    }
    // A tab change has already started its fade; respect it instead of snapping
    // the line back on for one frame.
    mkPositionInd(true, mkIndHidden);
    syncMkEdges();
  }

  // The marker SLIDES between rows and only fades when the list itself is
  // rebuilt (a tab change). The transition is always written inline: an inline
  // transition replaces the sheet's whole list, so leaving `opacity …` behind
  // silently removed the transform transition and the line jumped.
  // True while a tab change owns the marker. The rows are rebuilt mid-move, and
  // the rebuild used to snap the line back on for a frame before hiding it again.
  let mkIndHidden = false;

  const MK_IND_MOVE =
    "transform .34s cubic-bezier(.25,.8,.35,1), height .34s cubic-bezier(.25,.8,.35,1)";

  function mkMarkerFade(ms) {
    if (!mkInd) return;
    mkInd.style.transition = "opacity " + (ms || 120) + "ms linear";
    mkInd.style.opacity = "0";
  }

  function mkMarkerReturn(ms) {
    if (!mkInd) return;
    const show = () => {
      mkIndHidden = false;
      mkInd.style.transition = MK_IND_MOVE + ", opacity " + (ms || 160) + "ms linear";
      mkInd.style.opacity = "1";
    };
    // rAF drives the fade, and a timer backs it up: requestAnimationFrame never
    // fires while the tab is not painting, which left the line at opacity 0 for
    // good after a tab change in a background window.
    requestAnimationFrame(show);
    window.setTimeout(show, 80);
  }

  // The list fades at an edge only when there is more of it past that edge.
  // Fading both edges unconditionally dimmed the first row on a list that was
  // not scrolled at all — the row was fully visible, just washed out at the top.
  function syncMkEdges() {
    if (!mkRows) return;
    const max = mkRows.scrollHeight - mkRows.clientHeight;
    mkRows.classList.toggle("mk-edge-top", mkRows.scrollTop > 2);
    mkRows.classList.toggle("mk-edge-bot", max > 2 && mkRows.scrollTop < max - 2);
  }

  function mkPositionInd(instant, keepHidden) {
    if (!mkInd || !mkRows) return;
    const el = mkRows.querySelector(".ym-mk-card.sel");
    if (!el) { mkInd.style.opacity = "0"; return; }
    if (!keepHidden && !mkIndHidden) mkInd.style.opacity = "1";
    // While a tab change owns the line its transition is left ALONE: writing
    // `none` here (followed by the rAF that clears it) ended the fade-out one
    // frame after it began, which is why the line only ever faded IN.
    if (instant) {
      if (!mkIndHidden) mkInd.style.transition = "none";
    } else {
      mkInd.style.transition = MK_IND_MOVE + ", opacity .18s linear";
    }
    mkInd.style.height = el.offsetHeight + "px";
    mkInd.style.transform = "translateY(" + el.offsetTop + "px)";
    if (instant && !mkIndHidden) requestAnimationFrame(() => { mkInd.style.transition = ""; });
  }

  function mkPositionSegPill(instant) {
    if (!mkSegPill || !overlay) return;
    const btn = overlay.querySelector(".ym-mk-segbtn.on");
    if (!btn) return;
    if (instant) mkSegPill.style.transition = "none";
    mkSegPill.style.width = btn.offsetWidth + "px";
    mkSegPill.style.transform = "translateX(" + btn.offsetLeft + "px)";
    if (instant) requestAnimationFrame(() => { mkSegPill.style.transition = ""; });
  }

  /* The design moves each pane as ONE reel — the outgoing content leaves in the
     direction of travel and the incoming content arrives from the opposite edge.
     No per-row cascade, no cross-fade. Each half is 190ms on the design's curve,
     so a swap lasts the mockup's 380ms in total. */
  let mkDir = 1;
  let mkReeling = false;
  // A switch in flight. Each pane keeps its own, because the list and the detail
  // travel together on a tab change and must not settle each other.
  let mkDetailJob = null;
  let mkDetailSeq = 0;
  let mkListJob = null;
  let mkListSeq = 0;
  // Settings and YouTube modifications open as a sheet OVER the whole card, the
  // way the design draws them, instead of replacing the detail column.
  let mkSheet = null;
  let mkPrevSel = "";




  /* ---- the reel ---------------------------------------------------------
     Both blocks travel in the SAME animation: the outgoing one leaves and the
     incoming one follows it, edge to edge. Two half-slides left the pane empty
     between them, which is the "stops in the middle" the half-slides caused.
     One 380ms move, the mockup's curve. */
  const MK_REEL_MS = 380;
  const MK_REEL_EASE = "cubic-bezier(.32,.72,0,1)";
  // A move between two views: the strip travels and the views cross-fade over
  // the same beat, so the old one fades out as it leaves and the new one fades
  // in as it arrives.
  const MK_TURN_MS = 340;

  // A second click can land while a switch is still travelling. Left alone, the
  // new strip would swallow the whole old reel — both boxes, mid-travel, with
  // its transform — and the pane would jump. So an in-flight switch is settled:
  // its animations are dropped and its incoming view becomes the live content.
  function mkSettleDetailReel() {
    mkDetailSeq += 1;
    if (!mkDetailJob) return;
    const job = mkDetailJob;
    mkDetailJob = null;
    job.done = true;
    [job.strip, job.oldBox, job.newBox].forEach((el) => {
      if (el && el.getAnimations) el.getAnimations().forEach((a) => a.cancel());
    });
    job.newBox.style.opacity = "";
    job.newBox.style.visibility = "";
    if (job.strip.parentNode) {
      job.strip.parentNode.replaceChildren(...Array.from(job.newBox.children));
    }
  }

  function mkSettleListReel() {
    mkListSeq += 1;
    const job = mkListJob;
    mkListJob = null;
    if (job) {
      job.done = true;
      if (job.reel && job.reel.getAnimations) job.reel.getAnimations().forEach((a) => a.cancel());
    }
    if (!mkRows) return;
    const reel = mkRows.querySelector(".ym-mk-reel");
    if (!reel) return;
    const boxes = reel.querySelectorAll(".ym-mk-reelbox");
    const keep = boxes.length ? boxes[boxes.length - 1] : null;
    if (reel.getAnimations) reel.getAnimations().forEach((a) => a.cancel());
    if (keep) mkRows.replaceChildren(mkInd, ...Array.from(keep.children));
    // NOT `opacity = ""` while a tab change owns the line: the inline value is
    // what makes it visible at all (both sheets declare `opacity: 0` on
    // .ym-mk-ind), so clearing it snapped the line to invisible on the first
    // frame of the change — which is why it never appeared to fade out.
    if (mkInd && !mkIndHidden) mkInd.style.opacity = "1";
  }

  function mkReelRun(host, axis, dir, oldBox, newBox) {
    if (!host || !oldBox || !newBox || !oldBox.animate) return Promise.resolve();
    const size = axis === "x" ? host.clientWidth : host.clientHeight;
    const t = (v) => "translate" + (axis === "x" ? "X" : "Y") + "(" + v + "px)";
    const a1 = oldBox.animate([{ transform: t(0) }, { transform: t(-dir * size) }],
      { duration: MK_REEL_MS, easing: MK_REEL_EASE, fill: "forwards" });
    const a2 = newBox.animate([{ transform: t(dir * size) }, { transform: t(0) }],
      { duration: MK_REEL_MS, easing: MK_REEL_EASE, fill: "forwards" });
    return new Promise((resolve) => {
      let done = false;
      const finish = () => { if (done) return; done = true; resolve(); };
      a1.onfinish = finish;
      a2.onfinish = finish;
      setTimeout(finish, MK_REEL_MS + 90);
    });
  }

  async function mkDetailReel(dir, paint) {
    const host = mkDetail;
    if (!host || mkReducedMotion()) { await paint(); return; }
    // Whatever is still travelling goes to its finished state first, so this
    // switch starts from what is actually on screen.
    mkSettleDetailReel();
    // The two views are laid out as ONE strip and the strip travels by exactly
    // the height of the view that is leaving, so the incoming view follows it
    // edge to edge: the column scrolls in the direction of the list. Over that
    // travel the outgoing view fades out and the incoming one fades in.
    const oldBox = h("div", { class: "ym-mk-reelbox" });
    const newBox = h("div", { class: "ym-mk-reelbox" });
    while (host.firstChild) oldBox.appendChild(host.firstChild);
    // Down the list the new view comes from below; up the list from above.
    const strip = dir > 0
      ? h("div", { class: "ym-mk-reel ym-mk-reelstrip" }, oldBox, newBox)
      : h("div", { class: "ym-mk-reel ym-mk-reelstrip" }, newBox, oldBox);
    // The incoming view is held HIDDEN for the whole paint, in BOTH directions.
    // It used to be hidden only when coming from above, so on a downward switch
    // the new pane sat there fully rendered while paint() ran - and paint() is
    // async (it awaits the settings build), so a frame or two of finished
    // content was painted and only then did the reel restart it from opacity 0.
    // That is the "flash of the panel content, then the animation". visibility
    // rather than opacity keeps it out of the way of mkRenderDetail's own
    // ym-mk-anim-hold, and it still lays out, so newH measures correctly.
    newBox.style.visibility = "hidden";
    host.appendChild(strip);
    const job = { strip: strip, oldBox: oldBox, newBox: newBox, seq: ++mkDetailSeq, done: false };
    mkDetailJob = job;
    const realDetail = mkDetail;
    mkDetail = newBox;
    mkReeling = true;
    try {
      await paint();
    } finally {
      mkDetail = realDetail;
      mkReeling = false;
    }
    if (job.done || job.seq !== mkDetailSeq) return;
    host.scrollTop = 0;
    const oldH = oldBox.offsetHeight;
    const newH = newBox.offsetHeight;
    // Reveal here and nowhere earlier: from this line to the animate() calls
    // below is one synchronous run, so the first frame the incoming view is
    // visible in is the animation's own 0% (fade-in with fill: backwards).
    newBox.style.visibility = "";
    if (strip.animate && oldH > 0) {
      const from = dir > 0 ? 0 : -newH;
      const to = dir > 0 ? -oldH : 0;
      const travel = strip.animate(
        [{ transform: "translateY(" + from + "px)" }, { transform: "translateY(" + to + "px)" }],
        { duration: MK_TURN_MS, easing: "cubic-bezier(.32,.72,0,1)", fill: "forwards" }
      );
      // fill backwards on the fade in, so nothing is left applied afterwards
      oldBox.animate([{ opacity: 1 }, { opacity: 0 }],
        { duration: MK_TURN_MS - 40, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" });
      newBox.animate([{ opacity: 0 }, { opacity: 1 }],
        { duration: MK_TURN_MS - 20, delay: 40, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" });
      await new Promise((resolve) => {
        travel.onfinish = resolve;
        setTimeout(resolve, MK_TURN_MS + 70);
      });
    }
    if (job.done || job.seq !== mkDetailSeq) return;
    job.done = true;
    if (mkDetailJob === job) mkDetailJob = null;
    // Belt and braces: a superseded reel can leave the box hidden, and these
    // children are about to become the live pane.
    newBox.style.visibility = "";
    host.replaceChildren(...Array.from(newBox.children));
  }

  async function mkListReel(dir, rebuild) {
    if (!mkRows || !mkInd) { rebuild(); return; }
    mkSettleListReel();
    // A tab change fades the line out HERE, once the settle has finished with it.
    if (mkIndHidden) mkMarkerFade(150);
    // Snapshot the list that is leaving, then rebuild the live one underneath.
    const snapshot = mkRows.cloneNode(true);
    const snapInd = snapshot.querySelector(".ym-mk-ind");
    if (snapInd) snapInd.remove();
    rebuild();
    if (mkReducedMotion()) { mkPositionInd(true); return; }
    const seq = ++mkListSeq;
    const oldBox = h("div", { class: "ym-mk-reelbox" });
    while (snapshot.firstChild) oldBox.appendChild(snapshot.firstChild);
    const newBox = h("div", { class: "ym-mk-reelbox" });
    Array.from(mkRows.children).forEach((child) => {
      if (child !== mkInd) newBox.appendChild(child);
    });
    const reel = h("div", { class: "ym-mk-reel" }, oldBox, newBox);
    mkListJob = { reel: reel, newBox: newBox, seq: seq, done: false };
    mkRows.appendChild(reel);
    mkInd.style.opacity = "0";
    await mkReelRun(mkRows, "x", dir, oldBox, newBox);
    // A newer tab change already rebuilt the list; this one must not undo it.
    if (seq !== mkListSeq) return;
    mkListJob = null;
    mkRows.replaceChildren(mkInd, ...Array.from(newBox.children));
    mkPositionInd(true, true);
    syncMkEdges();
    mkInd.style.opacity = "0";
    mkMarkerReturn(180);
  }

  // Nothing arrives with motion: a switch is the outgoing view dissolving away
  // while the new one is already in place. Kept as the hook the call sites use.
  function mkAnimateIn() {
    return;
  }

  // Grow a freshly inserted block from 0 to its natural height so everything
  // below it slides instead of jumping. WAAPI (no fill) leaves no inline styles
  // behind, so the element measures normally afterwards.
  function mkGrowIn(el) {
    if (!el || !el.animate) return;
    const target = el.offsetHeight;
    if (!target) return;
    el.style.overflow = "hidden";
    const a = el.animate(
      [{ height: "0px", opacity: 0 }, { height: target + "px", opacity: 1 }],
      { duration: 420, easing: "cubic-bezier(.22,1,.36,1)" }
    );
    const done = () => { el.style.overflow = ""; };
    a.onfinish = done;
    window.setTimeout(done, 460);
  }


  async function mkSelect(id) {
    if (String(id) === String(mkSel)) return;
    const list = mkFilteredList();
    const from = mkSel === "home" ? -1 : list.findIndex((e) => e.id === mkSel);
    const to = id === "home" ? -1 : list.findIndex((e) => e.id === id);
    const dir = to > from ? 1 : -1;
    mkDir = dir;
    // Remember where a sheet was opened from, so its back button has a target.
    const sheetPage = id === "youtube" || id === "settings" || id === "changelogs";
    if (sheetPage && mkSel !== "youtube" && mkSel !== "settings" && mkSel !== "changelogs") {
      mkPrevSel = mkSel;
    }
    mkSel = id;
    // Selecting another row SLIDES the line: the list itself does not move, so
    // fading it out and back in was motion for its own sake. Only a tab change
    // fades it, because there the rows are travelling too (setMkFilter).
    if (mkRows) {
      mkRows.querySelectorAll(".ym-mk-card").forEach((c) => c.classList.toggle("sel", c.dataset.id === String(id)));
    }
    mkPositionInd(false);
    // Read the registry BEFORE the pane moves: the read is the slow part, and
    // doing it mid-swap left the pane empty long enough to read as a stall.
    const reg = await getReg();
    // A sheet page never animates the detail column — the panel behind it stays
    // exactly where it was.
    if (sheetPage) { await mkRenderDetail(reg, false); return; }
    await mkDetailReel(dir, () => mkRenderDetail(reg, false));
  }

  async function setMkFilter(c) {
    if (c === mkFilter) return;
    const order = ["Themes", "Extensions", "Snippets"];
    const dir = order.indexOf(c) > order.indexOf(mkFilter) ? 1 : -1;
    mkDir = dir;
    mkFilter = c;
    if (overlay) {
      overlay.querySelectorAll(".ym-mk-tab").forEach((b) => b.classList.toggle("on", b.dataset.c === c));
    }
    // Fade OUT first, then in when the new list lands: on a tab change the rows
    // themselves travel, so the line has nowhere to be in between. It used to
    // blink on at opacity 1 and only ever fade in.
    mkIndHidden = true;
    const reg = await getReg();
    const list = mkFilteredList();
    // Land on the first add-on of the chosen filter, so the pane is never stale.
    mkSel = list.length ? list[0].id : "";
    // Both panes travel in one motion, the way the design moves them: the list
    // sideways, the detail vertically, with no empty beat between them.
    await Promise.all([
      mkListReel(dir, () => mkBuildRows(list, reg)),
      mkDetailReel(dir, () => mkRenderDetail(reg, false)),
    ]);
    // Unconditional: when a second tab change supersedes the first, the first
    // reel returns early and its marker-return never runs, which is how the line
    // ended up invisible with no way back.
    mkMarkerReturn(180);
  }


  function mkProviderMark(label, file, extraClass) {
    let src = "";
    try { src = chrome.runtime.getURL("src/extensions/" + file); } catch (_) { return null; }
    const mark = h("img", {
      class: "ym-mk-provider-mark" + (extraClass ? " " + extraClass : ""),
      src,
      alt: label,
      title: label,
      width: "22",
      height: "22",
      loading: "lazy",
      decoding: "async",
    });
    mark.addEventListener("error", () => { try { mark.remove(); } catch (e) {} });
    return mark;
  }

  function mkProviderStrip() {
    const row = h("div", { class: "ym-mk-providers" });
    row.appendChild(h("span", { class: "ym-mk-providers-label", text: "Lyrics from" }));
    const marks = h("div", { class: "ym-mk-provider-marks" });
    for (const [label, file] of MK_PROVIDERS) {
      const mark = mkProviderMark(label, file);
      if (!mark) continue;
      if (label === "Spicy Lyrics") {
        // Apple Music hides BEHIND the Spicy mark and slides out to its right on
        // hover. Spicy is the engine that actually draws the words; Apple Music
        // is the look it can imitate, so the pair reads as one unit instead of
        // as two competing sources. The stack owns the animation (see
        // .ym-mk-provider-stack in styles.css): it widens, and the Apple mark
        // travels out to fill the new space, so nothing after it jumps.
        const stack = h("div", { class: "ym-mk-provider-stack" });
        const apple = mkProviderMark("Apple Music", "provider-apple-music.png", "ym-mk-provider-behind");
        if (apple) stack.appendChild(apple);
        stack.appendChild(mark);
        marks.appendChild(stack);
        continue;
      }
      marks.appendChild(mark);
    }
    row.appendChild(marks);
    return row;
  }

  // Change the label AND morph the width in the same beat, so the button never
  // jumps between "Uninstall" and "Uninstalling…".
  function mkBtnLabel(btn, text) {
    const label = btn.querySelector("span");
    if (!label) return;
    const first = btn.getBoundingClientRect().width;
    label.textContent = text;
    const last = btn.getBoundingClientRect().width;
    if (Math.abs(last - first) < 1 || !btn.animate) return;
    btn.style.overflow = "hidden";
    const a = btn.animate([{ width: first + "px" }, { width: last + "px" }],
      { duration: 300, easing: "cubic-bezier(.34,1.16,.5,1)" });
    a.onfinish = () => { btn.style.overflow = ""; };
  }

  // A quiet outbound link for add-ons that have their own home. Kawarp is the
  // first one: its mark is the supplied SVG, and the label is the bare host so
  // the title row reads as Kawarp | kawarp.vercel.app ↗ rather than a card.
  function mkSiteLink(ext) {
    if (!ext || !ext.website) return null;
    let label = ext.website;
    try { label = new URL(ext.website).hostname.replace(/^www\./, ""); } catch (_) {}
    const a = h("a", {
      class: "ym-mk-site",
      href: ext.website,
      target: "_blank",
      rel: "noopener noreferrer",
      title: ext.website,
    });
    a.appendChild(kawarpIcon());
    a.appendChild(h("span", { text: label }));
    const arrow = svgIcon(ICON_OPEN_NEW);
    arrow.classList.add("ym-mk-site-arrow");
    a.appendChild(arrow);
    return a;
  }

  function mkActions(ext, installed) {
    const acts = h("div", { class: "ym-mk-acts" });
    if (installed) {
      // The switch is the add-on's whole state, so it leads the row; Remove is
      // pushed to the far edge and stays quiet until hovered.
      const on = !!(mkRegCache && mkRegCache[ext.id] && mkRegCache[ext.id].enabled);
      const enableLabel = h("span", { class: "ym-mk-enable", text: on ? "On" : "Off" });
      const sw = h("button", {
        class: "ym-mk-sw", type: "button", role: "switch",
        "aria-checked": on ? "true" : "false",
        "aria-label": (on ? "Turn off " : "Turn on ") + ext.name,
      });
      sw.addEventListener("click", async () => {
        if (sw.dataset.busy) return;
        sw.dataset.busy = "1";
        const next = sw.getAttribute("aria-checked") !== "true";
        sw.setAttribute("aria-checked", next ? "true" : "false");
        enableLabel.textContent = next ? "On" : "Off";
        try { await setEnabled(ext.id, next); } catch (_) {}
        delete sw.dataset.busy;
        // Re-read the registry instead of trusting the optimistic flip. The row
        // and its switch were painted from the cached registry, so leaving the
        // card, coming back and re-rendering used to show whatever that cache
        // said (still "On") rather than the state that was just saved.
        await renderSection(true);
      });
      acts.appendChild(h("span", { class: "ym-mk-enrow" }, sw, enableLabel));
      acts.appendChild(h("span", { class: "ym-mk-grow" }));
      const b = h("button", { class: "ym-mk-btn-un", type: "button" });
      b.appendChild(mkTrashIcon());
      b.appendChild(h("span", { text: "Remove" }));
      b.addEventListener("click", async () => {
        if (b.dataset.busy) return;
        b.dataset.busy = "1";
        b.classList.add("busy");
        mkBtnLabel(b, "Uninstalling…");
        const lid = b.querySelector(".ym-mk-lid");
        if (lid && lid.animate) {
          lid.animate([
            { transform: "translateY(-2px) rotate(-14deg)" },
            { transform: "translateY(-9px) rotate(-44deg)" },
          ], { duration: 480, easing: "cubic-bezier(.34,1.4,.5,1)", fill: "forwards" });
        }
        // Fake work: the mockup's 850ms beat makes the removal feel real and
        // gives the lid swing time to finish before the row re-renders.
        await new Promise((resolve) => setTimeout(resolve, 850));
        // Collapse the settings block with the same exit motion the detail pane
        // uses, so it does not vanish mid-beat — and animate its HEIGHT so the
        // actions row slides up instead of snapping.
        const settingsEl = document.querySelector("#ym-market .ym-mk-settings");
        if (settingsEl) {
          const h0 = settingsEl.offsetHeight;
          settingsEl.style.overflow = "hidden";
          const out = settingsEl.animate([
            { height: h0 + "px", opacity: 1, transform: "none", filter: "blur(0px)", marginBottom: "" },
            { height: "0px", opacity: 0, transform: "translateY(-12px)", filter: "blur(6px)", marginBottom: "0px" },
          ], { duration: 260, easing: "cubic-bezier(.4,0,.35,1)", fill: "forwards" });
          await new Promise((resolve) => {
            out.onfinish = resolve;
            setTimeout(resolve, 320);
          });
        }
        await uninstall(ext.id);
      });
      acts.appendChild(b);
    } else {
      const b = h("button", { class: "ym-mk-btn-in", type: "button" });
      // Greyed like the rail row: the click still answers (with the reason)
      // rather than doing nothing at all.
      if (lowModeBlocks(ext.id)) b.classList.add("ym-mk-btn-off");
      b.appendChild(svgIcon(MK_PLUS));
      b.appendChild(h("span", { text: "Install" }));
      b.addEventListener("click", async () => {
        if (b.dataset.busy) return;
        if (lowModeBlocks(ext.id)) { toast(lowModeNotice(ext.id)); return; }
        b.dataset.busy = "1";
        b.classList.add("busy");
        mkBtnLabel(b, "Installing…");
        await new Promise((resolve) => setTimeout(resolve, 700));
        await install(ext.id);
      });
      acts.appendChild(b);
      acts.appendChild(h("span", { class: "ym-mk-grow" }));
      acts.appendChild(h("span", { class: "ym-mk-enable", text: "Free, and off until you turn it on." }));
    }
    for (const g of githubLinks(ext)) {
      const a = h("a", { class: "ym-mk-ghlink", href: g.url, target: "_blank", rel: "noopener noreferrer" });
      a.appendChild(svgIcon(ICON_GITHUB));
      a.appendChild(h("span", { text: g.label }));
      acts.appendChild(a);
    }
    return acts;
  }

  // Discord invite, rendered as a RAIL card above Home — the
  // same styling as the add-on rows, so it reads as part of the rail rather than
  // as a banner inside the home content. Reuses REPORT_DISCORD_URL so the invite
  // lives in exactly one place.
  const MK_DISCORD_PATH = "M20.317 4.369a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.249a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.036A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.056 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.1 13.1 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.009c.12.099.246.198.373.292a.077.077 0 0 1-.006.127 12.3 12.3 0 0 1-1.873.891.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.84 19.84 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.331c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z";




  let homeTrackPoll = 0;
  let homeTrackKey = "";
  let homePaint = null;
  function homeTrackKeyOf(track) {
    return JSON.stringify([
      track && track.title || "",
      track && track.artist || "",
      track && track.art || "",
    ]);
  }
  function startHomeTrackWatch() {
    if (homeTrackPoll) return;
    homeTrackPoll = window.setInterval(checkHomeTrack, 500);
  }
  function stopHomeTrackWatch() {
    if (homeTrackPoll) {
      window.clearInterval(homeTrackPoll);
      homeTrackPoll = 0;
    }
  }
  function checkHomeTrack() {
    if (!overlay || overlay.classList.contains("hidden") || overlay.classList.contains("ym-leaving")) return;
    if (mkSel !== "home" || !mkDetail || !mkDetail.querySelector(".ym-home-now")) return;
    const track = readPlayerBarTrack();
    // The bar is briefly empty while YouTube Music swaps tracks. Hold the last
    // good track instead of flashing the no-track state through that gap.
    if (!track.title) return;
    const key = homeTrackKeyOf(track);
    if (key === homeTrackKey) return;
    homeTrackKey = key;
    if (homePaint) homePaint(track);
  }



  function mkQuietPolish(prevBtnW, prevPillBg) {
    if (!mkDetail) return;
    // Button width: FLIP from the previous width so Install <-> Uninstall grows
    // and shrinks instead of snapping.
    const btn = mkDetail.querySelector(".ym-mk-btn-un, .ym-mk-btn-in");
    if (prevBtnW && btn && btn.animate) {
      const w = btn.getBoundingClientRect().width;
      if (Math.abs(w - prevBtnW) > 1) {
        btn.style.overflow = "hidden";
        const a = btn.animate([{ width: prevBtnW + "px" }, { width: w + "px" }],
          { duration: 420, easing: "cubic-bezier(.34,1.16,.5,1)" });
        a.onfinish = () => { btn.style.overflow = ""; };
      }
    }
    // Status pill: cross-fade the old colour into the new one.
    if (prevPillBg) {
      const pill = mkDetail.querySelector(".ym-mk-pill");
      if (pill && pill.animate) {
        pill.animate([
          { backgroundColor: prevPillBg, opacity: .45, transform: "scale(.94)" },
          { backgroundColor: getComputedStyle(pill).backgroundColor, opacity: 1, transform: "none" },
        ], { duration: 340, easing: "cubic-bezier(.34,1.3,.5,1)" });
      }
    }
  }



  /* ===== player bar icons =================================
     YouTube Music draws its player bar from Material glyphs. These are ours, in
     the same thick rounded language as the fullscreen transport: solid heads and
     triangles where Apple Music uses them, a 2.4 round-capped stroke for the
     line work (2.6 for the shuffle/repeat pair), all on the 24x24 grid YTM's own
     <svg> already uses. Only the
     svg's CHILDREN are replaced, so the button, its size, its colour, its
     hover/press states and its aria-label stay exactly YTM's — the icon is the
     only thing that changes.

     YTM re-renders an icon whenever its state changes (play <-> pause, repeat
     off/all/one, a pressed thumb), which drops our parts. One MutationObserver
     on the bar repaints whatever fell back, and the state key stored on the svg
     makes a settled pass free: a matching key with our parts still in place
     writes nothing, so the observer cannot loop.

     State is read from the DOM YTM already owns — aria-pressed on the thumbs,
     the volume slider's aria-valuenow, the media element's paused flag. The one
     exception is repeat-one, which YTM publishes only in the button's localized
     title; in a non-English UI the numeral falls back to the plain loop. */
  const YT_ICON_STROKE = 2.4;
  // 2.6 is the fullscreen transport's stroke. Only the shuffle / repeat toggle
  // pair uses it in the bar; the solid transport glyphs keep their own weight.
  const YT_ICON_THICK_STROKE = 2.6;
  function ytIconStroke(d, extra) {
    return {
      tag: "path",
      attrs: Object.assign({
        d,
        fill: "none",
        stroke: "currentColor",
        "stroke-width": String(YT_ICON_STROKE),
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      }, extra || {}),
    };
  }
  function ytIconThick(parts) {
    return parts.map((part) => ({
      tag: part.tag,
      attrs: Object.assign({
        fill: "none",
        stroke: "currentColor",
        "stroke-width": String(YT_ICON_THICK_STROKE),
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      }, part.attrs),
      children: part.children,
    }));
  }
  // Skip / play / pause now use the fullscreen transport's geometry verbatim.
  // The fullscreen icons live on a 35x20 (skip) or 18x20 (play) grid, so the
  // painter wraps them in a transform that fits that grid into YTM's 24x24 svg.
  // Keeping the wrapper separate means turning the switch off can restore the
  // stock viewBox and paths without any rounding drift.
  const YT_NEXT_PATH = "M 19.467 19.905 C 20.008 19.905 20.463 19.746 21.005 19.426 L 33.61 12.023 C 34.533 11.482 35 10.817 35 9.993 C 35 9.158 34.545 8.53 33.61 7.977 L 21.005 0.574 C 20.463 0.254 19.998 0.094 19.456 0.094 C 18.374 0.094 17.475 0.917 17.475 2.418 L 17.475 9.49 C 17.315 8.898 16.873 8.408 16.135 7.977 L 3.529 0.574 C 3 0.254 2.533 0.094 1.993 0.094 C 0.911 0.094 0 0.917 0 2.418 L 0 17.582 C 0 19.083 0.91 19.906 1.993 19.906 C 2.533 19.906 3 19.746 3.529 19.426 L 16.135 12.023 C 16.861 11.593 17.315 11.088 17.475 10.485 L 17.475 17.582 C 17.475 19.083 18.386 19.906 19.467 19.906 L 19.467 19.905 Z";
  const YT_ICON_PREV = [
    { tag: "path", attrs: { d: YT_NEXT_PATH, fill: "currentColor", "fill-rule": "nonzero", transform: "rotate(180 17.5 10)" } },
  ];
  const YT_ICON_NEXT = [
    { tag: "path", attrs: { d: YT_NEXT_PATH, fill: "currentColor", "fill-rule": "nonzero" } },
  ];
  // The fullscreen play/pause morph's two endpoints. At rest the player bar
  // shows the same rounded triangle / rounded pause bars, not a second icon set.
  const YT_PLAY_PAUSE_SHAPES = [
    { p: [2, 0, 8, 0, 8, 20, 2, 20], r: [2, 2, 2, 2] },
    { p: [10, 0, 16, 0, 16, 20, 10, 20], r: [2, 2, 2, 2] },
  ];
  const YT_PLAY_TRIANGLE_SHAPES = [
    { p: [2, 0, 9.5, 5, 9.5, 15, 2, 20], r: [2.2, 0, 0, 2.2] },
    { p: [6, 2.67, 17, 10, 6, 17.33, 6, 10], r: [0, 3.2, 0, 0] },
  ];
  function ytRoundedQuadPath(points, radii) {
    let d = "";
    for (let i = 0; i < 4; i++) {
      const pi = ((i + 3) % 4) * 2;
      const ci = i * 2;
      const ni = ((i + 1) % 4) * 2;
      const px = points[pi], py = points[pi + 1];
      const cx = points[ci], cy = points[ci + 1];
      const nx = points[ni], ny = points[ni + 1];
      const r = radii[i] || 0;
      const prevLen = Math.hypot(cx - px, cy - py);
      const nextLen = Math.hypot(nx - cx, ny - cy);
      const prevR = prevLen > 0 ? Math.min(r, prevLen / 2) : 0;
      const nextR = nextLen > 0 ? Math.min(r, nextLen / 2) : 0;
      const sx = prevLen > 0 ? cx + (px - cx) * (prevR / prevLen) : cx;
      const sy = prevLen > 0 ? cy + (py - cy) * (prevR / prevLen) : cy;
      const ex = nextLen > 0 ? cx + (nx - cx) * (nextR / nextLen) : cx;
      const ey = nextLen > 0 ? cy + (ny - cy) * (nextR / nextLen) : cy;
      d += (i === 0 ? "M" : "L") + sx.toFixed(2) + " " + sy.toFixed(2);
      d += "Q" + cx.toFixed(2) + " " + cy.toFixed(2) +
        " " + ex.toFixed(2) + " " + ey.toFixed(2);
    }
    return d + " Z";
  }
  const YT_PLAY_MORPH_MS = 260;
  function ytPlayMorphEase(t) {
    return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
  // Both endpoints are always in the SVG. The state moves their points, so
  // play/pause is one shape changing rather than two glyphs swapping.
  const YT_ICON_PLAY_PAUSE = YT_PLAY_TRIANGLE_SHAPES.map((shape) => ({
    tag: "path",
    attrs: {
      class: "ym-pb-play-morph",
      d: ytRoundedQuadPath(shape.p, shape.r),
      fill: "currentColor",
      "fill-rule": "nonzero",
    },
  }));
  function ytDrawPlayMorph(svg, t) {
    const paths = svg.querySelectorAll(".ym-pb-play-morph");
    if (paths.length < 2) return;
    for (let i = 0; i < 2; i++) {
      const from = YT_PLAY_PAUSE_SHAPES[i];
      const to = YT_PLAY_TRIANGLE_SHAPES[i];
      const points = [];
      const radii = [];
      for (let j = 0; j < 8; j++) {
        points.push(from.p[j] + (to.p[j] - from.p[j]) * t);
      }
      for (let j = 0; j < 4; j++) {
        radii.push(from.r[j] + (to.r[j] - from.r[j]) * t);
      }
      paths[i].setAttribute("d", ytRoundedQuadPath(points, radii));
    }
  }
  // The allocation-free state lives on the host/button, not the SVG: YTM can
  // replace the whole svg when playback starts, and the next one has to pick up
  // the morph where the old one left off.
  function ytSetPlayMorph(svg, action, immediate) {
    if (!svg) return;
    const paths = svg.querySelectorAll(".ym-pb-play-morph");
    if (paths.length < 2) return;
    const layer = svg.closest("yt-icon-button") || svg.closest("button") || svg;
    const target = action === "play" ? 1 : 0;
    if (layer.__ymPlayMorphRaf) {
      cancelAnimationFrame(layer.__ymPlayMorphRaf);
      layer.__ymPlayMorphRaf = 0;
    }
    const from = typeof layer.__ymPlayMorphT === "number" ? layer.__ymPlayMorphT : target;
    if (immediate === true || !ytMotionOK() || Math.abs(target - from) < .001) {
      layer.__ymPlayMorphT = target;
      ytDrawPlayMorph(svg, target);
      return;
    }
    const start = performance.now();
    const step = (now) => {
      if (!svg.isConnected) {
        layer.__ymPlayMorphRaf = 0;
        return;
      }
      const progress = Math.min(1, (now - start) / YT_PLAY_MORPH_MS);
      const t = from + (target - from) * ytPlayMorphEase(progress);
      layer.__ymPlayMorphT = t;
      ytDrawPlayMorph(svg, t);
      if (progress < 1) {
        layer.__ymPlayMorphRaf = requestAnimationFrame(step);
      } else {
        layer.__ymPlayMorphT = target;
        layer.__ymPlayMorphRaf = 0;
      }
    };
    layer.__ymPlayMorphRaf = requestAnimationFrame(step);
  }
  function ytInitPlayMorph(svg, action, host, control) {
    const layer = host || control || svg;
    if (layer.__ymPlayMorphRaf) {
      cancelAnimationFrame(layer.__ymPlayMorphRaf);
      layer.__ymPlayMorphRaf = 0;
    }
    const target = action === "play" ? 1 : 0;
    const carry = typeof layer.__ymPlayMorphT === "number" ? layer.__ymPlayMorphT : target;
    ytDrawPlayMorph(svg, carry);
    if (Math.abs(carry - target) < .001) {
      layer.__ymPlayMorphT = target;
      return;
    }
    ytSetPlayMorph(svg, action, false);
  }
  function ytCancelPlayMorph(layer) {
    if (!layer) return;
    if (layer.__ymPlayMorphRaf) {
      cancelAnimationFrame(layer.__ymPlayMorphRaf);
      layer.__ymPlayMorphRaf = 0;
    }
    delete layer.__ymPlayMorphT;
    delete layer.__ymPlayIntent;
  }
  // Fit the fullscreen icon grids into YTM's 24-unit box without touching the
  // stock viewBox (which has to survive the custom-icon switch).
  const YT_ICON_TRANSFORM = {
    prev: "translate(0 5.142857) scale(0.685714)",
    next: "translate(0 5.142857) scale(0.685714)",
    // Keep the transport's geometry, but don't let it fill the bar's taller
    // 40px play button: 0.84 gives the icon a 28px height, just above the
    // 24px skips, instead of the old 40px slab.
    play: "translate(4.44 3.6) scale(0.84)",
    pause: "translate(4.44 3.6) scale(0.84)",
  };
  // The fullscreen transport's shuffle and repeat, byte-for-byte from
  // FS_ICON_SHUFFLE / FS_ICON_REPEAT in 08-fullscreen-controls.jsfrag. Keep the
  // two in sync: the bar and the fullscreen chip should read as one icon set.
  const YT_ICON_SHUFFLE = ytIconThick([
    { tag: "path", attrs: { d: "M3 17h2.4c2.1 0 3.4-1.2 4.6-3l3.1-4c1.2-1.8 2.5-3 4.6-3H20" } },
    { tag: "path", attrs: { d: "M3 7h2.4c2.1 0 3.4 1.2 4.6 3l3.1 4c1.2 1.8 2.6 3 4.6 3H20" } },
    { tag: "path", attrs: { d: "M17.2 4.3 20.2 7l-3 2.7" } },
    { tag: "path", attrs: { d: "M17.2 14.3 20.2 17l-3 2.7" } },
  ]);
  // The two rails are separate groups so the click can move each one around the
  // loop on its own. The numeral always exists and is crossfaded by the
  // data-ym-repeat-one flag, so repeat-one never swaps the glyph.
  const YT_REPEAT_ONE_PARTS = ytIconThick([
    { tag: "path", attrs: { d: "M11.1 10.4 12.8 9.2v5.9" } },
    { tag: "path", attrs: { d: "M10.9 15.1h3.8" } },
  ]);
  const YT_ICON_REPEAT = [
    {
      tag: "path",
      attrs: {
        class: "ym-pb-repeat-track",
        d: "M3 9.5V8.5A3.5 3.5 0 0 1 6.5 5H20.2A1.6 1.6 0 0 1 21.8 6.6V14.5H21V15.5A3.5 3.5 0 0 1 17.5 19H3.8A1.6 1.6 0 0 1 2.2 17.4V9.5H3Z",
        pathLength: "100",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2.6",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      },
    },
    {
      tag: "g",
      attrs: { class: "ym-pb-repeat-rail ym-pb-repeat-rail-top" },
      children: ytIconThick([
        { tag: "path", attrs: { d: "M3 9.5V8.5A3.5 3.5 0 0 1 6.5 5H20" } },
        { tag: "path", attrs: { d: "M17.2 2.3 20.2 5l-3 2.7" } },
      ]),
    },
    {
      tag: "g",
      attrs: { class: "ym-pb-repeat-rail ym-pb-repeat-rail-bottom" },
      children: ytIconThick([
        { tag: "path", attrs: { d: "M21 14.5v1A3.5 3.5 0 0 1 17.5 19H4" } },
        { tag: "path", attrs: { d: "M6.8 16.3 3.8 19l3 2.7" } },
      ]),
    },
    {
      tag: "g",
      attrs: { class: "ym-pb-repeat-one" },
      children: YT_REPEAT_ONE_PARTS,
    },
    {
      tag: "g",
      attrs: { class: "ym-pb-repeat-head ym-pb-repeat-head-top" },
      children: ytIconThick([
        { tag: "path", attrs: { d: "M17.2 2.3 20.2 5l-3 2.7" } },
      ]),
    },
    {
      tag: "g",
      attrs: { class: "ym-pb-repeat-head ym-pb-repeat-head-bottom" },
      children: ytIconThick([
        { tag: "path", attrs: { d: "M6.8 16.3 3.8 19l3 2.7" } },
      ]),
    },
  ];
  // Speaker with the waves the volume level deserves. The body is solid, like
  // the system glyph; only the waves are strokes so they stay one weight.
  const YT_VOLUME_BODY = {
    tag: "path",
    attrs: {
      d: "M4 9.5h3.2L12 5.8v12.4l-4.8-3.7H4Z",
      fill: "currentColor",
      stroke: "currentColor",
      "stroke-width": "1.3",
      "stroke-linejoin": "round",
    },
  };
  const YT_ICON_VOLUME_HIGH = [
    YT_VOLUME_BODY,
    ytIconStroke("M15.2 9.4a4.4 4.4 0 0 1 0 5.2", { "stroke-width": "2" }),
    ytIconStroke("M18 6.6a8 8 0 0 1 0 10.8", { "stroke-width": "2" }),
  ];
  const YT_ICON_VOLUME_LOW = [
    YT_VOLUME_BODY,
    ytIconStroke("M15.4 9.3a4.6 4.6 0 0 1 0 5.4", { "stroke-width": "2" }),
  ];
  const YT_ICON_VOLUME_MUTE = [
    YT_VOLUME_BODY,
    ytIconStroke("M15.4 9.7l5 4.6", { "stroke-width": "2.1" }),
    ytIconStroke("M20.4 9.7l-5 4.6", { "stroke-width": "2.1" }),
  ];
  // One closed thumb: the cuff is part of the outline, so the pressed state can
  // simply fill the same path instead of needing a second shape. Dislike is the
  // same path turned over, which keeps the pair exactly symmetrical.
  const YT_LIKE_PATH = "M5.8 20A1.8 1.8 0 0 1 4 18.2v-5.4A1.8 1.8 0 0 1 5.8 11h2.9l2.8-4.7a1.95 1.95 0 0 1 3.6 1.2l-.55 3.7h4.1a2 2 0 0 1 1.97 2.4l-1.02 4.3A2.55 2.55 0 0 1 16.97 20H5.8Z";
  const YT_LIKE_FLIP = "translate(0 24) scale(1 -1)";
  function ytIconThumb(on, flip) {
    const attrs = {
      d: YT_LIKE_PATH,
      fill: on ? "currentColor" : "none",
      stroke: "currentColor",
      "stroke-width": on ? "1.2" : "2.1",
      "stroke-linejoin": "round",
    };
    if (flip) attrs.transform = YT_LIKE_FLIP;
    return { tag: "path", attrs };
  }
  const YT_ICON_MORE = [5, 12, 19].map((cx) => ({
    tag: "circle",
    attrs: { cx: String(cx), cy: "12", r: "1.7", fill: "currentColor" },
  }));
  const YT_ICON_PARTS = {
    prev: YT_ICON_PREV,
    next: YT_ICON_NEXT,
    play: YT_ICON_PLAY_PAUSE,
    pause: YT_ICON_PLAY_PAUSE,
    shuffle: YT_ICON_SHUFFLE,
    repeat: YT_ICON_REPEAT,
    "volume-high": YT_ICON_VOLUME_HIGH,
    "volume-low": YT_ICON_VOLUME_LOW,
    "volume-mute": YT_ICON_VOLUME_MUTE,
    like: [ytIconThumb(false, false)],
    likeOn: [ytIconThumb(true, false)],
    dislike: [ytIconThumb(false, true)],
    dislikeOn: [ytIconThumb(true, true)],
    more: YT_ICON_MORE,
  };

  function ytPlayerBar() {
    // 2026 rollout: the bar is now <ytmusic-miniplayer>, slotted into the app
    // layout where <ytmusic-player-bar> used to be. Both are supported; the
    // new host wins whenever it is mounted.
    return document.querySelector("ytmusic-miniplayer") ||
      document.querySelector("ytmusic-player-bar");
  }
  function ytIsMiniBar(bar) {
    return !!bar && bar.tagName.toLowerCase() === "ytmusic-miniplayer";
  }
  // Prefer the button's label: YTM flips it in the same click task, so the
  // microtask repaint sees the new state. The media element can still report the
  // old paused value for a frame, which used to leave the wrong icon until the
  // next track if the repaint happened before playback actually changed.
  function ytPlayerPaused() {
    const bar = ytPlayerBar();
    const btn = bar && (bar.querySelector("yt-icon-button.play-pause-button") ||
      bar.querySelector("button[aria-label='Pause'], button[aria-label='Play'], button[aria-label='pause'], button[aria-label='play']"));
    const inner = btn && btn.querySelector("button");
    const label = (btn && (btn.getAttribute("title") || btn.getAttribute("aria-label"))) ||
      (inner && inner.getAttribute("aria-label")) || "";
    if (/\bplay\b/i.test(label)) return true;
    if (/\bpause\b/i.test(label)) return false;
    const video = document.querySelector("ytmusic-player video, #movie_player video, video");
    if (video) return video.paused === true;
    return !/pause/i.test(label);
  }
  function ytRepeatLabel(btn) {
    if (!btn) return "";
    const inner = btn.querySelector("button");
    return btn.getAttribute("title") ||
      btn.getAttribute("aria-label") ||
      (inner && (inner.getAttribute("aria-label") || inner.getAttribute("title"))) || "";
  }
  function ytRepeatIsOne(btn) {
    return /\bone\b|\b1\b/i.test(ytRepeatLabel(btn));
  }
  function ytRepeatIsOn(btn) {
    const label = ytRepeatLabel(btn);
    return !!label && !/\boff\b/i.test(label);
  }
  function ytShuffleIsOn(btn) {
    if (!btn) return false;
    const inner = btn.matches("button") ? null : btn.querySelector("button");
    const controls = [btn, inner].filter(Boolean);
    for (const el of controls) {
      const pressed = el.getAttribute("aria-pressed");
      if (pressed === "true") return true;
      if (pressed === "false") return false;
    }
    const label = ytRepeatLabel(btn).toLowerCase();
    const suffix = label.replace(/^shuffle\b/, "").trim();
    if (suffix) return !/\boff\b/.test(suffix);
    // YTM leaves the shuffle label alone and signals the mode by brightening
    // the control from grey to white. Read the button's own colour, not the
    // SVG's (the custom glyph is force-white).
    for (const el of controls) {
      const m = /rgba?\((\d+)[,\s]+(\d+)[,\s]+(\d+)/.exec(getComputedStyle(el).color || "");
      if (m) return Number(m[1]) + Number(m[2]) + Number(m[3]) > 600;
    }
    return false;
  }
  function ytVolumeLevel() {
    // Muting does not always zero the slider: YTM remembers the volume it will
    // restore, so the media element is the authority on silence.
    const video = document.querySelector("ytmusic-player video, #movie_player video, video");
    if (video && video.muted === true) return "mute";
    const bar = ytPlayerBar();
    const slider = bar && (bar.querySelector("#volume-slider") ||
      bar.querySelector("input[aria-label='Volume']"));
    const raw = slider ? (slider.getAttribute("aria-valuenow") || slider.value) : 100;
    const value = Number(raw);
    if (!Number.isFinite(value) || value <= 0) return "mute";
    return value < 45 ? "low" : "high";
  }

  const YT_ICON_JOBS = [
    ["yt-icon-button.previous-button", () => "prev"],
    ["yt-icon-button.next-button", () => "next"],
    ["yt-icon-button.play-pause-button", () => (ytPlayerPaused() ? "play" : "pause")],
    ["yt-icon-button.shuffle", () => "shuffle"],
    ["yt-icon-button.expand-shuffle", () => "shuffle"],
    ["yt-icon-button.repeat", () => "repeat"],
    ["yt-icon-button.volume", () => "volume-" + ytVolumeLevel()],
    ["yt-icon-button.expand-volume", () => "volume-" + ytVolumeLevel()],
  ];

  function ytAppendIconPart(parent, part) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", part.tag);
    const attrs = part.attrs || {};
    for (const name in attrs) {
      if (Object.prototype.hasOwnProperty.call(attrs, name)) el.setAttribute(name, attrs[name]);
    }
    el.setAttribute("data-ym-part", "1");
    parent.appendChild(el);
    for (const child of part.children || []) ytAppendIconPart(el, child);
  }

  // YTM replaces the repeat SVG when the mode changes, which would make an SVG
  // numeral pop in instead of crossfading. Keep the numeral on a small overlay
  // owned by the button/host; it survives those SVG swaps, so the same opacity
  // and scale transition as the fullscreen chip can run in place.
  function ytEnsureRepeatBadge(target) {
    let badge = null;
    for (const child of target.children) {
      if (child.classList && child.classList.contains("ym-pb-repeat-badge")) {
        badge = child;
        break;
      }
    }
    if (badge) return badge;
    badge = document.createElement("span");
    badge.className = "ym-pb-repeat-badge";
    badge.setAttribute("aria-hidden", "true");
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("focusable", "false");
    for (const part of YT_REPEAT_ONE_PARTS) ytAppendIconPart(svg, part);
    badge.appendChild(svg);
    target.appendChild(badge);
    return badge;
  }

  function ytRemoveRepeatBadge(target) {
    if (!target) return;
    for (const child of Array.from(target.children)) {
      if (child.classList && child.classList.contains("ym-pb-repeat-badge")) {
        target.removeChild(child);
      }
    }
  }

  function ytPaintIcon(svg, key) {
    if (!svg) return;
    const control = svg.closest("button");
    const host = svg.closest("yt-icon-button");
    // A click starts the morph immediately, but YTM can take a few hundred ms
    // before it flips the label (and replaces the svg) while it starts the
    // stream. Keep painting the clicked target until that catches up, so an
    // unrelated repaint cannot snap the play triangle back mid-morph.
    if (key === "play" || key === "pause") {
      const layer = host || control;
      const intent = layer && layer.__ymPlayIntent;
      if (intent) {
        const actual = key;
        if (performance.now() - intent.at < 900) {
          if (intent.action === actual) {
            delete layer.__ymPlayIntent;
          } else {
            key = intent.action;
          }
        } else {
          delete layer.__ymPlayIntent;
        }
      }
    }
    const parts = YT_ICON_PARTS[key];
    if (!parts) return;
    // The wrapper is where YTM paints its circular hover fill and where the
    // Smooth Motion add-on applies its scale. Mark both layers so the custom
    // glyph can opt out of those surfaces without touching the stock set.
    if (host) host.classList.add("ym-pb-icon");
    if (control) control.classList.add("ym-pb-icon");
    // The repeat glyph always ships both rails and the numeral. The state rides
    // on the wrapper and button so the numeral overlay can crossfade in place
    // instead of the whole glyph being replaced when YTM fills repeat-one.
    const repeat = key === "repeat";
    const shuffle = key === "shuffle";
    const layers = [host, control].filter(Boolean);
    for (const layer of layers) {
      layer.classList.toggle("ym-pb-repeat", repeat);
      layer.classList.toggle("ym-pb-shuffle", shuffle);
      if (!repeat) {
        delete layer.dataset.ymRepeatOne;
        delete layer.dataset.ymRepeatOn;
        ytRemoveRepeatBadge(layer);
      }
    }
    if (repeat) {
      const source = host || control;
      const one = ytRepeatIsOne(source);
      const on = ytRepeatIsOn(source);
      for (const layer of layers) {
        layer.dataset.ymRepeatOne = String(one);
        layer.dataset.ymRepeatOn = String(on);
      }
      // The button is the stable layer here: YTM swaps the repeat SVG, but the
      // button itself survives the mode change, and it is always visible even
      // when the host uses a slotted custom-element template.
      const badgeTarget = control || host;
      if (badgeTarget) ytEnsureRepeatBadge(badgeTarget);
    }
    if (shuffle) {
      const on = ytShuffleIsOn(host || control);
      for (const layer of layers) layer.dataset.ymShuffleOn = String(on);
    } else {
      for (const layer of layers) delete layer.dataset.ymShuffleOn;
    }
    // Play/pause keeps its morph paths across state changes. Only the two
    // points move; replacing the glyph here would kill the transition.
    if ((key === "play" || key === "pause") &&
        svg.querySelectorAll(".ym-pb-play-morph").length === 2) {
      const current = svg.getAttribute("data-ym-icon");
      svg.setAttribute("data-ym-icon", key);
      if (current !== key) ytSetPlayMorph(svg, key, false);
      return;
    }
    // Ours, and the right state: nothing to do. This is what stops the
    // observer from repainting its own work on every pass.
    if (svg.getAttribute("data-ym-icon") === key && svg.querySelector("[data-ym-part]")) return;
    // YTM's own paths stay in the svg, hidden by CSS while we own it: they are
    // what the switch hands back, and hidden they still receive YouTube's
    // play/pause updates, so turning the custom set off shows the CURRENT
    // glyph rather than the one from page load.
    for (const node of Array.from(svg.children)) {
      if (node.getAttribute("data-ym-part")) svg.removeChild(node);
    }
    const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
    group.setAttribute("data-ym-part", "1");
    const transform = YT_ICON_TRANSFORM[key];
    if (transform) group.setAttribute("transform", transform);
    svg.appendChild(group);
    for (const part of parts) ytAppendIconPart(group, part);
    svg.setAttribute("data-ym-icon", key);
    if (key === "play" || key === "pause") ytInitPlayMorph(svg, key, host, control);
  }

  // The mini-player bar has no `yt-icon-button` wrappers: each control is a Wiz
  // <button> whose only stable identity is its aria-label. Same glyph set, same
  // painter — only the lookup differs. Unmapped controls (Playback Speed,
  // Rewind 10, Fast forward 30) keep YouTube's own icons.
  const YT_MINI_ICON_JOBS = [
    [/^shuffle$/i, () => "shuffle"],
    [/^repeat/i, () => "repeat"],
    [/^(play|pause)$/i, () => (ytPlayerPaused() ? "play" : "pause")],
    [/^previous$/i, () => "prev"],
    [/^next$/i, () => "next"],
    [/^(mute|unmute)$/i, () => "volume-" + ytVolumeLevel()],
    [/^more$/i, () => "more"],
  ];

  function ytPaintMiniPlayerIcons(bar) {
    const buttons = bar.querySelectorAll("button[aria-label]");
    for (const button of buttons) {
      const label = (button.getAttribute("aria-label") || "").trim();
      const job = YT_MINI_ICON_JOBS.find(([re]) => re.test(label));
      if (job) {
        ytPaintIcon(button.querySelector("svg"), job[1](button));
        continue;
      }
      // Like/dislike stay YouTube's here. The new bar draws the like button with
      // an ANIMATED Lottie icon on a 48-unit viewBox, not the 24-unit svg every
      // other control uses — painting our glyph into it rendered half-size in
      // the corner and hid the animation. Unpaint anything a previous pass left
      // there so the stock icon comes back.
      if (button.hasAttribute("aria-pressed")) ytUnpaintIcon(button.querySelector("svg"));
    }
  }

  function ytUnpaintIcon(svg) {
    if (!svg) return;
    const control = svg.closest("button");
    const host = svg.closest("yt-icon-button");
    // Clean the markers even when YTM already stripped data-ym-icon. Otherwise
    // an unpainted mini-bar like/dislike button keeps .ym-pb-icon, and the rule
    // that hides stock paths paints an empty button on the next custom pass.
    if (host) {
      host.classList.remove("ym-pb-icon", "ym-pb-repeat", "ym-pb-shuffle");
      delete host.dataset.ymRepeatOne;
      delete host.dataset.ymRepeatOn;
      delete host.dataset.ymShuffleOn;
      ytRemoveRepeatBadge(host);
      ytCancelPlayMorph(host);
    }
    if (control) {
      control.classList.remove("ym-pb-icon", "ym-pb-repeat", "ym-pb-shuffle", "is-looping");
      delete control.dataset.ymRepeatOne;
      delete control.dataset.ymRepeatOn;
      delete control.dataset.ymShuffleOn;
      ytRemoveRepeatBadge(control);
      ytCancelPlayMorph(control);
      if (control.__ymIconTimer) {
        window.clearTimeout(control.__ymIconTimer);
        control.__ymIconTimer = 0;
      }
    }
    if (!svg.getAttribute("data-ym-icon")) return;
    for (const node of Array.from(svg.children)) {
      if (node.getAttribute("data-ym-part")) svg.removeChild(node);
    }
    svg.removeAttribute("data-ym-icon");
  }

  function ytMotionOK() {
    return !(window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  // One-shot click feedback: repeat walks its two rails around the loop. The
  // class is temporary; the resting state always stays the plain glyph.
  function ytAnimateBarToggle(button, cls) {
    if (!button || !ytMotionOK()) return;
    if (button.__ymIconTimer) {
      window.clearTimeout(button.__ymIconTimer);
      button.__ymIconTimer = 0;
    }
    button.classList.remove(cls);
    void button.offsetWidth;
    button.classList.add(cls);
    button.__ymIconTimer = window.setTimeout(() => {
      button.classList.remove(cls);
      button.__ymIconTimer = 0;
    }, 820);
  }

  // If YTM never actually starts (or the click lands while it is busy), the
  // optimistic morph has to return to the real state instead of staying on the
  // shape the user asked for.
  let ytPlayReconcileTimer = 0;
  function ytSchedulePlayReconcile() {
    if (ytPlayReconcileTimer) window.clearTimeout(ytPlayReconcileTimer);
    ytPlayReconcileTimer = window.setTimeout(() => {
      ytPlayReconcileTimer = 0;
      if (!ytIconObserver) return;
      const bar = ytPlayerBar();
      if (!bar) return;
      const button = bar.querySelector("yt-icon-button.play-pause-button button") ||
        bar.querySelector("button[aria-label='Play' i], button[aria-label='Pause' i]");
      if (!button) return;
      const svg = button.querySelector("svg[data-ym-icon='play'], svg[data-ym-icon='pause']");
      if (!svg) return;
      const layer = button.closest("yt-icon-button") || button;
      delete layer.__ymPlayIntent;
      const video = document.querySelector("ytmusic-player video, #movie_player video, video");
      const action = video ? (video.paused ? "play" : "pause") :
        (ytPlayerPaused() ? "play" : "pause");
      if (svg.getAttribute("data-ym-icon") === action) return;
      svg.setAttribute("data-ym-icon", action);
      ytSetPlayMorph(svg, action, false);
    }, 900);
  }

  // Delegated from the bar so YTM can replace the button/svg without us having
  // to reattach a listener inside the painter's hot path.
  function ytInstallIconInteractions(bar) {
    if (bar.__ymIconClick) return;
    const onClick = (event) => {
      const target = event.target;
      if (!target || !target.closest) return;
      const clicked = target.closest("button");
      if (clicked && bar.contains(clicked)) {
        const playSvg = clicked.querySelector("svg[data-ym-icon='play'], svg[data-ym-icon='pause']");
        if (playSvg) {
          const layer = clicked.closest("yt-icon-button") || clicked;
          const action = playSvg.getAttribute("data-ym-icon") === "pause" ? "play" : "pause";
          layer.__ymPlayIntent = { action: action, at: performance.now() };
          playSvg.setAttribute("data-ym-icon", action);
          ytSetPlayMorph(playSvg, action, false);
          ytSchedulePlayReconcile();
          return;
        }
      }
      const button = target.closest("button.ym-pb-repeat, button.ym-pb-shuffle");
      if (!button || !bar.contains(button)) return;
      if (button.classList.contains("ym-pb-repeat")) {
        ytAnimateBarToggle(button, "is-looping");
        return;
      }
      // Shuffle has no label state to observe; YTM only changes the control's
      // colour. Flip the local state for instant feedback, then re-read the real
      // colour once YTM has handled the click.
      button.dataset.ymShuffleOn = String(button.dataset.ymShuffleOn !== "true");
      const syncShuffle = () => { if (ytIconObserver) ytPaintPlayerIcons(); };
      window.setTimeout(syncShuffle, 0);
      window.setTimeout(syncShuffle, 120);
    };
    bar.addEventListener("click", onClick, true);
    bar.__ymIconClick = onClick;
  }

  function ytPaintPlayerIcons() {
    const bar = ytPlayerBar();
    if (!bar) return;
    if (ytIsMiniBar(bar)) {
      ytPaintMiniPlayerIcons(bar);
      return;
    }
    for (const job of YT_ICON_JOBS) {
      const buttons = bar.querySelectorAll(job[0]);
      for (const button of buttons) {
        ytPaintIcon(button.querySelector("svg"), job[1](button));
      }
    }
    const middle = bar.querySelector(".middle-controls-buttons");
    if (!middle) return;
    const thumbs = middle.querySelectorAll("ytmusic-like-button-renderer button[aria-pressed]");
    if (thumbs[0]) {
      ytPaintIcon(thumbs[0].querySelector("svg"),
        thumbs[0].getAttribute("aria-pressed") === "true" ? "likeOn" : "like");
    }
    if (thumbs[1]) {
      ytPaintIcon(thumbs[1].querySelector("svg"),
        thumbs[1].getAttribute("aria-pressed") === "true" ? "dislikeOn" : "dislike");
    }
    const menu = middle.querySelector("ytmusic-menu-renderer button");
    if (menu) ytPaintIcon(menu.querySelector("svg"), "more");
  }

  let ytIconObserver = null;
  let ytIconTimer = 0;
  let ytSpinnerObserver = null;
  let ytSpinnerTimer = 0;
  let ytSpinnerWasVisible = false;
  const YT_SPINNER_DELAY_MS = 2000;

  // YTM flashes its buffering spinner while the play command is still being
  // accepted, then swaps it for the pause icon. A short spin is not information;
  // keep the morph visible and only reveal the spinner if the wait is real.
  function ytSpinnerWanted(bar) {
    const container = bar && bar.querySelector(".spinner-container");
    if (!container) return false;
    const spinner = container.querySelector("#buffering-spinner");
    return container.hidden !== true && (!spinner || spinner.hidden !== true);
  }
  function ytClearSpinnerGrace(bar) {
    if (ytSpinnerTimer) {
      window.clearTimeout(ytSpinnerTimer);
      ytSpinnerTimer = 0;
    }
    if (bar) delete bar.dataset.ymSpinnerHold;
  }
  function ytSyncSpinnerGrace() {
    const bar = ytPlayerBar();
    if (!bar || !ytSpinnerObserver) return;
    const wanted = ytSpinnerWanted(bar);
    if (!wanted) {
      ytSpinnerWasVisible = false;
      ytClearSpinnerGrace(bar);
      return;
    }
    if (ytSpinnerWasVisible) return;
    ytSpinnerWasVisible = true;
    bar.dataset.ymSpinnerHold = "true";
    if (ytSpinnerTimer) window.clearTimeout(ytSpinnerTimer);
    ytSpinnerTimer = window.setTimeout(() => {
      ytSpinnerTimer = 0;
      const current = ytPlayerBar();
      if (!current || !ytSpinnerObserver) return;
      if (!ytSpinnerWanted(current)) {
        ytSpinnerWasVisible = false;
      }
      delete current.dataset.ymSpinnerHold;
    }, YT_SPINNER_DELAY_MS);
  }
  function ytAttachSpinnerGrace(bar) {
    if (ytSpinnerObserver || !bar) return;
    ytSpinnerWasVisible = ytSpinnerWanted(bar);
    ytSpinnerObserver = new MutationObserver(ytSyncSpinnerGrace);
    ytSpinnerObserver.observe(bar, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["hidden", "aria-hidden"],
    });
  }

  function ytSchedulePlayerIcons(records) {
    if (ytIconTimer) return;
    // Both play/pause morphs update their own SVG paths.
    if (records.every((record) => record.attributeName === "d" &&
      (record.target.parentElement?.classList.contains("ym-sl-phone-transport-icon") ||
       record.target.classList.contains("ym-pb-play-morph")))) return;
    // Repaint in the SAME microtask turn as YTM's DOM change. The old 60ms
    // timeout let YouTube's stock glyph paint for a few frames before ours
    // came back — the flash on play/pause and repeat. Microtasks run before
    // the next paint, so the stock icon never gets a frame to show.
    ytIconTimer = 1;
    queueMicrotask(() => {
      ytIconTimer = 0;
      if (!ytIconObserver) return;
      ytPaintPlayerIcons();
    });
  }

  function ytAttachIconObserver() {
    if (ytIconObserver) return true;
    const bar = ytPlayerBar();
    if (!bar) return false;
    ytInstallIconInteractions(bar);
    ytAttachSpinnerGrace(bar);
    ytIconTimer = 0;
    ytIconObserver = new MutationObserver(ytSchedulePlayerIcons);
    // Scoped to the bar, not <body>: the lyrics repaint every frame, and an
    // observer there would wake this module on every word.
    ytIconObserver.observe(bar, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["aria-pressed", "aria-valuenow", "title", "aria-label", "d"],
    });
    ytPaintPlayerIcons();
    return true;
  }

  let ytIconPoll = 0;
  function ytStartPlayerIcons() {
    if (ytAttachIconObserver()) return;
    // A cold load builds the bar after the content script runs. Poll until it
    // lands, then stop: the bar itself lives for the whole session. One poller
    // only — applyYtPrefs() calls this on every settings change.
    if (ytIconPoll) return;
    let tries = 0;
    ytIconPoll = window.setInterval(() => {
      if (ytAttachIconObserver() || ++tries > 40) {
        window.clearInterval(ytIconPoll);
        ytIconPoll = 0;
      }
    }, 250);
  }

  // The switch's off path. Our parts out and the key cleared, the stock paths
  // the painter left in place paint again — and the observer goes with them, so
  // nothing repaints the set back on.
  function ytStopPlayerIcons() {
    if (ytIconObserver) ytIconObserver.disconnect();
    ytIconObserver = null;
    // The repaint flag is a queued microtask guard, not a timeout id. The
    // queued callback checks ytIconObserver and bails once the switch is off.
    ytIconTimer = 0;
    if (ytIconPoll) {
      window.clearInterval(ytIconPoll);
      ytIconPoll = 0;
    }
    if (ytSpinnerObserver) ytSpinnerObserver.disconnect();
    ytSpinnerObserver = null;
    if (ytSpinnerTimer) {
      window.clearTimeout(ytSpinnerTimer);
      ytSpinnerTimer = 0;
    }
    if (ytPlayReconcileTimer) {
      window.clearTimeout(ytPlayReconcileTimer);
      ytPlayReconcileTimer = 0;
    }
    ytSpinnerWasVisible = false;
    const bar = ytPlayerBar();
    if (bar) delete bar.dataset.ymSpinnerHold;
    if (!bar) return;
    for (const svg of bar.querySelectorAll("svg[data-ym-icon]")) ytUnpaintIcon(svg);
    // YTM can rebuild an SVG between our marker and the switch. Sweep the
    // overlay and wrapper markers too, so turning custom icons off never
    // leaves a bare numeral span behind.
    for (const badge of bar.querySelectorAll(".ym-pb-repeat-badge")) badge.remove();
    for (const layer of bar.querySelectorAll(".ym-pb-icon")) {
      layer.classList.remove("ym-pb-icon", "ym-pb-repeat", "ym-pb-shuffle", "is-looping");
      delete layer.dataset.ymRepeatOne;
      delete layer.dataset.ymRepeatOn;
      delete layer.dataset.ymShuffleOn;
      ytCancelPlayMorph(layer);
    }
  }

  const YT_PLAYER_TIME_SELECTOR = [
    "ytmusic-miniplayer .ytMusicMiniPlayerTimeInfo:not(.ytMusicMiniPlayerLiveTimeInfo)",
    "ytmusic-player-bar:not(#top-player-bar) .time-info",
  ].join(", ");
  const YT_PLAYER_TIME_STRUCTURE = "ytmusic-player-bar:not(#top-player-bar), ytmusic-miniplayer, " + YT_PLAYER_TIME_SELECTOR;
  const YT_CLOCK_TEXT = /^([−-]?(?:\d+:)?\d+:\d{2})(\s*(?:\/\s*(?:\d+:)?\d+:\d{2})?)$/;
  let ytPlayerTimeWatcher = null;
  let ytPlayerTime = null;

  function ytPlayerTimeSeconds(clock) {
    const negative = clock.startsWith("-") || clock.startsWith("−");
    const seconds = clock.replace(/^[−-]/, "").split(":")
      .reduce((total, part) => total * 60 + Number(part), 0);
    return negative ? -seconds : seconds;
  }

  function ytRemovePlayerTimeDisplay(state) {
    addonNumericLabels?.clearNumericLabel(state.elapsed);
    state.display.remove();
    state.label.classList.remove("ym-yt-animated-time");
    state.seconds = null;
    state.clock = null;
  }

  function ytSyncPlayerTime(state) {
    const { label, display, elapsed, duration } = state;
    // YouTube owns the time text and can replace it during a render.
    const text = Array.from(label.childNodes, (node) => node === display ? "" : node.textContent).join("").trim();
    const match = label.matches(YT_PLAYER_TIME_SELECTOR) && YT_CLOCK_TEXT.exec(text);
    if (!match) {
      ytRemovePlayerTimeDisplay(state);
      return;
    }
    if (display.parentNode !== label) label.appendChild(display);
    label.classList.add("ym-yt-animated-time");
    const [, clock, tail] = match;
    const seconds = ytPlayerTimeSeconds(clock);
    const previous = state.seconds;
    const sameTrackLength = duration.textContent === tail;
    const difference = previous === null ? 0 : Math.abs(seconds - previous);
    const motion = sameTrackLength && difference > 0 ? (difference === 1 ? "tick" : "live") : undefined;
    if (clock !== state.clock || !sameTrackLength) {
      setAddonNumericLabel(elapsed, clock, motion, seconds < previous);
      if (!sameTrackLength) duration.textContent = tail;
      state.seconds = seconds;
      state.clock = clock;
    }
  }

  function ytDetachPlayerTime() {
    if (!ytPlayerTime) return;
    ytPlayerTime.observer.disconnect();
    ytRemovePlayerTimeDisplay(ytPlayerTime);
    ytPlayerTime = null;
  }

  function ytAttachPlayerTime() {
    const labels = $$(YT_PLAYER_TIME_SELECTOR);
    const label = labels.find((node) => node.getClientRects().length) || labels[0];
    if (label === ytPlayerTime?.label) return;
    ytDetachPlayerTime();
    if (!label) return;
    const elapsed = h("span");
    const duration = h("span");
    const display = h("span", { class: "ym-yt-time-display", "aria-hidden": "true" }, elapsed, duration);
    const state = { label, display, elapsed, duration, seconds: null, clock: null, observer: null };
    state.observer = new MutationObserver((records) => {
      if (records.some(({ target }) => !display.contains(target))) ytSyncPlayerTime(state);
    });
    ytPlayerTime = state;
    ytSyncPlayerTime(state);
    state.observer.observe(label, { childList: true, subtree: true, characterData: true });
  }

  function ytStartPlayerTime() {
    if (ytPlayerTimeWatcher) return;
    prepareAddonNumericLabels();
    ytAttachPlayerTime();
    ytPlayerTimeWatcher = new MutationObserver((records) => {
      const label = ytPlayerTime?.label;
      const replaced = label && !label.isConnected;
      const added = records.some(({ target, addedNodes }) => !label?.contains(target) &&
        Array.from(addedNodes).some((node) => node.nodeType === 1 &&
          (node.matches(YT_PLAYER_TIME_STRUCTURE) || node.querySelector(YT_PLAYER_TIME_STRUCTURE))));
      if (replaced || added) ytAttachPlayerTime();
    });
    ytPlayerTimeWatcher.observe(document.body, { childList: true, subtree: true });
  }

  function ytStopPlayerTime() {
    ytPlayerTimeWatcher?.disconnect();
    ytPlayerTimeWatcher = null;
    ytDetachPlayerTime();
  }

  /* ---- player bar: a progress line that moves like time -------------------
     YouTube steps the seek slider in whole seconds, so the played line and the
     dot at its end jump a second at a time — the snap hit in fullscreen on a
     word-by-word track, on. While the switch is on, one animation
     frame follows the media element instead: the line is the bar's own scaleX,
     the dot is the knob slid by a transform, and neither costs a layout.

     Only the PAINT is ours. The slider's value, its ARIA readout and its hit
     area stay YouTube's, and a drag belongs to the pointer: while it is down the
     dot follows the slider's own value, which is what YouTube is drawing too. */
  let ytProgressRaf = 0;
  let ytProgressParts = null;
  let ytProgressWidth = 0;
  let ytProgressPct = -1;
  let ytProgressResize = null;

  function ytProgressLookup() {
    const slider = document.querySelector("ytmusic-player-bar #progress-bar");
    const primary = slider && slider.querySelector("#primaryProgress");
    const knob = slider && slider.querySelector("#sliderKnob");
    if (primary && knob && slider.getClientRects().length) return { slider, primary, knob };
    return ytMiniProgressLookup();
  }

  // The 2026 bar's slider. It is one plain range input: no knob and no primary
  // node to translate, and its line is an inline gradient YouTube rewrites on
  // whole seconds. Only a VISIBLE one counts — YTM can leave a hidden old
  // player bar, or a second mini bar, in the document.
  function ytMiniProgressLookup() {
    const sliders = Array.from(document.querySelectorAll("input.ytMusicMiniPlayerProgressBar"));
    const slider = sliders.find((el) => el.getClientRects().length) || sliders[0];
    if (!slider) return null;
    return {
      slider,
      mini: true,
      host: slider.closest(".ytMusicMiniPlayerProgressBarWrapper") || slider.parentElement,
    };
  }

  // The new bar's line is painted by a class rule (styles.css) from this
  // custom property: set it on the wrapper so YouTube rewriting the input's own
  // inline gradient cannot take the value with it. A drag is the pointer's
  // value; otherwise the media element is the clock.
  function ytMiniProgressStep(parts) {
    const slider = parts.slider;
    let pct;
    if (slider.matches(":active")) {
      const max = Number(slider.max);
      if (!(max > 0)) return;
      pct = Number(slider.value) / max;
    } else {
      const video = ytProgressMedia();
      if (!video) return;
      const duration = video.duration;
      if (!Number.isFinite(duration) || duration <= 0) return;
      pct = video.currentTime / duration;
    }
    pct = Math.min(1, Math.max(0, pct));
    if (pct === ytProgressPct) return;
    ytProgressPct = pct;
    if (parts.host) parts.host.style.setProperty("--ym-mini-progress", (pct * 100).toFixed(3) + "%");
  }

  function ytProgressMedia() {
    return document.querySelector("ytmusic-player video, #movie_player video, video");
  }

  // The dot is centred on the line's end (YTM gives the knob a -16px margin),
  // so sliding it by `pct * width` puts its centre exactly on the bar's edge.
  function ytProgressPaint(parts, pct) {
    parts.primary.style.transform = "scaleX(" + pct.toFixed(6) + ")";
    parts.knob.style.transform = "translateX(" + (pct * ytProgressWidth).toFixed(2) + "px)";
  }

  function ytProgressStep() {
    // The bar outlives every page in YTM, but a fullscreen transition can rebuild
    // the slider under us — re-resolve whenever the node we hold is gone.
    if (!ytProgressParts || !ytProgressParts.slider.isConnected) {
      ytProgressParts = ytProgressLookup();
      ytProgressWidth = 0;
      ytProgressPct = -1;
      if (ytProgressParts && ytProgressResize) {
        // Only the old slider is measured; a range input is not resized by the
        // line moving inside it.
        if (ytProgressParts.mini) ytProgressResize.disconnect();
        else ytProgressResize.observe(ytProgressParts.slider);
      }
    }
    const parts = ytProgressParts;
    if (!parts) return;
    // The new bar has no width to measure and no nodes to transform: its line
    // is a gradient, repainted from a custom property.
    if (parts.mini) { ytMiniProgressStep(parts); return; }
    if (!ytProgressWidth) ytProgressWidth = parts.slider.getBoundingClientRect().width;
    if (!(ytProgressWidth > 0)) return;
    if (parts.slider.dragging) {
      const max = Number(parts.slider.max);
      if (!(max > 0)) return;
      const pct = Math.min(1, Math.max(0, Number(parts.slider.value) / max));
      if (pct === ytProgressPct) return;
      ytProgressPct = pct;
      ytProgressPaint(parts, pct);
      return;
    }
    const video = ytProgressMedia();
    if (!video) return;
    const duration = video.duration;
    if (!Number.isFinite(duration) || duration <= 0) return;
    const pct = Math.min(1, Math.max(0, video.currentTime / duration));
    if (pct === ytProgressPct) return;
    ytProgressPct = pct;
    ytProgressPaint(parts, pct);
  }

  function ytProgressFrame() {
    ytProgressRaf = window.requestAnimationFrame(ytProgressFrame);
    ytProgressStep();
  }

  function ytStartSmoothProgress() {
    if (ytProgressRaf) return;
    if (!ytProgressResize && typeof ResizeObserver === "function") {
      // A resize — the window, a fullscreen pass, a theme that changes the bar's
      // width — invalidates the width the dot is slid by. One observer clears it
      // and the next frame re-measures, so no frame reads layout while painting.
      ytProgressResize = new ResizeObserver(() => {
        ytProgressWidth = 0;
        ytProgressPct = -1;
      });
    }
    if (ytProgressParts && ytProgressResize && !ytProgressParts.mini) ytProgressResize.observe(ytProgressParts.slider);
    // One immediate paint: the class hands the dot over on this very tick, and it
    // should not sit at the start of the bar waiting for a frame.
    ytProgressPct = -1;
    ytProgressStep();
    ytProgressRaf = window.requestAnimationFrame(ytProgressFrame);
  }

  function ytStopSmoothProgress() {
    if (ytProgressRaf) window.cancelAnimationFrame(ytProgressRaf);
    ytProgressRaf = 0;
    if (ytProgressResize) {
      ytProgressResize.disconnect();
      ytProgressResize = null;
    }
    const parts = ytProgressParts;
    ytProgressParts = null;
    ytProgressWidth = 0;
    ytProgressPct = -1;
    // The new bar is painted by a class rule, and the class is already off: drop
    // the frame value so a re-enable starts from a clean slate.
    if (parts && parts.mini) {
      if (parts.host) parts.host.style.removeProperty("--ym-mini-progress");
      return;
    }
    if (!parts || !parts.slider.isConnected) return;
    // Hand both pieces back where the playhead actually is: the line's transform
    // is ours now, and leaving it would freeze it a fraction of a second ahead of
    // YouTube's next whole-second value.
    parts.knob.style.transform = "";
    const video = ytProgressMedia();
    if (video && Number.isFinite(video.duration) && video.duration > 0) {
      const pct = Math.min(1, Math.max(0, video.currentTime / video.duration));
      parts.primary.style.transform = "scaleX(" + pct.toFixed(6) + ")";
    }
  }

  /* ===== YouTube page =====================================
     Settings for YouTube Music ITSELF — not for the lyrics, and deliberately NOT
     part of an add-on. They get their own rail page and their own storage key so
     they keep working with every add-on uninstalled, Aurora Lyrics included.

     Both are applied to <html>: YTM rebuilds the inside of ytmusic-app
     constantly, but the root survives, so neither can be dropped by a re-render.
     applyYtPrefs() is idempotent, so boot and every change can just call it. */
  const YT_PREFS_KEY = "ytmod_youtube_prefs";
  const YT_FONT_CLASS = "ym-yt-font";
  const YT_COMPACT_CLASS = "ym-yt-compact";
  const YT_VOLUME_CLASS = "ym-yt-volume";
  // Home levers. Classes on <html> for the same reason as the
  // rest: YouTube rebuilds the browse page constantly, the root never goes away,
  // and a switch that is off costs no rules at all.
  const YT_NOCHIPS_CLASS = "ym-yt-nochips";
  const YT_TIGHT_CLASS = "ym-yt-tight-home";
  const YT_NOCAPTIONS_CLASS = "ym-yt-no-captions";
  const YT_WIDE_CLASS = "ym-yt-wide-shelves";
  const YT_SMALLTITLES_CLASS = "ym-yt-small-titles";
  const YT_LIBEMPTY_CLASS = "ym-yt-lib-noempty";
  const YT_LIBBIG_CLASS = "ym-yt-lib-big";
  const YT_LIBWIDE_CLASS = "ym-yt-lib-wide";
  // Explore. No route class exists for this page — <html> only
  // gets one for the Library — so these are scoped in CSS by the components
  // only Explore renders (:has() on the shortcut grid / the genre carousel),
  // and the switches are simply inert elsewhere.
  const YT_EXPLOREWIDE_CLASS = "ym-yt-explore-wide";
  const YT_EXPLOREMOODS_CLASS = "ym-yt-explore-moods";
  const YT_EXPLORENOSHORTCUTS_CLASS = "ym-yt-explore-noshortcuts";
  // Song view: the column beside the cover art. Both are
  // layout-only, so they are classes like the rest and cost nothing when off.
  const YT_SONGWIDE_CLASS = "ym-yt-song-wide";
  const YT_SONGTABS_CLASS = "ym-yt-song-tabs";
  // Song view layouts. One class per NON-default layout; the
  // default is the absence of a class, so it contributes no rules at all.
  const YT_SONGLAYOUT_PREFIX = "ym-yt-song-layout-";
  const SONG_LAYOUTS = [
    { id: "default", label: "Default", hint: "Cover left · lyrics right" },
    { id: "split", label: "Lyrics left", hint: "Lyrics left · cover right" },
    { id: "lyrics", label: "Lyrics only", hint: "No cover, full-width lyrics" },
    { id: "art", label: "Cover art only", hint: "The lyrics column is hidden" },
  ];
  // Anything stored before this lever existed, or a value from a build that
  // shipped a different set, lands on the default rather than on no layout.
  const songLayoutNormalized = (value) =>
    SONG_LAYOUTS.some((layout) => layout.id === value) ? value : "default";
  // Player-bar and chrome levers, carried over from the retired Aurora theme
  //. Same contract as the rest of this page: a class on <html>
  // and a switch that is off contributes no rules at all.
  const YT_DARKBAR_CLASS = "ym-yt-dark-bar";
  // The custom glyph set is a switch now. Off, the painter is
  // stopped and the player bar keeps YouTube's own icons AND its own spacing.
  const YT_CUSTOMICONS_CLASS = "ym-yt-custom-icons";
  const YT_DOCK_CLASS = "ym-yt-dock";
  const YT_GLASSCHROME_CLASS = "ym-yt-glass-chrome";
  const YT_NODIVIDERS_CLASS = "ym-yt-no-dividers";
  // The class only hands the seek knob over to the progress painter below; the
  // animation itself is the rAF loop that runs while the switch is on.
  const YT_SMOOTHPROGRESS_CLASS = "ym-yt-smooth-progress";
  // The 2026 mini-player bar is the only surface that fills play/pause with a
  // tonal circle; this class takes that surface away while the switch is off.
  const YT_FLATPLAY_CLASS = "ym-yt-flat-play";
  const YT_SCALE_MIN = 0.85;
  const YT_SCALE_MAX = 1.2;
  // The Apple Music look is the shipped default, so every switch it owns is ON
  // and the two that are a matter of taste are off: the glass top bar and side
  // nav, and the transparent album-art chrome that goes with it. Type sits at
  // 120% — the stock size read small next to the wider column.
  // The home/library/explore levers stay off: those pages are YouTube's own.
  const DEFAULT_YT_PREFS = {
    font: true,
    scale: 1.2,
    compact: true,
    volume: true,
    noChips: false,
    tightHome: false,
    noCaptions: false,
    wideShelves: false,
    smallTitles: false,
    libHideEmpty: false,
    libBig: false,
    libWide: false,
    exploreWide: false,
    exploreMoods: false,
    exploreNoShortcuts: false,
    // Wider column on by default too: the lyrics get a usable measure without
    // anyone finding the lever first.
    songWide: true,
    songTabs: true,
    // Which of the four player-page layouts is drawn. A string, not a switch,
    // so loadYtPrefs() normalises it by hand (see the schema pass there).
    songLayout: "default",
    // On by default: this is the look the Aurora theme shipped, and moving it
    // here should not silently hand people the stock chrome back. Every one of them is a switch on the YouTube page.
    darkBar: true,
    // The custom set ships on: it is the look the Apple Music card is for

    customIcons: true,
    // Off: the circle is the one filled transport button on the new bar, and
    // the theme reads cleaner with the play control matching its neighbours.
    playCircle: false,
    dock: true,
    glassChrome: false,
    noDividers: true,
    // On by default: a progress line that moves once a second reads as broken
    // next to everything else on this page.
    smoothProgress: true,
    animatedPlayerTime: true,
  };
  let ytPrefs = Object.assign({}, DEFAULT_YT_PREFS);
  // Profiles saved before hold these values. Kept ONLY to recognise
  // one that never touched a switch: it gets the new defaults, while anything
  // customised is left alone (see loadYtPrefs). Never applied as a value.
  const LEGACY_YT_PREFS = {
    font: false,
    scale: 1,
    compact: false,
    volume: false,
    noChips: false,
    tightHome: false,
    noCaptions: false,
    wideShelves: false,
    smallTitles: false,
    libHideEmpty: false,
    libBig: false,
    libWide: false,
    exploreWide: false,
    exploreMoods: false,
    exploreNoShortcuts: false,
    songWide: true,
    songTabs: false,
    songLayout: "default",
    darkBar: true,
    customIcons: true,
    dock: true,
    glassChrome: true,
    noDividers: true,
  };
  const YT_DEFAULTS_REV_KEY = "ytmod_youtube_defaults_rev";
  const YT_DEFAULTS_REV = 1;
  const matchesLegacyYtPrefs = (saved) =>
    Object.keys(LEGACY_YT_PREFS).every((key) => saved[key] === LEGACY_YT_PREFS[key]);

  const clampYtScale = (value) => {
    const n = Number(value);
    if (!Number.isFinite(n)) return DEFAULT_YT_PREFS.scale;
    return Math.round(Math.min(YT_SCALE_MAX, Math.max(YT_SCALE_MIN, n)) * 100) / 100;
  };

  // YTM's own root size, captured BEFORE the first time we overwrite it. Our
  // surfaces (the add-ons panel, the lyrics panel) are pinned to it in CSS, so
  // they keep the size they inherit today and never inflate with this setting.
  // Captured rather than hard-coded at 10px: if YouTube ever changes its base,
  // the pin follows instead of drifting.
  let ytRootBase = 0;
  // Last compact state actually painted, so the resize nudge below only fires
  // on a real flip instead of on every boot and every slider tick.
  let ytCompactApplied = null;
  // Same idea for the wider lyrics column: flipping it changes the player
  // page's split, which YouTube only re-fits on a resize.
  let ytSongWideApplied = null;
  // Same, for the layout: every layout is a different split, so flipping one
  // needs the same refit the wider column does.
  let ytSongLayoutApplied = null;

  function applyYtPrefs() {
    const root = document.documentElement;
    if (!ytRootBase) {
      ytRootBase = parseFloat(getComputedStyle(root).fontSize) || 10;
      root.style.setProperty("--ym-yt-root-fs", ytRootBase + "px");
    }
    root.classList.toggle(YT_FONT_CLASS, ytPrefs.font === true);
    const compact = ytPrefs.compact === true;
    root.classList.toggle(YT_COMPACT_CLASS, compact);
    root.classList.toggle(YT_VOLUME_CLASS, ytPrefs.volume === true);
    root.classList.toggle(YT_NOCHIPS_CLASS, ytPrefs.noChips === true);
    root.classList.toggle(YT_TIGHT_CLASS, ytPrefs.tightHome === true);
    root.classList.toggle(YT_NOCAPTIONS_CLASS, ytPrefs.noCaptions === true);
    root.classList.toggle(YT_WIDE_CLASS, ytPrefs.wideShelves === true);
    root.classList.toggle(YT_SMALLTITLES_CLASS, ytPrefs.smallTitles === true);
    root.classList.toggle(YT_LIBEMPTY_CLASS, ytPrefs.libHideEmpty === true);
    root.classList.toggle(YT_LIBBIG_CLASS, ytPrefs.libBig === true);
    root.classList.toggle(YT_LIBWIDE_CLASS, ytPrefs.libWide === true);
    root.classList.toggle(YT_EXPLOREWIDE_CLASS, ytPrefs.exploreWide === true);
    root.classList.toggle(YT_EXPLOREMOODS_CLASS, ytPrefs.exploreMoods === true);
    root.classList.toggle(YT_EXPLORENOSHORTCUTS_CLASS, ytPrefs.exploreNoShortcuts === true);
    const songWide = ytPrefs.songWide === true;
    root.classList.toggle(YT_SONGWIDE_CLASS, songWide);
    root.classList.toggle(YT_SONGTABS_CLASS, ytPrefs.songTabs === true);
    const songLayout = songLayoutNormalized(ytPrefs.songLayout);
    for (const layout of SONG_LAYOUTS) {
      root.classList.toggle(
        YT_SONGLAYOUT_PREFIX + layout.id,
        layout.id === songLayout && layout.id !== "default"
      );
    }
    root.classList.toggle(YT_DARKBAR_CLASS, ytPrefs.darkBar === true);
    const customIcons = ytPrefs.customIcons === true;
    root.classList.toggle(YT_CUSTOMICONS_CLASS, customIcons);
    if (customIcons) ytStartPlayerIcons();
    else ytStopPlayerIcons();
    root.classList.toggle(YT_FLATPLAY_CLASS, ytPrefs.playCircle !== true);
    root.classList.toggle(YT_DOCK_CLASS, ytPrefs.dock === true);
    root.classList.toggle(YT_GLASSCHROME_CLASS, ytPrefs.glassChrome === true);
    root.classList.toggle(YT_NODIVIDERS_CLASS, ytPrefs.noDividers === true);
    const smoothProgress = ytPrefs.smoothProgress === true;
    root.classList.toggle(YT_SMOOTHPROGRESS_CLASS, smoothProgress);
    if (smoothProgress) ytStartSmoothProgress();
    else ytStopSmoothProgress();
    if (ytPrefs.animatedPlayerTime) ytStartPlayerTime();
    else ytStopPlayerTime();
    // The capsule needs the selected tab's box the moment the lever turns on,
    // not at the next tab switch. One frame, because the class has to paint
    // before anything can be measured.
    const measureSong = () => songTabGeometry();
    if (window.requestAnimationFrame) window.requestAnimationFrame(measureSong);
    else window.setTimeout(measureSong, 0);
    // A wider column is a different player-page split, and YouTube sizes the
    // video (and re-centres the cover) from that split only when a resize tells
    // it to. First paint counts too, not just a flip: the class can be on long
    // before the player page mounts. Two follow-ups catch the lazy tracker that
    // lands after the frame.
    if (ytSongWideApplied !== songWide || ytSongLayoutApplied !== songLayout) {
      const refit = () => window.dispatchEvent(new Event("resize"));
      if (window.requestAnimationFrame) window.requestAnimationFrame(refit);
      else window.setTimeout(refit, 0);
      window.setTimeout(refit, 180);
      window.setTimeout(refit, 420);
    }
    ytSongWideApplied = songWide;
    ytSongLayoutApplied = songLayout;
    // Turning the filter on has to mark the cards that are ALREADY on screen;
    // the watcher below only sees what renders after it is armed.
    if (ytPrefs.libHideEmpty) ytTagEmptyPlaylists();
    // YTM measures its player page once in JS and stores the height inline, so
    // a CSS-only change to the bars would leave that page sized for the old
    // chrome. A resize is the event it already listens for.
    if (ytCompactApplied !== null && ytCompactApplied !== compact) {
      const nudge = () => window.dispatchEvent(new Event("resize"));
      if (window.requestAnimationFrame) window.requestAnimationFrame(nudge);
      else window.setTimeout(nudge, 0);
    }
    ytCompactApplied = compact;
    // The Spicy Lyrics sheet also registers the @font-face, so it has to be in
    // the document even if the panel was never opened this session.
    if (ytPrefs.font) ensurePanelFont();
    // Two levers, because YouTube's type is split: the rem rules follow this
    // root (inline, or YTM's `html { font-size: 10px }` would win), while the
    // px majority is rewritten in the CSSOM below. At 100% the property is
    // removed rather than written back, so the page is exactly as YTM shipped it.
    if (Math.abs(ytPrefs.scale - 1) > 0.001) {
      root.style.fontSize = (ytRootBase * ytPrefs.scale).toFixed(2) + "px";
    } else {
      root.style.removeProperty("font-size");
    }
    // rem rules follow the root above; the px majority follows this one.
    if (Math.abs(ytPrefs.scale - 1) > 0.001) {
      ytCollectScaleTargets();
      ytApplyScale();
      ytWatchSheets();
    } else if (ytScaleTargets) {
      ytApplyScale();
    }
  }

  /* ---- the px half of the interface scale --------------------------------
     YouTube Music authors almost all of its type in fixed px (16px guide
     entries, 14px row titles, 12px bylines), so scaling the rem root alone
     left the app looking untouched. The px declarations are rewritten in the
     LIVE CSSOM instead:
     every font-size, plus every custom property whose name mentions font-size
     (YTM sizes whole component families from tokens such as
     --ytmusic-responsive-font-size), gets multiplied. The normal cascade —
     inheritance included — does the rest, and nothing is hard-coded, so a
     component YouTube ships next month is covered for free.

     Originals are captured ONCE and always multiplied from that snapshot, so
     dragging the slider can never compound the scale. At 100% every touched
     declaration is written back and the page is YouTube's again. */
  let ytScaleTargets = null;
  const ytScaleSheets = new WeakSet();
  let ytScaleObserver = null;
  let ytScalePassTimer = 0;

  function ytSheetIsOurs(sheet) {
    const node = sheet.ownerNode;
    // Content-script CSS is not listed in document.styleSheets at all, and
    // adopted stylesheets belong to the page. No owner node = not ours to touch.
    if (!node) return true;
    if (node.getAttribute && node.getAttribute("data-ym-owned")) return true;
    if (/^ym-/.test(String(node.id || ""))) return true;
    return /^(chrome|moz|safari-web)-extension:/.test(String(node.href || ""));
  }

  function ytHarvestRules(rules) {
    for (const rule of rules) {
      // Grouping rules (@media, @supports) carry no declarations of their own.
      if (!rule.style) {
        if (rule.cssRules && rule.cssRules.length) ytHarvestRules(rule.cssRules);
        continue;
      }
      // Aurora's own UI keeps its type whichever sheet it lands in.
      if (rule.selectorText && rule.selectorText.indexOf("ym-") !== -1) continue;
      const style = rule.style;
      const size = String(style.getPropertyValue("font-size") || "").trim();
      if (/^\d+(\.\d+)?px$/.test(size) && parseFloat(size) > 0) {
        ytScaleTargets.push({
          style,
          prop: "font-size",
          px: parseFloat(size),
          priority: style.getPropertyPriority("font-size"),
        });
      }
      for (const prop of style) {
        if (!prop.startsWith("--") || prop.toLowerCase().indexOf("font-size") === -1) continue;
        const value = String(style.getPropertyValue(prop) || "").trim();
        if (!/^\d+(\.\d+)?px$/.test(value)) continue;
        ytScaleTargets.push({
          style,
          prop,
          px: parseFloat(value),
          priority: style.getPropertyPriority(prop),
        });
      }
    }
  }

  function ytCollectScaleTargets() {
    if (!ytScaleTargets) ytScaleTargets = [];
    for (const sheet of Array.from(document.styleSheets)) {
      if (ytScaleSheets.has(sheet)) continue;
      if (ytSheetIsOurs(sheet)) { ytScaleSheets.add(sheet); continue; }
      let rules = null;
      // Throws for cross-origin sheets, and a freshly added <link> is listed
      // before its CSS is parsed. Neither is marked as done: a later pass can
      // still find rules in the second case.
      try { rules = sheet.cssRules; } catch (_) { continue; }
      if (!rules || !rules.length) continue;
      ytScaleSheets.add(sheet);
      try { ytHarvestRules(rules); } catch (_) {}
    }
  }

  function ytApplyScale() {
    if (!ytScaleTargets || !ytScaleTargets.length) return;
    const scale = ytPrefs.scale;
    for (const target of ytScaleTargets) {
      try {
        // Priority is passed through: setProperty() without it would silently
        // drop an !important and change which rule wins.
        target.style.setProperty(target.prop, (target.px * scale).toFixed(2) + "px", target.priority);
      } catch (_) {}
    }
  }

  // YTM lazy-loads stylesheet chunks as you navigate. Without this, a page
  // reached after boot keeps its stock type while everything else scales.
  function ytWatchSheets() {
    if (ytScaleObserver || !document.head || !window.MutationObserver) return;
    const pass = () => {
      if (ytPrefs.scale === 1) return;
      ytCollectScaleTargets();
      ytApplyScale();
    };
    ytScaleObserver = new MutationObserver(() => {
      pass();
      // A <link> shows up in the DOM before its rules do, and the load itself
      // fires no mutation; one delayed look picks the sheet up once it parses.
      if (ytScalePassTimer) clearTimeout(ytScalePassTimer);
      ytScalePassTimer = window.setTimeout(() => {
        ytScalePassTimer = 0;
        pass();
      }, 1500);
    });
    ytScaleObserver.observe(document.head, { childList: true });
  }

  async function loadYtPrefs() {
    const saved = await safeStorageGet(YT_PREFS_KEY, null);
    const defaultsRev = Number(await safeStorageGet(YT_DEFAULTS_REV_KEY, 0)) || 0;
    if (saved && typeof saved === "object" && !Array.isArray(saved)) {
      // Read through the schema instead of naming the keys. The first three
      // home switches were added to the page and to applyYtPrefs() but not
      // here, so they painted the page and then came back Off on the next
      // load; a schema pass cannot drift again.
      const next = Object.assign({}, DEFAULT_YT_PREFS);
      for (const key of Object.keys(DEFAULT_YT_PREFS)) {
        if (key === "scale") next.scale = clampYtScale(saved.scale);
        else if (key === "songLayout") next.songLayout = songLayoutNormalized(saved.songLayout);
        else if (typeof saved[key] === "boolean") next[key] = saved[key];
      }
      ytPrefs = next;
      // The shipped look changed on (every Apple Music switch on,
      // glass chrome off, type at 120%). A profile still holding the old set
      // exactly never chose any of it, so it moves to the new defaults; one
      // customised switch keeps the whole set it was using. Runs once.
      if (defaultsRev < YT_DEFAULTS_REV && matchesLegacyYtPrefs(saved)) {
        ytPrefs = Object.assign({}, DEFAULT_YT_PREFS);
      }
    } else {
      // One-time migration from the build where this switch lived in Aurora
      // Lyrics' own settings. Without it, updating would quietly switch the font
      // back off under anyone who had already turned it on.
      const store = await getExtensionSettingsStore();
      const legacy = store["ytmod-spicy-lyrics"];
      if (legacy && legacy.youtubeFont === true) {
        ytPrefs = Object.assign({}, DEFAULT_YT_PREFS, { font: true });
      }
    }
    if (defaultsRev < YT_DEFAULTS_REV) {
      await safeStorageSet({ [YT_DEFAULTS_REV_KEY]: YT_DEFAULTS_REV });
    }
    applyYtPrefs();
    // Armed once at boot; it stays idle unless the Library filter is on.
    ytWatchEmptyPlaylists();
  }

  // Dragging the size slider fires an input event per pixel; without this every
  // one of them was a storage write.
  let ytSaveTimer = 0;
  function saveYtPrefs() {
    clearTimeout(ytSaveTimer);
    ytSaveTimer = window.setTimeout(() => {
      // Same schema pass as the loader, for the same reason.
      const out = {};
      for (const key of Object.keys(DEFAULT_YT_PREFS)) out[key] = ytPrefs[key];
      chrome.storage.local.set({ [YT_PREFS_KEY]: out });
    }, 200);
  }

  // One row of the YouTube page, built from the same classes as an add-on's
  // settings rows so both surfaces read as one panel — same switch, same slider,
  // same hover and focus treatment.
  function ytRow(key, label, input, valueEl) {
    return h("div", { class: "ym-detail-setting-row", "data-key": key },
      h("div", { class: "ym-detail-setting-label", text: label }),
      h("div", { class: "ym-detail-setting-control" }, input, valueEl)
    );
  }

  // A switch row for the YouTube page: one label, one switch, one On/Off readout.
  function ytToggleRow(key, label, value, onChange) {
    const input = h("input", {
      class: "ym-detail-setting-input",
      type: "checkbox",
      "aria-label": label,
    });
    input.checked = value === true;
    const out = h("output", {
      class: "ym-detail-setting-value",
      text: input.checked ? "On" : "Off",
    });
    input.addEventListener("change", () => {
      out.textContent = input.checked ? "On" : "Off";
      onChange(input.checked);
    });
    return ytRow(key, label, input, out);
  }

  /* ---- the YouTube page: a picker, then one panel per part of the site ----
     . The page used to be one long column of settings. It is now
     two levels: a tile per part of YouTube Music, then that part's switches.
     Five Home levers plus Playlist view was going to be a wall, and a tile per
     part reads as a map of the site rather than a list of settings.

     Both views live inside .ym-yt-views and are SWAPPED, not re-rendered by the
     marketplace — and the outgoing view plays its own exit (fade + travel +
     blur) before it is replaced, so going back is a motion, not a cut. */
  // Which panel is open; null = the picker. Module-level so a QUIET re-render
  // (install / uninstall while the panel is open) keeps the user where they are.
  /* ---- Library cards: which ones are empty -------------------------------
     YouTube prints "0 tracks" in the subtitle of an empty playlist and nothing
     in the element itself, so CSS cannot filter them — the class has to be
     spent from script. Only the subtitle is read, and only while the switch is
     on, so the cost is one text scan per browse re-render.

     LIMIT: the match is the English string. A localized YouTube would print
     "0 Titel" and nothing would be hidden — the rest of this panel is English
     too, so the switch simply does nothing there rather than hiding the wrong
     cards. */
  const ytEmptyRe = /(^|[\s\u2022·])0\s+(tracks?|songs?|episodes?)\b/i;
  let ytEmptyObserver = null;
  let ytEmptyTimer = 0;

  function ytTagEmptyPlaylists() {
    if (!ytPrefs.libHideEmpty) return;
    const cards = document.querySelectorAll("ytmusic-grid-renderer ytmusic-two-row-item-renderer");
    for (const card of cards) {
      const sub = card.querySelector(".subtitle");
      const empty = !!(sub && ytEmptyRe.test(sub.textContent || ""));
      if (card.classList.contains("ym-yt-empty") !== empty) card.classList.toggle("ym-yt-empty", empty);
    }
  }

  function ytWatchEmptyPlaylists() {
    if (ytEmptyObserver || !window.MutationObserver) return;
    ytEmptyObserver = new MutationObserver(() => {
      if (!ytPrefs.libHideEmpty) return;
      clearTimeout(ytEmptyTimer);
      ytEmptyTimer = window.setTimeout(ytTagEmptyPlaylists, 150);
    });
    ytEmptyObserver.observe(document.body, { childList: true, subtree: true });
  }

  let ytSection = null;
  // Mounted while a panel is open. The global Escape handler uses it to step
  // back one level instead of closing the whole panel.
  let ytBackToPicker = null;

  const YT_SECTIONS = [
    {
      id: "home",
      name: "Home screen",
      desc: "Chips, spacing, shelf titles, card captions.",
      art: "home",
      title: "Home screen",
      blurb: "Chips, spacing, shelf titles and card captions. The browse pages only — your library and the player are untouched.",
      active: () => ["noChips", "tightHome", "noCaptions", "wideShelves", "smallTitles"]
        .filter((k) => ytPrefs[k] === true).length,
      panels: () => [ytHomePanel()],
    },
    {
      id: "library",
      name: "Library",
      desc: "Empty playlists, card size.",
      art: "library",
      title: "Library",
      blurb: "Your saved music grid — what it shows, how big the cards are, and how much of the window they use. Only the Library page.",
      active: () => (ytPrefs.libHideEmpty ? 1 : 0) + (ytPrefs.libBig ? 1 : 0) +
        (ytPrefs.libWide ? 1 : 0),
      panels: () => [ytLibraryPanel()],
    },
    {
      id: "explore",
      name: "Explore",
      desc: "Shortcut tiles, the genre wall.",
      art: "explore",
      title: "Explore",
      blurb: "The four shortcut tiles at the top of Explore and the Moods & genres row under them. Only that page.",
      // The width lever only counts while the tiles it widens are on screen.
      active: () => (ytPrefs.exploreWide && !ytPrefs.exploreNoShortcuts ? 1 : 0) +
        (ytPrefs.exploreMoods ? 1 : 0) + (ytPrefs.exploreNoShortcuts ? 1 : 0),
      panels: () => [ytExplorePanel()],
    },
    {
      // Type and text size are the two settings that change EVERY page, so they
      // get their own tile rather than sitting under one page's name. It is the
      // tile that collects the next site-wide lever too.
      id: "global",
      name: "Global",
      desc: "The player bar's line, the hairlines.",
      art: "global",
      title: "Global",
      blurb: "The player bar's progress line, and the divider lines that separate one region from the next. Both apply on every page. The lyrics column, the type and the rest of the chrome live on the Apple Music theme.",
      active: () => (ytPrefs.smoothProgress ? 1 : 0) + (ytPrefs.noDividers ? 1 : 0),
      panels: () => [ytChromePanel()],
    },
  ];

  // A settings block. A block's heading is OPTIONAL: the section header above
  // already names the section, so a single unnamed block is the normal case and
  // a heading is only what separates two blocks in one section.
  function ytPanel(title, subtitle, cls) {
    const sec = h("section", { class: "ym-detail-settings ym-mk-settings" + (cls ? " " + cls : "") });
    if (title) {
      const head = h("div", { class: "ym-detail-settings-head" });
      head.appendChild(h("div", { class: "ym-detail-settings-titlerow" },
        h("div", { class: "ym-detail-settings-title", text: title })
      ));
      if (subtitle) head.appendChild(h("div", { class: "ym-detail-settings-subtitle", text: subtitle }));
      sec.appendChild(head);
    }
    return sec;
  }

  // The hairlines were the one lever in Global that was not part of the Apple
  // Music look, so they stayed behind when the rest moved to the theme card
  //. The progress line joined them as a second block: it is a
  // player-bar lever that applies on every page, not a page layout of its own.
  function ytChromePanel() {
    const frag = document.createDocumentFragment();

    const bar = ytPanel("Player bar");
    bar.appendChild(ytToggleRow("ytSmoothProgress", "Smooth progress line", ytPrefs.smoothProgress, (on) => {
      ytPrefs.smoothProgress = on;
      applyYtPrefs();
      saveYtPrefs();
    }));
    frag.appendChild(bar);

    const sec = ytPanel("Dividers");
    sec.appendChild(ytToggleRow("ytNoDividers", "Hide divider lines", ytPrefs.noDividers, (on) => {
      ytPrefs.noDividers = on;
      applyYtPrefs();
      saveYtPrefs();
    }));
    frag.appendChild(sec);
    return frag;
  }

  /* The theme's type block. The font, the interface size and the glass chrome
     were Global's rows on the YouTube page; they moved here with the rest of the
     Apple Music look. */
  /* The theme's own switches differ from the YouTube page's in two ways: no
     On/Off readout (the switch already says it, and a theme is a look rather than
     a device with states), and a pair of bulk buttons per section, because
     comparing the whole look on and off should not mean flipping eight switches
     by hand. */
  function appleToggleRow(key, label, value, onChange) {
    const row = ytToggleRow(key, label, value, onChange);
    const out = row.querySelector(".ym-detail-setting-value");
    if (out) out.remove();
    return row;
  }

  function appleBulkRow(sec) {
    const titleRow = sec.querySelector(".ym-detail-settings-titlerow");
    if (!titleRow) return;
    const setAll = (on) => {
      Array.prototype.forEach.call(sec.querySelectorAll('input[type="checkbox"]'), (input) => {
        // A locked row belongs to the new player bar; forcing it would claim a
        // change that the page cannot honour.
        if (input.disabled || input.checked === on) return;
        input.checked = on;
        input.dispatchEvent(new Event("change", { bubbles: true }));
      });
    };
    const bar = h("div", { class: "ym-mk-bulk" });
    const all = h("button", { class: "ym-mk-bulkbtn", type: "button", text: "Activate all" });
    const none = h("button", { class: "ym-mk-bulkbtn", type: "button", text: "Deactivate all" });
    all.addEventListener("click", () => setAll(true));
    none.addEventListener("click", () => setAll(false));
    bar.append(all, none);
    titleRow.appendChild(bar);
  }

  function appleTypePanel() {
    prepareAddonNumericLabels();
    const sec = ytPanel("Type and chrome");

    // ---- interface font
    sec.appendChild(appleToggleRow("ytFont", "Spicy Lyrics font", ytPrefs.font, (on) => {
      ytPrefs.font = on;
      applyYtPrefs();
      saveYtPrefs();
    }));

    // ---- glass top bar and side nav
    sec.appendChild(appleToggleRow("ytGlassChrome", "Glass top bar and side nav", ytPrefs.glassChrome, (on) => {
      ytPrefs.glassChrome = on;
      applyYtPrefs();
      saveYtPrefs();
    }));

    // ---- interface text size
    const scaleInput = h("input", {
      class: "ym-detail-setting-input",
      type: "range",
      min: YT_SCALE_MIN,
      max: YT_SCALE_MAX,
      step: 0.05,
      "aria-label": "Interface text size",
    });
    scaleInput.value = ytPrefs.scale;
    const scaleValue = h("output", {
      class: "ym-detail-setting-value",
      text: Math.round(ytPrefs.scale * 100) + "%",
    });
    // Drives the filled part of the track (the shared range CSS reads --val).
    const syncFill = () => {
      const pct = ((Number(scaleInput.value) - YT_SCALE_MIN) / (YT_SCALE_MAX - YT_SCALE_MIN)) * 100;
      scaleInput.style.setProperty("--val", Math.max(0, Math.min(100, pct)) + "%");
    };
    scaleInput.addEventListener("input", () => {
      const previous = ytPrefs.scale;
      ytPrefs.scale = clampYtScale(scaleInput.value);
      setAddonNumericLabel(scaleValue, Math.round(ytPrefs.scale * 100) + "%", "live", ytPrefs.scale < previous);
      syncFill();
      applyYtPrefs();
      saveYtPrefs();
    });
    syncFill();
    sec.appendChild(ytRow("ytScale", "Interface text size", scaleInput, scaleValue));
    appleBulkRow(sec);
    return sec;
  }

  function ytHomePanel() {
    // The browse pages, not the player: the chip row is the tallest thing above
    // the first shelf and the cards carry two lines of metadata each. Every
    // switch is independent, so this reads as a menu rather than a "mode".
    const sec = ytPanel(null, null, "ym-mk-yt-home");
    sec.appendChild(ytToggleRow("ytNoChips", "Hide the filter chips", ytPrefs.noChips, (on) => {
      ytPrefs.noChips = on;
      applyYtPrefs();
      saveYtPrefs();
    }));
    sec.appendChild(ytToggleRow("ytTightHome", "Tighter home spacing", ytPrefs.tightHome, (on) => {
      ytPrefs.tightHome = on;
      applyYtPrefs();
      saveYtPrefs();
    }));
    sec.appendChild(ytToggleRow("ytNoCaptions", "Artwork-only cards", ytPrefs.noCaptions, (on) => {
      ytPrefs.noCaptions = on;
      applyYtPrefs();
      saveYtPrefs();
    }));
    sec.appendChild(ytToggleRow("ytWideShelves", "Let the shelves use the full width", ytPrefs.wideShelves, (on) => {
      ytPrefs.wideShelves = on;
      applyYtPrefs();
      saveYtPrefs();
    }));
    sec.appendChild(ytToggleRow("ytSmallTitles", "Small shelf titles", ytPrefs.smallTitles, (on) => {
      ytPrefs.smallTitles = on;
      applyYtPrefs();
      saveYtPrefs();
    }));
    return sec;
  }

  function ytLibraryPanel() {
    const sec = ytPanel(null, null);
    sec.appendChild(ytToggleRow("ytLibEmpty", "Hide empty playlists", ytPrefs.libHideEmpty, (on) => {
      ytPrefs.libHideEmpty = on;
      applyYtPrefs();
      ytWatchEmptyPlaylists();
      saveYtPrefs();
    }));
    sec.appendChild(ytToggleRow("ytLibBig", "Larger library cards", ytPrefs.libBig, (on) => {
      ytPrefs.libBig = on;
      applyYtPrefs();
      saveYtPrefs();
    }));
    sec.appendChild(ytToggleRow("ytLibWide", "Let the library use the full width", ytPrefs.libWide, (on) => {
      ytPrefs.libWide = on;
      applyYtPrefs();
      saveYtPrefs();
    }));
    return sec;
  }

  function ytExplorePanel() {
    const sec = ytPanel(null, null);
    const wideRow = ytToggleRow("ytExploreWide", "Full-width shortcut tiles", ytPrefs.exploreWide, (on) => {
      ytPrefs.exploreWide = on;
      applyYtPrefs();
      saveYtPrefs();
    });
    sec.appendChild(wideRow);
    sec.appendChild(ytToggleRow("ytExploreMoods", "Moods & genres as a grid", ytPrefs.exploreMoods, (on) => {
      ytPrefs.exploreMoods = on;
      applyYtPrefs();
      saveYtPrefs();
    }));

    /* The width lever has nothing to widen while the tiles are hidden, so the
       skip switch locks it. Locked, not cleared: the stored value survives, and
       turning the tiles back on restores the width they were at. Runs on build
       too, so reopening the section shows the lock that is really in effect. */
    const syncWideLock = () => {
      const locked = ytPrefs.exploreNoShortcuts === true;
      wideRow.classList.toggle("is-locked", locked);
      wideRow.setAttribute("aria-disabled", locked ? "true" : "false");
      if (locked) wideRow.title = "The shortcut tiles are hidden";
      else wideRow.removeAttribute("title");
      const input = wideRow.querySelector("input");
      if (input) {
        input.disabled = locked;
        input.tabIndex = locked ? -1 : 0;
      }
    };

    sec.appendChild(ytToggleRow("ytExploreNoShortcuts", "Skip the shortcut tiles", ytPrefs.exploreNoShortcuts, (on) => {
      ytPrefs.exploreNoShortcuts = on;
      applyYtPrefs();
      saveYtPrefs();
      syncWideLock();
    }));
    syncWideLock();
    return sec;
  }

  // A switch the current player bar has made irrelevant: dim it the same way as
  // any other locked row instead of letting it look broken, and leave its stored
  // value alone — the old bar still reads it if YouTube rolls back.
  function ytLockRow(row, why) {
    row.classList.add("is-locked");
    row.setAttribute("aria-disabled", "true");
    row.title = why;
    const input = row.querySelector("input");
    if (input) {
      input.disabled = true;
      input.tabIndex = -1;
    }
  }

  function applePlayerPanel() {
    const sec = ytPanel("Player bar and song view");
    // The bar's own look and arrangement. Independent of the compact lever
    // below: one changes the bar's HEIGHT, these change its surface and where
    // its three zones sit.
    sec.appendChild(appleToggleRow("ytDarkBar", "Dark frosted player bar", ytPrefs.darkBar, (on) => {
      ytPrefs.darkBar = on;
      applyYtPrefs();
      saveYtPrefs();
    }));
    // Off restores YouTube's own glyphs and the stock spacing around them, so
    // the bar reads exactly as it did before the theme.
    sec.appendChild(appleToggleRow("ytIcons", "Custom player-bar icons", ytPrefs.customIcons, (on) => {
      ytPrefs.customIcons = on;
      applyYtPrefs();
      saveYtPrefs();
    }));
    sec.appendChild(appleToggleRow("ytAnimatedPlayerTime", "Animated player time", ytPrefs.animatedPlayerTime, (on) => {
      ytPrefs.animatedPlayerTime = on;
      applyYtPrefs();
      saveYtPrefs();
    }));
    // Only the 2026 bar fills play/pause with a circle; the old bar has no such
    // surface, so the switch is only offered where it can change something.
    if (document.querySelector("ytmusic-miniplayer")) {
      sec.appendChild(appleToggleRow("ytPlayCircle", "Circle behind play/pause", ytPrefs.playCircle, (on) => {
        ytPrefs.playCircle = on;
        applyYtPrefs();
        saveYtPrefs();
      }));
    }
    // The 2026 mini-player bar ships this arrangement natively — song info on
    // the left, transport centred — so there is nothing left for the switch to
    // change there. Dim it instead of letting it look broken, and keep it live
    // on the old bar, which still needs the re-layout.
    const dockRow = appleToggleRow("ytDock", "Song info left, controls centred", ytPrefs.dock, (on) => {
      ytPrefs.dock = on;
      applyYtPrefs();
      saveYtPrefs();
    });
    if (document.querySelector("ytmusic-miniplayer")) {
      ytLockRow(dockRow, "YouTube Music's new player bar already lays the bar out this way");
    }
    sec.appendChild(dockRow);
    sec.appendChild(appleToggleRow("ytCompact", "Compact header and player bar", ytPrefs.compact, (on) => {
      ytPrefs.compact = on;
      applyYtPrefs();
      saveYtPrefs();
    }));
    sec.appendChild(appleToggleRow("ytVolume", "Always show the volume slider", ytPrefs.volume, (on) => {
      ytPrefs.volume = on;
      applyYtPrefs();
      saveYtPrefs();
    }));
    // The new bar paints its own volume slider, so this switch has nothing left
    // to do there. Dim it, same as the dock switch above, and deliberately stop
    // short of making it work — the stored value stays for the old bar.
    const volumeRow = sec.querySelector('[data-key="ytVolume"]');
    if (volumeRow && document.querySelector("ytmusic-miniplayer")) {
      ytLockRow(volumeRow, "YouTube Music's new player bar has its own volume slider");
    }
    // The column beside the cover. Independent levers: the width one is about
    // how much lyric fits on a line, the tab one about how the four labels
    // share that width.
    sec.appendChild(appleToggleRow("ytSongWide", "Wider lyrics column", ytPrefs.songWide, (on) => {
      ytPrefs.songWide = on;
      applyYtPrefs();
      saveYtPrefs();
    }));
    sec.appendChild(appleToggleRow("ytSongTabs", "Quiet tab strip with a sliding capsule", ytPrefs.songTabs, (on) => {
      ytPrefs.songTabs = on;
      applyYtPrefs();
      saveYtPrefs();
    }));
    appleBulkRow(sec);
    return sec;
  }

  // The tile's "picture" is CSS, not artwork: a mini shelf for Home and a
  // now-playing stack for Song view. Two elements per tile either way, so a
  // third section only needs its own art class.
  function ytTileArt(kind) {
    const art = h("div", { class: "ym-yt-art ym-yt-art-" + kind, "aria-hidden": "true" });
    if (kind === "home") {
      // First cell is the shelf title, then eight cards in two rows.
      for (let i = 0; i < 9; i++) art.appendChild(h("i"));
    } else if (kind === "global") {
      // The hairline IS the setting: two regions and the divider the switch
      // hides between them. It used to be a letterform, back when the type and
      // the size lived on this page.
      art.appendChild(h("i", { class: "ym-yt-art-block" }));
      art.appendChild(h("i", { class: "ym-yt-art-rule" }));
      art.appendChild(h("i", { class: "ym-yt-art-block" }));
    } else if (kind === "library") {
      // A little grid of covers, with one round artist tile among them.
      for (let i = 0; i < 8; i++) art.appendChild(h("i"));
    } else if (kind === "explore") {
      // Four shortcut cards over a strip of genre chips — the page's own map.
      const cards = h("div", { class: "ym-yt-art-cards" });
      for (let i = 0; i < 4; i++) cards.appendChild(h("i"));
      art.appendChild(cards);
      const chips = h("div", { class: "ym-yt-art-chips" });
      for (let i = 0; i < 3; i++) chips.appendChild(h("i"));
      art.appendChild(chips);
    } else {
      art.appendChild(h("i", { class: "ym-yt-disc" }));
      const lines = h("div", { class: "ym-yt-lines" });
      for (let i = 0; i < 4; i++) lines.appendChild(h("i"));
      art.appendChild(lines);
    }
    return art;
  }

  function ytTile(sec, onOpen) {
    // The badge sits inside aria-hidden art, so the tile names itself.
    const tile = h("button", { class: "ym-yt-tile", type: "button", "aria-label": sec.name + " settings" });
    const art = ytTileArt(sec.art);
    const on = sec.active();
    if (on) art.appendChild(h("span", { class: "ym-yt-tile-badge", text: on + " on" }));
    tile.appendChild(art);

    const body = h("div", { class: "ym-yt-tile-body" });
    const row = h("div", { class: "ym-yt-tile-row" });
    row.appendChild(h("div", { class: "ym-yt-tile-name", text: sec.name }));
    row.appendChild(svgIcon(ICON_CHEVRON));
    body.appendChild(row);
    body.appendChild(h("div", { class: "ym-yt-tile-desc", text: sec.desc }));
    tile.appendChild(body);

    tile.addEventListener("click", () => onOpen(sec));
    return tile;
  }

  function ytPickerView(onOpen) {
    const view = h("div", { class: "ym-yt-view", "data-view": "picker" });
    const tiles = h("div", { class: "ym-yt-tiles" });
    for (const sec of YT_SECTIONS) tiles.appendChild(ytTile(sec, onOpen));
    view.appendChild(tiles);
    return view;
  }

  function ytSectionView(sec, onBack) {
    const view = h("div", { class: "ym-yt-view", "data-section": sec.id });

    const back = h("button", { class: "ym-yt-back", type: "button", "aria-label": "All sections" });
    back.appendChild(svgIcon(ICON_BACK));
    back.appendChild(h("span", { text: "All sections" }));
    back.addEventListener("click", onBack);
    view.appendChild(back);

    const head = h("div", { class: "ym-yt-sec-head" });
    head.appendChild(h("h2", { class: "ym-yt-sec-title", text: sec.title }));
    head.appendChild(h("p", { class: "ym-yt-sec-blurb", text: sec.blurb }));
    view.appendChild(head);

    for (const panel of sec.panels()) view.appendChild(panel);
    return view;
  }

  function mkYoutubePage() {
    const wrap = h("div", { class: "ym-mk-dwrap ym-mk-yt" });

    const head = h("div", { class: "ym-mk-dhead" });
    const glyph = MK_GLYPH.youtube;
    const mono = h("div", { class: "ym-mk-dmono" }, svgIcon(glyph.d));
    mono.style.color = glyph.c;
    mono.style.background = mkTint(glyph.c, "1f");
    mono.style.borderColor = mkTint(glyph.c, "3d");
    head.appendChild(mono);
    const titles = h("div", { class: "ym-mk-dtitles" });
    titles.appendChild(h("h1", { text: "YouTube Music" }));
    titles.appendChild(h("div", { class: "ym-mk-disclaimer", text: "Settings for the site itself, not for an add-on" }));
    head.appendChild(titles);
    wrap.appendChild(head);

    wrap.appendChild(h("p", {
      class: "ym-mk-lead",
      text: "These change YouTube Music rather than the lyrics. They keep working with every add-on uninstalled, and they apply the moment you change them.",
    }));

    const views = h("div", { class: "ym-yt-views" });
    wrap.appendChild(views);

    // Locked while a swap is in flight so a fast double click cannot stack two
    // exits on the same view.
    let busy = false;

    /* dir +1 travels INTO a section, -1 comes back out. The outgoing view leaves
       the way the eye is moving (the opposite side) and the incoming one enters
       from that side, so the two motions read as one slide. */
    function ymViewSwap(next, dir) {
      const from = views.firstElementChild;
      const reduce = window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const place = () => {
        views.replaceChildren(next);
        // A section is usually taller than the picker; opening it at whatever
        // scroll the previous view was left at would start mid-page.
        if (mkDetail) mkDetail.scrollTop = 0;
        if (reduce || !next.animate) { busy = false; return; }
        Array.from(next.children).forEach((el, i) => {
          if (!el.animate) return;
          el.animate(
            [
              { opacity: 0, transform: "translateX(" + (dir * 16) + "px)" },
              { opacity: 1, transform: "none" },
            ],
            { duration: 380, delay: 16 + i * 46, easing: "cubic-bezier(.34,1.3,.5,1)", fill: "both" }
          );
        });
        busy = false;
      };
      if (!from || !from.animate || reduce) { place(); return; }
      busy = true;
      const outs = Array.from(from.children).map((el, i) => el.animate(
        [
          { opacity: 1, transform: "none", filter: "blur(0px)" },
          { opacity: 0, transform: "translateX(" + (dir * -14) + "px)", filter: "blur(3px)" },
        ],
        { duration: 150, delay: i * 10, easing: "cubic-bezier(.65,0,.35,1)", fill: "forwards" }
      ));
      let settled = false;
      const go = () => { if (settled) return; settled = true; place(); };
      const last = outs[outs.length - 1];
      // onfinish is the good path; the timeout is the belt for a background
      // tab, where animation events can be skipped entirely.
      if (last) last.onfinish = go;
      window.setTimeout(go, 176 + outs.length * 10 + 40);
    }

    function open(sec) {
      if (busy || String(ytSection) === sec.id) return;
      ytSection = sec.id;
      ytBackToPicker = back;
      ymViewSwap(ytSectionView(sec, back), 1);
    }

    function back() {
      if (busy || !ytSection) return;
      ytSection = null;
      ytBackToPicker = null;
      ymViewSwap(ytPickerView(open), -1);
    }

    // A quiet re-render keeps the open section; a stale id (a section removed
    // in a later version) falls back to the picker.
    const start = YT_SECTIONS.find((s) => s.id === ytSection) || null;
    ytSection = start ? start.id : null;
    views.appendChild(start ? ytSectionView(start, back) : ytPickerView(open));
    if (start) ytBackToPicker = back;

    return wrap;
  }

  /* ---- Apple Music Style ----------------------------------
     A theme with nothing to install and no stylesheet of its own: the preset IS
     the YouTube page's prefs, so these switches write YT_PREFS_KEY exactly the
     way the site page's own rows do. That is the point — an installable theme
     would need a second copy of every value and would still have to ask
     content.js to paint the classes, whereas this page opens showing what the
     site is really doing and hands the stock chrome back when every switch is
     off. It is the only place the playbar, the lyrics column, the type and the
     chrome are exposed now. */
  function mkAppleThemePage() {
    const wrap = h("div", { class: "ym-mk-dwrap ym-mk-yt" });

    const head = h("div", { class: "ym-mk-dhead" });
    const glyph = MK_GLYPH[APPLE_THEME_ID];
    const mono = h("div", { class: "ym-mk-dmono" }, svgIcon(glyph.d));
    mono.style.color = glyph.c;
    mono.style.background = mkTint(glyph.c, "1f");
    mono.style.borderColor = mkTint(glyph.c, "3d");
    head.appendChild(mono);
    const titles = h("div", { class: "ym-mk-dtitles" });
    titles.appendChild(h("h1", { text: APPLE_THEME_NAME }));
    titles.appendChild(h("div", {
      class: "ym-mk-disclaimer",
      text: "Not affiliated with Apple",
    }));
    head.appendChild(titles);
    wrap.appendChild(head);

    wrap.appendChild(h("p", {
      class: "ym-mk-lead",
      text: "The player bar, the lyrics column, the type and the chrome. Every switch changes YouTube Music itself, so they keep working with every add-on uninstalled, and with all of them off you get the stock site back.",
    }));

    wrap.appendChild(applePlayerPanel());
    wrap.appendChild(appleTypePanel());
    return wrap;
  }

  /* ---- Settings page ----------------------------------
     The home for switches that are not an add-on. Performance is the first one:
     one governor over the three Kawarp backdrops (page, Now Playing rail,
     fullscreen), so a slower machine does not have to disable features one by
     one. Reached from the header button, never the rail: it is not something to
     install. */
  function mkSettingsPage() {
    const wrap = h("div", { class: "ym-mk-dwrap" });
    const head = h("div", { class: "ym-mk-dhead" });
    const mono = h("div", { class: "ym-mk-dmono ym-mk-setmono" }, svgIcon(ICON_SETTINGS));
    head.appendChild(mono);
    head.appendChild(h("div", { class: "ym-mk-dtitles" },
      h("h1", { text: "Settings" }),
      h("p", { class: "ym-mk-dby", text: "App-wide switches, not add-ons." })
    ));
    wrap.appendChild(head);
    wrap.appendChild(h("p", {
      class: "ym-mk-lead",
      text: "Performance sets how much of the animated backdrop runs. One choice caps every Kawarp at once — the page backdrop, the Now Playing rail and the fullscreen view — so a slower machine stays smooth without uninstalling anything.",
    }));

    const section = h("section", { class: "ym-perf" });
    section.appendChild(h("div", { class: "ym-detail-setting-section", text: "Performance mode" }));
    const modes = h("div", { class: "ym-perf-modes" });
    const options = [
      ["ultra", "Ultra", "Everything on: uncapped frame rate, and the live video feeds the backdrop."],
      ["normal", "Normal", "30fps backdrop, no video sampling, Now Playing rail at 24fps."],
      ["low", "Low", "24fps, no rail backdrop, no video sampling, a cheaper lyric blur, and no blur under the lyrics in fullscreen."],
    ];
    const buttons = new Map();
    const paint = (mode) => {
      buttons.forEach((b, key) => {
        b.classList.toggle("on", key === mode);
        b.setAttribute("aria-pressed", key === mode ? "true" : "false");
      });
    };
    for (const [mode, name, desc] of options) {
      const b = h("button", { class: "ym-perf-mode", type: "button", "aria-pressed": "false" },
        h("b", { text: name }),
        h("span", { text: desc })
      );
      b.addEventListener("click", () => {
        if (b.classList.contains("on")) return;
        paint(mode); // optimistic: the store round-trip is one tick away
        choosePerformanceMode(mode).catch(() => paint(performanceMode));
      });
      buttons.set(mode, b);
      modes.appendChild(b);
    }
    paint(performanceMode);
    // A value that lands after this page painted (storage read, or a change made
    // from the same page in another tab) repaints the choice.
    performancePaint = (mode) => { if (wrap.isConnected) paint(mode); };
    section.appendChild(modes);
    section.appendChild(h("p", {
      class: "ym-perf-note",
      text: "Applies everywhere the moment you pick one, and is remembered next time.",
    }));
    wrap.appendChild(section);
    loadPerformanceMode().then((mode) => { if (wrap.isConnected) paint(mode); });
    return wrap;
  }

  function mkReducedMotion() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  // Leaving a sheet reveals the panel exactly as it was: the column never moved
  // while the sheet was over it, so returning must not re-render or animate it
  // either. Only the selection marks are put back.
  function mkReturnFromSheet() {
    const target = mkPrevSel || (mkFilteredList()[0] || {}).id || "";
    mkPrevSel = "";
    if (!target) { mkCloseSheet(); return; }
    mkSel = target;
    const cards = mkRows ? Array.from(mkRows.querySelectorAll(".ym-mk-card")) : [];
    const row = cards.find((c) => c.dataset.id === String(target));
    mkCloseSheet();
    if (!row) {
      getReg().then((reg) => { if (mkDetail) mkRenderDetail(reg, true); });
      return;
    }
    cards.forEach((c) => c.classList.toggle("sel", c === row));
    mkPositionInd(true);
    mkMarkerReturn(120);
  }

  // Slide a page up over the card. The sheet owns the whole surface, so it needs
  // its own back control: the panel's top bar is underneath it.
  function mkOpenSheet(page) {
    if (!mkSheet) return;
    const back = h("button", {
      class: "ym-mk-sheetback", type: "button",
      title: "Back to add-ons", "aria-label": "Back to add-ons",
    });
    back.appendChild(svgIcon("M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z"));
    back.addEventListener("click", mkReturnFromSheet);
    mkSheet.replaceChildren(
      h("div", { class: "ym-mk-sheetbar" }, back),
      h("div", { class: "ym-mk-sheetbody" }, page)
    );
    const first = mkSheet.hidden;
    mkSheet.getAnimations().forEach((a) => a.cancel());
    mkSheet.hidden = false;
    if (first && !mkReducedMotion() && mkSheet.animate) {
      mkSheet.animate(
        [{ transform: "translateY(100%)" }, { transform: "translateY(0)" }],
        { duration: 560, easing: "cubic-bezier(.22,1,.36,1)", fill: "both" }
      );
    }
  }

  // Out is an ease-IN, 470ms — the design's exit. Nothing blocks on it: the
  // panel behind is already correct and simply becomes visible as it leaves.
  function mkCloseSheet() {
    if (!mkSheet || mkSheet.hidden) return;
    const sheet = mkSheet;
    const done = () => { sheet.hidden = true; sheet.replaceChildren(); };
    if (mkReducedMotion() || !sheet.animate) { done(); return; }
    const a = sheet.animate(
      [{ transform: "translateY(0)" }, { transform: "translateY(100%)" }],
      { duration: 470, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" }
    );
    a.onfinish = done;
    setTimeout(done, 560);
  }

  const garlandRandom = (seed) => {
    let value = seed || 1;
    return () => {
      value |= 0;
      value = (value + 0x6d2b79f5) >>> 0;
      let t = value;
      t = Math.imul(t ^ (t >>> 15), 1 | t);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  const garlandSvgNode = (name, attributes = {}) => {
    const node = document.createElementNS("http://www.w3.org/2000/svg", name);
    for (const [key, value] of Object.entries(attributes)) {
      node.setAttribute(key, value);
    }
    return node;
  };

  function garlandY(x, width, height) {
    const t = x / width;
    return (
      height * 0.21 +
      Math.sin(t * Math.PI * 1.22) * height * 0.075 +
      Math.sin(t * Math.PI * 4.1) * height * 0.022
    );
  }

  function buildGarland(target) {
    if (!target) return;
    const width = 1200;
    const height = 58;
    const rand = garlandRandom(29);
    const svg = garlandSvgNode("svg", {
      viewBox: "0 0 " + width + " " + height,
      preserveAspectRatio: "none",
      "aria-hidden": "true",
    });
    const group = garlandSvgNode("g");
    svg.appendChild(group);

    const points = [];
    for (let x = 0; x <= width; x += 14) {
      points.push(x + "," + garlandY(x, width, height).toFixed(2));
    }

    group.appendChild(garlandSvgNode("polyline", {
      points: points.join(" "),
      fill: "none",
      stroke: "#173122",
      "stroke-width": "5",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    }));
    group.appendChild(garlandSvgNode("polyline", {
      points: points.join(" "),
      fill: "none",
      stroke: "#3c654c",
      "stroke-width": "1.2",
      "stroke-dasharray": "2 6",
      "stroke-linecap": "round",
      opacity: "0.9",
    }));

    for (let x = 0; x <= width; x += 11) {
      const y = garlandY(x, width, height);
      const needles = 2 + Math.floor(rand() * 2);
      for (let i = 0; i < needles; i += 1) {
        const direction = rand() < 0.5 ? -1 : 1;
        const angle = (0.2 + rand() * 0.66) * direction;
        const length = height * (0.1 + rand() * 0.25);
        group.appendChild(garlandSvgNode("line", {
          x1: x,
          y1: y,
          x2: (x + Math.sin(angle) * length).toFixed(2),
          y2: (y + Math.cos(angle) * length).toFixed(2),
          stroke: i % 3 === 0 ? "#2c4d37" : "#1b3627",
          "stroke-width": "1.05",
          "stroke-linecap": "round",
          opacity: i % 4 === 0 ? "0.66" : "0.94",
        }));
      }
    }

    let lightIndex = 0;
    for (let x = 54; x < width - 30; x += 96) {
      const y = garlandY(x, width, height) + height * 0.15;
      const light = garlandSvgNode("g", {
        class: "ym-winter-light",
        style: "--delay: -" + (lightIndex * 0.37).toFixed(2) + "s",
      });
      light.appendChild(garlandSvgNode("circle", {
        class: "glow",
        cx: x,
        cy: y,
        r: 6,
        opacity: "0.08",
      }));
      light.appendChild(garlandSvgNode("circle", {
        class: "bulb",
        cx: x,
        cy: y,
        r: 2.2,
        opacity: "0.9",
      }));
      group.appendChild(light);
      lightIndex += 1;
    }

    for (let x = 112; x < width - 60; x += 228) {
      const y = garlandY(x, width, height) + 11;
      group.appendChild(garlandSvgNode("ellipse", {
        cx: x,
        cy: y,
        rx: 3,
        ry: 5.4,
        fill: "#382a1e",
        transform: "rotate(" + (rand() * 26 - 13).toFixed(1) + " " + x + " " + y + ")",
        opacity: "0.76",
      }));
    }

    for (let i = 0; i < 22; i += 1) {
      const x = rand() * width;
      const y = garlandY(x, width, height) + height * (0.12 + rand() * 0.18);
      group.appendChild(garlandSvgNode("circle", {
        cx: x,
        cy: y,
        r: rand() * 1.2 + 0.4,
        fill: "#eef9ff",
        opacity: "0.42",
      }));
    }

    target.replaceChildren(svg);
  }

  function setWinterGarlandLights(value) {
    const garland = overlay?.querySelector(".ym-winter-garland");
    if (!garland) return;
    const lights = findAvail("ytmod-winter")?.settings.find((setting) => setting.key === "lights");
    const mode = lights ? settingValue(lights, value) : "redgreen";
    if (garland.dataset.lightMode !== mode) garland.dataset.lightMode = mode;
  }

  async function mkRenderDetail(reg, quiet) {
    if (!mkDetail) return;
    // Anything that is not a sheet page closes the sheet.
    if (mkSel !== "youtube" && mkSel !== "settings" && mkSel !== "changelogs") mkCloseSheet();
    const keepScroll = quiet ? mkDetail.scrollTop : 0;
    // Snapshot the bits that should morph instead of snapping on a quiet
    // re-render (install / uninstall).
    const prevBtn = quiet ? mkDetail.querySelector(".ym-mk-btn-un, .ym-mk-btn-in") : null;
    const prevBtnW = prevBtn ? prevBtn.getBoundingClientRect().width : 0;
    const prevPill = quiet ? mkDetail.querySelector(".ym-mk-pill") : null;
    const prevPillBg = prevPill ? getComputedStyle(prevPill).backgroundColor : "";
    // Did the previous view already show a settings block? Used to animate the
    // block growing in after an install instead of snapping the actions row down.
    const prevHadSettings = quiet && !!mkDetail.querySelector(".ym-mk-settings");
    // ⭐ Hold the pane invisible until mkAnimateIn() has ARMED its stagger. Without
    // this the first paint showed the finished layout at full opacity for a frame
    // and THEN the stagger restarted it from 0 — the "home screen flashes, then
    // plays" reported. The hold is dropped in the same tick the
    // animations are created, so the delay frames are covered by their backwards
    // fill and nothing ever paints un-animated.
    // Sheet pages never touch the detail column: the panel behind them stays
    // exactly as it was and the sheet slides over it.
    if (mkSel === "youtube") {
      // A fresh visit opens on the picker; only a QUIET re-render keeps the
      // section that is already open.
      if (!quiet) ytSection = null;
      mkOpenSheet(h("div", { class: "ym-mk-ytpage" }, mkYoutubePage()));
      return;
    }
    if (mkSel === "settings") {
      mkOpenSheet(mkSettingsPage());
      return;
    }
    if (mkSel === "changelogs") {
      mkOpenSheet(mkChangelogPage());
      return;
    }
    mkDetail.classList.add("ym-mk-anim-hold");
    mkDetail.replaceChildren();
    mkDetail.scrollTop = 0;
    // Apple Music Style is a page like the YouTube one, not a catalog entry with
    // an Install button, so it is matched before the findAvail fallback.
    if (mkSel === APPLE_THEME_ID) {
      mkDetail.appendChild(mkAppleThemePage());
      if (!quiet) mkAnimateIn();
      mkDetail.classList.remove("ym-mk-anim-hold");
      mkDetail.scrollTop = keepScroll;
      return;
    }
    if (!findAvail(mkSel)) {
      mkDetail.appendChild(h("div", {
        class: "ym-mk-empty",
        text: "Nothing in " + mkFilter + " matches that search. Clear it to see the rest.",
      }));
      if (!quiet) mkAnimateIn();
      mkDetail.classList.remove("ym-mk-anim-hold");
      mkDetail.scrollTop = keepScroll;
      return;
    }
    const ext = findAvail(mkSel);
    const installed = !!reg[ext.id];
    const wrap = h("div", { class: "ym-mk-dwrap" + (quiet ? " ym-mk-quiet" : "") });
    wrap.dataset.addonId = ext.id;

    const head = h("div", { class: "ym-mk-dhead" });
    const dmono = h("div", { class: "ym-mk-dmono" });
    const dg = MK_GLYPH[ext.id];
    if (dg) {
      dmono.appendChild(svgIcon(dg.d));
      dmono.style.color = dg.c;
      dmono.style.background = mkTint(dg.c, "1f");
      dmono.style.borderColor = mkTint(dg.c, "3d");
    } else {
      dmono.textContent = (ext.name || "?").charAt(0).toUpperCase();
    }
    head.appendChild(dmono);
    const titles = h("div", { class: "ym-mk-dtitles" });
    // The outbound home sits WITH the name, not in a box under the actions:
    // Kawarp | kawarp.vercel.app ↗. It reads as provenance and keeps the
    // description directly under the title.
    const titleRow = h("div", { class: "ym-mk-dtitle-row" });
    titleRow.appendChild(h("h1", { text: ext.name }));
    const site = mkSiteLink(ext);
    if (site) {
      titleRow.appendChild(h("span", { class: "ym-mk-dtitle-sep", text: "|" }));
      titleRow.appendChild(site);
    }
    titles.appendChild(titleRow);
    // Small, dimmed provenance line under the name.
    if (ext.disclaimer) {
      titles.appendChild(h("div", { class: "ym-mk-disclaimer", text: ext.disclaimer }));
    }
    // The meta line is category · Version, as in the design. The pill element
    // stays in the DOM but hidden, because mkQuietPolish() measures it during a
    // quiet re-render and would otherwise throw on a missing node.
    const status = h("div", { class: "ym-mk-status" });
    const statusPill = h("span", { class: "ym-mk-pill" + (installed ? "" : " avail"), text: installed ? "Installed" : "Available" });
    statusPill.style.display = "none";
    status.appendChild(statusPill);
    status.appendChild(h("span", { text: ext.category || "Add-on" }));
    status.appendChild(h("span", { class: "ym-mk-vr" }));
    status.appendChild(h("span", { class: "ym-mk-ver", text: "Version " + (ext.version || "?") }));
    titles.appendChild(status);
    head.appendChild(titles);

    // Order matches the panel design: name and meta, the actions row, then the
    // description, then the settings. The data-source list and the mono tile are
    // gone — the design has neither.
    // Winter groups its heading and actions so one snowy wash can sit behind
    // both; every other add-on keeps the original direct children.
    const actions = mkActions(ext, installed);
    if (ext.id === "ytmod-winter") {
      wrap.classList.add("ym-winter-detail");
      wrap.appendChild(h("div", { class: "ym-winter-head" }, head, actions));
    } else {
      wrap.appendChild(head);
      wrap.appendChild(actions);
    }
    wrap.appendChild(h("p", { class: "ym-mk-lead", text: ext.description || "" }));
    if (ext.id === "ytmod-spicy-lyrics") wrap.appendChild(mkProviderStrip());
    // Settings are built BEFORE the pane is attached. They used to be appended
    // after this await, on the theory that attaching early avoided a stall — but
    // it produced exactly the opposite of a smooth swap: the pane painted (and,
    // in a reel, started sliding) without them, then the block appeared on top
    // of a view that was already moving. That is the "settings show, then the
    // animation" flash. The anim-hold above already covers the wait, so nothing
    // is ever painted half-built.
    if (installed && ext.settings && ext.settings.length) {
      const settings = await buildSettingsSection(ext);
      if (settings) {
        settings.classList.add("ym-mk-settings");
        // buildSettingsSection() already renders its own "Settings" head, so the
        // block only needs wrapping — a second heading read as a duplicate.
        // One flat list, as in the design — the grouped sub-rail was the old
        // panel's answer to 19 settings and it is not part of this layout.
        wrap.appendChild(h("div", { class: "ym-mk-setblock" }, settings));
      }
    } else if (ext.settings && ext.settings.length) {
      wrap.appendChild(h("div", { class: "ym-mk-hint", text: "Its settings appear here once it is installed." }));
    } else if (installed) {
      wrap.appendChild(h("div", { class: "ym-mk-hint", text: "No settings of its own. Its controls sit where it works, in the player bar." }));
    }
    mountReportButton(wrap, ext);
    // Complete pane, one attach, then drop the hold.
    mkDetail.appendChild(wrap);
    mkDetail.classList.remove("ym-mk-anim-hold");
    if (!quiet) mkAnimateIn();
    if (quiet) {
      // Settings just appeared (install): grow the block so the actions row
      // slides down instead of snapping.
      if (!prevHadSettings) {
        const se = mkDetail.querySelector(".ym-mk-settings");
        if (se) mkGrowIn(se);
      }
      mkQuietPolish(prevBtnW, prevPillBg);
    }
    mkDetail.scrollTop = keepScroll;
  }

  // Spicy Lyrics font for the panel AND the update notice.
  // The stylesheet's relative woff2 URLs resolve against the extension, so a
  // <link> is enough. Extracted so showUpdateModal() can call it too — that card
  // can appear before the panel has ever been opened, and without the sheet the
  // family silently falls back to system-ui.
  function ensurePanelFont() {
    try {
      if (!document.getElementById("ym-font")) {
        const fontLink = document.createElement("link");
        fontLink.id = "ym-font";
        fontLink.rel = "stylesheet";
        fontLink.href = chrome.runtime.getURL("src/extensions/fonts/spicy-lyrics.css");
        document.head.appendChild(fontLink);
      }
      // The add-ons panel keeps its own face — Satoshi, the one the design was
      // drawn in. Lyrics stay on SpicyLyrics; this face is only ever referenced
      // by the #ym-market.ym-mk2 rules.
      if (!document.getElementById("ym-panel-font")) {
        const style = document.createElement("style");
        style.id = "ym-panel-font";
        style.textContent = '@font-face{font-family:"Satoshi";src:url("' +
          chrome.runtime.getURL("src/extensions/fonts/Satoshi-Variable.woff2") +
          '") format("woff2");font-weight:300 900;font-style:normal;font-display:swap}';
        document.head.appendChild(style);
      }
    } catch (_) {}
  }

  /* ---- changelogs ---------------------------------------------------------
     The notes the extension already ships: changelog.json, the same file the
     website and the update notice read. Bundled first so it works offline, the
     raw GitHub copy second so a tab running an older build still sees what has
     shipped since. Skipped releases stay out — they have nothing to say. */
  function mkChangelogPage() {
    const wrap = h("div", { class: "ym-mk-dwrap ym-mk-cl" });

    const head = h("div", { class: "ym-mk-dhead" });
    head.appendChild(h("div", { class: "ym-mk-dtitles" },
      h("h1", { text: "Changelogs" }),
      h("div", { class: "ym-mk-disclaimer", text: "Every release, newest first" })
    ));
    wrap.appendChild(head);

    wrap.appendChild(h("p", {
      class: "ym-mk-lead",
      text: "What changed in each version, taken from the release notes themselves. The version you are running may not be the newest one here.",
    }));

    const list = h("div", { class: "ym-mk-clist" });
    wrap.appendChild(list);

    (async () => {
      const changelog = (await readBundledChangelog()) || (await readRemoteChangelog());
      const releases = releaseList(changelog).filter((r) => r && r.version && !r.skipped);
      list.replaceChildren();
      if (!releases.length) {
        list.appendChild(h("p", {
          class: "ym-mk-hint",
          text: "Release notes could not be read right now. Check the changelog on GitHub.",
        }));
        return;
      }
      for (const release of releases) {
        const card = h("section", { class: "ym-mk-clcard" });
        const meta = h("div", { class: "ym-mk-clmeta" });
        meta.appendChild(h("span", { class: "ym-mk-clver", text: "v" + release.version }));
        if (release.date) meta.appendChild(h("span", { class: "ym-mk-cldate", text: String(release.date) }));
        card.appendChild(meta);
        if (release.title) {
          card.appendChild(h("h2", { class: "ym-mk-cltitle", text: String(release.title) }));
        }
        const items = []
          .concat(Array.isArray(release.features) ? release.features : [])
          .concat(Array.isArray(release.fixes) ? release.fixes : [])
          .filter((line) => typeof line === "string" && line.trim());
        if (items.length) {
          const ul = h("ul", { class: "ym-mk-clitems" });
          for (const line of items) {
            const li = h("li");
            appendUpdateText(li, line);
            ul.appendChild(li);
          }
          card.appendChild(ul);
        }
        list.appendChild(card);
      }
    })();

    return wrap;
  }

  function buildMarketplace() {
    ensurePanelFont();
    const close = makeIconButton(ICON_CLOSE, () => {
      closeMarketplace();
    }, "Close");
    close.id = "ym-close";

    // The two places that leave the panel sit on the left in their own colours.
    // The site is NOT one of them: it already has a named button in the right
    // cluster, and a second icon-sized entry point next to Discord just read as
    // a duplicate.
    const DISCORD_LABEL = "Join the discord server!";
    const discord = h("a", {
      class: "ym-mk-brand ym-mk-brand-discord",
      href: REPORT_DISCORD_URL,
      target: "_blank",
      rel: "noopener noreferrer",
      title: DISCORD_LABEL,
      "aria-label": DISCORD_LABEL,
    }, svgIcon(MK_DISCORD_PATH), h("span", { class: "ym-mk-brand-label", text: DISCORD_LABEL }));

    const ytBtn = h("button", {
      class: "ym-mk-brand ym-mk-brand-yt", type: "button",
      title: "YouTube modifications", "aria-label": "YouTube modifications",
    }, svgIcon(MK_YT_PATH), h("span", { class: "ym-mk-brand-label", text: "YouTube modifications" }));
    ytBtn.addEventListener("click", () => { if (mkSel !== "youtube") mkSelect("youtube"); });

    // Settings is a BUTTON, not a rail row: it is an app-wide page,
    // so it must not read as another add-on to install.
    // Feedback is general (not tied to an add-on): every entry point opens the
    // same short Discord callout.
    // The site as a named destination, not just the icon in the corner: this is
    // the row where a user looks for "where do I go to read about this thing".
    const siteLinkBtn = h("a", {
      class: "ym-mk-chbtn ym-mk-sitebtn",
      href: AURORA_SITE_URL,
      target: "_blank",
      rel: "noopener noreferrer",
      title: "Open the Aurora Lyrics website",
      "aria-label": "Open the Aurora Lyrics website",
    }, svgIcon("M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2c1.4 0 2.9 1.9 3.6 5H8.4C9.1 5.9 10.6 4 12 4zM4.3 9h3.3c-.1 1-.2 2-.2 3s.1 2 .2 3H4.3a8 8 0 0 1 0-6zm.9 8h3.1c.3 1.6.8 3 1.4 4A8 8 0 0 1 5.2 17zm3.1-8H5.2a8 8 0 0 1 4.5-4c-.6 1-1.1 2.4-1.4 4zM12 20c-1.4 0-2.9-1.9-3.6-5h7.2c-.7 3.1-2.2 5-3.6 5zm3.7-7H8.3c-.1-1-.2-2-.2-3s.1-2 .2-3h7.4c.1 1 .2 2 .2 3s-.1 2-.2 3zm.4 4c.6-1 1.1-2.4 1.4-4h3.1a8 8 0 0 1-4.5 4zm1.9-6c.1-1 .2-2 .2-3s-.1-2-.2-3h3.3a8 8 0 0 1 0 6h-3.3z"),
      h("span", { text: "Website" }));

    const feedbackBtn = h("button", {
      class: "ym-mk-chbtn",
      type: "button",
      title: "Join our Discord for feedback",
      "aria-label": "Join our Discord for feedback",
    }, svgIcon("M20 2H4a2 2 0 0 0-2 2v18l4-4h14a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zM6 9h12v2H6V9zm0 4h8v2H6v-2z"),
      h("span", { text: "Feedback" }));
    feedbackBtn.addEventListener("click", () => openFeedback());

    // Changelogs is a page like Settings: it slides over the whole card, and it
    // toggles — the same button brings it back out.
    const changelogBtn = h("button", {
      class: "ym-mk-chbtn",
      type: "button",
      title: "Changelogs",
      "aria-label": "Changelogs",
    }, svgIcon("M4 5h2v2H4zM8 5h12v2H8zM4 11h2v2H4zM8 11h12v2H8zM4 17h2v2H4zM8 17h12v2H8z"),
      h("span", { text: "Changelogs" }));
    changelogBtn.addEventListener("click", () => {
      if (mkSel === "changelogs") { mkReturnFromSheet(); return; }
      mkSelect("changelogs");
    });

    const settingsBtn = h("button", {
      class: "ym-mk-setbtn",
      type: "button",
      title: "Settings",
      "aria-label": "Open settings",
    });
    settingsBtn.appendChild(svgIcon(ICON_SETTINGS));
    settingsBtn.addEventListener("click", () => { if (mkSel !== "settings") mkSelect("settings"); });

    const header = h("div", { class: "ym-head ym-mk-head" },
      h("div", { class: "ym-mk-hleft" }, discord, ytBtn),
      h("div", { class: "ym-mk-hright" }, siteLinkBtn, feedbackBtn, changelogBtn, settingsBtn, h("span", { class: "ym-mk-seam" }), close)
    );

    const tabs = h("div", { class: "ym-mk-tabs" });
    for (const c of ["Themes", "Extensions", "Snippets"]) {
      const count = AVAILABLE.filter((e) => e.category === c).length;
      const b = h("button", {
        class: "ym-mk-tab" + (c === mkFilter ? " on" : ""),
        type: "button",
        "data-c": c,
      }, h("span", { text: c }), h("i", { class: "n", text: String(count) }));
      b.addEventListener("click", () => setMkFilter(c));
      tabs.appendChild(b);
    }

    const searchInput = h("input", {
      class: "ym-mk-search",
      type: "search",
      placeholder: "Search",
      "aria-label": "Search add-ons",
      autocomplete: "off",
    });
    // Searching does not animate: the rows just change under the cursor.
    searchInput.addEventListener("input", async () => {
      const reg = await getReg();
      mkBuildRows(mkFilteredList(), reg);
      if (!mkDetail) return;
      const list = mkFilteredList();
      if (list.length && !list.some((e) => e.id === mkSel)) mkSel = list[0].id;
      await mkRenderDetail(reg, true);
    });

    // The header is a bar across the WHOLE card, as in the design: the two brand
    // buttons on the left, settings and close on the right, a hairline under it,
    // and only then the two columns.
    const railTop = h("div", { class: "ym-mk-railtop" }, tabs,
      h("div", { class: "ym-mk-searchwrap" }, searchInput));
    mkInd = h("div", { class: "ym-mk-ind" });
    mkRows = h("div", { class: "ym-mk-rows" }, mkInd);
    mkRows.addEventListener("scroll", syncMkEdges, { passive: true });
    const rail = h("aside", { class: "ym-mk-rail" }, railTop, mkRows);
    mkDetail = h("div", { class: "ym-mk-detail" });
    mkSheet = h("div", { class: "ym-mk-sheet", hidden: "" });
    const paneHandle = h("div", { class: "ym-mk-draghandle", "aria-hidden": "true" });
    const pane = h("main", { class: "ym-mk-pane" }, paneHandle, mkDetail);

    const bg = h("div", { class: "ym-mk-bg" });
    try {
      bg.style.backgroundImage = 'url("' + chrome.runtime.getURL("assets/ambient-gradient.png") + '")';
    } catch (_) {}

    // The rail and the detail pane share one card, so they need a shell to clip
    // to the panel's rounded corners.
    const garland = h("div", { class: "ym-winter-garland", "aria-hidden": "true", "data-light-mode": "redgreen" });
    buildGarland(garland);
    overlay = h("div", { id: "ym-market", class: "hidden ym-mk2" }, bg,
      // Build marker: lets the panel's age be read from the page while debugging.
      // (Set on the node, not a data attribute, so it never lands in the DOM dump.)
      h("div", { class: "ym-mk-shell" },
        garland,
        mkSheet,
        header,
        h("div", { class: "ym-mk-body" }, rail, pane)));
    document.body.appendChild(overlay);
    const winter = findAvail("ytmod-winter");
    if (winter) getExtensionSettings(winter).then(({ lights }) => setWinterGarlandLights(lights));
    // Readable from the page while debugging, and cheap: tells you which build a
    // tab is actually running after an extension reload.
    overlay.dataset.build = "panel-v2";
    // Drag from the rail's top block and the detail pane's top strip. The header
    // itself stays free for the 6-tap developer gesture.
    enableMarketplaceDrag(header);
    enableMarketplaceDrag(railTop);
    enableMarketplaceDrag(paneHandle);
    applyMarketplaceMode(false);
    document.addEventListener("keydown", marketKey);
    window.addEventListener("resize", syncMkCollapse);
    window.addEventListener("resize", syncMkEdges);
    window.addEventListener("resize", () => mkPositionSegPill(true));
    // Quiet: the panel is hidden at build, so an entrance stagger here is never
    // seen - and a slow storage read would let it replay AFTER openMarketplace()
    // has already faded the panel in. The open path is the only visible one.
    renderSection(true);
  }

  async function renderSection(quiet) {
    if (!mkRows || !mkDetail) return;
    // Read BEFORE clearing: a failed storage read must not leave the panel blank.
    storageReadFailed = false;
    const reg = await getReg();
    if (storageReadFailed) {
      mkDetail.replaceChildren(h("div", {
        class: "ym-mk-empty",
        text: "Couldn't read your add-ons — the extension was reloaded while this tab was open. Refresh the tab (F5) to reconnect.",
      }));
      return;
    }
    const list = mkFilteredList();
    if (mkSel !== "settings" && mkSel !== "youtube" && mkSel !== "changelogs" && !list.some((e) => e.id === mkSel)) {
      mkSel = list.length ? list[0].id : "";
    }
    mkBuildRows(list, reg);
    if (quiet && mkRows) {
      const chk = mkRows.querySelector(".ym-mk-card.sel .ym-mk-check");
      if (chk && chk.animate) {
        chk.animate([{ opacity: 0, transform: "scale(.5)" }, { opacity: 1, transform: "scale(1)" }],
          { duration: 320, easing: "cubic-bezier(.34,1.4,.5,1)" });
      }
    }
    await mkRenderDetail(reg, quiet);
    syncMkCollapse();
    mkPositionSegPill(true);
  }


  /* ---- detail view (click a card to open it) ---- */
  function githubLinks(ext) {
    const raw = ext.github;
    if (!raw) return [];
    if (typeof raw === "string") return [{ label: "GitHub", url: raw }];
    if (Array.isArray(raw)) {
      return raw
        .map((g) =>
          typeof g === "string"
            ? { label: "GitHub", url: g }
            : { label: g && g.label ? g.label : "GitHub", url: g && g.url }
        )
        .filter((g) => g.url);
    }
    return [];
  }

  const ICON_GITHUB =
    "M12 2C6.48 2 2 6.48 2 12c0 4.42 2.87 8.17 6.84 9.5.5.09.66-.22.66-.48 0-.24-.01-.87-.01-1.7-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.89 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02.8-.22 1.65-.33 2.5-.34.85.01 1.7.12 2.5.34 1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.69-4.57 4.94.36.31.68.92.68 1.85 0 1.34-.01 2.42-.01 2.75 0 .27.16.58.67.48A10.02 10.02 0 0 0 22 12c0-5.52-4.48-10-10-10z";

  async function renderDetail(ext, card) {
    if (!ext || typeof ext.id !== "string") {
      console.warn("[YTMod] renderDetail called with no extension", ext);
      return;
    }
    detailExt = ext; // remembered so a settings change can re-render this view
    const reg = await getReg();
    const installed = !!reg[ext.id];
    const enabled = reg[ext.id] && reg[ext.id].enabled;

    const titles = h("div", { class: "ym-detail-titles" },
      h("h2", { class: "ym-detail-name", text: ext.name }),
      h("span", { class: "ym-detail-cat", text: ext.category || "" })
    );

    const meta = h("div", { class: "ym-detail-meta" });
    meta.appendChild(h("span", { class: "ym-detail-author", text: "by " + (ext.author || "?") }));
    meta.appendChild(h("span", { class: "ym-detail-version", text: "v" + (ext.version || "?") }));

    const head = h("div", { class: "ym-detail-head" }, titles, meta);

    const desc = h("div", { class: "ym-detail-desc" });
    for (const para of String(ext.description || "").split("\n").filter(Boolean)) {
      desc.appendChild(h("p", { text: para }));
    }

    const links = githubLinks(ext);
    let ghWrap = null;
    if (links.length) {
      ghWrap = h("div", { class: "ym-detail-links" });
      for (const g of links) {
        const a = h("a", { class: "ym-detail-link", href: g.url, target: "_blank", rel: "noopener noreferrer" });
        const gh = svgIcon(ICON_GITHUB);
        gh.classList.add("ym-detail-link-icon");
        a.appendChild(gh);
        a.appendChild(h("span", { text: g.label }));
        ghWrap.appendChild(a);
      }
    }

    const action = h("div", { class: "ym-detail-action" });
    if (installed) {
      const status = h("span", { class: "ym-detail-status", text: enabled ? "Enabled" : "Disabled" });
      const tg = document.createElement("tp-yt-paper-toggle-button");
      let state = !!enabled;
      if (state) tg.setAttribute("checked", "");
      tg.addEventListener("click", () => {
        state = !state;
        setEnabled(ext.id, state).then(() => renderDetail(ext, sheetCard));
      });
      action.appendChild(status);
      action.appendChild(tg);
    } else {
      const b = h("tp-yt-paper-button", { class: "ym-install", text: "Install", raised: "" });
      b.addEventListener("click", () => install(ext.id).then(() => renderDetail(ext, sheetCard)));
      action.appendChild(b);
    }

    const wrap = h("div", { class: "ym-detail", id: "ym-detail" }, head, desc);
    if (ghWrap) wrap.appendChild(ghWrap);
    wrap.appendChild(action);
    // buildSettingsSection returns null when there is nothing to render, so this
    // only has to ask whether the extension HAS settings at all.
    if (installed && ext.settings && ext.settings.length) {
      const settings = await buildSettingsSection(ext);
      if (settings) wrap.appendChild(settings);
    }
    mountReportButton(wrap, ext);

    // Paint the sheet: a per-add-on video / image if given, else the card's thumb
    // artwork. The video plays only while the sheet is open (paused on close).
    const a = ext.art || {};
    const fallback = thumbArt(card || sheetCard);
    let videoReady = null; // resolves when the sheet video is on the right frame
    // Never let a still inherit the previous add-on's video frame: drop any
    // leftover <video> from BOTH the poster and the blurred cover before painting
    // (cover-video cleanup added).
    sheetPoster.querySelectorAll("video").forEach((v) => { try { v.pause(); } catch (_) {} v.remove(); });
    sheetCover.querySelectorAll("video").forEach((v) => { try { v.pause(); } catch (_) {} v.remove(); });
    sheetPoster.replaceChildren();
    sheetPoster.style.backgroundImage = "";
    sheetCover.style.backgroundImage = "";
    if (a.video) {
      // No `controls` at all — no scrubber, no pause. Muted +
      // playsinline so it autoplays; disablepictureinpicture kills the PiP button.
      const srcVid = card && card.querySelector(".ym-thumb-video");
      // One sharp copy in the 3:4 poster, one blurred copy in the full-bleed cover.
      // The cover copy is what makes the background SAMPLE THE LIVE VIDEO: Share-a-Lyric ships no poster image, so before this its
      // sheetCover fell back to a plain category gradient — the user reported the
      // background "doesn't sample the video like the other extensions do". Mounting
      // the same loop into the cover (already blurred + inset:-70px by .ym-sheet-cover)
      // fixes it and upgrades every video add-on's backdrop from a static poster
      // still to the live loop.
      const buildSheetVideo = () => {
        const el = h("video", {
          class: "ym-sheet-video",
          src: extArtUrl(a.video),
          loop: "",
          playsinline: "",
          autoplay: "",
          muted: "",
          disablepictureinpicture: "",
          controlslist: "nodownload noplaybackrate",
        });
        el.muted = true; // the attribute alone does not always satisfy the autoplay policy
        // Pin the size INLINE as well as in CSS: for one frame before the stylesheet
        // applies, a <video> lays out at its INTRINSIC 720×960, which read as "the
        // vid gets big then snaps back to normal".
        el.style.position = "absolute";
        el.style.inset = "0";
        el.style.width = "100%";
        el.style.height = "100%";
        el.style.objectFit = "cover";
        el.style.opacity = "0"; // hidden until it sits on the list loop's frame
        return el;
      };
      const vp = buildSheetVideo(); // sharp, in the poster
      const vc = buildSheetVideo(); // blurred, in the cover backdrop
      sheetPoster.appendChild(vp);
      sheetCover.appendChild(vc);
      const poster = extArtUrl(a.image || a.poster);
      sheetPoster.style.backgroundImage = poster ? 'url("' + poster + '")' : "";
      sheetCover.style.backgroundImage = ""; // the cover video shows through
      // Resolve once BOTH sheet videos sit on the SAME frame as the list loop. We
      // AWAIT this before the morph, so neither the poster nor the cover paints
      // frame 1 first and there is no still-frame gap.
      videoReady = new Promise((resolve) => {
        let done = false, pending = 2;
        const finish = () => { if (done) return; done = true; vp.style.opacity = ""; vc.style.opacity = ""; resolve(); };
        const onSeeked = () => { if (--pending <= 0) finish(); };
        const syncOne = (el) => {
          if (!srcVid) { onSeeked(); return; }
          const t = srcVid.currentTime;
          if (isFinite(t) && t > 0) {
            try { el.currentTime = t; } catch (_) { onSeeked(); return; }
            el.addEventListener("seeked", onSeeked, { once: true });
            return;
          }
          onSeeked();
        };
        const onReady = (el) => { if (el.readyState >= 1) syncOne(el); else el.addEventListener("loadedmetadata", () => syncOne(el), { once: true }); };
        onReady(vp); onReady(vc);
        window.setTimeout(finish, 400); // never hang the morph
      });
    } else if (a.image || a.poster) {
      // A still. extArtUrl() returns a BARE url, which is an invalid
      // background-image value and paints nothing — that blanked the Sleep Timer
      // poster. Always wrap it.
      const cssImg = 'url("' + extArtUrl(a.image || a.poster) + '")';
      sheetPoster.style.backgroundImage = cssImg;
      sheetCover.style.backgroundImage = cssImg;
    } else {
      // No art at all: mirror the LIST tile — category gradient + monogram — so the
      // poster is not an empty box.
      const catColor = CAT_COLOR[ext.category] || "#888";
      sheetPoster.style.background = "linear-gradient(135deg, " + catColor + "55, " + catColor + "18)";
      sheetPoster.appendChild(h("div", { class: "ym-sheet-mono", text: (ext.name || "?").charAt(0).toUpperCase() }));
      sheetCover.style.backgroundImage = fallback;
    }
    sheetText.replaceChildren(wrap);

    // Wait for the sheet video's frame, but never longer than a beat: a slow
    // metadata load must not stall the whole open. In the common
    // (cached) case the sync lands in a few ms and this is instant.
    if (videoReady) {
      try {
        await Promise.race([videoReady, new Promise((r) => window.setTimeout(r, 120))]);
      } catch (_) {}
    }

    if (card) showSheet(card);            // morph out of the clicked card
    else if (!sheetOpen) showSheet(null); // fade in (reopened without a card)
  }

  /* ---- the detail sheet: a FLIP morph out of the card's thumb ------------- */
  const SHEET_EASE = "cubic-bezier(0.32,0.72,0,1)";
  const SHEET_EASE_CLOSE = "cubic-bezier(1,0,0.68,0.28)";
  const SHEET_DUR = 560;
  const SHEET_CLOSE_DUR = 300; // closing should feel snappy, not a mirror of the open

  function reducedMotion() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  // Catalog `art` paths are extension-relative (assets/art/…); turn them into a
  // URL the page can actually load. Absolute URLs pass straight through.
  function extArtUrl(p) {
    if (!p) return "";
    if (/^(https?:|data:|blob:|chrome-extension:|moz-extension:)/.test(p)) return p;
    try { return chrome.runtime.getURL(p); } catch (_) { return p; }
  }

  // The card's poster artwork = its .ym-thumb background (the category gradient,
  // or later a per-add-on image / video).
  function thumbArt(card) {
    const t = card && card.querySelector(".ym-thumb");
    return t ? getComputedStyle(t).backgroundImage : "";
  }

  function cancelSheetAnims() {
    sheetAnims.forEach((a) => { try { a.cancel(); } catch (_) {} });
    sheetAnims = [];
  }

  function showSheet(card) {
    if (sheetOpen) { if (card) sheetCard = card; return; }
    sheetCard = card || null;
    if (card) card.classList.add("is-open"); // hide the card's thumb during the morph
    // Freeze the list loop (renderDetail already read its time for the sync).
    const thumbVid = card && card.querySelector(".ym-thumb-video");
    if (thumbVid) { try { thumbVid.pause(); } catch (_) {} }
    sheetEl.classList.add("open");
    // Sit BELOW the header so the header stays visible and draggable while the
    // detail is open — otherwise the sheet swallowed the drag.
    const head = overlay.querySelector(".ym-head");
    if (head) sheetEl.style.top = head.offsetHeight + "px";
    sheetOpen = true;
    sheetState = "opening";

    if (!card || reducedMotion() || !sheetEl.animate) { sheetState = "open"; return; }

    const pr = sheetEl.getBoundingClientRect();
    const from = card.querySelector(".ym-thumb").getBoundingClientRect();
    const to = sheetPoster.getBoundingClientRect();
    const s = from.width / to.width;
    const cardR = 16, posterR = 20;
    const o = { duration: SHEET_DUR, easing: SHEET_EASE, fill: "both" };

    sheetAnims = [
      sheetBg.animate([
        { top: (from.top - pr.top) + "px", left: (from.left - pr.left) + "px", width: from.width + "px", height: from.height + "px", borderRadius: cardR + "px" },
        { top: "0px", left: "0px", width: pr.width + "px", height: pr.height + "px", borderRadius: "0px" }
      ], o),
      sheetCover.animate([
        { inset: "0px", filter: "blur(0px) saturate(1)" },
        { inset: "-70px", filter: "blur(26px) saturate(1.25)" }
      ], o),
      sheetScrim.animate([{ opacity: 0 }, { opacity: 1 }], o),
      sheetPoster.animate([
        { transform: "translate(" + (from.left - to.left) + "px," + (from.top - to.top) + "px) scale(" + s + ")", borderRadius: (cardR / s) + "px" },
        { transform: "translate(0px,0px) scale(1)", borderRadius: posterR + "px" }
      ], o),
      sheetText.animate([{ opacity: 0, transform: "translateY(18px)" }, { opacity: 1, transform: "translateY(0px)" }],
        { duration: 420, delay: 140, easing: SHEET_EASE, fill: "both" }),
      sheetCloseBtn.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, delay: 200, easing: "ease-out", fill: "both" })
    ];
    sheetAnims[0].onfinish = () => { if (sheetState === "opening") sheetState = "open"; };
  }

  function finishCloseDetail() {
    // The detail DOM is about to disappear: drop a pending preview FontFace
    // here, or it (and its multi-MB data URL) outlives the closed sheet.
    if (detailFontCtl) {
      detailFontCtl.reset();
      detailFontCtl = null;
    }
    cancelSheetAnims();
    // Hand the time back to the list loop so it resumes where the sheet left off.
    const sv = sheetPoster && sheetPoster.querySelector("video");
    const cv = sheetCover && sheetCover.querySelector("video");
    const thumbVid = sheetCard && sheetCard.querySelector(".ym-thumb-video");
    if (thumbVid) {
      // The time was already handed over in closeDetail() (at close start); just
      // resume so we don't re-seek here and flash a frame.
      const p = thumbVid.play(); if (p && p.catch) p.catch(() => {});
    }
    if (sheetCard) sheetCard.classList.remove("is-open");
    if (sv) { try { sv.pause(); } catch (_) {} }
    if (cv) { try { cv.pause(); } catch (_) {} cv.remove(); }
    if (sheetPoster) sheetPoster.replaceChildren();
    sheetEl.classList.remove("open");
    sheetOpen = false;
    sheetState = "closed";
    sheetCard = null;
  }

  function closeDetail() {
    if (!sheetOpen || sheetState === "closing") return;
    sheetState = "closing";
    const card = sheetCard;
    cancelSheetAnims();
    // Hand the sheet video's time to the list loop NOW, so by the time the morph
    // ends and the loop is revealed it is already in sync — otherwise it briefly
    // shows its old frame first.
    const sheetVid = (sheetPoster && sheetPoster.querySelector("video")) || (sheetCover && sheetCover.querySelector("video"));
    const thumbVid = card && card.querySelector(".ym-thumb-video");
    if (sheetVid && thumbVid && isFinite(sheetVid.currentTime)) {
      try { thumbVid.currentTime = sheetVid.currentTime; } catch (_) {}
    }
    if (!card || reducedMotion() || !sheetEl.animate) { finishCloseDetail(); return; }

    const pr = sheetEl.getBoundingClientRect();
    const from = card.querySelector(".ym-thumb").getBoundingClientRect();
    const to = sheetPoster.getBoundingClientRect();
    const s = from.width / to.width;
    const cardR = 16, posterR = 20;
    const o = { duration: SHEET_CLOSE_DUR, easing: SHEET_EASE_CLOSE, fill: "both" };
    const quick = { duration: 150, easing: "ease-out", fill: "both" };

    sheetAnims = [
      sheetBg.animate([
        { top: "0px", left: "0px", width: pr.width + "px", height: pr.height + "px", borderRadius: "0px" },
        { top: (from.top - pr.top) + "px", left: (from.left - pr.left) + "px", width: from.width + "px", height: from.height + "px", borderRadius: cardR + "px" }
      ], o),
      sheetCover.animate([
        { inset: "-70px", filter: "blur(26px) saturate(1.25)" },
        { inset: "0px", filter: "blur(0px) saturate(1)" }
      ], o),
      sheetScrim.animate([{ opacity: 1 }, { opacity: 0 }], o),
      sheetPoster.animate([
        { transform: "translate(0px,0px) scale(1)", borderRadius: posterR + "px" },
        { transform: "translate(" + (from.left - to.left) + "px," + (from.top - to.top) + "px) scale(" + s + ")", borderRadius: (cardR / s) + "px" }
      ], o),
      sheetText.animate([{ opacity: 1, transform: "translateY(0)" }, { opacity: 0, transform: "translateY(10px)" }], quick),
      sheetCloseBtn.animate([{ opacity: 1 }, { opacity: 0 }], quick)
    ];
    sheetAnims[0].onfinish = finishCloseDetail;
  }

  /* ---- nav button (top-right, before the utility controls) ---- */
  function mountNavButton() {
    if (panelSurface !== PANEL_SURFACE_PAGE) return true;
    const existing = document.getElementById("ym-nav-btn");
    const bar = $("ytmusic-nav-bar");
    // An existing launcher only counts if it is in the live top bar. A fallback
    // created before YTM mounted its nav bar has to move once the bar appears.
    if (existing && bar && bar.contains(existing)) return true;
    if (existing) existing.remove();
    const btn = makeIconButton(ICON_APPS, () => {
      // The hint has done its job the moment they click it.
      clearNavHint();
      // Toggle: the launcher closes an open panel instead of re-opening it

      const isOpen =
        overlay &&
        !overlay.classList.contains("hidden") &&
        !overlay.classList.contains("ym-leaving");
      if (isOpen) closeMarketplace();
      else openMarketplace();
    }, "Aurora Lyrics — Marketplace");
    btn.id = "ym-nav-btn";
    if (bar) {
      const right = $("#right-content", bar) || $(".right-content", bar);
      if (right) {
        // Sit immediately left of Cast, where the other utility controls are.
        // Walk out of YTM's custom-element wrappers so the launcher is a direct
        // child of #right-content (a flex row) rather than a child of Cast.
        const cast = right.querySelector("ytmusic-cast-button, #cast-button");
        let before = cast;
        while (before && before.parentElement && before.parentElement !== right) {
          before = before.parentElement;
        }
        right.insertBefore(
          btn,
          before && before.parentElement === right ? before : right.firstElementChild
        );
        return true;
      }
      const left = $(".left-content", bar) || bar.querySelector("div");
      const logo = $("#mini-guide-logo, a.title-logo, #logo", bar);
      if (left && logo) { left.insertBefore(btn, logo); return true; }
      if (left) { left.insertBefore(btn, left.children[1] || null); return true; }
    }
    btn.classList.add("ym-fallback");
    document.body.appendChild(btn);
    // False keeps applyPanelSurface's retry alive so the fallback can be moved
    // into the nav bar as soon as it exists.
    return false;
  }

  /* ---- popup -> page: flash the launcher ------------------------------------
     The toolbar popup exists only to send people to this button, but it closes
     the instant the pointer moves onto the page — so the hint has to OUTLIVE the
     popup. That is why this is a timed burst rather than a state the popup turns
     on and off: by the time the user's cursor reaches the nav bar, the popup is
     already gone and could not switch anything off. */
  const NAV_HINT_MS = 4300; // just past the CSS animation (0.85s x 5)
  let navHintTimer = 0;

  function clearNavHint() {
    if (navHintTimer) { window.clearTimeout(navHintTimer); navHintTimer = 0; }
    const btn = document.getElementById("ym-nav-btn");
    if (btn) btn.classList.remove("ym-nav-hint");
  }

  function highlightNavButton() {
    if (panelSurface !== PANEL_SURFACE_PAGE) return;
    // Nothing to point at while the marketplace is already open.
    if (overlay && !overlay.classList.contains("hidden")) return;
    let btn = document.getElementById("ym-nav-btn");
    // The nav bar can still be unmounted if the popup opens during page load.
    if (!btn) { mountNavButton(); btn = document.getElementById("ym-nav-btn"); }
    if (!btn) return;
    // Restart cleanly: an animation does not replay while its class is already
    // present, so drop it and force a reflow before re-adding (repeat opens).
    btn.classList.remove("ym-nav-hint");
    void btn.offsetWidth;
    btn.classList.add("ym-nav-hint");
    if (navHintTimer) window.clearTimeout(navHintTimer);
    navHintTimer = window.setTimeout(() => {
      navHintTimer = 0;
      btn.classList.remove("ym-nav-hint");
    }, NAV_HINT_MS);
  }

  // Applies the stored surface after boot and after the toolbar popup changes
  // it. In popup mode the launcher disappears and any open overlay closes; in
  // page mode the launcher is mounted as soon as YouTube's nav bar exists.
  function applyPanelSurface() {
    if (panelSurface === PANEL_SURFACE_PAGE) {
      let tries = 0;
      const iv = setInterval(() => {
        tries++;
        if (mountNavButton() || tries > 30) clearInterval(iv);
      }, 300);
      return;
    }
    const btn = document.getElementById("ym-nav-btn");
    if (btn) btn.remove();
    if (overlay && !overlay.classList.contains("hidden")) closeMarketplace();
  }

  /* ---- diagnostics for the toolbar popup -----------------------------------
     The popup cannot read the page; a content script is the only bridge. So it
     asks for ONE snapshot and renders that — nothing here mutates the page or
     persists anything. Errors are captured because "it broke on this song" is
     useless without the message, and the last few are the only ones a user can
     still see by the time they open the popup. */
  const DIAG_ERROR_MAX = 3;
  const diagErrors = [];
  function recordDiagError(kind, message) {
    const text = String(message == null ? "" : message).replace(/\s+/g, " ").trim().slice(0, 200);
    if (!text) return; // resource load errors carry no message - not ours to report
    diagErrors.push({ kind, text, at: Date.now() });
    if (diagErrors.length > DIAG_ERROR_MAX) diagErrors.shift();
  }
  window.addEventListener("error", (e) => recordDiagError("error", e && e.message), true);
  window.addEventListener("unhandledrejection", (e) => {
    const reason = e && e.reason;
    recordDiagError("promise", reason && reason.message ? reason.message : reason);
  }, true);

  function readPlayerBarTrack() {
    const clean = (el) => (el && el.textContent ? el.textContent.replace(/\s+/g, " ").trim() : "");
    // New bar: one track-info block whose byline is "artist • album • year".
    const mini = document.querySelector("ytmusic-miniplayer");
    if (mini) {
      const byline = mini.querySelector(".ytmusicTrackInfoByline");
      const links = byline ? Array.from(byline.querySelectorAll("a")).map(clean).filter(Boolean) : [];
      const img = mini.querySelector("img.ytmusicTrackInfoThumbnail") || mini.querySelector("img");
      const src = img && (img.currentSrc || img.getAttribute("src"));
      return {
        title: clean(mini.querySelector(".ytmusicTrackInfoTitle")),
        artist: links.length ? links[0] : clean(byline).split("•")[0].trim(),
        art: src && /^https?:/.test(src) ? src : "",
      };
    }
    const bar = document.querySelector("ytmusic-player-bar");
    const byline = bar && bar.querySelector(".byline");
    let artist = "";
    if (byline) {
      const links = Array.from(byline.querySelectorAll("a")).map(clean).filter(Boolean);
      artist = links.length ? links[0] : clean(byline);
    }
    const img = (bar && (bar.querySelector("img.image") || bar.querySelector("img"))) ||
      document.querySelector("#song-image img");
    const src = img && img.getAttribute("src");
    return {
      title: clean(bar && bar.querySelector(".title")),
      artist,
      art: src && /^https?:/.test(src) ? src : "",
    };
  }

  async function buildDiagnostics() {
    const reg = (await getReg()) || {};
    const installed = Object.keys(reg);
    const enabled = installed.filter((id) => reg[id] && reg[id].enabled);
    return {
      version: (chrome.runtime.getManifest && chrome.runtime.getManifest().version) || "",
      url: location.href,
      track: readPlayerBarTrack(),
      // Which renderer the page is actually running, and where the panel lives.
      // The panel class is the only truthful source for Better Lyrics: the body
      // class still says simple when Braccato owns the track.
      renderer: document.querySelector("#ym-sl-panel.BraccatoRenderer")
        ? "braccato"
        : document.body && document.body.classList.contains("amll-active")
          ? "amll"
          : "standard",
      panel: !!document.querySelector("#ym-sl-panel"),
      fullscreen: !!document.querySelector(".ym-sl-fs-overlay"),
      addons: {
        installed: installed.length,
        enabled: enabled.length,
        names: enabled.map((id) => (findAvail(id) || {}).name || id),
      },
      error: diagErrors.length ? diagErrors[diagErrors.length - 1] : null,
      // Layout bugs are almost always size-dependent, and the popup cannot see
      // the page's viewport (its own is the popup's).
      viewport: window.innerWidth + " x " + window.innerHeight,
      dpr: window.devicePixelRatio || 1,
    };
  }

  /* ---- messages from the popup and the standalone panel ---- */
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    const winter = changes[EXT_SETTINGS_KEY];
    if (winter && winter.oldValue?.["ytmod-winter"]?.lights !== winter.newValue?.["ytmod-winter"]?.lights) {
      setWinterGarlandLights(winter.newValue?.["ytmod-winter"]?.lights);
    }
    if (!changes[PANEL_SURFACE_KEY]) return;
    panelSurface = normalizePanelSurface(changes[PANEL_SURFACE_KEY].newValue);
    applyPanelSurface();
  });

  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (!msg) return;
    if (msg.type === "ytmod-open") openMarketplace();
    else if (msg.type === "ytmod-hint-nav") highlightNavButton();
    else if (msg.type === "ytmod-setEnabled") {
      // The panel lists the whole catalogue, so "on" for something that was never
      // installed has to install it: setEnabled() returns early for an id with no
      // registry entry, and the switch would flip back with nothing to show for it.
      getReg()
        .then((reg) => (reg && reg[msg.id] ? setEnabled(msg.id, msg.on) : (msg.on ? install(msg.id) : null)))
        .then(() => { renderSection(true); sendResponse({ ok: true }); })
        .catch(() => sendResponse({ ok: false }));
      return true;
    }
    else if (msg.type === "ytmod-install" && typeof msg.id === "string") {
      install(msg.id)
        .then(() => { renderSection(true); sendResponse({ ok: true }); })
        .catch(() => sendResponse({ ok: false }));
      return true;
    }
    else if (msg.type === "ytmod-saveSettings" && typeof msg.id === "string") {
      saveExtensionSettings(msg.id, msg.values || {})
        .then(() => {
          postExtensionSettings(msg.id, msg.values || {});
          renderSection(true);
          sendResponse({ ok: true });
        })
        .catch(() => sendResponse({ ok: false }));
      return true;
    }
    else if (msg.type === "ytmod-uninstall" && typeof msg.id === "string") {
      uninstall(msg.id)
        .then(() => { renderSection(true); sendResponse({ ok: true }); })
        .catch(() => sendResponse({ ok: false }));
      return true;
    }
    else if (msg.type === "ytmod-performance") {
      choosePerformanceMode(msg.mode)
        .then(() => sendResponse({ ok: true }))
        .catch(() => sendResponse({ ok: false }));
      return true;
    }
    else if (msg.type === "ytmod-ping") {
      sendResponse({ ok: true, surface: panelSurface });
    }
    else if (msg.type === "ytmod-addons") {
      // The popup's Add-ons tab: the WHOLE catalogue, not only what is installed,
      // so the list is the same set the marketplace shows. "installed" is what
      // separates a row that would install from one that would just switch on.
      getReg()
        .then((reg) => {
          // Apple Music Style is a page with no on/off switch of its own (it is on
          // by default), so listing it here would offer a switch that does not
          // correspond to anything the marketplace shows.
          const items = AVAILABLE.filter((ext) => ext.id !== APPLE_THEME_ID).map((ext) => ({
            id: ext.id,
            name: ext.name || ext.id,
            category: ext.category || "Extensions",
            installed: !!(reg && reg[ext.id]),
            enabled: !!(reg && reg[ext.id] && reg[ext.id].enabled),
            soon: !!ext.comingSoon,
          }));
          sendResponse({ items });
        })
        .catch(() => sendResponse(null));
      return true;
    }
    else if (msg.type === "ytmod-diagnostics") {
      // Async reply: keep the channel open, and never leave the popup hanging
      // on a rejected promise (it would show "checking" forever).
      buildDiagnostics()
        .then((snapshot) => sendResponse(snapshot))
        .catch(() => sendResponse(null));
      return true;
    }
  });

  /* ---- update notice ------------------------------------------------------
     Chrome owns the install step: an extension cannot install its own update,
     so this only ever INFORMS the user.

     Two modes:
       "updated"   - the running version changed since we last looked. Notes come
                     from the BUNDLED changelog.json, so this works offline and
                     can never be wrong about its own version.
       "available" - a newer version exists upstream. A bundled file only knows
                     about itself, so this needs the network: it reads the SAME
                     changelog.json from its raw GitHub URL.

     Every failure is silent on purpose. Offline, rate limited, or a private repo
     all mean "show nothing" — never a broken or empty card. */
  const UPDATE_STORAGE_KEY = "ytmod_update_state";
  const UPDATE_CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;
  const UPDATE_REMOTE_URL = "https://raw.githubusercontent.com/xyrodriv/Aurora-Lyrics-/main/changelog.json";
  const UPDATE_REPO_URL = "https://github.com/xyrodriv/Aurora-Lyrics-";
  const UPDATE_FETCH_TIMEOUT_MS = 6000;

  // Persistent top-bar banner (the "waiting for update" notice). Separate from
  // the dismissible popup: this stays until the installed version catches up.
  let updateIndicatorEl = null;
  let updateIndicatorPosIv = null;
  let lastAvailableRelease = null;

  // safeStorageSet takes the payload object itself, so the state has to be
  // nested under its key here. Writing it flat silently stored top-level
  // `lastSeenVersion`, which the getter below never read back — every load
  // looked like a first run and the notice never fired.
  const saveUpdateState = (state) => safeStorageSet({ [UPDATE_STORAGE_KEY]: state });

  function runningVersion() {
    try {
      const v = chrome.runtime.getManifest().version;
      return typeof v === "string" && v ? v : null;
    } catch (err) {
      return null; // orphaned content script: the extension was reloaded
    }
  }

  // Numeric compare, never string compare: "0.5.10" must sort above "0.5.9".
  function compareVersions(a, b) {
    const pa = String(a || "").split(".");
    const pb = String(b || "").split(".");
    for (let i = 0; i < 3; i++) {
      const na = parseInt(pa[i], 10) || 0;
      const nb = parseInt(pb[i], 10) || 0;
      if (na !== nb) return na > nb ? 1 : -1;
    }
    return 0;
  }

  function releaseList(changelog) {
    return changelog && Array.isArray(changelog.releases) ? changelog.releases : [];
  }

  function findRelease(changelog, version) {
    return releaseList(changelog).find((r) => r && r.version === version) || null;
  }

  function newestRelease(changelog) {
    let best = null;
    for (const r of releaseList(changelog)) {
      if (!r || typeof r.version !== "string") continue;
      if (!best || compareVersions(r.version, best.version) > 0) best = r;
    }
    return best;
  }

  async function readBundledChangelog() {
    try {
      const url = chrome.runtime.getURL("changelog.json");
      const res = await fetch(url, { cache: "no-store" });
      alDebug("update check: changelog fetch " + url + " -> " + res.status);
      if (!res.ok) return null;
      return await res.json();
    } catch (err) {
      alDebug("update check: changelog fetch threw " + ((err && err.message) || err));
      return null;
    }
  }

  async function readRemoteChangelog() {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), UPDATE_FETCH_TIMEOUT_MS);
      const res = await fetch(UPDATE_REMOTE_URL, { cache: "no-store", signal: ctrl.signal });
      clearTimeout(timer);
      if (!res.ok) return null;
      return await res.json();
    } catch (err) {
      return null;
    }
  }

  /* Release notes use a deliberately small Markdown subset: **bold**,
     *italic*, `code` and [label](https://url) links. It is parsed into DOM
     nodes rather than HTML, so a release note still cannot inject markup into
     YouTube Music. The same helper paints the modal and the Changelogs page. */
  function appendUpdateText(parent, raw, depth) {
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
        const link = h("a", {
          href: match[2],
          target: "_blank",
          rel: "noopener noreferrer",
        });
        appendUpdateText(link, match[1], (depth || 0) + 1);
        parent.appendChild(link);
      } else if (match[3]) {
        const strong = h("strong");
        appendUpdateText(strong, match[3], (depth || 0) + 1);
        parent.appendChild(strong);
      } else if (match[4]) {
        parent.appendChild(h("code", { text: match[4] }));
      } else if (match[5]) {
        const em = h("em");
        appendUpdateText(em, match[5], (depth || 0) + 1);
        parent.appendChild(em);
      }
      last = re.lastIndex;
    }
    if (last < text.length) {
      parent.appendChild(document.createTextNode(text.slice(last)));
    }
  }

  function updateReleaseDate(value) {
    if (typeof value !== "string" || !value) return "";
    const date = new Date(value + "T00:00:00");
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  }

  let updateModalOpen = false;
  function showUpdateModal(opts) {
    if (updateModalOpen) return false;
    const release = opts.release || {};
    const version = opts.version || release.version || "";
    const isUpdated = opts.mode === "updated";
    const dismiss = typeof opts.onDismiss === "function" ? opts.onDismiss : null;
    let closed = false;

    let overlay = null;
    const previousFocus = document.activeElement;
    // aria-modal promises the page behind is unavailable. Without this trap Tab
    // walked straight into the YouTube Music page behind the card.
    const focusables = () => overlay ? Array.from(overlay.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )).filter((el) => el.getClientRects().length) : [];
    const onKey = (e) => {
      if (e.key === "Escape") { close(); return; }
      if (e.key !== "Tab" || !overlay) return;
      const items = focusables();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      const outside = !overlay.contains(active);
      if (e.shiftKey && (outside || active === first)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (outside || active === last)) {
        e.preventDefault();
        first.focus();
      }
    };
    const close = () => {
      if (closed) return;
      closed = true;
      document.removeEventListener("keydown", onKey);
      if (overlay && overlay.isConnected) {
        const cardEl = overlay.querySelector(".ym-upd-card");
        if (cardEl) cardEl.classList.add("ym-upd-leaving");
        overlay.classList.add("ym-upd-leaving");
        const remove = (event) => {
          // animationend bubbles: a child (the card's own leaving animation)
          // must not remove the overlay mid-close.
          if (event && event.target !== overlay) return;
          overlay.removeEventListener("animationend", remove);
          if (overlay && overlay.isConnected) overlay.remove();
        };
        overlay.addEventListener("animationend", remove);
        setTimeout(remove, 400); // fallback in case animationend never fires
      }
      updateModalOpen = false;
      if (previousFocus && previousFocus.isConnected && typeof previousFocus.focus === "function") {
        try { previousFocus.focus({ preventScroll: true }); } catch (_) {}
      }
    };
    const dismissAndClose = () => {
      close();
      if (dismiss) Promise.resolve(dismiss()).catch(() => {});
    };

    const body = h("div", { class: "ym-upd-body" });
    const sections = [["New", release.features], ["Fixed", release.fixes]]
      .map((entry) => ({
        title: entry[0],
        items: Array.isArray(entry[1])
          ? entry[1].filter((item) => typeof item === "string" && item.trim())
          : [],
      }))
      .filter((section) => section.items.length);

    const aside = h("aside", { class: "ym-upd-aside" });
    if (version) {
      aside.appendChild(h("div", { class: "ym-upd-vmeta" },
        h("span", { class: "ym-upd-vlabel", text: isUpdated ? "Installed version" : "Available version" }),
        h("strong", { class: "ym-upd-ver", text: "v" + version }),
        release.date ? h("span", { class: "ym-upd-date", text: updateReleaseDate(release.date) }) : null
      ));
    }
    const links = h("div", { class: "ym-upd-links" });
    links.appendChild(h("a", {
      class: "ym-upd-link ym-upd-discord",
      href: REPORT_DISCORD_URL,
      target: "_blank",
      rel: "noopener noreferrer",
      title: "Join the Aurora Lyrics Discord",
    }, svgIcon(MK_DISCORD_PATH), h("span", { text: "Join the Discord" })));
    links.appendChild(h("a", {
      class: "ym-upd-link",
      href: UPDATE_REPO_URL,
      target: "_blank",
      rel: "noopener noreferrer",
      title: isUpdated ? "Read the release notes on GitHub" : "View this release on GitHub",
    }, svgIcon(ICON_GITHUB), h("span", { text: isUpdated ? "Release notes on GitHub" : "View on GitHub" })));
    aside.appendChild(links);

    if (!isUpdated) {
      aside.appendChild(h("p", { class: "ym-upd-hint", text:
        "Chrome installs updates on its own, usually within a few hours. " +
        "There's nothing to install yourself." }));
    }
    body.appendChild(aside);

    const notes = h("div", { class: "ym-upd-notes" });
    if (sections.length) {
      for (const section of sections) {
        const ul = h("ul", { class: "ym-upd-list" });
        for (const item of section.items) {
          const li = h("li");
          appendUpdateText(li, item);
          ul.appendChild(li);
        }
        notes.appendChild(h("section", { class: "ym-upd-block" },
          h("div", { class: "ym-upd-blockhead" },
            h("p", { class: "ym-upd-sect", text: section.title })
          ), ul));
      }
    } else if (!release.title) {
      notes.appendChild(h("p", { class: "ym-upd-empty", text: "No release notes for this version yet." }));
    }
    // A release whose notes are only its title (no New/Fixed bullets) must not
    // leave an empty padded block under that title.
    if (notes.childElementCount) body.appendChild(notes);

    const ok = h("button", { class: "ym-upd-btn primary", type: "button",
      text: isUpdated ? "Got it" : "OK" });
    ok.addEventListener("click", dismissAndClose);
    const foot = h("div", { class: "ym-upd-foot" },
      h("p", { class: "ym-upd-foot-note", text: isUpdated
        ? "Thanks for using Aurora Lyrics."
        : "You can keep listening while Chrome updates." }),
      ok
    );

    const x = h("button", { class: "ym-upd-close", type: "button", title: "Close", "aria-label": "Close" });
    x.appendChild(svgIcon(ICON_CLOSE));
    x.addEventListener("click", dismissAndClose);

    const heading = h("div", { class: "ym-upd-heading" },
      h("h2", { class: "ym-upd-title", text: isUpdated ? "Aurora Lyrics updated" : "Updating soon" }),
      release.title ? h("p", { class: "ym-upd-sub", text: release.title }) : null
    );
    ensurePanelFont();
    // A release whose notes are only its title has no second column to fill, so
    // the card drops the notes/aside split and reads as one deliberate block.
    const cardClass = "ym-upd-card " + (isUpdated ? "is-updated" : "is-available") +
      (sections.length ? "" : " is-notes-empty");
    const card = h("div", { class: cardClass, role: "dialog", "aria-modal": "true",
      "aria-label": isUpdated ? "Aurora Lyrics updated" : "A newer version of Aurora Lyrics is on the way" },
      h("div", { class: "ym-upd-head" }, heading, x),
      body,
      foot
    );

    overlay = h("div", { class: "ym-upd-overlay" }, card);
    // Clicks on the overlay (but not bubbled from the card) dismiss — replaces
    // the old backdrop element the dark overlay used to provide.
    overlay.addEventListener("click", (e) => { if (e.target === overlay) dismissAndClose(); });
    document.body.appendChild(overlay);
    updateModalOpen = true;
    document.addEventListener("keydown", onKey);
    ok.focus();
    return true;
  }

  async function runUpdateCheck() {
    const version = runningVersion();
    if (!version) return;
    const state = (await safeStorageGet(UPDATE_STORAGE_KEY, {})) || {};
    const dismissed = Array.isArray(state.dismissed) ? state.dismissed : [];
    // A pending update is shown as a persistent top-bar banner, separate from
    // the dismissible popup. It stays until the installed version catches up.
    if (state.pendingUpdate) {
      if (compareVersions(state.pendingUpdate, version) > 0) {
        showUpdateIndicator(state.pendingUpdate);
      } else {
        await saveUpdateState(Object.assign({}, state, { pendingUpdate: null, pendingRelease: null }));
        hideUpdateIndicator();
      }
    }
    // console.debug is hidden unless the console filter is set to Verbose, so
    // this stays out of the way for real users but is there when diagnosing.
    alDebug("update check: running v" + version +
      ", previously seen " + (state.lastSeenVersion || "nothing"));

    // First run on this profile: record the version and stay quiet. Otherwise
    // every existing user would get an "updated" card the day this ships.
    if (!state.lastSeenVersion) {
      alDebug("update check: first run, recording v" + version + " and staying quiet");
      await saveUpdateState(Object.assign({}, state, { lastSeenVersion: version }));
      return;
    }

    if (state.lastSeenVersion !== version) {
      const release = findRelease(await readBundledChangelog(), version);
      await saveUpdateState(Object.assign({}, state, { lastSeenVersion: version }));
      alDebug("update check: changelog entry for v" + version + " -> " + (release ? "found" : "MISSING"));
      if (release) {
        showUpdateModal({ mode: "updated", version: version, release: release });
      } else {
        alDebug("changelog.json has no entry for v" + version);
      }
      return;
    }

    const now = Date.now();
    if (Number.isFinite(state.lastCheckAt) && now - state.lastCheckAt < UPDATE_CHECK_INTERVAL_MS) return;

    const latest = newestRelease(await readRemoteChangelog());
    if (!latest) {
      await saveUpdateState(Object.assign({}, state, { lastCheckAt: now }));
      return;
    }
    if (compareVersions(latest.version, version) <= 0) {
      await saveUpdateState(Object.assign({}, state, { lastCheckAt: now }));
      return;
    }
    if (dismissed.indexOf(latest.version) !== -1) {
      await saveUpdateState(Object.assign({}, state, { lastCheckAt: now }));
      return;
    }
    await saveUpdateState(Object.assign({}, state, {
      lastCheckAt: now,
      pendingUpdate: latest.version,
      pendingRelease: latest
    }));
    lastAvailableRelease = latest;
    showUpdateIndicator(latest.version);
    showUpdateModal({
      mode: "available",
      version: latest.version,
      release: latest,
      onDismiss: async () => {
        const s = (await safeStorageGet(UPDATE_STORAGE_KEY, {})) || {};
        const d = Array.isArray(s.dismissed) ? s.dismissed : [];
        if (d.indexOf(latest.version) === -1) d.push(latest.version);
        if (d.length > 12) d.splice(0, d.length - 12);
        await saveUpdateState(Object.assign({}, s, { dismissed: d }));
      }
    });
  }

  function showUpdateIndicator(version) {
    if (updateIndicatorEl) return;
    const banner = h("div", {
      class: "ym-upd-banner",
      role: "status",
      "aria-label": "A newer version of Aurora Lyrics is on the way",
      title: "A newer version of Aurora Lyrics is on the way - Chrome installs it automatically, or restart Chrome to fetch now"
    });
    const logo = h("div", { class: "ym-upd-banner-logo", "aria-hidden": "true" });
    try {
      const logoSrc = chrome.runtime.getURL("assets/manifest-logo.webp");
      const pre = new Image();
      pre.onload = () => { logo.style.backgroundImage = 'url("' + logoSrc + '")'; };
      pre.onerror = () => {};
      pre.src = logoSrc;
    } catch (_) {}
    const text = h("div", { class: "ym-upd-banner-text" },
      h("div", { class: "ym-upd-banner-title", text: "Update soon" }),
      h("div", { class: "ym-upd-banner-sub", text: "v" + version })
    );
    banner.appendChild(logo);
    banner.appendChild(text);
    const closeBtn = h("button", {
      class: "ym-upd-banner-close",
      type: "button",
      "aria-label": "Dismiss update reminder",
      title: "Dismiss",
      text: "×"
    });
    closeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      dismissUpdateIndicator();
    });
    banner.appendChild(closeBtn);
    banner.addEventListener("click", openAvailableFromIndicator);
    document.body.appendChild(banner);
    updateIndicatorEl = banner;
    // The YTM nav bar (and thus #ym-nav-btn) may not be mounted yet when this
    // fires during boot — runUpdateCheck runs immediately while mountNavButton
    // retries on an interval. Position now, and retry until the button exists.
    if (!positionBanner(banner)) {
      let tries = 0;
      updateIndicatorPosIv = setInterval(() => {
        tries++;
        if (positionBanner(banner) || tries > 40) {
          clearInterval(updateIndicatorPosIv);
          updateIndicatorPosIv = null;
        }
      }, 300);
    }
  }

  // Place the banner just LEFT of the waffle, same height. Returns true once the
  // nav button is found and positioned, false if it isn't mounted yet.
  function positionBanner(banner) {
    const nav = document.getElementById("ym-nav-btn");
    if (!nav) return false;
    try {
      const r = nav.getBoundingClientRect();
      banner.style.top = Math.round(r.top) + "px";
      banner.style.right = (window.innerWidth - r.left + 8) + "px";
      return true;
    } catch (_) {
      banner.style.top = "16px";
      banner.style.right = "16px";
      return true;
    }
  }

  async function openAvailableFromIndicator() {
    let s = {};
    try { s = (await safeStorageGet(UPDATE_STORAGE_KEY, {})) || {}; } catch (_) {}
    const rel = s.pendingRelease || lastAvailableRelease;
    if (!rel) return;
    showUpdateModal({
      mode: "available",
      version: rel.version,
      release: rel,
      onDismiss: async () => {
        const cur = (await safeStorageGet(UPDATE_STORAGE_KEY, {})) || {};
        const d = Array.isArray(cur.dismissed) ? cur.dismissed : [];
        if (d.indexOf(rel.version) === -1) d.push(rel.version);
        if (d.length > 12) d.splice(0, d.length - 12);
        await saveUpdateState(Object.assign({}, cur, { dismissed: d }));
      }
    });
  }

  // The x shrinks while it is HELD, which the stylesheet does with :active, so
  // the dip happens during the click instead of after it.
  // All that is left here is the chip's fade once the click lands.
  function animateBannerOut(banner, done) {
    if (!banner || typeof banner.animate !== "function" || reducedMotion()) { done(); return; }
    let closed = false;
    const finish = () => {
      if (closed) return;
      closed = true;
      done();
    };
    const anim = banner.animate(
      [{ opacity: 1 }, { opacity: 0 }],
      { duration: 300, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" }
    );
    anim.onfinish = finish;
    window.setTimeout(finish, 420); // in case the tab is backgrounded mid-fade
  }

  function hideUpdateIndicator() {
    if (updateIndicatorPosIv) { clearInterval(updateIndicatorPosIv); updateIndicatorPosIv = null; }
    const el = updateIndicatorEl;
    updateIndicatorEl = null;
    if (!el || !el.parentNode) return;
    animateBannerOut(el, () => { if (el.parentNode) el.parentNode.removeChild(el); });
  }

  // Dismiss the persistent banner for good: hide it and clear the pending state
  // (plus record the version as dismissed) so neither the banner nor the modal
  // re-surfaces for this version on the next load.
  async function dismissUpdateIndicator() {
    hideUpdateIndicator();
    try {
      const s = (await safeStorageGet(UPDATE_STORAGE_KEY, {})) || {};
      const d = Array.isArray(s.dismissed) ? s.dismissed : [];
      if (s.pendingUpdate && d.indexOf(s.pendingUpdate) === -1) d.push(s.pendingUpdate);
      if (d.length > 12) d.splice(0, d.length - 12);
      await saveUpdateState(Object.assign({}, s, { pendingUpdate: null, pendingRelease: null, dismissed: d }));
    } catch (_) {}
  }

  /* ---- remember last watch-page tab (always on) ----
     YTM always reopens on its default tab; it never restores the tab you were
     last on. This remembers the last tab you selected (Up next / Lyrics /
     Related / ...) in chrome.storage.local and re-selects it on each new video.
     Intentionally NOT a snippet: wants this as general, always-on behaviour
     with no toggle. The tab is matched by label first, then by index, so it
     survives the Lyrics tab mounting a beat after the page settles. */
  const LAST_TAB_KEY = "ytmod_last_watch_tab";

  function isWatchPage() {
    try {
      return /(\/watch([?#]|$)|[?&]v=)/.test(location.href);
    } catch (e) {
      return false;
    }
  }
  function watchTabBar() {
    return (
      document.querySelector("ytmusic-player-page tp-yt-paper-tabs.tab-header-container") ||
      document.querySelector("ytmusic-player-page tp-yt-paper-tabs") ||
      document.querySelector("tp-yt-paper-tabs.tab-header-container") ||
      document.querySelector("tp-yt-paper-tabs")
    );
  }
  function watchTabs() {
    const bar = watchTabBar();
    if (!bar) return null;
    const tabs = Array.from(bar.querySelectorAll("tp-yt-paper-tab"));
    return tabs.length ? { bar, tabs } : null;
  }
  function tabLabel(tab) {
    return (tab.getAttribute("name") || (tab.textContent || "").trim()).toLowerCase();
  }
  function currentVideoId() {
    try {
      const u = new URL(location.href);
      return u.searchParams.get("v") || u.pathname;
    } catch (e) {
      return location.href;
    }
  }

  let rltAppliedFor = null; // video id we've already applied the remembered tab for
  let rltSaveEnabled = false; // only record user changes AFTER we've applied
  let rltPending = null; // remembered identity we still want to apply
  let rltLoading = false; // guards the async storage read

  function rltSelect(tab) {
    try { tab.click(); } catch (e) {}
  }
  function rltApplyRemembered() {
    if (!isWatchPage()) {
      rltAppliedFor = null;
      rltSaveEnabled = false;
      rltPending = null;
      return;
    }
    const found = watchTabs();
    if (!found) return;
    const id = currentVideoId();
    if (rltAppliedFor === id && !rltPending) return;
    if (!rltPending && !rltLoading) {
      rltLoading = true;
      safeStorageGet(LAST_TAB_KEY, null).then((saved) => {
        rltLoading = false;
        if (!saved) {
          rltAppliedFor = id;
          rltSaveEnabled = true;
          return;
        }
        rltPending = saved;
        rltTryApply();
      });
      return;
    }
    rltTryApply();
  }
  function rltTryApply() {
    const found = watchTabs();
    if (!found) return;
    const { tabs } = found;
    const id = currentVideoId();
    let target = null;
    if (rltPending && typeof rltPending === "object") {
      target =
        tabs.find((t) => tabLabel(t) === rltPending.label) ||
        (rltPending.index >= 0 && tabs[rltPending.index] ? tabs[rltPending.index] : null);
    } else if (typeof rltPending === "string") {
      target = tabs.find((t) => tabLabel(t) === rltPending);
    }
    if (!target) {
      // Remembered tab not present yet (e.g. the Lyrics tab mounts after load).
      // Keep pending so navigation / the observer re-applies when it shows, but
      // let the user override in the meantime.
      rltSaveEnabled = true;
      return;
    }
    if (target.classList.contains("iron-selected")) {
      rltPending = null;
      rltAppliedFor = id;
      rltSaveEnabled = true;
      return;
    }
    rltSaveEnabled = false; // suppress the select we are about to trigger
    rltSelect(target);
    rltPending = null;
    rltAppliedFor = id;
    setTimeout(() => { rltSaveEnabled = true; }, 0);
  }
  function rltOnSelect(e) {
    if (!rltSaveEnabled) return;
    const tab = e && e.detail && e.detail.item;
    if (!tab || typeof tab.matches !== "function" || !tab.matches("tp-yt-paper-tab")) return;
    const found = watchTabs();
    if (!found) return;
    const identity = { label: tabLabel(tab), index: found.tabs.indexOf(tab) };
    rltPending = null;
    rltAppliedFor = currentVideoId();
    safeStorageSet({ [LAST_TAB_KEY]: identity });
  }
  /* ---- song view: the tab capsule's geometry ------------------------------
     paper-tabs positions its selection bar with a percentage transform, which
     can draw a line but never a capsule: scaleX turns the corner radius into an
     ellipse. The capsule itself is CSS; it only needs the selected tab's real
     box, published here as two custom properties. Re-measured on every
     selection, resize and player-page rebuild — a couple of layout reads, and
     only while the lever is on. */
  function songTabGeometry() {
    if (!ytPrefs.songTabs) return;
    const strip = watchTabBar();
    if (!strip) return;
    const selected =
      strip.querySelector("tp-yt-paper-tab.iron-selected") ||
      strip.querySelector('tp-yt-paper-tab[aria-selected="true"]');
    // Zero width means the strip is still hidden (mini player, page building).
    if (!selected || !selected.offsetWidth) return;
    strip.style.setProperty("--ym-song-tab-x", selected.offsetLeft + "px");
    strip.style.setProperty("--ym-song-tab-w", selected.offsetWidth + "px");
  }

  function rltBindBar() {
    const bar = watchTabBar();
    if (bar && !bar.__rltBound) {
      bar.addEventListener("iron-select", rltOnSelect);
      // Separate listener: the capsule must follow even the programmatic
      // re-select this module does, which is deliberately not saved.
      bar.addEventListener("iron-select", () => {
        songTabGeometry();
        requestAnimationFrame(songTabGeometry);
      });
      bar.__rltBound = true;
      songTabGeometry();
    }
  }
  function initRememberLastWatchTab() {
    rltBindBar();
    rltApplyRemembered();
    const root = document.querySelector("ytmusic-player-page") || document.body;
    if (root) {
      let obsRaf = 0;
      const obs = new MutationObserver(() => {
        if (obsRaf) return;
        obsRaf = setTimeout(() => {
          obsRaf = 0;
          rltBindBar();
          rltApplyRemembered();
          songTabGeometry();
        }, 250);
      });
      obs.observe(root, { childList: true, subtree: true });
    }
    window.addEventListener("resize", songTabGeometry);
    document.addEventListener("yt-navigate-finish", () => {
      rltAppliedFor = null;
      rltSaveEnabled = false;
      rltPending = null;
      rltApplyRemembered();
      songTabGeometry();
    });
    window.addEventListener("popstate", () => {
      rltAppliedFor = null;
      rltSaveEnabled = false;
      rltPending = null;
      rltApplyRemembered();
    });
  }

  /* ---- song view: the layout switcher -------------------------------------
     The player page is one flex row — #main-panel (cover or video) and
     #side-panel (tabs + the panel under them) — and the four layouts are that
     row's geometry, nothing else. Three of them are classes on <html> (see
     applyYtPrefs); this module is only the control that picks one.

     It is a pill in the empty band above both panels, NOT a fifth tab. Two
     reasons: paper-tabs sizes its labels with `fit-container`, so a foreign
     child inside #tabsContent would be measured into the selection geometry;
     and in "Cover art only" the tab column that would hold it does not exist,
     which would leave the switcher invisible in the one layout it cannot be
     left from. The pill is anchored to ytmusic-player-page (already a
     positioned element, and the parent of both panels), so it survives all
     four. */
  let songLayoutEl = null;
  let songLayoutBtn = null;
  let songLayoutMenu = null;

  // Each layout gets a 22×16 diagram: lyrics as text lines, the picture as a
  // filled block. Drawn rather than described, because the label alone cannot
  // say which side the cover ends up on.
  function songLayoutGlyph(id) {
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 22 16");
    svg.setAttribute("class", "ym-song-layout-glyph");
    svg.setAttribute("aria-hidden", "true");
    const block = (x, y, w, hgt, cls) => {
      const r = document.createElementNS(NS, "rect");
      r.setAttribute("x", x);
      r.setAttribute("y", y);
      r.setAttribute("width", w);
      r.setAttribute("height", hgt);
      r.setAttribute("rx", "1.5");
      r.setAttribute("class", cls);
      svg.appendChild(r);
    };
    if (id === "split") {
      block(1, 3, 8, 1.8, "ln");
      block(1, 7.1, 8, 1.8, "ln");
      block(1, 11.2, 5.5, 1.8, "ln");
      block(11.5, 2, 9.5, 12, "art");
    } else if (id === "lyrics") {
      block(1, 2.6, 20, 1.8, "ln");
      block(1, 7.1, 20, 1.8, "ln");
      block(1, 11.6, 13.5, 1.8, "ln");
    } else if (id === "art") {
      block(2, 1.5, 18, 13, "art");
    } else {
      block(1, 2, 12, 12, "art");
      block(15.5, 3, 5.5, 1.8, "ln");
      block(15.5, 7.1, 5.5, 1.8, "ln");
      block(15.5, 11.2, 3.5, 1.8, "ln");
    }
    return svg;
  }

  function songLayoutOutside(event) {
    if (songLayoutEl && !songLayoutEl.contains(event.target)) songLayoutOpen(false);
  }

  function songLayoutOnKey(event) {
    if (event.key !== "Escape") return;
    songLayoutOpen(false);
    if (songLayoutBtn) songLayoutBtn.focus();
  }

  function songLayoutOpen(on) {
    if (!songLayoutEl || !songLayoutMenu || !songLayoutBtn) return;
    on = on === true;
    songLayoutMenu.hidden = !on;
    songLayoutBtn.setAttribute("aria-expanded", on ? "true" : "false");
    songLayoutEl.classList.toggle("open", on);
    // Document-level listeners exist only while the menu is open, so the page
    // pays nothing for a control most people open once.
    document.removeEventListener("pointerdown", songLayoutOutside, true);
    document.removeEventListener("keydown", songLayoutOnKey, true);
    if (!on) return;
    document.addEventListener("pointerdown", songLayoutOutside, true);
    document.addEventListener("keydown", songLayoutOnKey, true);
    const current = songLayoutMenu.querySelector('[aria-checked="true"]') ||
      songLayoutMenu.querySelector("[data-layout]");
    if (current && current.focus) current.focus();
  }

  /* ---- motion -------------------------------------------------------------
     A layout change is a hard cut in CSS: a panel goes `display: none`, the
     other takes its place, and `order` swaps instantly — none of those can be
     transitioned. So the transition is split in two beats, and each half is a
     property that CAN be:

       1. the panel that is leaving DISSOLVES first (opacity + blur) while the
          layout is still the old one, so the thing being removed never moves;
       2. the layout is applied, then whatever is visible SHARPENS into place
          from a little blurred + dimmed, which covers the geometry jump.

     A swap where both panels stay (default <-> lyrics-left) has nothing to
     dissolve: the same two panels change places, so they SLIDE past each other
     instead (a FLIP in songLayoutSlideIntoPlace). Nothing fades there — nothing
     is appearing or disappearing. */
  const SONG_LAYOUT_DISSOLVE_MS = 300;
  const SONG_LAYOUT_REBUILD_MS = 220;
  const SONG_LAYOUT_SLIDE_MS = 420;
  const SONG_LAYOUT_ENTER_MS = 520;
  const SONG_LAYOUT_MOTION_CLASSES = [
    "ym-song-panel-dissolve",
    "ym-song-panel-settle",
    "ym-song-panel-enter",
    "ym-song-panel-swap",
  ];

  let songLayoutSwapTimer = 0;
  let songLayoutReleaseFrame = 0;
  let songLayoutEnterTimer = 0;
  let songLayoutCleanupTimer = 0;
  let songLayoutReleaseTimer = 0;

  function songLayoutPanels() {
    const content = $("ytmusic-player-page > .content") || $("#player-page > .content");
    if (!content) return null;
    return {
      main: content.querySelector(":scope > #main-panel"),
      side: content.querySelector(":scope > #side-panel"),
    };
  }

  function songLayoutVisible(panel) {
    return !!panel && getComputedStyle(panel).display !== "none";
  }

  // Cancels an in-flight transition and strips its classes, so a second pick
  // can never inherit half a dissolve or a stale offset.
  function songLayoutStopMotion() {
    if (songLayoutSwapTimer) {
      clearTimeout(songLayoutSwapTimer);
      songLayoutSwapTimer = 0;
    }
    if (songLayoutReleaseFrame && window.cancelAnimationFrame) {
      window.cancelAnimationFrame(songLayoutReleaseFrame);
    }
    songLayoutReleaseFrame = 0;
    if (songLayoutEnterTimer) {
      clearTimeout(songLayoutEnterTimer);
      songLayoutEnterTimer = 0;
    }
    if (songLayoutCleanupTimer) {
      clearTimeout(songLayoutCleanupTimer);
      songLayoutCleanupTimer = 0;
    }
    if (songLayoutReleaseTimer) {
      clearTimeout(songLayoutReleaseTimer);
      songLayoutReleaseTimer = 0;
    }
    const panels = songLayoutPanels();
    if (!panels) return;
    for (const panel of [panels.main, panels.side]) {
      if (!panel) continue;
      panel.classList.remove(...SONG_LAYOUT_MOTION_CLASSES);
      panel.style.removeProperty("transform");
    }
  }

  /* The mirror swap (default <-> lyrics-left) has nothing to dissolve — the
     same two panels change places. `order` cannot be transitioned, so this is
     a FLIP: the layout is applied, each panel is offset back to where it just
     was with a transform, and the transform is released so the stylesheet's
     transition carries it home. Both slide at once, in opposite directions. */
  function songLayoutSlideIntoPlace(moves) {
    const sliding = [];
    for (const move of moves) {
      if (!move.panel) continue;
      const dx = Math.round(move.from.left - move.panel.getBoundingClientRect().left);
      if (Math.abs(dx) < 1) continue;
      move.panel.style.transform = "translateX(" + dx + "px)";
      sliding.push(move.panel);
    }
    if (!sliding.length) return;
    // One layout read so the offset is the position that paints.
    void sliding[0].offsetWidth;
    for (const panel of sliding) panel.classList.add("ym-song-panel-swap");
    const settle = () => {
      for (const panel of sliding) panel.style.removeProperty("transform");
    };
    const cleanup = () => {
      for (const panel of sliding) {
        panel.classList.remove("ym-song-panel-swap");
        panel.style.removeProperty("transform");
      }
    };
    if (window.requestAnimationFrame) {
      songLayoutReleaseFrame = window.requestAnimationFrame(() => {
        songLayoutReleaseFrame = window.requestAnimationFrame(settle);
      });
    } else {
      window.setTimeout(settle, 16);
    }
    // The class holds the transition; it outlives the motion (and is the
    // deadline if the tab never produces frames).
    if (songLayoutCleanupTimer) clearTimeout(songLayoutCleanupTimer);
    songLayoutCleanupTimer = window.setTimeout(() => {
      songLayoutCleanupTimer = 0;
      cleanup();
    }, SONG_LAYOUT_SLIDE_MS + 280);
  }

  // Adds the start state, lets the browser paint it once, then removes it so
  // the base transition carries both panels to their real look. Without the
  // two frames the class is added and removed inside one style recalc and the
  // transition never runs.
  function songLayoutReleaseMotion(panels, className) {
    const list = panels.filter((panel) => panel && songLayoutVisible(panel));
    if (!list.length) return;
    for (const panel of list) panel.classList.add(className);
    const release = () => {
      songLayoutReleaseFrame = 0;
      for (const panel of list) panel.classList.remove(className);
    };
    if (window.requestAnimationFrame) {
      songLayoutReleaseFrame = window.requestAnimationFrame(() => {
        songLayoutReleaseFrame = window.requestAnimationFrame(release);
      });
    } else {
      window.setTimeout(release, 16);
    }
    // A hidden or throttled tab can go a long time without a frame, and these
    // classes hold a half-faded panel on screen — so the release also has a
    // deadline. Removing a class that is already gone is a no-op.
    if (songLayoutReleaseTimer) clearTimeout(songLayoutReleaseTimer);
    songLayoutReleaseTimer = window.setTimeout(() => {
      songLayoutReleaseTimer = 0;
      release();
    }, 700);
  }

  /* A panel that was `display: none` has no previous rendered style, and a
     transition between "not rendered" and "rendered" is exactly the case
     browsers skip — which is why a panel arriving from "cover art only" used to
     snap in with no fade. A keyframe ANIMATION starts on the first frame the
     element is rendered, so the arrival is a real animation, not a transition. */
  function songLayoutPlayEnter(panels) {
    const list = panels.filter((panel) => panel && songLayoutVisible(panel));
    if (!list.length) return;
    for (const panel of list) {
      panel.classList.remove("ym-song-panel-enter");
      // Reflow so a repeat play of the same class restarts instead of being a no-op.
      void panel.offsetWidth;
      panel.classList.add("ym-song-panel-enter");
    }
    if (songLayoutEnterTimer) clearTimeout(songLayoutEnterTimer);
    songLayoutEnterTimer = window.setTimeout(() => {
      songLayoutEnterTimer = 0;
      for (const panel of list) panel.classList.remove("ym-song-panel-enter");
    }, SONG_LAYOUT_ENTER_MS);
  }

  function songLayoutSet(id) {
    const next = songLayoutNormalized(id);
    const reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const panels = songLayoutPanels();
    if (ytPrefs.songLayout === next && !songLayoutSwapTimer) {
      syncSongLayoutPicker();
      return;
    }
    songLayoutStopMotion();
    // The pill answers the click immediately; the page follows, and on the
    // animated path it follows once the outgoing panel has dissolved.
    ytPrefs.songLayout = next;
    syncSongLayoutPicker();

    const commit = () => {
      songLayoutSwapTimer = 0;
      applyYtPrefs();
      saveYtPrefs();
      syncSongLayoutPicker();
    };

    if (!panels || !panels.main || !panels.side || reduced) {
      commit();
      return;
    }

    const before = { main: songLayoutVisible(panels.main), side: songLayoutVisible(panels.side) };
    // What the next layout shows. "lyrics only" keeps the tab column and drops
    // the cover; "cover art only" is the mirror of that; the other two show both.
    const after = { main: next !== "lyrics", side: next !== "art" };
    const leaving = [];
    const arriving = [];
    const moved = [];
    for (const key of ["main", "side"]) {
      if (before[key] && !after[key]) leaving.push(panels[key]);
      else if (!before[key] && after[key]) arriving.push(panels[key]);
      else if (before[key] && after[key]) moved.push(panels[key]);
    }

    if (leaving.length) {
      // One beat: the panel that is going dissolves in the layout it still
      // belongs to, so it never has to move anywhere first.
      for (const panel of leaving) panel.classList.add("ym-song-panel-dissolve");
      songLayoutSwapTimer = window.setTimeout(() => {
        commit();
        for (const panel of leaving) panel.classList.remove("ym-song-panel-dissolve");
        // The survivor only changed geometry (a column that widens, a column
        // that slides over): it sharpens back rather than sliding, because a
        // width cannot be transitioned. A panel that was hidden ARRIVES.
        songLayoutReleaseMotion(moved, "ym-song-panel-settle");
        songLayoutPlayEnter(arriving);
      }, SONG_LAYOUT_DISSOLVE_MS);
      return;
    }

    if (arriving.length) {
      // Nothing leaves, but the arrangement changes shape (one panel has to
      // appear and the other grows or shrinks by hundreds of pixels). The
      // survivors dip for a beat, the layout swaps while they are soft, and
      // the new panel animates in — the alternative is a hard width jump.
      for (const panel of moved) panel.classList.add("ym-song-panel-settle");
      songLayoutSwapTimer = window.setTimeout(() => {
        commit();
        for (const panel of moved) panel.classList.remove("ym-song-panel-settle");
        songLayoutPlayEnter(arriving);
      }, SONG_LAYOUT_REBUILD_MS);
      return;
    }

    // Both panels stay and only change places: nothing fades, they slide.
    const beforeRects = {
      main: panels.main.getBoundingClientRect(),
      side: panels.side.getBoundingClientRect(),
    };
    commit();
    songLayoutSlideIntoPlace(moved.map((panel) => ({
      panel,
      from: beforeRects[panel === panels.main ? "main" : "side"],
    })));
  }

  /* The pill belongs to the tab strip, so it sits at that strip's right edge
     rather than the page's. In "lyrics only" the column is narrower than the
     page and centred — a page-anchored pill would float hundreds of pixels away
     from the tabs it opens. With no strip on screen ("cover art only") the
     stylesheet's page-padding default is the fallback, which is where the pill
     already sits in the two-column layouts. */
  function syncSongLayoutAnchor() {
    if (!songLayoutEl) return;
    const page = songLayoutEl.parentElement;
    const strip = $("ytmusic-player-page #side-panel > tp-yt-paper-tabs");
    if (!page || !strip || !strip.offsetWidth) {
      songLayoutEl.style.removeProperty("right");
      return;
    }
    const pageBox = page.getBoundingClientRect();
    const stripBox = strip.getBoundingClientRect();
    songLayoutEl.style.right = Math.max(0, Math.round(pageBox.right - stripBox.right)) + "px";
  }

  function syncSongLayoutPicker() {
    if (!songLayoutEl) return;
    const active = songLayoutNormalized(ytPrefs.songLayout);
    const entry = SONG_LAYOUTS.find((layout) => layout.id === active) || SONG_LAYOUTS[0];
    const name = songLayoutBtn.querySelector(".ym-song-layout-name");
    if (name) name.textContent = entry.label;
    const slot = songLayoutBtn.querySelector(".ym-song-layout-glyph-slot");
    if (slot) {
      slot.textContent = "";
      slot.appendChild(songLayoutGlyph(active));
    }
    for (const item of Array.from(songLayoutMenu.querySelectorAll("[data-layout]"))) {
      item.setAttribute("aria-checked", item.getAttribute("data-layout") === active ? "true" : "false");
    }
    songLayoutBtn.setAttribute("aria-label", "Song view layout: " + entry.label);
    syncSongLayoutAnchor();
  }

  function buildSongLayoutPicker() {
    songLayoutBtn = h("button", {
      class: "ym-song-layout-btn",
      type: "button",
      "aria-haspopup": "true",
      "aria-expanded": "false",
      title: "Song view layout",
    });
    songLayoutBtn.appendChild(h("span", { class: "ym-song-layout-glyph-slot" }));
    songLayoutBtn.appendChild(h("span", { class: "ym-song-layout-name" }));
    const chevron = svgIcon(ICON_CHEVRON);
    chevron.setAttribute("class", "ym-song-layout-chev");
    songLayoutBtn.appendChild(chevron);

    songLayoutMenu = h("div", { class: "ym-song-layout-menu", role: "menu", hidden: "" });
    for (const layout of SONG_LAYOUTS) {
      const item = h("button", {
        class: "ym-song-layout-item",
        type: "button",
        role: "menuitemradio",
        "aria-checked": "false",
        "data-layout": layout.id,
      });
      item.appendChild(songLayoutGlyph(layout.id));
      item.appendChild(h("span", { class: "ym-song-layout-text" },
        h("span", { class: "ym-song-layout-item-label", text: layout.label }),
        h("span", { class: "ym-song-layout-item-hint", text: layout.hint })
      ));
      item.addEventListener("click", () => {
        songLayoutSet(layout.id);
        songLayoutOpen(false);
        if (songLayoutBtn) songLayoutBtn.focus();
      });
      songLayoutMenu.appendChild(item);
    }

    songLayoutEl = h("div", { class: "ym-song-layout" }, songLayoutBtn, songLayoutMenu);
    songLayoutBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      songLayoutOpen(songLayoutMenu.hidden);
    });
    return songLayoutEl;
  }

  // Mounted on every player-page rebuild, and cheap when it is already there:
  // a connected parent element short-circuits before touching the DOM.
  function ensureSongLayoutPicker() {
    if (!isWatchPage()) return;
    const page = $("#player-page") || $("ytmusic-player-page");
    if (!page) return;
    if (!songLayoutEl) {
      buildSongLayoutPicker();
      syncSongLayoutPicker();
    }
    if (songLayoutEl.parentElement !== page) page.appendChild(songLayoutEl);
    // The strip moves when the layout does (and on resize), so the anchor is
    // re-measured here as well as on a pick.
    syncSongLayoutAnchor();
  }

  function initSongLayoutPicker() {
    ensureSongLayoutPicker();
    const root = $("ytmusic-player-page") || document.body;
    let raf = 0;
    new MutationObserver(() => {
      if (raf) return;
      raf = window.setTimeout(() => {
        raf = 0;
        ensureSongLayoutPicker();
      }, 250);
    }).observe(root, { childList: true, subtree: true });
    window.addEventListener("resize", ensureSongLayoutPicker);
    document.addEventListener("yt-navigate-finish", () => {
      ensureSongLayoutPicker();
      syncSongLayoutPicker();
    });
  }

  /* ---- boot ---- */
  /* ---- current artwork as a custom property -------------------------------
     A theme cannot read an <img> src from CSS, so the cover URL is published as
     --ym-art on the root element and a theme turns it into a backdrop:
         background-image: var(--ym-art)
     The selector chain above runs on every observed mutation; the property is
     written only when the URL actually changes, so a settled track writes
     nothing at all.
     Aurora Bloom paints its own canvas backdrop and ignores it, so the property
     is inert until a theme asks for it. */
  let publishedArtUrl = "";
  function publishArtUrl() {
    const img =
      document.querySelector("ytmusic-miniplayer img.ytmusicTrackInfoThumbnail") ||
      document.querySelector("ytmusic-miniplayer img") ||
      document.querySelector("ytmusic-player-bar img.image") ||
      document.querySelector("ytmusic-player-bar img") ||
      document.querySelector("ytmusic-player-page #song-image img") ||
      document.querySelector("#song-image img") ||
      document.querySelector("ytmusic-player-page img");
    const src = (img && (img.currentSrc || img.src)) || "";
    if (!src || src === publishedArtUrl) return;
    publishedArtUrl = src;
    document.documentElement.style.setProperty("--ym-art", 'url("' + src + '")');
  }

  /* ---- start with the guide collapsed -------------------------------------
     YouTube Music restores its own guide preference on load, and an expanded
     guide is 240px of Home/Explore eating the page for the whole session. When
     the EXPANDED guide is what rendered, click YTM's own toggle instead of
     hiding nodes: the click runs through the component, so its internal model,
     the page offsets and the button's aria-expanded stay in agreement, and the
     animation still plays.

     This runs ONCE per page load and stops as soon as the state is right, so
     expanding the guide by hand later in the session is respected. Polling is
     needed because the guide renders after the player does; 12 tries is about
     five seconds, after which the layout is settled either way. */
  function startGuideCollapsed() {
    let tries = 0;
    const timer = setInterval(() => {
      tries++;
      const expanded = document.querySelector("#guide-wrapper");
      const mini = document.querySelector("#mini-guide");
      const isExpanded =
        expanded &&
        expanded.offsetWidth > 100 &&
        getComputedStyle(expanded).visibility !== "hidden";
      if (isExpanded) {
        const button =
          document.querySelector("ytmusic-nav-bar #guide-button") ||
          document.querySelector("#guide-button");
        if (button && typeof button.click === "function") {
          button.click();
          clearInterval(timer);
          console.debug("[YTMod] guide collapsed on load");
          return;
        }
      } else if (mini && mini.offsetWidth > 0) {
        clearInterval(timer); // already collapsed, nothing to do
        return;
      }
      if (tries >= 12) clearInterval(timer);
    }, 400);
  }
  async function boot() {
    injectPublicAPI(); // expose window.YTMod (page world) before any JS extension loads
    // Keep --ym-art current. The src swap fires on the existing node for most
    // track changes, but YTM replaces the node itself on some navigations, so
    // both childList and src attributes are observed.
    try {
      const artObserver = new MutationObserver(publishArtUrl);
      artObserver.observe(document.body, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ["src"],
      });
    } catch (_) {}
    publishArtUrl();
    startGuideCollapsed();
    // The stored value can still turn them off; this early start is only so the
    // default (on) paints without waiting for storage.
    if (ytPrefs.customIcons) ytStartPlayerIcons();
    const reg = await getReg();
    let registryChanged = false;
    for (const removedId of ["ytmod-rose", "ytmod-compact"]) {
      if (reg[removedId]) {
        delete reg[removedId];
        registryChanged = true;
      }
    }
    // Generic sweep for every OTHER row the catalog no longer knows. Deleting an
    // add-on from AVAILABLE (as the discord-presence attempt was) leaves its
    // installed record behind: applyExtension() bails on an unknown id so nothing
    // loads, the marketplace has no card to uninstall it from, and every count
    // (home "installed", the popup's add-on line) keeps including a phantom that
    // shows up as a bare id. Its settings and background go with it, exactly as a
    // real uninstall would.
    for (const id of Object.keys(reg)) {
      if (findAvail(id)) continue;
      delete reg[id];
      registryChanged = true;
      try { await removeExtensionSettings(id); } catch (_) {}
      try { await bgDel(id); } catch (_) {}
      console.debug("[YTMod] dropped orphaned add-on record:", id);
    }
    // First-run seeding: the core add-ons install and enable themselves on a
    // fresh profile, so a new user gets the full experience without opening the
    // Marketplace. Lyrics and the Bloom backdrop were the two it shipped with;
    // Aurora Flow and Centered home joined them on — they are the
    // motion and the home layout the rest of the defaults assume. Runs once per
    // browser profile (ytmod_defaults_seeded flag); afterwards the user's own
    // install/uninstall choices are always respected.
    const defaultsSeeded = !!(await safeStorageGet("ytmod_defaults_seeded", false));
    if (!defaultsSeeded) {
      for (const id of [
        "ytmod-spicy-lyrics",
        "ytmod-dynamic",
        "ytmod-smooth-motion",
        "snippet-centered-home",
      ]) {
        if (!reg[id]) {
          const ext = findAvail(id);
          reg[id] = {
            enabled: defaultEnabledFor(ext),
            version: (ext && ext.version) || "?",
            installedAt: Date.now(),
          };
          registryChanged = true;
        }
      }
      await new Promise((res) => chrome.storage.local.set({ ytmod_defaults_seeded: true }, res));
    }
    // Animated Artwork ships AFTER that seeding, so a profile that has already
    // run it would never see the card. Its own one-shot key installs it once for
    // existing profiles; turning it off later is never overridden, because the
    // flag stays set.
    const animatedArtSeeded = !!(await safeStorageGet("ytmod_animated_art_seeded", false));
    if (!animatedArtSeeded) {
      const animatedArt = findAvail("ytmod-animated-art");
      if (animatedArt && !reg["ytmod-animated-art"]) {
        reg["ytmod-animated-art"] = {
          enabled: true,
          version: animatedArt.version || "?",
          installedAt: Date.now(),
        };
        registryChanged = true;
      }
      await new Promise((res) => chrome.storage.local.set({ ytmod_animated_art_seeded: true }, res));
    }
    if (registryChanged) await setReg(reg);
    // BEFORE the add-ons mount: a Low mode that suspends one of them must not
    // start it first and tear it down a tick later. Same read the Settings page
    // uses, and it is memoised, so this costs nothing.
    await applyPerformanceRestrictions(await loadPerformanceMode());
    // Re-read: the governor writes the registry when it switches an add-on off,
    // and mounting from the pre-governor copy would start it anyway.
    const bootReg = await getReg();
    for (const id in bootReg) if (bootReg[id].enabled) applyExtension(id, true);
    // view / density / floating are PINNED (toolbar removed) and
    // the card is CENTRED: the old dragged position is deliberately NOT restored,
    // so an accidental header drag cannot leave the panel stranded in a corner.
    // Before buildMarketplace(), so the Settings page never paints a stale mode.
    await loadPerformanceMode();
    // Applied to <html> before the panel exists, because the YouTube page's two
    // settings are page-wide and must be right on the FIRST paint (the panel can
    // stay closed for the whole session).
    await loadYtPrefs();
    panelSurface = normalizePanelSurface(await safeStorageGet(PANEL_SURFACE_KEY, PANEL_SURFACE_PAGE));
    // The popup's Embedded UI switch is the user-facing control; the surface key
    // is its content-script mirror. Honour the switch at boot too, so a tab
    // refreshed before the popup is opened still gets the waffle (or not).
    // No stored switch (fresh install) leaves the page surface in place.
    const embeddedUi = await safeStorageGet("ytmod_popup_embedded", null);
    if (embeddedUi === false) panelSurface = PANEL_SURFACE_PAGE;
    else if (embeddedUi === true) panelSurface = PANEL_SURFACE_POPUP;
    buildMarketplace();
    applyPanelSurface();

    // The compact toolbar panel can ask for the full page panel on a freshly
    // opened YouTube Music tab. The flag is one-shot: read it, clear it, open.
    if (await safeStorageGet("ytmod_open_panel_once", false)) {
      await safeStorageSet({ ytmod_open_panel_once: false });
      openMarketplace();
    }

    // Fire-and-forget: never block the marketplace on a network round trip.
    runUpdateCheck();

    // Always-on personalisation: reopen the watch-page tab you last used.
    initRememberLastWatchTab();
    // Always-on, too: the layout of the player page, from a pill beside the tabs.
    initSongLayoutPicker();

    alLog("booted v" + (runningVersion() || "unknown"));
  }

  if (document.readyState === "complete" || document.readyState === "interactive") setTimeout(boot, 600);
  else window.addEventListener("load", () => setTimeout(boot, 600));
})();
