// Run with node scripts/test-global-timing.cjs. No network or production storage.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const fragment = name => fs.readFileSync(path.resolve(__dirname, "../src/aurora-lyrics", name+".jsfrag"),"utf8");
const sync = fragment("12-track-offset-sync");
const events = fragment("17-lyric-events");
const settings = fragment("04-state-settings");
function part(src, start, end) {
  const a = src.indexOf(start), b = src.indexOf(end,a+1);
  assert(a !== -1 && b > a, start);
  return src.slice(a,b);
}
const post = [], published = [];
const node = () => ({classList:{toggle(){}},value:"",dataset:{}});
const state = vm.createContext({
  document:{querySelectorAll:()=>[],documentElement:node()},
  window:{YTMod:{bus:{emit(topic,payload){published.push([topic,payload.offsetMs])}}}},
  clamp:(n,a,b)=>Math.min(b,Math.max(a,n)),
  currentSettings:{globalOffsetMs:0},offsetVideoMs:300,offsetSongMs:-100,activeOffsetMode:"video",editingOffsetMode:"video",
  currentProvider:"Unison",editorPreviewDraft:null,communityOffsetManual:false,communityOffsetReported:new Set(),communityOffsetBusy:false,communityOffsetLoading:false,
  communityOffsetTrackHasNoVideo:()=>false,currentCommunityOffset:()=>null,communityOffsetIdentity:null,
  currentTrackKey:"test",communityOffsetTrackKey:"test",getCurrentTrack:()=>({videoId:"abcdefghijk"}),
  communityOffsetName:node(),communityOffsetAccount:node(),communityOffsetPostButton:node(),
  communityOffsetUndoButton:node(),communityOffsetReportButton:node(),communityOffsetStatus:node(),
  communityOffsetNotice:"",communityOffsetNoticeError:false,communityOffsetData:{},communityOffsetTokens:{},
  communityOffsetErrorInfo:null,communityOffsetError:null,communityOffsetErrorRenderedRef:"",communityOffsetLoadError:false,
  paintCommunityOffsetIdentity(){},closeCommunityOffsetGuide(){state.closed=true},
  AURORA_COMMUNITY_API:"https://example.invalid",
  async communityOffsetRequest(url,opts){
    post.push(JSON.parse(opts.body));
    return {response:{ok:true},body:{ok:true,data:{offset:{id:"test",mode:"video",offsetMs:300}}}};
  }
});
vm.runInContext([
  part(sync,"  function formatOffset(ms)", "  // Auto-select"),
  part(sync,"  function refreshVideoOffsetControl()", "  // A native range"),
  part(sync,"  function renderCommunityOffsetUI()", "  // Only the video slot"),
  part(sync,"  function communityOffsetPostReady()", "  async function undoCommunityOffset()"),
  part(sync,"  function retryCommunityOffsetAction()", "  function showLyricsMessage("),
  part(events,"  function publishSyncState()", "  /* A browser refresh"),
  "function apply(value) {const previousGlobalOffset=currentSettings.globalOffsetMs;currentSettings.globalOffsetMs=value;",
  "refreshGlobalTiming(previousGlobalOffset);}",
  part(settings,"  const finite =","  function applySettings(")
].join("\n"),state);
(async()=>{
  assert.equal(state.communityOffsetPostReady(),true);
  for(const delta of [-300,120,-80]){
    state.apply(delta);
    assert.equal(state.closed,true);
    assert.equal(state.getOffsetForLine(),300+delta);
    assert.equal(state.getOffsetForPosition(),300+delta);
    assert.deepEqual(published.at(-1),["lyrics:sync",300+delta]);
    assert.equal(state.getActiveOffsetMs(),300);
    assert.equal(state.communityOffsetPostButton.disabled,true);
    assert.match(state.communityOffsetStatus.textContent,/0 ms/);
    await state.postCommunityOffset();
    state.communityOffsetErrorInfo={action:"post"};
    state.retryCommunityOffsetAction();
    assert.equal(post.length,0);
    state.activeOffsetMode="song";
    assert.equal(state.getOffsetForPosition(),delta-100);
    state.activeOffsetMode="video";
    state.editorPreviewDraft={};
    assert.equal(state.getOffsetForPosition(),0);
    assert.equal(state.getOffsetForLine(),0);
    state.editorPreviewDraft=null;
  }
  state.apply(0);
  assert.equal(state.communityOffsetPostButton.disabled,false);
  await state.postCommunityOffset();
  assert.equal(post.length,1);
  assert.equal(post[0].offsetMs,300);
  console.log("Global timing, PiP, preview, posting and retry checks passed");
})().catch(e=>{console.error(e);process.exitCode=1});
