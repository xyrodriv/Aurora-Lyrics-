/**
 * The Spicy renderer, ported from the extension.
 *
 * Source: src/aurora-lyrics/03-animation-primitives.jsfrag (Spring, Spline,
 * splines, springs, state helpers), 16-lyric-dom.jsfrag (line/word/letter DOM),
 * 18-animation.jsfrag (letter karaoke), 19-animation-modes.jsfrag (animate()),
 * 13-loading-scroll.jsfrag (scroll glide).
 *
 * The math, DOM classes, CSS variables and per-state class flips are the
 * extension's. What is replaced is the host: instead of a YouTube Music panel
 * and a player clock, the mockup calls setLines() once and step() per frame.
 * Nothing here is an approximation of the animation — the springs step on a
 * fixed dt, so a captured frame is the same frame playback would paint.
 */

const SETTINGS = {
  animation: 1.0,
  syllableAnimation: 1.0,
  verticalAnimation: 1.25,
  // Extension default: syllable runs are not joined, so a word longer than a
  // second becomes a per-letter karaoke group.
  joinSyllables: false,
};

const SCROLL_GLIDE_FREQ = 1; // Hz — upstream SMOOTH_SCROLL_FREQUENCY
const SCROLL_GLIDE_DAMPING = 1; // critically damped, no overshoot
const SCROLL_GLIDE_MAX_STEP = 0.05;
const SCROLL_GLIDE_MAX_ELAPSED = 0.1;

const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

/* ---------------- springs and splines (verbatim) ---------------- */

class Spring {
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

  CanSleep() {
    const offset = this.p - this.g;
    return this.v * this.v <= 1e-4 && offset * offset <= (1 / 3840) ** 2;
  }
}

