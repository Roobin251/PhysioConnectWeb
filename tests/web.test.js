import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.js";
import {cities,cityName,escapeHTML,day,km,project,unproject,inRange,choices,requestData,sortProfiles,windowsValid,visitState} from "../src/lib/core.js";

const origin="https://test.invalid";
const key="b".repeat(64);
function call(data,env={},extra={},verb="POST"){
 const headers={Origin:origin,"Content-Type":"application/json","X-Physio-Web":"1",...extra};
 const req=new Request(origin+"/api/care",{method:verb,headers,...(verb==="POST"?{body:JSON.stringify(data)}:{})});
 return worker.fetch(req,env);
}
const stub=fn=>({CARE:{fetch:async r=>fn(r)}});
test("No district is assumed before selection and any valid map centre is allowed",()=>{
 assert.equal(cityName(null),undefined);assert.equal(cityName("Bengaluru"),undefined);
 assert.equal(Object.keys(cities).length,38);assert.equal(cityName("Coimbatore"),"Coimbatore");
 assert.equal(cityName("Chennai"),"Chennai");assert.ok(inRange(cities.Chennai));
 assert.ok(inRange(cities.Salem));assert.ok(km(cities.Salem,cities.Chennai)>200);
 assert.ok(!inRange({lat:NaN,lng:0}));assert.ok(!inRange({lat:0,lng:181}));
});
test("map coordinates round trip at all supported zoom levels",()=>{
 for(let zoom=8;zoom<=18;zoom++)for(const c of Object.values(cities)){
   assert.ok(km(c,unproject(project(c,zoom),zoom))<0.000001)
 }
});
test("IST midnight and HTML escaping",()=>{
 assert.equal(day(0,Date.parse("2026-12-17T18:31:00Z")),"2026-12-18");
 assert.equal(escapeHTML('<b>"&'),"&lt;b&gt;&quot;&amp;");
});
test("excluded and unverified listings are never rendered",()=>{
 const p={...cities.Salem,verified:true,active:true,km:5,fromPrice:12000,id:"a"};
 const rows=[p,{...p,id:"b",fromPrice:500},{...p,verified:false},{...p,active:false},{...p,km:31}];
 assert.equal(sortProfiles(rows,"fee").length,2);assert.equal(sortProfiles(rows,"fee")[0].id,"b");
 assert.deepEqual(sortProfiles([{...p,km:30},{...p,km:30.001}],"nearest").map(x=>x.km),[30]);
});
test("slots expire and only the right participants can act",()=>{
 const visit={start:500,end:600,status:"REQUESTED",expires:300};
 assert.equal(visitState(visit,300),"EXPIRED");
 assert.equal(choices(visit,"patient",301).length,0);
 assert.ok(choices(visit,"therapist",200).includes("CONFIRMED"));
 assert.ok(!choices(visit,"patient",200).includes("CONFIRMED"));
 assert.ok(choices({...visit,status:"CONFIRMED"},"therapist",601).includes("COMPLETED"));
});
test("quotes keep amounts in paise, request identifiers and home privacy",()=>{
 const p={...cities.Salem,id:"doctor",radius:5};
 const service={id:"s",price:49000,duration:30,mode:"Clinic"};
 const q=requestData(p,service,90000,120,"once","",cities.Salem,"secret");
 assert.equal(q.quotedPrice,49000);assert.equal(q.requestId,"once");assert.equal(q.address,undefined);
 const home={...service,mode:"Home"};
 assert.throws(()=>requestData(p,home,90000,120,"once","",cities.Chennai,"address"));
 assert.equal(requestData(p,home,90000,120,"once","old",cities.Salem,"address").replaces,"old");
});
test("weekly windows support breaks and reject overlap and non-grid values",()=>{
 const morning={start:"09:00",end:"12:00"};
 assert.ok(windowsValid([morning,{start:"13:00",end:"18:00"}]));
 assert.ok(!windowsValid([morning,{start:"11:00",end:"14:00"}]));
 assert.ok(!windowsValid([{start:"12:05",end:"13:00"}]));
 assert.ok(windowsValid([]));
});
test("browser gateway requires same-origin JSON posts and a session",async()=>{
 const unauthorized = await call({action:"me"});
 assert.equal(unauthorized.status,401);
 assert.equal(unauthorized.headers.get("X-Robots-Tag"),"noindex, nofollow");
 assert.equal((await call({action:"login"},{},{Origin:"https://example.invalid"})).status,403);
 assert.equal((await call({action:"login"},{},{"X-Physio-Web":""})).status,403);
 assert.equal((await call({action:"login"},{},{},'GET')).status,405);
 assert.equal((await call({action:"register"},{WEB_INVITE:"invite"})).status,403);
 assert.equal((await call({action:"admin"},{},{Cookie:"__Host-physio="+key})).status,403);
});
test("auth tokens go only into a secure browser cookie",async()=>{
 const resp=await call({action:"register",invite:"abc"},stub(async r=>{
   const body=await r.json();assert.equal(body.invite,undefined);
   return Response.json({token:key,recovery:"code"});
 }));
 assert.equal(resp.status,200);const cookie=resp.headers.get("set-cookie");
 for(const v of ["__Host-physio=","Secure","HttpOnly","SameSite=Strict"])assert.ok(cookie.includes(v));
 const data=await resp.json();assert.equal(data.token,undefined);assert.equal(data.recovery,undefined);
});
test("gateway strips unrelated headers and forwards only the valid app session",async()=>{
 const resp=await call({action:"appointments"},stub(r=>{
  assert.equal(r.headers.get("x-physio-session"),key);
  assert.equal(r.headers.get("X-Review-Key"),null);assert.equal(r.headers.get("Authorization"),null);
  assert.equal(r.url,"https://physioconnect-next.roobinapps.workers.dev/v1");
  return Response.json({appointments:[]});
 }),{Cookie:"__Host-physio="+key,"X-Review-Key":"invalid",Authorization:"untrusted"});
 assert.equal(resp.status,200);assert.ok(resp.headers.get("Cache-Control").includes("no-store"));
});
test("expired session and logout clear the browser cookie",async()=>{
 for(const action of ["logout","me"]){
 const resp=await call({action},stub(()=>Response.json({}, {status:action==="logout"?200:401})),{Cookie:"__Host-physio="+key});
 assert.ok(resp.headers.get("set-cookie").includes("Max-Age=0"));
 }
});
test("upstream outage returns a recoverable failure and no private body",async()=>{
 const resp=await call({action:"login"},stub(()=>{throw Error("secret")}));
 assert.equal(resp.status,503);assert.ok(!(await resp.json()).error.includes("secret"));
});

