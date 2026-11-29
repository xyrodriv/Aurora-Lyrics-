#!/usr/bin/env node
/**
 * Shoots a mockup page frame by frame and encodes it.
 *
 * The page exposes window.__mock.render(t) plus ?render=1, so every frame is an
 * exact state of the timeline instead of a screen recording racing the clock.
 * That is what makes a 24 fps clip come out evenly paced and reproducible.
 *
 *   node render.mjs                      # aurora-lyrics, 5s at 24fps, 1920x1080
 *   node render.mjs --page aurora-lyrics/index.html --duration 5 --fps 24
 *   node render.mjs --dpr 2              # oversized stills for store art
 *   node render.mjs --at 2.4             # choose the poster frame
 */
import { createServer } from "node:http";
import { readFile, writeFile, mkdir, rm, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import os from "node:os";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");

const args = process.argv.slice(2);
const value = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};

const page = value("page", "aurora-lyrics/index.html");
const out = path.resolve(here, value("out", "out/aurora-lyrics-word-sync.mp4"));
const poster = path.resolve(here, value("poster", "out/aurora-lyrics-word-sync-poster.png"));
const fps = Number(value("fps", 24));
const duration = Number(value("duration", 5));
const width = Number(value("width", 1920));
const height = Number(value("height", 1080));
const dpr = Number(value("dpr", 1));
const posterAt = Number(value("at", 1.9));
const keepFrames = args.includes("--keep-frames");
const frameCount = Math.round(fps * duration);
const framesDir = path.join(here, ".frames");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".ttml": "application/xml; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".mp4": "video/mp4",
};

function serve() {
  return new Promise((resolve) => {
    const server = createServer(async (request, response) => {
      const url = new URL(request.url, "http://localhost");
      const target = path.resolve(root, "." + decodeURIComponent(url.pathname));
      if (!target.startsWith(root)) {
        response.writeHead(403).end();
        return;
      }
      try {
        const body = await readFile(target);
        response.writeHead(200, {
          "content-type": MIME[path.extname(target).toLowerCase()] || "application/octet-stream",
          "cache-control": "no-store",
        });
        response.end(body);
      } catch {
        response.writeHead(404).end();
      }
    });
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Google/Chrome/Application/chrome.exe"),
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean);
  const found = candidates.find((candidate) => existsSync(candidate));
  if (!found) {
    throw new Error("Chrome not found. Set CHROME_PATH to a Chrome or Chromium binary.");
  }
  return found;
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitJson(url) {
  for (let attempt = 0; attempt < 120; attempt++) {
    try {
      const response = await fetch(url);
      if (response.ok) return await response.json();
    } catch {}
    await delay(100);
  }
  throw new Error(`DevTools did not answer at ${url}`);
}

function connect(wsUrl) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(wsUrl);
    const pending = new Map();
    let id = 0;

    const send = (method, params = {}) => {
      const messageId = ++id;
      socket.send(JSON.stringify({ id: messageId, method, params }));
      return new Promise((res, rej) => {
        pending.set(messageId, { res, rej });
        setTimeout(() => {
          if (pending.delete(messageId)) rej(new Error(`${method} timed out`));
        }, 60000);
      });
    };

    socket.addEventListener("open", () => resolve({ send, close: () => socket.close() }));
    socket.addEventListener("error", () => reject(new Error("DevTools socket failed")));
    socket.addEventListener("message", (event) => {
      const message = JSON.parse(event.data);
      const entry = message.id && pending.get(message.id);
      if (!entry) return;
      pending.delete(message.id);
      if (message.error) entry.rej(new Error(`${message.error.message}`));
      else entry.res(message.result);
    });
  });
}

async function evaluate(session, expression) {
  const result = await session.send("Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.exception?.description || "Page script threw");
  }
  return result.result.value;
}

async function waitForReady(session) {
  for (let attempt = 0; attempt < 300; attempt++) {
    const ready = await evaluate(session, "!!window.__mockReady");
    if (ready) return;
    await delay(100);
  }
  const logs = await evaluate(session, "document.body.innerText.slice(0, 400)").catch(() => "");
  throw new Error(`Mockup never became ready. Page text: ${logs}`);
}

