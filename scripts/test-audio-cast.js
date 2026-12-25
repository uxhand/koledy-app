const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),crypto=require("node:crypto");
const root=path.join(__dirname,"..");
const read=p=>fs.readFileSync(path.join(root,p),"utf8");
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn){for(let i=0;i<100;i++){if(fn())return;await wait(30)}throw Error("Timed out")}
const sdp="v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\na=candidate:1 1 UDP 2122260223 host.local 12345 typ host\r\n";
const records=new Map(),peerConfigs=[];
const relayEntry={urls:["turns:turn.cloudflare.com:443?transport=tcp"],username:"temporary-user",credential:"temporary-password"};
let enableRelay=false;
class XHR{
 open(method,url){this.method=method;this.url=new URL(url,"https://beta.seeng.app")}
 setRequestHeader(){}
 send(body){
  const payload=body?JSON.parse(body):null,id=payload?.id||this.url.searchParams.get("id"),ticket=payload?.ticket||this.url.searchParams.get("ticket");
  const entry=records.get(id)||{};records.set(id,entry);
  let result;
  if(payload?.type==="ice"){result={iceServers:enableRelay?[relayEntry]:[]}}
  else if(payload){entry[payload.type]=payload.sdp||payload.reason||true;result={ok:true}}
  else result=ticket==="screen"?{offer:entry.offer||null}:{answer:entry.answer||null,status:entry.error?"error":entry.ready?"ready":null,reason:entry.error,progress:entry.progress};
  this.status=200;this.responseText=JSON.stringify(result);queueMicrotask(()=>this.onload());
 }
}
class Peer{
 constructor(config){peerConfigs.push(config);assert(config.iceServers.some(s=>s.urls==="stun:stun.cloudflare.com:443"));assert.equal(config.iceTransportPolicy,"all");this.iceGatheringState="complete";this.iceConnectionState="new";this.connectionState="new";this.localDescription=null}
 addTrack(){}
 createOffer(){return Promise.resolve({type:"offer",sdp})}
 createAnswer(){return Promise.resolve({type:"answer",sdp})}
 setLocalDescription(d){this.localDescription=d;return Promise.resolve()}
 setRemoteDescription(d){
  this.iceConnectionState="connected";this.connectionState="connected";
  if(d.type==="offer"&&this.ontrack)this.ontrack({track:{kind:"audio"},streams:[{}]});
  this.onconnectionstatechange?.();return Promise.resolve()
 }
 close(){this.connectionState="closed"}
 addEventListener(){}
 removeEventListener(){}
}
const window={RTCPeerConnection:Peer,Promise,crypto:crypto.webcrypto,isSecureContext:true};
const code=vm.createContext({window,XMLHttpRequest:XHR,Uint8Array,setTimeout,clearTimeout});
vm.runInContext(read("public/data/audio-cast.js"),code);
const A=window.AudioCast;
function node(){return {outputs:[],gain:{value:1},connect(n){this.outputs.push(n)},disconnect(n){this.outputs=this.outputs.filter(x=>x!==n)}}}
const gains=[],silence=[],limiters=[],ceilings=[],castDestinations=[],dest=node(),ctx={destination:dest,createGain(){const g=node();gains.push(g);return g},resume:()=>Promise.resolve(),
 createDynamicsCompressor(){const n=node();for(const k of ["threshold","knee","ratio","attack","release"])n[k]={value:0};limiters.push(n);return n},
 createWaveShaper(){const n=node();ceilings.push(n);return n},createConstantSource(){
 const n=Object.assign(node(),{offset:{value:1},start(){this.started=true},stop(){this.stopped=true}});silence.push(n);return n;
},createMediaStreamDestination(){
 const t={stop(){this.stopped=true}},d=node();d.stream={getTracks:()=>[t],getAudioTracks:()=>[t]};castDestinations.push(d);return d;
}};
function element(){return {style:{},handlers:{},focus(){},addEventListener(e,fn){this.handlers[e]=fn}}}
(async()=>{
 // The source is intentionally silent: test routing and handshakes, not music.
 const output=node();A.route(ctx,output);
 assert.equal(output.outputs[0],gains[0]);const local=gains[1];assert.equal(local.gain.value,1);
 const master=gains[0],limiter=limiters[0],ceiling=ceilings[0];
 assert.equal(master.gain.value,1.56);assert(Math.abs(master.gain.value/1.2-1.30)<1e-10);assert.equal(master.outputs[0],limiter);assert.equal(limiter.outputs[0],ceiling);assert.equal(ceiling.outputs[0],local);
 assert.equal(limiter.threshold.value,-2);assert.equal(limiter.ratio.value,20);
 assert(Math.max(...ceiling.curve)<=.951&&Math.min(...ceiling.curve)>=-.951);
 for(let i=0;i<ceiling.curve.length;i++){const x=2*i/(ceiling.curve.length-1)-1;if(Math.abs(x)<.9)assert(Math.abs(ceiling.curve[i]-x)<1e-6);if(i)assert(ceiling.curve[i]>=ceiling.curve[i-1]);}
 const output2=node();A.route(ctx,output2);assert.equal(output2.outputs[0],master);assert.equal(limiters.length,1);
 let castId="",state="",message="";
 const sender=A.createSender({getContext:()=>ctx,getTicket:()=>"pilot",onState:(s,m)=>{state=s;message=m},onRequest:id=>castId=id});
 const button=element(),audio=Object.assign(element(),{srcObject:null,paused:true,play(){this.paused=false;this.handlers.playing();return Promise.resolve()},pause(){this.paused=true;this.handlers.pause?.()}});
 const receiver=A.createReceiver({ticket:"screen",button,audio});
 sender.start();await until(()=>castId);assert.equal(state,"pending");assert.equal(local.gain.value,1,"phone remains audible until receiver confirms");assert.equal(silence[0].offset.value,0);assert(silence[0].started);assert(ceiling.outputs.includes(castDestinations[0]));assert(!master.outputs.includes(castDestinations[0]));
 receiver.observe(castId);assert.equal(button.style.display,"block");
 // A TV that allows autoplay connects and plays without any button press.
 await until(()=>state==="active");assert.equal(local.gain.value,0);assert.equal(audio.paused,false);assert.equal(button.style.display,"none");
 sender.start();assert.equal(state,"idle");assert.equal(castId,"");assert.equal(local.gain.value,1,"turning off TV restores phone immediately");assert(!ceiling.outputs.includes(castDestinations[0]));
 receiver.observe("");assert.equal(audio.srcObject,null);
 // Simulate Firefox blocking the initial asynchronous play attempt. Verify
 // TURN credentials (when configured) are provided to both peers.
 enableRelay=true;sender.start();await until(()=>castId);
 let blockedOnce=true;
 audio.play=function(){if(blockedOnce){blockedOnce=false;return Promise.reject(Error("NotAllowedError"))}this.paused=false;this.handlers.playing();return Promise.resolve()};
 receiver.observe(castId);
 await until(()=>button.textContent==="Odtwórz dźwięk"&&!button.disabled);
 await until(()=>message.includes("blokuje automatyczne"));
 assert.equal(local.gain.value,1,"no mute during autoplay block");
 button.onclick();await until(()=>state==="active");assert.equal(local.gain.value,0);
 assert(peerConfigs.slice(-2).every(p=>p.iceServers.some(s=>Array.isArray(s.urls)&&s.urls.includes(relayEntry.urls[0])&&s.credential===relayEntry.credential)));enableRelay=false;
 sender.stop();receiver.observe("");assert(silence.every(n=>n.stopped));
 // Reject missing candidates rather than send an unusable offer.
 class NoCandidates extends Peer{createOffer(){return Promise.resolve({type:"offer",sdp:"v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\n"})}}
 window.RTCPeerConnection=NoCandidates;sender.start();await until(()=>state==="error");assert.match(message,/ICE/);assert.equal(castId,"");assert.equal(local.gain.value,1);
 window.RTCPeerConnection=Peer;
 // Unsupported screen never makes the phone silent.
 sender.start();await until(()=>castId);
 window.RTCPeerConnection=undefined;receiver.observe(castId);await until(()=>state==="error");
 assert.match(message,/nie obsługuje/);assert.equal(local.gain.value,1);receiver.observe("");
 window.RTCPeerConnection=Peer;
 // A legacy audio context without a protection node retains unity volume.
 const legacy={destination:node(),createGain:()=>node()},legacyInput=node();A.route(legacy,legacyInput);
 assert.equal(legacyInput.outputs[0].gain.value,1);
 // Test the controller’s production pairing flow, not only the WebRTC helper.
 const html=read("public/index.html");
 const connectCode=html.slice(html.indexOf("async function connect(code,withoutTV=false)"),html.indexOf("let savedRoom=room;"));
 async function testPairing(withoutTV,failAttach=false){
   let attached=false,starts=0;
   const status={},elementStub={hidden:true};
   const c=vm.createContext({
     ch:null,connected:false,activeTicket:"",sessionWithoutTV:false,room:"",parsePilotTicket:x=>x,
     AblyPubSub:{createClient(){return {channels:{get(){return {async attach(){if(failAttach)throw Error("attach failed");attached=true}}}},connection:{on(){}}}}},
     document:{getElementById:()=>status,querySelector:()=>elementStub,documentElement:{classList:{remove(){}}}},
     sessionStorage:{setItem(){},removeItem(){}},location:{hash:""},history:{},
     paintPreviewControls(){},syncPreviewTextScale(){},renderTV(){},renderPilot(){},pushTV(){},setInterval(){},console:{error(){}},
     tvCast:{state:()=>"idle",start(){assert(attached);assert.equal(c.activeTicket,"room.pilot");assert.equal(c.sessionWithoutTV,false);starts++}}
   });
   vm.runInContext(connectCode,c);
   await c.connect("room.pilot",withoutTV);
   assert.equal(starts,withoutTV||failAttach?0:1);
   if(!failAttach){await c.connect("room.pilot",withoutTV);assert.equal(starts,withoutTV?0:1,"do not restart after manual cancellation");}
 }
 await testPairing(false);await testPairing(true);await testPairing(false,true);
 console.log("Audio cast: automatic pairing and TV playback, autoplay confirmation, local-only session, cancellation and unsupported-TV fallback (mock WebRTC) passed");
 // Verify the real API's role checks with an in-memory Ably replacement.
 const channels=new Map();
 const createHttpClient=()=>({channels:{get(name){
   if(!channels.has(name))channels.set(name,[]);
   const list=channels.get(name);
   return {history:async()=>({items:list.slice().reverse()}),publish:async(name,data)=>{list.push({name,data})}}
 }}});
 const env={ABLY_API_KEY:"test-key"};let relayRequests=0;
 const apiCode=vm.createContext({module:{exports:{}},require:n=>n==="@ably/pubsub-server"?{createHttpClient}:require(n),process:{env},Buffer,console,AbortSignal,
   fetch:async(url,opts)=>{relayRequests++;assert.equal(url,"https://rtc.live.cloudflare.com/v1/turn/keys/key-id/credentials/generate-ice-servers");assert.equal(opts.headers.Authorization,"Bearer server-only-secret");assert(JSON.parse(opts.body).ttl<=7200);
     return {ok:true,json:async()=>({iceServers:[relayEntry,{urls:["turn:untrusted.example:443"],username:"x",credential:"y"}]})};
   }});

 vm.runInContext(read("api/ably-token.js"),apiCode);
 const api=apiCode.module.exports;
 async function call(query,body,headers={}){
  let result,code;await api({method:body?"POST":"GET",query,body,headers},{setHeader(){},status(c){code=c;return this},json(d){result=d;return this}});
  return {code,result};
 }
 const session=(await call({action:"session"})).result,other=(await call({action:"session"})).result;
 const viewer=(await call({action:"viewer",ticket:session.pilot})).result;
 assert.equal(viewer.audio,undefined,"viewer must never receive the screen-audio ticket");
 const id="a".repeat(32),action="audio-signal";
 const post=(ticket,type,extra={})=>call({action},{ticket,id,type,...extra});
 const get=ticket=>call({action,ticket,id});
 const noRelay=await post(session.pilot,"ice");assert.equal(noRelay.code,200);assert.equal(noRelay.result.iceServers.length,0);assert.equal(relayRequests,0);
 env.CF_TURN_KEY_ID="key-id";env.CF_TURN_KEY_API_TOKEN="server-only-secret";
 assert.equal((await post(viewer.tv,"ice")).code,403);
 assert.equal((await post("invalid","ice")).code,403);
 const relayPilot=await post(session.pilot,"ice"),relayTV=await post(session.audio,"ice");
 for(const response of [relayPilot,relayTV]){
   assert.equal(response.code,200);assert.equal(response.result.iceServers.length,1);
   assert.equal(response.result.iceServers[0].credential,relayEntry.credential);
   assert(!JSON.stringify(response.result).includes("server-only-secret"));
 }
 assert.equal(relayRequests,2);
 delete env.CF_TURN_KEY_ID;delete env.CF_TURN_KEY_API_TOKEN;
 assert.equal((await post(session.pilot,"answer",{sdp})).code,403);
 assert.equal((await post(viewer.tv,"answer",{sdp})).code,403);
 assert.equal((await post(session.audio,"offer",{sdp})).code,403);
 assert.equal((await post(session.pilot,"offer",{sdp:sdp+"m=video 9 RTP/AVP 1\r\n"})).code,400);
 assert.equal((await post(session.pilot,"offer",{sdp})).code,200);
 assert.equal((await get(other.audio)).result.offer,null,"signals are room-bound");
 assert.equal((await get(session.audio)).result.offer,sdp);
 assert.equal((await post(session.audio,"answer",{sdp})).code,200);
 assert.equal((await post(session.audio,"progress",{reason:"autoplay"})).code,200);
 assert.equal((await get(session.pilot)).result.progress,"autoplay");
 assert.equal((await post(session.audio,"ready")).code,200);
 assert.equal((await get(session.pilot)).result.status,"ready");
 assert.equal((await get(session.pilot)).result.answer,sdp);
 assert.equal((await call({action,ticket:session.pilot,id},null,{"sec-fetch-site":"cross-site"})).code,403);
 console.log("Audio signaling: signed screen-only role, cross-room isolation, SDP scope and cross-site checks passed");
 // Older browser with neither protection node keeps unity rather than an unsafe boost.
 const legacyGains=[],legacyAudio={destination:node(),createGain(){const g=node();legacyGains.push(g);return g}};
 A.route(legacyAudio,node());assert.equal(legacyGains[0].gain.value,1);

})().catch(e=>{console.error(e);process.exit(1)});
