import { Kawarp } from "../../src/extensions/kawarp-core.js";
import { SpicyRenderer } from "./spicy-renderer.js";

// The clip is a five-second window into a fictional track, so the timings in
// the TTML are real song seconds and the player chrome agrees with them.
const CLIP_START = 48.9;
const DURATION = 5;
const FPS = 24;
const TRACK_LENGTH = 221; // 3:41
const DT = 1 / FPS;

const params = new URLSearchParams(location.search);
const isRender = params.has("render");
// Store cards are a 16:7 lyric close-up: no player, larger type.
const isCard = params.has("card");
if (isCard) document.body.classList.add("is-card");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const scene = document.querySelector("[data-scene]");
const lyricsEl = document.querySelector("[data-lyrics]");
const fillEl = document.querySelector("[data-progress-fill]");
const nowEl = document.querySelector("[data-time-now]");

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const easeOut = (k) => 1 - Math.pow(1 - k, 3);

// "48.90s", "00:00:48.900" and plain seconds all land in the same unit.
function toSeconds(value) {
  if (!value) return 0;
  const text = String(value).trim();
  if (/^\d+(\.\d+)?$/.test(text)) return parseFloat(text);
  if (text.endsWith("ms")) return parseFloat(text) / 1000;
  if (text.endsWith("s")) return parseFloat(text);
  const fields = text.split(":");
  if (fields.length === 1) return parseFloat(fields[0]);
  const seconds = parseFloat(fields.pop());
  const minutes = parseInt(fields.pop(), 10) || 0;
  const hours = parseInt(fields.pop(), 10) || 0;
  return hours * 3600 + minutes * 60 + seconds;
}

function parseTtml(xml) {
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  return Array.from(doc.getElementsByTagName("p"))
    .map((node) => {
      const start = toSeconds(node.getAttribute("begin")) * 1000;
      const end = toSeconds(node.getAttribute("end")) * 1000 || start + 2000;
      const words = Array.from(node.getElementsByTagName("span"))
        .map((span) => ({
          Text: span.textContent.replace(/\s+/g, " ").trim(),
          StartTime: toSeconds(span.getAttribute("begin")) * 1000,
          EndTime: toSeconds(span.getAttribute("end")) * 1000,
        }))
        .filter((word) => word.Text);
      return { start, end, words };
    })
    .filter((line) => line.words.length && line.end > line.start);
}

let renderer = null;
let kawarp = null;
let lastT = -1;

function renderFrame(t, intro = true, dt = DT) {
  const song = CLIP_START + t;
  const enter = intro ? easeOut(clamp((t - 0.04) / 0.55, 0, 1)) : 1;
  const veil = intro ? 1 - easeOut(clamp(t / 0.32, 0, 1)) : 0;

  scene.style.setProperty("--enter", enter.toFixed(4));
  scene.style.setProperty("--veil", veil.toFixed(4));

  if (renderer && t !== lastT) {
    if (t < lastT) renderer.settle(song * 1000);
    else renderer.step(song * 1000, dt);
    lastT = t;
  }

  const percent = clamp(song / TRACK_LENGTH, 0, 1);
  fillEl.style.width = `${(percent * 100).toFixed(3)}%`;
  const minutes = Math.floor(song / 60);
  const seconds = Math.floor(song % 60);
  nowEl.textContent = `${minutes}:${String(seconds).padStart(2, "0")}`;

  kawarp?.renderFrame(t * 0.32 + 1.2);
}

async function boot() {
  const ttml = await fetch("./lyrics.ttml").then((res) => res.text());
  const lines = parseTtml(ttml);

  await document.fonts.load('700 60px "Lyrics"');
  await document.fonts.ready;

  renderer = new SpicyRenderer(lyricsEl, { anchor: isCard ? 0.5 : 0.48 });
  renderer.setLines(lines);
  renderer.settle(CLIP_START * 1000);

  const canvas = document.querySelector("[data-kawarp]");
  const image = new Image();
  image.src = "../../assets/ambient-gradient.png";
  await image.decode().catch(() => {});

  try {
    kawarp = new Kawarp(canvas, {
      warpIntensity: 0.44,
      blurPasses: 4,
      animationSpeed: 0.32,
      saturation: 1.12,
      dithering: 0.004,
      scale: 1.04,
      transitionDuration: 1,
    });
    kawarp.loadImageElement(image);
    // One image, no crossfade to run: start fully blended so a capture never
    // depends on when the first frame happened to arrive.
    kawarp.isTransitioning = false;
    kawarp.renderFrame(1.2);
  } catch {
    kawarp = null;
  }

  renderFrame(0);

  if (isRender || reduceMotion) {
    if (reduceMotion && !isRender) renderFrame(2.4, false);
    window.__mock = {
      duration: DURATION,
      fps: FPS,
      render: (t) => renderFrame(clamp(t, 0, DURATION - DT), true, DT),
      still: (t) => renderFrame(clamp(t, 0, DURATION - DT), false, DT),
    };
    window.__mockReady = true;
    return;
  }

  // Live preview: play the same five seconds on a loop, with the intro only on
  // the first pass.
  const started = performance.now();
  let previous = started;
  let intro = true;

  const tick = (now) => {
    const elapsed = (now - started) / 1000;
    const dt = clamp((now - previous) / 1000, 0.001, 0.05);
    previous = now;
    if (elapsed >= DURATION) intro = false;
    renderFrame(elapsed % DURATION, intro, dt);
    requestAnimationFrame(tick);
  };

  requestAnimationFrame(tick);
}

window.addEventListener("resize", () => {
  if (!renderer) return;
  renderer.layout();
  renderer.settle((CLIP_START + Math.max(0, lastT)) * 1000);
});

boot();
