/* Shared catalogue and motion helpers.

   Every timing and easing here is lifted from src/content/content.js so the
   mockups move exactly like the shipped panel:
     mkAnimateIn  stagger 540ms / 40 + i*54 / cubic-bezier(.34,1.4,.5,1)
     mkOut        180ms / cubic-bezier(.65,0,.35,1), translateY(14) + blur(6)
     mkGrowIn     420ms / cubic-bezier(.22,1,.36,1) height 0 -> natural
     mkListIn     340ms / i*20 / cubic-bezier(.34,1.3,.5,1) horizontal
     shell        fade .26s in, .24s out
*/
(function () {
  "use strict";

  var EASE = {
    shell: "cubic-bezier(.2,.7,.3,1)",
    close: "cubic-bezier(.4,0,1,1)",
    in: "cubic-bezier(.34,1.4,.5,1)",
    out: "cubic-bezier(.65,0,.35,1)",
    grow: "cubic-bezier(.22,1,.36,1)",
    spring: "cubic-bezier(.34,1.56,.64,1)",
    list: "cubic-bezier(.34,1.3,.5,1)"
  };

  var ADDONS = [
    {
      id: "aurora-lyrics", name: "Aurora Lyrics", group: "Extensions", version: "0.2.0",
      installed: true, on: true,
      line: "Word-by-word lyrics in the Lyrics tab",
      desc: "Draws the lyrics of whatever is playing and lights each word as it is sung. Karaoke tracks render through Spicy, line-synced tracks through the Apple Music engine, so both kinds sit correctly against the music.",
      settings: [
        { kind: "range", key: "size", label: "Lyric size", note: "Scales the lyrics, not the page.", min: 0.75, max: 6, step: 0.05, value: 1.3, mul: 100 },
        { kind: "toggle", key: "smooth", label: "Smooth scrolling", note: "Glides to the active line instead of jumping to it.", value: true },
        { kind: "toggle", key: "translate", label: "English translation of foreign lyrics", note: "Runs on your device. The language pack downloads only when a foreign line appears.", value: true },
        { kind: "toggle", key: "whole", label: "Join syllables into words", value: false },
        { kind: "toggle", key: "shade", label: "Dark shade behind lyrics", value: false }
      ]
    },
    {
      id: "aurora-bloom", name: "Aurora Bloom", group: "Themes", version: "1.0.0",
      installed: true, on: true,
      line: "The playing track as a full-page backdrop",
      desc: "Paints the cover art across the page as a slow field of colour, and borrows its colour for the player bar. Music videos stay on the artwork rather than sampling the video.",
      settings: [
        { kind: "range", key: "brightness", label: "Brightness", min: 0.5, max: 1.2, step: 0.01, value: 0.60 },
        { kind: "range", key: "saturation", label: "Saturation", min: 0.5, max: 2.5, step: 0.05, value: 1.2 },
        { kind: "range", key: "blur", label: "Blur passes", note: "Softer field, more GPU work.", min: 2, max: 8, step: 1, value: 6 },
        { kind: "toggle", key: "coverOnly", label: "Cover art only", note: "Never sample the live video.", value: false },
        { kind: "toggle", key: "accent", label: "Artwork colour on the player bar", value: true }
      ]
    },
    {
      id: "aurora-flow", name: "Aurora Flow", group: "Themes", version: "1.0.0",
      installed: true, on: true,
      line: "Smooth motion across the site",
      desc: "Softens the transitions YouTube Music makes abruptly: page changes, panel slides, search suggestions, and the hover states between them.",
      settings: []
    },
    {
      id: "centered-home", name: "Centered home", group: "Snippets", version: "0.1.0",
      installed: true, on: true,
      line: "Centred home headers and chips",
      desc: "Centres the section headers and the filter chips on the home page. One alignment change, applied everywhere it shows up.",
      settings: []
    },
    {
      id: "apple-music", name: "Apple Music Style", group: "Themes", version: "1.0.0",
      installed: true, on: false, builtin: true,
      line: "A frosted player bar and a wider lyrics column",
      desc: "A look assembled from switches rather than a stylesheet. Each one changes YouTube Music the moment you touch it, so there is nothing to install and nothing to reload.",
      settings: [
        { kind: "toggle", key: "bar", label: "Frosted player bar", value: true },
        { kind: "toggle", key: "column", label: "Wider lyrics column", value: true },
        { kind: "toggle", key: "type", label: "Spicy typeface", value: true }
      ]
    },
    {
      id: "sleep-timer", name: "Sleep Timer", group: "Extensions", version: "1.0.0",
      installed: false, on: false,
      line: "Fades out, then pauses",
      desc: "Pick how long until the fade starts, how long the fade takes, and whether playback pauses once it reaches silence. The countdown sits in the player bar where the music is.",
      settings: []
    },
    {
      id: "pip-lyrics", name: "PiP Lyrics", group: "Extensions", version: "1.0.0",
      installed: false, on: false,
      line: "Lyrics in an always-on-top window",
      desc: "Moves the live lyrics into a floating window that stays above other windows, with the same word highlighting as the tab.",
      settings: []
    },
    {
      id: "next-up", name: "Next Up", group: "Extensions", version: "2.0.0",
      installed: false, on: false,
      line: "What plays next, in the player bar",
      desc: "A chip in the player bar with the next track's artwork and title. Click it to skip straight to that track.",
      settings: [
        { kind: "toggle", key: "art", label: "Show the cover art", value: true }
      ]
    },
    {
      id: "song-notes", name: "Song Notes", group: "Extensions", version: "1.0.0",
      installed: false, on: false,
      line: "Notes for a song, kept locally",
      desc: "One plain-text note per track, stored in your browser and keyed to the video. The button grows a mark when the song you are on already has one.",
      settings: []
    },
    {
      id: "track-toast", name: "Track-change notification", group: "Snippets", version: "0.1.0",
      installed: false, on: false,
      line: "A toast when a new track starts",
      desc: "Shows the song, artist and cover art whenever a new track starts, so you can see what came on without looking at the player.",
      settings: []
    },
    {
      id: "npv-panel", name: "Now Playing panel", group: "Snippets", version: "0.1.0",
      installed: false, on: false,
      line: "A side rail with live lyrics",
      desc: "Pins a rail to the right of the page with the current track, cover art and a lyrics dock underneath. It collapses to a thin edge when you want the space back.",
      settings: [
        { kind: "toggle", key: "ambient", label: "Ambient background", value: true }
      ]
    }
  ];

  function reduced() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function byId(id) {
    for (var i = 0; i < ADDONS.length; i++) if (ADDONS[i].id === id) return ADDONS[i];
    return null;
  }

  function running() {
    return ADDONS.filter(function (a) { return a.installed && a.on; });
  }

  /* mkAnimateIn: children rise in one after another. fill:backwards so nothing
     is left holding an inline transform once the animation is over. */
  function staggerIn(container) {
    if (!container) return;
    // fadeOut fills forwards, so the container itself is still at opacity 0 when
    // the new content lands. Clearing its animations here is what lets the
    // replacement show; without it the pane renders invisibly.
    if (container.getAnimations) {
      container.getAnimations().forEach(function (anim) { anim.cancel(); });
    }
    if (reduced()) return;
    Array.prototype.forEach.call(container.children, function (child, i) {
      if (!child.animate) return;
      child.animate(
        [{ opacity: 0, transform: "translateY(18px)" }, { opacity: 1, transform: "none" }],
        { duration: 540, delay: 40 + i * 54, easing: EASE.in, fill: "backwards" }
      );
    });
  }

  /* mkOut: the old view blurs away before the new one is rendered. Resolves on
     animationend or a 280ms backstop, same as the extension. */
  function fadeOut(node, dir) {
    return new Promise(function (resolve) {
      if (!node || !node.animate || reduced()) { resolve(); return; }
      var shift = (dir || 1) < 0 ? -14 : 14;
      var finished = false;
      var done = function () { if (finished) return; finished = true; resolve(); };
      var anim = node.animate(
        [
          { opacity: 1, transform: "none", filter: "blur(0px)" },
          { opacity: 0, transform: "translateY(" + shift + "px)", filter: "blur(6px)" }
        ],
        { duration: 180, easing: EASE.out, fill: "forwards" }
      );
      anim.onfinish = done;
      window.setTimeout(done, 280);
    });
  }

  /* mkGrowIn: height 0 -> natural, so the rows below slide instead of jumping. */
  function growIn(node) {
    if (!node || !node.animate || reduced()) return;
    var target = node.offsetHeight;
    if (!target) return;
    node.style.overflow = "hidden";
    var anim = node.animate(
      [{ height: "0px", opacity: 0 }, { height: target + "px", opacity: 1 }],
      { duration: 420, easing: EASE.grow }
    );
    var done = function () { node.style.overflow = ""; };
    anim.onfinish = done;
    window.setTimeout(done, 460);
  }

  /* The shell fade: .26s in, .24s out. */
  function openOverlay(overlay) {
    overlay.hidden = false;
    overlay.classList.remove("closing");
    overlay.classList.remove("opening");
    void overlay.offsetWidth;
    overlay.classList.add("opening");
  }

  function closeOverlay(overlay, after) {
    if (overlay.hidden) return;
    overlay.classList.remove("opening");
    void overlay.offsetWidth;
    overlay.classList.add("closing");
    var finished = false;
    var done = function () {
      if (finished) return;
      finished = true;
      overlay.classList.remove("closing");
      overlay.hidden = true;
      if (after) after();
    };
    overlay.addEventListener("animationend", done, { once: true });
    window.setTimeout(done, 280);
  }

  function pulse(node) {
    if (!node || !node.animate || reduced()) return;
    node.animate([{ transform: "scale(.94)" }, { transform: "scale(1)" }],
      { duration: 260, easing: EASE.in });
  }

  function settingsHTML(addon, opts) {
    opts = opts || {};
    if (!addon.settings.length) {
      return '<p class="quiet">' + (addon.installed
        ? "No settings of its own. Its controls sit where it works, in the player bar."
        : "No settings. Installed, it runs with the defaults that suit most people.") + "</p>";
    }
    return addon.settings.map(function (s) {
      var control;
      if (s.kind === "toggle") {
        control = '<button class="sw" role="switch" aria-checked="' + (s.value ? "true" : "false") +
          '" aria-label="' + s.label + '" data-set="' + addon.id + ":" + s.key + '"></button>';
      } else {
        var pct = ((s.value - s.min) / (s.max - s.min)) * 100;
        var shown = s.mul ? Math.round(s.value * s.mul) + "%" : s.value.toFixed(2);
        control = '<input class="range" type="range" style="--v:' + pct + '%" min="' + s.min +
          '" max="' + s.max + '" step="' + s.step + '" value="' + s.value + '" aria-label="' + s.label +
          '" data-range="' + addon.id + ":" + s.key + '"><span class="range-val" data-out="' +
          addon.id + ":" + s.key + '">' + shown + "</span>";
      }
      return '<div class="set"><div class="set-copy"><span class="set-label">' + s.label + "</span>" +
        (s.note && !opts.terse ? '<span class="set-note">' + s.note + "</span>" : "") +
        '</div><span class="set-ctl">' + control + "</span></div>";
    }).join("");
  }

  /* One handler for every panel: switches, sliders, and the value readout. */
  function bindSettings(root, scope) {
    root.addEventListener("click", function (event) {
      var button = event.target instanceof Element ? event.target.closest("[data-set]") : null;
      if (!button) return;
      var parts = button.dataset.set.split(":");
      var addon = byId(parts[0]);
      if (!addon) return;
      var setting = addon.settings.filter(function (s) { return s.key === parts[1]; })[0];
      if (!setting) return;
      setting.value = !setting.value;
      button.setAttribute("aria-checked", String(setting.value));
    });

    root.addEventListener("input", function (event) {
      var input = event.target;
      if (!(input instanceof Element) || !input.matches("[data-range]")) return;
      var parts = input.dataset.range.split(":");
      var addon = byId(parts[0]);
      if (!addon) return;
      var setting = addon.settings.filter(function (s) { return s.key === parts[1]; })[0];
      if (!setting) return;
      var value = Number(input.value);
      setting.value = value;
      input.style.setProperty("--v", ((value - setting.min) / (setting.max - setting.min)) * 100 + "%");
      var out = scope.querySelector('[data-out="' + input.dataset.range + '"]');
      if (out) out.textContent = setting.mul ? Math.round(value * setting.mul) + "%" : value.toFixed(2);
    });
  }

  window.Aurora = {
    EASE: EASE,
    ADDONS: ADDONS,
    GROUPS: ["Themes", "Extensions", "Snippets"],
    reduced: reduced,
    byId: byId,
    running: running,
    staggerIn: staggerIn,
    fadeOut: fadeOut,
    growIn: growIn,
    openOverlay: openOverlay,
    closeOverlay: closeOverlay,
    pulse: pulse,
    settingsHTML: settingsHTML,
    bindSettings: bindSettings
  };
})();
