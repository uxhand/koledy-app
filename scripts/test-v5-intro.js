const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const html=fs.readFileSync(path.join(__dirname,"../public/index.html"),"utf8");
const get=(start,end)=>html.slice(html.indexOf(start),html.indexOf(end,html.indexOf(start)));
for(const meter of [2,3,4,6])for(const mode of ["click","backing"]){
 let now=0,timerFn=null,seq=0,callbacks=[],resumes=0,heldTicks=0,resetCount=0;
 const pulses=[],transitions=[],gateEvents=[];
 const button={attrs:{},setAttribute(k,v){this.attrs[k]=v}};
 const bus=()=>({input:{gain:{cancelScheduledValues(){},setValueAtTime(v,t){gateEvents.push([v,t])}}},output:{},delay:{},kind:"backing"});
 const c=vm.createContext({
  ctx:{currentTime:0,resume(){}},intro:false,introPending:null,nextBarAudioAt:0,held:false,playing:true,counting:false,starting:false,
  beats:meter,bpm:120,subdivision:meter===6?"eighth":"swing",v4Tab:mode,audioEnabled:true,backingClickEnabled:true,
  transportAudio:null,clickAudio:null,countInAudio:null,gen:0,timer:null,ui:{intro:button},retiringAudio:new Set(),
  document:{getElementById:()=>button},I18n:{text:s=>s},performance:{now:()=>now*1000},last:100,scoreBeats:0,
  timeline:{boundaries:[meter===6?3:meter,90],duration:100},interludeDone:new Set(),interludeRemaining:0,
  ov:{},raf:1,countInAnchor:null,selectedStart:-1,lines:[],y:0,y0:0,tv:{clientWidth:320},apply(){},pushTV(){},
  requestAnimationFrame(){heldTicks++;return 1},cancelAnimationFrame(){},
  makeTransportAudio:bus,disconnectAudio(){},Backing:{reset(){resetCount++}},scheduleBacking(){},
  startScroll(resume){assert.equal(resume,true);resumes++;c.playing=true;c.last=now*1000},
  tick(ts){c.scoreBeats=c.timeline.boundaries[0];c.interludeDone.add(c.scoreBeats);c.interludeRemaining=8;c.last=ts},
  setTimeout(fn,delay){callbacks.push({fn,at:now+delay/1000,id:++seq});return seq},
  setInterval(fn){timerFn=fn;return ++seq},clearInterval(){timerFn=null},
  stopClicks(){c.gen++;c.introPending=null;c.nextBarAudioAt=0},shouldPlayClick:()=>true,click(){},flash(k){pulses.push(k)},
 });
 vm.runInContext(get("function startClicks(","function setBpm(")+get("function armIntroGate(","function toggleNabij("),c);
 const commit=c.commitIntroAtBar;c.commitIntroAtBar=(t,g)=>{const before=c.intro;commit(t,g);if(before!==c.intro)transitions.push({t,intro:c.intro})};
 c.startClicks(Infinity,-1,null);
 const advance=t=>{while(callbacks.length){callbacks.sort((a,b)=>a.at-b.at);if(callbacks[0].at>t+1e-10)break;const x=callbacks.shift();now=x.at;c.ctx.currentTime=now;x.fn()}now=t;c.ctx.currentTime=t;if(timerFn)timerFn()};
 const bar=(meter===6?2:meter)*.5,first=.1;
 for(let t=0;t<first+.21;t+=.025)advance(t);
 c.toggleIntro();assert.equal(c.intro,false);assert.equal(c.playing,true);assert.equal(button.attrs["data-pending"],"true");
 // Cancel before the bar, then request again.
 c.toggleIntro();assert.equal(c.introPending,null);c.toggleIntro();
 for(let t=now+.025;t<first+bar-.02;t+=.025)advance(t);
 assert.equal(c.playing,true);assert.equal(transitions.length,0);
 advance(first+bar+.001);
 assert.equal(c.held,true);assert.equal(c.playing,false);assert.equal(c.intro,true);assert.equal(c.interludeRemaining,0);
 assert.equal(c.interludeDone.has(c.timeline.boundaries[0]),true);
 assert(Math.abs(transitions[0].t-(first+bar))<1e-8);
 assert.equal(button.attrs["data-pending"],"false");
 if(mode==="backing"){assert(resetCount>0);assert(gateEvents.some(([v,t])=>v===0&&Math.abs(t-(first+bar))<1e-7))}
 c.toggleIntro();assert.equal(c.held,true);assert.equal(resumes,0);
 for(let t=now+.025;t<first+2*bar-.02;t+=.025)advance(t);
 assert.equal(c.held,true);
 advance(first+2*bar+.001);assert.equal(c.held,false);assert.equal(c.playing,true);assert.equal(c.intro,false);assert.equal(c.interludeRemaining,0);assert.equal(resumes,1);
 assert(Math.abs(transitions[1].t-(first+2*bar))<1e-8);
 assert(heldTicks>0);
}
console.log("Intro toggles on next primary bar in both modes and all meters; cancellation and interlude skip passed.");
