import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourceDir = path.join(projectRoot, "src", "aurora-lyrics");
const outputPath = path.join(projectRoot, "src", "extensions", "aurora-lyrics.js");

// Ordered pieces of one IIFE. Keep a single scope and script URL at runtime.
const parts = [
  "01-bootstrap.jsfrag",
  "02-ttml.jsfrag",
  "03-animation-primitives.jsfrag",
  "04-state-settings.jsfrag",
  "05-styles.jsfrag",
  "06-panel-ui.jsfrag",
  "07-fullscreen-layout.jsfrag",
  "08-fullscreen-controls.jsfrag",
  "09-fullscreen-media.jsfrag",
  "10-fullscreen-entry.jsfrag",
  "11-fullscreen-next-up.jsfrag",
  "12-track-offset-sync.jsfrag",
  "29-lyric-requests.jsfrag",
  "13-loading-scroll.jsfrag",
  "14-lyrics-sources.jsfrag",
  "28-spicy-sdk.jsfrag",
  "15-prefetch-search.jsfrag",
  "16-lyric-dom.jsfrag",
  "17-lyric-events.jsfrag",
  "18-animation.jsfrag",
  "19-animation-modes.jsfrag",
  "20-lifecycle.jsfrag",
  // AMLL (real Apple-Music-style engine) lives INSIDE the shared IIFE so its
  // functions can see panelEl / getOffsetForPosition. It must come before
  // 21-boot.jsfrag, which closes the IIFE with })(); — otherwise every amll*
  // function ends up at module scope and throws ReferenceError on panelEl.
  "22-amll-integration.jsfrag",
  // On-device translation reads the AMLL player when patching a line that was
  // already laid out, so it follows 22. It must also precede the boot fragment.
  "23-auto-translate.jsfrag",
  // Better Lyrics (Braccato) is the third renderer. It follows translation so
  // the adapter can read the translation plan at build time.
  "24-braccato-renderer.jsfrag",
  "25-editor-preview.jsfrag",
  // The real Spicy renderer host also has to be inside the shared IIFE so it can
  // read rendererOwner and the offset-adjusted playhead.
  "26-spicy-live.jsfrag",
  // Pure ALF (.alrc) codec: import parsing and end resolution (read-only).
  "27-alf.jsfrag",
  "21-boot.jsfrag",
];

const check = process.argv.includes("--check");
if (process.argv.length > 3 || (process.argv.length === 3 && !check)) {
  console.error("Usage: node scripts/build-aurora-lyrics.mjs [--check]");
  process.exit(2);
}

// GUARD: 05-styles is ONE template literal, so a stray backtick anywhere in it
// (a comment quoting a class name, a CSS value) closes the literal early and
// reopens it later. The result is still valid JavaScript, so `node --check`
// passes and the bundle builds — the CSS is just silently truncated. This is
// house rule #1 in DEVELOPERS/IDEAS.txt; enforce it here instead of relying on
// remembering to scan.
{
  const cssPath = path.join(sourceDir, "05-styles.jsfrag");
  const cssText = await readFile(cssPath, "utf8");
  const ticks = (cssText.match(/`/g) || []).length;
  if (ticks !== 2) {
    console.error(
      `05-styles.jsfrag must contain exactly 2 backticks (the template delimiters), found ${ticks}.` +
      "\nA stray backtick silently truncates the stylesheet — remove it (use quotes in CSS comments)."
    );
    process.exit(1);
  }
}

const source = Buffer.concat(await Promise.all(
  parts.map(async (part) => {
    const file = path.join(sourceDir, part);
    if (part !== "05-styles.jsfrag") return readFile(file);
    // The host and Spicy iframe share the Crimson banner. Escape literal CSS
    // before inserting it into the host's template string.
    const marker = "/* @aurora-credits */";
    const host = await readFile(file, "utf8");
    const banner = await readFile(path.join(sourceDir, "credits-aurora.css"), "utf8");
    if (!host.includes(marker)) throw new Error("Missing Aurora credits style marker");
    const escaped = banner.replace(/[\\`$]/g, (ch) => "\\" + ch);
    return Buffer.from(host.replace(marker, () => escaped));
  })
));

