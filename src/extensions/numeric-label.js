import { NumericText } from "./numeric-text.js";

const labels = new WeakMap();
const LIVE_INTERVAL_MS = 75;
const LIVE_PLAYBACK_RATE = 4;

export function clearNumericLabel(label) {
  const state = labels.get(label);
  if (!state) return;
  clearTimeout(state.timer);
  state.numeric.destroy();
  label.textContent = state.text;
  labels.delete(label);
}

export function renderNumericLabel(label, text, motion, countsDown = false, clock = false) {
  let state = labels.get(label);
  if (!motion || !label.isConnected || !label.animate) {
    clearNumericLabel(label);
    if (label.textContent !== text) label.textContent = text;
    return;
  }
  if (state ? state.text === text && !state.timer : label.textContent === text) return;
  if (!state) {
    const previous = label.textContent;
    state = {
      numeric: new NumericText(label, previous, { clock }),
      text: previous,
      lastUpdate: -Infinity,
      timer: 0,
    };
    labels.set(label, state);
  }
  clearTimeout(state.timer);
  state.timer = 0;
  if (state.text === text) return;

  const render = () => {
    state.timer = 0;
    if (!label.isConnected) {
      clearNumericLabel(label);
      return;
    }
    try {
      state.numeric.update(text, { countsDown });
      state.text = text;
      state.lastUpdate = performance.now();
      if (motion === "live") {
        for (const animation of label.lastElementChild.getAnimations({ subtree: true })) {
          animation.playbackRate = LIVE_PLAYBACK_RATE;
        }
      }
    } catch (_) {
      clearNumericLabel(label);
      label.textContent = text;
    }
  };
  const wait = LIVE_INTERVAL_MS - (performance.now() - state.lastUpdate);
  if (motion === "live" && wait > 0) state.timer = setTimeout(render, wait);
  else render();
}