// Natural cubic spline, as the upstream `cubic-spline` package computes it.
class Spline {
  constructor(points) {
    const sorted = points.slice().sort((a, b) => a.Time - b.Time);
    this.xs = sorted.map((point) => point.Time);
    this.ys = sorted.map((point) => point.Value);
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

const getSpline = (range) => new Spline(range);

const ScaleSpline = getSpline([
  { Time: 0, Value: 0.95 }, { Time: 0.7, Value: 1.0505 }, { Time: 1, Value: 1 },
]);
const LetterScaleSpline = getSpline([
  { Time: 0, Value: 0.95 }, { Time: 0.7, Value: 1.175 }, { Time: 1, Value: 1 },
]);
const YOffsetSpline = getSpline([
  { Time: 0, Value: 0 }, { Time: 0.9, Value: -(1 / 60) }, { Time: 1, Value: 0 },
]);
const LetterYOffsetSpline = getSpline([
  { Time: 0, Value: 0 }, { Time: 0.9, Value: -(1 / 56) }, { Time: 1, Value: 0 },
]);
const GlowSpline = getSpline([
  { Time: 0, Value: 0 }, { Time: 0.15, Value: 1 }, { Time: 0.6, Value: 1 }, { Time: 1, Value: 0 },
]);

function createWordSprings() {
  return {
    Scale: new Spring(ScaleSpline.at(0), 0.88, 0.64),
    YOffset: new Spring(YOffsetSpline.at(0), 1.45, 0.4),
    Glow: new Spring(GlowSpline.at(0), 1.18, 0.56),
  };
}

function createLetterSprings() {
  return {
    Scale: new Spring(LetterScaleSpline.at(0), 0.88, 0.64),
    YOffset: new Spring(LetterYOffsetSpline.at(0), 1.45, 0.4),
    Glow: new Spring(GlowSpline.at(0), 1.18, 0.56),
  };
}

/* ---------------- state and blended targets ---------------- */

const blendAnimation = (resting, target) => resting + (target - resting) * SETTINGS.animation;
const blendSyllableAnimation = (resting, target) => {
  const intensity = clamp(SETTINGS.animation * SETTINGS.syllableAnimation, 0, 1.5);
  return resting + (target - resting) * intensity;
};
const blendVerticalAnimation = (resting, target) => {
  const intensity = clamp(
    SETTINGS.animation * SETTINGS.syllableAnimation * SETTINGS.verticalAnimation,
    0,
    3
  );
  return resting + (target - resting) * intensity;
};

const easeSinOut = (value) => Math.sin(clamp(value, 0, 1) * Math.PI / 2);

function getState(positionMs, startMs, endMs) {
  if (positionMs < startMs) return "NotSung";
  if (positionMs >= endMs) return "Sung";
  return "Active";
}

function getProgress(positionMs, startMs, endMs) {
  if (!Number.isFinite(positionMs) || !Number.isFinite(startMs) || !Number.isFinite(endMs)) {
    return 0;
  }
  if (positionMs <= startMs) return 0;
  if (positionMs >= endMs) return 1;
  return clamp((positionMs - startMs) / (endMs - startMs), 0, 1);
}

function splitNumericValue(text) {
  const match = /^(-?\d*\.?\d+)([a-z%]*)$/i.exec(text);
  return match ? { value: parseFloat(match[1]), unit: match[2].toLowerCase() } : null;
}

// Same write cache as the extension: a settled word must not dirty style every
// frame, but a moving one must land exactly.
function setStyleIfChanged(element, property, value, epsilon, compareValue) {
  const previous = element.__spicyStyleCache || (element.__spicyStyleCache = {});
  const old = previous[property];
  const next =
    compareValue !== undefined && Number.isFinite(compareValue)
      ? { value: compareValue, unit: "" }
      : splitNumericValue(value);

  if (old !== undefined) {
    if (old !== null && typeof old === "object" && next !== null) {
      if (old.unit === next.unit && Math.abs(old.value - next.value) <= (epsilon || 0)) return;
    } else if (old === value) {
      return;
    }
  }
  previous[property] = next === null ? value : next;
  element.style.setProperty(property, value);
}

/* ---------------- DOM construction (16-lyric-dom) ---------------- */

function makeLetterGroup(word) {
  const start = word.StartTime;
  const rawEnd = word.EndTime;
  const letterEnd = Math.max(start + 1, rawEnd - 250);
  const letterTotal = Math.max(1, letterEnd - start);
  const group = document.createElement("div");
  group.className = "letterGroup";
  const letters = [];
  const chars = Array.from(word.Text);
  const duration = letterTotal / Math.max(chars.length, 1);

  chars.forEach((char, index) => {
    const isSpace = char.trim().length === 0;
    const letter = document.createElement("span");
    letter.className = "letter";
    letter.textContent = char;
    const letterStart = start + index * duration;
    const letterEnd = letterStart + duration;
    letter.style.setProperty("--gradient-position", "-20%");
    letter.style.setProperty("--text-shadow-opacity", "0%");
    letter.style.setProperty("--text-shadow-blur-radius", "4px");
    letter.style.setProperty("--ym-sl-base-scale", "0.95");
    letter.style.transform = "translateY(calc(var(--DefaultLyricsSize) * 0.02))";
    if (index === chars.length - 1) letter.classList.add("LastLetterInWord");
    if (isSpace) letter.classList.add("SpaceLetter");
    group.appendChild(letter);
    letters.push({
      HTMLElement: letter,
      StartTime: letterStart,
      EndTime: letterEnd,
      AnimatorStore: null,
    });
  });

  return {
    HTMLElement: group,
    Text: word.Text,
    StartTime: start,
    EndTime: rawEnd,
    TotalTime: Math.max(1, rawEnd - start),
    LetterGroup: true,
    Letters: letters,
    AnimatorStore: null,
  };
}

function isRtl(text) {
  if (!text) return false;
  const rtl = /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB1D-\uFB4F\uFB50-\uFDFF\uFE70-\uFEFF]/;
  for (const char of String(text)) {
    if (/[\d\s,.;:?!()[\]{}"'\\/<>@#$%^&*_=+-]/.test(char)) continue;
    return rtl.test(char);
  }
  return false;
}

function isLetterCapable(text, durationMs) {
  return durationMs >= 1000 && !isRtl(text);
}

function makeWord(word, isLast, lineTimed) {
  const start = word.StartTime;
  const end = Math.max(start + 1, word.EndTime);
  const duration = end - start;
  const letterCapable = !lineTimed && isLetterCapable(word.Text, duration);
  const element = letterCapable
    ? makeLetterGroup(word)
    : (() => {
        const span = document.createElement("span");
        span.className = "word";
        span.textContent = word.Text;
        return span;
      })();

  if (!letterCapable) {
    const el = element;
    el.style.setProperty("--gradient-position", "-20%");
    el.style.setProperty("--text-shadow-opacity", "0%");
    el.style.setProperty("--text-shadow-blur-radius", "4px");
    el.style.setProperty("--ym-sl-base-scale", lineTimed ? "1" : "0.95");
    el.style.transform = lineTimed
      ? "translateY(0)"
      : "translateY(calc(var(--DefaultLyricsSize) * 0.01))";
  }

  const node = letterCapable ? element.HTMLElement : element;
  if (isLast) node.classList.add("LastWordInLine");

  return letterCapable
    ? element
    : {
        HTMLElement: element,
        Text: word.Text,
        StartTime: start,
        EndTime: end,
        TotalTime: duration,
        LineTimed: !!lineTimed,
        LetterGroup: false,
        AnimatorStore: null,
      };
}

function appendWords(lineElement, lineModel, words, lineTimed) {
  words.forEach((word, index) => {
    const model = makeWord(word, index === words.length - 1, lineTimed);
    lineElement.appendChild(model.HTMLElement);
    lineModel.Syllables.Lead.push(model);
  });
}

/* ---------------- per-word animation (19-animation-modes) ---------------- */

function storeNeedsAnimation(store) {
  if (!store) return false;
  if (store.Scale && !store.Scale.CanSleep()) return true;
  if (store.YOffset && !store.YOffset.CanSleep()) return true;
  if (store.Glow && !store.Glow.CanSleep()) return true;
  if (store.Opacity && !store.Opacity.CanSleep()) return true;
  return false;
}

function wordNeedsAnimation(word) {
  if (storeNeedsAnimation(word.AnimatorStore)) return true;
  const letters = word.Letters;
  if (!letters) return false;
  for (let index = 0; index < letters.length; index++) {
    if (storeNeedsAnimation(letters[index].AnimatorStore)) return true;
  }
  return false;
}

function lineNeedsAnimation(line) {
  if (!line.Syllables || !line.Syllables.Lead) return false;
  for (const word of line.Syllables.Lead) {
    if (wordNeedsAnimation(word)) return true;
  }
  return false;
}

function animateLetters(word, wordState, positionMs, deltaTime) {
  if (!word.Letters) return false;
  let activeIndex = -1;
  let activeProgress = 0;
  if (wordState === "Active") {
    for (let i = 0; i < word.Letters.length; i++) {
      const letter = word.Letters[i];
      if (getState(positionMs, letter.StartTime, letter.EndTime) === "Active") {
        activeIndex = i;
        activeProgress = getProgress(positionMs, letter.StartTime, letter.EndTime);
        break;
      }
    }
  }

  let anyAwake = false;
  const letters = word.Letters;
  for (let index = 0; index < letters.length; index++) {
    const letter = letters[index];
    if (!letter.AnimatorStore) {
      letter.AnimatorStore = createLetterSprings();
      letter.AnimatorStore.Scale.SetGoal(LetterScaleSpline.at(0), true);
      letter.AnimatorStore.YOffset.SetGoal(LetterYOffsetSpline.at(0), true);
      letter.AnimatorStore.Glow.SetGoal(GlowSpline.at(0), true);
    }

    const letterState = getState(positionMs, letter.StartTime, letter.EndTime);
    const restingScale = LetterScaleSpline.at(0);
    const restingYOffset = LetterYOffsetSpline.at(0);
    const restingGlow = GlowSpline.at(0);
    let targetScale = restingScale;
    let targetYOffset = restingYOffset;
    let targetGlow = restingGlow;
    let targetGradient = letterState === "Sung" ? 100 : -20;

    // Proximity pass: neighbours ride the active letter's phase.
    if (activeIndex >= 0) {
      const baseScale = LetterScaleSpline.at(activeProgress);
      const baseYOffset = LetterYOffsetSpline.at(activeProgress);
      const baseGlow = GlowSpline.at(activeProgress);
      const distance = Math.abs(index - activeIndex);
      const scaleFalloff = 1 / (1 + Math.pow(distance, 2.8));
      const glowFalloff = 1 / (1 + distance * 0.9);
      targetScale = restingScale + (baseScale - restingScale) * scaleFalloff;
      targetYOffset = restingYOffset + (baseYOffset - restingYOffset) * scaleFalloff;
      targetGlow = restingGlow + (baseGlow - restingGlow) * glowFalloff;
      if (letterState === "Active" && index === activeIndex) {
        targetGradient = -20 + 120 * easeSinOut(activeProgress);
      }
    }

    // Override pass, in upstream's order.
    if (letterState === "NotSung") {
      targetScale = restingScale;
      targetYOffset = restingYOffset;
      targetGlow = restingGlow;
    } else if (letterState === "Sung" && activeIndex === -1) {
      targetScale = LetterScaleSpline.at(1);
      targetYOffset = LetterYOffsetSpline.at(1);
      targetGlow = GlowSpline.at(1);
    }

    letter.AnimatorStore.Scale.SetGoal(blendSyllableAnimation(restingScale, targetScale));
    letter.AnimatorStore.YOffset.SetGoal(blendVerticalAnimation(restingYOffset, targetYOffset));
    letter.AnimatorStore.Glow.SetGoal(blendSyllableAnimation(restingGlow, targetGlow));

    const letterStateChanged = letter.LastState !== letterState;
    letter.LastState = letterState;
    if (!letterStateChanged && !storeNeedsAnimation(letter.AnimatorStore)) continue;
    anyAwake = true;

    const scale = letter.AnimatorStore.Scale.Step(deltaTime);
    const yOffset = letter.AnimatorStore.YOffset.Step(deltaTime);
    const glow = letter.AnimatorStore.Glow.Step(deltaTime);

    setStyleIfChanged(letter.HTMLElement, "transform", `translate3d(0, calc(var(--DefaultLyricsSize) * ${yOffset * 2}), 0)`, 0.001, yOffset * 2);
    setStyleIfChanged(letter.HTMLElement, "--ym-sl-base-scale", String(scale), 0.001);
    setStyleIfChanged(letter.HTMLElement, "--gradient-position", `${targetGradient}%`, 0.1);
    setStyleIfChanged(letter.HTMLElement, "--text-shadow-blur-radius", `${4 + 12 * glow}px`, 0.5);
    setStyleIfChanged(letter.HTMLElement, "--text-shadow-opacity", `${glow * 185}%`, 1);
  }
  return anyAwake;
}

function animateWord(word, lineState, positionMs, deltaTime) {
  const state = getState(positionMs, word.StartTime, word.EndTime);
  const progress = getProgress(positionMs, word.StartTime, word.EndTime);
  const stateChanged = word.LastState !== state;
  word.LastState = state;
  if (stateChanged) {
    word.HTMLElement.classList.toggle("WordNotSung", state === "NotSung");
    word.HTMLElement.classList.toggle("WordSung", state === "Sung");
  }

  if (!word.AnimatorStore) {
    word.AnimatorStore = createWordSprings();
    word.AnimatorStore.Scale.SetGoal(word.LineTimed ? 1 : ScaleSpline.at(0), true);
    word.AnimatorStore.YOffset.SetGoal(word.LineTimed ? 0 : YOffsetSpline.at(0), true);
    word.AnimatorStore.Glow.SetGoal(GlowSpline.at(0), true);
  }

  const target = state === "Active" ? progress : state === "Sung" ? 1 : 0;
  const targetScale = word.LineTimed ? 1 : blendSyllableAnimation(ScaleSpline.at(0), ScaleSpline.at(target));
  const targetYOffset = word.LineTimed ? 0 : blendVerticalAnimation(YOffsetSpline.at(0), YOffsetSpline.at(target));
  word.AnimatorStore.Scale.SetGoal(targetScale);
  word.AnimatorStore.YOffset.SetGoal(targetYOffset);
  word.AnimatorStore.Glow.SetGoal(blendSyllableAnimation(GlowSpline.at(0), GlowSpline.at(target)));

  const selfAwake = stateChanged || storeNeedsAnimation(word.AnimatorStore);
  let lettersAwake = false;
  if (word.LetterGroup && (state === "Active" || selfAwake)) {
    lettersAwake = animateLetters(word, state, positionMs, deltaTime);
  }
  if (!selfAwake && !lettersAwake) return;

  const scale = word.AnimatorStore.Scale.Step(deltaTime);
  const yOffset = word.AnimatorStore.YOffset.Step(deltaTime);
  const glow = word.AnimatorStore.Glow.Step(deltaTime);
  const gradient = state === "Sung" ? 100 : state === "Active" ? -20 + 120 * progress : -20;

  setStyleIfChanged(word.HTMLElement, "transform", `translate3d(0, calc(var(--DefaultLyricsSize) * ${yOffset}), 0)`, 0.001, yOffset);
  setStyleIfChanged(word.HTMLElement, "--ym-sl-base-scale", String(scale), 0.001);

  if (word.LetterGroup) {
    // The wrapper stays inert: a wrapper gradient double-paints the letters.
    setStyleIfChanged(word.HTMLElement, "background-image", "none");
    setStyleIfChanged(word.HTMLElement, "-webkit-text-fill-color", "inherit");
    setStyleIfChanged(word.HTMLElement, "color", "inherit");
  } else {
    setStyleIfChanged(word.HTMLElement, "--gradient-position", `${gradient}%`, 0.1);
    const glowMultiplier = word.LineTimed ? 50 : 35;
    setStyleIfChanged(
      word.HTMLElement,
      "--text-shadow-blur-radius",
      `${word.LineTimed ? 4 + 3 * glow : 4 + 2 * glow}px`,
      0.5
    );
    setStyleIfChanged(word.HTMLElement, "--text-shadow-opacity", `${Math.min(glow * glowMultiplier, 100)}%`, 1);
  }
}

/* ---------------- renderer ---------------- */

export class SpicyRenderer {
  constructor(container, { anchor = 0.46 } = {}) {
    this.viewport = container;
    this.anchor = anchor;
    this.inner = document.createElement("div");
    this.inner.className = "spicy-scroll";
    container.appendChild(this.inner);
    this.lines = [];
    this.activeIndex = -1;
    this.pending = new Set();
    this.scroll = null;
    this.scrollGoal = 0;
    this.lineCenters = [];
    this.lastPosition = -1;
  }

  setLines(lines) {
    this.inner.replaceChildren();
    this.pending.clear();
    this.lines = lines.map((line) => {
      const element = document.createElement("div");
      element.className = "line NotSung";
      const model = {
        HTMLElement: element,
        StartTime: line.start,
        EndTime: line.end,
        TotalTime: Math.max(1, line.end - line.start),
        LineTimed: false,
        Syllables: { Lead: [] },
        RenderState: "NotSung",
        AnimatorStore: null,
      };
      appendWords(element, model, line.words, false);
      this.inner.appendChild(element);
      return model;
    });
    this.layout();
  }

  // Line centres only move with the layout, so they are measured here rather
  // than per frame.
  layout() {
    this.lineCenters = this.lines.map((line) => {
      const top = line.HTMLElement.offsetTop;
      return top + line.HTMLElement.offsetHeight / 2;
    });
    this.center = this.viewport.clientHeight * this.anchor;
  }

  findLineIndexAt(positionMs) {
    let found = -1;
    for (let index = 0; index < this.lines.length; index++) {
      const line = this.lines[index];
      if (positionMs >= line.StartTime && positionMs < line.EndTime) found = index;
    }
    return found;
  }

  scrollTargetFor(index) {
    if (index < 0 || this.lineCenters[index] === undefined) return this.scroll?.p ?? 0;
    return this.center - this.lineCenters[index];
  }

  // Place the list on `positionMs` with everything at rest. Used before a
  // capture so frame zero is the settled mid-song view, not a startup glide.
  settle(positionMs) {
    this.activeIndex = this.findLineIndexAt(positionMs);
    const target = this.scrollTargetFor(this.activeIndex);
    this.scrollGoal = target;
    this.scroll = new Spring(target, SCROLL_GLIDE_FREQ, SCROLL_GLIDE_DAMPING);
    this.step(positionMs, 0, { drawOnly: true });
    this.inner.style.transform = `translate3d(0, ${target.toFixed(2)}px, 0)`;
  }

  step(positionMs, dt, { drawOnly = false } = {}) {
    if (!this.lines.length) return;
    const activeIndex = this.findLineIndexAt(positionMs);
    const changed = activeIndex !== this.activeIndex;
    if (changed) {
      this.activeIndex = activeIndex;
      if (activeIndex >= 0) this.scrollGoal = this.scrollTargetFor(activeIndex);
    }

    for (let index = 0; index < this.lines.length; index++) {
      const line = this.lines[index];
      const state = getState(positionMs, line.StartTime, line.EndTime);
      const stateChanged = line.RenderState !== state;
      if (stateChanged) {
        line.RenderState = state;
        line.HTMLElement.classList.toggle("Active", state === "Active");
        line.HTMLElement.classList.toggle("NotSung", state === "NotSung");
        line.HTMLElement.classList.toggle("Sung", state === "Sung");
      }

      // Depth blur: one pixel per line away from the playing line, capped at
      // 5px, and none on the line being sung.
      if ((changed || stateChanged) && activeIndex >= 0) {
        const distance = Math.abs(index - activeIndex);
        const inFocus = distance === 0 || state === "Active";
        const depthBlur = inFocus ? 0 : Math.min(5, 1 + distance);
        setStyleIfChanged(line.HTMLElement, "filter", depthBlur > 0 ? `blur(${depthBlur}px)` : "none", 0.25);
        if (state !== "Active") setStyleIfChanged(line.HTMLElement, "--BlurAmount", "0px", 0.25);
      }

      const pending = this.pending.has(line);
      const shouldAnimate = state === "Active" || stateChanged || (pending && lineNeedsAnimation(line));
      if (shouldAnimate) {
        for (const word of line.Syllables.Lead) {
          animateWord(word, state, positionMs, drawOnly ? 0 : dt);
        }
        this.pending.add(line);
      } else if (this.pending.delete(line)) {
        line.HTMLElement.classList.remove("ym-sl-animating");
      }
    }

    if (this.scroll) {
      if (drawOnly) {
        this.scroll.SetGoal(this.scrollGoal, true);
      } else {
        this.scroll.SetGoal(this.scrollGoal);
        let remaining = Math.min(dt, SCROLL_GLIDE_MAX_ELAPSED);
        let position = this.scroll.Step(Math.min(remaining, SCROLL_GLIDE_MAX_STEP));
        remaining -= SCROLL_GLIDE_MAX_STEP;
        while (remaining > 0 && !this.scroll.CanSleep()) {
          position = this.scroll.Step(Math.min(remaining, SCROLL_GLIDE_MAX_STEP));
          remaining -= SCROLL_GLIDE_MAX_STEP;
        }
        this.inner.style.transform = `translate3d(0, ${position.toFixed(2)}px, 0)`;
      }
    }
    this.lastPosition = positionMs;
  }
}
