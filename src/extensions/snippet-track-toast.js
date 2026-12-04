/*
 * Snippet — "Track-change notification".
 *
 * v0.1.0.
 *
 * A real Windows notification on every track change, with the cover art. That
 * is reachable directly from the page: `new Notification(title, opts)`
 * raises a genuine OS notification, and `icon` takes a URL — so the player bar's
 * own artwork can be passed straight through. No extension permission and no
 * manifest change are needed, because this uses the PAGE's Notification API
 * rather than chrome.notifications.
 *
 * WHAT IT DOES
 *   - watches the watch URL's `v=` param (same signal the pages module already
 *     polls) and fires on change;
 *   - reads the title, artist and artwork out of the player bar;
 *   - raises one notification per change.
 *
 * DELIBERATE CHOICES
 *   - No notification on load. The first track seen only sets the baseline,
 *     otherwise opening the tab would ping you about whatever is already playing.
 *   - NO `tag`. A tagged notification makes Windows UPDATE the existing one in
 *     place: it shows the new song but never pops again. Without a tag, every
 *     change is a fresh, re-alerting notification. To keep them from piling up
 *     when skipping fast, the previous one is closed explicitly on each change
 *     (and on teardown), leaving exactly one visible at a time.
 *   - Permission is asked for on the first real gesture on the page, not at
 *     injection: Chrome only shows the prompt from a user gesture, and this
 *     script is injected from a message handler. Once the answer is denied
 *     there is no re-prompt path, so the snippet stays quiet rather than
 *     fighting it.
 */
(function () {
  "use strict";
  if (window.__ym_track_toast_loaded__) return;
  window.__ym_track_toast_loaded__ = true;

  const EXT_ID = "snippet-track-toast";
  const POLL_MS = 900;

  let armed = false;
  let poll = 0;
  let lastId = "";
  let lastNotification = null;

  function currentId() {
    try {
      return new URL(location.href).searchParams.get("v") || "";
    } catch (e) {
      return "";
    }
  }

  function trackInfo() {
    const mini = document.querySelector("ytmusic-miniplayer");
    if (mini) {
      const pick = (sel) => {
        const el = mini.querySelector(sel);
        return el ? (el.textContent || "").trim() : "";
      };
      const byline = mini.querySelector(".ytmusicTrackInfoByline");
      const firstLink = byline && byline.querySelector("a");
      const img = mini.querySelector("img");
      return {
        title: pick(".ytmusicTrackInfoTitle"),
        artist: (firstLink && firstLink.textContent.trim()) || pick(".ytmusicTrackInfoByline").split("•")[0].trim(),
        art: img && img.src ? img.src : "",
      };
    }
    const bar = document.querySelector("ytmusic-player-bar");
    if (!bar) return null;
    const pick = (sel) => {
      const el = bar.querySelector(sel);
      return el ? (el.textContent || "").trim() : "";
    };
    const img = bar.querySelector("img");
    return {
      title: pick(".title"),
      artist: pick(".byline"),
      art: img && img.src ? img.src : "",
    };
  }

  // Chrome only shows the permission prompt from a real user gesture. Injection
  // is not one, so the request waits for the first click or key press on the
  // page instead of firing from arm() and being refused outright. Once the
  // answer is denied there is no re-prompt, so a settled state is left alone.
  let permissionCleanup = null;

  function askForPermission() {
    if (typeof Notification === "undefined") return;
    if (Notification.permission !== "default") return;
    let stop = null;
    const onGesture = () => {
      if (stop) stop();
      try {
        const pending = Notification.requestPermission();
        if (pending && typeof pending.then === "function") pending.then(() => {}, () => {});
      } catch (e) {}
    };
    stop = () => {
      permissionCleanup = null;
      window.removeEventListener("pointerdown", onGesture, true);
      window.removeEventListener("keydown", onGesture, true);
    };
    permissionCleanup = stop;
    window.addEventListener("pointerdown", onGesture, true);
    window.addEventListener("keydown", onGesture, true);
  }

  function notify(info) {
    try {
      if (typeof Notification === "undefined") return;
      if (Notification.permission !== "granted") return;
      // NO tag, on purpose. A tag makes Windows UPDATE the existing notification
      // in place: the song changes, but it never pops again. Without a tag every
      // change is a fresh notification that actually alerts.
      // To stop them piling up when skipping fast, the previous one is closed
      // explicitly instead — one visible notification, and it re-alerts each time.
      if (lastNotification) {
        try { lastNotification.close(); } catch (e) {}
        lastNotification = null;
      }
      const n = new Notification(info.title || "Now playing", {
        body: info.artist || "",
        icon: info.art || undefined,
      });
      lastNotification = n;
      n.onclick = () => {
        try { window.focus(); n.close(); } catch (e) {}
      };
    } catch (e) {}
  }

  function sync() {
    const id = currentId();
    if (!id || id === lastId) return;
    const first = !lastId;
    lastId = id;
    if (first) {
      // Baseline only — do not announce whatever was already playing.
      return;
    }
    const info = trackInfo();
    if (!info) return;
    notify(info);
  }

  function arm() {
    if (armed) return;
    armed = true;
    askForPermission();
    sync();
    poll = window.setInterval(sync, POLL_MS);
  }

  function teardown() {
    if (!armed) return;
    armed = false;
    window.removeEventListener("message", onMessage);
    if (permissionCleanup) { permissionCleanup(); permissionCleanup = null; }
    if (poll) { window.clearInterval(poll); poll = 0; }
    if (lastNotification) {
      try { lastNotification.close(); } catch (e) {}
      lastNotification = null;
    }
    lastId = "";
    // Cleared last: the host re-injects the script on the next enable.
    window.__ym_track_toast_loaded__ = false;
  }

  function onMessage(event) {
    if (event.source !== window || event.origin !== location.origin) return;
    const data = event.data;
    if (!data || data.id !== EXT_ID) return;
    if (data.type !== "ytmod-ext") return;
    if (data.action === "disable") teardown();
  }

  window.addEventListener("message", onMessage);

  arm();
})();
