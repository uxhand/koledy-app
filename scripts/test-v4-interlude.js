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
 V.paintClock(overlay,clock,now);assert.equal(overlay.__interludeView.items.length,total);assert.equal(overlay.__interludeView.label.textContent,"Pozostało: "+total+" takty");
 V.paintClock(overlay,clock,now+3000);assert.equal(overlay.__interludeView.items[0].className,"done");
}
assert.equal(V.clock({interlude:4},now).options.totalBars,4,"legacy four-bar message");
assert.equal(V.clock({countIn:2,interludeTotalBars:4},now).options.totalBars,2,"count-in unchanged");
assert.equal(V.clock({introActive:true,interludeTotalBars:4},now).options.totalBars,1);
const overlay=new Element(),pilot=vm.createContext({
 playing:true,dragPointer:null,last:0,bpm:60,beats:4,v4Tab:"backing",timeline:{boundaries:[4,40],duration:100},
 beatLength(){return pilot.beats},ov:overlay,requestAnimationFrame(){return 1},apply(){},showSyncedWindow(){},stopClicks(){},releaseScreenWake(){},
 metroPulseAt:0,metroPulsePeriod:1000,displayedMeter(){return pilot.beats+"/4"},InterludeView:V,
 ui:{interlude:new Element()},I18n:{text:s=>s}
});
vm.runInContext(get("let scoreBeats=0;","function startScroll("),pilot);
for(const meter of [3,4])for(const mode of ["click","backing"]){
 const total=mode==="backing"?2:4;
 Object.assign(pilot,{beats:meter,v4Tab:mode,last:0,playing:true,timeline:{boundaries:[meter,40],duration:100}});
 vm.runInContext("scoreBeats=beats-1;interludeRemaining=0;interludeDone.clear();paintInterludeButton();tick(1000)",pilot);
 assert.equal(pilot.ui.interlude.textContent,"Przygrywka między zwrotkami · "+total+" takty");
 assert.equal(vm.runInContext("interludeTotalBars",pilot),total);
 assert.equal(vm.runInContext("interludeRemaining",pilot),meter*total);
 assert.equal(overlay.__interludeView.items.length,total);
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
for(const mode of ["click","backing"]){
 pilot.v4Tab=mode;pilot.playing=true;
 pilot.goSong(special);pilot.last=0;pilot.timeline={boundaries:[3,40],duration:100};
 vm.runInContext("scoreBeats=2;interludeRemaining=0;interludeDone.clear();paintInterludeButton();tick(1000)",pilot);
 assert.equal(pilot.ui.interlude["aria-pressed"],"false");
 assert.equal(vm.runInContext("interludeRemaining",pilot),0);
 assert.equal(vm.runInContext("scoreBeats",pilot),3);
 pilot.toggleSongInterlude();assert.equal(pilot.ui.interlude["aria-pressed"],"true");
 pilot.goSong(ordinary);assert.equal(vm.runInContext("interludeEnabled",pilot),true);
 pilot.toggleSongInterlude();assert.equal(vm.runInContext("interludeEnabled",pilot),false);
 pilot.goSong(special);assert.equal(vm.runInContext("interludeEnabled",pilot),false);
 pilot.goSong(ordinary);assert.equal(vm.runInContext("interludeEnabled",pilot),false);
 pilot.toggleSongInterlude();
}
console.log("Song-specific interlude default and uninterrupted verse transitions verified in both modes");
