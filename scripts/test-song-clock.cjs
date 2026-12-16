// Run with node scripts/test-song-clock.cjs
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const read = file => fs.readFileSync(path.join(__dirname, "../src", file), "utf8");
const api = read("content/public-api.js");
const gapless = read("extensions/snippet-gapless-playback.js");
function part(src, start, end) {
  const a = src.indexOf(start);
  const b = src.indexOf(end, a + 1);
  assert(a >= 0 && b > a, start);
  return src.slice(a, b);
}

let now = 96, length = 97, seek;
const movie = {
  getCurrentTime: () => now,
  getDuration: () => length,
  seekTo: seconds => { seek = seconds; },
};
const video = { currentTime: 96, duration: 97.215 };
const slider = { value: 96, max: 97, isConnected: true, getBoundingClientRect: () => ({width: 100}) };
const primary = { style: {} }, knob = { style: {} };
let enabled = true, observeClass, frame;
const mini = {
  isConnected: true, matches: () => false, getClientRects: () => [1],
  closest: () => ({ style: {
    setProperty: (name, value) => { mini[name] = value; },
    removeProperty: name => { delete mini[name]; },
  } }),
};
slider.querySelector = id => id === "#primaryProgress" ? primary : knob;
slider.getClientRects = () => [1];
const ctx = vm.createContext({
  window: {
    addEventListener() {},
    requestAnimationFrame(fn) { frame = fn; return 1; },
    cancelAnimationFrame() { frame = null; },
  },
  MutationObserver: class {
    constructor(fn) { observeClass = fn; }
    observe() {}
  },
  document: {
    documentElement: { classList: { contains: cls => enabled && cls === "ym-yt-smooth-progress" } },
    getElementById: id => id === "movie_player" ? movie : null,
    querySelector: q => q.includes("video") ? video : q.includes("#progress-bar") && slider.isConnected ? slider : null,
    querySelectorAll: q => q.includes("ytMusicMiniPlayerProgressBar") ? [mini] : [],
  },
});
vm.runInContext(api, ctx);
vm.runInContext(part(gapless, "  function sharedTimeline", "  function readPair"), ctx);
const { player } = ctx.window.YTMod;
const { sharedTimeline } = ctx;
assert.equal(typeof frame, "function");
assert.equal(sharedTimeline(movie, video), false);
assert.equal(player.getPositionMs(), 96000);

// Autoplay reuses the video. The native range still shows the previous song.
video.currentTime = 97.215;
video.duration = 242.121;
now = 0;
length = 145;
assert.equal(sharedTimeline(movie, video), true);
assert.equal(player.getPositionMs(), 0);
assert.equal(player.getDurationMs(), 145000);
frame();
assert.equal(primary.style.transform, "scaleX(0.000000)");
now = 41.25;
video.currentTime += now;
frame();
assert.equal(primary.style.transform, "scaleX(0.284483)");
assert.equal(knob.style.transform, "translateX(28.45px)");
player.seek(5000);
assert.equal(seek, 5);
assert.equal(video.currentTime, 138.465); // asynchronous seek must not write raw seconds

slider.dragging = true;
slider.value = 50;
slider.max = 100;
frame();
assert.equal(primary.style.transform, "scaleX(0.500000)");
slider.isConnected = false;
frame();
assert.equal(mini["--ym-mini-progress"], "28.448%");
enabled = false;
observeClass();
assert.equal(frame, null);
assert.equal(mini["--ym-mini-progress"], undefined);
enabled = true;
observeClass();
assert.equal(mini["--ym-mini-progress"], "28.448%");

// Native API temporarily unavailable on a standalone video.
movie.getCurrentTime = () => { throw new Error("unmounted"); };
movie.getDuration = () => NaN;
video.currentTime = 2.5;
video.duration = 60;
assert.equal(player.getPositionMs(), 2500);
assert.equal(player.getDurationMs(), 60000);
console.log("Song clock, autoplay, seek, gapless guard, both progress bars and fallback passed");
