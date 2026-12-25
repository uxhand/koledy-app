const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const root=path.join(__dirname,"../public");
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const get=(start,end)=>html.slice(html.indexOf(start),html.indexOf(end,html.indexOf(start)));
class Element{
 constructor(){this.children=[];this._text="";}
 set textContent(value){this._text=value;this.children=[]}
 get textContent(){return this._text}
 appendChild(node){node.parentNode=this;this.children.push(node)}
 setAttribute(name,val){this[name]=val}
}
const document={createElement:()=>new Element()};
const ctx=vm.createContext({window:{},document,Date,Set});
vm.runInContext(fs.readFileSync(path.join(root,"data/interlude.js"),"utf8"),ctx);
const V=ctx.window.InterludeView,now=10000;
for(const total of [2,4]){
 const overlay=new Element(),clock=V.clock({interlude:total,interludeTotalBars:total,interludeRemainingBars:total,interludeAt:now,interludeBarMs:3000,meter:"3/4",beats:3,bpm:60},now);
 assert.equal(clock.remaining,total);assert.equal(clock.options.totalBars,total);
 V.paintClock(overlay,clock,now);assert.equal(overlay.__interludeView.items.length,3);assert.equal(overlay.__interludeView.label.textContent,"Takt 1 z "+total);assert.equal(overlay.__interludeView.title.textContent,"Przygrywka");
 V.paintClock(overlay,clock,now+1000);assert.equal(overlay.__interludeView.items[1].className,"current");
 V.paintClock(overlay,clock,now+2000);assert.equal(overlay.__interludeView.items[2].className,"current");
 V.paintClock(overlay,clock,now+3000);assert.equal(overlay.__interludeView.items[0].className,"current");assert.equal(overlay.__interludeView.label.textContent,"Takt 2 z "+total);
}
const compound=new Element(),compoundClock=V.clock({interlude:2,interludeTotalBars:2,interludeRemainingBars:2,interludeAt:now,interludeBarMs:2000,interludePulseAt:now+200,interludePulseIndex:0,introPulseStartAt:now+200,meter:"6/8",beats:6,bpm:60},now);
V.paintClock(compound,compoundClock,now);assert.equal(compound.__interludeView.items.length,2);assert(compound.__interludeView.items.every(x=>x.className===""));
V.paintClock(compound,compoundClock,now+200);assert.equal(compound.__interludeView.items[0].className,"current");
V.paintClock(compound,compoundClock,now+1200);assert.equal(compound.__interludeView.items[1].className,"current");
assert.equal(V.clock({interlude:4},now).options.totalBars,4,"legacy four-bar message");
assert.equal(V.clock({countIn:2,interludeTotalBars:4},now).options.totalBars,2,"count-in unchanged");
assert.equal(V.clock({introActive:true,interludeTotalBars:4},now).options.totalBars,1);
const overlay=new Element(),pilot=vm.createContext({
 playing:true,dragPointer:null,last:0,bpm:60,beats:4,v4Tab:"backing",timeline:{boundaries:[4,40],duration:100},
 beatLength(){return pilot.beats===6?3:pilot.beats},ov:overlay,requestAnimationFrame(){return 1},apply(){},showSyncedWindow(){},stopClicks(){},releaseScreenWake(){},
 metroPulseAt:0,metroPulsePeriod:1000,metroPulseIndex:0,metroFirstPulseAt:0,primaryBeats(){return pilot.beats===6?2:pilot.beats},displayedMeter(){return pilot.beats+"/4"},InterludeView:V,
 ui:{interlude:new Element()},I18n:{text:s=>s}
});
vm.runInContext(get("let scoreBeats=0;","function startScroll("),pilot);
for(const meter of [3,4])for(const mode of ["click","backing"]){
 const total=mode==="backing"?2:4;
 Object.assign(pilot,{beats:meter,v4Tab:mode,last:0,playing:true,timeline:{boundaries:[meter,40],duration:100}});
 vm.runInContext("scoreBeats=beats-1;interludeRemaining=0;interludeDone.clear();paintInterludeButton();tick(1000)",pilot);
 assert.equal(pilot.ui.interlude.textContent,"Przygrywka "+total+" takty");
 assert.equal(vm.runInContext("interludeTotalBars",pilot),total);
 assert.equal(vm.runInContext("interludeRemaining",pilot),meter*total);
 assert.equal(overlay.__interludeView.items.length,meter);
 // Switching tabs during an interlude doesn't shorten/extend that interlude.
 pilot.v4Tab=mode==="click"?"backing":"click";
 vm.runInContext("tick(2000)",pilot);
 assert.equal(vm.runInContext("interludeRemaining",pilot),meter*total-1);
 assert.equal(vm.runInContext("interludeTotalBars",pilot),total);
 vm.runInContext("tick(1000+beats*interludeTotalBars*1000)",pilot);
 assert.equal(vm.runInContext("interludeRemaining",pilot),0);
 assert.equal(vm.runInContext("scoreBeats",pilot),meter);
}
console.log("2/4-bar mode-specific interlude timing, label, remote clock, count-in and mode-switch checks passed");

// A wczora z wieczora starts with no interlude in either mode, without
// changing the shared setting of other carols or removing manual control.
Object.assign(pilot,{stopAll(){},chooseCatalog(){},catalogOf(){return "pl"},savedSongs:{},
 Backing:{playbackMeter:s=>s.meter},renderTV(){},renderPilot(){},prepareBacking(){},window:{scrollTo(){}},
 resetBackingRoute(){},cur:"",dbl:false,pol:0,libOpen:false,subdivision:"quarter",bpl:2});
