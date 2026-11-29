// Fullscreen glyphs and motion from 08-fullscreen-controls.jsfrag.

function fsMotionOK() {
  return !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}

const FS_PLAY_MORPH_MS = 260;
const FS_PLAY_PAUSE_SHAPES = [
  { p: [2, 0, 8, 0, 8, 20, 2, 20], r: [2, 2, 2, 2] },
  { p: [10, 0, 16, 0, 16, 20, 10, 20], r: [2, 2, 2, 2] },
];
const FS_PLAY_TRIANGLE_SHAPES = [
  { p: [2, 0, 9.5, 5, 9.5, 15, 2, 20], r: [2.2, 0, 0, 2.2] },
  { p: [6, 2.67, 17, 10, 6, 17.33, 6, 10], r: [0, 3.2, 0, 0] },
];
function fsPlayMorphEase(t) {
  return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}
function fsRoundedQuadPath(points, radii) {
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
function fsDrawPlayMorph(button, t) {
  const paths = button.querySelectorAll(".ym-sl-fs-play-morph");
  if (paths.length < 2) return;
  for (let i = 0; i < 2; i++) {
    const from = FS_PLAY_PAUSE_SHAPES[i];
    const to = FS_PLAY_TRIANGLE_SHAPES[i];
    const points = [];
    const radii = [];
    for (let j = 0; j < 8; j++) {
      points.push(from.p[j] + (to.p[j] - from.p[j]) * t);
    }
    for (let j = 0; j < 4; j++) {
      radii.push(from.r[j] + (to.r[j] - from.r[j]) * t);
    }
    paths[i].setAttribute("d", fsRoundedQuadPath(points, radii));
  }
}
function fsSetPlayMorph(button, action, immediate) {
  if (!button) return;
  const wasPlay = button.dataset.playState === "play";
  button.dataset.playState = action;
  button.setAttribute("aria-label", action === "play" ? "Play" : "Pause");
  const target = action === "play" ? 1 : 0;
  let state = button.__fsPlayMorph;
  if (!state) {
    state = button.__fsPlayMorph = { t: wasPlay ? 1 : 0, raf: 0 };
  }
  if (state.raf) {
    cancelAnimationFrame(state.raf);
    state.raf = 0;
  }
  const from = state.t;
  if (immediate === true || !fsMotionOK() || Math.abs(target - from) < .001) {
    state.t = target;
    fsDrawPlayMorph(button, target);
    return;
  }
  const start = performance.now();
  const step = (now) => {
    if (!button.isConnected) {
      state.raf = 0;
      return;
    }
    const progress = Math.min(1, (now - start) / FS_PLAY_MORPH_MS);
    state.t = from + (target - from) * fsPlayMorphEase(progress);
    fsDrawPlayMorph(button, state.t);
    if (progress < 1) {
      state.raf = requestAnimationFrame(step);
    } else {
      state.t = target;
      state.raf = 0;
    }
  };
  state.raf = requestAnimationFrame(step);
}

function animateFsToggleIcon(button, cls) {
  if (!button || !fsMotionOK()) return;
  button.classList.remove(cls);
  void button.offsetWidth;
  button.classList.add(cls);
  let done = () => {};
  const finish = () => {
    window.clearTimeout(timer);
    button.classList.remove(cls);
    button.removeEventListener("animationend", done);
  };
  done = finish;
  // The repeat rails animate as groups inside the SVG; animationend bubbles
  // from those groups to the button, so the listener belongs here.
  const timer = window.setTimeout(finish, 1200);
  button.addEventListener("animationend", done, { once: true });
}

// A one-shot conveyor on the skip glyph. The CSS animations total ~360ms;
// hold the final frame briefly, then drop the class so the icon is identical
// at rest and nothing keeps an animation attached.
function animateFsSkip(button) {
  if (!button || !fsMotionOK()) return;
  button.classList.remove("is-skipping");
  void button.offsetWidth;
  button.classList.add("is-skipping");
  if (button.__fsSkipTimer) window.clearTimeout(button.__fsSkipTimer);
  button.__fsSkipTimer = window.setTimeout(() => {
    button.__fsSkipTimer = 0;
    button.classList.remove("is-skipping");
  }, 460);
}

const FS_ICON_NEXT = [
  { tag: "path", attrs: { d: "M 19.467 19.905 C 20.008 19.905 20.463 19.746 21.005 19.426 L 33.61 12.023 C 34.533 11.482 35 10.817 35 9.993 C 35 9.158 34.545 8.53 33.61 7.977 L 21.005 0.574 C 20.463 0.254 19.998 0.094 19.456 0.094 C 18.374 0.094 17.475 0.917 17.475 2.418 L 17.475 9.49 C 17.315 8.898 16.873 8.408 16.135 7.977 L 3.529 0.574 C 3 0.254 2.533 0.094 1.993 0.094 C 0.911 0.094 0 0.917 0 2.418 L 0 17.582 C 0 19.083 0.91 19.906 1.993 19.906 C 2.533 19.906 3 19.746 3.529 19.426 L 16.135 12.023 C 16.861 11.593 17.315 11.088 17.475 10.485 L 17.475 17.582 C 17.475 19.083 18.386 19.906 19.467 19.906 L 19.467 19.905 Z", fill: "currentColor", "fill-rule": "nonzero" } },
];
function fsPlayMorphSvg() {
  const NS = "http://www.w3.org/2000/svg";
  const svg = fsSvgIcon([], "0 0 18 20");
  for (let i = 0; i < 2; i++) {
    const path = document.createElementNS(NS, "path");
    path.setAttribute("class", "ym-sl-fs-play-morph");
    path.setAttribute("d", fsRoundedQuadPath(
      FS_PLAY_PAUSE_SHAPES[i].p, FS_PLAY_PAUSE_SHAPES[i].r
    ));
    path.setAttribute("fill", "currentColor");
    svg.appendChild(path);
  }
  return svg;
}

// One skip triangle = half of the 35x20 double-chevron glyph. The icon is a
// shifted pair plus a clipped copy of the left triangle that grows in while
// the pair slides, so a click reads as the last chevron leaving and a fresh
// one growing in WITHOUT moving the button itself. The clip id is unique per
// SVG because Prev and Next are both on screen.
let fsSkipIconUid = 0;
function fsSkipIconSvg() {
  const id = "ym-sl-fs-skip-clip-" + (++fsSkipIconUid);
  const d = FS_ICON_NEXT[0].attrs.d;
  const svg = fsSvgIcon([
    { tag: "defs", children: [
      { tag: "clipPath", attrs: { id, clipPathUnits: "userSpaceOnUse" }, children: [
        { tag: "rect", attrs: { x: "0", y: "0", width: "17.5", height: "20" } },
      ] },
    ] },
    { tag: "g", attrs: { class: "ym-sl-fs-skip-shift" }, children: [
      { tag: "path", attrs: { d, fill: "currentColor", "fill-rule": "nonzero" } },
    ] },
    { tag: "path", attrs: { class: "ym-sl-fs-skip-new", d, fill: "currentColor", "fill-rule": "nonzero", "clip-path": "url(#" + id + ")" } },
  ], "0 0 35 20");
  svg.classList.add("ym-sl-fs-skip-icon");
  return svg;
}
// Shuffle / Repeat / Repeat-one for the transport chip. These are NOT from
// Icons.ts — Spicy's transport set has no equivalent — so they are plain 24x24
// solid paths, square like the chip's own buttons, and Repeat-one carries its
// state in the glyph rather than needing a second badge.
// Thick rounded stroke on the 24 grid, the same drawn weight as the volume
// glyphs and the transport's own icons at 22px. Filled heads are the SF
// Symbols trick: one solid triangle reads sharper at this size than an open
// chevron, and it survives the 1.08 hover scale without turning into a notch.
const FS_ICON_STROKE = 2.6;
function fsThickIcon(parts) {
  return parts.map((part) => ({
    tag: part.tag,
    attrs: Object.assign(
      {
        fill: "none",
        stroke: "currentColor",
        "stroke-width": String(FS_ICON_STROKE),
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      },
      part.attrs
    ),
  }));
}
// Two crossed rails with rounded open heads. The curves keep the crossing
// legible at 20px, where a pair of straight diagonals read as an X; the open
// chevrons match Apple's transport instead of the old solid triangles.
const FS_ICON_SHUFFLE = fsThickIcon([
  { tag: "path", attrs: { d: "M3 17h2.4c2.1 0 3.4-1.2 4.6-3l3.1-4c1.2-1.8 2.5-3 4.6-3H20" } },
  { tag: "path", attrs: { d: "M3 7h2.4c2.1 0 3.4 1.2 4.6 3l3.1 4c1.2 1.8 2.6 3 4.6 3H20" } },
  { tag: "path", attrs: { d: "M17.2 4.3 20.2 7l-3 2.7" } },
  { tag: "path", attrs: { d: "M17.2 14.3 20.2 17l-3 2.7" } },
]);
// The two rails are separate groups so the click can move each one around
// the loop on its own. The numeral always exists and is crossfaded by data
// attributes, so there is no glyph replacement to pop in.
const FS_ICON_REPEAT = [
  {
    tag: "path",
    attrs: {
      class: "ym-sl-fs-repeat-track",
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
    attrs: { class: "ym-sl-fs-repeat-rail ym-sl-fs-repeat-rail-top" },
    children: fsThickIcon([
      { tag: "path", attrs: { d: "M3 9.5V8.5A3.5 3.5 0 0 1 6.5 5H20" } },
      { tag: "path", attrs: { d: "M17.2 2.3 20.2 5l-3 2.7" } },
    ]),
  },
  {
    tag: "g",
    attrs: { class: "ym-sl-fs-repeat-rail ym-sl-fs-repeat-rail-bottom" },
    children: fsThickIcon([
      { tag: "path", attrs: { d: "M21 14.5v1A3.5 3.5 0 0 1 17.5 19H4" } },
      { tag: "path", attrs: { d: "M6.8 16.3 3.8 19l3 2.7" } },
    ]),
  },
  {
    tag: "g",
    attrs: { class: "ym-sl-fs-repeat-one" },
    children: fsThickIcon([
      { tag: "path", attrs: { d: "M11.1 10.4 12.8 9.2v5.9" } },
      { tag: "path", attrs: { d: "M10.9 15.1h3.8" } },
    ]),
  },
  {
    tag: "g",
    attrs: { class: "ym-sl-fs-repeat-head ym-sl-fs-repeat-head-top" },
    children: fsThickIcon([
      { tag: "path", attrs: { d: "M17.2 2.3 20.2 5l-3 2.7" } },
    ]),
  },
  {
    tag: "g",
    attrs: { class: "ym-sl-fs-repeat-head ym-sl-fs-repeat-head-bottom" },
    children: fsThickIcon([
      { tag: "path", attrs: { d: "M6.8 16.3 3.8 19l3 2.7" } },
    ]),
  },
];

function fsSvgIcon(parts, viewBox) {
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", viewBox || "0 0 24 24");
  // Carries the icon class so the no-video variant can show the glyph and the
  // music-video variant can show the text label instead.
  svg.setAttribute("class", "ym-sl-fs-btn-icon");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  const appendParts = (parent, list) => {
    for (let i = 0; i < list.length; i++) {
      const part = list[i];
      const el = document.createElementNS(NS, part.tag);
      const attrs = part.attrs || {};
      for (const k in attrs) {
        if (Object.prototype.hasOwnProperty.call(attrs, k)) {
          el.setAttribute(k, attrs[k]);
        }
      }
      if (Array.isArray(part.children)) appendParts(el, part.children);
      parent.appendChild(el);
    }
  };
  appendParts(svg, parts);
  return svg;
}

const volumeSpeaker = {
  tag: "path",
  attrs: {
    d: "M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "2.2",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  },
};
const volumeLowIcon = fsSvgIcon([volumeSpeaker]);
volumeLowIcon.setAttribute("class", "ym-sl-fs-volume-icon");
const volumeHighIcon = fsSvgIcon([
  volumeSpeaker,
  { tag: "path", attrs: { d: "M16 9a5 5 0 0 1 0 6", "stroke-width": "2.2", "stroke-linecap": "round" } },
  { tag: "path", attrs: { d: "M19.4 18.4a9 9 0 0 0 0-12.8", "stroke-width": "2.2", "stroke-linecap": "round" } },
]);
volumeHighIcon.setAttribute("class", "ym-sl-fs-volume-icon");
