/*
 * Aurora Lyrics public API — runs in the PAGE (main) world.
 *
 * MV3 content scripts execute in an ISOLATED world, so `window.YTMod` set by
 * content.js is NOT visible from the DevTools console (which evaluates in the
 * page's main world) nor from other page-world scripts. To make `window.YTMod`
 * a real, console-callable API (the Spicetify-equivalent surface other mods
 * and user scripts can hook into), content.js injects THIS script via
 * chrome.runtime.getURL so it executes in the page world.
 *
 * Player readers are pure DOM reads and run directly here (the page world has
 * full DOM + Polymer access). Storage/UI controls are bridged to the content
 * script (isolated world) with window.postMessage ({type:"ytmod-cmd", ...})
 * and responses ({type:"ytmod-resp", ...}).
 */
(function () {
  "use strict";
  // Console branding: a red Aurora badge on every log, shaped like the
  // coloured tags Better Lyrics prints. Bound helpers keep the real call
  // site in DevTools instead of pointing at a wrapper.
  const AURORA_BADGE = "background:#dc2626;color:#fff;padding:1px 5px;border-radius:3px;font-weight:600";
  const alLog = console.log.bind(console, "%cAurora Lyrics", AURORA_BADGE);
  const alWarn = console.warn.bind(console, "%cAurora Lyrics", AURORA_BADGE);


  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  // Parse YTM's player-bar byline ("Artist • Views • Likes") down to just the artist.
  function cleanArtist(s) {
    if (!s) return "";
    return String(s)
      .split(/\s*[•·]\s*/)[0]
      .trim()
      .replace(/^by\s+/i, "")
      .replace(/\s*-\s*Topic$/i, "")
      .trim();
  }

  // YTM titles are frequently polluted with the artist name and/or a
  // type suffix: "underscores — Music", "Starboy (Official Video)",
  // "Song - Remastered 2011". Strip the noise so the lyric services get a
  // title they can actually match. `artist` is passed in when known so an
  // "<artist> <dash> <title>" prefix can be removed — note the dash may be a
  // hyphen, an en dash or an em dash, which YTM uses interchangeably.
  function cleanTrackTitle(s, artist) {
    let title = String(s || "").trim();
    const dash = "[\\-–—|]";
    if (artist) {
      const esc = String(artist).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      // "underscores — Music" / "underscores - Music" / "underscores | Music"
      const artistPrefix = new RegExp("^\\s*" + esc + "\\s*" + dash + "\\s*", "i");
      title = title.replace(artistPrefix, "");
    }
    title = title
      .replace(/\s*[\[(](?:official\s+)?(?:audio|video|lyrics?|visualizer|music\s+video)[\])]\s*$/i, "")
      .replace(new RegExp("\\s*[-–—|]\\s*(?:official\\s+)?(?:audio|video|lyrics?|visualizer|music\\s+video)\\s*$", "i"), "")
      .replace(/\s+(?:official\s+)?(?:audio|video|lyrics?|visualizer|music\s+video)\s*$/i, "")
      .trim();
    // A trailing/leading dash left over from stripping ("— Music" -> "Music"
    // is fine, but "- " alone is not) — drop a bare dash remnant.
    title = title.replace(new RegExp("^\\s*" + dash + "\\s*"), "").replace(new RegExp("\\s*" + dash + "\\s*$"), "").trim();
    // If what is left is *only* the artist name, the "title" carried no song
    // information — reject it so callers fall through instead of searching for
    // the artist twice. NOTE: do NOT blacklist generic words like "Music": real
    // songs are genuinely named that (e.g. underscores' track "Music"), and
    // rejecting them would break a valid lookup.
    if (artist && title.toLowerCase() === String(artist).trim().toLowerCase()) return "";
    return title;
  }

  // YTM's player response carries the catalogue title, which can leave out the
  // qualifier on screen: "dropout" there, "dropout (feat. blackbear)" in the
  // bar. A feature credit names a different recording, so when the bar title is
  // the response title plus a qualifier, keep the bar's fuller title.
  function preferQualifiedTitle(base, detailed) {
    if (!base) return detailed || "";
    if (!detailed || detailed === base) return base;
    if (!detailed.toLowerCase().startsWith(base.toLowerCase())) return base;
    const extra = detailed.slice(base.length);
    // A bracketed version ("(feat. X)", "[Live]") or an appended credit.
    if (!/^\s*(?:[([{\u2013\u2014-]|(?:feat\.?|ft\.?|with\b|w\/))/i.test(extra)) return base;
    return detailed;
  }

  // Opportunistically pull an ISRC out of a YTM player-response object, if one
  // exists. YTM does not reliably expose ISRC (observed: the videoDetails read
  // is often empty at track-change time), so this is a best-effort bonus used
  // as an exact-join key by the Spicy Lyrics resolver; when it returns "" the
  // resolver falls back to title+artist search.
  function extractIsrc(v) {
    if (!v || typeof v !== "object") return "";
    const re = /^[A-Z]{2}-?[A-Z0-9]{3}-?\d{2}-?\d{5}$/i;
    const cand = [v.isrc, v.externalVideoId, v.musicExternalVideoId];
    for (const c of cand) {
      if (typeof c !== "string") continue;
      if (c.replace(/-/g, "").length === 12 && re.test(c)) return c.toUpperCase();
    }
    return "";
  }

  function pickArtworkUrl(thumbnails) {
    if (!Array.isArray(thumbnails)) return "";
    const usable = thumbnails
      .filter((thumbnail) => thumbnail && thumbnail.url)
      .sort((a, b) => (Number(b.width) || 0) - (Number(a.width) || 0));
    return usable[0] ? usable[0].url : "";
  }

  // YouTube renderer text is either { simpleText } or { runs: [{ text }] }.
  function rendererText(node) {
    if (!node) return "";
    if (typeof node.simpleText === "string") return node.simpleText.trim();
    if (Array.isArray(node.runs)) return node.runs.map((run) => (run && run.text) || "").join("").trim();
    return "";
  }

  function rendererDurationMs(renderer) {
    if (!renderer) return 0;
    const seconds = Number(renderer.lengthSeconds);
    if (Number.isFinite(seconds) && seconds > 0) return Math.round(seconds * 1000);
    const match = /^(\d+):([0-5]\d)$/.exec(rendererText(renderer.lengthText));
    return match ? (Number(match[1]) * 60 + Number(match[2])) * 1000 : 0;
  }
  // Normalize a slider value/max (seconds vs already-ms) to milliseconds.
  function sliderToMs(slider) {
    const val = parseFloat(slider.value);
    if (isNaN(val)) return null;
    const max = parseFloat(slider.max);
    if (!isNaN(max) && max > 1e6) return val; // already milliseconds
    return val * 1000; // treat as seconds
  }

  // YTM exposes the playback position as a <tp-yt-paper-slider> in the player bar,
  // NOT via a JS method (none of getCurrentTime/getDuration/... exist on ytmusic-player).
  // Volume sliders are always capped at max=100, while the seek bar's max is the track
  // duration in seconds, so we disambiguate by excluding the volume sliders. Add
  // #slider / #seek-bar for precision where present.
  function findSeekSlider() {
    // New bottom bar: one plain range input whose max is the duration in
    // seconds. It replaces the whole paper-slider tree, so check it first when
    // that bar is the one on screen.
    const mini = $("ytmusic-miniplayer");
    if (mini) return $("input[aria-label='Seek slider']", mini);
    const exact = $("#progress-bar") || $("#slider") || $("#seek-bar") || $(".seek-bar") || $("ytmusic-player-bar #slider");
    if (exact) return exact;
    const all = $$("tp-yt-paper-slider");
    if (!all.length) return null;
    const nonVolume = all.filter((s) => parseFloat(s.max) !== 100);
    if (nonVolume.length === 1) return nonVolume[0];
    if (nonVolume.length) return nonVolume.reduce((a, b) => (parseFloat(a.max) > parseFloat(b.max) ? a : b));
    // Every slider has max===100 (e.g. a track exactly 100s long): fall back to the last
    // paper-slider in the player bar, which is conventionally the progress bar.
    return all[all.length - 1];
  }

  // The progress slider is a display control and can update only once per
  // second. The underlying HTML media element exposes a continuously advancing
  // currentTime value, which synced renderers need for smooth word animation.
  // Resolving the media element sits on the 60fps path: the lyrics panel calls
  // player.getPositionMs() on every animation frame, and the querySelector chain
  // below is document-scoped, so its cost grows with the page as the user browses
  // and listens. Hold the resolved element instead of re-querying 60x/second.
  // refreshMedia() (called from the panel's 500ms housekeeping pass) drops the
  // cache, so a track change cannot leave a stale element here for long.
  let cachedPlaybackMedia = null;

  function findPlaybackMedia() {
    const cached = cachedPlaybackMedia;
    if (cached && cached.isConnected && Number.isFinite(cached.currentTime)) return cached;
    cachedPlaybackMedia = null;

    const exact =
      $("ytmusic-player video.html5-main-video") ||
      $("ytmusic-player #movie_player video") ||
      $("#movie_player video.html5-main-video") ||
      $("video.html5-main-video") ||
      $("ytmusic-player audio");
    if (exact && Number.isFinite(exact.currentTime)) {
      cachedPlaybackMedia = exact;
      return exact;
    }

    const fallback = $$("video, audio").find(
      (media) => Number.isFinite(media.currentTime) && media.readyState > 0
    ) || null;
    cachedPlaybackMedia = fallback;
    return fallback;
  }

  /* ---- player bar compatibility (old and new) -------------------------------
     YTM is rolling the bottom bar out again: the long-lived
     <ytmusic-player-bar> is replaced by <ytmusic-miniplayer>, whose transport
     controls are Wiz <button>s identified only by aria-label (no
     `play-pause-button` / `next-button` classes), and the progress and volume
     sliders are plain range inputs instead of paper sliders. At the same time
     <ytmusic-player> lost getPlayerResponse() — the #movie_player div inside it
     still exposes one.

     Both bars ship to users at once, so every reader here prefers whichever bar
     is actually mounted and falls back to the old selectors. Nothing below
     assumes only one of them exists.
  */

  function transportButton(name) {
    const labels = {
      playPause: /^(play|pause)$/i,
      next: /^next$/i,
      previous: /^previous$/i,
    };
    const mini = $("ytmusic-miniplayer");
    if (mini) {
      const hit = $$("button[aria-label]", mini).find((btn) =>
        labels[name].test((btn.getAttribute("aria-label") || "").trim())
      );
      if (hit) return hit;
    }
    const legacy = {
      playPause: "#play-pause-button, .play-pause-button",
      next: ".next-button",
      previous: ".previous-button",
    }[name];
    const bar = $("ytmusic-player-bar");
    return (bar && $(legacy, bar)) || $(legacy) || null;
  }

  // <ytmusic-player> answered this before the mini-player rollout.
  function playerResponse() {
    for (const holder of [$("#movie_player"), $("ytmusic-player")]) {
      try {
        const resp = holder && typeof holder.getPlayerResponse === "function" && holder.getPlayerResponse();
        if (resp) return resp;
      } catch (e) {}
    }
    return null;
  }

  function playerResponseVideo(resp) {
    return (resp && (resp.videoDetails || (resp.microformat && resp.microformat.microformatDataRenderer))) || null;
  }

  // Same cover at a usable size: the bar and Media Session hand out 60-120px
  // thumbs, which turn to mush in the panel. Google's image CDN honours any
  // w/h pair in the URL, so widen the one that is already there.
  function upgradeArtworkSize(url) {
    if (!url) return "";
    return String(url).replace(/([=/-])w\d+-h\d+/, "$1w544-h544");
  }

  // New bar: one track-info block, with the byline as "artist • album • year"
  // links. No reliance on .title/.byline classes from the old bar.
  function miniPlayerTrack() {
    const mini = $("ytmusic-miniplayer");
    if (!mini) return null;
    const clean = (el) => (el && el.textContent ? el.textContent.replace(/\s+/g, " ").trim() : "");
    const titleEl = $(".ytmusicTrackInfoTitle", mini);
    const byline = $(".ytmusicTrackInfoByline", mini);
    const links = byline ? $$("a", byline).map(clean).filter(Boolean) : [];
    const img = $("img.ytmusicTrackInfoThumbnail", mini) || $("img", mini);
    const src = (img && (img.currentSrc || img.src)) || "";
    const title = clean(titleEl && (titleEl.getAttribute("title") || titleEl.textContent));
    if (!title) return null;
    return {
      title,
      artist: cleanArtist(links[0] || clean(byline)),
      album: links[1] || "",
      artworkUrl: upgradeArtworkSize(src),
    };
  }

  // YTM fills Media Session for every track, video or audio only, so this still
  // answers while the bar is rebuilding after a navigation.
  function mediaSessionTrack() {
    const md = navigator.mediaSession && navigator.mediaSession.metadata;
    if (!md || !md.title) return null;
    const art = (md.artwork || []).map((a) => a && a.src).filter(Boolean);
    return {
      title: md.title,
      artist: cleanArtist(md.artist || ""),
      album: md.album || "",
      artworkUrl: upgradeArtworkSize(art[art.length - 1] || ""),
    };
  }

  function readPlayerPauseState() {
    const button = transportButton("playPause");
    if (!button) return null;
    const label = [
      button.getAttribute("aria-label"),
      button.getAttribute("title"),
      button.textContent,
    ].filter(Boolean).join(" ");
    if (/\bplay\b/i.test(label) && !/\bpause\b/i.test(label)) return true;
    if (/\bpause\b/i.test(label)) return false;
    return null;
  }

  // Native gapless playback can append several songs to a single video.
  // Its currentTime and duration then include previous songs. The player API
  // reports continuous seconds relative to the current song, even after autoplay.
  function songSeconds(method) {
    try {
      const seconds = document.getElementById("movie_player")?.[method]?.();
      if (Number.isFinite(seconds) && seconds >= 0) return seconds;
    } catch (_) {} // The player can be replaced during navigation.
    return null;
  }

  const player = {
    // Drops the cached media-element reference so the next position read
    // re-resolves it. Called from the panel's 500ms housekeeping pass, which is
    // frequent enough that a track change cannot serve a stale element for long.
    refreshMedia() {
      cachedPlaybackMedia = null;
    },

    getTrack() {
      const mini = $("ytmusic-miniplayer");
      const oldBar = $("ytmusic-player-bar");
      let title = null, artist = "", album = "", artworkUrl = "", videoId = "", isrc = "";

      // The player response is the authoritative video title. YTM's player
      // bar contains other `.title` nodes (including album metadata), so
      // reading that selector first can send the wrong song to lyric services.
      try {
        const v = playerResponseVideo(playerResponse());
        if (v) isrc = extractIsrc(v);
        if (v && v.title) {
          videoId = String(v.videoId || "");
          artist = cleanArtist(v.author || v.ownerChannelName || "");
          title = cleanTrackTitle(v.title, artist);
          artworkUrl = pickArtworkUrl(v.thumbnail && v.thumbnail.thumbnails);
        }
      } catch (e) {}

      // New bar first. Its title/byline are structured, so they are a safer
      // fallback than the old bar's loose `.title` nodes — and it can supply
      // artwork while the player response is still empty at track change.
      if (mini) {
        const info = miniPlayerTrack();
        if (info) {
          const barTitle = cleanTrackTitle(info.title, artist || info.artist);
          if (!title) title = barTitle || null;
          else title = preferQualifiedTitle(title, barTitle);
          if (!artist) artist = info.artist;
          if (!album) album = info.album;
          if (!artworkUrl) artworkUrl = info.artworkUrl;
        }
        if (!album) {
          const albumLink =
            $("a[href*='/album/']", mini) ||
            $("a[href*='/browse/']", mini);
          if (albumLink) album = albumLink.textContent.trim();
        }
      }

      if (oldBar) {
        if (!artworkUrl) {
          const artwork = $("img", oldBar);
          artworkUrl = artwork && (artwork.currentSrc || artwork.src) || "";
        }
        const barArtist = cleanArtist(($(".subtitle", oldBar) || $(".byline", oldBar))?.textContent?.trim());
        if (!artist) artist = barArtist;
        const albumLink =
          $("a[href*='/album/']", oldBar) ||
          $("a[href*='/browse/']", oldBar);
        if (albumLink) album = albumLink.textContent.trim();
        const barTitle = cleanTrackTitle(
          ($(".title", oldBar) || $(".song-title", oldBar))?.textContent?.trim() || "",
          artist
        );
        if (!title) title = barTitle || null;
        else title = preferQualifiedTitle(title, barTitle);
      }

      // Media Session: last resort, and the only source that survives a bar
      // rebuild between two tracks.
      if (!title || !artist || !artworkUrl) {
        const session = mediaSessionTrack();
        if (session) {
          const sessionTitle = cleanTrackTitle(session.title, artist || session.artist);
          if (!title) title = sessionTitle || null;
          else title = preferQualifiedTitle(title, sessionTitle);
          if (!artist) artist = session.artist;
          if (!album) album = session.album;
          if (!artworkUrl) artworkUrl = session.artworkUrl;
        }
      }
      return title ? { title, artist, album, videoId, isrc, durationMs: this.getDurationMs(), artworkUrl } : null;
    },
    getPositionMs() {
      const time = songSeconds("getCurrentTime");
      if (time !== null) return time * 1000;
      const media = findPlaybackMedia();
      if (media) {
        const seconds = media.currentTime;
        // currentTime is NaN while the media has no metadata yet, and briefly
        // around a seek or track change. Returning it would hand NaN to the
        // lyrics animator, which writes it into --gradient-position as "NaN%";
        // that makes calc() invalid, which invalidates the whole
        // background-image and paints the glyphs transparent for one frame -
        // the black flicker. Report "no position" instead so the animator
        // simply skips the frame.
        if (Number.isFinite(seconds)) return seconds * 1000;
      }
      const s = findSeekSlider();
      return s ? sliderToMs(s) : null;
    },
    getDurationMs() {
      const duration = songSeconds("getDuration");
      if (duration > 0) return duration * 1000;
      const media = findPlaybackMedia();
      if (media && Number.isFinite(media.duration) && media.duration > 0) {
        return media.duration * 1000;
      }
      const s = findSeekSlider();
      if (!s) return null;
      const m = parseFloat(s.max);
      return isNaN(m) ? null : (m > 1e6 ? m : m * 1000);
    },
    isPaused() {
      const buttonState = readPlayerPauseState();
      if (buttonState !== null) return buttonState;
      const media = findPlaybackMedia();
      return media ? !!media.paused || !!media.ended : null;
    },
    seek(ms) {
      if (!Number.isFinite(ms)) return null;
      // A seek can settle asynchronously. Never overwrite it with a raw
      // media seek on a timeline that starts before the current song.
      const movie = document.getElementById("movie_player");
      const time = songSeconds("getCurrentTime");
      const mediaTime = findPlaybackMedia()?.currentTime;
      const shared = time !== null && Math.abs(mediaTime - time) > 0.1;
      for (const target of [movie, $("ytmusic-player")]) {
        if (typeof target?.seekTo !== "function") continue;
        try {
          target.seekTo(ms / 1000, true);
          if (shared) return songSeconds("getCurrentTime");
          break;
        } catch (_) {}
      }
      if (shared) return null;
      const media = findPlaybackMedia();
      if (media && Number.isFinite(media.currentTime)) {
        if (Math.abs(media.currentTime * 1000 - ms) > 1500) {
          try { media.currentTime = ms / 1000; } catch (e) {}
        }
        return media.currentTime;
      }
      return null;
    },
    // One queue position per recording. Premium puts the Song and Video
    // versions in one wrapper, often leaving Song selected during Video.
    // null means no known position; [] means we reached the end.
    getUpcomingQueue(limit = 4) {
      try {
        const rows = $("ytmusic-player-queue")?.data;
        if (!Array.isArray(rows) || !rows.length) return null;
        const primary = row => row?.playlistPanelVideoRenderer ||
          row?.playlistPanelVideoWrapperRenderer?.primaryRenderer?.playlistPanelVideoRenderer;
        const matches = (row, test) => {
          if (test(primary(row))) return true;
          const variants = row?.playlistPanelVideoWrapperRenderer?.counterpart;
          return Array.isArray(variants) &&
            variants.some(item => test(item?.counterpartRenderer?.playlistPanelVideoRenderer));
        };
        const selected = item => item?.selected === true;
        let index = rows.findIndex(row => matches(row, selected));
        if (index < 0) {
          const id = $("#movie_player")?.getVideoData?.()?.video_id ||
            playerResponseVideo(playerResponse())?.videoId;
          if (!id) return null;
          const playing = item => item?.videoId === id;
          index = rows.findIndex(row => matches(row, playing));
        }
        if (index < 0) return null;
        const result = [];
        for (let i = index + 1; i < rows.length && result.length < limit; i++) {
          const item = primary(rows[i]);
          if (item && rendererText(item.title)) result.push(item);
        }
        return result;
      } catch (_) {
        return null;
      }
    },
    // Prefer the same queue order as fullscreen and the Next Up chip before
    // falling back to autoplay recommendations or the visible player rows.
    getNextTrack() {
      try {
        const item = player.getUpcomingQueue(1)?.[0];
        if (item) {
          const rawTitle = rendererText(item.title);
          const artist = cleanArtist(rendererText(item.shortBylineText || item.longBylineText));
          const title = rawTitle ? cleanTrackTitle(rawTitle, artist) : "";
          if (title) {
            return {
              videoId: item.videoId ? String(item.videoId) : "",
              title,
              artist,
              durationMs: rendererDurationMs(item),
              // Carried so the fullscreen pane can PRELOAD the next cover while
              // the current track is still playing — an MV -> audio skip then
              // has a decoded image ready instead of showing an empty pane
              //. Best-effort: absent on some queue shapes.
              artworkUrl: pickArtworkUrl(item.thumbnail && item.thumbnail.thumbnails),
            };
          }
        }
      } catch (e) {}
      try {
        const resp = playerResponse();
        const up = resp && resp.upcoming;
        let item = null;
        if (Array.isArray(up)) item = up[0];
        else if (up && typeof up === "object") item = up.nextVideo || up;
        if (item && item.videoId) {
          const title = rendererText(item.title) || (item.title && typeof item.title === "string" ? item.title : "");
          const artistRaw = item.author || rendererText(item.longBylineText || item.shortBylineText);
          return {
            videoId: String(item.videoId),
            title: cleanTrackTitle(title, ""),
            artist: cleanArtist(artistRaw || ""),
            durationMs: rendererDurationMs(item),
            // Carried so the fullscreen pane can PRELOAD the next cover while the
            // current track is still playing — an MV -> audio skip then has a
            // decoded image ready instead of showing an empty pane. Best-effort: absent on some queue shapes.
            artworkUrl: pickArtworkUrl(item.thumbnail && item.thumbnail.thumbnails),
          };
        }
      } catch (e) {}
      try {
        const rows = $$("ytmusic-player-queue-item:not([hidden])");
        if (rows.length) {
          let idx = rows.findIndex((row) => row.hasAttribute("selected") || row.selected === true);
          if (idx < 0) idx = 0;
          const next = rows[idx + 1];
          if (next) {
            // The real row uses .song-title / .byline; .title/.subtitle never
            // existed here (see next-up.js).
            const titleEl = $(".song-title", next) || $(".title", next) || $("yt-formatted-string", next);
            const artistEl = $(".byline", next) || $(".subtitle", next);
            const title = titleEl && titleEl.textContent ? titleEl.textContent.trim() : "";
            const artist = artistEl && artistEl.textContent ? cleanArtist(artistEl.textContent.trim()) : "";
            if (title) {
              const img = $("yt-img-shadow.thumbnail img", next) || $("img", next);
              return {
                videoId: next.getAttribute("video-id") || "",
                title: cleanTrackTitle(title, artist),
                artist,
                durationMs: rendererDurationMs({ lengthText: { simpleText: (($(".duration", next) || {}).textContent || "").trim() } }),
                artworkUrl: (img && (img.currentSrc || img.src)) || "",
              };
            }
          }
        }
      } catch (e) {}
      return null;
    },
    // ---- playback control ---------------------------------------------------
    // YTM's own button is the source of truth for play state, so we click it
    // rather than calling media.play()/pause() — that keeps the UI, the media
    // session and YTM's own listeners in sync. The media element is only a
    // fallback for the case where the bar has not rendered yet.
    playPauseButton() {
      return transportButton("playPause");
    },
    isPlaying() {
      const paused = this.isPaused();
      return paused === null ? null : !paused;
    },
    setPaused(paused) {
      const want = !!paused;
      const now = this.isPaused();
      if (now === null) return null;
      if (now === want) return now;
      const btn = this.playPauseButton();
      if (btn) { try { btn.click(); return want; } catch (e) {} }
      const media = findPlaybackMedia();
      if (media) {
        try { want ? media.pause() : media.play(); return want; } catch (e) {}
      }
      return null;
    },
    togglePlay() {
      const now = this.isPaused();
      if (now === null) return null;
      return this.setPaused(!now);
    },
    next() {
      const btn = transportButton("next");
      if (!btn) return false;
      try { btn.click(); return true; } catch (e) { return false; }
    },
    previous() {
      const btn = transportButton("previous");
      if (!btn) return false;
      try { btn.click(); return true; } catch (e) { return false; }
    },
    // Volume. "media" is 0..1 and is what a fade must actually ramp; "slider" is
    // YTM's 0..100 control, read so callers can show the user's own level. They
    // are reported separately on purpose: YTM may drive a gain node instead of
    // media.volume, and ramping media.volume works either way because it is a
    // multiplier on whatever the pipeline already produces.
    getVolume() {
      const media = findPlaybackMedia();
      const slider = $("#volume-slider") || $("ytmusic-miniplayer input[aria-label='Volume']");
      let sliderValue = null;
      if (slider) {
        const raw = Number(slider.value);
        if (Number.isFinite(raw)) sliderValue = raw;
      }
      return {
        media: media ? media.volume : null,
        slider: sliderValue,
        muted: media ? !!media.muted : null,
      };
    },
    setVolume(v) {
      const media = findPlaybackMedia();
      if (!media) return null;
      const n = Number(v);
      if (!Number.isFinite(n)) return null;
      const clamped = Math.max(0, Math.min(1, n));
      try { media.volume = clamped; } catch (e) { return null; }
      return media.volume;
    },
    setMuted(muted) {
      const media = findPlaybackMedia();
      if (!media) return null;
      try { media.muted = !!muted; return media.muted; } catch (e) { return null; }
    },
    // Diagnostic: report what's actually on the page so we can finalize selectors.
    // Decisive: calls every candidate method and reports its live return value.
    diagnose() {
      const p = $("ytmusic-player");
      const call = (fn) => {
        try { if (p && typeof p[fn] === "function") { const v = p[fn](); return (v == null) ? "null" : v; } }
        catch (e) { return "ERR:" + (e && e.message ? e.message : e); }
        return "n/a";
      };
      const posCands = ["getCurrentTime", "getCurrentTimeMs", "getMediaTime", "getPosition", "getCurrentTimeSeconds"];
      const durCands = ["getDuration", "getDurationMs", "getMediaDuration", "getDurationSeconds"];
      const sliders = $$("tp-yt-paper-slider").map((s) => ({ id: s.id || "", cls: s.className || "", value: s.value, max: s.max }));
      const seek = findSeekSlider();
      const media = findPlaybackMedia();
      const found = seek ? { id: seek.id || "", cls: seek.className || "", value: seek.value, max: seek.max } : null;
      const diag = {
        playerExists: !!p,
        media: media ? {
          tag: media.tagName,
          cls: media.className || "",
          currentTime: media.currentTime,
          duration: media.duration,
          paused: media.paused,
          readyState: media.readyState,
        } : null,
        hasSliderId: !!($("#slider")),
        positionCalls: posCands.map((fn) => ({ fn, ret: call(fn) })),
        durationCalls: durCands.map((fn) => ({ fn, ret: call(fn) })),
        sliderCount: sliders.length,
        sliders,
        foundSeek: found,
        seekValue: seek ? seek.value : null,
        seekMax: seek ? seek.max : null,
        track: this.getTrack(),
      };
      alLog("diagnose ->", JSON.stringify(diag, null, 2));
      return diag;
    },
  };

  function probe() {
    const track = player.getTrack();
    const pos = player.getPositionMs();
    const dur = player.getDurationMs();
    const out = { track, positionMs: pos, durationMs: dur };
    alLog("player probe ->", JSON.stringify(out));
    return out;
  }

  function injectCSS(css) {
    const s = document.createElement("style");
    s.textContent = css;
    (document.head || document.documentElement).appendChild(s);
    return s;
  }
  function addPanel(dom) { document.body.appendChild(dom); return dom; }

  /* ---- bridge to content script (isolated world) for storage/UI controls ---- */
  const pending = {};
  const BRIDGE_TIMEOUT_MS = 15000;
  let seq = 0;
  // Same-window only. This is a page-world script, so any other script on the
  // page can post here too; a cross-origin frame must not be able to settle our
  // requests with a forged id. The origin check is belt to the source check.
  window.addEventListener("message", (e) => {
    if (e.source !== window || (e.origin && e.origin !== location.origin)) return;
    const d = e.data;
    if (!d || d.type !== "ytmod-resp") return;
    const entry = pending[d.id];
    if (!entry) return;
    delete pending[d.id];
    clearTimeout(entry.timer);
    entry.done(d.ok ? null : d.result, d.ok ? d.result : null);
  });
  function cmd(method, args) {
    return new Promise((res, rej) => {
      const id = "c" + (++seq);
      const done = (err, result) => err ? rej(new Error(err)) : res(result);
      // A lost reply (the content script reloaded mid-command) used to leave the
      // promise and its pending entry alive forever, hanging every awaited call.
      const timer = setTimeout(() => {
        if (!pending[id]) return;
        delete pending[id];
        rej(new Error("Bridge timeout: " + method));
      }, BRIDGE_TIMEOUT_MS);
      pending[id] = { done, timer };
      window.postMessage({ type: "ytmod-cmd", id, method, args: args || [] }, "*");
    });
  }

  /* ---- player-bar buttons ---------------------------------------------------
     Add-ons need buttons in the player bar, and the bar's right-hand grid track
     is already exactly full: 100px volume + 144px buttons + 36px toggle = 280px.
     So we widen that track once and pad the middle column by the same amount —
     .middle-controls is justify-content:center, so a narrower track would drag
     the centred song title left by half the difference.

     Measured live: 36px buttons on a 48px pitch (36px + 12px gap), so
     each button costs 48px. Two buttons = 96px.
  */
  const PLAYER_BAR_STYLE_ID = "ym-pb-style";
  const PLAYER_BAR_EXTRA_PX = 96;

  function ensurePlayerBarStyle() {
    if (document.getElementById(PLAYER_BAR_STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = PLAYER_BAR_STYLE_ID;
    style.textContent = [
      "ytmusic-player-bar{grid-template-columns:280px 1fr " + (284 + PLAYER_BAR_EXTRA_PX) + "px}",
      // #right-controls carries its OWN width:280px — set INLINE, tuned to
      // exactly its old contents (100px volume + 144px buttons + 36px toggle).
      // Widening only the grid track leaves that element 280px, so the extra 96px
      // of buttons overflow and the volume slider — the only shrinkable child —
      // absorbs all of it and collapses to the knob alone. It must be !important
      // because a stylesheet rule cannot beat an inline style.
      "ytmusic-player-bar #right-controls{width:auto !important}",
      "ytmusic-player-bar .middle-controls{padding-left:" + PLAYER_BAR_EXTRA_PX + "px}",
      ".ym-pb-btn{position:relative;display:flex;align-items:center;justify-content:center;",
      "width:36px;height:36px;padding:0;border:0;border-radius:50%;background:none;",
      // YTM's own buttons carry a 6px side margin (36px button on a 48px pitch)
      // and the row has no gap, so ours must match or the spacing looks uneven.
      "margin:0 6px;",
      "color:#909090;cursor:pointer;transition:color .12s ease,background-color .12s ease}",
      ".ym-pb-btn:hover{color:#fff;background:rgba(255,255,255,.1)}",
      ".ym-pb-btn[data-active='1']{color:#fff}",
      ".ym-pb-btn svg{width:24px;height:24px;fill:currentColor;pointer-events:none}",
      // Generated content, so it never lands in innerText or a text scrape.
      ".ym-pb-btn[data-badge]:not([data-badge=''])::after{content:attr(data-badge);",
      "position:absolute;top:0;right:-2px;padding:1px 3px;border-radius:6px;",
      "background:rgba(0,0,0,.66);color:#fff;font:600 8px/1 Roboto,Arial,sans-serif;",
      "letter-spacing:.2px;pointer-events:none}",
      // 2026 mini-player bar: 60px tall, 32px controls on an 8px row gap and
      // 16px glyphs. The rules above are tuned to the old 64px bar (36px button,
      // 6px side margins, 24px glyph), so there our icon read a full size large
      // and its pitch was 48px against the bar's 40px.
      // The row inherits its secondary grey, but every control in it is drawn in
      // the bar's primary text, so take that token rather than inherit. The
      // native controls also sit on a tonal circle (10% of that text colour), so
      // ours take the same surface — color-mix keeps that honest in a light
      // theme, where the fill is a dark tint rather than a white one.
      "ytmusic-miniplayer .ym-pb-btn{width:32px;height:32px;margin:0;",
      "color:var(--ytmusic-text-primary,#fff);",
      "background:color-mix(in srgb,currentColor 10%,transparent)}",
      "ytmusic-miniplayer .ym-pb-btn svg{width:16px;height:16px}",
      "ytmusic-miniplayer .ym-pb-btn:hover{background:color-mix(in srgb,currentColor 16%,transparent)}",
      // Every glyph in that bar is already primary text, so an active toggle
      // needs a stronger fill rather than a brighter colour to read as on.
      "ytmusic-miniplayer .ym-pb-btn[data-active='1']{background:color-mix(in srgb,currentColor 22%,transparent)}",
      // The countdown badge is sized for the 36px circle; nudge it inside the
      // 32px one so it does not clip against the row's 8px gap.
      "ytmusic-miniplayer .ym-pb-btn[data-badge]:not([data-badge=''])::after{top:-3px;right:-5px}",
      // Injected-icon carousel. The row of add-on icons lives in a capped
      // viewport that scrolls instead of growing without bound, so on a small
      // monitor the icons scroll rather than overflowing the bar and colliding
      // with the middle controls. The two arrows reveal on hover and are hidden
      // outright when there is nothing to scroll (see .ym-pb-carousel--static).
      ".ym-pb-carousel{display:flex;align-items:center;flex:0 1 auto;min-width:0;",
      "max-width:220px;overflow:hidden}",
      ".ym-pb-carousel-viewport{display:flex;align-items:center;overflow:hidden;",
      "scroll-behavior:smooth}",
      ".ym-pb-arrow{flex:0 0 auto;width:24px;height:36px;padding:0;border:0;",
      "background:none;color:#909090;cursor:pointer;border-radius:50%;",
      "display:none;align-items:center;justify-content:center;",
      "transition:color .12s ease,background-color .12s ease}",
      ".ym-pb-carousel:hover .ym-pb-arrow{display:flex}",
      ".ym-pb-arrow:hover{color:#fff;background:rgba(255,255,255,.1)}",
      // Disabled (at either end) and static (nothing to scroll) both hide the
      // arrow outright — a visible-but-dead arrow reads as a broken control.
      ".ym-pb-arrow[disabled]{display:none}",
      ".ym-pb-carousel.ym-pb-carousel--static .ym-pb-arrow{display:none !important}",
      ".ym-pb-arrow svg{width:20px;height:20px;fill:currentColor;pointer-events:none}",
    ].join("");
    (document.head || document.documentElement).appendChild(style);
  }

  function playerBarHandle(btn) {
    return {
      el: btn,
      setActive(on) { btn.dataset.active = on ? "1" : "0"; return this; },
      setBadge(text) {
        if (text === null || text === undefined || text === "") delete btn.dataset.badge;
        else btn.dataset.badge = String(text);
        return this;
      },
      setLabel(text) {
        btn.title = String(text);
        btn.setAttribute("aria-label", String(text));
        return this;
      },
      remove() { if (btn.parentNode) btn.parentNode.removeChild(btn); },
    };
  }

  // YTM re-renders the right-controls row on some player-state changes and our
  // button is not part of its template, so it can be silently dropped — which
  // also silently un-breaks any layout it influenced. Re-append it if it goes
  // missing. Re-appending inside the callback fires one more mutation, but that
  // pass finds parentNode === viewport and stops, so it converges.
  let playerBarRowObserver = null;

  function watchPlayerBarRow() {
    const row = $("#right-controls");
    if (!row || typeof MutationObserver !== "function") return;
    if (playerBarRowObserver && playerBarRowObserver.__target === row && row.isConnected) return;
    if (playerBarRowObserver) playerBarRowObserver.disconnect();
    // The carousel wrapper lives inside that row too, so a YTM re-render can
    // drop the whole thing — recreate it, then re-home any orphaned icon.
    // placeBarButtons also reaches buttons YTM detached from the document
    // entirely, which a querySelectorAll over the live DOM cannot.
    playerBarRowObserver = new MutationObserver(() => { placeBarButtons(); });
    playerBarRowObserver.__target = row;
    playerBarRowObserver.observe(row, { childList: true, subtree: true });
  }

  // Material "chevron_left" / "chevron_right" — filled, so they take the
  // .ym-pb-arrow svg{fill:currentColor} colour like every other bar glyph.
  const CHEVRON_LEFT = "M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z";
  const CHEVRON_RIGHT = "M8.59 16.59 10 18l6-6-6-6-1.41 1.41L13.17 12z";

  function appendChevron(el, pathData) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", pathData);
    svg.appendChild(path);
    el.appendChild(svg);
  }

  // The carousel is created lazily on the first addPlayerBarButton and hosted
  // inside YTM's own .right-controls-buttons. YTM re-renders that row, so this
  // has to be idempotent and cheap to call on every mutation.
  function getOrCreatePlayerBarCarousel() {
    const container = $(".right-controls-buttons");
    if (!container) return null;
    const already = container.querySelector(".ym-pb-carousel");
    if (already) return already;
    const carousel = document.createElement("div");
    carousel.className = "ym-pb-carousel";
    const prev = document.createElement("button");
    prev.type = "button";
    prev.className = "ym-pb-arrow ym-pb-arrow-prev";
    prev.setAttribute("aria-label", "Scroll player-bar buttons left");
    appendChevron(prev, CHEVRON_LEFT);
    const viewport = document.createElement("div");
    viewport.className = "ym-pb-carousel-viewport";
    const next = document.createElement("button");
    next.type = "button";
    next.className = "ym-pb-arrow ym-pb-arrow-next";
    next.setAttribute("aria-label", "Scroll player-bar buttons right");
    appendChevron(next, CHEVRON_RIGHT);
    carousel.append(prev, viewport, next);
    // Append, not prepend: addPlayerBarButton always put the icons at the END of
    // the row (bottom-right of the bar), and dropping them in front of YTM's own
    // buttons would move them off that corner.
    container.appendChild(carousel);
    wireCarouselScroll(carousel);
    return carousel;
  }

  function wireCarouselScroll(carousel) {
    if (carousel.__wired) return;
    carousel.__wired = true;
    const viewport = carousel.querySelector(".ym-pb-carousel-viewport");
    const prev = carousel.querySelector(".ym-pb-arrow-prev");
    const next = carousel.querySelector(".ym-pb-arrow-next");
    // 36px button + its 6px margins either side = YTM's 48px pitch.
    const PITCH = 48;
    const sync = () => {
      const max = viewport.scrollWidth - viewport.clientWidth;
      const nothing = max <= 1;
      carousel.classList.toggle("ym-pb-carousel--static", nothing);
      prev.disabled = nothing || viewport.scrollLeft <= 0;
      next.disabled = nothing || viewport.scrollLeft >= max - 1;
    };
    const step = (dir) => viewport.scrollBy({ left: dir * PITCH, behavior: "smooth" });
    prev.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      step(-1);
    });
    next.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      step(1);
    });
    viewport.addEventListener("scroll", sync, { passive: true });
    carousel.__syncArrows = sync;
    sync();
  }

  /* ---- injected bar glyphs --------------------------------------------------
     `iconSvgPath` is one Material-style filled path, which is what the first
     add-ons shipped. `iconParts` is the house style instead: a list of
     { d, mode, width } drawn on the 24 grid at the same 2.4 round-cap weight as
     the bar glyphs we redraw ourselves (YT_ICON_STROKE in content.js), so an
     injected icon weighs the same as the shuffle/repeat beside it instead of
     looking like a borrowed YouTube Music glyph.
       mode "stroke" (default) — outline at 2.4, round caps and joins
       mode "solid"           — filled, plus a 2px stroke of the same colour so
                                the corners read rounded rather than cut
       mode "fill"            — filled, no stroke, for shapes that are already
                                drawn with their own rounded corners            */
  const PB_ICON_NS = "http://www.w3.org/2000/svg";
  const PB_ICON_STROKE = 2.4;
  function pbIconSvg(parts) {
    const svg = document.createElementNS(PB_ICON_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    for (const part of parts) {
      if (!part || !part.d) continue;
      const path = document.createElementNS(PB_ICON_NS, "path");
      path.setAttribute("d", String(part.d));
      const mode = part.mode || "stroke";
      if (mode === "fill") {
        path.setAttribute("fill", "currentColor");
        path.setAttribute("stroke", "none");
      } else if (mode === "solid") {
        path.setAttribute("fill", "currentColor");
        path.setAttribute("stroke", "currentColor");
        path.setAttribute("stroke-width", String(part.width || 2));
        path.setAttribute("stroke-linejoin", "round");
      } else {
        path.setAttribute("fill", "none");
        path.setAttribute("stroke", "currentColor");
        path.setAttribute("stroke-width", String(part.width || PB_ICON_STROKE));
        path.setAttribute("stroke-linecap", "round");
        path.setAttribute("stroke-linejoin", "round");
      }
      svg.appendChild(path);
    }
    return svg;
  }

  /* ---- new-bar placement (2026 mini-player) ---------------------------------
     Two differences from #right-controls broke add-on icons on the new bar:

       1. The overflow control is WRAPPED in .ytMusicMiniPlayerMenuButton, so
          insertBefore(btn, moreButton) throws NotFoundError and the icon is
          never placed at all. Anchor on the top-level child that CONTAINS it.
       2. The bar re-renders its sections on track and player-state changes and
          drops nodes it did not create. Hold our buttons in a map as well as
          the DOM, so a dropped one is put back instead of lost until reload.

     Placement is idempotent — it only moves a button whose parent is not the
     row — so the observer's follow-up pass converges instead of looping.
  */
  const playerBarButtons = new Map();
  let barFlushTimer = 0;

  function miniBarAnchor(container) {
    const more = container.querySelector('button[aria-label="MORE" i]') ||
      container.querySelector('button[aria-label="More" i]');
    let anchor = more;
    while (anchor && anchor.parentElement !== container) anchor = anchor.parentElement;
    return anchor || null;
  }

  function placeBarButtons() {
    const legacy = $(".right-controls-buttons");
    const mini = legacy ? null : $(".ytMusicMiniPlayerRightSection");
    let target = null;
    if (legacy) {
      watchPlayerBarRow();
      const carousel = getOrCreatePlayerBarCarousel();
      target = carousel ? carousel.querySelector(".ym-pb-carousel-viewport") : legacy;
    } else {
      target = mini;
    }
    if (!target) return false;
    const anchor = mini ? miniBarAnchor(mini) : null;
    for (const btn of playerBarButtons.values()) {
      if (btn.parentNode === target) continue;
      if (mini) mini.insertBefore(btn, anchor);
      else target.appendChild(btn);
    }
    if (mini) watchMiniPlayerBar();
    if (legacy) {
      const carousel = getOrCreatePlayerBarCarousel();
      if (carousel && carousel.__syncArrows) carousel.__syncArrows();
    }
    return true;
  }

  // An add-on asks for its button once, at startup, and on a cold load the bar
  // can still be mounting. Keep the button and place it the moment it appears
  // rather than returning null and leaving the add-on without an icon.
  function scheduleBarFlush() {
    if (barFlushTimer) return;
    let tries = 0;
    // 200ms x 150 = 30s: long enough for a slow start, short enough that a bar
    // which never arrives does not leave a timer running for the session.
    barFlushTimer = setInterval(() => {
      if (placeBarButtons() || ++tries >= 150) {
        clearInterval(barFlushTimer);
        barFlushTimer = 0;
      }
    }, 200);
  }

  let miniBarObserver = null;
  function watchMiniPlayerBar() {
    const bar = $("ytmusic-miniplayer");
    if (!bar || typeof MutationObserver !== "function") return;
    if (miniBarObserver && miniBarObserver.__target === bar && bar.isConnected) return;
    if (miniBarObserver) miniBarObserver.disconnect();
    miniBarObserver = new MutationObserver(() => { placeBarButtons(); });
    miniBarObserver.__target = bar;
    miniBarObserver.observe(bar, { childList: true, subtree: true });
  }

  function addPlayerBarButton(opts) {
    const o = opts || {};
    if (!o.id) return null;
    ensurePlayerBarStyle();
    // Old bar: the carousel lives in .right-controls-buttons. New bar: the same
    // corner is .ytMusicMiniPlayerRightSection, which has no carousel machinery
    // — buttons are small and few, so they sit straight in the row, just before
    // the overflow menu.
    const legacyContainer = $(".right-controls-buttons");
    const miniContainer = legacyContainer ? null : $(".ytMusicMiniPlayerRightSection");
    const container = legacyContainer || miniContainer;
    if (legacyContainer) watchPlayerBarRow();
    const carousel = legacyContainer ? getOrCreatePlayerBarCarousel() : null;
    const target = carousel ? carousel.querySelector(".ym-pb-carousel-viewport") : container;
    const id = "ym-pb-" + o.id;
    const existing = document.getElementById(id) || playerBarButtons.get(id);
    if (existing) {
      // YTM can re-render the row; make sure we are still inside it.
      playerBarButtons.set(id, existing);
      if (miniContainer && existing.parentNode !== miniContainer) {
        miniContainer.insertBefore(existing, miniBarAnchor(miniContainer));
        watchMiniPlayerBar();
      } else if (target && existing.parentNode !== target) {
        target.appendChild(existing);
      } else if (!existing.isConnected) {
        scheduleBarFlush();
      }
      return playerBarHandle(existing);
    }
    const btn = document.createElement("button");
    btn.id = id;
    btn.type = "button";
    btn.className = "ym-pb-btn";
    btn.title = String(o.label || o.id);
    btn.setAttribute("aria-label", String(o.label || o.id));
    if (Array.isArray(o.iconParts) && o.iconParts.length) {
      btn.appendChild(pbIconSvg(o.iconParts));
    } else if (o.iconSvgPath) {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("aria-hidden", "true");
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", o.iconSvgPath);
      svg.appendChild(path);
      btn.appendChild(svg);
    }
    // Stop the click reaching YTM's bar handlers (it toggles the player page).
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (typeof o.onClick === "function") o.onClick(e, playerBarHandle(btn));
    });
    playerBarButtons.set(id, btn);
    if (miniContainer) {
      miniContainer.insertBefore(btn, miniBarAnchor(miniContainer));
      watchMiniPlayerBar();
    } else if (target) {
      target.appendChild(btn);
    } else {
      scheduleBarFlush();
    }
    // A new icon can push the row past its visible width, which is what makes
    // the arrows meaningful — re-decide whether they are live.
    if (carousel && carousel.__syncArrows) carousel.__syncArrows();
    return playerBarHandle(btn);
  }

  /* ---- inter-add-on bus -----------------------------------------------------
     Add-ons are separate page-world scripts with no way to talk, so each one
     either scraped the DOM or duplicated work. This is a deliberately tiny
     pub/sub: namespaced string topics, synchronous delivery. It is a contract,
     not a framework — keep payloads plain data, and keep the topic names stable
     because other add-ons depend on them.

     The last payload per topic is retained and can be replayed. That matters:
     topics like "lyrics:lines" fire only when the lyrics are (re)built, so an
     add-on that starts LATER — a picture-in-picture window opened mid-track —
     would otherwise never receive anything and show an empty view.

     Topics in use:
       lyrics:lines   { trackKey, videoId, title, artist, lines:[{ text, startMs,
                        endMs, lineTimed, opposite, words:[{text,startMs,endMs}] }] }
       lyrics:active  { trackKey, index }
  */
  const busTopics = new Map();
  const busLast = new Map();
  const bus = {
    on(topic, handler, opts) {
      if (typeof topic !== "string" || typeof handler !== "function") return () => {};
      let set = busTopics.get(topic);
      if (!set) { set = new Set(); busTopics.set(topic, set); }
      set.add(handler);
      if (opts && opts.replay && busLast.has(topic)) {
        try { handler(busLast.get(topic)); }
        catch (e) { alWarn("bus replay failed on " + topic, e); }
      }
      return () => bus.off(topic, handler);
    },
    off(topic, handler) {
      const set = busTopics.get(topic);
      if (set) set.delete(handler);
    },
    emit(topic, payload) {
      busLast.set(topic, payload);
      const set = busTopics.get(topic);
      if (!set || !set.size) return 0;
      let delivered = 0;
      for (const handler of Array.from(set)) {
        try { handler(payload); delivered++; }
        catch (e) { alWarn("bus handler failed on " + topic, e); }
      }
      return delivered;
    },
    // Pull the current value — for a consumer that arrives after the emit.
    last(topic) { return busLast.has(topic) ? busLast.get(topic) : null; },
    clear() { busTopics.clear(); busLast.clear(); },
  };

  /* ---- player bar: a progress line that moves like time -------------------
     YouTube steps the seek slider in whole seconds, so the played line and the
     dot at its end jump a second at a time — the snap hit in fullscreen on a
     word-by-word track, on. While the switch is on, one animation
     frame follows the song clock instead: the line is the bar's own scaleX,
     the dot is the knob slid by a transform, and neither costs a layout.

     Only the PAINT is ours. The slider's value, its ARIA readout and its hit
     area stay YouTube's, and a drag belongs to the pointer: while it is down the
     dot follows the slider's own value, which is what YouTube is drawing too. */
  let ytProgressRaf = 0;
  let ytProgressParts = null;
  let ytProgressWidth = 0;
  let ytProgressPct = -1;
  let ytProgressResize = null;

  function ytProgressLookup() {
    const slider = document.querySelector("ytmusic-player-bar #progress-bar");
    const primary = slider && slider.querySelector("#primaryProgress");
    const knob = slider && slider.querySelector("#sliderKnob");
    if (primary && knob && slider.getClientRects().length) return { slider, primary, knob };
    return ytMiniProgressLookup();
  }

  // The 2026 bar's slider. It is one plain range input: no knob and no primary
  // node to translate, and its line is an inline gradient YouTube rewrites on
  // whole seconds. Only a VISIBLE one counts — YTM can leave a hidden old
  // player bar, or a second mini bar, in the document.
  function ytMiniProgressLookup() {
    const sliders = Array.from(document.querySelectorAll("input.ytMusicMiniPlayerProgressBar"));
    const slider = sliders.find((el) => el.getClientRects().length) || sliders[0];
    if (!slider) return null;
    return {
      slider,
      mini: true,
      host: slider.closest(".ytMusicMiniPlayerProgressBarWrapper") || slider.parentElement,
    };
  }

  // The new bar's line is painted by a class rule (styles.css) from this
  // custom property: set it on the wrapper so YouTube rewriting the input's own
  // inline gradient cannot take the value with it. A drag is the pointer's
  // value; otherwise use the song clock.
  function ytMiniProgressStep(parts) {
    const slider = parts.slider;
    let pct;
    if (slider.matches(":active")) {
      const max = Number(slider.max);
      if (!(max > 0)) return;
      pct = Number(slider.value) / max;
    } else {
      pct = ytProgressRatio();
      if (pct === null) return;
    }
    pct = Math.min(1, Math.max(0, pct));
    if (pct === ytProgressPct) return;
    ytProgressPct = pct;
    if (parts.host) parts.host.style.setProperty("--ym-mini-progress", (pct * 100).toFixed(3) + "%");
  }

  function ytProgressRatio() {
    const duration = player.getDurationMs();
    const time = player.getPositionMs();
    if (!(duration > 0) || !Number.isFinite(time)) return null;
    return Math.min(1, Math.max(0, time / duration));
  }

  // The dot is centred on the line's end (YTM gives the knob a -16px margin),
  // so sliding it by `pct * width` puts its centre exactly on the bar's edge.
  function ytProgressPaint(parts, pct) {
    parts.primary.style.transform = "scaleX(" + pct.toFixed(6) + ")";
    parts.knob.style.transform = "translateX(" + (pct * ytProgressWidth).toFixed(2) + "px)";
  }

  function ytProgressStep() {
    // The bar outlives every page in YTM, but a fullscreen transition can rebuild
    // the slider under us — re-resolve whenever the node we hold is gone.
    if (!ytProgressParts || !ytProgressParts.slider.isConnected) {
      ytProgressParts = ytProgressLookup();
      ytProgressWidth = 0;
      ytProgressPct = -1;
      if (ytProgressParts && ytProgressResize) {
        // Only the old slider is measured; a range input is not resized by the
        // line moving inside it.
        if (ytProgressParts.mini) ytProgressResize.disconnect();
        else ytProgressResize.observe(ytProgressParts.slider);
      }
    }
    const parts = ytProgressParts;
    if (!parts) return;
    // The new bar has no width to measure and no nodes to transform: its line
    // is a gradient, repainted from a custom property.
    if (parts.mini) { ytMiniProgressStep(parts); return; }
    if (!ytProgressWidth) ytProgressWidth = parts.slider.getBoundingClientRect().width;
    if (!(ytProgressWidth > 0)) return;
    if (parts.slider.dragging) {
      const max = Number(parts.slider.max);
      if (!(max > 0)) return;
      const pct = Math.min(1, Math.max(0, Number(parts.slider.value) / max));
      if (pct === ytProgressPct) return;
      ytProgressPct = pct;
      ytProgressPaint(parts, pct);
      return;
    }
    const pct = ytProgressRatio();
    if (pct === null) return;
    if (pct === ytProgressPct) return;
    ytProgressPct = pct;
    ytProgressPaint(parts, pct);
  }

  function ytProgressFrame() {
    ytProgressRaf = window.requestAnimationFrame(ytProgressFrame);
    ytProgressStep();
  }

  function ytStartSmoothProgress() {
    if (ytProgressRaf) return;
    if (!ytProgressResize && typeof ResizeObserver === "function") {
      // A resize — the window, a fullscreen pass, a theme that changes the bar's
      // width — invalidates the width the dot is slid by. One observer clears it
      // and the next frame re-measures, so no frame reads layout while painting.
      ytProgressResize = new ResizeObserver(() => {
        ytProgressWidth = 0;
        ytProgressPct = -1;
      });
    }
    if (ytProgressParts && ytProgressResize && !ytProgressParts.mini) ytProgressResize.observe(ytProgressParts.slider);
    // One immediate paint: the class hands the dot over on this very tick, and it
    // should not sit at the start of the bar waiting for a frame.
    ytProgressPct = -1;
    ytProgressStep();
    ytProgressRaf = window.requestAnimationFrame(ytProgressFrame);
  }

  function ytStopSmoothProgress() {
    if (ytProgressRaf) window.cancelAnimationFrame(ytProgressRaf);
    ytProgressRaf = 0;
    if (ytProgressResize) {
      ytProgressResize.disconnect();
      ytProgressResize = null;
    }
    const parts = ytProgressParts;
    ytProgressParts = null;
    ytProgressWidth = 0;
    ytProgressPct = -1;
    // The new bar is painted by a class rule, and the class is already off: drop
    // the frame value so a re-enable starts from a clean slate.
    if (parts && parts.mini) {
      if (parts.host) parts.host.style.removeProperty("--ym-mini-progress");
      return;
    }
    if (!parts || !parts.slider.isConnected) return;
    // Hand both pieces back where the playhead actually is: the line's transform
    // is ours now, and leaving it would freeze it a fraction of a second ahead of
    // YouTube's next whole-second value.
    parts.knob.style.transform = "";
    const pct = ytProgressRatio();
    if (pct !== null) parts.primary.style.transform = "scaleX(" + pct.toFixed(6) + ")";
  }

  // The preference lives in the isolated content script. Only the page world
  // can read YouTube's per-song clock, so keep the animation loop here.
  function syncSmoothProgress() {
    if (document.documentElement.classList.contains("ym-yt-smooth-progress")) ytStartSmoothProgress();
    else if (ytProgressRaf) ytStopSmoothProgress();
  }
  new MutationObserver(syncSmoothProgress).observe(document.documentElement, {
    attributes: true, attributeFilter: ["class"],
  });
  syncSmoothProgress();

  window.YTMod = {
    version: "1.7.1",
    ready: Promise.resolve(),
    player,
    diagnose: () => player.diagnose(),
    probe,
    injectCSS,
    addPanel,
    // Shared plumbing for add-ons (see the notes above each).
    addPlayerBarButton,
    bus,
    // Bridge methods (resolved in the content script's isolated world).
    // saveExtensionSettings lets an add-on persist its OWN settings, for the
    // controls that live in its UI rather than in the marketplace settings list.
    // NOTE: content.js only DELIVERS the keys declared in the catalog schema, so
    // a key an add-on persists this way must still exist there (it can be marked
    // dev:true to keep it out of the visible settings list).
    saveExtensionSettings: (id, values) => cmd("saveExtensionSettings", [id, values]),
    openMarketplace: () => cmd("openMarketplace"),
    closeMarketplace: () => cmd("closeMarketplace"),
    install: (id) => cmd("install", [id]),
    setExtensionEnabled: (id, on) => cmd("setExtensionEnabled", [id, on]),
    getRegistry: () => cmd("getRegistry"),
    getAvailable: () => cmd("getAvailable"),
    registerExtension: (m) => cmd("registerExtension", [m]),
    getPermanentLyrics: (trackKey) => cmd("getPermanentLyrics", [trackKey]),
    setPermanentLyrics: (trackKey, file) => cmd("setPermanentLyrics", [trackKey, file]),
    removePermanentLyrics: (trackKey) => cmd("removePermanentLyrics", [trackKey]),
    getSpicyCache: () => cmd("getSpicyCache"),
    setSpicyCache: (cache) => cmd("setSpicyCache", [cache]),
    clearSpicyCache: () => cmd("clearSpicyCache"),
    getCommunityCache: () => cmd("getCommunityCache"),
    setCommunityCache: (cache) => cmd("setCommunityCache", [cache]),
    getUnisonCache: () => cmd("getUnisonCache"),
    setUnisonCache: (cache) => cmd("setUnisonCache", [cache]),
    fetchLRCLIB: (url) => cmd("fetchLRCLIB", [url]),
    fetchUnison: (url) => cmd("fetchUnison", [url]),
  };
  alLog("public API ready (page world) v" + window.YTMod.version);
})();
