#!/usr/bin/env node
/**
 * Vendors Spicy Lyrics' official client SDK global build for the extension.
 *
 * The SDK licence permits bundling the unchanged sdk.global.js in a browser
 * extension, but not keeping it in a public source repository. This script is
 * therefore the only supported way to put the file in place; vendor/sdk.global.js
 * is gitignored and must be fetched before loading or packaging the extension.
 *
 *   node scripts/fetch-spicy-sdk.mjs
 */
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { SPICY_SDK_SHA256, SPICY_SDK_URL } from "./spicy-sdk-config.mjs";

const SDK_URL = SPICY_SDK_URL;
// Pin the reviewed build. A changed CDN response must be reviewed and the hash
// updated deliberately in spicy-sdk-config.mjs and in the notices.
const EXPECTED_SHA256 = SPICY_SDK_SHA256;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const vendorDir = path.join(root, "vendor");
const outputPath = path.join(vendorDir, "sdk.global.js");

function fail(message) {
  console.error(`fetch-spicy-sdk: ${message}`);
  process.exit(1);
}

let response;
try {
  response = await fetch(SDK_URL, {
    redirect: "follow",
    headers: { "user-agent": "Aurora-Lyrics-SDK-fetch" },
  });
} catch (error) {
  fail(`could not reach ${SDK_URL}: ${error && error.message ? error.message : error}`);
}

if (!response.ok) fail(`${SDK_URL} returned HTTP ${response.status}`);

const contentType = (response.headers.get("content-type") || "").toLowerCase();
if (contentType.includes("text/html")) fail(`refusing HTML content-type: ${contentType}`);

const body = Buffer.from(await response.arrayBuffer());
if (!body.length) fail("the SDK response was empty");

const text = body.toString("utf8");
const start = text.trimStart().slice(0, 120).toLowerCase();
if (start.startsWith("<!doctype") || start.startsWith("<html") || start.startsWith("<")) {
  fail("the SDK response looks like HTML, not the global JavaScript build");
}
if (/^\s*(?:import|export)\s/m.test(text) || /^\s*export\s*\{/m.test(text)) {
  fail("the SDK response looks like an ES module; expected the global build");
}
if (!text.includes("SpicyLyrics") || !text.includes("createClient")) {
  fail("the SDK response does not mention SpicyLyrics.createClient");
}

// Execute the build in a minimal classic-script context. This catches an HTML
// body, an ES module, or a build that no longer exposes the global API before
// the file can reach the extension package.
const sandbox = {};
let api;
try {
  const context = vm.createContext(sandbox, { name: "spicy-sdk" });
  new vm.Script(text, { filename: "sdk.global.js" }).runInContext(context, { timeout: 5000 });
  api = context.SpicyLyrics;
} catch (error) {
  fail(`the SDK did not execute as a classic script: ${error && error.message ? error.message : error}`);
}
if (!api || typeof api.createClient !== "function") {
  fail("the SDK executed but did not expose SpicyLyrics.createClient");
}

const sha256 = createHash("sha256").update(body).digest("hex");
if (sha256 !== EXPECTED_SHA256) {
  fail(`the SDK hash changed: expected ${EXPECTED_SHA256}, got ${sha256}. Review the new build before pinning it.`);
}
await mkdir(vendorDir, { recursive: true });
await writeFile(outputPath, body);
console.log(`Vendored ${SDK_URL}`);
console.log(`  ${path.relative(root, outputPath)} (${body.length} bytes)`);
console.log(`  sha256 ${sha256}`);
console.log("  SpicyLyrics.createClient export asserted");