// GUARD: the bundle is injected as a CLASSIC <script> (no type="module"), so a
// static `import`/`export` anywhere makes the browser throw
//   SyntaxError: Cannot use import statement outside a module
// and the ENTIRE bundle fails to parse — no panel, no lyrics, nothing.
// `node --check` does NOT catch this (Node 22 auto-detects ESM and is lenient),
// which is exactly how `typeof import` shipped once: `import` is an always
// reserved word, so `typeof import` parses as the start of an import
// declaration. Compile with vm.Script instead — that is classic-script
// semantics, the same grammar Chrome uses.
{
  const vm = await import("node:vm");
  try {
    new vm.Script(source.toString("utf8"), { filename: "aurora-lyrics.js" });
  } catch (error) {
    console.error(
      "aurora-lyrics.js does not parse as a classic script:\n  " + error.message +
      "\nThe bundle is injected as a classic <script>, so it must contain no static" +
      "\nimport/export statements. (Common cause: `typeof import`, which is a syntax" +
      "\nerror — `import` is always reserved.) Only dynamic import(...) is allowed."
    );
    process.exit(1);
  }
}

// The guards below scan source text, so a comment (or a string) that merely
// mentions amllFoo() must not count as a call, and a member assignment
// (obj.amllFoo = ...) must count as a definition. Strip comments first, string
// aware so a // inside a quoted URL is not mistaken for one. Template literals
// are skipped whole: their text is not executed, and a ${...} expression is not
// scanned today (no fragment calls a helper from one).
function stripComments(text) {
  let out = "";
  let quote = "";
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (quote) {
      out += ch;
      if (ch === "\\") { out += next ?? ""; i++; continue; }
      if (ch === quote) quote = "";
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") { quote = ch; out += ch; continue; }
    if (ch === "/" && next === "*") {
      const end = text.indexOf("*/", i + 2);
      i = end === -1 ? text.length : end + 1;
      out += " ";
      continue;
    }
    if (ch === "/" && next === "/") {
      const end = text.indexOf("\n", i + 2);
      i = end === -1 ? text.length : end - 1;
      continue;
    }
    out += ch;
  }
  return out;
}

// GUARD: every amll* symbol a fragment CALLS must also be DEFINED somewhere in
// the bundle. A scripted edit that removes a block can take a function with it
// while leaving the bundle perfectly parseable - that is exactly how
// amllStartOwnLoop() vanished in 0.6.0 and shipped as
//   ReferenceError: amllStartOwnLoop is not defined
// which silently disabled the whole AMLL path. vm.Script cannot catch this.
{
  const text = stripComments(source.toString("utf8"));
  const called = new Set();
  for (const m of text.matchAll(/\b(amll[A-Za-z0-9_]*)\s*\(/g)) called.add(m[1]);
  const defined = new Set();
  for (const m of text.matchAll(/\bfunction\s+(amll[A-Za-z0-9_]*)\s*\(/g)) defined.add(m[1]);
  for (const m of text.matchAll(/\b(?:let|const|var)\s+(amll[A-Za-z0-9_]*)\s*=/g)) defined.add(m[1]);
  for (const m of text.matchAll(/\.\s*(amll[A-Za-z0-9_]*)\s*=/g)) defined.add(m[1]);
  const missing = [...called].filter((name) => !defined.has(name)).sort();
  if (missing.length) {
    console.error(
      "aurora-lyrics.js references undefined amll* symbols: " + missing.join(", ") +
      "\nA fragment calls these but nothing in the bundle defines them." +
      "\nThis is almost always a deleted block - check for a function that was" +
      "\nremoved while its call sites survived."
    );
    process.exit(1);
  }
}

// Same guard for the third renderer: a deleted braccato* helper would leave a
// perfectly parseable bundle that throws only when the user selects Better
// Lyrics.
{
  const text = stripComments(source.toString("utf8"));
  const called = new Set();
  for (const m of text.matchAll(/\b(braccato[A-Za-z0-9_]*)\s*\(/g)) called.add(m[1]);
  const defined = new Set();
  for (const m of text.matchAll(/\bfunction\s+(braccato[A-Za-z0-9_]*)\s*\(/g)) defined.add(m[1]);
  for (const m of text.matchAll(/\b(?:let|const|var)\s+(braccato[A-Za-z0-9_]*)\s*=/g)) defined.add(m[1]);
  for (const m of text.matchAll(/\.\s*(braccato[A-Za-z0-9_]*)\s*=/g)) defined.add(m[1]);
  const missing = [...called].filter((name) => !defined.has(name)).sort();
  if (missing.length) {
    console.error(
      "aurora-lyrics.js references undefined braccato* symbols: " + missing.join(", ") +
      "\nA fragment calls these but nothing in the bundle defines them."
    );
    process.exit(1);
  }
}

if (check) {
  let output;
  try {
    output = await readFile(outputPath);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  if (!output || !source.equals(output)) {
    console.error("aurora-lyrics.js is out of date; run node scripts/build-aurora-lyrics.mjs");
    process.exit(1);
  }
  console.log("aurora-lyrics.js matches its source fragments");
} else {
  await writeFile(outputPath, source);
  console.log(`Built aurora-lyrics.js from ${parts.length} source fragments`);
}
