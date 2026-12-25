const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const dir=path.join(__dirname,"../public/data/backing"),read=f=>fs.readFileSync(path.join(dir,f)),manifest=JSON.parse(read("hq/manifest.json")),old=JSON.parse(read("instruments.json"));
const names=["Flet","Rhodes","Kontrabas","Smyczki","Gitara","Dzwonki","Fortepian","Organy","Skrzypce","Pizzicato","Gitara basowa"];
assert.deepEqual(Object.keys(manifest.instruments).sort(),[...names].sort());
assert(old.patches["Gitara basowa"]);assert(!old.patches["Synth Bass"]);
let count=0;
for(const name of names){
 const {file,zones}=manifest.instruments[name],bytes=read("hq/"+file);
 let end=0;
 for(const z of zones){assert(z.offset===end&&z.length>1000&&z.root===z.anchor&&Math.abs(z.tune)<=35);end+=z.length;assert.equal(bytes.subarray(z.offset,z.offset+3).toString(),"ID3");count++}
 assert.equal(end,bytes.length);
}
assert.equal(count,79);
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
 await B.initBank(ctx);assert.equal(B.state(),"ready");const failed=names.find(n=>manifest.instruments[n].file===fail);assert.equal(decoded.length,79-(failed?manifest.instruments[failed].zones.length:0));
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

 // Arpeggio bells play an additional octave, without changing source pitches.
 const zones=failed==="Dzwonki"?old.patches.Dzwonki:manifest.instruments.Dzwonki.zones;
 const note=48+36,zone=zones.reduce((a,b)=>Math.abs(b.anchor-note)<Math.abs(a.anchor-note)?b:a);
 const before=made.length;
 B.schedule({context:ctx,song,timeline,tracks:[{id:"arpeggio",enabled:true,volume:55,instrument:"Dzwonki"}],output:{},position:0,limit:1,tempo:1,transpose:0});
 assert.equal(made.length,before+1);
 assert(Math.abs(made.at(-1).playbackRate.value-Math.pow(2,(note-zone.root+zone.tune/100)/12))<1e-9,"arpeggio bells use additional octave for HQ and fallback");
 B.reset();
 // Strict G4 threshold after transposition, for both bass instruments and HQ fallback.
 for(const instrument of ["Kontrabas","Gitara basowa"]){
  const patch=failed===instrument?old.patches[instrument]:manifest.instruments[instrument].zones;
  for(const [written,transpose,expected] of [[66,0,66],[67,0,67],[68,0,56],[67,1,56],[68,-1,67],[76,0,64]]){
   const fixture={sourceHash:"bass-range",measureStarts:[0],tracks:{bass:[[0,1,written]]}};
   c.window.BackingScores["bass-range"]=fixture;
   const before=made.length;
   B.schedule({context:ctx,song:{...song,score:"bass-range",sourceHash:"bass-range"},timeline,tracks:[{id:"bass",enabled:true,volume:75,instrument}],output:{},position:0,limit:1,tempo:1,transpose});
   assert.equal(made.length,before+1);
   const z=patch.reduce((a,b)=>Math.abs(b.anchor-expected)<Math.abs(a.anchor-expected)?b:a);
   assert(Math.abs(made.at(-1).playbackRate.value-Math.pow(2,(expected-z.root+z.tune/100)/12))<1e-9,"bass octave reduction only strictly above G4 after transposition");
   B.reset();
  }
 }
}
(async()=>{await test();await test("rhodes.bin");await test("glockenspiel.bin");await test("organ.bin");await test("violin.bin");await test("pizzicato.bin");await test("electricbass.bin");console.log("79 HQ sample ranges, eleven replacement patches, original instruments and per-instrument fallback verified.")})().catch(e=>{console.error(e);process.exit(1)});
