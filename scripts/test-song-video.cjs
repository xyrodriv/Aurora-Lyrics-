// Run with node scripts/test-song-video.cjs. No network or browser storage.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const read = file => fs.readFileSync(path.join(__dirname, "../src/aurora-lyrics", file + ".jsfrag"), "utf8");
const sources = read("14-lyrics-sources");
const loaders = read("13-loading-scroll");
const song = "v:zH5N2vVsevA", video = "v:S6XpZqs6WY4";
const row = (key, mode) => ({ playlistPanelVideoRenderer: {
  title: {runs:[{text:mode === "ATV" ? "lamb" : "official video"}]},
  shortBylineText:{runs:[{text:"Julia Wolf"}]}, lengthText:{simpleText:mode === "ATV" ? "2:25" : "2:39"},
  videoId: key.slice(2), navigationEndpoint: { watchEndpoint: {
    watchEndpointMusicSupportedConfigs: { watchEndpointMusicConfig: { musicVideoType: "MUSIC_VIDEO_TYPE_" + mode } },
  } },
} });
const pair = { primaryRenderer: row(song, "ATV"), counterpart: [{counterpartRenderer: row(video, "OMV")}] };
const queue = { data: [{playlistPanelVideoWrapperRenderer: pair}] };
const calls = [], renders = [];
let answer = null;
const noop = () => {};
const ctx = vm.createContext({
  document: {querySelector: selector => selector === "ytmusic-player-queue" ? queue : null},
  setTimeout, clearTimeout, SPICY_PENDING: Symbol(), SPICY_SDK_SOFT_DEADLINE_MS: 80,
  SPICY_SDK_TAIL_WAIT_MS: 100, trackVideoId: track => track.videoId,
  findPlayerVideo: () => ({}), getTrackKey: track => "v:" + track.videoId,
  getCurrentTrack: () => ctx.track, editorPreviewDraft: null,
  window: { YTMod: { player: { isPlaying: () => true, getPositionMs: () => 0 } } },
  communityViewHours: new Map(), communityViewSentFor: "", AURORA_COMMUNITY_API: "https://example.invalid",
  lastObservedTrackKey: "", searchPanelEl: null, manualLyricsTrackKey: "", pendingSongCacheClear: null,
  prefetchAbort: null, adBreakNoteLookup: noop, prefetchNextTrackArt: noop, refreshTrack: noop,
  refreshFileTabState: noop, loadVideoOffsetForTrack: noop, getSavedLyricsFile: async () => null,
  fetch: async url => { views.push(url); return {ok:true}; },
  currentTrackKey: song, trackRequestSeq: 0, activeTrackAbort: null, AbortController,
  pendingSpicyCredits: null, prefetchedLyrics: new Map(),
  refreshEmptyRequest: noop, showLyricsSkeleton: noop, amllShowSkeleton: noop,
  getManualLyricsPersistent: () => null, alLog: noop, alWarn: noop,
  fetchCommunityLyrics: async track => { calls.push(track.videoId); return answer; },
  parseTTML: xml => [xml], extractSongwriters: () => [],
  parseLRC: text => [text], lyricsfileArtistName: () => "",
  refreshExportButton: noop, adBreakNoteResult: noop,
  applyParsedLyrics: lines => { renders.push([lines[0], ctx.currentProvider, ctx.currentCommunityUploadId]); return true; },
});
const views = [];
function part(file, start, end) {
  const src = read(file);
  const a = src.indexOf(start), b = end ? src.indexOf(end,a) : src.length;
  assert(a >= 0 && b > a);
  return src.slice(a,b);
}
vm.runInContext(
  part("11-fullscreen-next-up", "  function fsQueueText(", "  function fsQueueThumb(") +
  part("12-track-offset-sync", "  function playbackModeHint(", "  function getActiveOffsetMs(") +
  part("19-animation-modes","  function recordCommunitySyncView()", "  function housekeeping()") +
  part("15-prefetch-search", "  async function syncTrackLyrics(") +
  loaders.slice(loaders.indexOf("  function loadTTML("), loaders.indexOf("  function unwrapUnisonResult")) +
  sources.slice(sources.indexOf("  function applyPrefetchedLyrics(")), ctx);

async function switchTo(key) {
  const saved = ctx.songForSwitch(ctx.currentTrackKey, key);
  assert.ok(saved);
  ctx.currentTrackKey = key;
  await ctx.fetchLRCLyrics({videoId:key.slice(2), durationMs:145000}, key, saved);
}

