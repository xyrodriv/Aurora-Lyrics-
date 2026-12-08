# Store mockups

Standalone pages that show one feature against the Kawarp backdrop, plus the
renderer that turns them into store art. Nothing here ships in the extension or
on the site.

## Aurora Lyrics — word-level lyrics

| File | What it is |
| --- | --- |
| `aurora-lyrics/index.html` | The scene: Kawarp field, wordmark, lyrics, player (`?card=1` drops the chrome and closes in on the lyrics) |
| `aurora-lyrics/mock.js` | TTML parse, timeline, chrome, capture API |
| `aurora-lyrics/spicy-renderer.js` | The extension's Spicy renderer, ported |
| `aurora-lyrics/spicy.css` | The renderer's stylesheet from the extension |
| `aurora-lyrics/lyrics.ttml` | Original word-timed lyrics for a fictional track |
| `out/aurora-lyrics-word-sync.mp4` | 5s, 24 fps, 1920×1080, H.264 — the full scene |
| `out/aurora-lyrics-word-sync-card.mp4` | 5s, 24 fps, 1440×630, H.264 — lyrics only |
| `website/assets/video/aurora-lyrics-word-sync.mp4` | 960×420 cut of the card clip, what the site's add-on card loops |

The renderer is not an imitation: springs, natural-cubic splines, per-letter
karaoke, glow, depth blur and the scroll glide are copied from
`src/aurora-lyrics/03-animation-primitives`, `16-lyric-dom`, `18-animation`,
`19-animation-modes` and `13-loading-scroll`, with the YouTube Music host
replaced by `setLines()` + `step()`. If the extension's animation changes, the
port has to change with it.

The lyrics are written for the mockup ("Night Ferry" by "Vela Row" — neither
exists), so there is no licensed material anywhere in the frame.

Backdrop: `assets/ambient-gradient.png`, fed to `src/extensions/kawarp-core.js`.

## Aurora Bloom — the backdrop on its own

| File | What it is |
| --- | --- |
| `aurora-bloom/index.html` | Just the field: one canvas, nothing else in the frame |
| `aurora-bloom/mock.js` | Kawarp mount, loop clock, capture API |
| `out/aurora-bloom.mp4` | 5s, 24 fps, 1440×630, H.264 |
| `website/assets/video/aurora-bloom.mp4` | 960×420 cut of it, what the site's add-on card loops |

Options come straight from `src/extensions/dynamic.js` (warp intensity 1, six
blur passes, saturation 1.5, dithering, scale 1), so this is the backdrop the
Dynamic theme draws, not a lookalike. Source image is the same gradient.

The warp has no natural period, so the clip cannot end where it started on a
straight clock. `mock.js` runs the phase out to 2.5 seconds and back on a
cosine: position and velocity both reach zero at the loop point, so frame 120
continues frame 1 instead of snapping to it. Measured first-to-last frame PSNR
is 49 dB, the same as two adjacent frames.

## Next Up — the player bar chip

| File | What it is |
| --- | --- |
| `next-up/index.html` | A close-up of the chip next-up.js seats in the player bar, on the field |
| `next-up/mock.js` | Kawarp mount plus the chip timeline, capture API |
| `next-up/mock.css` | The component's own styles, scaled to read at card size |
| `out/next-up.mp4` | 5s, 24 fps, 1440×630, H.264 |
| `website/assets/video/next-up.mp4` | 960×420 cut of it, what the site's add-on card loops |

The chip is not redrawn from a screenshot: art, uppercase kicker, title, chevron,
the 0.075 hover surface, the 0.12 press and the 0.14 content crossfade are the
values in `src/extensions/next-up.js`. Only the scale differs, so it still reads
at 324px wide. Covers are CSS gradients, and both titles are original.

The five seconds are one skip and one automatic queue change: hover in, press,
swap to the next track, later swap back, hover out. The content fades through
black exactly on each change, which also hides the chip resizing to its new
title. Frame 120 lands back on frame 1 (49 dB).

## Promo tile — the 440×280 store card

| File | What it is |
| --- | --- |
| `store-promo-tile/index.html` | The card: Crimson OG-style field, wordmark left, approved Crimson tile right |
| `store-promo-tile/variants.html` | The two directions that lost: a kicker lockup and a lyric panel |
| `store-promo-tile/mark.png` | `../../logo/round11/crimson-small.svg` rendered at 512×512 |
| `store-promo-tile/backdrop.png` | Legacy old gradient, still used only by `variants.html` |
| `out/promo-tile-440x280.png` | The upload: 24-bit PNG, no alpha, exactly 440×280 |

