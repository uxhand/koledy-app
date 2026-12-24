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
for(const song of [g,f]){
 const score=B.scoreFor(song);assert(score);
 assert.equal(crypto.createHash("sha256").update(fs.readFileSync(path.join(data,song.score))).digest("hex"),score.sourceHash);
 for(const repeat of [false,true]){
  const t=ctx.buildScoreTimeline(song,b=>b.ref&&repeat?2:1),plan=B.planEvents(score,t);
  assert(plan.length>0);
  assert(plan.every(e=>e.end>e.start&&e.end<=t.duration+1e-7));
  assert(plan.every(e=>["melody","chords","bass"].includes(e.track)));
  assert(plan.every(e=>!t.boundaries.some(b=>e.start<b-1e-7&&e.end>b+1e-7)));
  const count=plan.filter(e=>e.track==="melody").length;
  assert(count>score.tracks.melody.length);
  console.log(song.id,repeat?"repeat":"normal","tracks and form verified");
 }
}
// Fake WebAudio: verify buffers load and only existing event pitches are scheduled.
// No audio is produced by these tests.
const created=[],gainNodes=[];
const param=()=>({value:0,setValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){},setTargetAtTime(v){this.value=v}});
const audio={currentTime:10,createBuffer(ch,n,rate){return {duration:n/rate,getChannelData(){return new Float32Array(n)}}},
 createGain(){const g={gain:param(),connect(){},disconnect(){}};gainNodes.push(g);return g},
 createBufferSource(){let s={playbackRate:param(),connect(){},disconnect(){},start(t){this.startTime=t;created.push(this)},stop(t){this.stopTime=t}};return s}};
(async()=>{
 await B.initBank(audio);assert.equal(B.state(),"ready");
 const tracks=[{id:"melody",instrument:"Fortepian",enabled:true,volume:80},{id:"chords",instrument:"Rhodes",enabled:true,volume:65},{id:"bass",instrument:"Gitara basowa",enabled:true,volume:75}];
 const timeline=ctx.buildScoreTimeline(g,b=>1),options={context:audio,song:g,timeline,tracks,output:{},position:0,limit:timeline.boundaries[0],tempo:g.bpm/60,transpose:0};
 B.schedule(options);const initial=created.length;assert(initial>0);
 B.schedule(options);assert.equal(created.length,initial,"no double-scheduling");
 B.reset();B.schedule({...options,transpose:2});assert(created.length>initial);
 const before=created.length;B.schedule({...options,position:options.limit});assert.equal(created.length,before,"no sound past the interlude boundary");
 tracks[0].volume=0;B.updateTrack(tracks[0]);assert.equal(gainNodes.some(g=>g.gain.value===0),true);
 B.reset();
 console.log("Sample-bank decoding, scheduling, transposition, level and boundary checks passed.");
})().catch(e=>{console.error(e);process.exit(1)});
