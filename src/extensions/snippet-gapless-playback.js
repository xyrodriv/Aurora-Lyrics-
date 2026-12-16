/*
 * Snippet — "Gapless playback".
 *
 * Prepares the next queue item's audio before the current track ends, and can
 * trim a short silent tail or head, so album playback does not fall through a
 * gap. Matching is done on the player's own media request, which is why this
 * snippet is the only one that watches the network at all.
 *
 * FIXME: this is the most invasive script in the extension and the only add-on
 * with no lifecycle convention of its own. It replaces `window.fetch` for the
 * whole page, constructs an AudioContext, and runs a timed state machine. Before
 * it is changed or extended, check three things in a real browser:
 *   1. the fetch patch is restored on teardown even if another feature patched
 *      fetch after this one (the restore is guarded on identity, not on a flag);
 *   2. a second injection cannot double-patch or leak a second AudioContext —
 *      there is no `__ym_*_loaded__` guard here, only content.js's applied[];
 *   3. the trim paths are silent-safe: they must never clip a real attack.
 * Reviewed by reading only. Nothing in this file has been exercised in a browser.
 *
 * Runs in the page world (injected as <script src>), so it can read YTM's player
 * and receive settings over window.postMessage like the other add-ons.
 */
(() => {
  "use strict";

  const ID = "snippet-gapless-playback";
  const PREPARE_SECONDS = 40;
  const ARM_SECONDS = 1.2;
  const HEAD_SECONDS = 11;
  const MIN_END_SILENCE = 0.8;
  const END_SILENCE_MARGIN = 0.12;
  const TRACK_SWITCH_TIMEOUT_MS = 3500;
  const SYNC_TOLERANCE = 0.045;
  const SEAM_LOOKAHEAD = 0.24;
  const SEAM_GUARD = 0.012;
  const DURATION_TOLERANCE = 0.28;
  const MEDIA_HISTORY_LIMIT = 160;
  const RESPONSE_LIFETIME = 120_000;
  const VIDEO_ID = /^[\w-]{11}$/;
  const ONLY_AUDIO = ["MUSIC_VIDEO_TYPE_ATV", "MUSIC_VIDEO_TYPE_PRIVATELY_OWNED_TRACK"];

  const MAX_AUDIO_BYTES = 24 * 1024 * 1024;
  const MAX_DURATION_SECONDS = 12 * 60;
  const ENVELOPE_ALLOWANCE = 256 * 1024;

  function mediaUrl(value) {
    try {
      const url = new URL(value);
      if (url.protocol === "https:" && url.hostname.endsWith(".googlevideo.com") &&
          url.pathname === "/videoplayback") return url;
    } catch {}
    return null;
  }

  function findTrackAudioRequest(formats, resources) {
    const expected = new Map();
    for (const format of formats) {
      const length = Number(format.contentLength);
      if (!/^audio\//.test(format.mimeType ?? "") ||
          !Number.isSafeInteger(length) || length <= 0 || length > MAX_AUDIO_BYTES) continue;
      // Match the player's own request by format and CDN media ID. The URL in
      // the response metadata is used for identity only; it is never requested.
      const published = mediaUrl(format.url ?? new URLSearchParams(format.signatureCipher ?? format.cipher).get("url"));
      const id = published?.searchParams.get("id");
      if (id) expected.set(`${id}:${format.itag}`, {
        length, formatDuration: Number(format.approxDurationMs) / 1000,
      });
    }
    for (let index = resources.length - 1; index >= 0; index--) {
      const resource = resources[index];
      if (resource.responseStatus >= 400) continue;
      const requested = mediaUrl(resource.name);
      if (!requested) continue;
      const params = requested.searchParams;
      const key = `${params.get("id")}:${params.get("itag")}`;
      const format = expected.get(key);
      if (!format || !/^audio\//.test(params.get("mime") ?? "") ||
          !/^\d+-\d+$/.test(params.get("range") ?? "") ||
          params.get("sparams")?.split(",").includes("range") ||
          params.get("lsparams")?.split(",").includes("range")) continue;
      params.set("range", `0-${format.length - 1}`);
      return { url: requested, key, ...format };
    }
    return null;
  }

  function readWrappedAudio(bytes, expectedLength) {
    const audio = new Uint8Array(expectedLength);
    let offset = 0;
    let written = 0;
    // UMP integers use leading ones for the width and then pack the value little-endian.
    function readInteger(limit) {
      if (offset >= limit) throw new Error("Incomplete audio envelope");
      const first = bytes[offset++];
      const count = first < 128 ? 1 : first < 192 ? 2 : first < 224 ? 3 : first < 240 ? 4 : 5;
      if (offset + count - 1 > limit) throw new Error("Incomplete envelope integer");
      let value = count === 5 ? 0 : first & ((1 << (8 - count)) - 1);
      let multiplier = count === 5 ? 1 : 2 ** (8 - count);
      for (let i = 1; i < count; i++) {
        value += bytes[offset++] * multiplier;
        multiplier *= 256;
      }
      return value;
    }
    while (offset < bytes.length) {
      const kind = readInteger(bytes.length);
      const length = readInteger(bytes.length);
      const end = offset + length;
      if (end > bytes.length) throw new Error("Truncated audio part");
      if (kind === 21) {
        readInteger(end); // Header ID before the clear media payload.
        if (written + end - offset > audio.length) throw new Error("Audio range exceeds declared size");
        audio.set(bytes.subarray(offset, end), written);
        written += end - offset;
      }
      offset = end;
    }
    return written === audio.length ? audio : null;
  }

  async function readAtMost(response, limit) {
    const reader = response.body?.getReader();
    if (!reader) return null;
    const chunks = [];
    let length = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        length += value.length;
        if (length > limit) {
          await reader.cancel();
          return null;
        }
        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }
    const bytes = new Uint8Array(length);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.length;
    }
    return bytes;
  }

  const lifecycle = new AbortController();
  const formatsByTrack = new Map();
  const mediaHistory = [];
  let context;
  let observer;
  let job;
  let handoff;
  let cachedHead;
  let cachedTail;
  let trimSilence = true;
  let trimEndSilence = false;
  let timer;

  function watchMediaRequests(entries) {
    for (const entry of entries) {
      if (entry.name.includes(".googlevideo.com/videoplayback?")) mediaHistory.push(entry);
    }
    if (mediaHistory.length > MEDIA_HISTORY_LIMIT) {
      mediaHistory.splice(0, mediaHistory.length - MEDIA_HISTORY_LIMIT);
    }
  }

  function audioInfo(response, id) {
    if (!VIDEO_ID.test(id ?? "") || response?.videoDetails?.videoId !== id ||
        response.playabilityStatus?.status !== "OK" ||
        response.videoDetails.isLiveContent) return null;
    const formats = response.streamingData?.adaptiveFormats;
    if (!Array.isArray(formats) || !formats.some((format) => format.mimeType?.startsWith("audio/"))) return null;
    return { formats, reportedDuration: Number(response.videoDetails.lengthSeconds) };
  }

  function durationMatches(mediaDuration, decodedDuration, timing) {
    if (Math.abs(mediaDuration - decodedDuration) <= DURATION_TOLERANCE) return true;
    // On a cold load the element can expose the whole-second response length
    // until playback reaches the end. Use the matched rendition's duration
    // to validate the decoded audio while that estimate is still showing.
    return Number.isInteger(mediaDuration) && mediaDuration === timing.reportedDuration &&
      Math.abs(mediaDuration - timing.formatDuration) <= 1 &&
      Math.abs(timing.formatDuration - decodedDuration) <= DURATION_TOLERANCE;
  }

  const originalFetch = window.fetch;
  function observePlayerResponses(input) {
    const result = Reflect.apply(originalFetch, this, arguments);
    const url = typeof input === "string" ? input : input?.url ?? input?.href;
    if (lifecycle.signal.aborted || typeof url !== "string" || !url.includes("/youtubei/v1/player")) return result;
    let endpoint;
    try { endpoint = new URL(url, location.href); } catch { return result; }
    if (endpoint.origin !== location.origin || endpoint.pathname !== "/youtubei/v1/player") return result;

    // The normal preloader authorizes the next track and requests its media.
    // Match its response by video ID and its audio request by CDN media ID.
    result.then(async (response) => {
      if (!response.ok || lifecycle.signal.aborted) return;
      const data = await response.clone().json();
      const id = data.videoDetails?.videoId;
      if (!VIDEO_ID.test(id ?? "") || lifecycle.signal.aborted) return;
      formatsByTrack.delete(id);
      formatsByTrack.set(id, { info: audioInfo(data, id), time: performance.now() });
      if (formatsByTrack.size > 6) formatsByTrack.delete(formatsByTrack.keys().next().value);
    }).catch(() => {});
    return result;
  }

  function trackId(player) {
    return player.getVideoData?.()?.video_id;
  }

  function playerMedia(player) {
    return player?.querySelector("video.html5-main-video") ??
      document.querySelector(".ym-sl-fs-overlay .ym-sl-fs-media > video.html5-main-video");
  }

  function isAd(player, queue) {
    return player.matches(".ad-showing, .ad-interrupting") ||
      queue?.queue?.store?.getState?.()?.player?.adPlaying;
  }

  function canUsePlayer(player, media) {
    return media && !media.mediaKeys && (!media.remote || media.remote.state === "disconnected") &&
      typeof player.isMuted === "function";
  }

  function queueEntry(row) {
    return row?.playlistPanelVideoRenderer ??
      row?.playlistPanelVideoWrapperRenderer?.primaryRenderer?.playlistPanelVideoRenderer;
  }

  function queueSuccessor(queue, from) {
    const repeat = queue?.queue?.store?.getState?.()?.queue?.repeatMode;
    if (queue?.queue?.blockPlaybackAutostart || repeat === "ONE" || !Array.isArray(queue?.data)) return null;
    const selected = queue.data.findIndex((row) => {
      const item = queueEntry(row);
      return item?.selected && item.videoId === from;
    });
    if (selected < 0) return null;
    return queueEntry(queue.data[selected + 1] ??
      (selected === queue.data.length - 1 && repeat === "ALL" ? queue.data[0] : null));
  }

  function queueSelection(queue) {
    if (!Array.isArray(queue?.data)) return null;
    for (const row of queue.data) {
      const item = queueEntry(row);
      if (item?.selected) return item.videoId ?? null;
    }
    return null;
  }

  // A stitched native stream already handles its own transitions. The bridge
  // trims and seeks in raw media seconds, which only works for a single song.
  function sharedTimeline(player, media) {
    try {
      const now = player.getCurrentTime?.();
      const duration = player.getDuration?.();
      return (Number.isFinite(now) && Math.abs(media.currentTime - now) > 0.5) ||
        (Number.isFinite(duration) && duration > 0 && media.duration > duration + 1);
    } catch {
      return true; // Leave playback to YouTube while its player is unloading.
    }
  }

  function readPair() {
    const player = document.querySelector("#movie_player");
    const media = playerMedia(player);
    if (!player || !canUsePlayer(player, media) || !Number.isFinite(media.duration) ||
        media.duration > MAX_DURATION_SECONDS || media.duration < 5 ||
        media.paused || media.playbackRate !== 1 || player.isMuted() || media.muted ||
        media.volume <= 0) return null;
    if (!job && media.duration - media.currentTime > PREPARE_SECONDS) return null;
    if (sharedTimeline(player, media)) return null;

    const queue = document.querySelector("ytmusic-player-queue");
    const state = queue?.queue?.store?.getState?.();
    const from = trackId(player);
    if (isAd(player, queue) || !VIDEO_ID.test(from ?? "")) return null;
    let next = queueSuccessor(queue, from);
    if (!next) {
      // The queue can preselect the next row before the handoff is armed.
      const selected = queueSelection(queue);
      const rows = Array.isArray(queue?.data) ? queue.data : [];
      const row = selected && selected !== from
        ? rows.find((entry) => queueEntry(entry)?.videoId === selected) : null;
      if (row) next = queueEntry(row);
    }
    const endpoint = next?.navigationEndpoint?.watchEndpoint;
    const to = next?.videoId;
    if (!VIDEO_ID.test(to ?? "") || to === from || endpoint?.videoId !== to ||
        (!trimEndSilence && player.isGaplessTransitionReady?.(to))) return null;

    const quality = window.ytcfg?.get?.("AUDIO_QUALITY");
    const audioOnly = !!state?.player?.audioOnly ||
      ONLY_AUDIO.includes(endpoint.watchEndpointMusicSupportedConfigs?.watchEndpointMusicConfig?.musicVideoType);
    return {
      player, media, queue, from, to, endpoint, audioOnly, quality,
      tracking: next.navigationEndpoint.clickTrackingParams,
      key: [from, to, endpoint.playlistId, endpoint.playerParams, audioOnly, quality].join("|"),
    };
  }

  function preload(pair, automatic) {
    const { endpoint, quality } = pair;
    const vars = {
      video_id: pair.to,
      start: 0,
      external_list: true,
      suppress_creator_endscreen: true,
      prefer_low_quality_audio: quality === "AUDIO_QUALITY_LOW",
      aac_high: quality === "AUDIO_QUALITY_HIGH" && !!window.ytcfg?.get?.("IS_SUBSCRIBER"),
    };
    if (automatic) {
      vars.autoplay = true;
      vars.autonav = true;
    }
    if (endpoint.playerParams) vars.player_params = endpoint.playerParams;
    if (endpoint.playlistId) vars.list = endpoint.playlistId;
    if (pair.tracking) vars.itct = pair.tracking;
    if (pair.audioOnly) vars.audio_only = "1";
    pair.player.preloadVideoByPlayerVars?.(vars);
  }

  async function waitForHeadRequest(pair, signal) {
    const started = performance.now();
    let retried = false;
    for (;;) {
      signal.throwIfAborted();
      const next = formatsByTrack.get(pair.to);
      if (next && performance.now() - next.time < RESPONSE_LIFETIME) {
        if (!next.info) return null;
        const history = observer ? mediaHistory : performance.getEntriesByType("resource");
        const head = findTrackAudioRequest(next.info.formats, history);
        if (head) return { ...head, reportedDuration: next.info.reportedDuration };
      }
      if (!retried && performance.now() - started > 2200) {
        // Either the response or the first audio request may have been reused
        // by the automatic preload. Give the queue preload one chance to supply it.
        retried = true;
        preload(pair, false);
      }
      await new Promise((resolve) => setTimeout(resolve, 180));
    }
  }

  function leadingSilence(buffer) {
    const block = Math.round(buffer.sampleRate * 0.01);
    const limit = Math.min(Math.round(buffer.sampleRate * 0.75), buffer.length - block);
    const threshold = 10 ** (-72 / 20);
    const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i));
    for (let offset = 0; offset < limit; offset += block) {
      let energy = 0;
      for (const channel of channels) {
        for (let i = offset; i < offset + block; i++) energy += channel[i] * channel[i];
      }
      if (energy / (block * channels.length) >= threshold * threshold) return offset;
    }
    // Silence longer than the scan window may be an intentional part of the track.
    return 0;
  }

  function trailingSilence(buffer) {
    const block = Math.round(buffer.sampleRate * 0.01);
    const threshold = 10 ** (-72 / 20);
    const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i));
    let silent = 0;
    for (let end = buffer.length; end >= block; end -= block) {
      let energy = 0;
      for (const channel of channels) {
        for (let i = end - block; i < end; i++) energy += channel[i] * channel[i];
      }
      if (energy / (block * channels.length) >= threshold * threshold) return silent / buffer.sampleRate;
      silent += block;
    }
    // An entirely silent decode says nothing useful about the track.
    return 0;
  }

  async function readAudio(request, audio, signal) {
    signal.throwIfAborted();
    const response = await window.fetch(request.url, { credentials: "omit", redirect: "error", signal });
    const type = response.headers.get("content-type")?.split(";")[0];
    if (!response.ok || !type || (!type.startsWith("audio/") && type !== "application/vnd.yt-ump" &&
        type !== "application/octet-stream")) {
      await response.body?.cancel();
      return null;
    }
    const bytes = await readAtMost(response, request.length + ENVELOPE_ALLOWANCE);
    if (!bytes) return null;
    const encoded = type === "application/vnd.yt-ump" ? readWrappedAudio(bytes, request.length)
      : bytes.length === request.length ? bytes : null;
    if (!encoded) return null;
    const decoded = await audio.decodeAudioData(encoded.buffer);
    signal.throwIfAborted();
    if (decoded.duration < 5 || decoded.duration > MAX_DURATION_SECONDS || decoded.numberOfChannels > 2) return null;
    return decoded;
  }

  async function decodeHead(request, audio, signal) {
    const decoded = await readAudio(request, audio, signal);
    if (!decoded) return null;
    if (Number.isFinite(request.formatDuration) &&
        !durationMatches(request.formatDuration, decoded.duration, request)) return null;
    const length = Math.min(decoded.length, Math.ceil(HEAD_SECONDS * decoded.sampleRate));
    const buffer = audio.createBuffer(decoded.numberOfChannels, length, decoded.sampleRate);
    for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
      buffer.copyToChannel(decoded.getChannelData(channel).subarray(0, length), channel);
    }
    return { buffer, duration: decoded.duration, trim: leadingSilence(buffer) / buffer.sampleRate, timing: request };
  }

  async function decodeTail(request, audio, signal) {
    const decoded = await readAudio(request, audio, signal);
    if (!decoded) return null;
    if (Number.isFinite(request.formatDuration) &&
        !durationMatches(request.formatDuration, decoded.duration, request)) return null;
    return { seconds: trailingSilence(decoded), duration: decoded.duration };
  }

  async function currentTail(pair, info, audio, signal) {
    if (!info) return null;
    const history = observer ? mediaHistory : performance.getEntriesByType("resource");
    const request = findTrackAudioRequest(info.formats, history);
    if (!request) return null;
    const key = `${pair.from}|${request.key}`;
    if (cachedTail?.key === key) return cachedTail;
    const result = await decodeTail({ ...request, reportedDuration: info.reportedDuration }, audio, signal);
    if (!result) return null;
    cachedTail = { key, ...result };
    return cachedTail;
  }

  async function prepare(pair, signal) {
    preload(pair, true);
    const request = await waitForHeadRequest(pair, signal);
    if (!request) return null;
    const audio = getContext();
    let clip = cachedHead?.key === request.key ? cachedHead.clip : null;
    if (!clip) {
      clip = await decodeHead(request, audio, signal);
      signal.throwIfAborted();
      if (!clip) return null;
      cachedHead = { key: request.key, clip };
    }
    return clip;
  }

  function getContext() {
    if (!context || context.state === "closed") {
      context = new AudioContext({ latencyHint: "interactive" });
      resumeContext();
    }
    return context;
  }

  function resumeContext() {
    if (context?.state === "suspended") void context.resume().catch(() => {});
  }

  function clearJob() {
    job?.controller.abort();
    job = null;
  }

  function outputTime(audio) {
    const stamp = audio.getOutputTimestamp();
    return stamp.performanceTime > 0 ?
      stamp.contextTime + Math.max(0, (performance.now() - stamp.performanceTime) / 1000) :
      audio.currentTime - audio.baseLatency;
  }

  function hasBufferedEnd(media) {
    // YouTube Music initially reports a rounded duration. Wait until the
    // stream's final timestamp is known before predicting an audible seam.
    if (Number.isInteger(media.duration) || media.readyState < 3 || media.seeking) return false;
    const { buffered, currentTime, duration } = media;
    if (!buffered.length) return false;
    const last = buffered.length - 1;
    return buffered.start(last) <= currentTime && Math.abs(buffered.end(last) - duration) <= 0.025;
  }

  function armHandoff(pair, clip, endGap = 0, endDuration = 0) {
    const audio = context;
    const { player, media: outgoing, queue, from, to } = pair;
    const control = new AbortController();
    const endTrim = Math.max(0, Math.min(endGap, outgoing.duration - 1));
    // Cut from the decoded length, not the element's rounded duration.
    const endTime = endDuration > 0 ? endDuration : outgoing.duration;
    let media;
    let source;
    let gain;
    let startAt;
    let offset;
    let confirmedPlayback = false;
    let sourceStarted = false;
    let seamScheduled = false;
    let seeks = 0;
    let lastSeek = -Infinity;
    let pausedAt = 0;
    let silenced = null;
    let silencedWas = false;
    let timer;
    let watchdog;
    let trimTimer;
    let advanced = false;

    const audiblePosition = () => offset + Math.max(0, outputTime(audio) - startAt);

    function restoreSilenced() {
      if (!silenced) return;
      // A player-level mute the listener set after the handoff is theirs.
      if (!player.isMuted?.()) silenced.muted = silencedWas;
      silenced = null;
    }

    function silence(element) {
      if (!element) return;
      if (silenced !== element) {
        restoreSilenced();
        silenced = element;
        silencedWas = element.muted;
      }
      element.muted = true;
    }

    function restoreMedia() {
      restoreSilenced();
      media = null;
    }

    function stop(preservePosition = false) {
      if (control.signal.aborted) return;
      control.abort();
      clearTimeout(watchdog);
      clearTimeout(trimTimer);
      clearInterval(timer);
      if (preservePosition && source && media && trackId(player) === to && !sharedTimeline(player, media) &&
          media.readyState >= 1 && durationMatches(media.duration, clip.duration, clip.timing)) {
        // A late native reset must not replay parts already heard on the bridge.
        const target = Math.min(clip.duration - 0.05, audiblePosition());
        if (media.currentTime < target - SYNC_TOLERANCE) {
          try { media.currentTime = target; } catch {}
        }
      }
      if (sourceStarted) {
        const now = audio.currentTime;
        try {
          gain.gain.cancelScheduledValues(now);
          if (now < startAt) {
            gain.gain.setValueAtTime(0, now);
            source.stop(now);
          } else {
            gain.gain.setTargetAtTime(0, now, 0.002);
            source.stop(now + 0.012);
          }
        } catch {}
      } else {
        source?.disconnect();
        gain?.disconnect();
      }
      restoreMedia();
      if (handoff?.stop === stop) handoff = null;
    }

    function startBridge(volume, when, position = 0) {
      offset = Math.max(position, trimSilence ? clip.trim : 0);
      startAt = when;
      const node = audio.createBufferSource();
      const level = audio.createGain();
      source = node;
      gain = level;
      node.buffer = clip.buffer;
      node.connect(level).connect(audio.destination);
      node.onended = () => {
        node.disconnect();
        level.disconnect();
        if (source === node) stop(true);
      };
      level.gain.setValueAtTime(0, startAt);
      level.gain.linearRampToValueAtTime(volume, startAt + 0.008);
      node.start(startAt, offset);
      sourceStarted = true;
      clearTimeout(watchdog);
      watchdog = setTimeout(() => stop(true), (Math.max(0, startAt - outputTime(audio)) +
        clip.buffer.duration - offset + 1) * 1000);
    }

    function cancelPendingBridge() {
      const pending = source;
      source = null;
      gain = null;
      sourceStarted = false;
      pending.stop(audio.currentTime);
      // A corrected end time should be able to schedule the seam again.
      if (!outgoing.ended) seamScheduled = false;
      clearTimeout(trimTimer);
      trimTimer = 0;
      advanced = false;
      clearTimeout(watchdog);
      watchdog = setTimeout(stop, TRACK_SWITCH_TIMEOUT_MS);
    }

    function advanceAtTrim() {
      if (control.signal.aborted || advanced) return;
      advanced = true;
      if (outgoing.ended) { armAdvanceWatchdog(); return; }
      if (trackId(player) !== from) return;
      if (sharedTimeline(player, outgoing)) { stop(); return; }
      const queueState = queue?.queue?.store?.getState?.()?.queue;
      if (queueState?.blockPlaybackAutostart || queueState?.repeatMode === "ONE") { stop(); return; }
      const finish = () => {
        try { outgoing.currentTime = Math.max(0, outgoing.duration - 0.05); } catch {}
        armAdvanceWatchdog();
      };
      const selected = queueSelection(queue);
      if (selected !== null && selected !== from && selected !== to) { stop(); return; }
      // The queue may already point at the next row before the player switches;
      // finishing the element makes it follow that selection, while nextVideo
      // would skip to the row after it.
      if (selected === to) { finish(); return; }
      if (queueSuccessor(queue, from)?.videoId !== to) { stop(); return; }
      if (typeof player.nextVideo === "function") {
        try { player.nextVideo(); armAdvanceWatchdog(); return; } catch {}
      }
      finish();
    }

    function armAdvanceWatchdog() {
      // If the player does not actually move to the next track, give the
      // native player back instead of playing the intro over it.
      trimTimer = setTimeout(() => {
        if (!control.signal.aborted && trackId(player) !== to) stop(true);
      }, TRACK_SWITCH_TIMEOUT_MS);
    }

    function onOutgoingTrack() {
      const remaining = outgoing.duration - outgoing.currentTime;
      const bridgeRendered = sourceStarted && audio.currentTime >= startAt;
      if (outgoing.muted || player.isMuted() || outgoing.volume <= 0 || outgoing.playbackRate !== 1 ||
          (!bridgeRendered && !trimEndSilence && player.isGaplessTransitionReady?.(to)) ||
          (outgoing.paused && !outgoing.ended && remaining > 0.015 && !advanced)) { stop(); return; }
      // At the natural end the element pauses just before `ended`. Drop any
      // scheduled seam and let the ended branch restart it, so a pause in the
      // seam window cannot play the buffered intro over a paused player.
      if (outgoing.paused && !outgoing.ended && !advanced) {
        if (source) cancelPendingBridge();
        return;
      }
      // The queue marks the next item selected before the old element reports
      // its ended event. Accept either row while the native clock catches up.
      // An unmounted selected row (scrolling the queue) is unknown, not an
      // interruption; only a concrete third track is on its way.
      const selected = queueSelection(queue);
      if (selected !== null && selected !== from && selected !== to) {
        if (!outgoing.ended) stop();
        return;
      }
      if (endTrim > 0 && !outgoing.ended) {
        // Start the next track where this one goes silent, then move the
        // player on at that same moment so the queue does not sit through
        // the gap. The bridge covers the player's own switch.
        const untilTrim = endTime - endTrim - outgoing.currentTime;
        const plannedStart = outputTime(audio) + Math.max(0, untilTrim) + SEAM_GUARD;
        if (source) {
          if (!advanced && audio.currentTime < startAt &&
              Math.abs(plannedStart - startAt) > 0.04) cancelPendingBridge();
          return;
        }
        const knownNext = selected === to || queueSuccessor(queue, from)?.videoId === to;
        if (!knownNext || seamScheduled || untilTrim > SEAM_LOOKAHEAD || outgoing.seeking ||
            outgoing.readyState < 3) return;
        seamScheduled = true;
        startBridge(outgoing.volume, Math.max(plannedStart, audio.currentTime + 0.006));
        trimTimer = setTimeout(advanceAtTrim,
          Math.max(0, (startAt - outputTime(audio)) * 1000 - 12));
        return;
      }
      const scheduledEnd = outputTime(audio) + remaining + SEAM_GUARD;
      if (source) {
        // A stall or duration correction can move the end of the track after
        // scheduling. Cancel before Web Audio renders the intro.
        if (!outgoing.ended && audio.currentTime < startAt &&
            (!hasBufferedEnd(outgoing) || Math.abs(scheduledEnd - startAt) > 0.04)) {
          cancelPendingBridge();
        }
        return;
      }
      const earliest = audio.currentTime + 0.006;
      if (outgoing.ended) {
        startBridge(outgoing.volume, earliest);
      } else if (!seamScheduled && remaining > 0 && remaining <= SEAM_LOOKAHEAD &&
          scheduledEnd >= earliest && hasBufferedEnd(outgoing)) {
        seamScheduled = true;
        startBridge(outgoing.volume, scheduledEnd);
      }
    }

    function claimNextMedia(nextMedia) {
      // Selection can change before the original element's clock resets.
      if (nextMedia.ended || (nextMedia === outgoing && nextMedia.currentTime > 0.35)) return false;
      if (nextMedia.readyState >= 1 && !durationMatches(nextMedia.duration, clip.duration, clip.timing)) return false;
      const foreignMute = nextMedia.muted && silenced !== nextMedia;
      restoreMedia();
      const nativeReady = !nextMedia.paused && (nextMedia.readyState >= 3 || nextMedia.currentTime > 0.035);
      if (foreignMute || player.isMuted() || nextMedia.volume <= 0 ||
          (nativeReady && (!source || audio.currentTime < startAt))) {
        stop();
        return false;
      }
      media = nextMedia;
      // Keep native audio muted until its clock matches the buffered intro.
      silence(media);
      if (control.signal.aborted) return false;
      if (!source) startBridge(media.volume, audio.currentTime + 0.012, media.currentTime);
      confirmedPlayback = false;
      return true;
    }

    function synchronize() {
      const current = trackId(player);
      if (audio.state !== "running" || isAd(player, queue) || queue?.queue?.blockPlaybackAutostart ||
          (VIDEO_ID.test(current ?? "") && current !== from && current !== to)) {
        stop();
        return;
      }
      if (current === from) {
        if (sharedTimeline(player, outgoing)) { stop(); return; }
        onOutgoingTrack();
        return;
      }
      if (current === to) {
        // The player has moved on; a pending trim must not skip the new track.
        clearTimeout(trimTimer);
        trimTimer = 0;
      }
      if (current !== to) return;
      const nextMedia = playerMedia(player);
      if (!canUsePlayer(player, nextMedia) || nextMedia.playbackRate !== 1) return;

      if (sharedTimeline(player, nextMedia)) { stop(); return; }
      if (nextMedia !== media && !claimNextMedia(nextMedia)) return;
      silence(media);
      if (player.isMuted?.() || media.volume <= 0 || media.playbackRate !== 1) { stop(); return; }
      if (pausedAt && media.paused && performance.now() - pausedAt > 120) {
        // The pause arrived before the muted intro finished taking over.
        stop(true);
        return;
      }
      if (media.paused || media.readyState < 2 || media.seeking || outputTime(audio) < startAt) return;
      if (!durationMatches(media.duration, clip.duration, clip.timing)) { stop(); return; }

      confirmedPlayback = true;
      const target = audiblePosition();
      const drift = target - media.currentTime;
      if (Math.abs(drift) <= SYNC_TOLERANCE) {
        if (media.readyState >= 3 && performance.now() - lastSeek >= 75) stop(true);
      } else if (seeks < 2 && performance.now() - lastSeek >= 140) {
        // Align against the audible clock while the element is muted. Native
        // buffering can reset a seek once, so keep the bridge alive through it.
        seeks++;
        lastSeek = performance.now();
        media.currentTime = Math.min(clip.duration - 0.05, target + 0.025);
        silence(media);
      }
    }

    function check() {
      try { synchronize(); } catch { stop(); }
    }

    function onMedia(event) {
      const current = trackId(player);
      if (event.target !== outgoing && event.target !== playerMedia(player)) return;
      if (event.type === "volumechange" && (current !== to || event.target !== media)) return;
      if (event.type === "volumechange" && gain && sourceStarted && audio.currentTime >= startAt) {
        // The bridge was started at the old level; keep it following the slider.
        gain.gain.setTargetAtTime(media.volume, audio.currentTime, 0.008);
      }
      if (current === from && event.type === "seeking" && !advanced) { stop(); return; }
      if (current === to && event.target === playerMedia(player) && !event.target.seeking) {
        if (event.type === "pause") {
          if (confirmedPlayback && event.target.readyState >= 3 && performance.now() - lastSeek > 140) {
            stop(true);
            return;
          }
          pausedAt = performance.now();
        } else if (event.type === "playing") {
          pausedAt = 0;
        }
      }
      if (current === to && source && event.type === "seeking" &&
          event.target.currentTime > 0.06 && performance.now() - lastSeek > 140 &&
          Math.abs(event.target.currentTime - audiblePosition()) > 0.65) {
        stop();
        return;
      }
      check();
    }

    handoff = { stop };
    const options = { capture: true, signal: control.signal };
    for (const name of ["ended", "playing", "waiting", "loadstart", "loadedmetadata", "seeking", "seeked", "pause", "volumechange"]) {
      document.addEventListener(name, onMedia, options);
    }
    const onAdStart = () => stop();
    const onVideoDataChange = () => {
      if (trackId(player) !== to) return;
      const next = playerMedia(player);
      // Only silence an element whose duration proves it is the next track;
      // a preloaded second video must not mute the outgoing tail.
      if (next && next.readyState >= 1 && !sharedTimeline(player, next) &&
          durationMatches(next.duration, clip.duration, clip.timing)) silence(next);
      check();
    };
    player.addEventListener?.("onAdStart", onAdStart);
    player.addEventListener?.("videodatachange", onVideoDataChange);
    control.signal.addEventListener("abort", () => {
      player.removeEventListener?.("onAdStart", onAdStart);
      player.removeEventListener?.("videodatachange", onVideoDataChange);
    }, { once: true });
    timer = setInterval(check, 18);
    watchdog = setTimeout(() => stop(true), TRACK_SWITCH_TIMEOUT_MS);
    check();
  }

  function tick() {
    if (handoff) return;
    const pair = readPair();
    if (!pair) { clearJob(); return; }
    const left = pair.media.duration - pair.media.currentTime;
    if (job && (job.key !== pair.key || job.media !== pair.media || job.source !== pair.media.currentSrc)) clearJob();
    if (!job && left <= PREPARE_SECONDS && left > 1 && !pair.media.seeking) {
      const pending = {
        key: pair.key, media: pair.media, source: pair.media.currentSrc,
        controller: new AbortController(), clip: null, tail: 0, tailDuration: 0,
      };
      job = pending;
      // Read the current track's response before preload can replace it with
      // the next track's response.
      const currentInfo = trimEndSilence
        ? audioInfo(pair.player.getPlayerResponse?.(), pair.from) : null;
      const signal = AbortSignal.any([pending.controller.signal, AbortSignal.timeout(29_000)]);
      void prepare(pair, signal).then((clip) => {
        if (job !== pending || signal.aborted || !clip) return;
        pending.clip = clip;
        if (!currentInfo) return;
        // The tail only decides whether the transition can start early, so it
        // runs after the head is ready rather than holding it up.
        void currentTail(pair, currentInfo, getContext(), signal).then((tail) => {
          if (job === pending && !signal.aborted && tail) {
            pending.tail = tail.seconds;
            pending.tailDuration = tail.duration;
          }
        }).catch(() => {});
      }).catch(() => {});
    }
    if (!job?.clip || job.used || context?.state !== "running" || pair.media.seeking) return;
    const endGap = trimEndSilence && job.tail >= MIN_END_SILENCE
      ? Math.max(0, job.tail - END_SILENCE_MARGIN) : 0;
    // Without a long tail to cut, let the player's own gapless transition win.
    if (!endGap && pair.player.isGaplessTransitionReady?.(pair.to)) return;
    if (left <= ARM_SECONDS + endGap) {
      job.used = true;
      armHandoff(pair, job.clip, endGap, job.tailDuration);
    } else if (left < ARM_SECONDS + endGap + 0.3) {
      return 40;
    }
  }

  function teardown() {
    lifecycle.abort();
    handoff?.stop();
    clearJob();
    clearTimeout(timer);
    observer?.disconnect();
    formatsByTrack.clear();
    mediaHistory.length = 0;
    cachedHead = null;
    cachedTail = null;
    if (window.fetch === observePlayerResponses) window.fetch = originalFetch;
    if (context && context.state !== "closed") void context.close().catch(() => {});
  }

  if (typeof AudioContext !== "function" || typeof AbortSignal.any !== "function") return;
  window.fetch = observePlayerResponses;
  watchMediaRequests(performance.getEntriesByType("resource"));
  try {
    observer = new PerformanceObserver((list) => watchMediaRequests(list.getEntries()));
    observer.observe({ type: "resource" });
  } catch { observer = null; }

  const options = { signal: lifecycle.signal };
  window.addEventListener("pointerdown", resumeContext, options);
  window.addEventListener("keydown", resumeContext, options);
  window.addEventListener("pagehide", (event) => {
    if (!event.persisted) teardown();
    else { handoff?.stop(); clearJob(); }
  }, options);
  window.addEventListener("message", (event) => {
    if (event.source !== window || event.origin !== location.origin || event.data?.id !== ID) return;
    if (event.data.type === "ytmod-settings") {
      trimSilence = event.data.settings?.trimSilence !== false;
      trimEndSilence = event.data.settings?.trimEndSilence === true;
    }
    if (event.data.type === "ytmod-ext" && event.data.action === "disable") teardown();
  }, options);
  window.postMessage({ type: "ytmod-settings-request", id: ID }, location.origin);

  function update() {
    let interval;
    try { interval = tick(); } catch { handoff?.stop(); clearJob(); }
    if (!lifecycle.signal.aborted) timer = setTimeout(update, interval ?? 300);
  }
  update();
})();