function run(command, commandArgs) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, commandArgs, { stdio: ["ignore", "inherit", "inherit"] });
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} exited ${code}`));
    });
  });
}

const server = await serve();
const port = server.address().port;
const profile = path.join(os.tmpdir(), `aurora-mock-${process.pid}`);
const chrome = findChrome();
const debugPort = 9200 + Math.floor(Math.random() * 600);

await mkdir(framesDir, { recursive: true });
await rm(framesDir, { recursive: true, force: true });
await mkdir(framesDir, { recursive: true });
await mkdir(path.dirname(out), { recursive: true });

const browser = spawn(
  chrome,
  [
    "--headless=new",
    `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${profile}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--hide-scrollbars",
    "--force-color-profile=srgb",
    "--disable-lcd-text",
    "--enable-unsafe-swiftshader",
    "--window-size=1920,1080",
    "about:blank",
  ],
  { stdio: "ignore" }
);

let session;
try {
  const targets = await waitJson(`http://127.0.0.1:${debugPort}/json/list`);
  const pageTarget = targets.find((target) => target.type === "page");
  if (!pageTarget) throw new Error("Chrome exposed no page target");
  session = await connect(pageTarget.webSocketDebuggerUrl);

  await session.send("Page.enable");
  await session.send("Runtime.enable");
  await session.send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: dpr,
    mobile: false,
    screenWidth: width,
    screenHeight: height,
  });

  const url = `http://127.0.0.1:${port}/mockups/${page}${page.includes("?") ? "&" : "?"}render=1`;
  await session.send("Page.navigate", { url });
  await waitForReady(session);

  console.log(`Shooting ${frameCount} frames at ${width * dpr}x${height * dpr}…`);
  const step = 1 / fps;
  for (let index = 0; index < frameCount; index++) {
    const t = index * step;
    await evaluate(session, `window.__mock.render(${t.toFixed(6)})`);
    const shot = await session.send("Page.captureScreenshot", {
      format: "png",
      fromSurface: true,
      captureBeyondViewport: false,
    });
    const name = `frame-${String(index).padStart(4, "0")}.png`;
    await writeFile(path.join(framesDir, name), Buffer.from(shot.data, "base64"));
    if (index % 24 === 0) process.stdout.write(`  ${index}/${frameCount}\r`);
  }
  process.stdout.write(`  ${frameCount}/${frameCount}\n`);

  await run("ffmpeg", [
    "-y",
    "-loglevel", "error",
    "-framerate", String(fps),
    "-i", path.join(framesDir, "frame-%04d.png"),
    "-c:v", "libx264",
    "-preset", "slow",
    "-crf", "16",
    "-pix_fmt", "yuv420p",
    "-movflags", "+faststart",
    out,
  ]);

  // The poster comes from the same frames, so it matches the video's grading.
  const posterIndex = Math.min(frameCount - 1, Math.max(0, Math.round(posterAt * fps)));
  await mkdir(path.dirname(poster), { recursive: true });
  await writeFile(
    poster,
    await readFile(path.join(framesDir, `frame-${String(posterIndex).padStart(4, "0")}.png`))
  );

  const info = await stat(out);
  console.log(`\n${path.relative(root, out)} — ${duration}s @ ${fps}fps, ${(info.size / 1024 / 1024).toFixed(1)} MB`);
  console.log(`${path.relative(root, poster)} — poster frame at ${(posterIndex / fps).toFixed(2)}s`);
} finally {
  session?.close();
  await new Promise((resolve) => {
    browser.on("exit", resolve);
    if (process.platform === "win32") {
      spawnSync("taskkill", ["/pid", String(browser.pid), "/T", "/F"], { stdio: "ignore" });
    } else {
      browser.kill("SIGKILL");
    }
    setTimeout(resolve, 4000);
  });
  server.close();
  if (!keepFrames) await rm(framesDir, { recursive: true, force: true });
  await rm(profile, { recursive: true, force: true }).catch(() => {});
}
