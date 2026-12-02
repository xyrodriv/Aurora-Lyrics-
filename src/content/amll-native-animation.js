(() => {
  "use strict";

  // YouTube Music replaces animate() with a polyfill that samples each word on the main thread.
  const animate = Element.prototype.animate;
  if (typeof animate === "function") {
    globalThis[Symbol.for("aurora-lyrics.native-element-animate")] = animate;
  }
})();
