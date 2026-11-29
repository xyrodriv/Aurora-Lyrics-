import { Kawarp } from "../../src/extensions/kawarp-core.js";

// The backdrop under the chip is Aurora Bloom's, with the options dynamic.js
// hands Kawarp while a track plays.
const KAWARP_OPTIONS = {
  warpIntensity: 1,
  blurPasses: 6,
  animationSpeed: 1,
  saturation: 1.5,
  transitionDuration: 1000,
  tintIntensity: 0,
  scale: 1,
};

const DURATION = 5;
const FPS = 24;
// The warp never repeats, so the clip cannot just stop and start again. The
// phase runs out and back on a cosine: position and velocity both return to
// zero at the loop point, so the restart continues the drift.
const LOOP_PHASE = 2.5;

// One skip, then the queue moves on by itself, then back to where the clip
// started — so the last frame is the first frame.
const SWAPS = [
  { at: 1.64, track: 1, press: 1.24 },
  { at: 3.16, track: 0, press: null },
];
const TRACKS = [
  { title: "Harbour Lights", cover: "a" },
  { title: "Low Tide Radio", cover: "b" },
];
// The component's own crossfade length.
const FADE = 0.14;

const params = new URLSearchParams(location.search);
const isRender = params.has("render");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const canvas = document.querySelector("[data-kawarp]");
const chip = document.querySelector("[data-chip]");
const art = document.querySelector("[data-art]");
const titleEl = document.querySelector("[data-title]");
let kawarp = null;

const clamp01 = (value) => Math.min(1, Math.max(0, value));
const smoothstep = (from, to, value) => {
  const k = clamp01((value - from) / (to - from));
  return k * k * (3 - 2 * k);
};
const lerp = (from, to, k) => from + (to - from) * k;

function sizeCanvas() {
  const box = canvas.getBoundingClientRect();
  const width = Math.max(1, Math.round(box.width));
  const height = Math.max(1, Math.round(box.height));
  if (canvas.width === width && canvas.height === height) return;
  canvas.width = width;
  canvas.height = height;
  kawarp?.resize();
}

function phaseAt(t) {
  return LOOP_PHASE * 0.5 * (1 - Math.cos((2 * Math.PI * t) / DURATION));
}

// Hover holds through the skip, then leaves before the loop closes.
function hoverAt(t) {
  return smoothstep(0.5, 0.85, t) * (1 - smoothstep(4.0, 4.45, t));
}

function trackAt(t) {
  let index = 0;
  for (const swap of SWAPS) if (t >= swap.at) index = swap.track;
  return TRACKS[index];
}

// The chip fades its art and copy out and back in around each change; the
// change lands on the dark frame, which is also what hides the width shifting.
function fadeAt(t) {
  let fade = 1;
  for (const swap of SWAPS) {
    fade = Math.min(fade, clamp01(Math.abs(t - swap.at) / FADE));
  }
  return fade;
}

function pressAt(t) {
  for (const swap of SWAPS) {
    if (swap.press === null) continue;
    const pulse = smoothstep(swap.press - 0.06, swap.press, t) * (1 - smoothstep(swap.press + 0.16, swap.press + 0.22, t));
    if (pulse > 0) return pulse;
  }
  return 0;
}

function renderFrame(t) {
  const hover = hoverAt(t);
  const track = trackAt(t);

  art.dataset.cover = track.cover;
  titleEl.textContent = track.title;

  chip.style.setProperty("--surface", (hover * 0.075 + pressAt(t) * 0.045).toFixed(4));
  chip.style.setProperty("--title", `rgb(${Math.round(lerp(228, 255, hover))}, ${Math.round(lerp(228, 255, hover))}, ${Math.round(lerp(228, 255, hover))})`);
  chip.style.setProperty("--label", `rgba(255, 255, 255, ${lerp(0.42, 0.6, hover).toFixed(3)})`);
  chip.style.setProperty("--chev", hover.toFixed(4));
  chip.style.setProperty("--chev-shift", `${lerp(-0.9, 0, hover).toFixed(3)}vw`);
  chip.style.setProperty("--fade", fadeAt(t).toFixed(4));

  kawarp?.renderFrame(phaseAt(t));
}

async function boot() {
  const image = new Image();
  image.src = "../../assets/ambient-gradient.png";
  await image.decode().catch(() => {});

  sizeCanvas();
  try {
    kawarp = new Kawarp(canvas, KAWARP_OPTIONS);
    kawarp.loadImageElement(image);
    kawarp.isTransitioning = false;
    kawarp.renderFrame(0);
  } catch {
    kawarp = null;
  }

  window.addEventListener("resize", sizeCanvas);

  renderFrame(0);
  window.__mock = {
    duration: DURATION,
    fps: FPS,
    render: (t) => renderFrame(Math.min(DURATION - 1 / FPS, Math.max(0, t))),
    still: (t) => renderFrame(Math.min(DURATION - 1 / FPS, Math.max(0, t))),
  };
  window.__mockReady = true;

  if (isRender || reduceMotion) {
    if (reduceMotion && !isRender) renderFrame(1);
    return;
  }
  const started = performance.now();
  const loop = (now) => {
    renderFrame(((now - started) / 1000) % DURATION);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

boot();
