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
assert.deepEqual(asArray(B.arpeggioEvents(waltz,[3,4])),[[0,.5,48],[.5,1,52],[1,1.5,55],[1.5,2,48],[2,2.5,52],[2.5,3,55]]);
// Reuse the user's existing patterns, scaled to the two remaining meters.
assert.deepEqual(asArray(B.arpeggioEvents([[0,2,48],[0,2,52],[0,2,55]],[2,4])),[[0,.5,48],[.5,1,52],[1,1.5,55],[1.5,2,52]]);
assert.deepEqual(asArray(B.arpeggioEvents(waltz,[6,8])),[[0,.5,48],[.5,1,52],[1,1.5,55],[1.5,2,48],[2,2.5,52],[2.5,3,55]]);
const shortAndGap=[[0,1.25,48],[0,1.25,52],[0,1.25,55],[2,3,53],[2,3,57],[2,3,60]];
assert.deepEqual(asArray(B.arpeggioEvents(shortAndGap,[4,4])),[[0,.5,48],[.5,1,52],[1,1.25,55],[2,2.5,53],[2.5,3,57]]);
assert.deepEqual(asArray(B.arpeggioEvents([[0,1,48],[0,1,52]],[4,4])),[]);
const bank=JSON.parse(read("backing/instruments.json"));
for(const name of ["Flet","Rhodes","Kontrabas","Smyczki","Gitara","Dzwonki"])assert(bank.patches[name]?.length,name+" patch missing");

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
// Interludes use only the exact first written chord, never a guessed chord.
for(const song of ctx.songs){
 const score=B.scoreFor(song),chords=score.tracks.chords,first=Math.min(...chords.map(c=>c[0]));
 const notes=[...new Set(chords.filter(c=>Math.abs(c[0]-first)<1e-7).map(c=>c[2]))].sort((a,b)=>a-b);
 const meter=B.playbackMeter(song),barBeats=meter[0]*4/meter[1];
 for(const total of [2,4]){
   const events=asArray(B.interludeEvents(score,barBeats,total));
   assert.equal(events.length,total*notes.length);
   for(let bar=0;bar<total;bar++){
     const notesInBar=events.filter(e=>e.start===bar*barBeats);
     assert.deepEqual(notesInBar.map(e=>e.note),notes);
     assert(notesInBar.every(e=>e.track==="chords"&&e.end===(bar+1)*barBeats&&e.level===.55));
   }
 }
}
assert.equal(B.interludeEvents({tracks:{chords:[]}},4,2).length,0,"missing score harmony stays silent");
assert.equal(B.interludeEvents(B.scoreFor(g),4,0).length,0);
console.log("All "+ctx.songs.length+" catalog scores: matching hashes, form, notes, meters and tracks verified.");
// Fake WebAudio: verify buffers load and only existing event pitches are scheduled.
// No audio is produced by these tests.
const created=[],gainNodes=[];
const param=()=>({value:0,ramps:[],setValueAtTime(){},linearRampToValueAtTime(v,t){this.ramps.push([v,t])},cancelScheduledValues(){},setTargetAtTime(v){this.value=v}});
const audio={currentTime:10,createBuffer(ch,n,rate){return {duration:n/rate,getChannelData(){return new Float32Array(n)}}},
 createGain(){const g={gain:param(),connect(n){this.target=n},disconnect(){}};gainNodes.push(g);return g},
 createBufferSource(){let s={playbackRate:param(),connect(n){this.target=n},disconnect(){},start(t){this.startTime=t;created.push(this)},stop(t){this.stopTime=t}};return s}};
(async()=>{
 await B.initBank(audio);assert.equal(B.state(),"ready");
 const html=fs.readFileSync(path.join(__dirname,"../public/index.html"),"utf8");
 const tracks=vm.runInNewContext(html.match(/const v4Tracks=([\s\S]*?);/)[1]);
 assert.equal(tracks.length,4);
 const arp=tracks.find(t=>t.id==="arpeggio");
 assert(tracks.find(t=>t.id==="melody").options.includes("Dzwonki"));
 assert(arp.enabled);assert.equal(arp.instrument,"Gitara");assert.deepEqual(Array.from(arp.options),["Gitara","Dzwonki"]);
 const timeline=ctx.buildScoreTimeline(g,b=>1),options={context:audio,song:g,timeline,tracks,output:{},position:0,limit:timeline.boundaries[0],tempo:g.bpm/60,transpose:0};
 B.schedule(options);const initial=created.length;assert(initial>0);
 B.schedule(options);assert.equal(created.length,initial,"no double-scheduling");
 const guitarSources=created.slice();
 arp.instrument="Dzwonki";B.reset();B.schedule(options);
 assert.equal(created.length,2*initial,"switching instrument keeps the same event count");
 assert(created.slice(initial).some((src,i)=>src.buffer!==guitarSources[i].buffer),"glockenspiel uses different samples");
 arp.enabled=false;B.reset();const beforeMute=created.length;B.schedule(options);
 assert(created.length-beforeMute<initial,"muting arpeggio removes its notes");
 arp.enabled=true;

 B.reset();B.schedule({...options,transpose:2});assert(created.length>initial);
 const before=created.length;B.schedule({...options,position:options.limit});assert.equal(created.length,before,"no sound past the interlude boundary");
 tracks[0].volume=0;B.updateTrack(tracks[0]);assert.equal(gainNodes.some(g=>g.gain.value===0),true);
 B.reset();
 const chordTrack=tracks.find(t=>t.id==="chords"),score=B.scoreFor(g),notes=asArray(B.interludeEvents(score,4,2)).filter(e=>e.start===0);
 const start=created.length,interlude={boundary:options.limit,barBeats:4,totalBars:2};
 const introOptions={...options,position:-.03,limit:8,tempo:1,transpose:2,interlude};
 B.schedule(introOptions);
 assert.equal(created.length-start,notes.length,"only the first chord sounds on the incoming downbeat");
 const played=created.slice(start);
 for(let i=0;i<notes.length;i++){
   const pitch=notes[i].note+2,z=bank.patches[chordTrack.instrument].reduce((a,b)=>Math.abs(b.anchor-pitch)<Math.abs(a.anchor-pitch)?b:a);
   assert(Math.abs(played[i].playbackRate.value-Math.pow(2,(pitch-z.root+z.tune/100)/12))<1e-9);
   assert.equal(played[i].target.gain.ramps[0][0],.55,"mezzopiano note envelope");
   assert.equal(played[i].target.target.gain.value,chordTrack.volume/100*.18,"chosen chord instrument and mixer volume");
 }
 B.schedule({...introOptions,position:.04});
 assert.equal(created.length-start,notes.length,"no duplicate chord when the visual interlude starts");
 B.schedule({...introOptions,position:3.98});
 assert.equal(created.length-start,2*notes.length,"same written chord once in the next bar");
 B.schedule({...introOptions,position:8});assert.equal(created.length-start,2*notes.length,"no chord past interlude end");
 B.reset(); chordTrack.enabled=false;const muted=created.length;
 B.schedule(introOptions);assert.equal(created.length,muted,"muted chord channel respected");
 chordTrack.enabled=true;B.reset();
 console.log("Sample-bank decoding, scheduling, transposition, level and boundary checks passed.");
})().catch(e=>{console.error(e);process.exit(1)});