test("email verification challenge is not a session and leaks no credentials",async()=>{
 const challengeId="0e38df82-bff6-44e0-8349-e81f3d45da05";
 const pending=await call({action:"register",otpCapable:true},stub(()=>Response.json({otpRequired:true,challengeId,token:key,otp:"000000",recovery:"hidden"})));
 assert.equal(pending.status,200);assert.equal(pending.headers.get("set-cookie"),null);
 assert.deepEqual(await pending.json(),{otpRequired:true,challengeId,expiresIn:300,resendAfter:60});
 const result=await call({action:"register",challengeId,otp:"234567"},stub(async r=>{
   const body=await r.json();assert.equal(body.otp,"234567");assert.equal(body.challengeId,challengeId);
   return Response.json({token:key});
 }));
 assert.ok(result.headers.get("set-cookie").includes("HttpOnly"));
 assert.equal((await result.json()).token,undefined);
});
test("review portal uses the renamed account",async()=>{
 const r=await worker.fetch(new Request("https://physioconnect.roobinapps.workers.dev/admin"),{});
 assert.equal(r.headers.get("location"),"https://physioconnect-next.roobinapps.workers.dev/admin");
});
test("registration uses a Workers-compatible request without following credential redirects",async()=>{
 const ok=await call({action:"register"},stub(req=>{
   assert.equal(req.redirect,"manual");
   return Response.json({error:"Enter a valid email address."},{status:400});
 }));
 assert.equal(ok.status,400);
 const redirect=await call({action:"register"},stub(()=>Response.redirect("https://example.invalid/")));
 assert.equal(redirect.status,503);assert.equal(redirect.headers.get("set-cookie"),null);
 assert.doesNotMatch((await redirect.json()).error,/visits/);
});
test("website health checks its actual backend and allows only a public status",async()=>{
 const req=new Request("https://physioconnect.roobinapps.workers.dev/health");
 assert.equal((await worker.fetch(req,{})).status,503);
 const ok=await worker.fetch(req,stub(r=>{
   assert.equal(r.url,"https://physioconnect-next.roobinapps.workers.dev/health");
   return Response.json({service:"physioconnect",status:"ok",database:"postgres",private:"hidden"});
 }));
 assert.deepEqual(await ok.json(),{service:"physioconnect-web",status:"ok",api:"connected",database:"postgres"});
});

test("password reset expires any browser cookie and never issues a session",async()=>{
 const resp=await call({action:"recover"},stub(()=>Response.json({passwordReset:true})));
 assert.equal(resp.status,200);
 assert.deepEqual(await resp.json(),{passwordReset:true});
 assert.match(resp.headers.get("set-cookie"),/Max-Age=0/i);
});
