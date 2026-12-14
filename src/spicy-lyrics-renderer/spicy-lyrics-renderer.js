(() => {
  // src/spicy-lyrics-renderer/shims/stores.ts
  function atom(initial) {
    let value = initial;
    const listeners2 = /* @__PURE__ */ new Set();
    return {
      get: () => value,
      set(next) {
        const previous = value;
        value = next;
        for (const listener of [...listeners2]) listener(value, previous);
      },
      listen(listener) {
        listeners2.add(listener);
        return () => listeners2.delete(listener);
      },
      subscribe(listener) {
        const wrapped = (next) => listener(next);
        listeners2.add(wrapped);
        return () => listeners2.delete(wrapped);
      }
    };
  }
  var $backgroundStyle = atom("none");
  var $backgroundBlur = atom(0);
  var $lyricsSize = atom(100);
  var $rendererVisualStyle = atom("spring");
  var isBloomRenderer = () => $rendererVisualStyle.get() === "bloom";
  var $minimalLyricsMode = atom(false);
  var $syllableMerge = atom("off");
  var $syllablePace = atom(false);
  var $romanizationDisplay = atom("underLine");
  var $lineHoverBackground = atom(true);
  var $duetLinePadding = atom(true);
  var $creditsFollowLastLine = atom(false);
  var $pinnedCredits = atom("off");
  var $skipSpicyFont = atom(false);
  var $showNpvDynamicBg = atom(false);
  var $disableNpvLyrics = atom(true);
  var $hideNpvLyricsWhenUnavailable = atom(true);
  var $showNoLyricsNotice = atom(false);
  var $showQueueWhenNoLyrics = atom(false);
  var $removeSpotifyLyricsButton = atom(false);
  var $lockedMediaBox = atom(false);
  var $popupLyricsAllowed = atom(false);
  var $viewControlsPosition = atom("Top");
  var $ttmlMakerMode = atom(false);
  var $ttmlUploadMode = atom("persistent");
  var $developerMode = atom(false);
  var $timelineOutsideMediaContent = atom(false);
  var $motionArtwork = atom(false);
  var $motionArtworkPriority = atom("motion");
  var $motionArtworkOnStage = atom(false);
  var $showVolumeSlider = atom(false);
  var $staticAutoScroll = atom("off");
  var $releaseYearPosition = atom("off");
  var $playbackOffset = atom(0);
  var $seekFadeCompensation = atom(false);
  var $scrollLeadEnabled = atom(false);
  var $scrollLeadMs = atom(250);
  var $smoothScrolling = atom(false);
  var $showScrollToActive = atom(false);
  var $animationFpsCapEnabled = atom(false);
  var $animationFpsCap = atom(60);
  var $spicyLyricsVersion = atom("6.5.10");
  var $currentLyricsType = atom("None");
  var $lyricsContainerExists = atom(false);
  var $currentlyFetching = atom(false);
  var $currentLyricsData = atom("");
  var $forceCompactMode = atom(false);
  var $lyricsGap = atom(0);

  // src/spicy-lyrics-renderer/shims/page-view.ts
  var PageContainer = null;
  function setPageContainer(element) {
    PageContainer = element;
  }

  // ../../../Documents/Clutter/spice lyrics source/spicy-lyrics-6.5.10/src/utils/CSS/Styles.ts
  function applyStyles(element, styles) {
    if (element) {
      Object.entries(styles).forEach(([key, value]) => {
        element.style[key] = value;
      });
    } else {
      console.warn("Element not found");
    }
  }
  function removeAllStyles(element) {
    if (element) {
      element.removeAttribute("style");
    } else {
      console.warn("Element not found");
    }
  }

  // src/spicy-lyrics-renderer/shims/simplebar.ts
  var ScrollSimplebar = {
    getScrollElement: () => document.querySelector("#SpicyLyricsPage .LyricsContent"),
    recalculate() {
    },
    getContentElement: () => document.querySelector("#SpicyLyricsPage .LyricsContent")
  };
  function MountScrollSimplebar() {
  }
  function RecalculateScrollSimplebar() {
  }
  function ClearScrollSimplebar() {
  }

  // ../../../Documents/Clutter/spice lyrics source/spicy-lyrics-6.5.10/src/utils/Lyrics/ConvertTime.ts
  function ConvertTime(time) {
    return time * 1e3;
  }

  // src/spicy-lyrics-renderer/shims/fetch-lyrics.ts
  function ClearLyricsPageContainer() {
  }

  // ../../../Documents/Clutter/spice lyrics source/spicy-lyrics-6.5.10/src/utils/Lyrics/isRtl.ts
  function isRtl(text) {
    if (!text || text.length === 0) return false;
    const rtlRegex = /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB1D-\uFB4F\uFB50-\uFDFF\uFE70-\uFEFF]/;
    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      if (/[\d\s,.;:?!()[\]{}"'\\/<>@#$%^&*_=+-]/.test(char)) {
        continue;
      }
      return rtlRegex.test(char);
    }
    return false;
  }
  var isRtl_default = isRtl;

  // src/spicy-lyrics-renderer/shims/ui-state.ts
  var $romanization = atom(false);
  var $forceCompactMode2 = atom(false);
  var $fromVersion = atom("");
  var $previousVersion = atom("");
  var $lastFetchedUri = atom(null);

  // src/spicy-lyrics-renderer/shims/global.ts
  var listeners = /* @__PURE__ */ new Map();
  var nextId = 1;
  var Event = {
    listen(name, callback) {
      const id = nextId++;
      listeners.set(id, { name, callback });
      return id;
    },
    unListen(id) {
      listeners.delete(id);
    },
    evoke(name, data) {
      for (const entry of [...listeners.values()]) {
        if (entry.name === name) entry.callback(data);
      }
    }
  };
  var Global = {
    Event,
    Saves: { shift_key_pressed: false },
    SetScope() {
    }
  };
  var global_default = Global;

  // src/spicy-lyrics-renderer/shims/spotify-player.ts
  var position = 0;
  var setPlaybackPosition = (ms) => {
    position = ms;
  };
  var SpotifyPlayer = {
    GetPosition: () => position,
    GetProgress: () => position,
    Seek: (ms) => {
      position = ms;
    },
    GetUri: () => "spotify:track:spicy-lyrics-renderer",
    GetId: () => "spicy-lyrics-renderer",
    GetDuration: () => 3e5,
    GetContentType: () => "track",
    IsPlaying: () => true,
    GetCover: () => "",
    Playbar: void 0
  };

  // src/spicy-lyrics-renderer/shims/cubic-spline.ts
  var Spline = class {
    xs;
    ys;
    ks;
    constructor(xs, ys) {
      this.xs = xs;
      this.ys = ys;
      this.ks = this.solveTangents();
    }
    solveTangents() {
      const { xs, ys } = this;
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
      r[0] = 3 * (ys[1] - ys[0]) / (firstH * firstH);
      const lastH = xs[n] - xs[n - 1];
      a[n] = 1 / lastH;
      b[n] = 2 / lastH;
      c[n] = 0;
      r[n] = 3 * (ys[n] - ys[n - 1]) / (lastH * lastH);
      for (let i = 1; i <= n; i++) {
        const m = a[i] / b[i - 1];
        b[i] -= m * c[i - 1];
        r[i] -= m * r[i - 1];
      }
      const ks = new Array(n + 1).fill(0);
      ks[n] = r[n] / b[n];
      for (let i = n - 1; i >= 0; i--) {
        ks[i] = (r[i] - c[i] * ks[i + 1]) / b[i];
      }
      return ks;
    }
    at(value) {
      const { xs, ys, ks } = this;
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
  };

  // src/spicy-lyrics-renderer/shims/d3-ease.ts
  var easeSinOut = (t) => Math.sin(t * Math.PI / 2);

  // ../../../Documents/Clutter/spice lyrics source/spicy-lyrics-6.5.10/src/utils/Lyrics/Animator/Shared.ts
  var IdleLyricsScale = 0.95;
  var IdleEmphasisLyricsScale = 0.95;
  var timeOffset = 0;
  var BlurMultiplier = 1.25;

  // src/spicy-lyrics-renderer/shims/virtualizer.ts
  function initLyricsVirtualizer(_scrollElement, container, lines) {
    container.style.height = "auto";
    for (const line of lines) container.appendChild(line);
  }
  function destroyLyricsVirtualizer() {
  }
  function isBgPopActive() {
    return false;
  }
  function isLyricsListMoving() {
    return false;
  }
  function setOnNewElementMounted(_callback) {
  }
  function syncDetachedBackgroundLines() {
  }

  // ../../../Documents/Clutter/spice lyrics source/spicy-lyrics-6.5.10/src/modules/Spring.ts
  var SLEEP_OFFSET_SQ_LIMIT = (1 / 3840) ** 2;
  var SLEEP_VELOCITY_SQ_LIMIT = 0.01 ** 2;
  var EPS = 1e-5;
  var pi = Math.PI;
  var exp = Math.exp;
  var sin = Math.sin;
  var cos = Math.cos;
  var sqrt = Math.sqrt;
  var Spring = class {
    d;
    f;
    g;
    p;
    v;
    constructor(startPosition, frequency, dampingRatio, goal) {
      this.d = dampingRatio;
      this.f = frequency;
      this.g = goal ?? startPosition;
      this.p = startPosition;
      this.v = 0;
    }
    Step(dt) {
      const d = this.d;
      const f = this.f * (2 * pi);
      const g = this.g;
      let p = this.p;
      let v = this.v;
      if (d === 1) {
        const q = exp(-f * dt);
        const w = dt * q;
        const c0 = q + w * f;
        const c2 = q - w * f;
        const c3 = w * f * f;
        const o = p - g;
        p = o * c0 + v * w + g;
        v = v * c2 - o * c3;
      } else if (d < 1) {
        const q = exp(-d * f * dt);
        const c = sqrt(1 - d * d);
        const i = cos(dt * f * c);
        const j = sin(dt * f * c);
        let z;
        if (c > EPS) {
          z = j / c;
        } else {
          const a = dt * f;
          z = a + (a * a * (c * c) * (c * c) / 20 - c * c) * (a * a * a) / 6;
        }
        let y;
        if (f * c > EPS) {
          y = j / (f * c);
        } else {
          const b = f * c;
          y = dt + (dt * dt * (b * b) * (b * b) / 20 - b * b) * (dt * dt * dt) / 6;
        }
        const o = p - g;
        p = (o * (i + z * d) + v * y) * q + g;
        v = (v * (i - z * d) - o * (z * f)) * q;
      } else {
        const c = sqrt(d * d - 1);
        const r1 = -f * (d + c);
        const r2 = -f * (d - c);
        const ec1 = exp(r1 * dt);
        const ec2 = exp(r2 * dt);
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
    CanSleep() {
      if (this.v * this.v > SLEEP_VELOCITY_SQ_LIMIT) return false;
      const offset = this.p - this.g;
      if (offset * offset > SLEEP_OFFSET_SQ_LIMIT) return false;
      return true;
    }
    GetGoal() {
      return this.g;
    }
    SetGoal(goal, replacePosition) {
      this.g = goal;
      if (replacePosition) {
        this.p = goal;
        this.v = 0;
      }
    }
    SetDampingRatio(dampingRatio) {
      this.d = dampingRatio;
    }
    SetFrequency(frequency) {
      this.f = frequency;
    }
  };

  // src/spicy-lyrics-renderer/shims/experiments.ts
  function isExperimentEnabled() {
    return false;
  }

  // src/spicy-lyrics-renderer/shims/romanized-row.ts
  var RomanizeUnderLine = () => false;
  function AppendSyllableRomanization() {
  }
  function AppendLineRomanization() {
  }
  function UpdateRomanizedRow() {
  }

  // ../../../Documents/Clutter/spice lyrics source/spicy-lyrics-6.5.10/src/utils/Lyrics/Animator/CubicBezier.ts
  function cubicBezier(x1, y1, x2, y2) {
    const cx = 3 * x1;
    const bx = 3 * (x2 - x1) - cx;
    const ax = 1 - cx - bx;
    const cy = 3 * y1;
    const by = 3 * (y2 - y1) - cy;
    const ay = 1 - cy - by;
    const curveX = (t) => ((ax * t + bx) * t + cx) * t;
    const curveY = (t) => ((ay * t + by) * t + cy) * t;
    const slopeX = (t) => (3 * ax * t + 2 * bx) * t + cx;
    return (x) => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 8; i++) {
        const error = curveX(t) - x;
        if (Math.abs(error) < 1e-6) return curveY(t);
        const slope = slopeX(t);
        if (Math.abs(slope) < 1e-6) break;
        t = Math.min(1, Math.max(0, t - error / slope));
      }
      let lo = 0;
      let hi = 1;
      t = x;
      while (hi - lo > 1e-6) {
        if (curveX(t) < x) lo = t;
        else hi = t;
        t = (lo + hi) / 2;
      }
      return curveY(t);
    };
  }

  // ../../../Documents/Clutter/spice lyrics source/spicy-lyrics-6.5.10/src/utils/Lyrics/Animator/Lyrics/LyricsAnimator.ts
  var GetSpline = (range) => {
    const times = range.map((value) => value.Time);
    const values = range.map((value) => value.Value);
    return new Spline(times, values);
  };
  var Clamp = (value, min, max) => {
    return Math.max(min, Math.min(value, max));
  };
  var LetterGlowMultiplier_Opacity = 185;
  var ScaleRange = [
    { Time: 0, Value: 0.95 },
    {
      Time: 0.7,
      Value: 1.0505
      /* 1.025 */
    },
    { Time: 1, Value: 1 }
  ];
  var LetterScaleRange = [
    { Time: 0, Value: 0.95 },
    {
      Time: 0.7,
      Value: 1.175
      /* 1.025 */
    },
    { Time: 1, Value: 1 }
  ];
  var SimpleLetterScaleRange = [
    { Time: 0, Value: 0.95 },
    { Time: 0.7, Value: 1.07 },
    { Time: 1, Value: 1 }
  ];
  var YOffsetRange = [
    { Time: 0, Value: 1 / 100 },
    { Time: 0.9, Value: -(1 / 60) },
    { Time: 1, Value: 0 }
  ];
  var GlowRange = [
    { Time: 0, Value: 0 },
    { Time: 0.15, Value: 1 },
    { Time: 0.6, Value: 1 },
    { Time: 1, Value: 0 }
  ];
  var SimpleYOffsetRange = [
    { Time: 0, Value: 1 / 100 },
    { Time: 1, Value: -0.033 }
  ];
  var ScaleSpline = GetSpline(ScaleRange);
  var LetterScaleSpline = GetSpline(
    isBloomRenderer() ? SimpleLetterScaleRange : LetterScaleRange
  );
  var YOffsetSpline = GetSpline(
    isBloomRenderer() ? SimpleYOffsetRange : YOffsetRange
  );
  var LetterYOffsetRange = [
    { Time: 0, Value: 1 / 100 },
    { Time: 0.9, Value: -(1 / 56) },
    { Time: 1, Value: 0 }
  ];
  var SimpleLetterYOffsetRange = [
    { Time: 0, Value: 1 / 100 },
    { Time: 0.9, Value: -(1 / 62) },
    { Time: 1, Value: 0 }
  ];
  var LetterYOffsetSpline = GetSpline(
    isBloomRenderer() ? SimpleLetterYOffsetRange : LetterYOffsetRange
  );
  var GlowSpline = GetSpline(GlowRange);
  var YOffsetDamping = 0.4;
  var YOffsetFrequency = 1.45;
  var ScaleDamping = 0.64;
  var ScaleFrequency = 0.88;
  var GlowDamping = 0.56;
  var GlowFrequency = 1.18;
  var getDotOpacityRange = (simpleLyricsMode) => [
    // Controls element opacity
    { Time: 0, Value: simpleLyricsMode ? 0.27 : 0.35 },
    // Resting (NotSung)
    { Time: 0.6, Value: 1 },
    // Peak animation
    { Time: 1, Value: 1 }
    // End (Sung)
  ];
  var DotAnimations = {
    YOffsetDamping: 0.4,
    YOffsetFrequency: 1.25,
    ScaleDamping: 0.6,
    ScaleFrequency: 0.7,
    GlowDamping: 0.5,
    GlowFrequency: 1,
    OpacityDamping: 0.5,
    OpacityFrequency: 1,
    ScaleRange: [
      { Time: 0, Value: 0.75 },
      // Resting (NotSung)
      { Time: 0.7, Value: 1.05 },
      // Peak animation
      { Time: 1, Value: 1 }
      // End (Sung)
    ],
    YOffsetRange: [
      // Relative to font-size
      { Time: 0, Value: 0 },
      // Resting (NotSung)
      { Time: 0.9, Value: -0.12 },
      // Peak animation
      { Time: 1, Value: 0 }
      // End (Sung)
    ],
    GlowRange: [
      // Controls --text-shadow-opacity and --text-shadow-blur-radius indirectly
      { Time: 0, Value: 0 },
      // Resting (NotSung)
      { Time: 0.6, Value: 1 },
      // Peak animation
      { Time: 1, Value: 1 }
      // End (Sung) - Note: Inspiration code ends at 1, might need adjustment based on visual needs
    ]
  };
  var DotGroupAnimations = {
    YOffsetDamping: 0.4,
    YOffsetFrequency: 1.25,
    ScaleDamping: 0.7,
    // 0.6
    ScaleFrequency: 5,
    // 4
    ScaleRange: [
      // Time is actually real-time (so in seconds)
      {
        Time: 0,
        Value: 0
      },
      {
        Time: 0.2,
        Value: 1.05
      },
      {
        Time: -0.075,
        Value: 1.15
      },
      {
        Time: -0,
        Value: 0
      }
      // Rest
    ],
    OpacityRange: [
      {
        Time: 0,
        Value: 0
      },
      {
        Time: 0.5,
        Value: 1
      },
      {
        Time: -0.075,
        Value: 1
      },
      {
        Time: -0,
        Value: 0
      }
      // Rest
    ],
    YOffsetRange: [
      // This is relative to the font-size
      {
        Time: 0,
        Value: 1 / 100
      },
      // Lowest
      {
        Time: 0.9,
        Value: -(1 / 60)
      },
      // Highest
      {
        Time: 1,
        Value: 0
      }
      // Rest
    ]
  };
  var DotScaleSpline = GetSpline(DotAnimations.ScaleRange);
  var DotYOffsetSpline = GetSpline(DotAnimations.YOffsetRange);
  var DotGlowSpline = GetSpline(DotAnimations.GlowRange);
  var DotOpacitySpline = GetSpline(getDotOpacityRange(isBloomRenderer()));
  var createLetterSprings = () => {
    return {
      Scale: new Spring(LetterScaleSpline.at(0), ScaleFrequency, ScaleDamping),
      YOffset: new Spring(LetterYOffsetSpline.at(0), YOffsetFrequency, YOffsetDamping),
      Glow: new Spring(GlowSpline.at(0), GlowFrequency, GlowDamping)
    };
  };
  $rendererVisualStyle.subscribe((style) => {
    const simpleLyricsMode = style === "bloom";
    YOffsetSpline = GetSpline(simpleLyricsMode ? SimpleYOffsetRange : YOffsetRange);
    DotOpacitySpline = GetSpline(getDotOpacityRange(simpleLyricsMode));
    LetterYOffsetSpline = GetSpline(simpleLyricsMode ? SimpleLetterYOffsetRange : LetterYOffsetRange);
    LetterScaleSpline = GetSpline(simpleLyricsMode ? SimpleLetterScaleRange : LetterScaleRange);
  });
  var SungLetterGlow = 0.2;
  var RefreshedEmphasis = {
    // How much bigger a letter gets, at full strength.
    Scale: 0.14,
    // Strength grows from nothing at FromMs to full at ToMs.
    FromMs: 1e3,
    ToMs: 2e3,
    // Letters set off across this share of the word, at most MaxStaggerMs apart.
    Stagger: 0.4,
    MaxStaggerMs: 400,
    // Neither the swell nor the ease back takes longer than this.
    MaxPhaseMs: 3e3,
    // The glow: white, at most this alpha, blurred by BlurEm + BlurPx.
    GlowAlpha: 0.5,
    BlurEm: 0.17,
    BlurPx: 1
  };
  var RefreshedLift = {
    Em: 0.0588,
    // Angular frequency (rad/s) and damping ratio.
    Omega: 5,
    Damping: 0.93
  };
  function getRefreshedWaveStrength(duration) {
    return { Duration: Math.max(1, duration) };
  }
  var emphasisEase = cubicBezier(0.25, 0.1, 0.25, 1);
  function getRefreshedLift(elapsed) {
    if (elapsed <= 0) return 0;
    const { Omega: w, Damping: z } = RefreshedLift;
    const t = elapsed / 1e3;
    const decay = Math.exp(-z * w * t);
    if (decay < 1e-4) return 1;
    const wd = w * Math.sqrt(1 - z * z);
    return 1 - decay * (Math.cos(wd * t) + z * w / wd * Math.sin(wd * t));
  }
  var _letterWidthsEm = /* @__PURE__ */ new WeakMap();
  function getLetterWidthsEm(letters) {
    const first = letters[0]?.HTMLElement;
    if (first && !_letterWidthsEm.has(first)) {
      const fontPx = parseFloat(getComputedStyle(first).fontSize) || 0;
      if (fontPx > 0 && first.offsetWidth > 0) {
        for (const letter of letters) {
          _letterWidthsEm.set(letter.HTMLElement, letter.HTMLElement.offsetWidth / fontPx);
        }
      }
    }
    return letters.map((letter) => _letterWidthsEm.get(letter.HTMLElement) ?? 0);
  }
  var restingFlame = (rest) => ({
    Rest: rest,
    Scale: [],
    X: [],
    Y: [],
    Glow: [],
    Moving: []
  });
  var FlameBefore = restingFlame(0);
  var FlameAfter = restingFlame(1);
  function getRefreshedFlame(letters, position3, strength) {
    const E = RefreshedEmphasis;
    const n = Math.max(1, letters.length);
    const duration = strength.Duration;
    const phase = Math.min(duration, E.MaxPhaseMs);
    const stagger = Math.min(E.Stagger * duration / n, E.MaxStaggerMs);
    const holdMs = 2 * duration / n;
    const peak = E.Scale * (Clamp(duration / E.FromMs, 1, E.ToMs / E.FromMs) - 1);
    const held = emphasisEase(Math.min(1, holdMs / phase));
    const elapsed = position3 - (letters[0]?.StartTime ?? 0);
    if (elapsed <= 0) return FlameBefore;
    const lastAt = elapsed - (n - 1) * stagger;
    if (lastAt >= holdMs + phase && getRefreshedLift(lastAt) === 1) return FlameAfter;
    const scale = [];
    const glow = [];
    const y = [];
    const moving = [];
    for (let i = 0; i < n; i++) {
      const at = elapsed - i * stagger;
      let amount = 0;
      if (at > 0 && at < holdMs) amount = emphasisEase(Math.min(1, at / phase));
      else if (at >= holdMs) amount = held * (1 - emphasisEase(Math.min(1, (at - holdMs) / phase)));
      const lift = getRefreshedLift(at);
      scale.push(1 + peak * amount);
      glow.push(E.GlowAlpha * amount);
      y.push(-RefreshedLift.Em * lift);
      moving.push(at < holdMs + phase || lift < 1);
    }
    const widths = getLetterWidthsEm(letters);
    const half = scale.map((s, i) => (s - 1) * (widths[i] ?? 0) / 2);
    const x = Array.from({ length: n }, () => 0);
    const middle = n % 2 === 0 ? n / 2 - 0.5 : Math.floor(n / 2);
    const leftStart = Number.isInteger(middle) ? middle - 1 : Math.floor(middle);
    const rightStart = Number.isInteger(middle) ? middle + 1 : Math.ceil(middle);
    for (let i = leftStart; i >= 0; i--) {
      let push = half[i];
      if (i + 1 <= middle) push += half[i + 1];
      if (i + 1 < middle) push += Math.abs(x[i + 1]);
      x[i] = -push / 2;
    }
    for (let i = rightStart; i < n; i++) {
      let push = half[i];
      if (i - 1 >= middle) push += half[i - 1];
      if (i - 1 > middle) push += Math.abs(x[i - 1]);
      x[i] = push / 2;
    }
    return { Scale: scale, X: x, Y: y, Glow: glow, Moving: moving };
  }
  var _groupFlames = /* @__PURE__ */ new Map();
  var _groupFlamesAt = NaN;
  var sliceFlame = (flame, from, count) => flame.Rest !== void 0 ? flame : {
    Scale: flame.Scale.slice(from, from + count),
    X: flame.X.slice(from, from + count),
    Y: flame.Y.slice(from, from + count),
    Glow: flame.Glow.slice(from, from + count),
    Moving: flame.Moving.slice(from, from + count)
  };
  function getWordFlame(word, position3) {
    const group = word.FlameGroup;
    if (!group) {
      return getRefreshedFlame(
        word.Letters,
        position3,
        getRefreshedWaveStrength(word.EndTime - word.StartTime)
      );
    }
    if (position3 !== _groupFlamesAt) {
      _groupFlames = /* @__PURE__ */ new Map();
      _groupFlamesAt = position3;
    }
    let flame = _groupFlames.get(group);
    if (!flame) {
      flame = getRefreshedFlame(
        group.Letters,
        position3,
        getRefreshedWaveStrength(group.EndTime - group.StartTime)
      );
      _groupFlames.set(group, flame);
    }
    return sliceFlame(flame, word.FlameOffset ?? 0, word.Letters?.length ?? 0);
  }
  function getRefreshedFloat(startTime, position3) {
    return getRefreshedLift(position3 - startTime);
  }
  var refreshedLiftOffset = (lift) => -RefreshedLift.Em * lift;
  var RefreshedSweep = {
    // Mixed.css --SLR_FadeWidth, in em.
    FadeEm: 0.882,
    Reach: {
      RowEnd: 1,
      // Words of two letters or fewer, then longer ones.
      Short: 0.5,
      Word: 0.25,
      // Split (emphasized) words, short and longer.
      ShortSplit: 0.25,
      Split: 0.12
    },
    RushMs: 500
  };
  function getSweepReach(word, rowEnd) {
    const R = RefreshedSweep.Reach;
    const letters = word.WordLetters ?? word.Letters?.length ?? (word.HTMLElement.textContent ?? "").trim().length;
    if (word.LetterGroup) return letters <= 2 ? R.ShortSplit : R.Split;
    if (rowEnd) return R.RowEnd;
    return letters <= 2 ? R.Short : R.Word;
  }
  var _lineSweeps = /* @__PURE__ */ new WeakMap();
  var _sweepLineSizes = /* @__PURE__ */ new WeakMap();
  var _sweepResize = null;
  var _sweptLines = null;
  function resetLineSweeps(lines) {
    if (lines === _sweptLines) return;
    _sweptLines = lines;
    _sweepResize?.disconnect();
  }
  function getLineSweep(lineEl, words) {
    const kept = _lineSweeps.get(lineEl);
    if (kept && kept.Spans.length === words.length) return kept;
    const spans = [];
    const tops = [];
    let x = 0;
    let fontPx = 0;
    for (const word of words) {
      if (word.Dot) {
        spans.push(null);
        tops.push(0);
        continue;
      }
      const width = word.HTMLElement.offsetWidth;
      tops.push(word.HTMLElement.offsetTop);
      let letterX = null;
      let letterW = null;
      if (word.LetterGroup && word.Letters) {
        letterX = [];
        letterW = [];
        let lx = 0;
        for (const letter of word.Letters) {
          const lw = letter.HTMLElement.offsetWidth;
          letterX.push(lx);
          letterW.push(lw);
          lx += lw;
        }
      }
      if (!fontPx) fontPx = parseFloat(getComputedStyle(word.HTMLElement).fontSize) || 0;
      spans.push({
        X: x,
        W: width,
        LetterX: letterX,
        LetterW: letterW,
        Reach: 0,
        RowStart: false,
        RowEnd: false
      });
      x += width;
    }
    if (x <= 0 || fontPx <= 0) return null;
    let prev = -1;
    for (let i = 0; i < spans.length; i++) {
      const span = spans[i];
      if (!span) continue;
      if (prev < 0 || tops[i] > tops[prev] + 1) {
        span.RowStart = true;
        if (prev >= 0) spans[prev].RowEnd = true;
      }
      prev = i;
    }
    if (prev >= 0) spans[prev].RowEnd = true;
    for (let i = 0; i < spans.length; i++) {
      const span = spans[i];
      if (span) span.Reach = getSweepReach(words[i], span.RowEnd);
    }
    const sweep = {
      Spans: spans,
      Fade: fontPx * RefreshedSweep.FadeEm,
      Edges: Array.from({ length: words.length }, () => -Infinity)
    };
    _lineSweeps.set(lineEl, sweep);
    _sweepResize ??= new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        const prev2 = _sweepLineSizes.get(entry.target);
        if (prev2 !== void 0 && (prev2.W !== width || prev2.H !== height)) {
          _lineSweeps.delete(entry.target);
        }
        _sweepLineSizes.set(entry.target, { W: width, H: height });
      }
    });
    _sweepResize.observe(lineEl);
    return sweep;
  }
  function dropLineSweep(lineEl) {
    if (!_lineSweeps.delete(lineEl)) return;
    _sweepLineSizes.delete(lineEl);
    _sweepResize?.unobserve(lineEl);
  }
  function getPacedShare(word, span, position3) {
    const letters = word.Letters;
    const { LetterX: lx, LetterW: lw } = span;
    if (!letters?.length || !lx || !lw || letters.length !== lx.length) return null;
    const width = lx[lx.length - 1] + lw[lw.length - 1];
    if (width <= 0) return null;
    let x = 0;
    for (let j = 0; j < letters.length; j++) {
      const letter = letters[j];
      if (position3 < letter.StartTime) break;
      const length = letter.EndTime - letter.StartTime;
      const filled = length > 0 ? Math.min(1, (position3 - letter.StartTime) / length) : 1;
      x = lx[j] + lw[j] * filled;
      if (filled < 1) break;
    }
    return Math.min(1, x / width);
  }
  function updateLineSweep(sweep, words, position3) {
    const { Spans: spans, Edges: edges } = sweep;
    const half = sweep.Fade / 2;
    let reached = -Infinity;
    let carried = -Infinity;
    for (let i = 0; i < spans.length; i++) {
      const span = spans[i];
      if (!span) continue;
      const word = words[i];
      const start = span.X - half;
      const from = span.RowStart ? start : Math.max(start, carried);
      const to = Math.max(from, span.X + span.W + sweep.Fade * span.Reach - half);
      carried = to;
      let at = -Infinity;
      if (position3 >= word.EndTime) {
        at = to;
        const lit = span.X + span.W + half;
        if (span.RowEnd && to < lit) {
          at = to + (lit - to) * Math.min(1, (position3 - word.EndTime) / RefreshedSweep.RushMs);
        }
      } else if (position3 > word.StartTime) {
        const paced = word.Paced ? getPacedShare(word, span, position3) : null;
        const share = paced ?? (position3 - word.StartTime) / (word.EndTime - word.StartTime);
        at = from + (to - from) * share;
      }
      edges[i] = at;
      if (at > reached) reached = at;
    }
    let before = -Infinity;
    for (let i = 0; i < spans.length; i++) {
      const span = spans[i];
      if (!span) continue;
      if (span.RowStart) before = -Infinity;
      const word = words[i];
      const at = edges[i];
      if (position3 >= word.EndTime) edges[i] = reached;
      else if (position3 <= word.StartTime) edges[i] = before;
      if (at > before) before = at;
    }
  }
  function getSweepGradientPosition(edge, x, width, fade) {
    if (edge === -Infinity) return -50;
    const rest = (width + fade / 2 - (edge - x)) / (width + fade);
    return Clamp(100 - 150 * rest, -50, 100);
  }
  function getSweepLetterPosition(sweep, wordIndex, letterIndex) {
    const span = sweep.Spans[wordIndex];
    if (!span?.LetterX || !span.LetterW || letterIndex >= span.LetterX.length) return null;
    return getSweepGradientPosition(
      sweep.Edges[wordIndex],
      span.X + span.LetterX[letterIndex],
      span.LetterW[letterIndex],
      sweep.Fade
    );
  }
  var LetterTone = { Unlit: 0.18, Lit: 0.94 };
  function setLetterLit(letter, gradient) {
    const lit = Clamp((gradient + 50) / 150, 0, 1);
    const tone = LetterTone.Unlit + (LetterTone.Lit - LetterTone.Unlit) * lit;
    setStyleIfChanged(letter.HTMLElement, "--SLR_LetterLit", tone.toFixed(3), 5e-3);
  }
  function stepRefreshedLetter(letter, index, flame, liftScale = 1) {
    const E = RefreshedEmphasis;
    const scale = flame.Scale[index] ?? 1;
    const x = flame.X[index] ?? 0;
    const y = (flame.Y[index] ?? -RefreshedLift.Em * (flame.Rest ?? 0)) * liftScale;
    const glow = flame.Glow[index] ?? 0;
    const moving = flame.Moving[index] ?? false;
    const tx = x.toFixed(4);
    const ty = y.toFixed(4);
    const still = x === 0 && y === 0 || !moving && Number(tx) === 0 && Number(ty) === 0;
    setStyleIfChanged(letter.HTMLElement, "transform", still ? "none" : `translate3d(${tx}em, ${ty}em, 0)`);
    setStyleIfChanged(letter.HTMLElement, "scale", `${scale}`, moving ? 5e-4 : 0);
    setStyleIfChanged(
      letter.HTMLElement,
      "--text-shadow-blur-radius",
      `calc(${E.BlurEm}em + ${E.BlurPx}px)`
    );
    setStyleIfChanged(letter.HTMLElement, "--text-shadow-opacity", `${glow * 100}%`, moving ? 0.5 : 0);
    return moving;
  }
  function promoteToGPU(el) {
    el.style.willChange = "transform, opacity, text-shadow, scale";
    el.style.backfaceVisibility = "hidden";
  }
  var _gpuPromotedLines = /* @__PURE__ */ new WeakSet();
  var PARK_OFFSET = 5e-4;
  function parkSettledLine(lineEl) {
    for (const el of lineEl.querySelectorAll(".word, .letterGroup")) {
      const offset = _styleCache.get(el)?.get("transform");
      if (typeof offset !== "number" || Math.abs(offset) > PARK_OFFSET || !el.style.transform) continue;
      queueStyle(el, "transform", "");
    }
  }
  function promoteLineToGPU(el) {
    if (_gpuPromotedLines.has(el)) return;
    promoteToGPU(el);
    _gpuPromotedLines.add(el);
  }
  var _styleCache = /* @__PURE__ */ new WeakMap();
  var _styleQueue = /* @__PURE__ */ new Map();
  function queueStyle(el, prop, value) {
    let props = _styleQueue.get(el);
    if (!props) {
      props = /* @__PURE__ */ new Map();
      _styleQueue.set(el, props);
    }
    props.set(prop, value);
  }
  function setStyleIfChanged(el, prop, value, epsilon = 0, compareValue) {
    let map = _styleCache.get(el);
    if (!map) {
      map = /* @__PURE__ */ new Map();
      _styleCache.set(el, map);
    }
    let next = compareValue ?? parseFloat(value);
    if (Number.isNaN(next)) next = value;
    const prev = map.get(prop);
    if (prev !== void 0) {
      if (typeof prev === "number" && typeof next === "number") {
        if (Math.abs(prev - next) <= epsilon) return;
      } else if (prev === next) {
        return;
      }
    }
    queueStyle(el, prop, value);
    map.set(prop, next);
  }
  function setClass(el, cls, on) {
    if (el.classList.contains(cls) === on) return false;
    el.classList.toggle(cls, on);
    return true;
  }
  var TRANSLATION_ROW_CLASSES = ["slt-interleaved-translation", "slt-replace-line", "slt-romanization-line"];
  var hasTranslationRow = (line) => {
    const next = line.nextElementSibling;
    return !!next && TRANSLATION_ROW_CLASSES.some((cls) => next.classList.contains(cls));
  };
  var sungAfterMarked = [];
  var sungAfterSpare = [];
  function markSungAfterActive(lines, position3, first) {
    if (first === -1 && sungAfterMarked.length === 0) return;
    const marked = sungAfterSpare;
    marked.length = 0;
    if (first !== -1) {
      for (let i = first + 1; i < lines.length; i++) {
        const line = lines[i];
        if (!line.HTMLElement.isConnected) continue;
        if (getElementState(position3, line.StartTime, line.EndTime) !== "Sung") continue;
        if (hasTranslationRow(line.HTMLElement)) continue;
        setClass(line.HTMLElement, "SungAfterActive", true);
        marked.push(line.HTMLElement);
      }
    }
    for (const el of sungAfterMarked) {
      if (!marked.includes(el)) setClass(el, "SungAfterActive", false);
    }
    sungAfterSpare = sungAfterMarked;
    sungAfterMarked = marked;
  }
  var bgGroupsMarked = false;
  var bgDetachedFlips = [];
  function markBackgroundGroups(lines, position3, enabled) {
    if (!enabled && !bgGroupsMarked) return;
    bgGroupsMarked = enabled;
    let leadState = "NotSung";
    let moving = null;
    for (const line of lines) {
      const state = getElementState(position3, line.StartTime, line.EndTime);
      if (!line.BGLine) {
        leadState = state;
        continue;
      }
      let open = enabled && (leadState === "Active" || state === "Active");
      if (enabled && !open && leadState === "Sung" && state === "Sung" && line.HTMLElement.classList.contains("GroupActive")) {
        moving ??= isLyricsListMoving();
        open = !moving;
      }
      if (setClass(line.HTMLElement, "GroupActive", open) && !line.HTMLElement.isConnected) {
        bgDetachedFlips.push(line.HTMLElement);
      }
    }
    if (bgDetachedFlips.length > 0) {
      syncDetachedBackgroundLines(bgDetachedFlips);
      bgDetachedFlips.length = 0;
    }
  }
  var RefreshedDots = {
    Dim: 0.18,
    Lit: 0.94,
    EnterMs: 750,
    // one dot's fade-in, accelerating
    EnterStaggerMs: 50,
    BreathMs: 4e3,
    // the shortest breath
    BreathScale: 0.2,
    // Leaving: the swell, then the shrink and fade.
    ExitGrowMs: 750,
    ExitShrinkMs: 250,
    ExitScale: 0.5
  };
  var dotFillEase = cubicBezier(0, 0.25, 1, 0.58);
  var dotExitEase = cubicBezier(0.25, 0, 1, 0.2);
  var dotBreathEase = cubicBezier(0.5, 0.02, 0.42, 0.98);
  function dotBreath(x) {
    const extra = RefreshedDots.BreathScale;
    return x < 0.5 ? 1 + extra * dotBreathEase(x * 2) : 1 + extra - extra * dotBreathEase((x - 0.5) * 2);
  }
  function animateRefreshedDot(line, dot, index, position3) {
    const D = RefreshedDots;
    const el = dot.HTMLElement;
    const group = el.parentElement;
    const count = Math.max(1, group?.children.length ?? 3);
    const elapsed = position3 - line.StartTime;
    const exitAt = Math.max(0, line.EndTime - line.StartTime - preHiddenDotLineMs - D.ExitGrowMs);
    const share = (exitAt + D.ExitGrowMs) / count;
    let fill;
    if (index < count - 1) {
      fill = dotFillEase(Clamp((elapsed - index * share) / share, 0, 1));
    } else {
      const from = index * share;
      const room = Math.max(1, exitAt - from);
      const reached = Math.min(1, room / share);
      fill = elapsed < exitAt ? reached * dotFillEase(Clamp((elapsed - from) / room, 0, 1)) : reached + (1 - reached) * Clamp((elapsed - exitAt) / D.ExitGrowMs, 0, 1);
    }
    const enter = Clamp((elapsed - index * D.EnterStaggerMs) / D.EnterMs, 0, 1) ** 2;
    const opacity = (D.Dim + (D.Lit - D.Dim) * fill) * enter;
    setStyleIfChanged(el, "opacity", `${opacity}`, 1e-3);
    setStyleIfChanged(el, "scale", "1", 1e-3);
    setStyleIfChanged(el, "transform", "translate3d(0, calc(var(--DefaultLyricsSize) * 0), 0)", 1e-4, 0);
    setStyleIfChanged(el, "--text-shadow-opacity", "0%", 1);
    if (index !== 0 || !group) return;
    const breathScale = (at) => {
      const cycles = Math.floor(exitAt / D.BreathMs);
      if (cycles < 1) return 1;
      const length = exitAt / cycles;
      return dotBreath(Clamp(at, 0, exitAt) % length / length);
    };
    let scale;
    let groupOpacity = 1;
    if (elapsed < exitAt) {
      scale = breathScale(elapsed);
    } else if (elapsed < exitAt + D.ExitGrowMs) {
      const from = breathScale(exitAt);
      const top = 1 + D.BreathScale;
      scale = from + (top - from) * emphasisEase((elapsed - exitAt) / D.ExitGrowMs);
    } else {
      const x = dotExitEase(Clamp((elapsed - exitAt - D.ExitGrowMs) / D.ExitShrinkMs, 0, 1));
      scale = 1 + D.BreathScale + (D.ExitScale - 1 - D.BreathScale) * x;
      groupOpacity = 1 - x;
    }
    setStyleIfChanged(group, "transform", `scale(${scale})`, 5e-4, scale);
    setStyleIfChanged(group, "opacity", `${groupOpacity}`, 1e-3);
  }
  function resetDotGroupBreath(dot) {
    const group = dot.HTMLElement.parentElement;
    if (!group) return;
    const cache = _styleCache.get(group);
    const prev = cache?.get("transform");
    if (prev !== void 0 && prev !== 1) setStyleIfChanged(group, "transform", "scale(1)", 0, 1);
    const prevOpacity = cache?.get("opacity");
    if (prevOpacity !== void 0 && prevOpacity !== 1) setStyleIfChanged(group, "opacity", "1", 0);
  }
  function flushStyleBatch() {
    if (_styleQueue.size === 0) return;
    for (const [el, props] of _styleQueue) {
      for (const [prop, value] of props) {
        el.style.setProperty(prop, value);
      }
    }
    _styleQueue.clear();
  }
  var createWordSprings = () => {
    if (isBloomRenderer()) {
      return {
        Scale: {
          Step: () => {
          },
          SetGoal: () => {
          }
        },
        /* YOffset: {
          Step: () => {},
          SetGoal: () => {},
        }, */
        // Refreshed: critically damped, so the word comes up and stops with no overshoot.
        YOffset: new Spring(
          YOffsetSpline.at(0),
          YOffsetFrequency,
          1
        ),
        Glow: {
          Step: () => {
          },
          SetGoal: () => {
          }
        }
      };
    }
    return {
      Scale: new Spring(ScaleSpline.at(0), ScaleFrequency, ScaleDamping),
      YOffset: new Spring(YOffsetSpline.at(0), YOffsetFrequency, YOffsetDamping),
      Glow: new Spring(GlowSpline.at(0), GlowFrequency, GlowDamping)
    };
  };
  var createDotSprings = () => {
    if (isBloomRenderer()) {
      return {
        Scale: {
          Step: () => {
          },
          SetGoal: () => {
          }
        },
        YOffset: {
          Step: () => {
          },
          SetGoal: () => {
          }
        },
        Glow: {
          Step: () => {
          },
          SetGoal: () => {
          }
        },
        Opacity: new Spring(
          DotOpacitySpline.at(0),
          DotAnimations.OpacityFrequency,
          DotAnimations.OpacityDamping
        )
      };
    }
    return {
      Scale: new Spring(
        DotScaleSpline.at(0),
        DotAnimations.ScaleFrequency,
        DotAnimations.ScaleDamping
      ),
      YOffset: new Spring(
        DotYOffsetSpline.at(0),
        DotAnimations.YOffsetFrequency,
        DotAnimations.YOffsetDamping
      ),
      Glow: new Spring(DotGlowSpline.at(0), DotAnimations.GlowFrequency, DotAnimations.GlowDamping),
      Opacity: new Spring(
        DotOpacitySpline.at(0),
        DotAnimations.OpacityFrequency,
        DotAnimations.OpacityDamping
      )
    };
  };
  var LineGlowRange = [
    {
      Time: 0,
      Value: 0
    },
    {
      Time: 0.5,
      Value: 1
    },
    {
      Time: 1,
      Value: 0
    }
  ];
  var LineGlowSpline = GetSpline(LineGlowRange);
  var LineGlowDamping = 0.5;
  var LineGlowFrequency = 1;
  var createLineSprings = () => {
    if (isBloomRenderer()) {
      return {
        Glow: {
          Step: () => {
          },
          SetGoal: () => {
          }
        }
      };
    }
    return {
      Glow: new Spring(LineGlowSpline.at(0), LineGlowFrequency, LineGlowDamping)
    };
  };
  var Blurring_LastLine = null;
  var lastFrameTime = performance.now();
  setOnNewElementMounted(() => {
    Blurring_LastLine = null;
  });
  function getBloomLineState(state, line, index, position3) {
    if (state !== "Active" || index >= EarlySungBefore) return state;
    return position3 >= (line.LeadEndTime ?? line.EndTime) ? "Sung" : state;
  }
  function getElementState(currentTime, startTime, endTime) {
    if (currentTime < startTime) return "NotSung";
    if (currentTime >= endTime) return "Sung";
    return "Active";
  }
  function getProgressPercentage(currentTime, startTime, endTime) {
    if (currentTime <= startTime) return 0;
    if (currentTime >= endTime) return 1;
    return (currentTime - startTime) / (endTime - startTime);
  }
  var lastAnimateFrameTime = 0;
  function Animate(position3) {
    const ProcessedPosition = position3 + timeOffset - (isBloomRenderer() ? 33.5 : 0);
    const refreshedSimple = isBloomRenderer();
    const letterRest = refreshedSimple ? 1 : 0;
    const now = performance.now();
    const deltaTime = (now - lastFrameTime) / 1e3;
    lastFrameTime = now;
    lastAnimateFrameTime = now;
    const CurrentLyricsType = $currentLyricsType.get();
    resetLineSweeps(LyricsObject.Types.Syllable.Lines);
    if (!CurrentLyricsType || CurrentLyricsType === "None") return;
    const applyBlur = (arr, activeIndex, blurMultiplierValue) => {
      if (!arr[activeIndex]) return;
      promoteLineToGPU(arr[activeIndex].HTMLElement);
      const max = BlurMultiplier * 5 + BlurMultiplier * 0.465;
      for (let i = 0; i < arr.length; i++) {
        const el = arr[i].HTMLElement;
        if (!el.isConnected) continue;
        const state = getElementState(ProcessedPosition, arr[i].StartTime, arr[i].EndTime);
        const distance = Math.abs(i - activeIndex);
        const blurAmount = distance === 0 ? 0 : Math.min(blurMultiplierValue * distance, max);
        const value = state === "Active" || distance === 0 ? "0px" : `${blurAmount}px`;
        setStyleIfChanged(el, "--BlurAmount", value, 0.25);
        promoteLineToGPU(el);
      }
    };
    let mountedLine = null;
    let anyLineUnsung = false;
    let firstActive = -1;
    const noteActiveLine = (index) => {
      if (firstActive === -1) firstActive = index;
    };
    if (CurrentLyricsType === "Syllable") {
      const arr = LyricsObject.Types.Syllable.Lines;
      markBackgroundGroups(arr, ProcessedPosition, isBgPopActive());
      if (refreshedSimple) {
        for (const line of arr) {
          if (!line.HTMLElement.isConnected || !line.Syllables?.Lead) continue;
          if (getElementState(ProcessedPosition, line.StartTime, line.EndTime) === "Active") {
            getLineSweep(line.HTMLElement, line.Syllables.Lead);
          }
        }
      }
      for (let index = 0; index < arr.length; index++) {
        const line = arr[index];
        if (!line.HTMLElement.isConnected) continue;
        const lineState = getBloomLineState(
          getElementState(ProcessedPosition, line.StartTime, line.EndTime),
          line,
          index,
          ProcessedPosition
        );
        mountedLine ??= line.HTMLElement;
        if (lineState !== "Sung") anyLineUnsung = true;
        if (lineState === "Active") noteActiveLine(index);
        if (line.AnimatedState !== lineState) {
          if (line.AnimatedState === "Active" && lineState !== "Sung") dropLineSweep(line.HTMLElement);
          if (line.Settling && lineState !== "Sung") dropLineSweep(line.HTMLElement);
          line.Settling = lineState === "Sung";
          setClass(line.HTMLElement, "Settling", line.Settling);
          line.SungAt = lineState === "Sung" && line.AnimatedState === "Active" ? ProcessedPosition : void 0;
          line.AnimatedState = lineState;
        }
        if (lineState === "Active") {
          if (Blurring_LastLine !== index) {
            applyBlur(arr, index, BlurMultiplier);
            Blurring_LastLine = index;
          }
          if (!line.HTMLElement.classList.contains("Active")) {
            line.HTMLElement.classList.add("Active");
          }
          if (line.HTMLElement.classList.contains("NotSung")) {
            line.HTMLElement.classList.remove("NotSung");
          }
          if (line.HTMLElement.classList.contains("Sung")) {
            line.HTMLElement.classList.remove("Sung");
          }
          if (line.DotLine) {
            if (ProcessedPosition > line.EndTime - preHiddenDotLineMs) {
              if (!line.HTMLElement.classList.contains("pre-hidden")) {
                line.HTMLElement.classList.add("pre-hidden");
              }
            } else {
              if (line.HTMLElement.classList.contains("pre-hidden")) {
                line.HTMLElement.classList.remove("pre-hidden");
              }
            }
          }
          if (!line.Syllables?.Lead) {
            console.warn("Line has no Syllables.Lead array");
            continue;
          }
          UpdateRomanizedRow(line.HTMLElement, ProcessedPosition);
          const words = line.Syllables.Lead;
          const sweep = refreshedSimple ? getLineSweep(line.HTMLElement, words) : null;
          if (sweep) updateLineSweep(sweep, words, ProcessedPosition);
          let floatCap = 1;
          for (let wordIndex = 0; wordIndex < words.length; wordIndex++) {
            const word = words[wordIndex];
            const wordState = getElementState(ProcessedPosition, word.StartTime, word.EndTime);
            const percentage = getProgressPercentage(ProcessedPosition, word.StartTime, word.EndTime);
            const sweepSpan = sweep?.Spans[wordIndex];
            const isLetterGroup = word?.LetterGroup;
            const isDot = word?.Dot;
            if (!isDot) {
              if (!word.AnimatorStore) {
                word.AnimatorStore = createWordSprings();
                word.AnimatorStore.Scale.SetGoal(ScaleSpline.at(0), true);
                word.AnimatorStore.YOffset.SetGoal(YOffsetSpline.at(0), true);
                word.AnimatorStore.Glow.SetGoal(GlowSpline.at(0), true);
              }
              let targetScale;
              let targetYOffset;
              let targetGlow;
              let targetGradientPos;
              if (wordState === "Active") {
                targetScale = ScaleSpline.at(percentage);
                targetYOffset = YOffsetSpline.at(percentage);
                targetGlow = GlowSpline.at(percentage);
                if (isBloomRenderer()) {
                  targetGradientPos = -50 + (refreshedSimple ? 150 : 120) * percentage;
                } else {
                  targetGradientPos = -20 + 120 * percentage;
                }
              } else if (wordState === "NotSung") {
                targetScale = ScaleSpline.at(0);
                targetYOffset = YOffsetSpline.at(0);
                targetGlow = GlowSpline.at(0);
                if (isBloomRenderer()) {
                  targetGradientPos = -50;
                } else {
                  targetGradientPos = -20;
                }
              } else {
                targetScale = ScaleSpline.at(1);
                targetYOffset = YOffsetSpline.at(1);
                targetGlow = GlowSpline.at(1);
                targetGradientPos = 100;
              }
              if (refreshedSimple) {
                if (isLetterGroup) {
                  targetYOffset = 0;
                } else {
                  floatCap = Math.min(floatCap, getRefreshedFloat(word.StartTime, ProcessedPosition));
                  targetYOffset = refreshedLiftOffset(floatCap);
                }
                if (sweepSpan) {
                  targetGradientPos = getSweepGradientPosition(
                    sweep.Edges[wordIndex],
                    sweepSpan.X,
                    sweepSpan.W,
                    sweep.Fade
                  );
                }
              }
              word.AnimatorStore.Scale.SetGoal(targetScale);
              word.AnimatorStore.YOffset.SetGoal(targetYOffset, refreshedSimple);
              word.AnimatorStore.Glow.SetGoal(targetGlow);
              const currentScale = word.AnimatorStore.Scale.Step(deltaTime);
              const currentYOffset = word.AnimatorStore.YOffset.Step(deltaTime);
              const currentGlow = word.AnimatorStore.Glow.Step(deltaTime);
              setStyleIfChanged(word.HTMLElement, "scale", `${currentScale}`, 1e-3);
              setStyleIfChanged(
                word.HTMLElement,
                "transform",
                `translate3d(0, calc(var(--DefaultLyricsSize) * ${currentYOffset}), 0)`,
                1e-4,
                currentYOffset
              );
              if (!isLetterGroup) {
                if (isBloomRenderer()) {
                  setStyleIfChanged(word.HTMLElement, "--SLM_GradientPosition", `${targetGradientPos}%`);
                } else {
                  setStyleIfChanged(word.HTMLElement, "--gradient-position", `${targetGradientPos}%`);
                }
                setStyleIfChanged(
                  word.HTMLElement,
                  "--text-shadow-blur-radius",
                  `${4 + 2 * currentGlow * 1}px`,
                  0.5
                );
                setStyleIfChanged(
                  word.HTMLElement,
                  "--text-shadow-opacity",
                  `${Math.min(currentGlow * 35, 100)}%`,
                  1
                );
              }
            } else if (isDot && !isLetterGroup && refreshedSimple) {
              animateRefreshedDot(line, word, wordIndex, ProcessedPosition);
            } else if (isDot && !isLetterGroup) {
              if (wordIndex === 0) resetDotGroupBreath(word);
              if (!word.AnimatorStore) {
                word.AnimatorStore = createDotSprings();
                word.AnimatorStore.Scale.SetGoal(DotScaleSpline.at(0), true);
                word.AnimatorStore.YOffset.SetGoal(DotYOffsetSpline.at(0), true);
                word.AnimatorStore.Glow.SetGoal(DotGlowSpline.at(0), true);
                word.AnimatorStore.Opacity.SetGoal(DotOpacitySpline.at(0), true);
              }
              let targetScale;
              let targetYOffset;
              let targetGlow;
              let targetOpacity;
              if (wordState === "Active") {
                targetScale = DotScaleSpline.at(percentage);
                targetYOffset = DotYOffsetSpline.at(percentage);
                targetGlow = DotGlowSpline.at(percentage);
                targetOpacity = DotOpacitySpline.at(percentage);
              } else if (wordState === "NotSung") {
                targetScale = DotScaleSpline.at(0);
                targetYOffset = DotYOffsetSpline.at(0);
                targetGlow = DotGlowSpline.at(0);
                targetOpacity = DotOpacitySpline.at(0);
              } else {
                targetScale = DotScaleSpline.at(1);
                targetYOffset = DotYOffsetSpline.at(1);
                targetGlow = DotGlowSpline.at(1);
                targetOpacity = DotOpacitySpline.at(1);
              }
              word.AnimatorStore.Scale.SetGoal(targetScale);
              word.AnimatorStore.YOffset.SetGoal(targetYOffset);
              word.AnimatorStore.Glow.SetGoal(targetGlow);
              word.AnimatorStore.Opacity.SetGoal(targetOpacity);
              const currentScale = word.AnimatorStore.Scale.Step(deltaTime);
              const currentYOffset = word.AnimatorStore.YOffset.Step(deltaTime);
              const currentGlow = word.AnimatorStore.Glow.Step(deltaTime);
              const currentOpacity = word.AnimatorStore.Opacity.Step(deltaTime);
              setStyleIfChanged(
                word.HTMLElement,
                "transform",
                `translate3d(0, calc(var(--DefaultLyricsSize) * ${currentYOffset ?? 0}), 0)`,
                1e-4,
                currentYOffset ?? 0
              );
              setStyleIfChanged(word.HTMLElement, "scale", `${currentScale}`, 1e-3);
              setStyleIfChanged(word.HTMLElement, "opacity", `${currentOpacity}`, 1e-3);
              setStyleIfChanged(
                word.HTMLElement,
                "--text-shadow-blur-radius",
                `${4 + 6 * currentGlow}px`,
                0.5
              );
              setStyleIfChanged(
                word.HTMLElement,
                "--text-shadow-opacity",
                `${currentGlow * 90}%`,
                1
              );
            }
            if (isLetterGroup && word.Letters) {
              if (wordState === "Active") {
                const waveStrength = refreshedSimple ? getRefreshedWaveStrength(word.EndTime - word.StartTime) : null;
                const waveFlame = waveStrength ? getWordFlame(word, ProcessedPosition) : null;
                for (let k = 0; k < word.Letters.length; k++) {
                  const letter = word.Letters[k];
                  if (!letter.AnimatorStore) {
                    letter.AnimatorStore = createLetterSprings();
                    letter.AnimatorStore.Scale.SetGoal(LetterScaleSpline.at(letterRest), true);
                    letter.AnimatorStore.YOffset.SetGoal(LetterYOffsetSpline.at(letterRest), true);
                    letter.AnimatorStore.Glow.SetGoal(GlowSpline.at(0), true);
                  }
                  let targetScale, targetYOffset, targetGlow, targetGradient;
                  let activeLetterIndex = -1;
                  let activeLetterPercentage = 0;
                  if (wordState === "Active" && word.Letters) {
                    for (let i = 0; i < word.Letters.length; i++) {
                      if (getElementState(
                        ProcessedPosition,
                        word.Letters[i].StartTime,
                        word.Letters[i].EndTime
                      ) === "Active") {
                        activeLetterIndex = i;
                        activeLetterPercentage = getProgressPercentage(
                          ProcessedPosition,
                          word.Letters[i].StartTime,
                          word.Letters[i].EndTime
                        );
                        break;
                      }
                    }
                  }
                  targetScale = LetterScaleSpline.at(0);
                  targetYOffset = LetterYOffsetSpline.at(0);
                  targetGlow = GlowSpline.at(0);
                  const letterState = getElementState(
                    ProcessedPosition,
                    letter.StartTime,
                    letter.EndTime
                  );
                  if (activeLetterIndex !== -1) {
                    const percentageCount = isBloomRenderer() ? getProgressPercentage(ProcessedPosition, word.StartTime, word.EndTime) : activeLetterPercentage;
                    const config = SimpleLyricsMode_LetterEffectsStrengthConfig;
                    const baseScale = LetterScaleSpline.at(percentageCount) * (isBloomRenderer() ? word.TotalTime > config.LongerThan ? config.Longer.Scale : config.Shorter.Scale : 1);
                    const baseYOffset = LetterYOffsetSpline.at(percentageCount) * (isBloomRenderer() ? word.TotalTime > config.LongerThan ? config.Longer.YOffset : config.Shorter.YOffset : 1);
                    const baseGlow = GlowSpline.at(percentageCount) * (isBloomRenderer() ? word.TotalTime > config.LongerThan ? config.Longer.Glow : config.Shorter.Glow : 1);
                    const restingScale = LetterScaleSpline.at(0);
                    const restingYOffset = LetterYOffsetSpline.at(0);
                    const restingGlow = GlowSpline.at(0);
                    const distance = Math.abs(k - activeLetterIndex);
                    const falloff = Math.max(0, 1 / (1 + Math.pow(distance, 2.8)));
                    const glowFalloff = Math.max(0, 1 / (1 + distance * 0.9));
                    targetScale = restingScale + (baseScale - restingScale) * falloff;
                    targetYOffset = restingYOffset + (baseYOffset - restingYOffset) * falloff;
                    targetGlow = restingGlow + (baseGlow - restingGlow) * glowFalloff;
                  }
                  if (letterState === "NotSung" && !isBloomRenderer()) {
                    targetScale = LetterScaleSpline.at(0);
                    targetYOffset = LetterYOffsetSpline.at(0);
                    targetGlow = GlowSpline.at(0);
                  } else if (letterState === "Sung" && activeLetterIndex === -1) {
                    targetGlow = GlowSpline.at(SungLetterGlow);
                  }
                  if (letterState === "NotSung") {
                    if (isBloomRenderer()) {
                      targetGradient = -50;
                    } else {
                      targetGradient = -20;
                    }
                  } else if (letterState === "Sung") {
                    targetGradient = 100;
                  } else {
                    targetGradient = k === activeLetterIndex ? -20 + 120 * easeSinOut(activeLetterPercentage) : -20;
                    if (isBloomRenderer()) {
                      targetGradient = k === activeLetterIndex ? -50 + 120 * easeSinOut(activeLetterPercentage) : -50;
                    } else {
                      targetGradient = k === activeLetterIndex ? -20 + 120 * easeSinOut(activeLetterPercentage) : -20;
                    }
                  }
                  if (waveFlame) {
                    targetGradient = (sweep && getSweepLetterPosition(sweep, wordIndex, k)) ?? (k === activeLetterIndex ? -50 + 150 * activeLetterPercentage : targetGradient);
                  }
                  if (isBloomRenderer()) {
                    setStyleIfChanged(letter.HTMLElement, "--SLM_GradientPosition", `${targetGradient}%`);
                  } else {
                    setStyleIfChanged(letter.HTMLElement, "--gradient-position", `${targetGradient}%`);
                  }
                  if (waveStrength) {
                    setLetterLit(letter, targetGradient);
                    stepRefreshedLetter(letter, k, waveFlame);
                    continue;
                  }
                  letter.AnimatorStore.Scale.SetGoal(targetScale);
                  letter.AnimatorStore.YOffset.SetGoal(targetYOffset);
                  letter.AnimatorStore.Glow.SetGoal(targetGlow);
                  const currentScale = letter.AnimatorStore.Scale.Step(deltaTime);
                  const currentYOffset = letter.AnimatorStore.YOffset.Step(deltaTime);
                  const currentGlow = letter.AnimatorStore.Glow.Step(deltaTime);
                  setStyleIfChanged(
                    letter.HTMLElement,
                    "transform",
                    `translate3d(0, calc(var(--DefaultLyricsSize) * ${currentYOffset * 2}), 0)`,
                    1e-4,
                    currentYOffset * 2
                  );
                  setStyleIfChanged(letter.HTMLElement, "scale", `${currentScale}`, 1e-3);
                  setStyleIfChanged(
                    letter.HTMLElement,
                    "--text-shadow-blur-radius",
                    `${4 + 12 * currentGlow}px`,
                    0.5
                  );
                  setStyleIfChanged(
                    letter.HTMLElement,
                    "--text-shadow-opacity",
                    `${currentGlow * LetterGlowMultiplier_Opacity}%`,
                    1
                  );
                }
              } else if (wordState === "NotSung" && word.Letters) {
                const restStrength = refreshedSimple ? getRefreshedWaveStrength(word.EndTime - word.StartTime) : null;
                const restFlame = restStrength ? getWordFlame(word, ProcessedPosition) : null;
                for (let k = 0; k < word.Letters.length; k++) {
                  const letter = word.Letters[k];
                  if (!letter.AnimatorStore) {
                    letter.AnimatorStore = createLetterSprings();
                    letter.AnimatorStore.Scale.SetGoal(LetterScaleSpline.at(letterRest), true);
                    letter.AnimatorStore.YOffset.SetGoal(LetterYOffsetSpline.at(letterRest), true);
                    letter.AnimatorStore.Glow.SetGoal(GlowSpline.at(0), true);
                  }
                  if (restStrength) {
                    const gradient = (sweep && getSweepLetterPosition(sweep, wordIndex, k)) ?? -50;
                    setStyleIfChanged(letter.HTMLElement, "--SLM_GradientPosition", `${gradient}%`);
                    setLetterLit(letter, gradient);
                    stepRefreshedLetter(letter, k, restFlame);
                    continue;
                  }
                  letter.AnimatorStore.Scale.SetGoal(LetterScaleSpline.at(letterRest));
                  letter.AnimatorStore.YOffset.SetGoal(LetterYOffsetSpline.at(letterRest));
                  letter.AnimatorStore.Glow.SetGoal(GlowSpline.at(0));
                  const currentScale = letter.AnimatorStore.Scale.Step(deltaTime);
                  const currentYOffset = letter.AnimatorStore.YOffset.Step(deltaTime);
                  const currentGlow = letter.AnimatorStore.Glow.Step(deltaTime);
                  if (isBloomRenderer()) {
                    setStyleIfChanged(letter.HTMLElement, "--SLM_GradientPosition", "-50%");
                  } else {
                    setStyleIfChanged(letter.HTMLElement, "--gradient-position", `-20%`);
                  }
                  setStyleIfChanged(
                    letter.HTMLElement,
                    "transform",
                    `translate3d(0, calc(var(--DefaultLyricsSize) * ${currentYOffset * 2}), 0)`,
                    1e-4,
                    currentYOffset * 2
                  );
                  setStyleIfChanged(letter.HTMLElement, "scale", `${currentScale}`, 1e-3);
                  setStyleIfChanged(
                    letter.HTMLElement,
                    "--text-shadow-blur-radius",
                    `${4 + 12 * currentGlow}px`,
                    0.5
                  );
                  setStyleIfChanged(
                    letter.HTMLElement,
                    "--text-shadow-opacity",
                    `${currentGlow * LetterGlowMultiplier_Opacity}%`,
                    1
                  );
                }
              } else if (wordState === "Sung" && word.Letters) {
                const sungStrength = refreshedSimple ? getRefreshedWaveStrength(word.EndTime - word.StartTime) : null;
                const sungFlame = sungStrength ? getWordFlame(word, ProcessedPosition) : null;
                for (let k = 0; k < word.Letters.length; k++) {
                  const letter = word.Letters[k];
                  if (!letter.AnimatorStore) {
                    letter.AnimatorStore = createLetterSprings();
                    letter.AnimatorStore.Scale.SetGoal(LetterScaleSpline.at(letterRest), true);
                    letter.AnimatorStore.YOffset.SetGoal(LetterYOffsetSpline.at(letterRest), true);
                    letter.AnimatorStore.Glow.SetGoal(GlowSpline.at(0), true);
                  }
                  if (sungStrength) {
                    const gradient = (sweep && getSweepLetterPosition(sweep, wordIndex, k)) ?? 100;
                    setStyleIfChanged(letter.HTMLElement, "--SLM_GradientPosition", `${gradient}%`);
                    setLetterLit(letter, gradient);
                    stepRefreshedLetter(letter, k, sungFlame);
                    continue;
                  }
                  letter.AnimatorStore.Scale.SetGoal(LetterScaleSpline.at(1));
                  letter.AnimatorStore.YOffset.SetGoal(LetterYOffsetSpline.at(1));
                  letter.AnimatorStore.Glow.SetGoal(GlowSpline.at(1));
                  const currentScale = letter.AnimatorStore.Scale.Step(deltaTime);
                  const currentYOffset = letter.AnimatorStore.YOffset.Step(deltaTime);
                  const currentGlow = letter.AnimatorStore.Glow.Step(deltaTime);
                  if (isBloomRenderer()) {
                    setStyleIfChanged(letter.HTMLElement, "--SLM_GradientPosition", "100%");
                  } else {
                    setStyleIfChanged(letter.HTMLElement, "--gradient-position", `100%`);
                  }
                  setStyleIfChanged(
                    letter.HTMLElement,
                    "transform",
                    `translate3d(0, calc(var(--DefaultLyricsSize) * ${currentYOffset * 2}), 0)`,
                    1e-4,
                    currentYOffset * 2
                  );
                  setStyleIfChanged(letter.HTMLElement, "scale", `${currentScale}`, 1e-3);
                  setStyleIfChanged(
                    letter.HTMLElement,
                    "--text-shadow-blur-radius",
                    `${4 + 12 * currentGlow}px`,
                    0.5
                  );
                  setStyleIfChanged(
                    letter.HTMLElement,
                    "--text-shadow-opacity",
                    `${currentGlow * LetterGlowMultiplier_Opacity}%`,
                    1
                  );
                }
              }
            }
          }
        } else if (lineState === "NotSung") {
          setClass(line.HTMLElement, "NotSung", true);
          setClass(line.HTMLElement, "Sung", false);
          if (line.HTMLElement.classList.contains("Active")) {
            line.HTMLElement.classList.remove("Active");
          }
          if (line.DotLine && !line.HTMLElement.classList.contains("pre-hidden")) {
            line.HTMLElement.classList.add("pre-hidden");
          }
        } else if (lineState === "Sung") {
          setClass(line.HTMLElement, "Sung", true);
          setClass(line.HTMLElement, "Active", false);
          setClass(line.HTMLElement, "NotSung", false);
          if (line.DotLine && line.HTMLElement.classList.contains("pre-hidden")) {
            line.HTMLElement.classList.remove("pre-hidden");
          }
          if (arr.length === index + 1) {
          }
          const checkNextLine = () => {
            const words = line.Syllables?.Lead;
            if (!words) return true;
            let settled = true;
            const track = (springs) => {
              if (!settled) return;
              for (const key in springs) {
                if (springs[key].CanSleep && !springs[key].CanSleep()) {
                  settled = false;
                  return;
                }
              }
            };
            let floatCap = 1;
            const sungAt = Math.min(line.SungAt ?? line.EndTime, line.EndTime);
            const liftLeft = refreshedSimple ? 1 - getRefreshedLift(ProcessedPosition - sungAt) : 1;
            if (liftLeft > 0 && refreshedSimple) settled = false;
            const sweep = refreshedSimple && line.Settling ? _lineSweeps.get(line.HTMLElement) ?? null : null;
            if (sweep) {
              updateLineSweep(sweep, words, ProcessedPosition);
              let lastEnd = -Infinity;
              for (const word of words) if (!word.Dot && word.EndTime > lastEnd) lastEnd = word.EndTime;
              if (ProcessedPosition < lastEnd + RefreshedSweep.RushMs) settled = false;
            }
            for (let i = 0; i < words.length; i++) {
              const word = words[i];
              if (word.AnimatorStore && !word.Dot) {
                word.AnimatorStore.Scale.SetGoal(ScaleSpline.at(1));
                if (refreshedSimple) {
                  if (word.LetterGroup) {
                    word.AnimatorStore.YOffset.SetGoal(0, true);
                  } else {
                    floatCap = Math.min(floatCap, getRefreshedFloat(word.StartTime, ProcessedPosition));
                    word.AnimatorStore.YOffset.SetGoal(refreshedLiftOffset(floatCap * liftLeft), true);
                  }
                } else {
                  word.AnimatorStore.YOffset.SetGoal(YOffsetSpline.at(1));
                }
                word.AnimatorStore.Glow.SetGoal(GlowSpline.at(1));
                const currentScale = word.AnimatorStore.Scale.Step(deltaTime);
                const currentYOffset = word.AnimatorStore.YOffset.Step(deltaTime);
                const currentGlow = word.AnimatorStore.Glow.Step(deltaTime);
                track(word.AnimatorStore);
                setStyleIfChanged(
                  word.HTMLElement,
                  "transform",
                  `translate3d(0, calc(var(--DefaultLyricsSize) * ${currentYOffset}), 0)`,
                  1e-4,
                  currentYOffset
                );
                setStyleIfChanged(word.HTMLElement, "scale", `${currentScale}`, 1e-3);
                if (!word.LetterGroup) {
                  if (isBloomRenderer()) {
                    setStyleIfChanged(word.HTMLElement, "--SLM_GradientPosition", "100%");
                  } else {
                    setStyleIfChanged(word.HTMLElement, "--gradient-position", "100%");
                  }
                  setStyleIfChanged(
                    word.HTMLElement,
                    "--text-shadow-blur-radius",
                    `${4 + 2 * currentGlow * 1}px`,
                    0.5
                  );
                  setStyleIfChanged(
                    word.HTMLElement,
                    "--text-shadow-opacity",
                    `${Math.min(currentGlow * 35, 100)}%`,
                    1
                  );
                }
              } else if (word.AnimatorStore && word.Dot && !word.LetterGroup) {
                word.AnimatorStore.Scale.SetGoal(DotScaleSpline.at(1));
                word.AnimatorStore.YOffset.SetGoal(DotYOffsetSpline.at(1));
                word.AnimatorStore.Glow.SetGoal(DotGlowSpline.at(1));
                word.AnimatorStore.Opacity.SetGoal(DotOpacitySpline.at(1));
                const currentScale = word.AnimatorStore.Scale.Step(deltaTime);
                const currentYOffset = word.AnimatorStore.YOffset.Step(deltaTime);
                const currentGlow = word.AnimatorStore.Glow.Step(deltaTime);
                const currentOpacity = word.AnimatorStore.Opacity.Step(deltaTime);
                track(word.AnimatorStore);
                setStyleIfChanged(
                  word.HTMLElement,
                  "transform",
                  `translate3d(0, calc(var(--DefaultLyricsSize) * ${currentYOffset ?? 0}), 0)`,
                  1e-4,
                  currentYOffset ?? 0
                );
                setStyleIfChanged(word.HTMLElement, "scale", `${currentScale}`, 1e-3);
                setStyleIfChanged(word.HTMLElement, "opacity", `${currentOpacity}`, 1e-3);
                setStyleIfChanged(
                  word.HTMLElement,
                  "--text-shadow-blur-radius",
                  `${4 + 6 * currentGlow}px`,
                  0.5
                );
                setStyleIfChanged(
                  word.HTMLElement,
                  "--text-shadow-opacity",
                  `${currentGlow * 90}%`,
                  1
                );
              }
              if (word.LetterGroup && word.Letters) {
                const sungStrength = refreshedSimple ? getRefreshedWaveStrength(word.EndTime - word.StartTime) : null;
                const sungFlame = sungStrength ? getWordFlame(word, ProcessedPosition) : null;
                for (let k = 0; k < word.Letters.length; k++) {
                  const letter = word.Letters[k];
                  if (!letter.AnimatorStore) {
                    letter.AnimatorStore = createLetterSprings();
                    letter.AnimatorStore.Scale.SetGoal(LetterScaleSpline.at(letterRest), true);
                    letter.AnimatorStore.YOffset.SetGoal(LetterYOffsetSpline.at(letterRest), true);
                    letter.AnimatorStore.Glow.SetGoal(GlowSpline.at(0), true);
                  }
                  if (sungStrength) {
                    const gradient = (sweep && getSweepLetterPosition(sweep, i, k)) ?? 100;
                    setStyleIfChanged(letter.HTMLElement, "--SLM_GradientPosition", `${gradient}%`);
                    setLetterLit(letter, gradient);
                    if (stepRefreshedLetter(letter, k, sungFlame, liftLeft)) {
                      settled = false;
                    }
                    continue;
                  }
                  letter.AnimatorStore.Scale.SetGoal(LetterScaleSpline.at(1));
                  letter.AnimatorStore.YOffset.SetGoal(LetterYOffsetSpline.at(1));
                  letter.AnimatorStore.Glow.SetGoal(GlowSpline.at(1));
                  const currentScale = letter.AnimatorStore.Scale.Step(deltaTime);
                  const currentYOffset = letter.AnimatorStore.YOffset.Step(deltaTime);
                  const currentGlow = letter.AnimatorStore.Glow.Step(deltaTime);
                  track(letter.AnimatorStore);
                  if (isBloomRenderer()) {
                    setStyleIfChanged(letter.HTMLElement, "--SLM_GradientPosition", "100%");
                  } else {
                    setStyleIfChanged(letter.HTMLElement, "--gradient-position", `100%`);
                  }
                  setStyleIfChanged(
                    letter.HTMLElement,
                    "transform",
                    `translate3d(0, calc(var(--DefaultLyricsSize) * ${currentYOffset * 2}), 0)`,
                    1e-4,
                    currentYOffset * 2
                  );
                  setStyleIfChanged(letter.HTMLElement, "scale", `${currentScale}`, 1e-3);
                  setStyleIfChanged(
                    letter.HTMLElement,
                    "--text-shadow-blur-radius",
                    `${4 + 12 * currentGlow}px`,
                    0.5
                  );
                  setStyleIfChanged(
                    letter.HTMLElement,
                    "--text-shadow-opacity",
                    `${currentGlow * LetterGlowMultiplier_Opacity}%`,
                    1
                  );
                }
              }
            }
            return settled;
          };
          {
            const NextLine = arr[index + 1];
            const nextLineStatus = NextLine ? getElementState(ProcessedPosition, NextLine.StartTime, NextLine.EndTime) : null;
            if (line.Settling || !NextLine || nextLineStatus === "NotSung" || nextLineStatus === "Active") {
              if (checkNextLine()) {
                if (line.Settling) parkSettledLine(line.HTMLElement);
                line.Settling = false;
                dropLineSweep(line.HTMLElement);
              }
            }
            setClass(line.HTMLElement, "Settling", line.Settling === true);
          }
        }
      }
    } else if (CurrentLyricsType === "Line") {
      const arr = LyricsObject.Types.Line.Lines;
      for (let index = 0; index < arr.length; index++) {
        const line = arr[index];
        if (!line.HTMLElement.isConnected) continue;
        const lineState = getBloomLineState(
          getElementState(ProcessedPosition, line.StartTime, line.EndTime),
          line,
          index,
          ProcessedPosition
        );
        mountedLine ??= line.HTMLElement;
        if (lineState !== "Sung") anyLineUnsung = true;
        if (lineState === "Active") noteActiveLine(index);
        if (lineState === "Active") {
          if (Blurring_LastLine !== index) {
            applyBlur(arr, index, BlurMultiplier);
            Blurring_LastLine = index;
          }
          if (!line.HTMLElement.classList.contains("Active")) {
            line.HTMLElement.classList.add("Active");
          }
          if (line.HTMLElement.classList.contains("NotSung")) {
            line.HTMLElement.classList.remove("NotSung");
          }
          if (line.HTMLElement.classList.contains("Sung")) {
            line.HTMLElement.classList.remove("Sung");
          }
          if (line.DotLine) {
            if (ProcessedPosition > line.EndTime - preHiddenDotLineMs) {
              if (!line.HTMLElement.classList.contains("pre-hidden")) {
                line.HTMLElement.classList.add("pre-hidden");
              }
            } else {
              if (line.HTMLElement.classList.contains("pre-hidden")) {
                line.HTMLElement.classList.remove("pre-hidden");
              }
            }
          }
          const percentage = getProgressPercentage(ProcessedPosition, line.StartTime, line.EndTime);
          if (line.DotLine && line.Syllables?.Lead) {
            const dotArray = line.Syllables.Lead;
            for (let i = 0; i < dotArray.length; i++) {
              const dot = dotArray[i];
              const dotState = getElementState(ProcessedPosition, dot.StartTime, dot.EndTime);
              const dotPercentage = getProgressPercentage(
                ProcessedPosition,
                dot.StartTime,
                dot.EndTime
              );
              if (refreshedSimple) {
                animateRefreshedDot(line, dot, i, ProcessedPosition);
                continue;
              }
              if (i === 0) resetDotGroupBreath(dot);
              if (!dot.AnimatorStore) {
                dot.AnimatorStore = createDotSprings();
                dot.AnimatorStore.Scale.SetGoal(DotScaleSpline.at(0), true);
                dot.AnimatorStore.YOffset.SetGoal(DotYOffsetSpline.at(0), true);
                dot.AnimatorStore.Glow.SetGoal(DotGlowSpline.at(0), true);
                dot.AnimatorStore.Opacity.SetGoal(DotOpacitySpline.at(0), true);
              }
              let targetScale;
              let targetYOffset;
              let targetGlow;
              let targetOpacity;
              if (dotState === "Active") {
                targetScale = DotScaleSpline.at(dotPercentage);
                targetYOffset = DotYOffsetSpline.at(dotPercentage);
                targetGlow = DotGlowSpline.at(dotPercentage);
                targetOpacity = DotOpacitySpline.at(dotPercentage);
              } else if (dotState === "NotSung") {
                targetScale = DotScaleSpline.at(0);
                targetYOffset = DotYOffsetSpline.at(0);
                targetGlow = DotGlowSpline.at(0);
                targetOpacity = DotOpacitySpline.at(0);
              } else {
                targetScale = DotScaleSpline.at(1);
                targetYOffset = DotYOffsetSpline.at(1);
                targetGlow = DotGlowSpline.at(1);
                targetOpacity = DotOpacitySpline.at(1);
              }
              dot.AnimatorStore.Scale.SetGoal(targetScale);
              dot.AnimatorStore.YOffset.SetGoal(targetYOffset);
              dot.AnimatorStore.Glow.SetGoal(targetGlow);
              dot.AnimatorStore.Opacity.SetGoal(targetOpacity);
              const currentScale = dot.AnimatorStore.Scale.Step(deltaTime);
              const currentYOffset = dot.AnimatorStore.YOffset.Step(deltaTime);
              const currentGlow = dot.AnimatorStore.Glow.Step(deltaTime);
              const currentOpacity = dot.AnimatorStore.Opacity.Step(deltaTime);
              setStyleIfChanged(
                dot.HTMLElement,
                "transform",
                `translate3d(0, calc(var(--DefaultLyricsSize) * ${currentYOffset ?? 0}), 0)`,
                1e-4,
                currentYOffset ?? 0
              );
              setStyleIfChanged(dot.HTMLElement, "scale", `${currentScale}`, 1e-3);
              setStyleIfChanged(dot.HTMLElement, "opacity", `${currentOpacity}`, 1e-3);
              setStyleIfChanged(
                dot.HTMLElement,
                "--text-shadow-blur-radius",
                `${4 + 6 * currentGlow}px`,
                0.5
              );
              setStyleIfChanged(
                dot.HTMLElement,
                "--text-shadow-opacity",
                `${currentGlow * 90}%`,
                1
              );
            }
          } else {
            if (!line.AnimatorStore) {
              line.AnimatorStore = createLineSprings();
              line.AnimatorStore.Glow.SetGoal(LineGlowSpline.at(0), true);
            }
            let targetGlow;
            let targetGradientPos;
            if (lineState === "Active") {
              targetGlow = LineGlowSpline.at(percentage);
              targetGradientPos = percentage * 100;
            } else if (lineState === "NotSung") {
              targetGlow = LineGlowSpline.at(0);
              targetGradientPos = -20;
            } else {
              targetGlow = LineGlowSpline.at(1);
              targetGradientPos = 100;
            }
            line.AnimatorStore.Glow.SetGoal(targetGlow);
            const currentGlow = line.AnimatorStore.Glow.Step(deltaTime);
            if (!isBloomRenderer()) {
              setStyleIfChanged(line.HTMLElement, "--gradient-position", `${targetGradientPos}%`);
              setStyleIfChanged(
                line.HTMLElement,
                "--text-shadow-blur-radius",
                `${4 + 8 * currentGlow}px`,
                0.5
              );
              setStyleIfChanged(
                line.HTMLElement,
                "--text-shadow-opacity",
                `${currentGlow * 50}%`,
                1
              );
            }
          }
        } else if (lineState === "NotSung") {
          if (!line.HTMLElement.classList.contains("NotSung")) {
            line.HTMLElement.classList.add("NotSung");
          }
          setClass(line.HTMLElement, "Sung", false);
          if (line.HTMLElement.classList.contains("Active")) {
            line.HTMLElement.classList.remove("Active");
          }
          if (line.DotLine && !line.HTMLElement.classList.contains("pre-hidden")) {
            line.HTMLElement.classList.add("pre-hidden");
          }
        } else if (lineState === "Sung") {
          if (!line.HTMLElement.classList.contains("Sung")) {
            line.HTMLElement.classList.add("Sung");
          }
          setClass(line.HTMLElement, "Active", false);
          setClass(line.HTMLElement, "NotSung", false);
          if (line.DotLine && line.HTMLElement.classList.contains("pre-hidden")) {
            line.HTMLElement.classList.remove("pre-hidden");
          }
          if (arr.length === index + 1) {
          }
        }
      }
    }
    if (CurrentLyricsType === "Syllable" || CurrentLyricsType === "Line") {
      markSungAfterActive(
        LyricsObject.Types[CurrentLyricsType].Lines,
        ProcessedPosition,
        isExperimentEnabled("keepOverlappingLines") ? firstActive : -1
      );
    }
    const lyricsContent = mountedLine?.closest(".LyricsContent");
    if (lyricsContent) setClass(lyricsContent, "LinesAllSung", !anyLineUnsung);
    flushStyleBatch();
  }

  // ../../../Documents/Clutter/spice lyrics source/spicy-lyrics-6.5.10/src/utils/Lyrics/Animator/Lyrics/LyricsSetter.ts
  function TimeSetter(PreCurrentPosition) {
    const CurrentPosition = PreCurrentPosition + timeOffset;
    const CurrentLyricsType = $currentLyricsType.get();
    if (CurrentLyricsType !== "Syllable" && CurrentLyricsType !== "Line") return;
    const lines = LyricsObject.Types[CurrentLyricsType].Lines;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (CurrentPosition < line.StartTime) line.Status = "NotSung";
      else if (CurrentPosition >= line.EndTime) line.Status = "Sung";
      else line.Status = "Active";
    }
  }

  // ../../../Documents/Clutter/spice lyrics source/spicy-lyrics-6.5.10/src/utils/Lyrics/Animator/Main.ts
  var Lyrics = {
    Animate,
    TimeSetter
  };

  // src/spicy-lyrics-renderer/shims/logger.ts
  var Logger = class {
    constructor(scope) {
      this.scope = scope;
    }
    scope;
    debug(...args) {
      console.debug(`[${this.scope}]`, ...args);
    }
    log(...args) {
      console.log(`[${this.scope}]`, ...args);
    }
    warn(...args) {
      console.warn(`[${this.scope}]`, ...args);
    }
    error(...args) {
      console.error(`[${this.scope}]`, ...args);
    }
  };

  // ../../../Documents/Clutter/spice lyrics source/spicy-lyrics-6.5.10/src/utils/AnimationFrameLoop.ts
  var frameLogger = new Logger("Animation Frame");
  var callbacks = /* @__PURE__ */ new Set();
  var FRAME_SLACK_MS = 1;
  var MIN_FPS_CAP = 15;
  var MAX_FPS_CAP = 240;
  var DEFAULT_FPS_CAP = 60;
  var computeFrameInterval = () => {
    if (!$animationFpsCapEnabled.get()) return 0;
    const saved = Number($animationFpsCap.get());
    const fps = Number.isFinite(saved) ? Math.min(MAX_FPS_CAP, Math.max(MIN_FPS_CAP, saved)) : DEFAULT_FPS_CAP;
    return 1e3 / fps;
  };
  var frameInterval = computeFrameInterval();
  var updateFrameInterval = () => {
    frameInterval = computeFrameInterval();
  };
  $animationFpsCapEnabled.listen(updateFrameInterval);
  $animationFpsCap.listen(updateFrameInterval);
  var lastRender = -Infinity;
  var shouldRender = (timestamp) => {
    if (frameInterval === 0) return true;
    const elapsed = timestamp - lastRender;
    if (elapsed < frameInterval - FRAME_SLACK_MS) return false;
    lastRender = elapsed >= frameInterval && elapsed < frameInterval * 2 ? timestamp - elapsed % frameInterval : timestamp;
    return true;
  };
  var pending = /* @__PURE__ */ new Map();
  var run = (callback, timestamp) => {
    try {
      callback(timestamp);
    } catch (err) {
      frameLogger.error("Animation frame callback failed", err);
    }
  };
  var frame = (timestamp) => {
    if (!shouldRender(timestamp)) return;
    for (const callback of callbacks) run(callback, timestamp);
    if (pending.size > 0) {
      const due = pending;
      pending = /* @__PURE__ */ new Map();
      for (const callback of due.values()) run(callback, timestamp);
    }
  };
  var popupWindow = () => {
    const w = window.documentPictureInPicture?.window;
    return w && !w.closed && w.document.querySelector(".spicy-pip-wrapper") ? w : null;
  };
  var drivingPopup = null;
  var popupLoop = (timestamp) => {
    const popup = popupWindow();
    if (!popup || popup !== drivingPopup) {
      drivingPopup = null;
      return;
    }
    frame(timestamp + (popup.performance.timeOrigin - performance.timeOrigin));
    popup.requestAnimationFrame(popupLoop);
  };
  var loop = (timestamp) => {
    const popup = popupWindow();
    if (!popup) {
      drivingPopup = null;
      frame(timestamp);
    } else if (drivingPopup !== popup) {
      drivingPopup = popup;
      popup.requestAnimationFrame(popupLoop);
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  function onAnimationFrame(callback) {
    callbacks.add(callback);
    return () => callbacks.delete(callback);
  }

  // ../../../Documents/Clutter/spice lyrics source/spicy-lyrics-6.5.10/src/utils/Lyrics/lyrics.ts
  var getLyricsBetweenShow = () => $minimalLyricsMode.get() ? 5 : 3;
  var SimpleLyricsMode_LetterEffectsStrengthConfig = {
    LongerThan: 1500,
    Longer: {
      Glow: 0.4,
      YOffset: 0.45,
      Scale: 1.103
    },
    Shorter: {
      Glow: 0.285,
      YOffset: 0.1,
      Scale: 1.09
    }
  };
  var LyricsObject = {
    Types: {
      Syllable: {
        Lines: []
      },
      Line: {
        Lines: []
      },
      Static: {
        Lines: []
      }
    }
  };
  var CurrentLineLyricsObject = LyricsObject.Types.Syllable.Lines.length - 1;
  var LINE_SYNCED_CurrentLineLyricsObject = LyricsObject.Types.Line.Lines.length - 1;
  function SetWordArrayInCurentLine() {
    CurrentLineLyricsObject = LyricsObject.Types.Syllable.Lines.length - 1;
    if (CurrentLineLyricsObject >= 0) {
      LyricsObject.Types.Syllable.Lines[CurrentLineLyricsObject].Syllables = {
        Lead: []
      };
    }
  }
  function SetWordArrayInCurentLine_LINE_SYNCED() {
    LINE_SYNCED_CurrentLineLyricsObject = LyricsObject.Types.Line.Lines.length - 1;
    if (LINE_SYNCED_CurrentLineLyricsObject >= 0) {
      LyricsObject.Types.Line.Lines[LINE_SYNCED_CurrentLineLyricsObject].Syllables = {
        Lead: []
      };
    }
  }
  function ClearLyricsContentArrays() {
    LyricsObject.Types.Syllable.Lines = [];
    LyricsObject.Types.Line.Lines = [];
    LyricsObject.Types.Static.Lines = [];
  }
  var LyricsInterval = () => {
    if ($lyricsContainerExists.get()) {
      const progress = SpotifyPlayer.GetPosition();
      Lyrics.TimeSetter(progress);
      Lyrics.Animate(progress);
    }
  };
  onAnimationFrame(LyricsInterval);
  var isRomanized = $romanization.get();
  var setRomanizedStatus = (val) => {
    isRomanized = val;
    $romanization.set(val);
  };
  var preHiddenDotLineMs = 500;
  var getInterludeTimePadding = () => (preHiddenDotLineMs + 50) * -1;
  var EarlySungBefore = -1;

  // src/spicy-lyrics-renderer/shims/scroll-to-active.ts
  function QueueForceScroll() {
  }

  // ../../../Documents/Clutter/spice lyrics source/spicy-lyrics-6.5.10/src/utils/Lyrics/Applyer/CreateLyricsContainer.ts
  var LyricsContainerInstances = /* @__PURE__ */ new Map();
  var lastMapIndex = -1;
  var CreateLyricsContainer = () => {
    const Container = document.createElement("div");
    Container.classList.add("SpicyLyricsScrollContainer");
    lastMapIndex += 1;
    const currentIndex = lastMapIndex;
    let resizeRAF = null;
    const Resize = () => {
      if (resizeRAF !== null) return;
      resizeRAF = requestAnimationFrame(() => {
        resizeRAF = null;
        QueueForceScroll();
        ScrollSimplebar?.recalculate();
      });
    };
    const ResizeListener = new ResizeObserver(() => {
      Resize();
    });
    const Remove = () => {
      if (resizeRAF !== null) {
        cancelAnimationFrame(resizeRAF);
        resizeRAF = null;
      }
      ResizeListener.unobserve(Container.parentElement);
      ResizeListener.disconnect();
      Container.remove();
      LyricsContainerInstances.delete(currentIndex);
    };
    const ReturnObject = {
      Container,
      ResizeListener,
      Append: (AppendTo) => {
        AppendTo.appendChild(Container);
        ResizeListener.observe(Container.parentElement);
      },
      Remove,
      Resize
    };
    LyricsContainerInstances.set(currentIndex, ReturnObject);
    return ReturnObject;
  };
  var DestroyAllLyricsContainers = () => {
    destroyLyricsVirtualizer();
    LyricsContainerInstances.forEach((Instance) => {
      Instance.Remove();
    });
    LyricsContainerInstances.clear();
    lastMapIndex = -1;
  };

  // ../../../Documents/Clutter/spice lyrics source/spicy-lyrics-6.5.10/src/utils/Lyrics/Applyer/Utils/StripZeroWidth.ts
  var ZeroWidthRegex = /[\u200B\u200E\u200F\u2060\uFEFF]/g;
  function StripZeroWidth(text) {
    return text.replace(ZeroWidthRegex, "");
  }

  // ../../../Documents/Clutter/spice lyrics source/spicy-lyrics-6.5.10/src/utils/Lyrics/EmptyLines.ts
  var HasLyricsText = (text) => typeof text === "string" && StripZeroWidth(text).trim() !== "";
  var HasRenderableText = (entry) => HasLyricsText(entry?.Text) || HasLyricsText(entry?.TransliteratedText);
  var IsEmptySyllableGroup = (group) => !Array.isArray(group?.Syllables) || !group.Syllables.some((syllable) => HasRenderableText(syllable));
  var IsEmptyLyricsLine = (line) => {
    if (line?.Lead !== void 0 || line?.Background !== void 0) {
      return IsEmptySyllableGroup(line.Lead) && !(Array.isArray(line.Background) ? line.Background.some((background) => !IsEmptySyllableGroup(background)) : false);
    }
    return !HasRenderableText(line);
  };
  var RemoveEmptyLyricsLines = (lines) => Array.isArray(lines) ? lines.filter((line) => !IsEmptyLyricsLine(line)) : [];

  // ../../../Documents/Clutter/spice lyrics source/spicy-lyrics-6.5.10/src/utils/Lyrics/Applyer/Utils/PickDisplayText.ts
  function PickDisplayText(entry, useRomanized) {
    const original = entry?.Text;
    const romanized = entry?.TransliteratedText;
    if (useRomanized && romanized !== void 0) return romanized;
    if (HasLyricsText(original)) return original;
    return HasLyricsText(romanized) ? romanized : original ?? "";
  }
  function PickPartOfWord(entry, useRomanized) {
    if (useRomanized && entry?.TransliteratedText !== void 0) {
      return !!(entry.TransliteratedIsPartOfWord ?? entry.IsPartOfWord);
    }
    return !!entry?.IsPartOfWord;
  }

  // src/spicy-lyrics-renderer/shims/credits.ts
  function ApplySongCredits() {
  }
  function MarkLastLineSide() {
  }

  // src/spicy-lyrics-renderer/shims/lyrics-skeleton.ts
  function HideLyricsSkeleton() {
  }

  // ../../../Documents/Clutter/spice lyrics source/spicy-lyrics-6.5.10/src/utils/Lyrics/Applyer/OnApply.ts
  var EventPrefix = "lyrics:";
  var EmitNotApplyed = () => {
    global_default.Event.evoke(`${EventPrefix}not-apply`, null);
  };
  var EmitApply = (Type, Content) => {
    PageContainer?.querySelector(
      ".LyricsContainer .LyricsContent"
    )?.classList.remove("HiddenTransitioned");
    HideLyricsSkeleton();
    global_default.Event.evoke(`${EventPrefix}apply`, { Type, Content });
  };

  // ../../../Documents/Clutter/spice lyrics source/spicy-lyrics-6.5.10/src/utils/Lyrics/Applyer/Synced/Line.ts
  var lineLogger = new Logger("Line Lyrics");
  function ApplyLineLyrics(data, UseRomanized = false) {
    if (!$lyricsContainerExists.get()) return;
    const UnderLine = RomanizeUnderLine();
    const ShowRomanized = UseRomanized && !UnderLine;
    EmitNotApplyed();
    DestroyAllLyricsContainers();
    const LyricsContainerParent = PageContainer?.querySelector(
      ".LyricsContainer .LyricsContent"
    );
    const LyricsContainerInstance = CreateLyricsContainer();
    const LyricsContainer = LyricsContainerInstance.Container;
    if (!LyricsContainer) {
      lineLogger.error("LyricsContainer not found");
      return;
    }
    const content = RemoveEmptyLyricsLines(data.Content);
    const hasOppositeAligned = content.some((item) => item.OppositeAligned === true);
    LyricsContainer.classList.toggle("HasDuetLines", hasOppositeAligned);
    const hasRtlLines = content.some((line) => isRtl_default(line.Text));
    LyricsContainer.classList.toggle("HasRtlLines", hasRtlLines);
    const lastLine = content[content.length - 1];
    MarkLastLineSide(LyricsContainer, !!lastLine?.OppositeAligned, !!lastLine && isRtl_default(lastLine.Text));
    LyricsContainer.setAttribute("data-lyrics-type", "Line");
    ClearLyricsContentArrays();
    ClearScrollSimplebar();
    ClearLyricsPageContainer();
    const virtualContainer = document.createElement("div");
    virtualContainer.classList.add("VirtualLyricsContainer");
    LyricsContainer.appendChild(virtualContainer);
    const lineElements = [];
    if (data.StartTime >= getLyricsBetweenShow()) {
      const musicalLine = document.createElement("div");
      musicalLine.classList.add("line");
      musicalLine.classList.add("musical-line");
      LyricsObject.Types.Line.Lines.push({
        HTMLElement: musicalLine,
        StartTime: 0,
        EndTime: ConvertTime(data.StartTime),
        TotalTime: ConvertTime(data.StartTime),
        DotLine: true
      });
      SetWordArrayInCurentLine_LINE_SYNCED();
      if (content[0]?.OppositeAligned) {
        musicalLine.classList.add("OppositeAligned");
      }
      const dotGroup = document.createElement("div");
      dotGroup.classList.add("dotGroup");
      const musicalDots1 = document.createElement("span");
      const musicalDots2 = document.createElement("span");
      const musicalDots3 = document.createElement("span");
      const totalTime = ConvertTime(data.StartTime);
      const baseDotTime = totalTime / 3;
      const dotPadding = getInterludeTimePadding() / 3;
      const dot1EndTime = Math.max(0, baseDotTime + dotPadding);
      const dot2EndTime = Math.max(dot1EndTime, baseDotTime * 2 + dotPadding * 2);
      const dot3EndTime = Math.max(dot2EndTime, totalTime + getInterludeTimePadding());
      musicalDots1.classList.add("word");
      musicalDots1.classList.add("dot");
      musicalDots1.textContent = "\u2022";
      if (LyricsObject.Types.Line.Lines[LINE_SYNCED_CurrentLineLyricsObject]?.Syllables?.Lead) {
        LyricsObject.Types.Line.Lines[LINE_SYNCED_CurrentLineLyricsObject].Syllables?.Lead.push({
          HTMLElement: musicalDots1,
          StartTime: 0,
          EndTime: dot1EndTime,
          TotalTime: dot1EndTime,
          Dot: true
        });
      } else {
        console.warn("Syllables.Lead is undefined for LINE_SYNCED_CurrentLineLyricsObject");
      }
      musicalDots2.classList.add("word");
      musicalDots2.classList.add("dot");
      musicalDots2.textContent = "\u2022";
      if (LyricsObject.Types.Line.Lines[LINE_SYNCED_CurrentLineLyricsObject]?.Syllables?.Lead) {
        LyricsObject.Types.Line.Lines[LINE_SYNCED_CurrentLineLyricsObject].Syllables?.Lead.push({
          HTMLElement: musicalDots2,
          StartTime: dot1EndTime,
          EndTime: dot2EndTime,
          TotalTime: dot2EndTime - dot1EndTime,
          Dot: true
        });
      } else {
        console.warn("Syllables.Lead is undefined for LINE_SYNCED_CurrentLineLyricsObject");
      }
      musicalDots3.classList.add("word");
      musicalDots3.classList.add("dot");
      musicalDots3.textContent = "\u2022";
      if (LyricsObject.Types.Line.Lines[LINE_SYNCED_CurrentLineLyricsObject]?.Syllables?.Lead) {
        LyricsObject.Types.Line.Lines[LINE_SYNCED_CurrentLineLyricsObject].Syllables?.Lead.push({
          HTMLElement: musicalDots3,
          StartTime: dot2EndTime,
          EndTime: dot3EndTime,
          TotalTime: dot3EndTime - dot2EndTime,
          Dot: true
        });
      } else {
        console.warn("Syllables.Lead is undefined for LINE_SYNCED_CurrentLineLyricsObject");
      }
      dotGroup.appendChild(musicalDots1);
      dotGroup.appendChild(musicalDots2);
      dotGroup.appendChild(musicalDots3);
      musicalLine.appendChild(dotGroup);
      lineElements.push(musicalLine);
    }
    content.forEach((line, index, arr) => {
      const lineElem = document.createElement("div");
      lineElem.textContent = StripZeroWidth(
        PickDisplayText(line, ShowRomanized)
      );
      lineElem.classList.add("line");
      if (UnderLine) AppendLineRomanization(lineElem, line);
      if (isRtl_default(line.Text) && !lineElem.classList.contains("rtl")) {
        lineElem.classList.add("rtl");
      }
      const nextLineStartTime = arr[index + 1]?.StartTime ?? 0;
      const lineEndTimeAndNextLineStartTimeDistance = nextLineStartTime !== 0 ? nextLineStartTime - line.EndTime : 0;
      const lineEndTime = isBloomRenderer() ? nextLineStartTime === 0 ? line.EndTime : lineEndTimeAndNextLineStartTimeDistance < getLyricsBetweenShow() && nextLineStartTime > line.EndTime ? nextLineStartTime : line.EndTime : line.EndTime;
      LyricsObject.Types.Line.Lines.push({
        HTMLElement: lineElem,
        StartTime: ConvertTime(line.StartTime),
        EndTime: ConvertTime(lineEndTime),
        TotalTime: ConvertTime(lineEndTime) - ConvertTime(line.StartTime),
        LeadEndTime: ConvertTime(line.EndTime)
      });
      if (line.OppositeAligned) {
        lineElem.classList.add("OppositeAligned");
      }
      lineElements.push(lineElem);
      if (arr[index + 1] && arr[index + 1].StartTime - line.EndTime >= getLyricsBetweenShow()) {
        const musicalLine = document.createElement("div");
        musicalLine.classList.add("line");
        musicalLine.classList.add("musical-line");
        LyricsObject.Types.Line.Lines.push({
          HTMLElement: musicalLine,
          StartTime: ConvertTime(line.EndTime),
          EndTime: ConvertTime(arr[index + 1].StartTime),
          TotalTime: ConvertTime(arr[index + 1].StartTime) - ConvertTime(line.EndTime),
          DotLine: true
        });
        SetWordArrayInCurentLine_LINE_SYNCED();
        if (arr[index + 1].OppositeAligned) {
          musicalLine.classList.add("OppositeAligned");
        }
        const dotGroup = document.createElement("div");
        dotGroup.classList.add("dotGroup");
        const musicalDots1 = document.createElement("span");
        const musicalDots2 = document.createElement("span");
        const musicalDots3 = document.createElement("span");
        const gapStartTime = ConvertTime(line.EndTime);
        const totalTime = ConvertTime(arr[index + 1].StartTime) - gapStartTime;
        const baseDotTime = totalTime / 3;
        const dotPadding = getInterludeTimePadding() / 3;
        const dot1EndTime = Math.max(gapStartTime, gapStartTime + baseDotTime + dotPadding);
        const dot2EndTime = Math.max(dot1EndTime, gapStartTime + baseDotTime * 2 + dotPadding * 2);
        const dot3EndTime = Math.max(dot2EndTime, gapStartTime + totalTime + getInterludeTimePadding());
        musicalDots1.classList.add("word");
        musicalDots1.classList.add("dot");
        musicalDots1.textContent = "\u2022";
        if (LyricsObject.Types.Line.Lines[LINE_SYNCED_CurrentLineLyricsObject]?.Syllables?.Lead) {
          LyricsObject.Types.Line.Lines[LINE_SYNCED_CurrentLineLyricsObject].Syllables?.Lead.push({
            HTMLElement: musicalDots1,
            StartTime: gapStartTime,
            EndTime: dot1EndTime,
            TotalTime: dot1EndTime - gapStartTime,
            Dot: true
          });
        } else {
          console.warn("Syllables.Lead is undefined for LINE_SYNCED_CurrentLineLyricsObject");
        }
        musicalDots2.classList.add("word");
        musicalDots2.classList.add("dot");
        musicalDots2.textContent = "\u2022";
        LyricsObject.Types.Line.Lines[LINE_SYNCED_CurrentLineLyricsObject].Syllables?.Lead.push({
          HTMLElement: musicalDots2,
          StartTime: dot1EndTime,
          EndTime: dot2EndTime,
          TotalTime: dot2EndTime - dot1EndTime,
          Dot: true
        });
        musicalDots3.classList.add("word");
        musicalDots3.classList.add("dot");
        musicalDots3.textContent = "\u2022";
        LyricsObject.Types.Line.Lines[LINE_SYNCED_CurrentLineLyricsObject].Syllables?.Lead.push({
          HTMLElement: musicalDots3,
          StartTime: dot2EndTime,
          EndTime: dot3EndTime,
          TotalTime: dot3EndTime - dot2EndTime,
          Dot: true
        });
        dotGroup.appendChild(musicalDots1);
        dotGroup.appendChild(musicalDots2);
        dotGroup.appendChild(musicalDots3);
        musicalLine.appendChild(dotGroup);
        lineElements.push(musicalLine);
      }
    });
    ApplySongCredits(data, LyricsContainer);
    if (LyricsContainerParent) {
      LyricsContainerInstance.Append(LyricsContainerParent);
    }
    if (ScrollSimplebar) RecalculateScrollSimplebar();
    else MountScrollSimplebar();
    const scrollEl = ScrollSimplebar?.getScrollElement();
    if (scrollEl) initLyricsVirtualizer(scrollEl, virtualContainer, lineElements);
    const LyricsStylingContainer = PageContainer?.querySelector(
      ".LyricsContainer .LyricsContent .simplebar-content"
    );
    if (LyricsStylingContainer) {
      removeAllStyles(LyricsStylingContainer);
      if (data.classes) {
        LyricsStylingContainer.className = data.classes;
      }
      if (data.styles) {
        applyStyles(LyricsStylingContainer, data.styles);
      }
    } else {
      console.warn("LyricsStylingContainer not found");
    }
    EmitApply(data.Type, content);
    setRomanizedStatus(UseRomanized);
  }

  // ../../../Documents/Clutter/spice lyrics source/spicy-lyrics-6.5.10/src/utils/Addons.ts
  var ArabicPersianRegex = /[\u0600-\u06FF]/;

  // ../../../Documents/Clutter/spice lyrics source/spicy-lyrics-6.5.10/src/utils/Lyrics/Applyer/Utils/Emphasize.ts
  var getSubstractions = () => ({
    StartTime: isBloomRenderer() ? -21 : 0,
    EndTime: isBloomRenderer() ? -40 : 250
  });
  var RefreshedEmphasisTrimMs = 0;
  var RefreshedEmphasisMinShare = 0.5;
  function letterTimes(count, start, end, lead, parts) {
    const spread = (n, from, to) => Array.from({ length: n }, (_, i) => [from + i * (to - from) / n, from + (i + 1) * (to - from) / n]);
    if (!parts) return spread(count, start, end);
    const sungStart = ConvertTime(lead.StartTime);
    const scale = (end - start) / Math.max(1, ConvertTime(lead.EndTime) - sungStart);
    const times = [];
    let cursor = start;
    parts.forEach((part, i) => {
      const next = parts[i + 1];
      const partEnd = next ? Math.min(end, Math.max(cursor, start + (ConvertTime(next.StartTime) - sungStart) * scale)) : end;
      times.push(...spread(part.Letters, cursor, partEnd));
      cursor = partEnd;
    });
    return times;
  }
  function createFlameGroup(startTime, endTime) {
    const s = getSubstractions();
    return {
      Letters: [],
      StartTime: ConvertTime(startTime) - s.StartTime,
      EndTime: ConvertTime(endTime) - s.EndTime
    };
  }
  function Emphasize(letters, applyTo, lead, isBgWord = false, parts, flameGroup = null) {
    const Substractions = getSubstractions();
    const StartTime = ConvertTime(lead.StartTime) - Substractions.StartTime;
    let EndTime = ConvertTime(lead.EndTime) - Substractions.EndTime;
    const refreshed = isBloomRenderer();
    if (refreshed) {
      const sung = EndTime - StartTime;
      EndTime = StartTime + Math.max(sung - RefreshedEmphasisTrimMs, sung * RefreshedEmphasisMinShare);
    }
    const totalDuration = EndTime - StartTime;
    const times = letterTimes(letters.length, StartTime, EndTime, lead, parts);
    const word = applyTo;
    const Letters = [];
    const FlameOffset = flameGroup?.Letters.length ?? 0;
    letters.forEach((letter, index) => {
      const letterElem = document.createElement("span");
      letterElem.textContent = letter;
      letterElem.classList.add("letter");
      letterElem.classList.add("Emphasis");
      if (letter.trim().length === 0) {
        letterElem.classList.add("SpaceLetter");
      }
      const isLastLetter = index === letters.length - 1;
      const [letterStartTime, letterEndTime] = times[index];
      const letterDuration = letterEndTime - letterStartTime;
      if (isLastLetter) {
        letterElem.classList.add("LastLetterInWord");
      }
      if (ArabicPersianRegex.test(lead.Text)) {
        word.setAttribute("font", "Vazirmatn");
      }
      const mcont2 = isBgWord ? {
        BGLetter: true
      } : {};
      Letters.push({
        HTMLElement: letterElem,
        StartTime: letterStartTime,
        EndTime: letterEndTime,
        TotalTime: letterDuration,
        Emphasis: true,
        ...mcont2
      });
      if (!isBloomRenderer()) {
        letterElem.style.setProperty("--gradient-position", `-20%`);
      }
      letterElem.style.setProperty("--text-shadow-opacity", `0%`);
      letterElem.style.setProperty("--text-shadow-blur-radius", `4px`);
      if (!refreshed) {
        letterElem.style.scale = IdleEmphasisLyricsScale.toString();
        letterElem.style.transform = `translateY(calc(var(--DefaultLyricsSize) * 0.02))`;
      }
      word.appendChild(letterElem);
    });
    word.classList.add("letterGroup");
    flameGroup?.Letters.push(...Letters);
    const mcont = isBgWord ? {
      BGWord: true
    } : {};
    if (CurrentLineLyricsObject >= 0 && LyricsObject.Types.Syllable.Lines?.[CurrentLineLyricsObject].Syllables) {
      LyricsObject.Types.Syllable.Lines[CurrentLineLyricsObject].Syllables.Lead.push({
        HTMLElement: word,
        StartTime,
        EndTime,
        TotalTime: totalDuration,
        LetterGroup: true,
        Letters,
        ...parts ? { Paced: true } : {},
        ...flameGroup ? { FlameGroup: flameGroup, FlameOffset } : {},
        ...mcont
      });
    } else {
      console.warn(
        "Cannot add letter group: CurrentLineLyricsObject is invalid or Syllables.Lead doesn't exist"
      );
    }
  }

  // ../../../Documents/Clutter/spice lyrics source/spicy-lyrics-6.5.10/src/utils/Lyrics/Applyer/Utils/IsLetterCapable.ts
  var MinDuration = 1e3;
  var Spring2 = (letterLength, totalDuration) => {
    return totalDuration >= MinDuration;
  };
  var RefreshedMaxLetters = 7;
  var RefreshedMinLetters = 2;
  var Bloom = (letterLength, totalDuration, isBackground) => {
    if (isBackground) return false;
    return letterLength >= RefreshedMinLetters && letterLength <= RefreshedMaxLetters && totalDuration >= MinDuration;
  };
  function MinLetterCapableDuration() {
    return MinDuration;
  }
  function IsLetterCapable(letterLength, totalDuration, isBackground = false) {
    return isBloomRenderer() ? Bloom(letterLength, totalDuration, isBackground) : Spring2(letterLength, totalDuration);
  }

  // ../../../Documents/Clutter/spice lyrics source/spicy-lyrics-6.5.10/src/utils/Lyrics/Applyer/Utils/JoinSplitWords.ts
  var MaxJoinGapMs = 100;
  var MaxPaceRatio = 3;
  var HasSpace = (text) => text !== void 0 && /\s/.test(text);
  var StartsNewWord = (prev, next) => /[-‐-―/]$/.test(prev.Text) || /^[-‐-―/]/.test(next.Text);
  var UnspacedScript = /[\p{scx=Han}\p{scx=Hiragana}\p{scx=Katakana}\p{scx=Thai}\p{scx=Lao}\p{scx=Khmer}\p{scx=Myanmar}]/u;
  function paceIsEven(run2) {
    const duration = ConvertTime(run2[run2.length - 1].EndTime) - ConvertTime(run2[0].StartTime);
    const chars = run2.reduce((sum, part) => sum + part.Text.length, 0);
    if (duration <= 0 || chars === 0) return false;
    return run2.every((part) => {
      const timeShare = (ConvertTime(part.EndTime) - ConvertTime(part.StartTime)) / duration;
      const charShare = part.Text.length / chars;
      return timeShare >= charShare / MaxPaceRatio && timeShare <= charShare * MaxPaceRatio;
    });
  }
  function isOneWord(run2) {
    if (!run2.every((part) => HasLyricsText(part.Text) && !HasSpace(part.Text) && !HasSpace(part.TransliteratedText))) {
      return false;
    }
    return !run2.some((part) => UnspacedScript.test(part.Text));
  }
  function isSungSteadily(run2) {
    for (let i = 1; i < run2.length; i++) {
      if (ConvertTime(run2[i].StartTime) - ConvertTime(run2[i - 1].EndTime) > MaxJoinGapMs) return false;
    }
    return paceIsEven(run2);
  }
  function join(run2) {
    const first = run2[0];
    const last = run2[run2.length - 1];
    const hasRomanization = run2.some((part) => part.TransliteratedText !== void 0);
    return {
      ...first,
      Text: run2.map((part) => part.Text).join(""),
      ...hasRomanization ? { TransliteratedText: run2.map((part) => part.TransliteratedText ?? part.Text).join("") } : {},
      EndTime: Math.max(...run2.map((part) => part.EndTime)),
      IsPartOfWord: last.IsPartOfWord,
      Parts: run2,
      // Set from the last part even when it's undefined, so the first part's
      // value, which says the word goes on, doesn't survive the spread.
      TransliteratedIsPartOfWord: last.TransliteratedIsPartOfWord
    };
  }
  function JoinSplitWords(syllables, mode, keepJoined = () => true) {
    const joined = [];
    for (let i = 0; i < syllables.length; i++) {
      let end = i;
      while (syllables[end].IsPartOfWord && end + 1 < syllables.length && !StartsNewWord(syllables[end], syllables[end + 1])) {
        end++;
      }
      const run2 = syllables.slice(i, end + 1);
      const word = run2.length > 1 && isOneWord(run2) && (mode !== "steady" || isSungSteadily(run2)) ? join(run2) : null;
      if (word && (mode !== "held" || keepJoined(word))) {
        joined.push(word);
      } else {
        joined.push(...run2);
      }
      i = end;
    }
    return joined;
  }

  // ../../../Documents/Clutter/spice lyrics source/spicy-lyrics-6.5.10/src/utils/Lyrics/Applyer/Utils/SplitLetters.ts
  var segmenter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(void 0, { granularity: "grapheme" }) : null;
  var JoinsNextRegex = /[्্੍્୍்్್്්္្‍]$/;
  function SplitLetters(text) {
    const graphemes = segmenter ? Array.from(segmenter.segment(text), (s) => s.segment) : Array.from(text);
    const letters = [];
    for (const grapheme of graphemes) {
      const last = letters.length - 1;
      if (last >= 0 && JoinsNextRegex.test(letters[last]) && grapheme.trim().length > 0) {
        letters[last] += grapheme;
      } else {
        letters.push(grapheme);
      }
    }
    return letters;
  }

  // ../../../Documents/Clutter/spice lyrics source/spicy-lyrics-6.5.10/src/utils/Lyrics/Applyer/Synced/Syllable.ts
  var syllableLogger = new Logger("Syllable Lyrics");
  var renderableSyllables = (syllables, useRomanized) => {
    const words = useRomanized ? syllables.map(
      (s) => s.TransliteratedIsPartOfWord === void 0 ? s : { ...s, IsPartOfWord: s.TransliteratedIsPartOfWord }
    ) : syllables;
    const merge = $syllableMerge.get();
    const parts = merge === "off" ? words : JoinSplitWords(words, merge, (word) => splitLetters(word, useRomanized) !== null);
    return parts.filter(HasRenderableText);
  };
  function splitLetters(syllable, useRomanized) {
    const duration = ConvertTime(syllable.EndTime) - ConvertTime(syllable.StartTime);
    if (duration < MinLetterCapableDuration()) return null;
    const text = StripZeroWidth(PickDisplayText(syllable, useRomanized));
    const letters = SplitLetters(text);
    return letters.length > 0 && IsLetterCapable(letters.length, duration) && !isRtl_default(text) ? letters : null;
  }
  function pacedParts(syllable, useRomanized, letterCount) {
    if (!syllable.Parts || !$syllablePace.get()) return void 0;
    const parts = syllable.Parts.map((part) => ({
      StartTime: part.StartTime,
      Letters: SplitLetters(StripZeroWidth(PickDisplayText(part, useRomanized))).length
    }));
    return parts.reduce((sum, part) => sum + part.Letters, 0) === letterCount ? parts : void 0;
  }
  function planWords(parts, UseRomanized, isBackground) {
    const texts = parts.map((part) => StripZeroWidth(PickDisplayText(part, UseRomanized)));
    const durations = parts.map((part) => ConvertTime(part.EndTime) - ConvertTime(part.StartTime));
    const lettersOf = (i, duration) => duration >= MinLetterCapableDuration() ? SplitLetters(texts[i]) : [];
    const plans = [];
    for (let i = 0; i < parts.length; i++) {
      let end = i;
      if (isBloomRenderer()) {
        while (PickPartOfWord(parts[end], UseRomanized) && end + 1 < parts.length) end++;
      }
      if (end === i) {
        const letters2 = lettersOf(i, durations[i]);
        plans.push({
          Letters: letters2,
          Split: letters2.length > 0 && IsLetterCapable(letters2.length, durations[i], isBackground) && !isRtl_default(texts[i]),
          WordLetters: letters2.length || SplitLetters(texts[i]).length,
          Group: null
        });
        continue;
      }
      const duration = ConvertTime(parts[end].EndTime) - ConvertTime(parts[i].StartTime);
      const letters = parts.slice(i, end + 1).map((_, k) => lettersOf(i + k, duration));
      const total = letters.reduce((sum, l) => sum + l.length, 0);
      const split = total > 0 && IsLetterCapable(total, duration, isBackground) && !texts.slice(i, end + 1).some((text) => isRtl_default(text));
      const group = split ? createFlameGroup(parts[i].StartTime, parts[end].EndTime) : null;
      for (let k = 0; k <= end - i; k++) {
        plans.push({
          Letters: letters[k],
          Split: split && letters[k].length > 0,
          WordLetters: total || texts.slice(i, end + 1).join("").length,
          Group: group
        });
      }
      i = end;
    }
    return plans;
  }
  var tagWordLetters = (count) => {
    const lead = LyricsObject.Types.Syllable.Lines[CurrentLineLyricsObject]?.Syllables?.Lead;
    const entry = lead?.[lead.length - 1];
    if (entry) entry.WordLetters = count;
  };
  function ApplySyllableLyrics(data, UseRomanized = false) {
    if (!$lyricsContainerExists.get()) return;
    const UnderLine = RomanizeUnderLine();
    const ShowRomanized = UseRomanized && !UnderLine;
    EmitNotApplyed();
    DestroyAllLyricsContainers();
    const LyricsContainerParent = PageContainer?.querySelector(
      ".LyricsContainer .LyricsContent"
    );
    const LyricsContainerInstance = CreateLyricsContainer();
    const LyricsContainer = LyricsContainerInstance.Container;
    if (!LyricsContainer) {
      syllableLogger.error("LyricsContainer not found");
      return;
    }
    const content = RemoveEmptyLyricsLines(data.Content);
    const hasOppositeAligned = content.some((item) => item.OppositeAligned === true);
    LyricsContainer.classList.toggle("HasDuetLines", hasOppositeAligned);
    const hasRtlLines = content.some(
      (line) => line.Lead.Syllables.some((syllable) => isRtl_default(syllable.Text)) || line.Background?.some((bg) => bg.Syllables.some((syllable) => isRtl_default(syllable.Text))) === true
    );
    LyricsContainer.classList.toggle("HasRtlLines", hasRtlLines);
    const lastLine = content[content.length - 1];
    MarkLastLineSide(
      LyricsContainer,
      !!lastLine?.OppositeAligned,
      !!lastLine?.Lead.Syllables.some((syllable) => isRtl_default(syllable.Text))
    );
    LyricsContainer.setAttribute("data-lyrics-type", "Syllable");
    ClearLyricsContentArrays();
    ClearScrollSimplebar();
    ClearLyricsPageContainer();
    const virtualContainer = document.createElement("div");
    virtualContainer.classList.add("VirtualLyricsContainer");
    LyricsContainer.appendChild(virtualContainer);
    const lineElements = [];
    if (data.StartTime >= getLyricsBetweenShow()) {
      const musicalLine = document.createElement("div");
      musicalLine.classList.add("line");
      musicalLine.classList.add("musical-line");
      LyricsObject.Types.Syllable.Lines.push({
        HTMLElement: musicalLine,
        StartTime: 0,
        EndTime: ConvertTime(data.StartTime),
        TotalTime: ConvertTime(data.StartTime),
        DotLine: true
      });
      SetWordArrayInCurentLine();
      if (content[0]?.OppositeAligned) {
        musicalLine.classList.add("OppositeAligned");
      }
      const dotGroup = document.createElement("div");
      dotGroup.classList.add("dotGroup");
      const musicalDots1 = document.createElement("span");
      const musicalDots2 = document.createElement("span");
      const musicalDots3 = document.createElement("span");
      const totalTime = ConvertTime(data.StartTime);
      const baseDotTime = totalTime / 3;
      const dotPadding = getInterludeTimePadding() / 3;
      const dot1EndTime = Math.max(0, baseDotTime + dotPadding);
      const dot2EndTime = Math.max(dot1EndTime, baseDotTime * 2 + dotPadding * 2);
      const dot3EndTime = Math.max(dot2EndTime, totalTime + getInterludeTimePadding());
      musicalDots1.classList.add("word");
      musicalDots1.classList.add("dot");
      musicalDots1.textContent = "\u2022";
      if (LyricsObject.Types.Syllable.Lines[CurrentLineLyricsObject]?.Syllables?.Lead) {
        LyricsObject.Types.Syllable.Lines[CurrentLineLyricsObject].Syllables?.Lead.push({
          HTMLElement: musicalDots1,
          StartTime: 0,
          EndTime: dot1EndTime,
          TotalTime: dot1EndTime,
          Dot: true
        });
      } else {
        console.warn("Syllables.Lead is undefined for CurrentLineLyricsObject");
      }
      musicalDots2.classList.add("word");
      musicalDots2.classList.add("dot");
      musicalDots2.textContent = "\u2022";
      if (LyricsObject.Types.Syllable.Lines[CurrentLineLyricsObject]?.Syllables?.Lead) {
        LyricsObject.Types.Syllable.Lines[CurrentLineLyricsObject].Syllables?.Lead.push({
          HTMLElement: musicalDots2,
          StartTime: dot1EndTime,
          EndTime: dot2EndTime,
          TotalTime: dot2EndTime - dot1EndTime,
          Dot: true
        });
      } else {
        console.warn("Syllables.Lead is undefined for CurrentLineLyricsObject");
      }
      musicalDots3.classList.add("word");
      musicalDots3.classList.add("dot");
      musicalDots3.textContent = "\u2022";
      if (LyricsObject.Types.Syllable.Lines[CurrentLineLyricsObject]?.Syllables?.Lead) {
        LyricsObject.Types.Syllable.Lines[CurrentLineLyricsObject].Syllables?.Lead.push({
          HTMLElement: musicalDots3,
          StartTime: dot2EndTime,
          EndTime: dot3EndTime,
          TotalTime: dot3EndTime - dot2EndTime,
          Dot: true
        });
      } else {
        console.warn("Syllables.Lead is undefined for CurrentLineLyricsObject");
      }
      dotGroup.appendChild(musicalDots1);
      dotGroup.appendChild(musicalDots2);
      dotGroup.appendChild(musicalDots3);
      musicalLine.appendChild(dotGroup);
      lineElements.push(musicalLine);
    }
    content.forEach((line, index, arr) => {
      const lineElem = document.createElement("div");
      lineElem.classList.add("line");
      const nextLineStartTime = arr[index + 1]?.Lead.StartTime ?? 0;
      const lineEndTimeAndNextLineStartTimeDistance = nextLineStartTime !== 0 ? nextLineStartTime - line.Lead.EndTime : 0;
      const lineEndTime = $minimalLyricsMode.get() || isBloomRenderer() ? nextLineStartTime === 0 ? line.Lead.EndTime : lineEndTimeAndNextLineStartTimeDistance < getLyricsBetweenShow() && nextLineStartTime > line.Lead.EndTime ? nextLineStartTime : line.Lead.EndTime : line.Lead.EndTime;
      LyricsObject.Types.Syllable.Lines.push({
        HTMLElement: lineElem,
        StartTime: ConvertTime(line.Lead.StartTime),
        EndTime: ConvertTime(lineEndTime),
        TotalTime: ConvertTime(lineEndTime) - ConvertTime(line.Lead.StartTime),
        LeadEndTime: ConvertTime(line.Lead.EndTime)
      });
      SetWordArrayInCurentLine();
      if (line.OppositeAligned) {
        lineElem.classList.add("OppositeAligned");
      }
      lineElements.push(lineElem);
      let currentWordGroup = null;
      const leadParts = renderableSyllables(line.Lead.Syllables, ShowRomanized);
      const leadPlans = planWords(leadParts, ShowRomanized, false);
      leadParts.forEach((lead, iL, aL) => {
        let word = document.createElement("span");
        const leadPartOfWord = PickPartOfWord(lead, ShowRomanized);
        if (isRtl_default(lead.Text) && !lineElem.classList.contains("rtl")) {
          lineElem.classList.add("rtl");
        }
        const totalDuration = ConvertTime(lead.EndTime) - ConvertTime(lead.StartTime);
        const leadRenderText = StripZeroWidth(
          PickDisplayText(lead, ShowRomanized)
        );
        const plan = leadPlans[iL];
        const letters = plan.Letters;
        if (plan.Split) {
          word = document.createElement("div");
          Emphasize(letters, word, lead, false, pacedParts(lead, ShowRomanized, letters.length), plan.Group);
          tagWordLetters(plan.WordLetters);
          iL === aL.length - 1 ? word.classList.add("LastWordInLine") : leadPartOfWord ? word.classList.add("PartOfWord") : null;
          if (!isBloomRenderer()) {
            word.style.setProperty("--text-shadow-opacity", `0%`);
            word.style.setProperty("--text-shadow-blur-radius", `4px`);
            word.style.scale = IdleEmphasisLyricsScale.toString();
            word.style.transform = `translateY(calc(var(--DefaultLyricsSize) * 0.02))`;
          }
        } else {
          word.textContent = leadRenderText;
          if (!isBloomRenderer()) {
            word.style.setProperty("--gradient-position", `-20%`);
            word.style.setProperty("--text-shadow-opacity", `0%`);
            word.style.setProperty("--text-shadow-blur-radius", `4px`);
            word.style.scale = IdleLyricsScale.toString();
            word.style.transform = `translateY(calc(var(--DefaultLyricsSize) * 0.01))`;
          }
          word.classList.add("word");
          iL === aL.length - 1 ? word.classList.add("LastWordInLine") : leadPartOfWord ? word.classList.add("PartOfWord") : null;
          if (LyricsObject.Types.Syllable.Lines[CurrentLineLyricsObject]?.Syllables?.Lead) {
            LyricsObject.Types.Syllable.Lines[CurrentLineLyricsObject].Syllables?.Lead.push({
              HTMLElement: word,
              StartTime: ConvertTime(lead.StartTime),
              EndTime: ConvertTime(lead.EndTime),
              TotalTime: totalDuration
            });
            tagWordLetters(plan.WordLetters);
          } else {
            console.warn("Syllables.Lead is undefined for CurrentLineLyricsObject");
          }
        }
        const prevPartOfWord = iL > 0 && PickPartOfWord(aL[iL - 1], ShowRomanized);
        if (leadPartOfWord || prevPartOfWord && currentWordGroup) {
          if (!currentWordGroup) {
            const group = document.createElement("span");
            group.classList.add("word-group");
            lineElem.appendChild(group);
            currentWordGroup = group;
          }
          currentWordGroup.appendChild(word);
          if (!leadPartOfWord && prevPartOfWord) {
            currentWordGroup = null;
          }
        } else {
          currentWordGroup = null;
          lineElem.appendChild(word);
        }
      });
      const backgrounds = line.Background?.filter((bg) => !IsEmptySyllableGroup(bg)) ?? [];
      if (UnderLine) {
        AppendSyllableRomanization(lineElem, line.Lead.Syllables, backgrounds.length > 0);
      }
      if (line.Background) {
        line.Background.filter((bg) => !IsEmptySyllableGroup(bg)).forEach((bg) => {
          const lineE = document.createElement("div");
          lineE.classList.add("line", "bg-line");
          LyricsObject.Types.Syllable.Lines.push({
            HTMLElement: lineE,
            StartTime: ConvertTime(bg.StartTime),
            EndTime: ConvertTime(bg.EndTime),
            TotalTime: ConvertTime(bg.EndTime) - ConvertTime(bg.StartTime),
            BGLine: true
          });
          SetWordArrayInCurentLine();
          if (line.OppositeAligned) {
            lineE.classList.add("OppositeAligned");
          }
          lineElements.push(lineE);
          let currentBGWordGroup = null;
          const bgParts = renderableSyllables(bg.Syllables, ShowRomanized);
          const bgPlans = planWords(bgParts, ShowRomanized, true);
          bgParts.forEach((bw, bI, bA) => {
            let bwE = document.createElement("span");
            const bgPartOfWord = PickPartOfWord(bw, ShowRomanized);
            if (isRtl_default(bw.Text) && !lineE.classList.contains("rtl")) {
              lineE.classList.add("rtl");
            }
            const bgRenderText = StripZeroWidth(
              PickDisplayText(bw, ShowRomanized)
            );
            const plan = bgPlans[bI];
            if (plan.Split) {
              bwE = document.createElement("div");
              Emphasize(plan.Letters, bwE, bw, true, pacedParts(bw, ShowRomanized, plan.Letters.length), plan.Group);
              tagWordLetters(plan.WordLetters);
              bI === bA.length - 1 ? bwE.classList.add("LastWordInLine") : bgPartOfWord ? bwE.classList.add("PartOfWord") : null;
              if (!isBloomRenderer()) {
                bwE.style.setProperty("--text-shadow-opacity", `0%`);
                bwE.style.setProperty("--text-shadow-blur-radius", `4px`);
                bwE.style.scale = IdleEmphasisLyricsScale.toString();
                bwE.style.transform = `translateY(calc(var(--font-size) * 0.02))`;
              }
            } else {
              bwE.textContent = bgRenderText;
              if (!isBloomRenderer()) {
                bwE.style.setProperty("--gradient-position", `0%`);
                bwE.style.setProperty("--text-shadow-opacity", `0%`);
                bwE.style.setProperty("--text-shadow-blur-radius", `4px`);
                bwE.style.scale = IdleLyricsScale.toString();
                bwE.style.transform = `translateY(calc(var(--font-size) * 0.01))`;
              }
              if (LyricsObject.Types.Syllable.Lines[CurrentLineLyricsObject]?.Syllables?.Lead) {
                LyricsObject.Types.Syllable.Lines[CurrentLineLyricsObject].Syllables?.Lead.push({
                  HTMLElement: bwE,
                  StartTime: ConvertTime(bw.StartTime),
                  EndTime: ConvertTime(bw.EndTime),
                  TotalTime: ConvertTime(bw.EndTime) - ConvertTime(bw.StartTime),
                  BGWord: true
                });
                tagWordLetters(plan.WordLetters);
              } else {
                console.warn("Syllables.Lead is undefined for CurrentLineLyricsObject");
              }
              bwE.classList.add("bg-word");
              bwE.classList.add("word");
              bI === bA.length - 1 ? bwE.classList.add("LastWordInLine") : bgPartOfWord ? bwE.classList.add("PartOfWord") : null;
            }
            const prevBGPartOfWord = bI > 0 && PickPartOfWord(bA[bI - 1], ShowRomanized);
            if (bgPartOfWord || prevBGPartOfWord && currentBGWordGroup) {
              if (!currentBGWordGroup) {
                const group = document.createElement("span");
                group.classList.add("word-group");
                lineE.appendChild(group);
                currentBGWordGroup = group;
              }
              currentBGWordGroup.appendChild(bwE);
              if (!bgPartOfWord && prevBGPartOfWord) {
                currentBGWordGroup = null;
              }
            } else {
              currentBGWordGroup = null;
              lineE.appendChild(bwE);
            }
          });
          if (UnderLine) AppendSyllableRomanization(lineE, bg.Syllables);
        });
      }
      if (arr[index + 1] && arr[index + 1].Lead.StartTime - line.Lead.EndTime >= getLyricsBetweenShow()) {
        const musicalLine = document.createElement("div");
        musicalLine.classList.add("line");
        musicalLine.classList.add("musical-line");
        LyricsObject.Types.Syllable.Lines.push({
          HTMLElement: musicalLine,
          StartTime: ConvertTime(line.Lead.EndTime),
          EndTime: ConvertTime(arr[index + 1].Lead.StartTime),
          TotalTime: ConvertTime(arr[index + 1].Lead.StartTime) - ConvertTime(line.Lead.EndTime),
          DotLine: true
        });
        SetWordArrayInCurentLine();
        if (arr[index + 1].OppositeAligned) {
          musicalLine.classList.add("OppositeAligned");
        }
        const dotGroup = document.createElement("div");
        dotGroup.classList.add("dotGroup");
        const musicalDots1 = document.createElement("span");
        const musicalDots2 = document.createElement("span");
        const musicalDots3 = document.createElement("span");
        const gapStartTime = ConvertTime(line.Lead.EndTime);
        const totalTime = ConvertTime(arr[index + 1].Lead.StartTime) - gapStartTime;
        const baseDotTime = totalTime / 3;
        const dotPadding = getInterludeTimePadding() / 3;
        const dot1EndTime = Math.max(gapStartTime, gapStartTime + baseDotTime + dotPadding);
        const dot2EndTime = Math.max(dot1EndTime, gapStartTime + baseDotTime * 2 + dotPadding * 2);
        const dot3EndTime = Math.max(dot2EndTime, gapStartTime + totalTime + getInterludeTimePadding());
        musicalDots1.classList.add("word");
        musicalDots1.classList.add("dot");
        musicalDots1.textContent = "\u2022";
        if (LyricsObject.Types.Syllable.Lines[CurrentLineLyricsObject]?.Syllables?.Lead) {
          LyricsObject.Types.Syllable.Lines[CurrentLineLyricsObject].Syllables?.Lead.push({
            HTMLElement: musicalDots1,
            StartTime: gapStartTime,
            EndTime: dot1EndTime,
            TotalTime: dot1EndTime - gapStartTime,
            Dot: true
          });
        } else {
          console.warn("Syllables.Lead is undefined for CurrentLineLyricsObject");
        }
        musicalDots2.classList.add("word");
        musicalDots2.classList.add("dot");
        musicalDots2.textContent = "\u2022";
        if (LyricsObject.Types.Syllable.Lines[CurrentLineLyricsObject]?.Syllables?.Lead) {
          LyricsObject.Types.Syllable.Lines[CurrentLineLyricsObject].Syllables?.Lead.push({
            HTMLElement: musicalDots2,
            StartTime: dot1EndTime,
            EndTime: dot2EndTime,
            TotalTime: dot2EndTime - dot1EndTime,
            Dot: true
          });
        } else {
          console.warn("Syllables.Lead is undefined for CurrentLineLyricsObject");
        }
        musicalDots3.classList.add("word");
        musicalDots3.classList.add("dot");
        musicalDots3.textContent = "\u2022";
        if (LyricsObject.Types.Syllable.Lines[CurrentLineLyricsObject]?.Syllables?.Lead) {
          LyricsObject.Types.Syllable.Lines[CurrentLineLyricsObject].Syllables?.Lead.push({
            HTMLElement: musicalDots3,
            StartTime: dot2EndTime,
            EndTime: dot3EndTime,
            TotalTime: dot3EndTime - dot2EndTime,
            Dot: true
          });
        } else {
          console.warn("Syllables.Lead is undefined for CurrentLineLyricsObject");
        }
        dotGroup.appendChild(musicalDots1);
        dotGroup.appendChild(musicalDots2);
        dotGroup.appendChild(musicalDots3);
        musicalLine.appendChild(dotGroup);
        lineElements.push(musicalLine);
      }
    });
    // A syllable line is a flex row, so whitespace-only text nodes are not
    // rendered but remain in textContent for copy and screen readers.
    lineElements.forEach((lineEl) => {
      const parts = Array.from(lineEl.children).filter(
        (child) => child.classList.contains("word")
          || child.classList.contains("word-group")
          || child.classList.contains("letterGroup")
      );
      parts.forEach((part, index) => {
        if (index < parts.length - 1) part.after(document.createTextNode(" "));
      });
    });
    ApplySongCredits(data, LyricsContainer);
    if (LyricsContainerParent) {
      LyricsContainerInstance.Append(LyricsContainerParent);
    }
    if (ScrollSimplebar) RecalculateScrollSimplebar();
    else MountScrollSimplebar();
    const scrollEl = ScrollSimplebar?.getScrollElement();
    if (scrollEl) initLyricsVirtualizer(scrollEl, virtualContainer, lineElements);
    const LyricsStylingContainer = PageContainer?.querySelector(
      ".LyricsContainer .LyricsContent .simplebar-content"
    );
    if (LyricsStylingContainer) {
      removeAllStyles(LyricsStylingContainer);
      if (data.classes) {
        LyricsStylingContainer.className = data.classes;
      }
      if (data.styles) {
        applyStyles(LyricsStylingContainer, data.styles);
      }
    } else {
      console.warn("LyricsStylingContainer not found");
    }
    EmitApply(data.Type, content);
    setRomanizedStatus(UseRomanized);
  }

  // src/spicy-lyrics-renderer/entry.ts
  var page = document.getElementById("SpicyLyricsPage");
  if (!page) throw new Error("Spicy Lyrics Renderer page is missing #SpicyLyricsPage");
  var scroller = page.querySelector(".LyricsContent");
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  setPageContainer(page);
  page.style.setProperty("--SL-LyricsScale", "1");
  $rendererVisualStyle.set("spring");
  $minimalLyricsMode.set(false);
  $syllableMerge.set("off");
  $syllablePace.set(false);
  $currentLyricsType.set("Syllable");
  $lyricsContainerExists.set(true);
  var position2 = 0;
  var hasPlaybackPosition = false;
  var lyricsType = "Syllable";
  var smoothScrolling = true;
  var scrollLeadEnabled = false;
  var scrollLeadMs = 0;
  var lyricsSize = 1;
  var fadeClassOn = false;
  var portraitFullscreen = false;
  var coldGlow = false;
  var lastActiveIndex = -2;
  var lastScrollTargetIndex = -2;
  var instantFollow = false;
  var seekFollow = false;
  var lyricsLoaded = false;
  var nextDepthBlurAt = -1;
  var depthAnchorIndex = -1;
  var depthFocusedLines = /* @__PURE__ */ new WeakSet();
  var manualScrollActive = false;
  var ACTIVE_LINE_LIFT = 0.14;
  var ACTIVE_LINE_LIFT_MAX_PX = 96;
  var DEPTH_BLUR_MAX_PX = 5;
  var DEPTH_BLUR_RANGE = 7;
  var SPICY_LYRICS_SIZE_BASE = 1.3;
  var SMOOTH_SCROLL_FREQUENCY = 1;
  var SMOOTH_SCROLL_DAMPING = 1;
  var SMOOTH_SCROLL_MAX_STEP = 0.05;
  var SMOOTH_SCROLL_MAX_ELAPSED = 0.1;
  var SMOOTH_SCROLL_SETTLE_PX = 0.25;
  var SMOOTH_SCROLL_SETTLE_SPEED = 0.05;
  var smoothSpring = null;
  var smoothGoal = 0;
  var smoothActive = false;
  var smoothLastTs = null;
  var smoothLastPosition = null;
  var smoothLastWhole = null;
  var smoothFraction = 0;
  var smoothMax = 0;
  var smoothLayer = null;
  var setJumpButtonVisible = (visible) => {
    window.parent.postMessage({ type: "aurora-spicy:jump", visible: !!visible }, "*");
  };
  var noteManualScroll = (event) => {
    if (!scroller) return;
    const target = event && event.target;
    if (event && event.type === "pointerdown" && target instanceof Element && target.closest(".line, .ym-sl-credits")) return;
    if (manualScrollActive) return;
    manualScrollActive = true;
    stopSmoothScroll();
    try {
      scroller.scrollTo({ top: scroller.scrollTop, behavior: "auto" });
    } catch (e) {
    }
    setJumpButtonVisible(true);
  };
  var jumpToCurrent = () => {
    manualScrollActive = false;
    setJumpButtonVisible(false);
    instantFollow = true;
    lastScrollTargetIndex = -2;
    followActiveLine();
  };
  var setSmoothScrolling = (next) => {
    if (typeof next !== "boolean" || next === smoothScrolling) return;
    smoothScrolling = next;
    const goal = smoothGoal;
    const wasSpringing = smoothActive;
    if (!smoothScrolling) {
      stopSmoothScroll();
      if (wasSpringing && scroller) {
        scroller.scrollTo({ top: goal, behavior: "smooth" });
      }
    } else if (scroller) {
      scroller.scrollTo({ top: scroller.scrollTop, behavior: "auto" });
    }
  };
  var applyHostSettings = (data) => {
    const smoothChanged = typeof data.smoothScrolling === "boolean" && data.smoothScrolling !== smoothScrolling;
    setSmoothScrolling(data.smoothScrolling);
    let targetConfigChanged = smoothChanged;
    const nextSize = Number(data.size);
    if (Number.isFinite(nextSize) && nextSize > 0) {
      const clamped = Math.max(0.75, Math.min(6, nextSize));
      const scale = clamped / SPICY_LYRICS_SIZE_BASE;
      if (scale !== lyricsSize) {
        lyricsSize = scale;
        page.style.setProperty("--SL-LyricsScale", String(lyricsSize));
        targetConfigChanged = true;
      }
    }
    if (typeof data.fadePreviousLines === "boolean") {
      const nextFade = data.fadePreviousLines;
      if (nextFade !== fadeClassOn) {
        fadeClassOn = nextFade;
        document.body.classList.toggle("spicy-renderer-fade-previous", nextFade);
      }
    }
    if (typeof data.portraitFullscreen === "boolean" && data.portraitFullscreen !== portraitFullscreen) {
      portraitFullscreen = data.portraitFullscreen;
      document.body.classList.toggle("spicy-renderer-portrait", portraitFullscreen);
      instantFollow = true;
    }
    if (typeof data.coldGlow === "boolean" && data.coldGlow !== coldGlow) {
      coldGlow = data.coldGlow;
      document.body.classList.toggle("spicy-renderer-cold-lyrics", coldGlow);
    }
    if (typeof data.scrollLeadEnabled === "boolean" && data.scrollLeadEnabled !== scrollLeadEnabled) {
      scrollLeadEnabled = data.scrollLeadEnabled;
      targetConfigChanged = true;
    }
    const lead = Number(data.scrollLeadMs);
    if (Number.isFinite(lead)) {
      const next = Math.max(0, lead);
      if (next !== scrollLeadMs) {
        scrollLeadMs = next;
        targetConfigChanged = true;
      }
    }
    if (targetConfigChanged) lastScrollTargetIndex = -2;
  };
  function smoothMaxScroll() {
    return scroller ? Math.max(0, scroller.scrollHeight - scroller.clientHeight) : 0;
  }
  function setSmoothFraction(fraction) {
    if (!smoothLayer) {
      smoothFraction = 0;
      return;
    }
    if (Math.abs(fraction) < 0.01) fraction = 0;
    if (fraction === smoothFraction) return;
    smoothFraction = fraction;
    smoothLayer.style.translate = fraction === 0 ? "" : `0 ${-fraction}px`;
  }
  function stopSmoothScroll(snap = false) {
    if (snap && smoothActive && scroller) {
      scroller.scrollTop = Math.min(smoothMax, Math.max(0, smoothGoal));
    }
    setSmoothFraction(0);
    smoothSpring = null;
    smoothActive = false;
    smoothGoal = 0;
    smoothLastTs = null;
    smoothLastPosition = null;
    smoothLastWhole = null;
  }
  function smoothTargetFor(line) {
    if (!scroller) return 0;
    const lineRect = line.getBoundingClientRect();
    const scrollRect = scroller.getBoundingClientRect();
    const height = scroller.clientHeight;
    const lift = portraitFullscreen ? Math.min(64, height * 0.08) : Math.min(ACTIVE_LINE_LIFT_MAX_PX, height * ACTIVE_LINE_LIFT);
    return Math.min(
      smoothMax,
      Math.max(
        0,
        scroller.scrollTop + (lineRect.top - scrollRect.top) + smoothFraction - (height - lineRect.height) / 2 + lift
      )
    );
  }
  function activeLines() {
    return lyricsType === "Line" ? LyricsObject.Types.Line.Lines : LyricsObject.Types.Syllable.Lines;
  }
  function lineIndexAt(ms) {
    const lines = activeLines();
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].BGLine || lines[i].DotLine) continue;
      if (ms >= lines[i].StartTime && ms < lines[i].EndTime) return i;
    }
    return -1;
  }
  function scrollTargetIndex(active) {
    if (!scrollLeadEnabled || scrollLeadMs <= 0) return active;
    const ahead = lineIndexAt(position2 + scrollLeadMs);
    if (ahead >= 0) return ahead;
    const lines = activeLines();
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].StartTime > position2 + scrollLeadMs) return i;
    }
    return active;
  }
  function retargetSmoothScroll(index, instant) {
    if (!scroller) return;
    smoothMax = smoothMaxScroll();
    const lines = activeLines();
    const line = index >= 0 ? lines[index]?.HTMLElement : null;
    if (!line) {
      stopSmoothScroll();
      return;
    }
    if (instant || !smoothScrolling) {
      stopSmoothScroll();
      const goal2 = smoothTargetFor(line);
      if (instant) scroller.scrollTop = goal2;
      else scroller.scrollTo({ top: goal2, behavior: "smooth" });
      return;
    }
    const goal = smoothTargetFor(line);
    smoothGoal = goal;
    if (!smoothActive || !smoothSpring) {
      smoothSpring = new Spring(
        scroller.scrollTop,
        SMOOTH_SCROLL_FREQUENCY,
        SMOOTH_SCROLL_DAMPING
      );
      smoothActive = true;
      smoothLastTs = null;
      smoothLastPosition = null;
      smoothLastWhole = Math.round(scroller.scrollTop);
    }
    smoothSpring.SetGoal(goal);
  }
  function stepSmoothScroll(now) {
    if (!smoothActive || !scroller) return;
    if (!smoothSpring) return;
    const goal = smoothGoal;
    smoothSpring.SetGoal(goal);
    const raw = smoothLastTs === null ? 1 / 60 : Math.min((now - smoothLastTs) / 1e3, SMOOTH_SCROLL_MAX_ELAPSED);
    smoothLastTs = now;
    if (!Number.isFinite(raw) || raw <= 0) return;
    let elapsed = raw;
    let stepped = smoothSpring.Step(Math.min(elapsed, SMOOTH_SCROLL_MAX_STEP));
    elapsed -= SMOOTH_SCROLL_MAX_STEP;
    while (elapsed > 0) {
      stepped = smoothSpring.Step(Math.min(elapsed, SMOOTH_SCROLL_MAX_STEP));
      elapsed -= SMOOTH_SCROLL_MAX_STEP;
    }
    const position3 = Math.min(smoothMax, Math.max(0, stepped));
    const moved = smoothLastPosition === null ? Infinity : Math.abs(position3 - smoothLastPosition);
    smoothLastPosition = position3;
    const settled = Math.abs(position3 - goal) < SMOOTH_SCROLL_SETTLE_PX && moved < SMOOTH_SCROLL_SETTLE_SPEED;
    const whole = settled ? Math.round(goal) : Math.round(position3);
    const fraction = settled ? 0 : position3 - whole;
    if (smoothLastWhole === null || whole !== smoothLastWhole) {
      scroller.scrollTop = whole;
      smoothLastWhole = whole;
    }
    setSmoothFraction(fraction);
    if (settled) stopSmoothScroll();
  }
  var applyDepthBlur = (lines, active, animate) => {
    let nextBoundary = Infinity;
    let leadIndex = -1;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const el = line && line.HTMLElement;
      if (!el) continue;
      if (line.StartTime > position2 && line.StartTime < nextBoundary) nextBoundary = line.StartTime;
      if (line.EndTime > position2 && line.EndTime < nextBoundary) nextBoundary = line.EndTime;
      const musical = el.classList.contains("musical-line");
      const isBackground = !!(line.BGLine || el.classList.contains("bg-line"));
      if (!isBackground && !musical) leadIndex = i;
      const screening = position2 >= line.StartTime && position2 < line.EndTime;
      const leadActive = active >= 0 && isBackground && leadIndex === active;
      const anchor = isBackground && leadIndex >= 0 ? leadIndex : i;
      const inFocus = i === active || screening || leadActive || musical;
      const distance = Math.abs(anchor - depthAnchorIndex);
      const blur = inFocus || distance > DEPTH_BLUR_RANGE ? 0 : Math.min(DEPTH_BLUR_MAX_PX, 1 + distance);
      const value = blur > 0 ? `blur(${blur}px)` : "none";
      const wasInFocus = depthFocusedLines.has(el);
      if (inFocus) depthFocusedLines.add(el);
      else depthFocusedLines.delete(el);
      const blurChanged = el.style.filter !== value;
      if (blurChanged || !animate) {
        el.classList.toggle("spicy-depth-transition", animate && distance <= DEPTH_BLUR_RANGE && wasInFocus !== inFocus);
        if (blurChanged) el.style.filter = value;
      }
    }
    nextDepthBlurAt = nextBoundary;
  };
  var followActiveLine = () => {
    const instant = instantFollow;
    const seek = seekFollow;
    const reposition = instant || seek;
    instantFollow = false;
    seekFollow = false;
    const lines = activeLines();
    const active = lineIndexAt(position2);
    const activeChanged = active !== lastActiveIndex;
    const scrollTarget = scrollTargetIndex(active);
    const scrollTargetChanged = scrollTarget !== lastScrollTargetIndex;
    const blurDue = position2 >= nextDepthBlurAt;
    if (!activeChanged && !blurDue && !scrollTargetChanged && !reposition) return;
    if (activeChanged) lastActiveIndex = active;
    if (scrollTargetChanged) lastScrollTargetIndex = scrollTarget;
    if (activeChanged || blurDue || reposition) {
      if (active >= 0) depthAnchorIndex = active;
      if (depthAnchorIndex >= 0) applyDepthBlur(lines, active, !reposition);
      else nextDepthBlurAt = Infinity;
    }
    if (manualScrollActive) {
      if (smoothActive) stopSmoothScroll();
      return;
    }
    if (scrollTargetChanged || reposition) {
      retargetSmoothScroll(scrollTarget, instant || seek && reducedMotion.matches);
    }
  };
  function makeEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }
  function creditBox(className) {
    return makeEl("div", "ym-sl-credit-box " + className);
  }
  function personRow(label, person) {
    const row = makeEl("div", "ym-sl-uploader");
    row.appendChild(makeEl("span", "ym-sl-uploader-label", label));
    const link = document.createElement("a");
    link.className = "ym-sl-uploader-link";
    if (person.url) {
      link.href = person.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.title = `Open ${person.name}'s profile`;
    } else {
      link.classList.add("no-link");
    }
    if (person.avatar) {
      const img = document.createElement("img");
      img.className = "ym-sl-uploader-avatar";
      img.alt = "";
      img.src = person.avatar;
      img.loading = "lazy";
      img.referrerPolicy = "no-referrer";
      img.addEventListener("error", () => {
        try {
          img.remove();
        } catch (e) {
        }
      });
      link.appendChild(img);
    }
    link.appendChild(makeEl("span", "ym-sl-uploader-name", person.name));
    if (person.url) {
      const NS = "http://www.w3.org/2000/svg";
      const svg = document.createElementNS(NS, "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("class", "ym-sl-uploader-arrow");
      svg.setAttribute("width", "9");
      svg.setAttribute("height", "9");
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("focusable", "false");
      const path = document.createElementNS(NS, "path");
      path.setAttribute("d", "M7 17 17 7M9 7h8v8");
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", "currentColor");
      path.setAttribute("stroke-width", "2.2");
      path.setAttribute("stroke-linecap", "round");
      path.setAttribute("stroke-linejoin", "round");
      svg.appendChild(path);
      link.appendChild(svg);
    }
    row.appendChild(link);
    return row;
  }
  function buildSpicyCredits(credits) {
    if (!credits || typeof credits !== "object") return null;
    const writers = Array.isArray(credits.writers) ? credits.writers.filter(Boolean) : [];
    const artist = typeof credits.artist === "string" ? credits.artist.trim() : "";
    const provider = typeof credits.provider === "string" ? credits.provider : "";
    const uploader = credits.uploader || null;
    const maker = credits.maker || null;
    const submitted = typeof credits.submitted === "string" ? credits.submitted : "";
    if (!writers.length && !artist && !provider && !uploader && !maker) return null;
    const footer = makeEl("div", "ym-sl-credits");
    if (credits.alignRight) footer.classList.add("align-right");
    const communityBanner = provider === "Aurora Community" || provider === "Unison";
    const addBrand = () => {
      if (!credits.providerIcon) return;
      const brand = document.createElement("img");
      brand.className = "ym-sl-provider-icon ym-sl-credit-brand";
      brand.alt = "";
      brand.src = credits.providerIcon;
      brand.loading = "lazy";
      brand.referrerPolicy = "no-referrer";
      brand.addEventListener("error", () => {
        try {
          brand.remove();
        } catch (e) {
        }
      });
      footer.appendChild(brand);
    };
    if (provider === "Unison") {
      footer.classList.add("ym-sl-credits--unison");
      if (!writers.length) footer.classList.add("ym-sl-credits--no-writers");
    } else if (provider === "Spicy Lyrics") {
      footer.classList.add("ym-sl-credits--spicy");
    } else if (provider === "Aurora Community") {
      footer.classList.add("ym-sl-credits--spicy", "ym-sl-credits--aurora");
    } else if (provider === "Apple Music") {
      footer.classList.add("ym-sl-credits--apple");
      addBrand();
    } else if (provider === "LRCLIB") {
      footer.classList.add("ym-sl-credits--apple", "ym-sl-credits--lrclib");
    }
    if (provider === "Spicy Lyrics" && credits.providerBanner) {
      const banner = String(credits.providerBanner).replace(/["\\\n\r]/g, (ch) => "\\" + ch);
      footer.style.setProperty("--ym-sl-spicy-banner-image", `url("${banner}")`);
    }
    if (artist) {
      const box = creditBox("ym-sl-credit-artist");
      box.appendChild(makeEl("div", "ym-sl-credits-label", "Artist"));
      box.appendChild(makeEl("div", "ym-sl-credits-names", artist));
      footer.appendChild(box);
    }
    if (writers.length) {
      const box = creditBox("ym-sl-credit-writers");
      box.appendChild(makeEl("div", "ym-sl-credits-label", "Written by"));
      box.appendChild(makeEl("div", "ym-sl-credits-names", writers.join(", ")));
      footer.appendChild(box);
    }
    if (provider) {
      const box = creditBox("ym-sl-credit-provider");
      const row = makeEl("div", "ym-sl-provider");
      row.appendChild(makeEl("span", "ym-sl-provider-label", "Provided by"));
      if (provider !== "Aurora Community" && credits.providerIcon) {
        const icon = document.createElement("img");
        icon.className = "ym-sl-provider-icon";
        icon.alt = "";
        icon.src = credits.providerIcon;
        icon.width = 17;
        icon.height = 17;
        icon.addEventListener("error", () => {
          try {
            icon.remove();
          } catch (e) {
          }
        });
        row.appendChild(icon);
      }
      let name;
      if (credits.providerUrl) {
        const link = document.createElement("a");
        link.className = "ym-sl-provider-name";
        link.href = credits.providerUrl;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = provider;
        name = link;
      } else {
        name = makeEl("span", "ym-sl-provider-name", provider);
      }
      row.appendChild(name);
      box.appendChild(row);
      if (submitted && (writers.length || communityBanner)) box.appendChild(makeEl("span", "ym-sl-provider-date", submitted));
      footer.appendChild(box);
      if (submitted && !writers.length && !communityBanner) {
        footer.appendChild(makeEl("span", "ym-sl-provider-date", submitted));
      }
    } else if (submitted) {
      footer.appendChild(makeEl("span", "ym-sl-provider-date", submitted));
    }
    const samePerson = uploader && maker && (uploader.id && maker.id ? uploader.id === maker.id : uploader.name === maker.name);
    if (uploader || maker) {
      const box = creditBox("ym-sl-credit-people");
      if (maker && !samePerson) box.appendChild(personRow("Made by", maker));
      const person = uploader || maker;
      if (person) {
        box.appendChild(personRow(uploader ? "Uploaded by" : "Made by", samePerson ? Object.assign({}, person, { url: person.url || maker && maker.url || "" }) : person));
      }
      footer.appendChild(box);
    }

    if (credits.request) {
      const button = makeEl("button", "ym-lr-button", credits.request.label);
      button.dataset.video = credits.request.video;
      button.style.cssText = "pointer-events:auto;cursor:pointer;border:0;padding:10px 16px;border-radius:22px;background:#ffffff24;color:#fff;font:700 14px Satoshi,system-ui,sans-serif";
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        window.parent.postMessage({ type: "aurora-spicy:request", video: credits.request.video }, HOST_ORIGIN);
      });
      footer.appendChild(button);
    }
    return footer;
  }
  function appendSpicyFooter(credits) {
    const scrollContainer = page.querySelector(".SpicyLyricsScrollContainer");
    if (!scrollContainer) return;
    const footer = buildSpicyCredits(credits);
    if (footer) scrollContainer.appendChild(footer);
    const tail = document.createElement("div");
    tail.className = "ym-spicy-tail";
    scrollContainer.appendChild(tail);
  }
  function tagTranslationKeys(lyrics) {
    const content = Array.isArray(lyrics && lyrics.Content) ? lyrics.Content : [];
    const lines = activeLines();
    if (!content.length || !lines.length) return;
    const setKey = (line, key) => {
      if (line && line.HTMLElement) line.HTMLElement.dataset.ymTransKey = key;
    };
    if (lyrics.Type === "Line") {
      const entries = lines.filter((line) => line && line.HTMLElement && !line.DotLine && !line.BGLine);
      content.forEach((line, index) => {
        const wanted = line.__ymIndex != null ? line.__ymIndex : index;
        const entry = entries.find((candidate) => candidate.__ymContentIndex === wanted) || entries[index];
        if (entry) setKey(entry, `${wanted}:-1`);
        (line && Array.isArray(line.__ymBackground) ? line.__ymBackground : []).forEach((bg, bgIndex) => {
          const bgWanted = bg.__ymBgIndex != null ? bg.__ymBgIndex : bgIndex;
          const bgEntry = lines.find(
            (candidate) => candidate && candidate.BGLine && candidate.__ymContentIndex === wanted && candidate.__ymBgIndex === bgWanted
          );
          if (bgEntry) setKey(bgEntry, `${wanted}:${bgWanted}`);
        });
      });
      return;
    }
    const used = /* @__PURE__ */ new Set();
    const findLine = (start, end, background) => {
      const startMs = Number(start) * 1e3;
      const endMs = Number(end) * 1e3;
      let fallback = null;
      for (const line of lines) {
        if (!line || !line.HTMLElement || used.has(line) || line.DotLine) continue;
        if (!!line.BGLine !== background) continue;
        if (Math.abs(Number(line.StartTime) - startMs) >= 3) continue;
        if (Math.abs(Number(line.EndTime) - endMs) < 3) return line;
        if (!fallback) fallback = line;
      }
      return fallback;
    };
    content.forEach((line, index) => {
      const lead = line && line.Lead;
      if (lead) {
        const match = findLine(lead.StartTime, lead.EndTime, false);
        if (match) {
          used.add(match);
          setKey(match, `${line.__ymIndex != null ? line.__ymIndex : index}:-1`);
        }
      }
      (line && Array.isArray(line.Background) ? line.Background : []).forEach((bg, bgIndex) => {
        if (!bg) return;
        const match = findLine(bg.StartTime, bg.EndTime, true);
        if (!match) return;
        used.add(match);
        setKey(match, `${line.__ymIndex != null ? line.__ymIndex : index}:${bg.__ymBgIndex != null ? bg.__ymBgIndex : bgIndex}`);
      });
    });
  }
  function applyTranslations(translations) {
    const map = translations && typeof translations === "object" ? translations : {};
    const lines = page.querySelectorAll(".line");
    lines.forEach((line) => {
      const key = line.dataset.ymTransKey;
      if (!key) return;
      const text = typeof map[key] === "string" ? map[key] : "";
      let node = line.querySelector(":scope > .translation");
      if (!text) {
        if (node) {
          node.textContent = "";
          node.classList.remove("ready");
        }
        return;
      }
      if (!node) {
        node = document.createElement("div");
        node.className = "translation";
        node.lang = "en";
        line.appendChild(node);
      }
      if (node.textContent !== text) node.textContent = text;
      node.classList.add("ready");
    });
    if (scroller) smoothMax = smoothMaxScroll();
  }
  function appendLineBackgrounds(lyrics) {
    if (!lyrics || lyrics.Type !== "Line" || !Array.isArray(lyrics.Content)) return;
    const lines = LyricsObject.Types.Line.Lines;
    if (!Array.isArray(lines) || !lines.length) return;
    const leadObjects = lines.filter((line) => line && !line.DotLine && !line.BGLine);
    const extrasByLead = /* @__PURE__ */ new Map();
    const domByLead = /* @__PURE__ */ new Map();
    const toMs = (value) => Math.round((Number(value) || 0) * 1e3);
    lyrics.Content.forEach((contentLine, index) => {
      const lead = leadObjects[index];
      if (!lead) return;
      lead.__ymContentIndex = index;
      const backgrounds = Array.isArray(contentLine && contentLine.__ymBackground) ? contentLine.__ymBackground : [];
      const extras = [];
      const doms = [];
      backgrounds.forEach((bg, bgIndex) => {
        if (!bg) return;
        const text = bg.Text != null ? String(bg.Text).trim() : "";
        if (!text) return;
        const element = document.createElement("div");
        element.className = "line bg-line";
        element.textContent = text;
        if (contentLine.OppositeAligned) element.classList.add("OppositeAligned");
        const start = toMs(bg.StartTime);
        const end = Math.max(start, toMs(bg.EndTime));
        extras.push({
          HTMLElement: element,
          StartTime: start,
          EndTime: end,
          TotalTime: end - start,
          BGLine: true,
          __ymContentIndex: index,
          __ymBgIndex: bgIndex
        });
        doms.push(element);
      });
      if (extras.length) {
        extrasByLead.set(lead, extras);
        domByLead.set(lead, doms);
      }
    });
    if (!extrasByLead.size) return;
    extrasByLead.forEach((extras, lead) => {
      let anchor = lead && lead.HTMLElement;
      const doms = domByLead.get(lead) || [];
      for (const element of doms) {
        if (!anchor || !anchor.parentNode) break;
        anchor.insertAdjacentElement("afterend", element);
        anchor = element;
      }
    });
    const rebuilt = [];
    for (const line of lines) {
      rebuilt.push(line);
      const extras = extrasByLead.get(line);
      if (!extras) continue;
      const leadIndex = rebuilt.length - 1;
      for (const extra of extras) {
        extra.LeadIndex = leadIndex;
        rebuilt.push(extra);
      }
    }
    lines.length = 0;
    for (const line of rebuilt) lines.push(line);
  }
  var loadIncomingLyrics = (lyrics, credits, translations) => {
    if (lyricsLoaded) return;
    if (!lyrics || !Array.isArray(lyrics.Content) || !lyrics.Content.length) return;
    try {
      lyricsType = lyrics.Type === "Line" ? "Line" : "Syllable";
      $currentLyricsType.set(lyricsType);
      if (lyricsType === "Line") {
        ApplyLineLyrics(lyrics, false);
        appendLineBackgrounds(lyrics);
      } else {
        ApplySyllableLyrics(lyrics, false);
      }
      const lineCount = activeLines().length;
      if (!lineCount) throw new Error("Renderer produced no lines");
      lyricsLoaded = true;
      tagTranslationKeys(lyrics);
      smoothLayer = page.querySelector(".VirtualLyricsContainer");
      appendSpicyFooter(credits);
      smoothMax = smoothMaxScroll();
      applyTranslations(translations);
      stopSmoothScroll();
      manualScrollActive = false;
      setJumpButtonVisible(false);
      lastActiveIndex = -2;
      lastScrollTargetIndex = -2;
      nextDepthBlurAt = -1;
      instantFollow = true;
      window.parent.postMessage({
        type: "aurora-spicy:ready",
        lines: lineCount
      }, "*");
    } catch (error) {
      window.parent.postMessage({
        type: "aurora-spicy:error",
        message: error instanceof Error ? error.message : String(error)
      }, "*");
    }
  };
  var HOST_ORIGIN = "https://music.youtube.com";
  // The same renderer is embedded by the site on its own origin; only the
  // extension's YouTube host and a same-origin parent may drive it.
  window.addEventListener("message", (event) => {
    if (event.source !== window.parent) return;
    if (event.origin && event.origin !== HOST_ORIGIN && event.origin !== window.location.origin) return;
    const data = event.data;
    if (!data || typeof data !== "object") return;
    if (data.type === "aurora-spicy:requested") {
      for (const button of page.querySelectorAll(".ym-lr-button")) {
        if (button.getAttribute("data-video") === data.video) button.textContent = data.label;
      }
      return;
    }
    if (data.type === "aurora-spicy:load") {
      applyHostSettings(data);
      loadIncomingLyrics(data.lyrics, data.credits, data.translations);
    } else if (data.type === "aurora-spicy:translations") {
      applyTranslations(data.translations);
    } else if (data.type === "aurora-spicy:settings") {
      applyHostSettings(data);
    } else if (data.type === "aurora-spicy:time") {
      applyHostSettings(data);
      const ms = Number(data.positionMs);
      if (!Number.isFinite(ms)) return;
      const next = Math.max(0, ms);
      if (!hasPlaybackPosition) {
        hasPlaybackPosition = true;
        instantFollow = true;
      } else if (Math.abs(next - position2) > 1e3) {
        seekFollow = true;
        manualScrollActive = false;
        setJumpButtonVisible(false);
      }
      position2 = next;
      // Background tabs suspend requestAnimationFrame, so apply the host clock
      // once here to keep the active line current while the tab is hidden.
      if (document.hidden) {
        setPlaybackPosition(next);
        LyricsInterval();
        followActiveLine();
      }
    } else if (data.type === "aurora-spicy:jumpToCurrent") {
      jumpToCurrent();
    }
  });
  function frame2(now) {
    setPlaybackPosition(position2);
    followActiveLine();
    stepSmoothScroll(now);
    requestAnimationFrame(frame2);
  }
  if (scroller) {
    new ResizeObserver(() => {
      if (!lyricsLoaded || manualScrollActive || instantFollow || lastScrollTargetIndex < 0) return;
      retargetSmoothScroll(lastScrollTargetIndex, !smoothActive);
    }).observe(scroller);
    scroller.addEventListener("wheel", noteManualScroll, { passive: true });
    scroller.addEventListener("touchstart", noteManualScroll, { passive: true });
    scroller.addEventListener("pointerdown", noteManualScroll);
    window.addEventListener("keydown", (event) => {
      if (event.key === " " || event.code === "Space") {
        if (event.shiftKey) {
          noteManualScroll(event);
          return;
        }
        event.preventDefault();
        if (!event.repeat) {
          window.parent.postMessage({ type: "aurora-spicy:togglePlay" }, "*");
        }
        return;
      }
      if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"].includes(event.key)) {
        noteManualScroll(event);
      }
    });
    scroller.addEventListener("click", (event) => {
      if (event.button !== 0) return;
      const target = event.target instanceof Element ? event.target : null;
      const lineEl = target ? target.closest(".line") : null;
      if (!lineEl) return;
      const line = activeLines().find(
        (entry) => entry && entry.HTMLElement === lineEl
      );
      if (!line || line.DotLine) return;
      const start = Number(line.StartTime);
      if (!Number.isFinite(start)) return;
      manualScrollActive = false;
      setJumpButtonVisible(false);
      const word = line.Syllables?.Lead?.find((w) => w.HTMLElement?.contains(target));
      window.parent.postMessage({
        type: "aurora-spicy:seek",
        wordMs: word?.StartTime, wordText: word?.HTMLElement?.textContent, background: !!word?.BGWord,
        positionMs: Math.max(0, start)
      }, "*");
    });
  }
  requestAnimationFrame(frame2);
})();
