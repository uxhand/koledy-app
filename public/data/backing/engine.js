/* Playback of the supplied lead-sheet material, using existing PCM samples.
   Source positions and repeat structure come from the same timeline as lyrics. */
(function(root){
  "use strict";
  const names=["melody","chords","bass","arpeggio"],levels={melody:.34,chords:.18,bass:.30,arpeggio:.23};
  let bank=null,loading=null,state="idle",audioContext=null;
  let plan=null,source=null,layout=null,plannedRhythm=null,plannedBassPulse=null,voices=new Set(),gains=new Map(),scheduled=new Set(),route=null;
  const voiceTracks=new WeakMap();
  let plateNodes=[];
  // Finite plate-style diffusion on selected existing instrument tracks. Every signal path
  // is feed-forward, so no feedback loop can sustain or amplify itself.
  function connectPlate(context,input,output,mix){
    if(typeof context.createDelay!=="function"||typeof context.createBiquadFilter!=="function"){input.connect(output);return []}
    const nodes=[];
    const keep=node=>{nodes.push(node);return node};
    const gain=value=>{const n=keep(context.createGain());n.gain.value=value;return n};
    const delay=seconds=>{const n=keep(context.createDelay(1.6));n.delayTime.value=seconds;return n};
    const filter=(type,hz)=>{const n=keep(context.createBiquadFilter());n.type=type;n.frequency.value=hz;n.Q.value=.707;return n};
    try{
      const rt60=1.5,dry=gain(1-mix),wet=gain(mix);
      const pre=delay(.012),hp=filter("highpass",170),lp=filter("lowpass",6500);
      pre.connect(hp);hp.connect(lp);
      let diffuse=lp;
      for(const seconds of [.0047,.0091,.0133,.0217]){
        const d=delay(seconds),direct=gain(.55),tap=gain(-.45),sum=gain(1);
        diffuse.connect(direct);direct.connect(sum);
        diffuse.connect(d);d.connect(tap);tap.connect(sum);
        diffuse=sum;
      }
      // Finite, irregular reflections with a decaying envelope. Normalize
      // absolute tap weights to 1, further bounding the wet signal.
      const times=[.018,.034,.053,.077,.103,.139,.181,.239,.303,.379,.467,.569,.687,.819,.967,1.129,1.303,1.429];
      const weights=times.map(t=>Math.pow(10,-3*t/rt60)),total=weights.reduce((a,b)=>a+b,0);
      for(let i=0;i<times.length;i++){
        const d=delay(times[i]),tap=gain(weights[i]/total*(i%2===0?1:-1));
        diffuse.connect(d);d.connect(tap);tap.connect(wet);
      }
      dry.connect(output);wet.connect(output);input.connect(dry);input.connect(pre);
      return nodes;
    }catch(e){
      try{input.disconnect()}catch{}
      for(const node of nodes)try{node.disconnect()}catch{}
      input.connect(output);return [];
    }
  }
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
  // Play the user's specified arpeggiation of each existing chord.
  // Never invent a harmony or pitch: use only the chord's root, third
  // and fifth, and stop at its original end (including any silence).
  function arpeggioRhythm(meter,subdivision){
    return meter?.[1]===4&&(subdivision==="swing"||subdivision==="triplet")?subdivision:"eighth";
  }
  function arpeggioEvents(chords,meter,subdivision="eighth",gridOffset=0){
    if(!Array.isArray(chords)||!meter||!((meter[1]===4&&[2,3,4].includes(meter[0]))||(meter[0]===6&&meter[1]===8)))return [];
    const groups=new Map();
    for(const [start,end,note] of chords){
      if(end<=start)continue;
      const key=start+":"+end;
      if(!groups.has(key))groups.set(key,{start,end,notes:[]});
      groups.get(key).notes.push(note);
    }
    // Triple and compound meter use the requested three-tone eighth-note pattern;
    // 2/4 reuses the requested 4/4 pattern without any additional pitches.
    const rhythm=arpeggioRhythm(meter,subdivision),order=meter[0]===3||meter[1]===8?[0,1,2]:[0,1,2,1],result=[];
    const divisions=rhythm==="swing"?[2/3,1]:rhythm==="triplet"?[1/3,2/3,1]:null;
    function nextBeat(t){
      if(!divisions)return t+.5;
      const at=t+gridOffset,beat=Math.floor(at+1e-7);
      // Lock the swing/triplet grid to the playback beat, but play a
      // written chord change immediately even if it falls off that grid.
      const offset=divisions.find(d=>beat+d>at+1e-7)??1;
      return beat+offset-gridOffset;
    }
    for(const {start,end,notes} of groups.values()){
      const triad=[...new Set(notes)].sort((a,b)=>a-b).slice(0,3);
      if(triad.length!==3)continue;
      for(let i=0,t=start;t<end-1e-7;i++){
        const next=divisions?nextBeat(t):start+(i+1)*.5;
        result.push([t,Math.min(end,next),triad[order[i%order.length]]]);
        t=next;
      }
    }
    return result;
  }
  function bassPulseFor(meter,subdivision){
    return subdivision==="eighth"?(meter?.[1]===8&&meter[0]===6?1.5:1):0;
  }
  function bassEvents(notes,pulse,gridOffset=0){
    if(!Array.isArray(notes))return [];
    if(!pulse)return notes;
    const result=[];
    // Repeat only existing bass notes on primary beats. Keep written
    // chord changes and rests intact, even when they fall off the grid.
    for(const [start,end,note] of notes){
      for(let t=start;t<end-1e-7;){
        const next=(Math.floor((t+gridOffset+1e-7)/pulse)+1)*pulse-gridOffset;
        result.push([t,Math.min(end,next),note]);t=next;
      }
    }
    return result;
  }
  function planEvents(score,timeline,meter,subdivision="quarter"){
    if(!score||!timeline)return [];
    const spans=[];
    for(const l of timeline.lines){
      const last=spans[spans.length-1];
      if(last&&last.verse===l.verse&&Math.abs(last.end-l.start)<1e-7&&Math.abs(last.sourceEnd-l.sourceStart)<1e-7){
        last.end=l.end;last.sourceEnd=l.sourceEnd;
      }else spans.push({start:l.start,end:l.end,sourceStart:l.sourceStart,sourceEnd:l.sourceEnd,verse:l.verse});
    }
    const rhythm=arpeggioRhythm(meter,subdivision),arp=arpeggioEvents(score.tracks.chords,meter,rhythm),bassPulse=bassPulseFor(meter,subdivision);
    const result=[];
    for(const span of spans){
      const offset=span.start-span.sourceStart;
      const parts={...score.tracks,arpeggio:rhythm==="eighth"?arp:arpeggioEvents(score.tracks.chords,meter,rhythm,offset),bass:bassEvents(score.tracks.bass,bassPulse,offset)};
      for(const track of names)for(const [start,end,note] of parts[track]||[]){
        const from=Math.max(start,span.sourceStart),to=Math.min(end,span.sourceEnd);
        if(to-from>1e-7)result.push({track,note,start:span.start+from-span.sourceStart,end:span.start+to-span.sourceStart});
      }
    }
    result.sort((a,b)=>a.start-b.start||a.end-b.end);
    // Per-track identifiers stay stable when only arpeggio rhythm changes.
    const counts={melody:0,chords:0,bass:0,arpeggio:0};
    for(const e of result)e.key=e.track+":"+counts[e.track]++;
    return result;
  }
  // V5: sample banks for selected instruments only. A complete
  // patch is replaced atomically; an unsupported codec or failed download
  // leaves the original TimGM patch available.
  const hqNames=["Flet","Rhodes","Kontrabas","Smyczki","Gitara","Dzwonki","Fortepian","Organy","Skrzypce","Pizzicato","Gitara basowa"];
  async function loadHQ(context,completed){
    if(typeof context.decodeAudioData!=="function")return [];
    const base="/data/backing/hq/";
    const response=await fetch(base+"manifest.json?v=7",{credentials:"same-origin"});
    if(!response.ok)throw Error("HQ manifest unavailable");
    const manifest=await response.json();
    if(manifest.version!==1||!manifest.instruments)return [];
    return (await Promise.all(hqNames.map(async name=>{
      try{
        const patch=manifest.instruments[name];
        if(!patch||!/^([a-z]+)\.bin$/.test(patch.file)||!patch.zones?.length)throw Error("Invalid patch");
        const response=await fetch(base+patch.file+"?v=1",{credentials:"same-origin"});
        if(!response.ok)throw Error("HQ sample unavailable");
        const bytes=await response.arrayBuffer(),buffers={};
        for(const z of patch.zones){
          if(!Number.isInteger(z.offset)||!Number.isInteger(z.length)||z.offset<0||z.length<1||z.offset+z.length>bytes.byteLength)throw Error("Invalid HQ sample");
          const b=await new Promise((resolve,reject)=>{
            // Both Promise and callback variants of Web Audio are supported.
            const result=context.decodeAudioData(bytes.slice(z.offset,z.offset+z.length),resolve,reject);
            if(result?.then)result.then(resolve,reject);
          });
          buffers[z.sample]={buffer:b,loop0:z.loop0,loop1:z.loop1};
        }
        const ready={name,zones:patch.zones,buffers};completed.push(ready);return ready;
      }catch(e){return null}
    }))).filter(Boolean);
  }
  async function loadHQBounded(context){
    let timeout;const completed=[];
    try{return await Promise.race([loadHQ(context,completed),new Promise(resolve=>{timeout=setTimeout(()=>resolve(completed.slice()),12000)})])}
    catch(e){return []}
    finally{if(typeof clearTimeout==="function")clearTimeout(timeout)}
  }
  // Repeat only the first written chord from the supplied score, as requested
  // for interludes. Preserve its exact voicing and leave absent chords silent.
  function interludeEvents(score,barBeats,totalBars){
    if(!score||!Number.isFinite(barBeats)||barBeats<=0||![2,4].includes(totalBars))return [];
    const chords=(score.tracks.chords||[]).filter(([a,b,n])=>Number.isFinite(a)&&b>a&&Number.isFinite(n));
    if(!chords.length)return [];
    const first=Math.min(...chords.map(c=>c[0]));
    const notes=[...new Set(chords.filter(c=>Math.abs(c[0]-first)<1e-7).map(c=>c[2]))].sort((a,b)=>a-b);
    const events=[];
    for(let bar=0;bar<totalBars;bar++)for(const note of notes){
      events.push({track:"chords",note,start:bar*barBeats,end:(bar+1)*barBeats,level:.55});
    }
    return events;
  }
  function initBank(context){
    if(bank&&audioContext===context)return Promise.resolve();
    if(loading&&audioContext===context)return loading;
    audioContext=context;bank=null;state="loading";
    loading=fetch("/data/backing/instruments.json?v=6",{credentials:"same-origin"})
      .then(r=>{if(!r.ok)throw Error("Sample bank unavailable");return r.json()})
      .then(async data=>{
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
        const patches={...data.patches};
        const hq=await loadHQBounded(context);
        if(audioContext!==context)return;
        for(const patch of hq){patches[patch.name]=patch.zones;Object.assign(buffers,patch.buffers)}
        bank={buffers,patches};state="ready";
      }).catch(e=>{if(audioContext===context){state="error";bank=null}throw e})
        .finally(()=>{if(audioContext===context)loading=null});
    return loading;
  }
  function trackLevel(track,id){return (track?.enabled?Math.max(0,Math.min(1,track.volume/100)):0)*(levels[id]||0)}
  function reset(drain=false){
    const oldVoices=voices,oldGains=gains,oldPlate=plateNodes;voices=new Set();gains=new Map();plateNodes=[];scheduled=new Set();route=null;
    const dispose=()=>{
      for(const src of oldVoices){try{src.stop()}catch{}}
      for(const gain of oldGains.values()){try{gain.disconnect()}catch{}}
      for(const node of oldPlate){try{node.disconnect()}catch{}}
      oldVoices.clear();oldGains.clear();
    };
    if(drain)setTimeout(dispose,1500);else dispose();
  }
  function invalidate(){reset();source=layout=plan=plannedRhythm=plannedBassPulse=null}
  function resetTrack(trackId){
    for(const src of voices)if(voiceTracks.get(src)===trackId){
      try{src.stop()}catch{}
      voices.delete(src);
    }
    for(const key of scheduled)if(typeof key==="string"&&key.startsWith(trackId+":"))scheduled.delete(key);
  }
  function updateTrack(track){
    const gain=gains.get(track.id);
    if(gain&&audioContext){
      gain.gain.cancelScheduledValues(audioContext.currentTime);
      gain.gain.setTargetAtTime(trackLevel(track,track.id),audioContext.currentTime,.015);
    }
  }
  function playNote(context,event,track,position,limit,tempo,transpose,time,nextMelody){
    const patch=bank.patches[track.instrument];
    if(!patch?.length)return;
    // Arpeggio glockenspiel is an additional octave above the melody glockenspiel.
    // Organ stays one octave above the score.
    let note=event.note+transpose+(track.instrument==="Dzwonki"?(event.track==="arpeggio"?36:24):track.instrument==="Organy"?12:0);
    // Bass only: notes strictly above G4 (g razkreślne, MIDI 67) sound 8va lower.
    if(event.track==="bass"&&note>67)note-=12;
    const zone=patch.reduce((a,b)=>Math.abs(b.anchor-note)<Math.abs(a.anchor-note)?b:a),s=bank.buffers[zone.sample];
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
    const legato=event.track==="melody"&&["Fortepian","Skrzypce"].includes(track.instrument);
    // Join different pitches only when the next written note is adjacent.
    // Never extend a note into a rest, interlude or playback boundary.
    const joined=legato&&nextMelody&&nextMelody.note!==event.note&&Math.abs(nextMelody.start-event.end)<1e-7;
    const overlap=joined?Math.max(0,Math.min(track.instrument==="Skrzypce"?.035:.018,(limit-end)/tempo,(nextMelody.end-nextMelody.start)/tempo*.15)):0;
    const short=Math.min(zone.recorded?.005:.012,duration/3),tail=Math.min(legato?.012:.09,duration/3);
    const hold=overlap>0?duration:Math.max(short,duration-tail);
    const level=event.level??1;
    env.gain.setValueAtTime(0,now);env.gain.linearRampToValueAtTime(level,now+short);
    const plucked=["Fortepian","Rhodes","Gitara","Dzwonki","Harfa","Kontrabas","Pizzicato","Gitara basowa"].includes(track.instrument);
    // The new recordings already contain the natural decay/attack dynamics.
    env.gain.linearRampToValueAtTime(level*(zone.recorded?1:plucked?.35:.85),now+hold);
    env.gain.linearRampToValueAtTime(0,now+duration+overlap);
    src.connect(env);env.connect(gains.get(event.track));
    const set=voices;set.add(src);voiceTracks.set(src,event.track);
    src.onended=()=>{set.delete(src);src.disconnect();env.disconnect()};
    src.start(now);src.stop(now+duration+overlap+.01);
  }
  function schedule(options){
    const {context,song,timeline,tracks,output,position,limit,tempo,transpose,interlude,subdivision}=options;
    const score=scoreFor(song);
    if(!bank||state!=="ready"||audioContext!==context||!score||!output||!Number.isFinite(position)||tempo<=0)return;
    const meter=playbackMeter(song),rhythm=arpeggioRhythm(meter,subdivision),pulse=bassPulseFor(meter,subdivision);
    if(source!==score||layout!==timeline){
      invalidate();source=score;layout=timeline;plannedRhythm=rhythm;plannedBassPulse=pulse;plan=planEvents(score,timeline,meter,subdivision);
    }else if(plannedRhythm!==rhythm||plannedBassPulse!==pulse){
      if(plannedRhythm!==rhythm)resetTrack("arpeggio");
      if(plannedBassPulse!==pulse)resetTrack("bass");
      plannedRhythm=rhythm;plannedBassPulse=pulse;plan=planEvents(score,timeline,meter,subdivision);
    }
    if(route!==output){
      reset();route=output;
      for(const track of tracks){if(!names.includes(track.id))continue;const gain=context.createGain();gain.gain.value=trackLevel(track,track.id);const mix=track.id==="melody"?.20:track.id==="arpeggio"&&track.instrument==="Dzwonki"?.288:0;if(mix)plateNodes.push(...connectPlate(context,gain,output,mix));else gain.connect(output);gains.set(track.id,gain)}
    }
    const horizon=Math.min(limit,position+tempo*.13),time=context.currentTime+.012;
    const events=interlude?interludeEvents(score,interlude.barBeats,interlude.totalBars):plan;
    for(let i=0;i<events.length;i++){
      const e=events[i],key=interlude?"interlude:"+interlude.boundary+":"+i:e.key;
      if(e.start>=horizon)break;
      if(e.end<=position||e.start>=limit||scheduled.has(key))continue;
      const track=tracks.find(t=>t.id===e.track);
      if(!track||!gains.has(e.track)||!track.enabled)continue;
      const nextMelody=e.track==="melody"&&["Fortepian","Skrzypce"].includes(track.instrument)?events.slice(i+1).find(n=>n.track==="melody"):null;
      scheduled.add(key);playNote(context,e,track,position,limit,tempo,transpose,time,nextMelody);
    }
  }
  root.Backing={scoreFor,playbackMeter,arpeggioEvents,planEvents,bassEvents,bassPulseFor,interludeEvents,initBank,reset,invalidate,updateTrack,schedule,state:()=>state};
})(typeof window==="undefined"?globalThis:window);
