const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const html=fs.readFileSync(path.join(__dirname,"../public/index.html"),"utf8");
const get=(start,end)=>html.slice(html.indexOf(start),html.indexOf(end,html.indexOf(start)));
for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);
let beatTick=null,clicks=[],disconnected=[],busy=0,nextBus=0,backingResets=0,callbacks=[];
const param=()=>({value:0,cancelScheduledValues(){},setTargetAtTime(v){this.value=v}});
const ctx={currentTime:0,resume(){}};
const sandbox={
 ctx,transportAudio:null,clickAudio:null,countInAudio:null,previewClickGain:null,retiringAudio:new Set(),v4Tab:"click",audioEnabled:true,backingClickEnabled:true,clickVolume:75,beats:4,subdivision:"quarter",counting:false,bpm:120,gen:0,timer:null,ui:{},
 makeTransportAudio(kind){return {input:++nextBus,kind,output:{gain:param()}}},disconnectAudio(bus){disconnected.push(bus.input);sandbox.retiringAudio.delete(bus)},
 Backing:{reset(){backingResets++},scoreFor(){return {tracks:{melody:[[0,1,60]]}}}},scheduleBacking(){},cancelBackingStart(){},paintInterludeButton(){},prepareBacking(){},paintBackingStatus(){},songNow(){return {}},setTimeout(fn,delay){callbacks.push({fn,delay})},setInterval(fn){beatTick=fn;return ++busy},clearInterval(){beatTick=null},
 stopClicks(){sandbox.gen++;for(const bus of [sandbox.transportAudio,sandbox.clickAudio,sandbox.countInAudio])if(bus)sandbox.disconnectAudio(bus);sandbox.transportAudio=sandbox.clickAudio=sandbox.countInAudio=null},click(t,soft,input){clicks.push({t,soft,input})},flash(){}
};
vm.createContext(sandbox);
vm.runInContext(get("function startClicks(","function setBpm(")+get("function shouldPlayClick(","function paintIntro(")+get("function setClickVolume(","let snd="),sandbox);
const step=t=>{ctx.currentTime=t;beatTick()};
sandbox.startClicks(Infinity,-1,null);
step(0);assert.equal(clicks.length,1);const originalGen=sandbox.gen,originalTimer=sandbox.timer,originalBus=sandbox.transportAudio.input,originalClick=sandbox.clickAudio.input;
assert.equal(clicks[0].input,originalClick);
sandbox.setPlaybackMode("backing");
assert(disconnected.includes(originalBus));assert(!disconnected.includes(originalClick));assert.equal(sandbox.gen,originalGen);assert.equal(sandbox.timer,originalTimer);
step(.5);assert.equal(clicks.length,2);assert.equal(clicks.at(-1).input,originalClick);
const backingBus=sandbox.transportAudio,resetCount=backingResets;
sandbox.toggleBackingClick();
assert(disconnected.includes(originalClick));assert.equal(sandbox.transportAudio,backingBus);assert.equal(backingResets,resetCount);
step(1);step(1.5);assert.equal(clicks.length,2);
sandbox.toggleBackingClick();step(2);assert.equal(clicks.length,3);assert.equal(backingResets,resetCount);
sandbox.setClickVolume(36);assert.equal(sandbox.clickAudio.output.gain.value,.36);assert.equal(sandbox.transportAudio,backingBus);
sandbox.setPlaybackMode("click");step(2.5);assert.equal(clicks.length,4);assert.equal(sandbox.gen,originalGen);
sandbox.toggleAudio();step(3);assert.equal(clicks.length,4);
sandbox.toggleAudio();step(3.5);assert.equal(clicks.length,5);
assert.equal(sandbox.shouldPlayClick("backing",true,false),true);
assert.equal(sandbox.shouldPlayClick("click",true,false),true);
assert.equal(sandbox.shouldPlayClick("backing",false,true),true);
sandbox.setPlaybackMode("backing");sandbox.toggleBackingClick();sandbox.counting=true;clicks=[];
sandbox.startClicks(Infinity,8,()=>{});const countInBus=sandbox.countInAudio.input;
for(let t=0;t<5;t+=.25){if(t===.5){sandbox.setPlaybackMode("click");sandbox.setPlaybackMode("backing");assert(!disconnected.includes(countInBus))}step(3.5+t)}
assert.equal(clicks.length,8,"exactly two bars of click before muted backing mode");
assert(clicks.every(c=>c.input===countInBus));
sandbox.counting=false;callbacks=[];let begins=0;sandbox.startClicks(Infinity,0,()=>begins++);
assert.equal(begins,0);assert(callbacks.some(c=>Math.abs(c.delay-100)<.01));
callbacks.find(c=>Math.abs(c.delay-100)<.01).fn();assert.equal(begins,1);
console.log("V4 click routing, independent mixer mute and volume, count-in, synchronized start and continuous clock checks passed");
// The two tabs change only mode-specific controls, not the shared transport.
class Element{
 constructor(type,cls,text){this.type=type;this.className=cls;this.textContent=text;this.children=[];this.attrs={};this.events={}}
 append(...items){for(const item of items){if(item.parent)item.parent.children=item.parent.children.filter(x=>x!==item);item.parent=this;this.children.push(item)}}
 after(item){if(item.parent)item.parent.children=item.parent.children.filter(x=>x!==item);item.parent=this.parent;this.parent.children.splice(this.parent.children.indexOf(this)+1,0,item)}
 prepend(...items){for(const item of items)item.parent=this;this.children.unshift(...items)}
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
const settings=clickPanel.children[0];assert(settings.className.includes("v4-click-settings"));
backingTab.onclick();
assert.equal(backingTab.attrs["aria-selected"],"true");assert.equal(clickTab.attrs["aria-selected"],"false");assert(clickPanel.hidden);assert(!backingPanel.hidden);assert.equal(card.children[1],shared);assert.equal(backingPanel.children[0].children[1],settings);assert.equal(clickPanel.children.length,0);
backingTab.events.keydown({key:"ArrowLeft",preventDefault(){}});
assert.equal(clickTab.attrs["aria-selected"],"true");assert(clickTab.focused);assert.equal(card.children[1],shared);assert.equal(clickPanel.children[0],settings);
console.log("V4 shared player and tab state checks passed");
