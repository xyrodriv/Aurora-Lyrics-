import { Kawarp } from "../../src/extensions/kawarp-core.js";

// Aurora Bloom is the Dynamic theme's full-page backdrop. These are the options
// dynamic.js hands Kawarp while a track is playing, so the mockup is the
// product rather than an approximation of it.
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
// phase runs out to LOOP_PHASE and back on a cosine: position and velocity both
// return to zero at the loop point, so the restart continues the drift instead
// of cutting back to it. 2.5 seconds of phase each way averages the extension's
// own 1x speed.
const LOOP_PHASE = 2.5;

const params = new URLSearchParams(location.search);
const isRender = params.has("render");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const canvas = document.querySelector("[data-kawarp]");
let kawarp = null;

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

function renderFrame(t) {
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
    // One image and no crossfade to run, so a capture never depends on when
    // the first frame happened to arrive.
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
    if (reduceMotion && !isRender) renderFrame(DURATION / 2);
    return;
  }
  // Preview in the browser: the same eased phase, driven by the clock.
  const started = performance.now();
  const loop = (now) => {
    renderFrame(((now - started) / 1000) % DURATION);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

boot();
