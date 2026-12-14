// Run with playwright-core and a local Chromium build. Uses a temporary browser profile and fixture, no live playback.
const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  path = require("node:path");
const root = path.resolve(__dirname, "..");
(async () => {
  const ctx = await chromium.launchPersistentContext("", {
    executablePath: process.env.CHROMIUM_PATH || chromium.executablePath(),
    headless: true,
    args: ["--disable-extensions-except=" + root, "--load-extension=" + root, "--mute-audio"],
    viewport: { width: 1440, height: 960 },
    reducedMotion: "reduce",
  });
  try {
    ctx.setDefaultTimeout(8000);
    const errors = [];
    ctx.on("page", (page) => page.on("pageerror", (error) => errors.push(error.message)));
    const worker = ctx.serviceWorkers()[0] || (await ctx.waitForEvent("serviceworker"));
    const base = worker.url().split("/src/")[0];
    const popup = await ctx.newPage();
    await popup.setViewportSize({ width: 400, height: 600 });
    await popup.goto(base + "/src/popup/popup.html");
    await popup.waitForTimeout(750);
    const next = ctx.waitForEvent("page");
    await popup.click("#mkOff a");
    const p = await next;
    await p.waitForSelector("article");
    const defaults = await p.evaluate(async () => {
      const { ytmod_registry } = await chrome.storage.local.get("ytmod_registry");
      return {
        enabled: Object.keys(ytmod_registry).filter(id => ytmod_registry[id].enabled).sort(),
        fade: mkValuesFor(byId("ytmod-spicy-lyrics")).fadePreviousLines,
        blur: mkValuesFor(byId("ytmod-dynamic")).blurPasses,
      };
    });
    assert.deepEqual(defaults, {
      enabled: ["ytmod-animated-art", "ytmod-dynamic", "ytmod-spicy-lyrics"],
      fade: false,
      blur: 8,
    });
    assert.equal(await p.locator("#intro").count(), 0);
    assert(
      await p.evaluate(() => getComputedStyle(document.querySelector("h1")).fontFamily.includes("Satoshi")),
    );
    assert.equal(await p.locator(".paper").count(), 1);
    const checkCenter = () =>
      p.evaluate(() => {
        const center = (el) => {
          const r = el.getBoundingClientRect();
          return r.left + r.width / 2;
        };
        return (
          Math.abs(
            center(document.querySelector(".tall")) -
              center(document.querySelector(".tall svg:nth-of-type(2)")),
          ) < 1
        );
      });
    const checkOrder = async () =>
      assert.deepEqual(
        await p
          .locator("#view article")
          .evaluateAll((cards) => cards.slice(0, 2).map((el) => el.dataset.card)),
        ["ytmod-spicy-lyrics", "ytmod-dynamic"],
      );
    await checkOrder();
    assert(await checkCenter());
    await p.click("[data-layout=list]");
    await p.waitForSelector(".list-view");
    await checkOrder();
    assert(await checkCenter());
    await p.click("[data-layout=market]");
    await p.waitForSelector(".market-view");
    await p.emulateMedia({ reducedMotion: "no-preference" });
    for (const name of ["synced", "drawer", "swirl", "snowfall", "after-hours", "kw-paper", "kw-npv"]) {
      const cover = p.locator('video[src*="' + name + '"]');
      await cover.scrollIntoViewIfNeeded();
      await p.waitForFunction(
        (name) => document.querySelector('video[src*="' + name + '"]').currentTime > 0.1,
        name,
      );
    }
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.waitForFunction(() => [...document.querySelectorAll("video")].every((v) => v.paused));
    await p.evaluate(() => scrollTo(0, 0));
    await p.evaluate(() =>
      chrome.storage.local.set({
        ytmod_defaults_seeded: true,
        ytmod_animated_art_seeded: true,
        ytmod_registry: { "ytmod-spicy-lyrics": { enabled: false } },
      }),
    );
    await ctx.route("https://music.youtube.com/**", (r) =>
      r.fulfill({
        contentType: "text/html",
        body: '<!doctype html><html><body><ytmusic-app><ytmusic-player-bar><span class="title">Test</span></ytmusic-player-bar></ytmusic-app></body></html>',
      }),
    );
    const t = await ctx.newPage();
    await t.goto("https://music.youtube.com/");
    await t.waitForFunction(() => !!window.YTMod);
    assert.equal(await p.locator("#view > .filters:first-child").count(), 1);
    await p.click("[data-card=ytmod-spicy-lyrics] a");
    await p.waitForSelector(".mk-settings");
    assert.equal(await p.locator(".sample").count(), 0);
    const timing = p.locator("[data-setting=globalOffsetMs] input");
    assert.equal(await timing.count(), 0);
    await t.evaluate(() => {
      window.addEventListener("message", ({data}) => {
        if (data?.type === "ytmod-settings" && data.id === "ytmod-spicy-lyrics" && data.settings.globalOffsetMs != null)
          window.timingSetting = data.settings.globalOffsetMs;
      });
    });
    // Exercise the isolated content script with trusted gestures on the Options controls.
    await t.evaluate(() => {
      const row = document.createElement("div");
      row.className = "ym-sl-global-timing";
      row.innerHTML = '<input class="ym-sl-global-range" type="range" min="-2000" max="2000" step="10" value="0"><button class="ym-sl-global-reset">Reset</button>';
      document.body.append(row);
    });
    await t.locator(".ym-sl-global-range").press("ArrowLeft");
    await t.waitForFunction(() => window.timingSetting === -10);
    await t.locator(".ym-sl-global-reset").press("Enter");
    await t.waitForFunction(() => window.timingSetting === 0);
    await t.locator(".ym-sl-global-timing").evaluate(el => el.remove());
    await p
      .locator('input[accept*=".ttf"]')
      .setInputFiles(path.join(root, "src/extensions/fonts/LyricsBold.woff2"));
    await p.waitForFunction(
      async () =>
        (await chrome.storage.local.get("ytmod_settings")).ytmod_settings?.["ytmod-spicy-lyrics"]
          ?.customFont?.length > 65536,
    );
    await p.click("[data-setting=wordRenderer] .choice");
    await p.getByRole("option", { name: /Better Lyrics/i }).click();
    await p.waitForSelector("[data-setting=braccatoLetterWave]");
    await p.waitForFunction(
      async () =>
        (await chrome.storage.local.get("ytmod_settings")).ytmod_settings?.["ytmod-spicy-lyrics"]
          ?.wordRenderer === "braccato",
    );
    await p.click(".mk-reset");
    await p.waitForFunction(
      async () =>
        !(await chrome.storage.local.get("ytmod_settings")).ytmod_settings?.["ytmod-spicy-lyrics"]
          ?.customFont,
    );
    await popup.click("#embedSwitch");
    await popup.waitForFunction(() => document.querySelector("#pages").clientHeight >= 420);
    await popup.locator('[aria-label="Open Aurora Lyrics details"]').click();
    await popup.waitForSelector(".mk-settings");
    assert.equal(await popup.locator("[data-setting=globalOffsetMs] input").count(), 0);
    await p.click("#back");
    await p.click("[data-filter=Appearance]");
    assert.equal(await p.locator("article").count(), 7);
    assert.equal(await p.locator('input[type=search],.fav,a[href="#heart"]').count(), 0);
    await p.click("[data-card=ytmod-winter] .install");
    await p.waitForSelector("[data-card=ytmod-winter]>.switch");
    await p.click("[data-card=ytmod-winter] a");
    await p.waitForSelector(".winter-scene .mk-settings");
    assert.equal(await p.locator(".addon-version").count(), 0);
    await p.click("[data-setting=lights] .choice");
    await p.getByRole("option", { name: "Frost", exact: true }).click();
    await p.waitForSelector('#garland[data-lights="frost"]');
    await p.click("#back");
    await p.waitForSelector(".collection");
    assert.equal(await p.locator(".winter-scene").count(), 0);
    await p.click('nav a[href="#installed"]');
    await p.waitForSelector('nav a[href="#installed"][aria-current=page]');
    await p.waitForSelector("[data-card=ytmod-winter]");
    assert.equal(await p.locator("h1").textContent(), "Installed");
    await p.reload();
    await p.waitForSelector("article>.switch");
    await p.setViewportSize({ width: 390, height: 844 });
    assert(await p.evaluate(() => document.documentElement.scrollWidth === innerWidth));
    await p.click('a[href="#settings"]');
    await p.waitForSelector("#market-motion", { state: "attached" });
    assert.equal(await p.locator("#view a[href]").count(), 0);
    await p.click("#market-motion + .choice");
    await p.getByRole("option", { name: "Full motion" }).click();
    assert(await p.evaluate(() => !document.documentElement.classList.contains("still")));
    await p.click("[data-pref=noChips]");
    await t.waitForSelector("html.ym-yt-nochips", { state: "attached" });
    await p.click('nav a[href="#updates"]');
    await p.waitForSelector(".timeline details");

    const settled = () =>
      p.waitForFunction(() => {
        const main = document.querySelector("main");
        return !main.inert && !main.getAnimations().length && getComputedStyle(main).opacity === "1";
      });
    await settled();
    await p.evaluate(() => {
      for (const id of ["installed", "market", "installed"])
        document.querySelector('nav a[href="#' + id + '"]').click();
    });
    await p.waitForSelector('nav a[aria-current="page"][href="#installed"]');
    await settled();
    await p.click('nav a[href="#diagnostics"]');
    await p.waitForSelector(".checks");
    await p.click('nav a[href="#market"]');
    await p.waitForSelector(".collection");
    assert(await p.evaluate(() => document.documentElement.scrollWidth === innerWidth));

    await settled();
    assert.equal(await p.evaluate(() => getComputedStyle(document.documentElement).scrollbarWidth), "none");

    // Inspect both phases as they start, even on slow software renderers.
    await p.evaluate(() => {
      const main = document.querySelector("main");
      window.fades = [];
      const observer = new MutationObserver(() => {
        for (const animation of main.getAnimations()) {
          window.fades.push(
            animation.effect.getKeyframes().map((frame) => [Number(frame.opacity), frame.filter]),
          );
        }
        if (!main.inert) observer.disconnect();
      });
      observer.observe(main, { attributes: true, attributeFilter: ["inert"] });
    });
    await p.click("[data-card=ytmod-spicy-lyrics] a");
    await p.waitForSelector(".mk-settings");
    const fades = await p.evaluate(() => window.fades);
    assert.deepEqual(
      fades.map((frames) => frames.map(([opacity]) => opacity)),
      [
        [1, 0],
        [0, 1],
      ],
    );
    assert.equal(fades[0][1][1], "blur(6px)");
    assert.equal(fades[1][0][1], "blur(6px)");
    await settled();
    await p.click("[data-setting=wordRenderer] .choice");
    assert(await p.evaluate(async () => {
      const menu = document.querySelector(".option-menu");
      const reveal = menu.getAnimations()[0];
      await reveal.finished;
      menu.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      return menu.inert && !menu.hidden && reveal.playState === "running";
    }));
    await p.waitForSelector(".option-menu", { state: "hidden" });
    assert.deepEqual(errors, []);
    console.log("Marketplace integration passed");
  } finally {
    await ctx.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
