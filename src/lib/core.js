import districts from "./districts.json" with {type:"json"};
export const cities=Object.fromEntries(districts.map(({name,lat,lng})=>[name,{lat,lng}]));
export const cityName=v=>typeof v==="string" && Object.hasOwn(cities,v)?v:undefined;
export const escapeHTML=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
export const inRange=(p)=>Number.isFinite(p.lat)&&Number.isFinite(p.lng)&&Math.abs(p.lat)<=85&&Math.abs(p.lng)<=180;
export function km(a,b){
 const rad=Math.PI/180;
 const h=Math.sin((a.lat-b.lat)*rad/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin((a.lng-b.lng)*rad/2)**2;
 return 12742*Math.asin(Math.sqrt(Math.min(1,h)));
}
export const SEARCH_RADIUS_KM=30;
export const day=(n=0,t=Date.now())=>new Date(t+19800000+n*86400000).toISOString().slice(0,10);
export const time=(t,options={day:'numeric',month:'short',hour:'numeric',minute:'2-digit'},locale='en-IN')=>new Date(t).toLocaleString(locale,{timeZone:'Asia/Kolkata',...options});
export const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:0,maximumFractionDigits:2}).format(n/100);
export const active=a=>['REQUESTED','CONFIRMED'].includes(a.status);
export function visitState(a,now=Date.now()){
 return a.status==='REQUESTED'&&Number(a.expires)<=now?'EXPIRED':a.status;
}
export function choices(a,role,now=Date.now()){
 const status=visitState(a,now),isPatient=role==='patient';
 if(!['patient','therapist'].includes(role))return [];
 if(now<a.start&&status==='REQUESTED')return isPatient?['CANCELLED_BY_PATIENT']:['CONFIRMED','DECLINED'];
 if(status==='CONFIRMED'&&a.start>now)return [isPatient?'CANCELLED_BY_PATIENT':'CANCELLED_BY_THERAPIST'];
 if(!isPatient&&a.end<=now&&status==='CONFIRMED')return ['COMPLETED','NO_SHOW'];
 return [];
}
export function sortProfiles(items,sort){
 const value=p=>sort==='fee'?p.fromPrice:sort==='soon'?p.next?.start??Infinity:p.km;
 return items.filter(p=>p.verified&&p.active&&p.km>=0&&p.km<=SEARCH_RADIUS_KM&&inRange(p)).sort((a,b)=>value(a)-value(b)||String(a.id).localeCompare(String(b.id)));
}
export function requestData(p,service,start,minutes,requestId,replaces,point,address){
 if(!p||!service||!Number.isSafeInteger(start)||!requestId)throw Error("Choose a time first.");
 const result={requestId,therapistId:p.id,serviceId:service.id,quotedPrice:service.price,quotedDuration:service.duration,mode:service.mode,start,responseMinutes:minutes};
 if(replaces)result.replaces=replaces;
 if(service.mode==='Home'){
   if(!point||!inRange(point)||!address?.trim()||km(p,point)>p.radius)throw Error('Select a home address and location inside this practice’s service area.');
   Object.assign(result,{lat:point.lat,lng:point.lng,address:address.trim()});
 }
 return result;
}
export function windowsValid(blocks){
 let prev=-1;
 for(const w of blocks){
  const minutes=v=>/^([01]\d|2[0-3]):(00|15|30|45)$/.test(v)?+v.slice(0,2)*60+ +v.slice(-2):NaN;
  const a=minutes(w.start),b=minutes(w.end);
  if(!(a>=prev&&b>a))return false;
  prev=b;
 }
 return true;
}
export function project({lat,lng},z){
 const size=256*2**z, r=lat*Math.PI/180;
 return {x:(lng+180)/360*size,y:(1-Math.asinh(Math.tan(r))/Math.PI)/2*size};
}
export function unproject({x,y},z){
 const size=256*2**z;
 return {lat:Math.max(-85,Math.min(85,Math.atan(Math.sinh(Math.PI*(1-2*y/size)))*180/Math.PI)),lng:Math.max(-180,Math.min(180,360*x/size-180))};
}
