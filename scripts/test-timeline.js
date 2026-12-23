const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..','public','data');
const ctx=vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(root,'songs.js'),'utf8')+'\n'+fs.readFileSync(path.join(root,'timeline.js'),'utf8')+'\nthis.songs=K;',ctx);
const {buildScoreTimeline,timelineIndex,timelinePosition,songs}=ctx;
assert.equal(songs.filter(s=>s.catalog==="pl").length,28);
assert(songs.filter(s=>s.catalog==="international").length>0);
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
// User-edited phrase boundaries and verse counts must survive catalogue regeneration.
const byId=id=>songs.find(s=>s.id===id);
const plain=s=>s.replace(/\[[^\]]+\]/g,'').trim();
const verseLines=(s,v)=>{
 let i=0,out=[];
 for(const b of s.form){const lines=s.l.slice(i+1,i+1+b.lines.length);i+=b.lines.length+1;if(b.verse===v&&!b.optional)out.push(...lines.map(plain));}
 return out;
};
for(const [id,count,width] of [['a-wczora-z-wieczora',8,4],['e',7,4],['medrcy-swiata',4,8],['k',6,4],['o-gwiazdo-betlejemska',4,8],['wesola-nowine',7,4],['z-narodzenia-pana',4,5]]){
 const s=byId(id);assert.equal(s.verseNumbers.length,count,id);
 for(const v of s.verseNumbers)assert.equal(verseLines(s,v).length,width,id+' verse '+v);
}
assert.deepEqual(verseLines(byId('g'),5),['Oto mu się wół i osioł kłaniają,','Trzej królowie podarunki oddają.','Chwała na wysokości,','Chwała na wysokości,','A pokój na ziemi.']);
assert.equal(verseLines(byId('o-gwiazdo-betlejemska'),1)[4],'Zaprowadź do stajenki,');
assert.equal(verseLines(byId('z-narodzenia-pana'),4)[4],'Tylko Go z całego serca miłujmy!');
assert.deepEqual(Array.from(byId('d').measureStarts.slice(-3)),[45,48,51]);
assert.equal(byId('o-gwiazdo-betlejemska').measureStarts[byId('o-gwiazdo-betlejemska').refStart],24);
assert(songs.some(s=>s.form.some(b=>b.lines.some(([first,,start])=>start!==undefined&&start>s.measureStarts[first]))),'expected exact submeasure phrase boundary');
console.log('manual lyric regression checks passed');
// Away in a Manger: the supplied G-major lead sheet, including the anacrusis
// and the Am–D7 cadence before the final G.
const away=byId('intl-away-in-a-manger');
assert.equal(away.k,'G');
assert.deepEqual(Array.from(away.meter),[3,4]);
assert.equal(away.verseNumbers.length,3);
assert.equal(away.measureStarts[1],1);
assert.equal(away.measureStarts.at(-1),48);
assert.deepEqual(verseLines(away,1),['Away in a manger, no crib for a bed,','The little Lord Jesus laid down His sweet head.','The stars in the sky looked down where He lay,','The little Lord Jesus asleep on the hay.']);
assert.equal(verseLines(away,2)[3],'And stay by my cradle till morning is nigh.');
assert.equal(verseLines(away,3)[3],'And take us to heaven to live with Thee there.');
assert.equal(away.l[4],'The[D7] little Lord[G] Jesus a[Am]sleep on[D7] the[G] hay.');
assert.deepEqual(Array.from(away.form[0].lines,x=>Array.from(x.slice(2))),[[0,12],[12,24],[24,36],[36,48]]);
console.log('Away in a Manger reference checks passed');
// Second international batch: precise verse/ref boundaries and catalogue
// metadata, including compound-meter beats and independently chosen keys.
const addedCarols=[
 ['intl-angels-we-have-heard','G',[4,4],100,4,8,4,2,'en'],
 ['intl-god-rest-ye-merry','Am',[4,4],108,5,13,6,3,'en'],
 ['intl-first-noel','D',[3,4],96,6,17,4,2,'en'],
 ['intl-what-child-is-this','Em',[6,8],88,3,9,4,4,'en'],
 ['intl-once-in-royal-davids-city','C',[4,4],96,6,null,6,0,'en'],
 ['intl-o-little-town-of-bethlehem','G',[4,4],88,4,null,8,0,'en'],
 ['intl-ding-dong-merrily','G',[4,4],112,3,8,4,1,'en'],
 ['intl-i-saw-three-ships','G',[6,8],104,8,null,4,0,'en'],
 ['intl-il-est-ne','G',[4,4],128,3,8,4,4,'fr'],
 ['intl-es-ist-ein-ros','F',[2,4],84,3,null,7,0,'de'],
];
assert(songs.filter(s=>s.catalog==='international').length===30);
for(const [id,key,meter,bpm,verses,ref,verseLines,refLines,language] of addedCarols){
 const s=byId(id);assert(s,id);
 assert.equal(s.catalog,'international',id);assert.equal(s.language,language,id);
 assert.equal(s.k,key,id);assert.deepEqual(Array.from(s.meter),meter,id);assert.equal(s.bpm,bpm,id);
 assert.equal(s.verseNumbers.length,verses,id);assert.equal(s.refStart,ref,id);
 for(const v of s.verseNumbers){
  const blocks=s.form.filter(b=>b.verse===v);
  assert.equal(blocks.filter(b=>!b.ref).length,1,id+' verse '+v);
  assert.equal(blocks.find(b=>!b.ref).lines.length,verseLines,id+' verse '+v);
  if(ref!==null){
   const rb=blocks.find(b=>b.ref);assert(rb,id+' chorus '+v);
   assert.equal(rb.lines.length,refLines,id);
   assert.equal(rb.lines[0][2],s.measureStarts[ref],id+' chorus start');
   assert.equal(rb.lines.at(-1)[3],s.measureStarts.at(-1),id+' chorus end');
  }else assert(!blocks.some(b=>b.ref),id);
 }
}
assert.deepEqual(verseLines(byId('intl-angels-we-have-heard'),1),['Angels we have heard on high,','Sweetly singing o’er the plains,','And the mountains in reply','Echoing their joyous strains.','Gloria, in excelsis Deo!','Gloria, in excelsis Deo!']);
assert.equal(verseLines(byId('intl-first-noel'),1).at(-1),'Born is the King of Israel.');
assert.equal(verseLines(byId('intl-what-child-is-this'),1).at(-1),'The Babe, the Son of Mary.');
assert.equal(verseLines(byId('intl-il-est-ne'),1).at(-1),'Chantons tous son avènement!');
assert.equal(verseLines(byId('intl-es-ist-ein-ros'),1).at(-1),'wohl zu der halben Nacht.');
console.log('10 new international carol metadata, lyric and refrain checks passed');
// Final international batch: 30-song catalogue, selected traditional lyrics,
// accurate phrase boundaries and a shared chorus where applicable.
const finalCarols=[
 ['intl-o-holy-night','D',[6,8],52,3,null,9,0,'en'],
 ['intl-the-holly-and-the-ivy','G',[3,4],110,5,9,4,4,'en'],
 ['intl-coventry-carol','Am',[3,4],80,3,14,4,3,'en'],
 ['intl-in-the-bleak-midwinter','F',[4,4],76,3,null,8,0,'en'],
 ['intl-go-tell-it-on-the-mountain','D',[4,4],108,3,9,4,4,'en'],
 ['intl-o-du-froehliche','C',[4,4],104,3,null,6,0,'de'],
 ['intl-tu-scendi-dalle-stelle','C',[6,8],80,2,null,8,0,'it'],
 ['intl-fum-fum-fum','Am',[2,4],132,3,null,9,0,'ca'],
 ['intl-shchedryk','Em',[3,4],120,1,null,14,0,'uk'],
 ['intl-in-dulci-jubilo','G',[6,8],88,4,null,8,0,'de'],
];
for(const [id,key,meter,bpm,verses,ref,lines,refLines,language] of finalCarols){
 const s=byId(id);assert(s,id);
 assert.equal(s.catalog,'international',id);assert.equal(s.language,language,id);
 assert.equal(s.k,key,id);assert.deepEqual(Array.from(s.meter),meter,id);assert.equal(s.bpm,bpm,id);
 assert.equal(s.verseNumbers.length,verses,id);assert.equal(s.refStart,ref,id);
 for(const v of s.verseNumbers){
  const blocks=s.form.filter(b=>b.verse===v);
  assert.equal(blocks.filter(b=>!b.ref).length,1,id+' verse '+v);
  assert.equal(blocks.find(b=>!b.ref).lines.length,lines,id+' lines');
  if(ref!==null){
   const rb=blocks.find(b=>b.ref);assert(rb,id+' chorus '+v);assert.equal(rb.lines.length,refLines,id);
   assert.equal(rb.lines[0][2],s.measureStarts[ref],id+' chorus start');
   assert.equal(rb.lines.at(-1)[3],s.measureStarts.at(-1),id+' chorus end');
  }else assert(!blocks.some(b=>b.ref),id);
 }
}
assert.equal(verseLines(byId('intl-o-holy-night'),1).at(-1),'O night, O holy night, O night divine!');
assert.equal(verseLines(byId('intl-tu-scendi-dalle-stelle'),1)[1],'E vieni in una grotta al freddo al gelo;');
assert.equal(verseLines(byId('intl-shchedryk'),1)[0],'Щедрик, щедрик, щедрівочка,');
assert.equal(verseLines(byId('intl-fum-fum-fum'),1)[0],'El vint‑i‑cinc de desembre,');
assert.equal(verseLines(byId('intl-in-dulci-jubilo'),4).at(-1),'Eia wären wir da!');
console.log('Final 10 carols checked: 30 international, 28 Polish, MusicXML metadata, multi-language text and chorus boundaries OK');
