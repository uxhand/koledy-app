const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const dir=path.join(__dirname,"../public/data/backing"),bank=JSON.parse(fs.readFileSync(path.join(dir,"instruments.json")));
const ctx=vm.createContext({window:{},setTimeout,clearTimeout,atob:s=>Buffer.from(s,"base64").toString("binary"),fetch:async()=>({ok:true,json:async()=>bank})});
vm.runInContext(fs.readFileSync(path.join(dir,"engine.js"),"utf8"),ctx);
const B=ctx.window.Backing;
ctx.window.BackingScores={test:{sourceHash:"mock",measureStarts:[0],tracks:{melody:[[0,1,69]],chords:[[0,1,48],[0,1,52],[0,1,55]],bass:[[0,1,40]]}}};
const nodes=[],param=()=>({value:0,setValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){},setTargetAtTime(v){this.value=v}});
function node(type){const n={type,links:[],connect(dst){this.links.push(dst)},disconnect(){this.links=[];this.disconnected=true}};nodes.push(n);return n}
const audio={currentTime:0,createBuffer(ch,n,r){return{duration:n/r,getChannelData:()=>new Float32Array(n)}},
 createGain(){return Object.assign(node("gain"),{gain:param()})},
 createDelay(){return Object.assign(node("delay"),{delayTime:param()})},
 createBiquadFilter(){return Object.assign(node("filter"),{frequency:param(),Q:param()})},
 createBufferSource(){return Object.assign(node("source"),{playbackRate:param(),start(){},stop(){}})}};
(async()=>{
 await B.initBank(audio); const output=node("output"),song={score:"test",sourceHash:"mock",measureStarts:[0],meter:[4,4]},timeline={lines:[{start:0,end:1,sourceStart:0,sourceEnd:1,verse:0}]};
 const tracks=[{id:"melody",enabled:true,volume:80,instrument:"Skrzypce"},{id:"chords",enabled:true,volume:65,instrument:"Fortepian"},{id:"bass",enabled:true,volume:75,instrument:"Kontrabas"},{id:"arpeggio",enabled:true,volume:55,instrument:"Gitara"}];
 const config={context:audio,song,timeline,tracks,output,position:0,limit:1,tempo:1,transpose:0};
 B.schedule(config);
 const source=nodes.filter(n=>n.type==="source"),melody=source.map(n=>n.links[0].links[0]).find(n=>Math.abs(n.gain.value-.8*.34)<1e-8);
 assert(melody);assert.equal(melody.links.length,2);
 const dry=melody.links.find(n=>n.type==="gain"),pre=melody.links.find(n=>n.type==="delay");
 assert.equal(dry.gain.value,.8);assert.equal(pre.delayTime.value,.012);
 const wet=nodes.find(n=>n.gain?.value===.2&&n.links.includes(output));assert(wet);
 const dryTracks=source.map(n=>n.links[0].links[0]).filter(n=>n!==melody);
 assert(dryTracks.length>=2&&dryTracks.every(n=>n.links.length===1&&n.links[0]===output));
 // The complete live graph must be acyclic, not merely have gains below 1.
 const visited=new Set(),active=new Set();
 function visit(n){assert(!active.has(n),"feedback cycle detected");if(visited.has(n))return;active.add(n);for(const target of n.links||[])visit(target);active.delete(n);visited.add(n)}
 for(const n of nodes)visit(n);
 const taps=nodes.filter(n=>n.delayTime?.value>=.018&&n.links.length===1&&n.links[0].links.includes(wet));
 assert.equal(taps.length,18);
 const sum=taps.reduce((n,d)=>n+Math.abs(d.links[0].gain.value),0);
 assert(Math.abs(sum-1)<1e-8,"absolute reflection weights are bounded");
 // The longest possible path is under 1.5s: after the input stops no
 // further signal can be produced by the finite delay network.
 function pathDelay(n){return (n.delayTime?.value||0)+Math.max(0,...(n.links||[]).map(pathDelay))}
 assert(pathDelay(melody)<1.5);
 const before=nodes.length;B.schedule(config);assert.equal(nodes.length,before,"plate reused during playback");
 const plate=nodes.filter(n=>n.type==="delay"||n.type==="lowpass"||n.type==="highpass"||n.gain?.value===.2||n.gain?.value===.8);
 B.reset();assert(plate.every(n=>n.disconnected),"stop disposes the complete plate network");
 // Independent plate on bells: melody retains 20% and arpeggio uses 28.8%.
 tracks.find(t=>t.id==="arpeggio").instrument="Dzwonki";
 const bothStart=nodes.length;B.schedule(config);
 const both=nodes.slice(bothStart),arpeggio=both.filter(n=>n.type==="source").map(n=>n.links[0].links[0]).find(n=>Math.abs(n.gain.value-.55*.23)<1e-8);
 assert(arpeggio&&arpeggio.links.length===2);
 assert.equal(arpeggio.links.find(n=>n.type==="gain").gain.value,1-.288);
 const arpWet=both.find(n=>n.gain?.value===.288&&n.links.includes(output));assert(arpWet);
 assert(both.some(n=>n.gain?.value===.20&&n.links.includes(output)));
 assert(pathDelay(arpeggio)<1.5);for(const n of both)visit(n);
 B.reset();assert(both.filter(n=>n.type==="delay").every(n=>n.disconnected));
 // Pizzicato remains dry, like guitar.
 tracks.find(t=>t.id==="arpeggio").instrument="Pizzicato";
 const pizzStart=nodes.length;B.schedule(config);
 const pizz=nodes.slice(pizzStart).filter(n=>n.type==="source").map(n=>n.links[0].links[0]).find(n=>Math.abs(n.gain.value-.55*.23)<1e-8);
 assert(pizz&&pizz.links.length===1&&pizz.links[0]===output);B.reset();
 tracks.find(t=>t.id==="arpeggio").instrument="Dzwonki";
 // A missing audio feature must preserve dry playback.
 delete audio.createDelay;const start=nodes.length;B.schedule(config);
 const fallback=nodes.slice(start).filter(n=>n.type==="source").map(n=>n.links[0].links[0]);
 assert(fallback.length&&fallback.every(n=>n.links.length===1&&n.links[0]===output));B.reset();
 console.log("Melody 20% and arpeggio bells 28.8% wet, acyclic bounded 1.5s reflections, reuse, stop cleanup and fallback verified (silent mocks).");
})().catch(e=>{console.error(e);process.exit(1)});