The wordmark is the site's Satoshi and the tile is the approved Crimson
small-cut mark. The page has no server dependency; allow local file access so
Chrome can load the font and mark.

```bash
# from the repo root: shoot at 2x, then land on the size the listing wants
CHROME="${CHROME_PATH:-/c/Program Files/Google/Chrome/Application/chrome.exe}"
"$CHROME" --headless=new --window-size=440,280 --force-device-scale-factor=2 \
  --allow-file-access-from-files --virtual-time-budget=5000 --hide-scrollbars \
  --force-color-profile=srgb --screenshot=.scratch/promo-tile-2x.png \
  "$(node -e "console.log(require('url').pathToFileURL(require('path').resolve('Aurora Lyrics/mockups/store-promo-tile/index.html')).href)")"
ffmpeg -i .scratch/promo-tile-2x.png -vf scale=440:280:flags=lanczos -pix_fmt rgb24 \
  "Aurora Lyrics/mockups/out/promo-tile-440x280.png"
```

Shooting 2x and scaling back down supersamples the type and the tile edge;
`rgb24` drops the alpha channel the store's promo tile does not accept.

## Rendering

The page opens with `?render=1` and exposes `window.__mock.render(t)`, which
sets every animation to its exact state at `t` seconds. The script walks the
timeline, screenshots each frame through the DevTools protocol and encodes the
result, so the output is deterministic — no screen recording racing the clock.

```bash
cd mockups
node render.mjs                        # 5s at 24 fps, 1920×1080
node render.mjs --dpr 2                # 3840×2160 stills-grade frames
node render.mjs --at 1.9               # move the poster frame
node render.mjs --duration 8 --fps 30  # other formats
node render.mjs --keep-frames          # leave .frames/ behind

# the card clip the site embeds, then the 960×420 cut it ships
node render.mjs --page "aurora-lyrics/index.html?card=1" --width 1440 --height 630 \
  --at 1.9 --out out/aurora-lyrics-word-sync-card.mp4 \
  --poster out/aurora-lyrics-word-sync-card.png
ffmpeg -i out/aurora-lyrics-word-sync-card.mp4 -vf scale=960:-2 -pix_fmt yuv420p \
  -movflags +faststart ../website/assets/video/aurora-lyrics-word-sync.mp4
ffmpeg -i out/aurora-lyrics-word-sync-card.png -vf scale=960:-2 -q:v 4 \
  ../website/assets/video/aurora-lyrics-word-sync.jpg

# the Bloom card clip, already at the card's 16:7
node render.mjs --page aurora-bloom/index.html --width 1440 --height 630 \
  --at 2.5 --out out/aurora-bloom.mp4 --poster out/aurora-bloom-poster.png
ffmpeg -i out/aurora-bloom.mp4 -vf scale=960:-2 -c:v libx264 -preset slow -crf 22 \
  -pix_fmt yuv420p -movflags +faststart ../website/assets/video/aurora-bloom.mp4
ffmpeg -i out/aurora-bloom-poster.png -vf scale=960:-2 -q:v 4 \
  ../website/assets/video/aurora-bloom.jpg

# the Next Up card clip
node render.mjs --page next-up/index.html --width 1440 --height 630 --at 1 \
  --out out/next-up.mp4 --poster out/next-up-poster.png
ffmpeg -i out/next-up.mp4 -vf scale=960:-2 -c:v libx264 -preset slow -crf 22 \
  -pix_fmt yuv420p -movflags +faststart ../website/assets/video/next-up.mp4
ffmpeg -i out/next-up-poster.png -vf scale=960:-2 -q:v 4 \
  ../website/assets/video/next-up.jpg
```

A smooth gradient is cheap to encode until the dithering noise gets in: CRF 18
costs 311 KB for the Bloom clip, CRF 22 costs 142 KB and is indistinguishable at
card size (49 dB at 324 px wide).

Needs Chrome (`CHROME_PATH` if it is not in the usual place) and `ffmpeg` on
`PATH`. The script starts its own static server and headless Chrome, and writes
`out/<name>.mp4` plus `out/<name>-poster.png`.

## Adding the next mockup

Make `mockups/<slug>/index.html`, give it a `window.__mock = { render(t),
duration, fps }` once it is ready (and `window.__mockReady = true`), then run
`node render.mjs --page <slug>/index.html --out out/<slug>.mp4`. Keep the scene
inside a fixed stage — 16:9 for store art, 16:7 for a card clip — and pass the
matching `--width`/`--height`; the capture asks the page for exactly that box.
