// @syllables-dev/numeric 0.2.0 (MIT). See numeric-text.LICENSE.txt.
var f;
var P = () => {
  if (f ??= document.createElement("canvas").getContext("2d") ?? undefined, !f)
    throw Error("numeric text needs a 2d canvas to measure glyphs");
  return f;
};
var V = (n) => {
  let o = document.createElement("span");
  return o.style.cssText = "display:inline-block;width:0;height:0", n.append(o), o;
};
var C = (n) => {
  let o = P(), r = n.map((t) => ({ glyph: t, probe: V(t) })), i = r.map(({ glyph: t, probe: s }) => ({ baseline: s.getBoundingClientRect().top - t.getBoundingClientRect().top, glyph: t }));
  for (let { probe: t } of r)
    t.remove();
  return i.map(({ baseline: t, glyph: s }) => {
    let { fontFamily: p, fontSize: a, fontStyle: c, fontWeight: l } = getComputedStyle(s);
    o.font = `${c} ${l} ${a} ${p}`;
    let m = o.measureText(s.textContent);
    return { centerX: (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2, centerY: t + (m.actualBoundingBoxDescent - m.actualBoundingBoxAscent) / 2, glyph: s, height: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent };
  });
};
var N = new Map;
var _ = ({ damping: n, mass: o, stiffness: r }, i) => {
  let t = Math.sqrt(r / o), s = n / (2 * Math.sqrt(r * o));
  if (s < 1) {
    let l = t * Math.sqrt(1 - s * s);
    return 1 - Math.exp(-s * t * i) * (Math.cos(l * i) + s * t / l * Math.sin(l * i));
  }
  if (s === 1)
    return 1 - Math.exp(-t * i) * (1 + t * i);
  let p = t * Math.sqrt(s * s - 1), a = -s * t - p, c = -s * t + p;
  return 1 + (c * Math.exp(a * i) - a * Math.exp(c * i)) / (a - c);
};
var B = (n) => {
  let o = `${n.stiffness}:${n.damping}:${n.mass}:${n.duration}`, r = N.get(o);
  if (r)
    return r;
  let i = Math.max(2, Math.ceil(n.duration * 60) + 1), t = Array.from({ length: i }, (p, a) => a === i - 1 ? "1" : String(Math.round(_(n, a / (i - 1) * n.duration) * 1e4) / 1e4)), s = { duration: Math.round(n.duration * 1000), easing: `linear(${t.join(", ")})` };
  return N.set(o, s), s;
};
var d = { blur: 0.25, offset: 0.59375, scale: 0.3984375, sequenceBegin: 0.15, sequenceLength: 0.85 };
var y = { damping: 37, duration: 0.5, mass: 1, stiffness: 344 };
var x = { damping: 34, duration: 0.8, mass: 2, stiffness: 470 };
var G = { damping: 8 * Math.PI, duration: 0.8, mass: 1, stiffness: 16 * Math.PI ** 2 };
var L = Math.max(y.duration, x.duration);
var j = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
var H = (n, o, metrics) => {
  let r = n.length < 2 ? 0 : Math.min(d.sequenceBegin, L * (1 / d.sequenceLength - 1) / (n.length - 1));
  const glyphs = metrics
    ? n.map((glyph) => ({ ...metrics.get(glyph.textContent), glyph }))
    : C(n.map((glyph) => ({ glyph, left: glyph.getBoundingClientRect().left })).toSorted((a, b) => o ? b.left - a.left : a.left - b.left).map(({ glyph }) => glyph));
  return glyphs.map((t, s) => ({ ...t, delay: L * s * r * 1000 }));
};
var D = (n, { countsDown: o, rtl: r, metrics }) => {
  let i = !j(), t = o ? -d.offset : d.offset, s = H(n.flatMap(({ entering: l }) => l ? [l] : []), r, metrics), p = H(n.flatMap(({ leaving: l }) => l ? [l] : []), r, metrics), a = (l, m, u, h = 0) => l.animate(m, { delay: h, fill: "both", ...i ? B(u) : { duration: 150, easing: "linear" } }), c = ({ centerX: l, centerY: m, delay: u, glyph: h, height: v }, g) => {
    let w = i ? { filter: `blur(${d.blur * v}px)`, opacity: 0, scale: d.scale } : { opacity: 0 }, T = i ? { filter: "blur(0px)", opacity: 1, scale: 1 } : { opacity: 1 }, E = { translate: `0 ${(g ? t : -t) * v}px` }, k = { translate: "0 0" };
    return h.style.transformOrigin = `${l}px ${m}px`, [a(h, g ? [w, T] : [T, w], y, u), ...i ? [a(h, g ? [E, k] : [k, E], x, u)] : []];
  };
  return [...n.filter(({ from, to }) => from !== to).map(({ from: l, slot: m, to: u }) => a(m, [{ width: `${l}px` }, { width: `${u}px` }], G)), ...s.flatMap((l) => c(l, true)), ...p.flatMap((l) => c(l, false))];
};
var b = ({ className: n, text: o }) => {
  let r = document.createElement("span");
  return r.className = n ?? "", r.style.gridArea = "1 / 1", r.textContent = o, r;
};
var S = (...n) => {
  let o = document.createElement("span");
  return o.style.cssText = "display:inline-grid;grid-template-columns:minmax(0,1fr);align-items:baseline;justify-items:center", o.append(...n), o;
};
var M = (n) => n?.getBoundingClientRect().width ?? 0;

const clockCharacters = "0123456789:";
const clockMeasurements = new Map();
globalThis.document?.fonts?.addEventListener("loadingdone", () => clockMeasurements.clear());

function measureClockGlyphs(element, style) {
  const key = [
    style.fontFamily, style.fontSize, style.fontWeight, style.fontStyle, style.fontStretch,
    style.lineHeight, style.fontVariantNumeric, style.fontFeatureSettings, style.fontVariationSettings,
    style.letterSpacing, style.wordSpacing, style.direction
  ].join("|");
  const cached = clockMeasurements.get(key);
  if (cached) return cached;

  const rack = document.createElement("span");
  rack.style.cssText = "position:absolute;left:0;top:0;display:inline-flex;visibility:hidden;pointer-events:none;white-space:pre";
  const glyphs = Array.from(clockCharacters, (text) => b({ text }));
  rack.append(...glyphs.map((glyph) => S(glyph)));
  element.append(rack);
  try {
    const metrics = new Map(C(glyphs).map(({ glyph, ...metrics }) => [
      glyph.textContent,
      { ...metrics, width: M(glyph) }
    ]));
    if ([...metrics.values()].some(({ width, height }) => width <= 0 || height <= 0)) return null;
    clockMeasurements.set(key, metrics);
    return metrics;
  } finally {
    rack.remove();
  }
}
var R = typeof Intl.Segmenter === "function" ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : undefined;
var q = (n) => R ? Array.from(R.segment(n), ({ segment: o }) => o) : [...n];
var F = (n, o) => {
  let r = [Array.from({ length: o.length + 1 }, (i, t) => t)];
  for (let [i, t] of n.entries()) {
    let s = r[i] ?? [], p = [i + 1];
    for (let [a, c] of o.entries())
      p.push(Math.min((s[a] ?? 0) + (t === c ? 0 : 1), (s[a + 1] ?? 0) + 1, (p[a] ?? 0) + 1));
    r.push(p);
  }
  return (i, t) => r[i]?.[t] ?? 0;
};
var I = (n, o) => {
  let r = F(n, o), i = [], t = n.length, s = o.length;
  while (t > 0 || s > 0) {
    let p = n[t - 1] === o[s - 1];
    if (t > 0 && s > 0 && r(t, s) === r(t - 1, s - 1) + (p ? 0 : 1))
      t -= 1, s -= 1, i.push({ kind: p ? "keep" : "replace", next: s, previous: t });
    else if (s > 0 && r(t, s) === r(t, s - 1) + 1)
      s -= 1, i.push({ kind: "insert", next: s });
    else
      t -= 1, i.push({ kind: "remove", previous: t });
  }
  return i.toReversed();
};
var W = "position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap";
var A = (n) => (typeof n === "string" ? [{ text: n }] : n).flatMap(({ className: o, text: r }) => q(r).map((i) => ({ className: o, text: i })));
var O = (n) => typeof n === "string" ? n : n.map(({ text: o }) => o).join("");
var X = (n, o) => n.length === o.length && o.every(({ className: r, text: i }, t) => n[t]?.text === i && n[t]?.className === r);

class e {
  glyphs = document.createElement("span");
  label = document.createElement("span");
  animations = [];
  cleanup;
  countsDown;
  generation = 0;
  slots;
  clock;
  constructor(n, o, { countsDown: r = false, clock = false } = {}) {
    this.clock = clock;
    this.countsDown = r, this.label.style.cssText = W, this.label.textContent = O(o), this.glyphs.ariaHidden = "true", this.glyphs.style.whiteSpace = "pre", this.slots = A(o).map((i) => {
      let t = b(i);
      return { ...i, glyph: t, slot: S(t) };
    }), this.glyphs.append(...this.slots.map(({ slot: i }) => i)), n.replaceChildren(this.label, this.glyphs);
  }
  update(n, { countsDown: o } = {}) {
    this.countsDown = o ?? this.countsDown;
    let r = A(n);
    if (X(this.slots, r))
      return;
    const style = getComputedStyle(this.glyphs);
    const rtl = style.direction === "rtl";
    // The clock uses the same eleven glyphs on every update. Reuse their
    // measurements instead of forcing layout between glyph mutations.
    const metrics = this.clock && /^[0-9:]+$/.test(O(n)) && this.slots.every(({ text }) => clockCharacters.includes(text))
      ? measureClockGlyphs(this.glyphs, style) : null;
    this.settle(), this.label.textContent = O(n);
    let i = this.rebuild(I(this.slots.map(({ text: t }) => t), r.map(({ text: t }) => t)), r, metrics);
    this.animations = D(i, { countsDown: this.countsDown, rtl, metrics }), this.cleanup = () => {
      for (let { entering: t, leaving: s, slot: p } of i)
        if (s?.remove(), !t)
          p.remove();
    }, this.settleWhenFinished();
  }
  destroy() {
    this.settle(), this.generation += 1;
  }
  rebuild(n, o, metrics) {
    let r = this.slots, i = r.map(({ slot, text }) => metrics?.get(text)?.width ?? M(slot)), t = [], s = [], p = [];
    for (let a of n) {
      let c = a.kind === "insert" ? undefined : r[a.previous], l = a.kind === "remove" ? undefined : o[a.next];
      if (a.kind === "keep" && c && l) {
        c.glyph.className = l.className ?? "", s.push({ ...c, className: l.className }), p.push(c.slot);
        continue;
      }
      let m = l && b(l), u = c?.slot ?? S();
      if (m && l)
        u.append(m), s.push({ ...l, glyph: m, slot: u });
      t.push({ entering: m, from: a.kind === "insert" ? 0 : i[a.previous] ?? 0, leaving: c?.glyph, slot: u, to: 0 }), p.push(u);
    }
    return this.glyphs.replaceChildren(...p), this.slots = s, t.map((a) => ({ ...a, to: metrics?.get(a.entering?.textContent)?.width ?? M(a.entering) }));
  }
  async settleWhenFinished() {
    this.generation += 1;
    let { animations: n, generation: o } = this;
    try {
      await Promise.all(n.map(({ finished: r }) => r));
    } catch {
      return;
    }
    if (o === this.generation)
      this.settle();
  }
  settle() {
    let { animations: n, cleanup: o } = this;
    this.animations = [], this.cleanup = undefined;
    for (let r of n)
      r.cancel();
    o?.();
  }
}
export {
  e as NumericText
};
