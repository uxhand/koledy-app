const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const pub=path.join(__dirname,"../public"),html=fs.readFileSync(path.join(pub,"index.html"),"utf8");
const made=[],gains=[],noiseCalls=[],toneCalls=[],fallback=[];
const ctx={destination:{},currentTime:1,
 createGain(){const g={gain:{value:0},connect(){}};gains.push(g);return g},
 createBuffer(c,n,rate){const samples=new Float32Array(n);return {samples,rate,getChannelData:()=>samples}},
 createBufferSource(){let s={connect(){},disconnect(){},start(t){this.time=t;made.push(this)}};return s}};
const sandbox=vm.createContext({window:{},ctx,rev:false,dest:null,snd:"janczary",
 atob:s=>Buffer.from(s,"base64").toString("binary"),
 noise:(...a)=>noiseCalls.push(a),tone:(...a)=>toneCalls.push(a),clickJanczary:t=>fallback.push(t)});
vm.runInContext(fs.readFileSync(path.join(pub,"data/bongos.js"),"utf8"),sandbox);
const start=html.indexOf("const clickSoundLevels="),end=html.indexOf("function clickJanczary(",start);
vm.runInContext(html.slice(start,end),sandbox);
assert.match(html,/\["bongosy","Bongosy"\]/);
const pcm=Buffer.from(html.match(/const JAN64="([^"]+)"/)[1],"base64");
const ref=[];for(let i=44;i+1<pcm.length;i+=2)ref.push(pcm.readInt16LE(i)/32768*.35);
function rmsPeak(a,window){let sum=0,peak=0;for(let i=0;i<a.length;i++){sum+=a[i]**2;if(i>=window)sum-=a[i-window]**2;if(i>=window-1)peak=Math.max(peak,sum/window)}return Math.sqrt(peak)}
const reference=rmsPeak(ref,882);
const data=sandbox.window.SeengBongos;
for(const name of ["low","high"]){const bytes=Buffer.from(data.samples[name],"base64"),a=[];for(let i=0;i<bytes.length;i+=2)a.push(bytes.readInt16LE(i)/32768);assert(Math.abs(rmsPeak(a,480)-reference)<.005);assert(Math.max(...a.map(Math.abs))<=.38)}
sandbox.snd="bongosy";sandbox.click(1,1);sandbox.click(2,.8);sandbox.click(3,.45);
assert.equal(made.length,3);assert.notEqual(made[0].buffer,made[1].buffer);assert.equal(made[1].buffer,made[2].buffer);
assert.deepEqual(gains.slice(-3).map(g=>g.gain.value),[1,.8,.45]);
const low=made[0].buffer,high=made[1].buffer;
sandbox.click(4,1,ctx.destination,"high");sandbox.click(5,.45,ctx.destination,"low");
sandbox.click(6,.8,ctx.destination,"high");sandbox.click(7,.45,ctx.destination,"low");
assert.deepEqual(made.slice(3).map(s=>s.buffer),[high,low,high,low]);
assert.deepEqual(gains.slice(-4).map(g=>g.gain.value),[1,.45,.8,.45]);
for(const name of ["janczary","shaker","hihat","klasyczny","digital"]){
 sandbox.snd=name;sandbox.click(4,1);const full=gains.at(-1).gain.value;
 assert(name==="janczary"?full===1:full>1);
 sandbox.click(5,.45);assert(Math.abs(gains.at(-1).gain.value-full*.45)<1e-9);
}
assert.equal(fallback.length,2,"reference sound unchanged");
console.log("Bongo source PCM, jingle-reference level, distinct accent hits and all metronome level trims verified (silent mocks).");