(async () => {
  for (const provider of ["Spicy Lyrics", "Unison", "LRCLIB"]) {
    calls.length = 0;
    answer = null;
    if (provider === "Spicy Lyrics") {
      ctx.pendingSpicyCredits = {attribution:{provider}, songwriters:["Writer"]};
      ctx.loadTTML("original", "external");
    } else ctx.loadLRCLyrics({syncedLyrics:"original"}, 145000, provider);
    assert.equal(ctx.songForSwitch(song, "v:abcdefghijk"), null);
    await switchTo(video);
    assert.deepEqual(renders.at(-1), ["original", provider, ""]);
    await switchTo(song);
    assert.deepEqual(calls, [video.slice(2)]);
    answer = {ttml:"video sync", attribution:{provider:"Aurora Community"}, uploadId:"video-only"};
    await switchTo(video);
    assert.deepEqual(renders.at(-1), ["video sync", "Aurora Community", "video-only"]);
    await switchTo(song);
    assert.deepEqual(renders.at(-1), ["original", provider, ""]);
    let resolve;
    answer = new Promise(done => { resolve = done; });
    const pending = switchTo(video);
    await switchTo(song);
    const count = renders.length;
    resolve({ttml:"late", attribution:{provider:"Aurora Community"}});
    await pending;
    assert.equal(renders.length, count);
    assert.deepEqual(calls, Array(3).fill(video.slice(2)));
  }
  vm.runInContext("playbackPairs.clear()", ctx);
  [pair.primaryRenderer, pair.counterpart[0].counterpartRenderer] =
    [pair.counterpart[0].counterpartRenderer, pair.primaryRenderer];
  assert.equal(ctx.pairedVideoKey(song), video);
  const tick = () => new Promise(resolve => setImmediate(resolve));
  const reset = () => vm.runInContext(`clearSongWork(); songLyrics = null; playbackPairs.clear();
    currentTrackKey = ""; lastObservedTrackKey = ""; currentCommunityUploadId = "";`, ctx);
  async function play(key) {
    ctx.track = {videoId:key.slice(2), title:key === song ? "lamb" : "video edit", durationMs:key === song ? 145000 : 159000};
    await ctx.syncTrackLyrics();
    await tick();
  }
  const spicy = {ttml:"song sync", attribution:{provider:"Spicy Lyrics"}, wordByWord:true};
  const lookups = [];
  let reply = spicy;
  ctx.requestSpicy = (track,key,controller) => {
    lookups.push({track,key,controller});
    return Promise.resolve(reply);
  };
  reset();
  answer = null;
  calls.length = 0;
  await play(video);
  assert.deepEqual(calls,[video.slice(2),song.slice(2)]);
  assert.equal(lookups[0].track.title, "lamb");
  assert.equal(lookups[0].track.artist, "Julia Wolf");
  assert.equal(lookups[0].track.durationMs,145000);
  assert.equal(lookups[0].key,song);
  assert.equal(ctx.hasMusicVideo(),true);
  const rows = queue.data;
  queue.data = [];
  await play(song);
  assert.equal(ctx.hasMusicVideo(),false);
  assert.equal(lookups.length,1);
  assert.equal(calls.length,2);
  queue.data = rows;

  reset();
  calls.length = lookups.length = 0;
  let finish;
  reply = new Promise(resolve => {finish = resolve;});
  await play(song);
  await play(video);
  assert.equal(lookups.length,1);
  assert.equal(lookups[0].controller.signal.aborted,false);
  const count = renders.length;
  finish(spicy);
  await tick();
  assert.equal(renders.length,count + 1);
  assert.equal(renders.at(-1)[0],"song sync");
  await play(song);
  assert.equal(lookups.length,1);
  assert.deepEqual(calls,[song.slice(2),video.slice(2)]);

  reset();
  calls.length = lookups.length = 0;
  ctx.fetchCommunityLyrics = async track => {
    calls.push(track.videoId);
    return {ttml:track.videoId, attribution:{provider:"Aurora Community"}, uploadId:track.videoId};
  };
  for (const key of [video,song,video,song,video]) {
    await play(key);
    assert.equal(ctx.currentCommunityUploadId,key.slice(2));
    ctx.recordCommunitySyncView();
    ctx.recordCommunitySyncView();
  }
  assert.equal(lookups.length,0);
  assert.equal(views.length,2);
  reset();
  ctx.fetchCommunityLyrics = async track => track.videoId === song.slice(2) ?
    {ttml:"borrowed", attribution:{provider:"Aurora Community"}, uploadId:"song-upload"} : null;
  await play(video);
  assert.equal(ctx.currentCommunityUploadId,"");
  ctx.recordCommunitySyncView();
  assert.equal(views.length,2);
  await play(song);
  assert.equal(ctx.currentCommunityUploadId,"song-upload");
  // The Video toggle can change before its queue metadata is ready.
  reset();
  queue.data = [];
  const select = ctx.document.querySelector;
  ctx.document.querySelector = selector => selector === "ytmusic-av-toggle" ? {
    hasAttribute: () => true,
    getAttribute: attr => String(attr === (ctx.track.videoId === video.slice(2) ?
      "is-video-playback-mode-selected" : "is-audio-playback-mode-selected")),
  } : select(selector);
  ctx.fetchCommunityLyrics = async track => { calls.push(track.videoId); return null; };
  reply = spicy;
  calls.length = lookups.length = 0;
  await play(song);
  assert.equal(ctx.hasMusicVideo(), false);
  await play(video);
  assert.equal(ctx.hasMusicVideo(), true);
  queue.data = rows;
  await new Promise(done => setTimeout(done, 160));
  assert.equal(lookups.length,1);
  assert.deepEqual(calls,[song.slice(2), video.slice(2)]);
  assert.equal(renders.at(-1)[0],"song sync");
  ctx.document.querySelector = select;
  reset();
  // An abandoned lookup must not render over an unrelated song.
  const before = renders.length;
  reply = new Promise(resolve => {finish = resolve;});
  await play(song);
  const abandoned = lookups.at(-1).controller;
  reply = {...spicy,ttml:"another song"};
  await play("v:12345678901");
  assert.equal(abandoned.signal.aborted, true);
  finish(spicy);
  await tick();
  assert.equal(renders.length, before+1);
  assert.equal(renders.at(-1)[0],"another song");
  console.log("Pairing, direct Video, pending Song switch, mode, credits and view deduplication passed");
})().catch(error => { console.error(error); process.exitCode = 1; });
