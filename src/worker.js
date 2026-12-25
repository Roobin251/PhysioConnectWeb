// Web gateway. No direct database access or privileged service credential.
const SERVICE = "https://physioconnect-next.roobinapps.workers.dev";
const SESSION = "__Host-physio";
const OPEN = new Set(["register","login","recover"]);
const ALLOWED = new Set([...OPEN, "me","role","patient","profile","schedule","nearby","slots","request",
  "appointments","decision","review","chats","messages","send","report","alerts","logout","withdraw"]);
const security = {"Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; frame-ancestors 'none'","Referrer-Policy":"no-referrer"};
function reply(data,status=200,cookie=""){
  return Response.json(data,{status,headers:{...security,...(cookie?{"Set-Cookie":SESSION+"="+cookie+"; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age="+(cookie==="expired"?0:604800)}:{})}});
}
async function gateway(req,env){
  const url=new URL(req.url);
  if(url.pathname==="/admin"||url.pathname==="/admin/")return Response.redirect(SERVICE+"/admin",302);
  if(url.pathname==="/health" && req.method==="GET"){
    try{
      const upstream=await env.CARE.fetch(new Request(SERVICE+"/health",{redirect:"manual"}));
      const data=await upstream.json();
      if(upstream.ok&&data.service==="physioconnect"&&data.status==="ok")
        return reply({service:"physioconnect-web",status:"ok",api:"connected",...(data.database==="postgres"?{database:"postgres"}:{})});
    }catch{}
    return reply({service:"physioconnect-web",status:"unavailable"},503);
  }
  if(url.pathname!=="/api/care")return reply({error:"Page unavailable."},404);
  if(req.method!=="POST")return reply({error:"POST required."},405);
  if(req.headers.get("origin")!==url.origin || req.headers.get("x-physio-web")!=="1" ||
      !/^application\/json(?:\s*;|$)/i.test(req.headers.get("content-type")||""))return reply({error:"Open the app in this tab."},403);
  if(Number(req.headers.get("content-length")||0)>999999)return reply({error:"File too large."},413);
  const bytes=await req.arrayBuffer();
  if(bytes.byteLength>999999)return reply({error:"File too large."},413);
  let body;
  try{body=JSON.parse(new TextDecoder().decode(bytes))}catch{return reply({error:"Invalid JSON."},400)}
  const action=body?.action;
  if(!ALLOWED.has(action))return reply({error:"Action unavailable."},403);
  if(action==="register" && env.WEB_INVITE && body.invite!==env.WEB_INVITE)return reply({error:"Enter the invitation code from the practice."},403);
  delete body.invite;
  const token=(req.headers.get("cookie")||"").match(/(?:^|;\s*)__Host-physio=([A-Za-z0-9._~+\/=-]{32,2048})(?:;|$)/)?.[1];
  if(!OPEN.has(action)&&!token)return action==="logout"?reply({},200,"expired"):reply({error:"Please sign in."},401,"expired");
  // Never forward inbound Authorization, identity headers, arbitrary paths or cookies.
  try{
    const headers={"Content-Type":"application/json"};
    if(!OPEN.has(action))headers["X-Physio-Session"]=token;
    // Cloudflare service bindings accept manual redirects. Do not follow a redirect with user credentials.
    const upstream=new Request(SERVICE+"/v1",{method:"POST",headers,body:JSON.stringify(body),redirect:"manual"});
    const res=await env.CARE.fetch(upstream);
    if(res.status>=300 && res.status<400)throw new Error("Unexpected redirect");
    const result=await res.json();
    const next=result.token;
    delete result.token;
    delete result.recovery;
    if(!res.ok)return reply({error:result.error||"Please try again."},res.status,res.status===401||action==="logout"?"expired":"");
    if(OPEN.has(action)&&result.otpRequired===true){
      if(!/^[a-f0-9-]{36}$/.test(result.challengeId||""))return reply({error:"Could not start verification."},502);
      return reply({otpRequired:true,challengeId:result.challengeId,expiresIn:300,resendAfter:60});
    }
    if(action==="recover"&&result.passwordReset===true)return reply({passwordReset:true},200,"expired");
    if(OPEN.has(action)){
      if(typeof next!=="string" || !/^[A-Za-z0-9._~+\/=-]{32,2048}$/.test(next))return reply({error:"Could not start session."},502);
      return reply(result,200,next);
    }
    return reply(result,200,action==="logout"||action==="withdraw"?"expired":"");
  }catch{
    return reply({error:OPEN.has(action)?"Unable to reach the sign-in service. Try again in a moment.":"The service did not respond. Check your visits before retrying a request."},503,action==="logout"?"expired":"");
  }
}
export default {fetch:gateway};
