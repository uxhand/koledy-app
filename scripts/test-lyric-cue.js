const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const root=path.join(__dirname,"../public");
const html=fs.readFileSync(path.join(root,"index.html"),"utf8"),tv=fs.readFileSync(path.join(root,"tv.html"),"utf8");
const ctx=vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(root,"data/timeline.js"),"utf8"),ctx);
const timeline={duration:16,boundaries:[8],lines:[{start:0,end:4,verse:1,block:0,pass:0,first:0,last:1,sourceStart:0,sourceEnd:4},{start:4,end:8,verse:1,block:0,pass:0,first:1,last:2,sourceStart:4,sourceEnd:8},{start:8,end:12,verse:2,block:1,pass:0,first:0,last:1,sourceStart:0,sourceEnd:4},{start:12,end:16,verse:2,block:1,pass:0,first:1,last:2,sourceStart:4,sourceEnd:8}]};
const cue=(position,bpm=90,beats=4,stopAt=Infinity)=>ctx.lyricCue(timeline,position,bpm,beats,stopAt);
assert.equal(cue(2.99).active,0);
assert.equal(cue(3.01).active,1,"about one beat ahead at ordinary tempo");
assert.equal(cue(3.01).current,0,"actual line unchanged");
assert.equal(cue(7.5,90,4,8).active,1,"no highlight through pending interlude");
assert.equal(cue(7.5,90,4).active,2,"advance normally when interlude is disabled");
assert.equal(cue(8.01).active,2);
assert.equal(cue(15.99).active,3,"last phrase never wraps");
assert.equal(cue(2,120,4).nextAt,2.9,"fast tempo has readable 550 ms lead");
assert(Math.abs(cue(2,60,4).nextAt-3.05)<1e-8,"slow tempo capped at 950 ms");
assert.equal(cue(2,90,6).nextAt,2.5,"6/8 uses dotted beat timing");
const short={duration:2,lines:[{start:0,end:.25},{start:.25,end:2}],boundaries:[]};
assert.equal(ctx.lyricCue(short,.1,90,4).active,0);assert.equal(ctx.lyricCue(short,.13,90,4).active,1,"short pickups keep at least half the actual duration");
assert.equal(ctx.lyricCue({lines:[],duration:0},0,90,4).active,-1);
// Exercise the actual outgoing TV payload: the visual cue advances, not notes or measure.
let sent;
Object.assign(ctx,{timeline,scoreBeats:3.01,bpm:90,beats:4,interludeEnabled:true,interludeDone:new Set(),playing:true,counting:false,interludeRemaining:0,selectedStart:-1,
 ch:{publish(name,msg){sent=msg;return Promise.resolve()}},sc:{childNodes:[]},y:0,y0:0,endY:-100,tv:{clientWidth:100},K:[{id:"s",measureStarts:[0,4,8]}],cur:"s",pol:0,flats:false,dbl:false,bpl:2,hideTVChords:false,tvTextScale:1,sessionWithoutTV:false,showIntroPanel:()=>false,displayedMeter:()=>"4/4",ov:{textContent:"",className:"ov"},tvCast:null,lastH:"",lastM:"",metroPulseAt:0,metroPulsePeriod:0,metroFirstPulseAt:0,interludeTotalBars:4,held:false});
function get(text,start,end){return text.slice(text.indexOf(start),text.indexOf(end,text.indexOf(start)))}
vm.runInContext(get(html,"function musicalLine(","function syncTimeline(")+get(html,"function pushTV(","function parsePilotTicket("),ctx);
ctx.pushTV(true);assert.equal(sent.activeLine,1);assert.equal(sent.layoutLine,0);assert.equal(sent.scoreMeasure,0);assert.equal(sent.scoreBeats,3.01);
ctx.scoreBeats=2;ctx.pushTV(true);assert.equal(sent.activeLine,0);assert.equal(sent.lyricCue.line,1);assert(Math.abs(sent.lyricCue.afterMs-667)<=1);
ctx.scoreBeats=7.8;ctx.pushTV(true);assert.equal(sent.activeLine,1);assert.equal(sent.lyricCue,null);
ctx.playing=false;ctx.pushTV(true);assert.equal(sent.activeLine,-1);assert.equal(sent.lyricCue,null);
// TV schedules only the next visual change using the server's message age.
let highlighted=-1,timerFn=null,delay=null;
const rows=Array.from({length:4},(_,i)=>({classList:{toggle(name,on){if(on)highlighted=i}}}));
const remote=vm.createContext({sc:{querySelectorAll:()=>rows},lastLayoutData:null,layoutScreen(){},setTimeout(fn,ms){timerFn=fn;delay=ms;return 1},clearTimeout(){timerFn=null}});
vm.runInContext(get(tv,"var lyricCueTimer=","// Animate independently"),remote);
assert.equal(remote.lyricCueWait({afterMs:800},{publishedAt:10000,serverAt:10300,transitMs:100}),450);
assert.equal(remote.lyricCueWait({afterMs:800},{publishedAt:10000,serverAt:10900,transitMs:100}),0);
assert.equal(remote.lyricCueWait({afterMs:800},{publishedAt:10000,serverAt:15000}),null);
const state={playing:true,activeLine:0,layoutLine:0,lyricCue:{line:1,afterMs:800}};
remote.lastLayoutData=state;remote.updateLyricCue(state,{publishedAt:10000,serverAt:10300,transitMs:100});
assert.equal(highlighted,0);assert.equal(delay,450);timerFn();assert.equal(highlighted,1);assert.equal(state.layoutLine,0);
const stop={playing:false,activeLine:-1};remote.updateLyricCue(stop,{});assert.equal(timerFn,null);
const interlude={playing:true,activeLine:-1,interlude:2,lyricCue:{line:0,afterMs:700}};remote.updateLyricCue(interlude,{publishedAt:0,serverAt:0});assert.equal(timerFn,null);
console.log("Lyric read-ahead: tempo, short phrases, interludes, actual measure, TV message age and cancellation verified");
