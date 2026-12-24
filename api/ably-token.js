const { createHttpClient } = require("@ably/pubsub-server");
const crypto = require("node:crypto");
const {isIP}=require("node:net");
const limits = new Map();
const SESSION_MS = 8 * 60 * 60 * 1000;
function sign(key, body) {
  return crypto.createHmac("sha256", key).update("koledy-v2:"+body).digest("base64url");
}
function issue(key, room, role, exp) {
  const body = [room,role,exp].join(".");
  return body+"."+sign(key,body);
}
function verify(key, token, role) {
  if(typeof token!=="string" || token.length>150) return null;
  const p=token.split(".");
  if(p.length!==4 || !/^[a-f0-9]{32}$/.test(p[0]) || p[1]!==role || !/^\d{13}$/.test(p[2]) || !/^[A-Za-z0-9_-]{43}$/.test(p[3])) return null;
  const expected=sign(key,p.slice(0,3).join("."));
  if(!crypto.timingSafeEqual(Buffer.from(expected),Buffer.from(p[3]))) return null;
  const remaining=Number(p[2])-Date.now();
  return remaining>0 && remaining<=SESSION_MS ? {room:p[0],remaining} : null;
}
// A six-digit code is sufficient only in the same public network.
// Different networks require a second short-lived, TV-only confirmation.
// IPv6 privacy addresses within the same /64 use the same network scope.
// No clear IP or pilot ticket is stored in the pairing channels.
const PAIR_MS=90000;
function networkScope(req,key){
  let ip=String(req.headers["x-vercel-forwarded-for"]||"").split(",")[0].trim();
  if(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.test(ip))ip=ip.slice(7);
  const family=isIP(ip);
  if(!family)return null;
  if(family===6){
    const normalized=new URL("http://["+ip+"]").hostname.slice(1,-1);
    const parts=normalized.split("::"),left=parts[0]?parts[0].split(":"):[],right=parts[1]?parts[1].split(":"):[];
    const expanded=parts.length===2?[...left,...Array(8-left.length-right.length).fill("0"),...right]:left;
    ip=expanded.slice(0,4).map(n=>parseInt(n,16).toString(16)).join(":")+"/64";
  }
  return crypto.createHmac("sha256",key).update("koledy-pair-network:"+ip).digest("hex");
}
function pairChannel(key,code){
  return "koledy:pair:"+crypto.createHmac("sha256",key).update("global:"+code).digest("hex");
}
function activePairs(page,now){
  return page.items.filter(m=>m.name==="pair"&&m.data&&m.data.until>now&&m.data.exp>now&&m.data.exp<=now+SESSION_MS&&/^[a-f0-9]{32}$/.test(m.data.room));
}
async function createPair(ably,key,scope,session,exp,now){
  for(let i=0;i<5;i++){
    const code=String(crypto.randomInt(0,1000000)).padStart(6,"0");
    const channel=ably.channels.get(pairChannel(key,code));
    const page=await channel.history({limit:20,direction:"backwards"});
    if(activePairs(page,now).length)continue;
    const until=Math.min(now+PAIR_MS,exp);
    await channel.publish("pair",{room:session.room,exp,until,scope});
    return {code,until,ttl:until-now};
  }
  return null;
}
function confirmChannel(key,room){
  return "koledy:pair-confirm:"+crypto.createHmac("sha256",key).update(room).digest("hex");
}
function confirmDigits(key,challenge){
  return String(crypto.createHmac("sha256",key).update("pair-confirm:"+challenge).digest().readUInt32BE(0)%1000000).padStart(6,"0");
}
async function pendingConfirmation(ably,key,room,now){
  const page=await ably.channels.get(confirmChannel(key,room)).history({limit:40,direction:"backwards"});
  // Ignore finished or expired challenges.
  const complete=new Set(page.items.filter(m=>m.name==="confirmed").map(m=>m.data?.challenge));
  return page.items.find(m=>m.name==="challenge"&&m.data?.until>now&&m.data.sessionExp>now&&!complete.has(m.data.challenge))?.data||null;
}
async function challengeFor(ably,key,data,now){
  const pending=await pendingConfirmation(ably,key,data.room,now);
  if(pending)return pending;
  const until=Math.min(now+75000,data.exp);
  const challenge=issue(key,data.room,"pairconfirm",until);
  const payload={challenge,until,sessionExp:data.exp};
  await ably.channels.get(confirmChannel(key,data.room)).publish("challenge",payload);
  return payload;
}
// Only the original TV session receives the screen-audio ticket. Viewers
// remain receive-only and cannot inject a WebRTC answer or audio status.
const audioLimits=new Map(), AUDIO_SIGNAL_MS=85000;
function audioLimit(room,role,method,now){
  for(const [k,v] of audioLimits)if(v.until<=now)audioLimits.delete(k);
  const k=room+":"+role+":"+method;
  if(audioLimits.size>=10000&&!audioLimits.has(k))return false;
  const bucket=audioLimits.get(k)||{count:0,until:now+60000};
  audioLimits.set(k,bucket);
  return ++bucket.count<=(method==="GET"?70:12);
}
// Optional Cloudflare TURN. Long-term service credentials stay in server
// environment variables. Only short-lived relay credentials reach the two
// audio roles. The in-memory caps are per warm instance; provider-level
// limits should also be configured before enabling on a public service.
const turnLimits=new Map();
function limitTurn(key,cap,now){
  for(const [k,v] of turnLimits)if(v.until<=now)turnLimits.delete(k);
  if(turnLimits.size>=10000&&!turnLimits.has(key))return false;
  const item=turnLimits.get(key)||{count:0,until:now+60000};turnLimits.set(key,item);
  return ++item.count<=cap;
}
async function audioIce(req,res,key,session,role,now){
  const turnId=process.env.CF_TURN_KEY_ID?.trim(),turnToken=process.env.CF_TURN_KEY_API_TOKEN?.trim();
  if(!turnId||!turnToken||!(/^[A-Za-z0-9_-]{1,128}$/).test(turnId))return res.status(200).json({iceServers:[]});
  if(!limitTurn("room:"+session.room+":"+role,5,now)||!limitTurn("network:"+(networkScope(req,key)||"unknown"),30,now)||!limitTurn("global",120,now))
    return res.status(429).json({error:"Try later"});
  if(session.remaining<60000)return res.status(403).json({error:"Session expired"});
  try{
    const ttl=Math.min(7200,Math.floor(session.remaining/1000));
    const response=await fetch("https://rtc.live.cloudflare.com/v1/turn/keys/"+encodeURIComponent(turnId)+"/credentials/generate-ice-servers",{
      method:"POST",headers:{Authorization:"Bearer "+turnToken,"Content-Type":"application/json"},
      body:JSON.stringify({ttl}),signal:AbortSignal.timeout(4500)
    });
    if(!response.ok)throw Error("Relay unavailable");
    const result=await response.json();
    const iceServers=[];
    for(const entry of Array.isArray(result.iceServers)?result.iceServers:[]){
      if(typeof entry?.username!=="string"||typeof entry?.credential!=="string")continue;
      const urls=(Array.isArray(entry.urls)?entry.urls:[entry.urls]).filter(u=>typeof u==="string"&&/^turns?:turn\.cloudflare\.com:(?:80|443|3478|5349)\?transport=(?:tcp|udp)$/.test(u));
      if(urls.length)iceServers.push({urls,username:entry.username,credential:entry.credential});
    }
    return res.status(200).json({iceServers});
  }catch(e){return res.status(200).json({iceServers:[]})}
}
async function audioSignal(req,res,key){
  if(!["GET","POST"].includes(req.method))return res.status(405).json({error:"Method not allowed"});
  let data=req.query;
  if(req.method==="POST"){
    try{data=typeof req.body==="string"?JSON.parse(req.body):req.body}catch(e){return res.status(400).json({error:"Invalid signal"})}
  }
  if(!data||typeof data.id!=="string"||!/^[a-f0-9]{32}$/.test(data.id))return res.status(400).json({error:"Invalid signal"});
  const role=verify(key,data.ticket,"pilot")?"pilot":verify(key,data.ticket,"screen-audio")?"screen-audio":null;
  const session=role&&verify(key,data.ticket,role);
  if(!session)return res.status(403).json({error:"Invalid or expired session"});
  const now=Date.now();
  if(!audioLimit(session.room,role,req.method,now))return res.status(429).json({error:"Try later"});
  if(req.method==="POST"&&data.type==="ice")return audioIce(req,res,key,session,role,now);
  const channelName="koledy:audio:"+crypto.createHmac("sha256",key).update(session.room+":"+data.id).digest("hex");
  try{
    const channel=createHttpClient({key}).channels.get(channelName);
    if(req.method==="POST"){
      if(!(role==="pilot"?["offer"]:["answer","ready","error","progress"]).includes(data.type))return res.status(403).json({error:"Forbidden signal"});
      let payload={at:now};
      if(data.type==="offer"||data.type==="answer"){
        const sdp=data.sdp;
        // Only a bounded audio-only SDP, never arbitrary media or messages.
        if(typeof sdp!=="string"||sdp.length>12000||!/^v=0(?:\r?\n)/.test(sdp)||((sdp.match(/^m=/gm)||[]).length!==1)||!/^m=audio /m.test(sdp))return res.status(400).json({error:"Invalid audio SDP"});
        payload.sdp=sdp;
      }
      if(data.type==="error")payload.reason=["unsupported","failed","blocked","no-ice","ice-failed","offer-error","answer-error","signal-error","timeout"].includes(data.reason)?data.reason:"failed";
      if(data.type==="progress")payload.reason=["connecting","autoplay"].includes(data.reason)?data.reason:"connecting";
      await channel.publish(data.type,payload);
      return res.status(200).json({ok:true});
    }
    const page=await channel.history({limit:8,direction:"backwards"});
    const messages=page.items.filter(m=>m.data&&m.data.at<=now&&m.data.at>now-AUDIO_SIGNAL_MS);
    const get=name=>messages.find(m=>m.name===name)?.data;
    if(role==="screen-audio")return res.status(200).json({offer:get("offer")?.sdp||null});
    const status=messages.find(m=>m.name==="ready"||m.name==="error");
    return res.status(200).json({answer:get("answer")?.sdp||null,status:status?.name||null,reason:status?.data?.reason||null,progress:get("progress")?.reason||null});
  }catch(e){return res.status(503).json({error:"Audio signaling unavailable"});}
}
module.exports=async(req,res)=>{
  res.setHeader("Cache-Control","no-store");
  res.setHeader("Referrer-Policy","no-referrer");
  if(req.headers["sec-fetch-site"]==="cross-site") return res.status(403).json({error:"Forbidden"});
  const key=process.env.ABLY_API_KEY?.trim();
  if(!key) return res.status(503).json({error:"Service unavailable"});
  if(req.query.action==="audio-signal")return audioSignal(req,res,key);
  if(req.method!=="GET") return res.status(405).json({error:"Method not allowed"});
  if(req.query.action==="state"){
    const session=verify(key,req.query.ticket,"tv");
    if(!session)return res.status(403).json({error:"Invalid or expired session"});
    try{
      const ably=createHttpClient({key});
      const page=await ably.channels.get("koledy:"+session.room).history({limit:60,direction:"backwards"});
      const messages=page.items.filter(m=>m.name==="tv");
      const latest=messages[0],full=messages.find(m=>Array.isArray(m.data?.h));
      let confirmation=null;
      if(req.query.pairing==="1"&&!latest){
        try{
          const pending=await pendingConfirmation(ably,key,session.room,Date.now());
          if(pending)confirmation={code:confirmDigits(key,pending.challenge),ttl:Math.max(0,pending.until-Date.now())};
        }catch(e){/* Pairing failure must not block TV state. */}
      }
      return res.status(200).json({id:latest?.id||null,data:latest?{...(full?{h:full.data.h}:{}),...latest.data}:null,confirmation,publishedAt:latest?.timestamp||null,serverAt:Date.now()});
    }catch(error){return res.status(503).json({error:"State unavailable"});}
  }
  const now=Date.now();
  const ip=String(req.headers["x-vercel-forwarded-for"]||req.socket?.remoteAddress||"unknown").slice(0,128);
  for(const [k,v] of limits) if(v.until<=now) limits.delete(k);
  if(limits.size>=10000 && !limits.has(ip)) return res.status(429).json({error:"Try later"});
  const bucket=limits.get(ip)||{count:0,until:now+60000};
  limits.set(ip,bucket);
  if(++bucket.count>30){res.setHeader("Retry-After","60");return res.status(429).json({error:"Try later"});}
  try{
    if(["pair-refresh","pair-lookup","pair-confirm"].includes(req.query.action)){
      const scope=networkScope(req,key);
      // Unknown network never grants the direct single-code shortcut.
      const rateScope=scope||"unknown";
      const ably=createHttpClient({key});
      if(req.query.action==="pair-refresh"){
        const session=verify(key,req.query.ticket,"tv");
        if(!session)return res.status(403).json({error:"Invalid or expired session"});
        const result=await createPair(ably,key,scope,session,Number(req.query.ticket.split(".")[2]),now);
        return result?res.status(200).json(result):res.status(503).json({error:"Try again"});
      }
      const code=typeof req.query.code==="string"?req.query.code:"";
      if(!/^\d{6}$/.test(code))return res.status(400).json({error:"Invalid code"});
      // Shared across serverless instances using Ably's short message history.
      // Count all pairing attempts, not just failed attempts.
      const attempts=ably.channels.get("koledy:pair-attempt:"+rateScope);
      const recent=await attempts.history({limit:20,direction:"backwards"});
      if(recent.items.filter(m=>m.name==="attempt"&&Number(m.timestamp)>now-60000).length>=8){
        res.setHeader("Retry-After","60");return res.status(429).json({error:"Try later"});
      }
      await attempts.publish("attempt",{});
      if(req.query.action==="pair-confirm"){
        const challenge=req.query.challenge;
        const session=verify(key,challenge,"pairconfirm");
        if(!session)return res.status(410).json({error:"Confirmation expired"});
        const pending=await pendingConfirmation(ably,key,session.room,now);
        if(!pending||pending.challenge!==challenge)return res.status(410).json({error:"Confirmation expired"});
        const tries=ably.channels.get("koledy:pair-try:"+crypto.createHmac("sha256",key).update(challenge).digest("hex"));
        const history=await tries.history({limit:10,direction:"backwards"});
        if(history.items.filter(m=>m.name==="attempt").length>=5)return res.status(429).json({error:"Try later"});
        await tries.publish("attempt",{});
        if(!crypto.timingSafeEqual(Buffer.from(confirmDigits(key,challenge)),Buffer.from(code)))return res.status(403).json({error:"Invalid confirmation"});
        await ably.channels.get(confirmChannel(key,session.room)).publish("confirmed",{challenge});
        return res.status(200).json({pilot:issue(key,session.room,"pilot",pending.sessionExp)});
      }
      const page=await ably.channels.get(pairChannel(key,code)).history({limit:20,direction:"backwards"});
      const active=activePairs(page,now);
      const rooms=new Set(active.map(m=>m.data.room));
      // Fail closed on concurrent collision rather than connecting the wrong TV.
      if(rooms.size!==1)return res.status(404).json({error:"Invalid or expired code"});
      const data=active[0].data;
      if(scope&&scope===data.scope)return res.status(200).json({pilot:issue(key,data.room,"pilot",data.exp)});
      // A matching global room code is not enough to control a TV on another
      // network. The second code is exposed only through authenticated TV state.
      const pending=await challengeFor(ably,key,data,now);
      return res.status(200).json({challenge:pending.challenge,ttl:Math.max(0,pending.until-now)});
    }
    if(req.query.action==="session"){
      const room=crypto.randomBytes(16).toString("hex"),exp=now+SESSION_MS;
      return res.status(200).json({room,pilot:issue(key,room,"pilot",exp),tv:issue(key,room,"tv",exp),audio:issue(key,room,"screen-audio",exp)});
    }
    if(req.query.action==="viewer"){
      const session=verify(key,req.query.ticket,"pilot");
      if(!session)return res.status(403).json({error:"Invalid or expired session"});
      return res.status(200).json({room:session.room,tv:issue(key,session.room,"tv",Number(req.query.ticket.split(".")[2]))});
    }
    const role=req.query.clientId==="koledy-tv"?"tv":req.query.clientId==="koledy-pilot"?"pilot":null;
    const session=role&&verify(key,req.query.ticket,role);
    if(!session)return res.status(403).json({error:"Invalid or expired session"});
    const ably=createHttpClient({key});
    const token=await ably.auth.requestToken({
      clientId:req.query.clientId,
      ttl:Math.min(15*60*1000,session.remaining),
      capability:{["koledy:"+session.room]:[role==="tv"?"subscribe":"publish"]}
    });
    return res.status(200).json(token);
  }catch(error){console.error("Ably auth failed",error.code||"unknown");return res.status(503).json({error:"Service unavailable"});}
};
