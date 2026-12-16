// Run with node scripts/test-next-up.cjs
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const read = file => fs.readFileSync(path.join(__dirname, "../src", file), "utf8");
const track = (videoId, title, selected = false) => ({playlistPanelVideoRenderer: {
  videoId, selected, title: {runs:[{text:title}]}, shortBylineText:{simpleText:"Julia Wolf"},
  thumbnail:{thumbnails:[{url:"cover"}]}, lengthText:{simpleText:"2:25"},
}});
const song = track("zH5N2vVsevA", "lamb (feat. Kellin Quinn)");
const video = track("S6XpZqs6WY4", "lamb video");
const wrapped = {playlistPanelVideoWrapperRenderer:{
  primaryRenderer:song, counterpart:[{counterpartRenderer:video}],
}};
const first = track("first","First",true);
const queue = {data:[first,{},wrapped,...[1,2,3,4,5].map(n=>track(String(n),"Track "+n))]};
let id = "first";
const ctx = vm.createContext({
  window:{addEventListener(){}}, MutationObserver:class {observe(){}},
  document:{
    querySelector:q=>q==="ytmusic-player-queue"?queue:q==="#movie_player"?{getVideoData:()=>({video_id:id})}:null,
    querySelectorAll:()=>[], documentElement:{classList:{contains:()=>false}},
  },
});
vm.runInContext(read("content/public-api.js"),ctx);
const panel = read("aurora-lyrics/11-fullscreen-next-up.jsfrag");
const chip = read("extensions/next-up.js");
vm.runInContext(panel.slice(0,panel.indexOf("  function renderFsNextUp")) +
  chip.slice(chip.indexOf("  function textOf("),chip.indexOf("  /* ---- the chip")), ctx);
const player = ctx.window.YTMod.player;
function expectNext(title,videoId) {
  const items = ctx.fsNextUpItems();
  assert.equal(items.length,4);
  assert.equal(items[0].title,title);
  assert.equal(items[0].artist,"Julia Wolf");
  assert.equal(items[0].thumb,"cover");
  assert.equal(ctx.readNext().title,title);
  assert.equal(player.getNextTrack().videoId,videoId);
}
expectNext("lamb (feat. Kellin Quinn)","zH5N2vVsevA");
assert.equal(ctx.fsNextUpItems()[1].title,"Track 1");
first.playlistPanelVideoRenderer.selected = false;
song.playlistPanelVideoRenderer.selected = true;
id = "S6XpZqs6WY4";
expectNext("Track 1","1");
song.playlistPanelVideoRenderer.selected = false;
expectNext("Track 1","1");
id = "";
video.playlistPanelVideoRenderer.selected = true;
expectNext("Track 1","1");
queue.data = [wrapped];
assert.equal(ctx.fsNextUpItems().length,0);
assert.equal(ctx.readNext(),null);
console.log("Next Up passed for paired tracks before and during playback, Video ID fallback and queue end");
