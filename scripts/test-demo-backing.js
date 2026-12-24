const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),crypto=require("node:crypto");
const data=path.join(__dirname,"../public/data"),read=name=>fs.readFileSync(path.join(data,name),"utf8");
const ctx=vm.createContext({window:{},setTimeout:()=>{},atob:s=>Buffer.from(s,"base64").toString("binary"),fetch:async()=>({ok:true,json:async()=>JSON.parse(read("backing/instruments.json"))})});
vm.runInContext(read("songs.js")+"\nthis.songs=K;"+read("timeline.js"),ctx);
vm.runInContext(read("backing/scores.js")+read("backing/engine.js"),ctx);
const B=ctx.window.Backing;
const g=ctx.songs.find(s=>s.id==="g"),f=ctx.songs.find(s=>s.id==="f");
assert.deepEqual(Array.from(B.playbackMeter(g)),[4,4]);
assert.deepEqual(Array.from(B.playbackMeter(f)),[3,4]);
assert.deepEqual(Array.from(g.meter),[2,4],"source notation stays unchanged");
assert.equal(B.scoreFor({...g,sourceHash:"wrong"}),null);
// Isolated C-major triad: user-provided pattern only, no extra notes.
const chord=[[0,4,48],[0,4,52],[0,4,55]],asArray=x=>JSON.parse(JSON.stringify(x));
assert.deepEqual(asArray(B.arpeggioEvents(chord,[4,4])),[[0,.5,48],[.5,1,52],[1,1.5,55],[1.5,2,52],[2,2.5,48],[2.5,3,52],[3,3.5,55],[3.5,4,52]]);
const waltz=[[0,3,48],[0,3,52],[0,3,55]];
assert.deepEqual(asArray(B.arpeggioEvents(waltz,[3,4])),[[0,1,48],[1,2,52],[2,3,55]]);
// Reuse the user's existing patterns, scaled to the two remaining meters.
assert.deepEqual(asArray(B.arpeggioEvents([[0,2,48],[0,2,52],[0,2,55]],[2,4])),[[0,.5,48],[.5,1,52],[1,1.5,55],[1.5,2,52]]);
assert.deepEqual(asArray(B.arpeggioEvents(waltz,[6,8])),[[0,.5,48],[.5,1,52],[1,1.5,55],[1.5,2,48],[2,2.5,52],[2.5,3,55]]);
const shortAndGap=[[0,1.25,48],[0,1.25,52],[0,1.25,55],[2,3,53],[2,3,57],[2,3,60]];
assert.deepEqual(asArray(B.arpeggioEvents(shortAndGap,[4,4])),[[0,.5,48],[.5,1,52],[1,1.25,55],[2,2.5,53],[2.5,3,57]]);
assert.deepEqual(asArray(B.arpeggioEvents([[0,1,48],[0,1,52]],[4,4])),[]);
const bank=JSON.parse(read("backing/instruments.json"));
for(const name of ["Flet","Rhodes","Kontrabas","Smyczki","Gitara","Harfa"])assert(bank.patches[name]?.length,name+" patch missing");