vm.runInContext(get("function goSong(","function stepSong("),pilot);
const special={id:"a-wczora-z-wieczora",meter:[3,4],bpm:60},ordinary={id:"other",meter:[3,4],bpm:60};
const bars=()=>vm.runInContext("interludeBarsForMode(v4Tab)",pilot);
for(const mode of ["click","backing"]){
 pilot.v4Tab=mode;pilot.playing=true;
 vm.runInContext("interludeForOtherSongs=null",pilot);
 pilot.goSong(special);pilot.last=0;pilot.timeline={boundaries:[3,40],duration:100};
 vm.runInContext("scoreBeats=2;interludeRemaining=0;interludeDone.clear();paintInterludeButton();tick(1000)",pilot);
 assert.equal(pilot.ui.interlude["aria-pressed"],"false");
 assert.equal(pilot.ui.interlude.textContent,"Brak przygrywki");
 assert.equal(vm.runInContext("interludeRemaining",pilot),0);
 assert.equal(vm.runInContext("scoreBeats",pilot),3);
 for(const expected of [2,4,0,2]){
  pilot.toggleSongInterlude();assert.equal(bars(),expected);
  assert.equal(pilot.ui.interlude["aria-pressed"],String(expected!==0));
 }
 pilot.goSong(ordinary);assert.equal(bars(),mode==="backing"?2:4);
 // The explicit three-state selection is shared by ordinary songs and modes.
 const next=bars()===2?4:0;
 pilot.toggleSongInterlude();assert.equal(bars(),next);
 pilot.v4Tab=mode==="click"?"backing":"click";assert.equal(bars(),next);
 pilot.goSong(special);assert.equal(bars(),0);
 pilot.goSong(ordinary);assert.equal(bars(),next);
}
// Per-song tempo and rhythmic defaults are applied in either playback mode.
const catalog=vm.runInNewContext(fs.readFileSync(path.join(root,"data/songs.js"),"utf8")+"\nK");
const slowCarol=catalog.find(s=>s.id==="gdy-sliczna-panna");
assert.equal(slowCarol.bpm,45);assert.equal(slowCarol.defaultSubdivision,"eighth");
for(const mode of ["click","backing"]){
 pilot.v4Tab=mode;pilot.goSong(slowCarol);assert.equal(vm.runInContext("bpm",pilot),45);assert.equal(pilot.subdivision,"eighth");
 pilot.goSong(ordinary);assert.equal(pilot.subdivision,"quarter");
}
pilot.savedSongs[slowCarol.id]={bpm:55,subdivision:"swing"};
pilot.goSong(slowCarol);assert.equal(vm.runInContext("bpm",pilot),55);assert.equal(pilot.subdivision,"swing");
delete pilot.savedSongs[slowCarol.id];
pilot.goSong(ordinary);
// Explicit choice schedules exactly the selected length in both modes.
for(const meter of [2,3,4,6])for(const mode of ["click","backing"])for(const expected of [0,2,4]){
 Object.assign(pilot,{v4Tab:mode,beats:meter,last:0,playing:true,timeline:{boundaries:[meter===6?3:meter,40],duration:100}});
 vm.runInContext("interludeChoice="+expected+";interludeEnabled=interludeChoice!==0;scoreBeats=beatLength()-1;interludeRemaining=0;interludeDone.clear();paintInterludeButton();tick("+(meter===6?1000/1.5:1000)+")",pilot);
 assert(Math.abs(vm.runInContext("interludeRemaining",pilot)-(meter===6?3:meter)*expected)<1e-7);
 assert.equal(pilot.ui.interlude.textContent,expected?"Przygrywka "+expected+" takty":"Brak przygrywki");
 if(expected){pilot.toggleSongInterlude();assert.equal(vm.runInContext("interludeTotalBars",pilot),expected,"active interlude keeps its original length")}
}
console.log("Three-state interlude cycle, song-specific default, duration and mode changes verified.");

// The pilot uses the selected playback clock and exact meter for lookahead,
// then uses the same boundary identifier while the interlude is active.
const scheduled=[],scheduler=vm.createContext({
 v4Tab:"backing",audioEnabled:true,playing:true,interludeRemaining:0,transportAudio:{input:{}},ctx:{},
 Backing:{state:()=>"ready",schedule:o=>scheduled.push(o)},bpm:60,beats:4,subdivision:"swing",performance:{now:()=>1000},last:1000,
 songNow:()=>ordinary,timeline:{boundaries:[4,16],duration:20},v4Tracks:[],pol:2,beatLength:()=>4,
 interludeEnabled:true,interludeDone:new Set(),scoreBeats:3.95,interludeTotalBars:2,interludeBarsForMode:()=>2
});
vm.runInContext(get("function scheduleBacking(","function start()"),scheduler);
scheduler.scheduleBacking();
assert.equal(scheduled.length,2);
assert.equal(scheduled[0].limit,4);assert.equal(scheduled[0].subdivision,"swing");
assert(Math.abs(scheduled[1].position+.05)<1e-7);
assert.equal(scheduled[1].interlude.boundary,4);
assert.equal(scheduled[1].interlude.totalBars,2);
Object.assign(scheduler,{scoreBeats:4,interludeDone:new Set([4]),interludeRemaining:7.95});
scheduler.scheduleBacking();
assert.equal(scheduled.length,3);assert.equal(scheduled[2].interlude.boundary,4);
assert(Math.abs(scheduled[2].position-.05)<1e-7);
scheduler.v4Tab="click";scheduler.scheduleBacking();assert.equal(scheduled.length,3,"metronome-only mode has no chord");
scheduler.v4Tab="backing";scheduler.audioEnabled=false;scheduler.scheduleBacking();assert.equal(scheduled.length,3);
console.log("Interlude chord lookahead, shared boundary, and click-only mode verified.");
