/* Playback of the supplied lead-sheet material, using existing PCM samples.
   Source positions and repeat structure come from the same timeline as lyrics. */
(function(root){
  "use strict";
  const names=["melody","chords","bass"],levels={melody:.34,chords:.18,bass:.30};
  let bank=null,loading=null,state="idle",audioContext=null;
  let plan=null,source=null,layout=null,voices=new Set(),gains=new Map(),scheduled=new Set(),route=null;
  function scoreFor(song){
    if(!song)return null;
    const score=root.BackingScores?.[song.score];
    if(!score||score.sourceHash!==song.sourceHash||score.measureStarts.length!==song.measureStarts.length||
       score.measureStarts.some((n,i)=>Math.abs(n-song.measureStarts[i])>1e-7))return null;
    return score;
  }
  function playbackMeter(song){
    return song?.score==="przybiezeli-do-betlejem.musicxml"&&scoreFor(song)?[4,4]:song?.meter||[4,4];
  }
  function planEvents(score,timeline){
    if(!score||!timeline)return [];
    const spans=[];
    for(const l of timeline.lines){
      const last=spans[spans.length-1];
      if(last&&last.verse===l.verse&&Math.abs(last.end-l.start)<1e-7&&Math.abs(last.sourceEnd-l.sourceStart)<1e-7){
        last.end=l.end;last.sourceEnd=l.sourceEnd;
      }else spans.push({start:l.start,end:l.end,sourceStart:l.sourceStart,sourceEnd:l.sourceEnd,verse:l.verse});
    }
    const result=[];
    for(const span of spans)for(const track of names)for(const [start,end,note] of score.tracks[track]||[]){
      const from=Math.max(start,span.sourceStart),to=Math.min(end,span.sourceEnd);
      if(to-from>1e-7)result.push({track,note,start:span.start+from-span.sourceStart,end:span.start+to-span.sourceStart});
    }
    result.sort((a,b)=>a.start-b.start||a.end-b.end);
    return result;
  }
  function initBank(context){
    if(bank&&audioContext===context)return Promise.resolve();
    if(loading&&audioContext===context)return loading;
    audioContext=context;state="loading";
    loading=fetch("/data/backing/instruments.json?v=1",{credentials:"same-origin"})
      .then(r=>{if(!r.ok)throw Error("Sample bank unavailable");return r.json()})
      .then(data=>{
        if(audioContext!==context)return;
        const buffers={};
        for(const [id,s] of Object.entries(data.samples)){
          const pcm=atob(s.pcm);
          if(pcm.length%2||pcm.length>500000)throw Error("Invalid sample");
          const b=context.createBuffer(1,pcm.length/2,s.rate),channel=b.getChannelData(0);
          for(let i=0;i<channel.length;i++){
            const v=pcm.charCodeAt(2*i)|(pcm.charCodeAt(2*i+1)<<8);
            channel[i]=(v>=32768?v-65536:v)/32768;
          }
          buffers[id]={buffer:b,loop0:s.loop0/s.rate,loop1:s.loop1/s.rate};
        }
        bank={buffers,patches:data.patches};state="ready";
      }).catch(e=>{if(audioContext===context){state="error";bank=null}throw e})
        .finally(()=>{if(audioContext===context)loading=null});
    return loading;
  }
  function trackLevel(track,id){return (track?.enabled?Math.max(0,Math.min(1,track.volume/100)):0)*(levels[id]||0)}
  function reset(drain=false){
    const oldVoices=voices,oldGains=gains;voices=new Set();gains=new Map();scheduled=new Set();route=null;
    const dispose=()=>{
      for(const src of oldVoices){try{src.stop()}catch{}}
      for(const gain of oldGains.values()){try{gain.disconnect()}catch{}}
      oldVoices.clear();oldGains.clear();
    };
    if(drain)setTimeout(dispose,1500);else dispose();
  }
  function invalidate(){reset();source=layout=plan=null}
  function updateTrack(track){
    const gain=gains.get(track.id);
    if(gain&&audioContext){
      gain.gain.cancelScheduledValues(audioContext.currentTime);
      gain.gain.setTargetAtTime(trackLevel(track,track.id),audioContext.currentTime,.015);
    }
  }
  function playNote(context,event,track,position,limit,tempo,transpose,time){
    const patch=bank.patches[track.instrument];
    if(!patch?.length)return;
    const note=event.note+transpose,zone=patch.reduce((a,b)=>Math.abs(b.anchor-note)<Math.abs(a.anchor-note)?b:a),s=bank.buffers[zone.sample];
    if(!s)return;
    const start=Math.max(event.start,position),end=Math.min(event.end,limit);
    const duration=(end-start)/tempo;
    if(duration<=.001)return;
    const src=context.createBufferSource(),env=context.createGain(),now=time+Math.max(0,(start-position)/tempo);
    src.buffer=s.buffer;src.playbackRate.value=Math.pow(2,(note-zone.root+zone.tune/100)/12);
    if(zone.loop&&s.loop0>=0&&s.loop1>s.loop0&&s.loop1<=s.buffer.duration){
      src.loop=true;src.loopStart=s.loop0;src.loopEnd=s.loop1;
    }
    // Apply level envelope to the existing sample; no pitches or rhythms are generated.
    const short=Math.min(.012,duration/3),tail=Math.min(.09,duration/3);
    env.gain.setValueAtTime(0,now);env.gain.linearRampToValueAtTime(1,now+short);
    const plucked=["Fortepian","Rhodes","Gitara","Gitara basowa","Kontrabas"].includes(track.instrument);
    env.gain.linearRampToValueAtTime(plucked?.35:.85,now+Math.max(short,duration-tail));
    env.gain.linearRampToValueAtTime(0,now+duration);
    src.connect(env);env.connect(gains.get(event.track));
    const set=voices;set.add(src);
    src.onended=()=>{set.delete(src);src.disconnect();env.disconnect()};
    src.start(now);src.stop(now+duration+.01);
  }
  function schedule(options){
    const {context,song,timeline,tracks,output,position,limit,tempo,transpose}=options;
    const score=scoreFor(song);
    if(!bank||state!=="ready"||audioContext!==context||!score||!output||!Number.isFinite(position)||tempo<=0)return;
    if(source!==score||layout!==timeline){invalidate();source=score;layout=timeline;plan=planEvents(score,timeline)}
    if(route!==output){
      reset();route=output;
      for(const track of tracks){if(!names.includes(track.id))continue;const gain=context.createGain();gain.gain.value=trackLevel(track,track.id);gain.connect(output);gains.set(track.id,gain)}
    }
    const horizon=Math.min(limit,position+tempo*.13),time=context.currentTime+.012;
    for(let i=0;i<plan.length;i++){
      const e=plan[i];if(e.start>=horizon)break;
      if(e.end<=position||e.start>=limit||scheduled.has(i))continue;
      const track=tracks.find(t=>t.id===e.track);
      if(!track||!gains.has(e.track))continue;
      scheduled.add(i);playNote(context,e,track,position,limit,tempo,transpose,time);
    }
  }
  root.Backing={scoreFor,playbackMeter,planEvents,initBank,reset,invalidate,updateTrack,schedule,state:()=>state};
})(typeof window==="undefined"?globalThis:window);
