const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const html=fs.readFileSync(path.join(__dirname,"../public/index.html"),"utf8");
const get=(start,end)=>html.slice(html.indexOf(start),html.indexOf(end,html.indexOf(start)));
for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);
let beatTick=null,clicks=[],disconnected=[],busy=0,nextBus=0;
const ctx={
 currentTime:0,resume(){},
};
const sandbox={
 ctx,transportAudio:null,countInAudio:null,retiringAudio:new Set(),v4Tab:"click",audioEnabled:true,beats:4,subdivision:"quarter",counting:false,bpm:120,gen:0,timer:null,ui:{},
 makeTransportAudio(){return {input:++nextBus}},disconnectAudio(bus){disconnected.push(bus.input);sandbox.retiringAudio.delete(bus)},
 Backing:{reset(){},scoreFor(){return {tracks:{melody:[[0,1,60]]}}}},scheduleBacking(){},cancelBackingStart(){},prepareBacking(){},paintBackingStatus(){},songNow(){return {}},setTimeout(){},setInterval(fn){beatTick=fn;return ++busy},clearInterval(){beatTick=null},
 stopClicks(){sandbox.gen++;if(sandbox.transportAudio)sandbox.disconnectAudio(sandbox.transportAudio);if(sandbox.countInAudio)sandbox.disconnectAudio(sandbox.countInAudio);sandbox.transportAudio=sandbox.countInAudio=null},click(t,soft,input){clicks.push({t,soft,input})},flash(){}
};
vm.createContext(sandbox);
vm.runInContext(get("function startClicks(","function setBpm(")+get("function shouldPlayClick(","function paintIntro("),sandbox);
const step=t=>{ctx.currentTime=t;beatTick()};
sandbox.startClicks(Infinity,-1,null);
step(0);assert.equal(clicks.length,1);const originalGen=sandbox.gen,originalTimer=sandbox.timer,originalBus=sandbox.transportAudio.input;
sandbox.setPlaybackMode("backing");
assert(disconnected.includes(originalBus));assert.equal(sandbox.gen,originalGen);assert.equal(sandbox.timer,originalTimer);
step(.5);step(1);step(1.5);assert.equal(clicks.length,1);
sandbox.setPlaybackMode("click");step(2);assert.equal(clicks.length,2);assert.equal(sandbox.gen,originalGen);
sandbox.toggleAudio();step(2.5);assert.equal(clicks.length,2);
sandbox.toggleAudio();step(3);assert.equal(clicks.length,3);
assert.equal(sandbox.shouldPlayClick("backing",true,false),false);
assert.equal(sandbox.shouldPlayClick("click",true,false),true);
assert.equal(sandbox.shouldPlayClick("backing",false,true),true);
sandbox.setPlaybackMode("backing");sandbox.counting=true;clicks=[];
sandbox.startClicks(Infinity,8,()=>{});const countInBus=sandbox.countInAudio.input;
for(let t=0;t<5;t+=.25){if(t===.5){sandbox.setPlaybackMode("click");sandbox.setPlaybackMode("backing");assert(!disconnected.includes(countInBus))}step(3+t)}
assert.equal(clicks.length,8,"exactly two bars of click before backing mode");
console.log("V4 playback routing, count-in and continuous beat clock checks passed");
// The two tabs change only mode-specific controls, not the shared transport.
class Element{
 constructor(type,cls,text){this.type=type;this.className=cls;this.textContent=text;this.children=[];this.attrs={};this.events={}}
 append(...items){this.children.push(...items)}
 prepend(...items){this.children.unshift(...items)}
 setAttribute(name,value){this.attrs[name]=String(value)}
 addEventListener(name,fn){this.events[name]=fn}
 focus(){this.focused=true}
}
const el=(type,cls,text)=>new Element(type,cls,text);
const button=(text,cls,fn)=>Object.assign(el("button",cls,text),{onclick:fn});
Object.assign(sandbox,{el,btn:button,ibtn:(icon,label,cls,fn)=>button(label,cls,fn),soundBox:()=>el("div","sound"),v4Tab:"click",v4Tracks:[{id:"melody",name:"Melodia",options:["Fortepian"],volume:80,instrument:"Fortepian",enabled:true}]});
vm.runInContext(get("function addPlaybackModes(","function renderPilot("),sandbox);
const card=el("div","card"),shared=el("div","transport");
card.append(shared);sandbox.addPlaybackModes(card);
const [tabs,transport,clickPanel,backingPanel]=card.children;
const [clickTab,backingTab]=tabs.children;
assert.equal(transport,shared);assert.equal(clickTab.attrs["aria-selected"],"true");assert(backingPanel.hidden);
backingTab.onclick();
assert.equal(backingTab.attrs["aria-selected"],"true");assert.equal(clickTab.attrs["aria-selected"],"false");assert(clickPanel.hidden);assert(!backingPanel.hidden);assert.equal(card.children[1],shared);
backingTab.events.keydown({key:"ArrowLeft",preventDefault(){}});
assert.equal(clickTab.attrs["aria-selected"],"true");assert(clickTab.focused);assert.equal(card.children[1],shared);
console.log("V4 shared player and tab state checks passed");
