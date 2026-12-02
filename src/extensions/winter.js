/* Aurora Lyrics — Winter (add-on)
   ---------------------------------------------------------------------------
   A seasonal layer for YouTube Music. The snow lives on a page-wide background
   layer underneath the app (and inside the fullscreen lyrics overlay), like the
   Kawarp backdrop, so it is present whether or not the add-ons panel is open.
   The add-ons panel owns the garland. Winter manages snow and its preview.

   winter.js is page-world: content.js loads it from the catalog and sends the
   usual ytmod-settings / ytmod-ext messages. All DOM is built with createElement
   / createElementNS, never innerHTML, because YouTube Music enforces Trusted
   Types on the page world too.
   --------------------------------------------------------------------------- */
(() => {
  "use strict";

  // content.js removes the <script> on disable, but the closure can still be
  // alive for a beat. Clear the guard in teardown so a re-enable starts cleanly.
  if (window.__ym_winter_loaded__) return;
  window.__ym_winter_loaded__ = true;

  const EXT_ID = "ytmod-winter";
  const DEFAULTS = {
    pageSnow: true,
    intensity: 0.5,
    wind: 0.2,
    coldLyrics: true,
    coldLyricsAllSongs: false,
    performanceMode: "balanced",
  };
  // Match the regular panel's 14px blur and 56px feather in panel.css.
  const LYRICS_FROST_BLUR = 14;
  const LYRICS_FROST_EDGE = 56;
  const LYRICS_FROST_RADIUS = LYRICS_FROST_BLUR * 3;
  // content.js may spend up to two storage reads (loadPerformanceMode, then
  // getExtensionSettings) before it can answer. Wait beyond both before using
  // defaults.
  const SETTINGS_FALLBACK_MS = 3600;
  const motionPreference = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;

  let enabled = true;
  // Nothing is built until the first settings envelope arrives, so a page load
  // cannot flash a winter layer with the wrong saved values. A short fallback
  // keeps the add-on working if content.js never answers the request.
  let settingsReady = false;
  let settingsTimer = 0;
  let settings = Object.assign({}, DEFAULTS);
  let coldLyricsMode = "off";
  let reduceMotion = !!(motionPreference && motionPreference.matches);

  let overlay = null;
  let panelObserver = null;
  let documentObserver = null;
  let pageHost = null;
  let pageHostObserver = null;
  let fullscreenListener = false;
  let pageHostFrame = 0;
  let pageCanvas = null;
  let pageSnow = null;
  let fullscreenLyrics = null;
  let lyricsFrostFrame = 0;
  let lyricsFrostResize = null;
  let lyricsFrostObserver = null;
  let previewCanvas = null;
  let previewSnow = null;
  let motionListener = null;

  const boolValue = (value, fallback) => {
    if (value == null) return fallback;
    if (typeof value === "string") return !/^(false|0|off|no)$/i.test(value.trim());
    return !!value;
  };
  const unit = (value, fallback) => {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return fallback;
    return Math.max(0, Math.min(1, numeric));
  };
  const normalize = (raw) => {
    const source = raw && typeof raw === "object" ? raw : {};
    return {
      pageSnow: boolValue(source.pageSnow, DEFAULTS.pageSnow),
      intensity: unit(source.intensity, DEFAULTS.intensity),
      wind: unit(source.wind, DEFAULTS.wind),
      coldLyrics: boolValue(source.coldLyrics, DEFAULTS.coldLyrics),
      coldLyricsAllSongs: boolValue(source.coldLyricsAllSongs, DEFAULTS.coldLyricsAllSongs),
      performanceMode: typeof source.performanceMode === "string" ? source.performanceMode : DEFAULTS.performanceMode,
    };
  };

  /* ------------------------------------------------------------------
     Snow
     ------------------------------------------------------------------ */

  function createFrostSprite() {
    const sprite = document.createElement("canvas");
    const radius = LYRICS_FROST_RADIUS;
    sprite.width = sprite.height = radius * 2;
    const ctx = sprite.getContext("2d");
    const gradient = ctx.createRadialGradient(radius, radius, 0, radius, radius, radius);
    for (const [distance, alpha] of [[0, 1], [1 / 3, 0.61], [2 / 3, 0.14], [1, 0]]) {
      gradient.addColorStop(distance, `rgba(236, 248, 255, ${alpha})`);
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, sprite.width, sprite.height);
    return sprite;
  }

  class Snowfall {
    constructor(canvas, baseCount) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.baseCount = baseCount;
      this.densityScale = 1;
      this.intensity = settings.intensity;
      this.wind = settings.wind;
      this.enabled = false;
      this.still = reduceMotion;
      this.flakes = [];
      this.frame = 0;
      this.last = 0;
      this.w = 0;
      this.h = 0;
      this.frost = null;
      this.frostSprite = null;
      this.resize = this.resize.bind(this);
      this.tick = this.tick.bind(this);
      this.observer = null;
      window.addEventListener("resize", this.resize, { passive: true });
      if ("ResizeObserver" in window) {
        this.observer = new ResizeObserver(this.resize);
        this.observer.observe(canvas);
      }
      this.resize();
    }

    resize() {
      if (!this.ctx) return;
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = rect.width;
      this.h = rect.height;
      this.canvas.width = Math.round(rect.width * dpr);
      this.canvas.height = Math.round(rect.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.build();
      if (this.enabled) this.draw();
    }

    flake(anywhere) {
      const width = this.w || 1;
      const height = this.h || 1;
      return {
        x: Math.random() * width,
        y: anywhere ? Math.random() * height : -8,
        r: 1.0 + Math.random() * 2.45,
        speed: 10 + Math.random() * 30,
        drift: (Math.random() - 0.5) * 14,
        alpha: 0.28 + Math.random() * 0.58,
        phase: Math.random() * Math.PI * 2,
        kind: Math.random() < 0.16 ? "flake" : "dot",
      };
    }

    build() {
      const count = Math.round(this.baseCount * this.densityScale * (this.intensity * 1.5));
      this.flakes = Array.from({ length: Math.max(0, count) }, () => this.flake(true));
    }

    setDensityScale(value) {
      if (this.densityScale === value) return;
      this.densityScale = value;
      this.build();
      if (this.enabled) this.draw();
    }

    setIntensity(value) {
      if (this.intensity === value) return;
      this.intensity = value;
      this.build();
      if (this.enabled) this.draw();
    }

    setWind(value) {
      this.wind = value;
    }

    setFrost(bounds) {
      if (!bounds && !this.frost) return;
      this.frost = bounds;
      if (bounds && !this.frostSprite) this.frostSprite = createFrostSprite();
      if (this.still && this.enabled) this.draw();
    }

    setStill(still) {
      this.still = still;
      if (still) {
        this.stop();
        if (this.enabled) this.draw();
      } else if (this.enabled) {
        this.draw();
        this.start();
      }
    }

    setEnabled(value) {
      const next = !!value;
      // Structural mutations and the two attachment helpers can ask for the
      // same state several times. Resizing/building on a repeat restarted the
      // flakes under the pointer, so only a real transition may touch canvas.
      if (this.enabled === next) return;
      this.enabled = next;
      if (!next) {
        this.stop();
        if (this.ctx) this.ctx.clearRect(0, 0, this.w, this.h);
        return;
      }
      this.resize();
      this.draw();
      this.start();
    }

    start() {
      if (this.still || !this.enabled || this.frame) return;
      this.last = performance.now();
      this.frame = requestAnimationFrame(this.tick);
    }

    stop() {
      if (this.frame) cancelAnimationFrame(this.frame);
      this.frame = 0;
    }

    tick(now) {
      if (!this.enabled) {
        this.frame = 0;
        return;
      }
      const delta = Math.min((now - this.last) / 1000, 0.1);
      this.last = now;
      // this.wind is already 0…1; dividing it by 100 again made the old
      // wind slider almost inert. Keep the fall speed and sideways push in
      // real pixels per second so the slider has a visible range.
      const gust = 0.72 + this.wind * 1.55;
      const cross = this.wind * 120;
      for (const flake of this.flakes) {
        flake.y += flake.speed * gust * delta;
        flake.x += (flake.drift + cross) * delta;
        flake.phase += delta * 0.8;
        if (flake.y > this.h + 5) {
          flake.y = -5;
          flake.x = Math.random() * this.w;
        }
        if (flake.x > this.w + 5) flake.x = -5;
        if (flake.x < -5) flake.x = this.w + 5;
      }
      this.draw();
      this.frame = requestAnimationFrame(this.tick);
    }

    draw() {
      if (!this.ctx || !this.w || !this.h) return;
      this.ctx.clearRect(0, 0, this.w, this.h);
      const frost = this.frost;
      const left = frost ? frost.left * this.w : 0;
      const right = frost ? frost.right * this.w : 0;
      const top = frost ? frost.top * this.h : 0;
      const bottom = frost ? frost.bottom * this.h : 0;
      for (const flake of this.flakes) {
        let alpha = flake.alpha * (0.8 + Math.sin(flake.phase) * 0.2);
        if (frost && flake.x > left && flake.x < right && flake.y > top && flake.y < bottom) {
          const x = Math.min(1, (flake.x - left) / LYRICS_FROST_EDGE, (right - flake.x) / LYRICS_FROST_EDGE);
          const y = Math.min(1, (flake.y - top) / LYRICS_FROST_EDGE, (bottom - flake.y) / LYRICS_FROST_EDGE);
          const softness = x * y;
          // A cached blur per flake avoids filtering the video or Kawarp every frame.
          this.ctx.globalAlpha = alpha * softness * flake.r ** 2 / (2 * LYRICS_FROST_BLUR ** 2);
          this.ctx.drawImage(this.frostSprite, flake.x - LYRICS_FROST_RADIUS, flake.y - LYRICS_FROST_RADIUS);
          this.ctx.globalAlpha = 1;
          alpha *= 1 - softness;
          if (!alpha) continue;
        }
        if (flake.kind === "flake") {
          const radius = Math.max(2.1, flake.r * 1.65);
          this.ctx.save();
          this.ctx.translate(flake.x, flake.y);
          this.ctx.rotate(flake.phase * 0.18);
          this.ctx.strokeStyle = "rgba(236, 248, 255, " + (alpha * 0.8) + ")";
          this.ctx.lineWidth = 0.7;
          this.ctx.lineCap = "round";
          for (let arm = 0; arm < 3; arm += 1) {
            const angle = (arm * Math.PI) / 3;
            this.ctx.beginPath();
            this.ctx.moveTo(-Math.cos(angle) * radius, -Math.sin(angle) * radius);
            this.ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
            this.ctx.stroke();
          }
          this.ctx.restore();
          continue;
        }
        this.ctx.beginPath();
        this.ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
        this.ctx.fillStyle = "rgba(236, 248, 255, " + alpha + ")";
        this.ctx.fill();
      }
    }

    destroy() {
      this.stop();
      if (this.ctx) this.ctx.clearRect(0, 0, this.w, this.h);
      if (this.observer) {
        this.observer.disconnect();
        this.observer = null;
      }
      window.removeEventListener("resize", this.resize);
      this.enabled = false;
      this.flakes = [];
    }
  }

  /* ------------------------------------------------------------------
     Panel wiring
     ------------------------------------------------------------------ */

  const panelOpen = () => !!(overlay && !overlay.classList.contains("hidden"));

  // The panel observer watches class attributes. classList.add/remove can touch
  // the attribute even when the token is already in (or absent from) the list,
  // and that write retriggered sync forever in the first integration pass.
  // Only touch the class list when the state actually changes.
  function addClass(node, name) {
    if (node && !node.classList.contains(name)) node.classList.add(name);
  }
  function removeClass(node, name) {
    if (node && node.classList.contains(name)) node.classList.remove(name);
  }

  /* The page snow is deliberately NOT a child of #ym-market. It is a fixed
     background layer under the whole app, like Kawarp, so closing the add-ons
     panel cannot switch it off. The host sits at z-index:-1 and the matching
     html/body classes make the page shell transparent above it. */
  // Kawarp mounts its page background as the first child of ytmusic-app and
  // paints at z-index:-1. Keep the snow in that same stacking context, after
  // the Kawarp host, so both backgrounds are behind the page but snow is not
  // swallowed by Kawarp's opaque fallback. If Kawarp is off, ytmusic-app is
  // still the correct host and the CSS gives the snow a dark base instead.
  //
  // Fullscreen is different: the lyrics add-on moves out to a fixed
  // .ym-sl-fs-overlay above ytmusic-app, whose own opaque background hid the
  // page host. Reparent the same host and canvas into that overlay while it is
  // open (panel.css then makes it transparent and paints it above its Kawarp but
  // below its lyrics). On exit the overlay disappears and the observer puts the
  // host back into ytmusic-app, with the same falling canvas still running.
  function fullscreenOverlay() {
    return document.querySelector(".ym-sl-fs-overlay");
  }

  function pageHostParent() {
    return document.querySelector("ytmusic-app") || document.body;
  }

  // The mutation observer coalesces layout checks through requestAnimationFrame,
  // but native fullscreen can end while that frame is delayed. Move the host
  // synchronously on the fullscreen event, then let the observer handle the
  // overlay's async teardown.
  function onFullscreenChange() {
    if (!enabled || !settingsReady || !settings.pageSnow || !pageHost) return;
    placePageHost();
  }

  function queueLyricsFrost() {
    if (!lyricsFrostFrame) lyricsFrostFrame = requestAnimationFrame(syncLyricsFrost);
  }

  function syncLyricsFrost() {
    lyricsFrostFrame = 0;
    if (!fullscreenLyrics || !pageSnow) return;
    const overlay = fullscreenLyrics.parentElement;
    if (!overlay || overlay.matches(".ym-sl-fs-no-lyrics, .ym-sl-fs-lyrics-hidden")) {
      pageSnow.setFrost(null);
      return;
    }
    const host = pageHost.getBoundingClientRect();
    const pane = fullscreenLyrics.getBoundingClientRect();
    pageSnow.setFrost(host.width && host.height && pane.width && pane.height ? {
      left: (pane.left - host.left) / host.width,
      right: (pane.right - host.left) / host.width,
      top: (pane.top - host.top) / host.height,
      bottom: (pane.bottom - host.top) / host.height,
    } : null);
    // Follow moving layout edges. At rest, observers handle changes without a
    // geometry read in the snow animation loop.
    if (fullscreenLyrics.getAnimations().some((animation) => animation.playState === "running")) {
      queueLyricsFrost();
    }
  }

  function watchFullscreenLyrics(lyrics) {
    if (lyrics === fullscreenLyrics) return;
    if (lyricsFrostFrame) cancelAnimationFrame(lyricsFrostFrame);
    lyricsFrostFrame = 0;
    lyricsFrostResize?.disconnect();
    lyricsFrostObserver?.disconnect();
    lyricsFrostResize = null;
    lyricsFrostObserver = null;
    fullscreenLyrics = lyrics;
    if (!lyrics) {
      pageSnow?.setFrost(null);
      return;
    }
    lyricsFrostResize = new ResizeObserver(queueLyricsFrost);
    lyricsFrostResize.observe(lyrics);
    lyricsFrostResize.observe(pageHost);
    lyricsFrostObserver = new MutationObserver(queueLyricsFrost);
    lyricsFrostObserver.observe(lyrics.parentElement, { attributes: true, attributeFilter: ["class"] });
    queueLyricsFrost();
  }

  function placePageHost() {
    if (!pageHost) return;
    const fullscreen = fullscreenOverlay();
    if (fullscreen) {
      // Sit between the overlay's cover and its lyric column. The host keeps
      // its own canvas, so this move does not restart or clear the snowfall.
      const lyrics = fullscreen.querySelector(":scope > .ym-sl-fs-lyrics");
      if (lyrics) {
        if (pageHost.parentElement !== fullscreen || pageHost.nextElementSibling !== lyrics) {
          fullscreen.insertBefore(pageHost, lyrics);
        }
      } else if (pageHost.parentElement !== fullscreen) {
        fullscreen.appendChild(pageHost);
      }
      watchFullscreenLyrics(lyrics);
      return;
    }
    watchFullscreenLyrics(null);
    const parent = pageHostParent();
    const kawarpHost = document.querySelector(".ym-dynamic-page-bg-host");
    if (kawarpHost && kawarpHost.parentElement === parent) {
      if (pageHost.previousElementSibling !== kawarpHost) {
        parent.insertBefore(pageHost, kawarpHost.nextSibling);
      }
      return;
    }
    if (pageHost.parentElement !== parent) parent.appendChild(pageHost);
  }

  function checkPageHost() {
    pageHostFrame = 0;
    if (!enabled || !settingsReady || !settings.pageSnow) return;
    if (!pageHost || !pageHost.isConnected) ensurePageSnow();
    else placePageHost();
  }

  function watchPageHost() {
    if (pageHostObserver || !document.body) return;
    pageHostObserver = new MutationObserver(() => {
      if (pageHostFrame || !enabled || !settingsReady || !settings.pageSnow) return;
      // The host now lives inside ytmusic-app. A route change can replace that
      // app's children without touching body's direct children, so watch the
      // subtree; coalesce the many content mutations to one layout check.
      pageHostFrame = requestAnimationFrame(checkPageHost);
    });
    pageHostObserver.observe(document.body, { childList: true, subtree: true });
  }

  function ensurePageSnow() {
    if (!document.body) return null;
    if (!pageHost) {
      pageHost = document.createElement("div");
      pageHost.className = "ym-winter-page-bg-host";
      pageHost.setAttribute("aria-hidden", "true");
      pageCanvas = document.createElement("canvas");
      pageCanvas.className = "ym-winter-page-snow";
      pageCanvas.setAttribute("aria-hidden", "true");
      pageHost.appendChild(pageCanvas);
      pageSnow = new Snowfall(pageCanvas, 180);
      pageSnow.setStill(reduceMotion);
      watchPageHost();
      if (!fullscreenListener) {
        document.addEventListener("fullscreenchange", onFullscreenChange);
        fullscreenListener = true;
      }
    }
    placePageHost();
    addClass(document.documentElement, "ym-winter-page-bg-active");
    addClass(document.body, "ym-winter-page-bg-active");
    pageSnow.setIntensity(settings.intensity);
    pageSnow.setWind(settings.wind);
    pageSnow.setDensityScale(settings.performanceMode === "low" ? 0.55 : 1);
    pageSnow.setEnabled(true);
  }

  function removePageSnow() {
    watchFullscreenLyrics(null);
    if (pageHostFrame) {
      cancelAnimationFrame(pageHostFrame);
      pageHostFrame = 0;
    }
    if (pageHostObserver) {
      pageHostObserver.disconnect();
      pageHostObserver = null;
    }
    if (pageSnow) {
      pageSnow.destroy();
      pageSnow = null;
    }
    if (pageHost) {
      pageHost.remove();
      pageHost = null;
    }
    pageCanvas = null;
    removeClass(document.documentElement, "ym-winter-page-bg-active");
    removeClass(document.body, "ym-winter-page-bg-active");
  }

  function syncPageSnow() {
    if (!enabled || !settingsReady) return;
    if (!settings.pageSnow) {
      removePageSnow();
      return;
    }
    ensurePageSnow();
  }

  function ensurePreview() {
    if (!overlay) return;
    const canvas = overlay.querySelector(".ym-winter-preview-snow");
    if (!canvas) {
      if (previewSnow) {
        previewSnow.destroy();
        previewSnow = null;
        previewCanvas = null;
      }
      return;
    }
    if (previewCanvas !== canvas || !previewCanvas || !previewCanvas.isConnected) {
      if (previewSnow) previewSnow.destroy();
      previewCanvas = canvas;
      previewSnow = new Snowfall(canvas, 76);
      previewSnow.setStill(reduceMotion);
    }
    previewSnow.setIntensity(settings.intensity);
    previewSnow.setWind(settings.wind);
    previewSnow.setDensityScale(settings.performanceMode === "low" ? 0.55 : 1);
    const live = overlay.querySelector("[data-winter-preview-live]");
    const label = enabled ? "Live preview" : "Preview";
    if (live && live.textContent !== label) live.textContent = label;
  }

  function applyPreviewSnow() {
    if (!previewSnow) return;
    previewSnow.setEnabled(panelOpen());
  }

  function applySnowValues() {
    for (const engine of [pageSnow, previewSnow]) {
      if (!engine) continue;
      engine.setIntensity(settings.intensity);
      engine.setWind(settings.wind);
      engine.setDensityScale(settings.performanceMode === "low" ? 0.55 : 1);
    }
  }

  function sync() {
    if (!enabled || !settingsReady) return;
    // Page snow is independent of the panel: keep it alive while the panel is
    // closed. The preview runs only while the panel is open.
    syncPageSnow();
    if (!overlay || !overlay.isConnected) return;
    addClass(overlay, "ym-winter-on");
    if (!panelOpen()) {
      if (previewSnow) previewSnow.setEnabled(false);
      return;
    }
    ensurePreview();
    applyPreviewSnow();
  }

  function clearSettingsTimer() {
    if (!settingsTimer) return;
    window.clearTimeout(settingsTimer);
    settingsTimer = 0;
  }

  function syncColdLyrics() {
    const bus = window.YTMod?.bus;
    let next = "off";
    if (enabled && settings.coldLyrics) next = settings.coldLyricsAllSongs ? "all" : "christmas";
    if (!bus || next === coldLyricsMode) return;
    coldLyricsMode = next;
    bus.emit("winter:cold-lyrics", next);
  }

  function applySettings(raw) {
    settings = normalize(raw);
    settingsReady = true;
    clearSettingsTimer();
    syncColdLyrics();
    // Page snow exists even when content.js has not built #ym-market yet (and
    // stays alive after the panel closes).
    syncPageSnow();
    if (!overlay) return;
    applySnowValues();
    sync();
  }

  function waitForSettings() {
    if (settingsReady || settingsTimer) return;
    settingsTimer = window.setTimeout(() => {
      settingsTimer = 0;
      if (settingsReady) return;
      // content.js did not answer. Use the Winter defaults.
      applySettings(DEFAULTS);
    }, SETTINGS_FALLBACK_MS);
  }

  function bindPanel(node) {
    overlay = node;
    if (panelObserver) panelObserver.disconnect();
    // Slider glyphs and other detail changes do not affect the snow preview.
    panelObserver = new MutationObserver((records) => {
      if (!enabled) return;
      const panelChanged = records.some((record) => record.type === "attributes");
      const previewChanged = panelOpen() &&
        overlay.querySelector(".ym-winter-preview-snow") !== previewCanvas;
      if (panelChanged || previewChanged) sync();
    });
    panelObserver.observe(overlay, { attributes: true, attributeFilter: ["class"] });
    const detail = overlay.querySelector(".ym-mk-detail");
    if (detail) panelObserver.observe(detail, { childList: true, subtree: true });
    if (settingsReady) sync();
    else waitForSettings();
  }

  function findPanel() {
    const node = document.getElementById("ym-market");
    if (node) {
      if (documentObserver) {
        documentObserver.disconnect();
        documentObserver = null;
      }
      bindPanel(node);
      return true;
    }
    return false;
  }

  function boot() {
    if (findPanel()) return;
    // findPanel() disconnects and clears documentObserver on success. Calling
    // disconnect here after it has already been cleared threw on every page
    // where the panel appeared after boot.
    documentObserver = new MutationObserver(() => {
      findPanel();
    });
    documentObserver.observe(document.documentElement, { childList: true, subtree: true });
  }



  /* ------------------------------------------------------------------
     Teardown
     ------------------------------------------------------------------ */

  function teardown() {
    enabled = false;
    syncColdLyrics();
    settingsReady = false;
    clearSettingsTimer();
    if (pageHostFrame) {
      cancelAnimationFrame(pageHostFrame);
      pageHostFrame = 0;
    }
    if (fullscreenListener) {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      fullscreenListener = false;
    }
    window.removeEventListener("message", onMessage);
    if (motionPreference && motionListener) {
      if (motionPreference.removeEventListener) motionPreference.removeEventListener("change", motionListener);
      else if (motionPreference.removeListener) motionPreference.removeListener(motionListener);
      motionListener = null;
    }
    if (panelObserver) {
      panelObserver.disconnect();
      panelObserver = null;
    }
    if (documentObserver) {
      documentObserver.disconnect();
      documentObserver = null;
    }
    if (pageHostObserver) {
      pageHostObserver.disconnect();
      pageHostObserver = null;
    }
    removePageSnow();
    if (previewSnow) {
      previewSnow.destroy();
      previewSnow = null;
    }
    previewCanvas = null;
    if (overlay) {
      overlay.classList.remove("ym-winter-on");
      const live = overlay.querySelector("[data-winter-preview-live]");
      if (live) live.textContent = "Preview";
    }
    overlay = null;
    window.__ym_winter_loaded__ = false;
  }

  function onMessage(event) {
    if (event.source !== window || event.origin !== location.origin) return;
    const data = event.data;
    if (!data || data.id !== EXT_ID) return;
    if (data.type === "ytmod-settings") {
      applySettings(data.settings);
      return;
    }
    if (data.type !== "ytmod-ext") return;
    if (data.action === "disable") {
      teardown();
      return;
    }
    if (data.action === "enable") {
      enabled = true;
      if (!overlay) boot();
      else sync();
    }
  }

  function onMotion(event) {
    reduceMotion = event.matches;
    if (pageSnow) pageSnow.setStill(reduceMotion);
    if (previewSnow) previewSnow.setStill(reduceMotion);
  }

  if (motionPreference) {
    motionListener = onMotion;
    if (motionPreference.addEventListener) motionPreference.addEventListener("change", motionListener);
    else if (motionPreference.addListener) motionPreference.addListener(motionListener);
  }

  window.addEventListener("message", onMessage);
  boot();
  waitForSettings();
  try {
    window.postMessage({ type: "ytmod-settings-request", id: EXT_ID }, "*");
  } catch (_) {}
})();
