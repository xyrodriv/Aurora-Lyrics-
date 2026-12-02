(() => {
  "use strict";

  const ID = "snippet-gapless-playback";
  const PREPARE_SECONDS = 32;
  const START_SECONDS = 3.2;
  const TAIL_SECONDS = 5;
  const HEAD_SECONDS = 11;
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
  let cachedTail;
  let trimSilence = true;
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
      typeof player.mute === "function" && typeof player.unMute === "function" &&
      typeof player.isMuted === "function";
  }

  function readPair() {
    const player = document.querySelector("#movie_player");
    const media = playerMedia(player);
    if (!player || !canUsePlayer(player, media) || !Number.isFinite(media.duration) ||
        media.duration > MAX_DURATION_SECONDS || media.duration < TAIL_SECONDS ||
        media.paused || media.playbackRate !== 1 || player.isMuted() || media.muted ||
        media.volume <= 0) return null;
    if (!job && media.duration - media.currentTime > PREPARE_SECONDS) return null;

    const queue = document.querySelector("ytmusic-player-queue");
    const state = queue?.queue?.store?.getState?.();
    if (isAd(player, queue) || queue?.queue?.blockPlaybackAutostart ||
        state?.queue?.repeatMode === "ONE" || !Array.isArray(queue?.data)) return null;

    const from = trackId(player);
    const items = queue.data.map((row) => row?.playlistPanelVideoRenderer ??
      row?.playlistPanelVideoWrapperRenderer?.primaryRenderer?.playlistPanelVideoRenderer);
    const selected = items.findIndex((row) => row?.selected && row.videoId === from);
    if (selected < 0 || !VIDEO_ID.test(from ?? "")) return null;

    const next = items[selected + 1] ??
      (selected === items.length - 1 && state?.queue?.repeatMode === "ALL" ? items[0] : null);
    const endpoint = next?.navigationEndpoint?.watchEndpoint;
    const to = next?.videoId;
    if (!VIDEO_ID.test(to ?? "") || to === from || endpoint?.videoId !== to ||
        player.isGaplessTransitionReady?.(to)) return null;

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

  async function waitForRequests(pair, current, signal) {
    const started = performance.now();
    let retried = false;
    for (;;) {
      signal.throwIfAborted();
      const next = formatsByTrack.get(pair.to);
      if (next && performance.now() - next.time < RESPONSE_LIFETIME) {
        if (!next.info) return null;
        const history = observer ? mediaHistory : performance.getEntriesByType("resource");
        const tail = findTrackAudioRequest(current.formats, history);
        const head = findTrackAudioRequest(next.info.formats, history);
        if (tail && head) return {
          tail: { ...tail, reportedDuration: current.reportedDuration },
          head: { ...head, reportedDuration: next.info.reportedDuration },
        };
      } else if (!retried && performance.now() - started > 1600) {
        // An earlier automatic preload can be cached before we see its formats.
        // The player also supports preloading a track selected from the queue.
        retried = true;
        preload(pair, false);
      }
      await new Promise((resolve) => setTimeout(resolve, 180));
    }
  }

  function quietEdge(buffer, isHead) {
    const block = Math.round(buffer.sampleRate * 0.01);
    const limit = Math.min(Math.round(buffer.sampleRate * 0.75), buffer.length - block);
    const threshold = 10 ** (-72 / 20);
    const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i));
    for (let offset = 0; offset < limit; offset += block) {
      const from = isHead ? offset : buffer.length - offset - block;
      let energy = 0;
      for (const channel of channels) {
        for (let i = from; i < from + block; i++) energy += channel[i] * channel[i];
      }
      if (energy / (block * channels.length) >= threshold * threshold) return offset;
    }
    // Silence longer than the scan window may be an intentional part of the track.
    return 0;
  }

  function extractEdge(buffer, isHead) {
    const length = Math.min(buffer.length,
      Math.ceil((isHead ? HEAD_SECONDS : TAIL_SECONDS) * buffer.sampleRate));
    const start = isHead ? 0 : buffer.length - length;
    return {
      duration: buffer.duration, start, length, trim: quietEdge(buffer, isHead),
      channels: Array.from({ length: buffer.numberOfChannels },
        (_, i) => buffer.getChannelData(i).slice(start, start + length)),
    };
  }

  async function decodeEdges(request, includeHead, audio, signal) {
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
    if (decoded.duration < TAIL_SECONDS || decoded.duration > MAX_DURATION_SECONDS ||
        decoded.numberOfChannels > 2) return null;

    return {
      tail: extractEdge(decoded, false),
      head: includeHead ? extractEdge(decoded, true) : null,
    };
  }

  async function prepare(pair, signal) {
    const current = audioInfo(pair.player.getPlayerResponse?.(), pair.from);
    if (!current) return null;
    preload(pair, true);
    const requests = await waitForRequests(pair, current, signal);
    if (!requests) return null;
    const audio = getContext();
    const tail = cachedTail?.key === requests.tail.key ? cachedTail.clip
      : (await decodeEdges(requests.tail, false, audio, signal))?.tail;
    if (!tail || !durationMatches(pair.media.duration, tail.duration, requests.tail)) return null;
    const next = await decodeEdges(requests.head, true, audio, signal);
    if (!next) return null;
    signal.throwIfAborted();
    cachedTail = { key: requests.head.key, clip: next.tail };
    return {
      tail, head: next.head,
      tailTiming: { reportedDuration: requests.tail.reportedDuration, formatDuration: requests.tail.formatDuration },
      headTiming: { reportedDuration: requests.head.reportedDuration, formatDuration: requests.head.formatDuration },
    };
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

  function joinedAudio(audio, clips, position, shouldTrim) {
    const { tail, head } = clips;
    const rate = audio.sampleRate;
    const first = Math.round(position * rate) - tail.start;
    const last = tail.length - (shouldTrim ? tail.trim : 0);
    const headOffset = shouldTrim ? head.trim : 0;
    const tailFrames = last - first;
    if (first < 0 || tailFrames < rate * 0.10 || head.length <= headOffset) return null;

    const channelCount = Math.max(tail.channels.length, head.channels.length);
    const buffer = audio.createBuffer(channelCount, tailFrames + head.length - headOffset, rate);
    const fade = Math.min(tailFrames, Math.round(rate * 0.004));
    for (let i = 0; i < channelCount; i++) {
      const channel = buffer.getChannelData(i);
      channel.set((tail.channels[i] ?? tail.channels[0]).subarray(first, last));
      channel.set((head.channels[i] ?? head.channels[0]).subarray(headOffset), tailFrames);
      for (let j = 0; j < fade; j++) channel[j] *= j / fade;
      if (shouldTrim && tail.trim) {
        for (let j = 0; j < fade; j++) channel[tailFrames - fade + j] *= 1 - j / fade;
      }
    }
    return { buffer, tailTime: tailFrames / rate, headTime: headOffset / rate };
  }

  function startHandoff(pair, clips) {
    const audio = context;
    const { media, player, queue, from, to } = pair;
    const startAt = audio.currentTime + 0.09;
    const lead = startAt - outputTime(audio);
    const joined = joinedAudio(audio, clips, media.currentTime + lead, trimSilence);
    if (!joined || !(lead > 0 && lead < 0.4)) return false;

    const seamAt = startAt + joined.tailTime;
    const control = new AbortController();
    const source = audio.createBufferSource();
    const gain = audio.createGain();
    const originalVolume = player.getVolume?.();
    gain.gain.value = media.volume;
    source.buffer = joined.buffer;
    source.connect(gain).connect(audio.destination);

    let ownsMute = false;
    let ended = false;
    let nextPlaying = false;
    let syncSeek = false;
    let didSyncSeek = false;
    let ownedRate = 1;
    let smoothedDrift;
    let rateSetAt = 0;
    let stableSince = 0;
    let muteTimer;
    let syncTimer;
    let watchdog;

    function stop() {
      if (control.signal.aborted) return;
      control.abort();
      clearTimeout(muteTimer);
      clearTimeout(watchdog);
      clearInterval(syncTimer);
      if (Math.abs(media.playbackRate - ownedRate) < 0.011 && media.playbackRate !== 1) media.playbackRate = 1;
      if (ownsMute) {
        try { if (player.isMuted()) player.unMute(); } catch {}
        if (media.muted) media.muted = false;
      }
      try { source.stop(); } catch {}
      source.disconnect();
      gain.disconnect();
      if (handoff?.stop === stop) handoff = null;
    }

    function synchronize() {
      const current = trackId(player);
      if (isAd(player, queue) || audio.state !== "running" ||
          playerMedia(player) !== media ||
          !canUsePlayer(player, media) || (current !== from && (current !== to || !ended)) ||
          Math.abs(media.playbackRate - ownedRate) > 0.011) { stop(); return; }

      if (ownsMute) {
        if (!player.isMuted() || player.getVolume?.() !== originalVolume) { stop(); return; }
        if (!media.muted) media.muted = true;
      }

      if (current === from && !ended && (media.paused || player.isGaplessTransitionReady?.(to))) {
        stop(); return;
      }
      if (current !== to || !nextPlaying || media.readyState < 2 || media.paused || syncSeek) return;
      if (!durationMatches(media.duration, clips.head.duration, clips.headTiming)) { stop(); return; }

      const sinceSeam = outputTime(audio) - seamAt;
      if (sinceSeam < 0) return;
      const target = joined.headTime + sinceSeam;
      if (!didSyncSeek && target - media.currentTime > 0.075) {
        didSyncSeek = true;
        syncSeek = true;
        media.currentTime = target + 0.025;
        return;
      }

      // Let the muted video catch up while audio stays on the original clock.
      const drift = target - media.currentTime;
      smoothedDrift = smoothedDrift === undefined ? drift : smoothedDrift * 0.72 + drift * 0.28;
      const now = performance.now();
      if (Math.abs(smoothedDrift) < 0.024 && Math.abs(drift) < 0.035) {
        stableSince ||= now;
        if (now - stableSince >= 90) { stop(); return; }
      } else {
        stableSince = 0;
      }
      if (now - rateSetAt >= 115) {
        const rate = Math.min(1.20, Math.max(0.86, 1 + smoothedDrift * 2.5));
        if (Math.abs(ownedRate - rate) > 0.025) {
          media.playbackRate = rate;
          ownedRate = media.playbackRate;
          rateSetAt = now;
        }
      }
    }

    function onMedia(event) {
      if (event.target !== media) return;
      const current = trackId(player);
      switch (event.type) {
        case "ended":
          if (current === from) ended = true;
          break;
        case "playing":
          if (current === to) nextPlaying = true;
          break;
        case "seeked":
          if (current === to) syncSeek = false;
          break;
        case "seeking":
          if (current !== to || !syncSeek) stop();
          break;
        case "pause":
          if (!media.ended && (current === from || nextPlaying)) stop();
          break;
      }
    }

    handoff = { stop };
    for (const name of ["ended", "playing", "seeking", "seeked", "pause"]) {
      document.addEventListener(name, onMedia, { capture: true, signal: control.signal });
    }
    player.addEventListener?.("onAdStart", stop);
    control.signal.addEventListener("abort", () => player.removeEventListener?.("onAdStart", stop), { once: true });
    source.onended = stop;
    muteTimer = setTimeout(() => {
      if (media.paused || media.seeking || media.muted || player.isMuted() ||
          player.getVolume?.() !== originalVolume || trackId(player) !== from ||
          isAd(player, queue) || player.isGaplessTransitionReady?.(to)) { stop(); return; }
      ownsMute = true;
      try { player.mute(); } catch { stop(); return; }
      if (!media.muted) media.muted = true;
    }, Math.max(0, lead * 1000 - 2));
    syncTimer = setInterval(() => {
      try { synchronize(); } catch { stop(); }
    }, 23);
    watchdog = setTimeout(stop, (lead + joined.buffer.duration + 0.5) * 1000);
    try { source.start(startAt); } catch { stop(); return false; }
    return true;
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
        controller: new AbortController(), clips: null,
      };
      job = pending;
      const signal = AbortSignal.any([pending.controller.signal, AbortSignal.timeout(13_000)]);
      void prepare(pair, signal).then((clips) => {
        if (job === pending && !signal.aborted) pending.clips = clips;
      }).catch(() => {});
    }
    const clips = job?.clips;
    if (clips && !job.used && context?.state === "running" &&
        !pair.media.seeking && pair.media.readyState >= 3 &&
        durationMatches(pair.media.duration, clips.tail.duration, clips.tailTiming)) {
      const audioLeft = clips.tail.duration - pair.media.currentTime;
      if (audioLeft <= START_SECONDS && audioLeft >= 0.45) job.used = startHandoff(pair, clips);
    }
  }

  function teardown() {
    lifecycle.abort();
    handoff?.stop();
    clearJob();
    clearInterval(timer);
    observer?.disconnect();
    formatsByTrack.clear();
    mediaHistory.length = 0;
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
    if (event.data.type === "ytmod-settings") trimSilence = event.data.settings?.trimSilence !== false;
    if (event.data.type === "ytmod-ext" && event.data.action === "disable") teardown();
  }, options);
  window.postMessage({ type: "ytmod-settings-request", id: ID }, location.origin);

  function update() {
    try { tick(); } catch { handoff?.stop(); clearJob(); }
  }
  timer = setInterval(update, 300);
  update();
})();
