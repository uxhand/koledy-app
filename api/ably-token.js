const { createHttpClient } = require("@ably/pubsub-server");
const crypto = require("node:crypto");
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
module.exports=async(req,res)=>{
  res.setHeader("Cache-Control","no-store");
  res.setHeader("Referrer-Policy","no-referrer");
  if(req.method!=="GET") return res.status(405).json({error:"Method not allowed"});
  if(req.headers["sec-fetch-site"]==="cross-site") return res.status(403).json({error:"Forbidden"});
  const key=process.env.ABLY_API_KEY?.trim();
  if(!key) return res.status(503).json({error:"Service unavailable"});
  if(req.query.action==="state"){
    const session=verify(key,req.query.ticket,"tv");
    if(!session)return res.status(403).json({error:"Invalid or expired session"});
    try{
      const ably=createHttpClient({key});
      const page=await ably.channels.get("koledy:"+session.room).history({limit:60,direction:"backwards"});
      const messages=page.items.filter(m=>m.name==="tv");
      const latest=messages[0],full=messages.find(m=>Array.isArray(m.data?.h));
      return res.status(200).json({id:latest?.id||null,data:latest?{...(full?{h:full.data.h}:{}),...latest.data}:null});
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
    if(req.query.action==="session"){
      const room=crypto.randomBytes(16).toString("hex"),exp=now+SESSION_MS;
      return res.status(200).json({room,pilot:issue(key,room,"pilot",exp),tv:issue(key,room,"tv",exp)});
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
