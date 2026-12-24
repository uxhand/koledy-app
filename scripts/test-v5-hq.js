const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const dir=path.join(__dirname,"../public/data/backing"),read=f=>fs.readFileSync(path.join(dir,f)),manifest=JSON.parse(read("hq/manifest.json")),old=JSON.parse(read("instruments.json"));
const names=["Flet","Rhodes","Kontrabas","Smyczki","Gitara","Dzwonki","Fortepian","Organy","Gitara basowa"];
assert.deepEqual(Object.keys(manifest.instruments).sort(),[...names].sort());
let count=0;
for(const name of names){
 const {file,zones}=manifest.instruments[name],bytes=read("hq/"+file);
 let end=0;
 for(const z of zones){assert(z.offset===end&&z.length>1000&&z.root===z.anchor&&Math.abs(z.tune)<=35);end+=z.length;assert.equal(bytes.subarray(z.offset,z.offset+3).toString(),"ID3");count++}
 assert.equal(end,bytes.length);
}
assert.equal(count,68);
const param=()=>({value:0,setValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){},setTargetAtTime(){}});
async function test(fail){
 const made=[],decoded=[],ctx={currentTime:3,createBuffer(ch,n,r){return {duration:n/r,getChannelData:()=>new Float32Array(n),legacy:true}},
 createGain(){return {gain:param(),connect(){},disconnect(){}}},
 createBufferSource(){let s={playbackRate:param(),connect(){},disconnect(){},start(){made.push(s)},stop(){}};return s},
 decodeAudioData(bytes,ok){assert.equal(Buffer.from(bytes).subarray(0,3).toString(),"ID3");const b={duration:5.5,hq:true};decoded.push(b);ok(b);return Promise.resolve(b)}};
 const c=vm.createContext({window:{},setTimeout,clearTimeout,atob:s=>Buffer.from(s,"base64").toString("binary"),
 fetch:async url=>{
  if(url.includes("instruments.json"))return {ok:true,json:async()=>old};
  if(url.includes("manifest.json"))return {ok:true,json:async()=>manifest};
  const file=url.split("/").at(-1).split("?")[0];
  if(file===fail)return {ok:false};
  const b=read("hq/"+file);return {ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.length)}
 }});
 vm.runInContext(read("engine.js").toString(),c);const B=c.window.Backing;
 c.window.BackingScores={'test':{sourceHash:'abc',measureStarts:[0],tracks:{melody:[[0,1,69]],chords:[[0,1,48],[0,1,52],[0,1,55]],bass:[[0,1,40]]}}};
 const song={score:'test',sourceHash:'abc',measureStarts:[0],meter:[4,4]},timeline={lines:[{start:0,end:1,sourceStart:0,sourceEnd:1,verse:0}]};
 await B.initBank(ctx);assert.equal(B.state(),"ready");const failed=names.find(n=>manifest.instruments[n].file===fail);assert.equal(decoded.length,68-(failed?manifest.instruments[failed].zones.length:0));
 for(const name of [...names,"Obój"]){
  const before=made.length;
  B.schedule({context:ctx,song,timeline,tracks:[{id:"melody",enabled:true,volume:80,instrument:name}],output:{},position:0,limit:1,tempo:1,transpose:0});
  assert.equal(made.length,before+1);
  assert.equal(!!made.at(-1).buffer.hq,name!=="Obój"&&name!==failed);
  if(name==="Dzwonki"||name==="Organy"){
   const note=69+(name==="Dzwonki"?24:12),zones=failed===name?old.patches[name]:manifest.instruments[name].zones;
   const zone=zones.reduce((a,b)=>Math.abs(b.anchor-note)<Math.abs(a.anchor-note)?b:a);
   assert(Math.abs(made.at(-1).playbackRate.value-Math.pow(2,(note-zone.root+zone.tune/100)/12))<1e-9,"glockenspiel sounds two octaves and organ one octave above the score");
  }
  B.reset();
 }
 const bassBefore=made.length;
 B.schedule({context:ctx,song,timeline,tracks:[{id:"bass",enabled:true,volume:75,instrument:"Gitara basowa"}],output:{},position:0,limit:1,tempo:1,transpose:0,subdivision:"eighth"});
 assert.equal(made.length,bassBefore+1);
 const bass=made.at(-1),zones=failed==="Gitara basowa"?old.patches["Gitara basowa"]:manifest.instruments["Gitara basowa"].zones;
 const zone=zones.reduce((a,b)=>Math.abs(b.anchor-40)<Math.abs(a.anchor-40)?b:a);
 assert.equal(!!bass.buffer.hq,failed!=="Gitara basowa");
 assert(Math.abs(bass.playbackRate.value-Math.pow(2,(40-zone.root+zone.tune/100)/12))<1e-9,"electric bass keeps the written pitch");
 B.reset();
}
(async()=>{await test();await test("rhodes.bin");await test("glockenspiel.bin");await test("organ.bin");await test("electricbass.bin");console.log("68 HQ sample ranges, nine replacement patches, original instruments and per-instrument fallback verified.")})().catch(e=>{console.error(e);process.exit(1)});