assert.equal(Object.keys(ctx.window.BackingScores).length,ctx.songs.length,"all catalog scores have backing");
for(const song of ctx.songs){
 const score=B.scoreFor(song);assert(score,song.id+" has matching backing");
 assert.equal(crypto.createHash("sha256").update(fs.readFileSync(path.join(data,song.score))).digest("hex"),score.sourceHash);
 for(const repeat of [false,true]){
  const t=ctx.buildScoreTimeline(song,(b,i)=>song.writtenRepeat?(song.form[i]?.optional?(repeat?1:0):1):(b.ref&&repeat?2:1)),plan=B.planEvents(score,t,B.playbackMeter(song));
  assert(plan.length>0);
  assert(plan.every(e=>e.end>e.start&&e.end<=t.duration+1e-7));
  assert(plan.every(e=>["melody","chords","bass","arpeggio"].includes(e.track)));
  assert(plan.every(e=>!t.boundaries.some(b=>e.start<b-1e-7&&e.end>b+1e-7)));
  const arpeggio=plan.filter(e=>e.track==="arpeggio");
  assert(arpeggio.length>0);
  assert(arpeggio.every(e=>score.tracks.chords.some(c=>c[2]===e.note)));
  assert.equal(new Set(arpeggio.map(e=>[e.start,e.end,e.note].join(":"))).size,arpeggio.length,"no doubled arpeggio events");

  for(const name of ["melody","chords","bass","arpeggio"])assert(plan.some(e=>e.track===name),song.id+" missing "+name);
  // No event may extend across the boundaries of its written source material.
  const source={...score.tracks,arpeggio:B.arpeggioEvents(score.tracks.chords,B.playbackMeter(song))};
  for(const e of plan){
    const l=t.lines.find(l=>e.start>=l.start-1e-7&&e.start<l.end-1e-7);
    assert(l,song.id+" no source line");
    const start=l.sourceStart+e.start-l.start;
    const end=start+e.end-e.start;
    assert(source[e.track].some(([a,b,n])=>n===e.note&&start>=a-1e-7&&end<=b+1e-7),song.id+" event outside written source");
  }
 }
}
console.log("All "+ctx.songs.length+" catalog scores: matching hashes, form, notes, meters and tracks verified.");
// Fake WebAudio: verify buffers load and only existing event pitches are scheduled.
// No audio is produced by these tests.
const created=[],gainNodes=[];
const param=()=>({value:0,setValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){},setTargetAtTime(v){this.value=v}});
const audio={currentTime:10,createBuffer(ch,n,rate){return {duration:n/rate,getChannelData(){return new Float32Array(n)}}},
 createGain(){const g={gain:param(),connect(){},disconnect(){}};gainNodes.push(g);return g},
 createBufferSource(){let s={playbackRate:param(),connect(){},disconnect(){},start(t){this.startTime=t;created.push(this)},stop(t){this.stopTime=t}};return s}};
(async()=>{
 await B.initBank(audio);assert.equal(B.state(),"ready");
 const html=fs.readFileSync(path.join(__dirname,"../public/index.html"),"utf8");
 const tracks=vm.runInNewContext(html.match(/const v4Tracks=([\s\S]*?);/)[1]);
 assert.equal(tracks.length,4);
 const arp=tracks.find(t=>t.id==="arpeggio");
 assert(arp.enabled);assert.equal(arp.instrument,"Gitara");assert.deepEqual(Array.from(arp.options),["Gitara","Harfa"]);
 const timeline=ctx.buildScoreTimeline(g,b=>1),options={context:audio,song:g,timeline,tracks,output:{},position:0,limit:timeline.boundaries[0],tempo:g.bpm/60,transpose:0};
 B.schedule(options);const initial=created.length;assert(initial>0);
 B.schedule(options);assert.equal(created.length,initial,"no double-scheduling");
 const guitarSources=created.slice();
 arp.instrument="Harfa";B.reset();B.schedule(options);
 assert.equal(created.length,2*initial,"switching instrument keeps the same event count");
 assert(created.slice(initial).some((src,i)=>src.buffer!==guitarSources[i].buffer),"harp uses different samples");
 arp.enabled=false;B.reset();const beforeMute=created.length;B.schedule(options);
 assert(created.length-beforeMute<initial,"muting arpeggio removes its notes");
 arp.enabled=true;

 B.reset();B.schedule({...options,transpose:2});assert(created.length>initial);
 const before=created.length;B.schedule({...options,position:options.limit});assert.equal(created.length,before,"no sound past the interlude boundary");
 tracks[0].volume=0;B.updateTrack(tracks[0]);assert.equal(gainNodes.some(g=>g.gain.value===0),true);
 B.reset();
 console.log("Sample-bank decoding, scheduling, transposition, level and boundary checks passed.");
})().catch(e=>{console.error(e);process.exit(1)});
