const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..','public','data');
const ctx=vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(root,'songs.js'),'utf8')+'\n'+fs.readFileSync(path.join(root,'timeline.js'),'utf8')+'\nthis.songs=K;',ctx);
const {buildScoreTimeline,timelineIndex,timelinePosition,songs}=ctx;
assert.equal(songs.length,28);
let checks=0,maxPayload=0;
for(const s of songs){
 assert(fs.existsSync(path.join(root,s.score)),s.id+': missing score');
 assert.equal(s.form.length,s.l.filter(x=>x[0]==='#').length);
 assert.equal(s.form.reduce((n,b)=>n+b.lines.length,0),s.l.filter(x=>x[0]!=='#').length);
 assert.equal(s.lyricVerses.length,s.verseNumbers.length);
 assert(s.lyricVerses.every(v=>v.length===s.measureStarts.length-1));
 assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(root,s.score))).digest('hex'),s.sourceHash);
 for(const repeat of [false,true,s.defaultRepeat]){
  const t=buildScoreTimeline(s,b=>!b.ref?1:s.writtenRepeat?(b.optional?(repeat?1:0):1):(repeat?2:1));
  assert.equal(t.boundaries.length,s.verseNumbers.length-1);
  assert(t.duration>0);
  assert.equal(t.lines[0].start,0);
  assert.equal(t.lines.at(-1).end,t.duration);
  for(const [i,l] of t.lines.entries()){
   assert(l.end>l.start);
   if(i)assert.equal(l.start,t.lines[i-1].end);
   assert.equal(timelineIndex(t,l.start),i);
   const p=timelinePosition(s,t,l.start);
   assert.equal(p.measure,l.first,s.id+' start');assert.equal(p.verse,l.verse);
   const q=timelinePosition(s,t,l.end-1e-7);
   assert.equal(q.measure,l.last-1,s.id+' end');assert.equal(q.verse,l.verse);
  }
  for(const b of t.boundaries)assert.notEqual(timelinePosition(s,t,b).verse,timelinePosition(s,t,b-1e-7).verse);
  // Approximate the TV message in its actual tree representation.
  const chunks=line=>{const p=line.split(/\[([^\]]+)\]/),a=[];if(p[0])a.push(['span','f',[['b','',[]],['span','',[p[0]]]]]);for(let i=1;i<p.length;i+=2)a.push(['span','f',[['b','',[p[i]]],['span','',[p[i+1]||'']]]]);return a;};
  const tree=[['h2','',[s.t,['small','',[s.k]]]]];let n=0;
  for(const b of s.form){const label=s.l[n++];const lines=s.l.slice(n,n+b.lines.length);n+=b.lines.length;const times=!b.ref?1:s.writtenRepeat?(b.optional?(repeat?1:0):1):(repeat?2:1);for(let r=0;r<times;r++){tree.push(['div','tag',[label]]);for(const l of lines)tree.push(['div','l',chunks(l)])}}
  maxPayload=Math.max(maxPayload,Buffer.byteLength(JSON.stringify({h:tree}),'utf8')+1024);
  assert(tree.length<=500);checks++;
 }
}
assert(maxPayload<65536,'TV message exceeds Ably limit: '+maxPayload);
console.log('timeline checks:',checks,'; largest TV message ~',maxPayload,'bytes');
