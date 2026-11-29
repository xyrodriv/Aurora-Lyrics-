import { cp, mkdir, readFile, realpath, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repo = await realpath(fileURLToPath(new URL("../", import.meta.url)));
const build = path.join(repo, "build");
const stage = path.join(build, "firefox-android");
const manifest = JSON.parse(await readFile(path.join(repo, "manifest.json"), "utf8"));

manifest.name = "Aurora Lyrics for Android";
manifest.action.default_title = manifest.name;
manifest.background = { scripts: [manifest.background.service_worker] };
manifest.browser_specific_settings = {
  gecko: { id: "aurora-lyrics-android@aurora-lyrics.com" },
  gecko_android: {},
};

// Copy the browser runtime from the same source as the Chrome extension.
const runtime = [
  "LICENSE",
  "changelog.json",
  "assets",
  "icons",
  "src/background",
  "src/content",
  "src/extensions",
  "src/popup",
  "src/spicy-lyrics-renderer/renderer.html",
  "src/spicy-lyrics-renderer/spicy-lyrics-renderer.js",
  "src/spicy-lyrics-renderer/spicy-lyrics-renderer.css",
  "src/spicy-lyrics-renderer/fonts",
];

await mkdir(build, { recursive: true });
if (await realpath(build) !== build) throw new Error("Build directory resolves outside the checkout");
const existing = await realpath(stage).catch((error) => {
  if (error.code !== "ENOENT") throw error;
  return stage;
});
if (existing !== stage) throw new Error("Firefox staging directory resolves to a different location");
await rm(stage, { recursive: true, force: true });
await mkdir(stage);
for (const entry of runtime) {
  await cp(path.join(repo, entry), path.join(stage, entry), {
    recursive: true,
    filter: (source) => !/\.(?:map|jsfrag|log)$/i.test(source),
  });
}
await writeFile(path.join(stage, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log(`Staged Firefox Android development build in ${path.relative(repo, stage)}`);
