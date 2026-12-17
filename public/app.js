import {cities,cityName,escapeHTML as e,inRange,km,salemArea,day,time,money,active,visitState,choices,sortProfiles,requestData,windowsValid} from './core.js';
import {mountMap} from './map.js';

const $=(s,p=document)=>p.querySelector(s), $$=(s,p=document)=>Array.from(p.querySelectorAll(s));
const head=$('#head'),main=$('#content'),dialog=$('#sheet'),foot=$('#foot');
const symbol={
 explore:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16M15 5v16',
 visits:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2z M7 3v4m10-4v4M3 10h18M8 15h2m4 0h2',
 messages:'M3 6q0-2 2-2h14q2 0 2 2v10q0 2-2 2H9l-6 4zM7 9h10M7 13h6',
 profile:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0',
 bell:'M5 10a7 7 0 0 1 14 0q0 5 2 7H3q2-2 2-7M10 20q2 3 4 0',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6',
 pin:'M20 10c0 5-8 12-8 12s-8-7-8-12a8 8 0 0 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 gps:'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0M12 1v4m0 14v4M1 12h4m14 0h4M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 filter:'M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zm6 10h4v4h-4z',
 arrow:'M4 12h16m-6-6 6 6-6 6',close:'M6 6l12 12M6 18 18 6',
 list:'M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1',
 verified:'M12 2l8 3v6q0 7-8 11-8-4-8-11V5zM8 12l3 3 5-6',
 today:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 globe:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2q-8 10 0 20 8-10 0-20',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2',
 clinic:'M3 21h18M5 21V4h14v17M12 7v6m-3-3h6M10 21v-5h4v5',
 home:'M3 11l9-8 9 8M5 10v11h14V10m-9 11v-7h4v7',
 online:'M3 6h13v12H3zm13 4 5-3v10l-5-3z',
 exit:'M10 3H4v18h6m-1-9h12m-5-5 5 5-5 5',
 back:'M20 12H4m6-6-6 6 6 6'
};
const icon=(key,size=19)=>`<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="${symbol[key]||symbol.explore}"/></svg>`;
const readPref=(key)=>{try{return localStorage.getItem('pc-'+key)}catch{return null}};
const writePref=(key,val)=>{try{localStorage.setItem('pc-'+key,val)}catch{}};
let tamil=readPref('lang')==='ta',city=cityName(readPref('city')),center={...cities[city]},customPoint=false;
let currentMap,innerMap,session=null,visits=[],epoch=0,route='',job,toastId;
let newestAlert=null,allowLocalAlerts=false;
let returnRoute='',filters={query:'',mode:'',sort:'nearest',rating:0,maxPrice:null,available:false},view='both';
const t=(a,b)=>tamil&&b?b:a;
const stamp=n=>time(n,undefined,t('en-IN','ta-IN'));
const modes=['Clinic','Home','Online'];
const modeName=k=>({Clinic:t('Clinic','கிளினிக்'),Home:t('Home visit','வீட்டு வருகை'),Online:t('Online','இணையவழி')})[k]||t('All modes','அனைத்தும்');
const practitioner=()=>session?.me.role==='therapist';
const pageTitle=(k)=>({explore:t('Explore','தேடல்'),today:'Today',visits:t('My visits','சந்திப்புகள்'),messages:t('Messages','செய்திகள்'),profile:practitioner()?'Practice':t('Profile','சுயவிவரம்'),hours:'Calendar',bell:t('Notifications','அறிவிப்புகள்')})[k]||k;
const statusText=(k)=>({REQUESTED:t('Awaiting confirmation','உறுதிப்படுத்தக் காத்திருக்கிறது'),CONFIRMED:t('Confirmed','உறுதி செய்யப்பட்டது'),DECLINED:t('Declined','நிராகரிக்கப்பட்டது'),CANCELLED_BY_PATIENT:t('Cancelled by patient','நோயாளர் ரத்து செய்தார்'),CANCELLED_BY_THERAPIST:t('Cancelled by practice','மையம் ரத்து செய்தது'),EXPIRED:t('Expired','காலாவதியானது'),COMPLETED:t('Completed','முடிந்தது'),NO_SHOW:'No show'})[k]||k;
function toast(msg){const el=$('#toast');el.textContent=msg;el.classList.add('visible');clearTimeout(toastId);toastId=setTimeout(()=>el.classList.remove('visible'),4200)}
const loading=()=>`<div class="loading" role="status"><i></i>${t('Loading…','ஏற்றப்படுகிறது…')}</div>`;
const empty=(sym,title,sub,buttons='')=>`<section class="empty"><div class="medallion">${icon(sym,28)}</div><h2>${e(title)}</h2><p>${e(sub)}</p>${buttons}</section>`;
function errMsg(err){return `<p class="error" role="alert">${e(err.message)}</p>`}
const action=(key,label,cls='btn',extra='')=>`<button type="button" class="${cls}" data-act="${key}" ${extra}>${label}</button>`;
const input=(label,name,value='',props='',type='text')=>`<label>${e(label)}<input type="${type}" name="${name}" value="${e(value)}" ${props}></label>`;
const area=(label,name,value='',props='')=>`<label>${e(label)}<textarea name="${name}" ${props}>${e(value)}</textarea></label>`;
const option=(value,label,selected)=>`<option value="${e(value)}" ${String(value)===String(selected)?'selected':''}>${e(label)}</option>`;
const submit=(title,cls='btn')=>`<button class="${cls}" type="submit">${title}</button>`;
function show(title,html,wide=false){
 innerMap?.destroy();innerMap=null;
 dialog.className=wide?'wide':'';
 dialog.innerHTML=`<div class="modalHead"><h2 id="dialogTitle">${e(title)}</h2>${action('close',icon('close'),'round','aria-label="Close"')}</div><div class="body">${html}</div>`;
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
}
function close(){if(dialog.open)dialog.close();innerMap?.destroy();innerMap=null;dialog.replaceChildren()}
dialog.addEventListener('cancel',ev=>{ev.preventDefault();if(!dialog.dataset.locked&&(!session||session.me.role))close()});
async function api(action,payload={}){
 let res,data;
 try{
  res=await fetch('/api/care',{method:'POST',headers:{'Content-Type':'application/json','X-Physio-Web':'1'},credentials:'same-origin',body:JSON.stringify({...payload,action}),signal:AbortSignal.timeout(30000)});
  data=await res.json();
 }catch{throw Error(t('Unable to reach PhysioConnect. Check your connection and retry.','இணைப்பைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.'))}
 if(!res.ok){
   if(res.status===401&&session){newestAlert=null;allowLocalAlerts=false;session=null;visits=[];close();go('explore');toast(t('Please sign in again.','மீண்டும் உள்நுழையவும்.'))}
   const err=new Error(data.error||'Request failed.');err.status=res.status;throw err;
 }
 return data;
}
function bindForm(selector,callback,parent=document){
 const form=$(selector,parent);if(!form)return;
 form.onsubmit=async ev=>{
  ev.preventDefault();if(form.dataset.busy)return;
  form.querySelector('.error')?.remove();
  const fields=Object.fromEntries(new FormData(form));form.dataset.busy='1';
  const btn=form.querySelector('[type=submit]');if(btn)btn.disabled=true;
  try{await callback(fields,form)}catch(err){if(form.isConnected){form.insertAdjacentHTML('beforeend',errMsg(err));$('.error',form)?.scrollIntoView({block:'nearest'})}else toast(err.message)}
  finally{delete form.dataset.busy;if(btn)btn.disabled=false}
 };
}
function nav(){
 document.documentElement.lang=t('en-IN','ta-IN');
 const links=practitioner()?['today','visits','hours','messages','profile']:['explore','visits','messages','profile'];
 head.innerHTML=`<div class="shell top"><a class="brand" href="#${practitioner()?'today':'explore'}"><img src="/logo.svg" alt="" width="39" height="39">Physio<span>Connect</span></a><nav>${links.map(k=>`<a href="#${k}" ${route.split('/')[0]===k?'aria-current="page"':''}>${icon(k==='hours'?'visits':k)}${pageTitle(k)}</a>`).join('')}</nav><aside>${action('lang',icon('globe')+t('தமிழ்','English'),'plain')}${session?`<a class="round" href="#bell" aria-label="Notifications">${icon('bell')}<span id="badge"></span></a>`:action('login',t('Sign in','உள்நுழைய')+icon('arrow',16))}</aside></div>`;
 foot.innerHTML=`<div class="shell"><span>PhysioConnect · ${t('Salem, Tamil Nadu','சேலம், தமிழ்நாடு')}</span><div>${action('help',t('Help & privacy','உதவி'),'text')}<a href="/admin" target="_blank" rel="noopener">Practitioner review ${icon('arrow',15)}</a></div></div>`;
 if(route==='setup')head.querySelector('nav')?.setAttribute('hidden','');
 if(session&&session.me.role&&route!=="bell"&&route!=="setup")refreshBadge();
}
async function refreshBadge(){
 const user=session?.me.id;
 if(!user)return;
 try{
  const {alerts}=await api('alerts');if(user!==session?.me.id)return;
  const badge=$('#badge');if(badge)badge.className=alerts.some(a=>!a.seen)?'dot':'';
  const newest=alerts[0];
  if(newest&&newestAlert!==null&&newest.id>newestAlert&&!newest.seen&&allowLocalAlerts&&window.Notification?.permission==='granted'){
    try{const note=new Notification('PhysioConnect',{body:'You have a new update. Open your inbox to view it.',tag:'pc-alert'});note.onclick=()=>{window.focus();go('bell');note.close()}}catch{}
  }
  newestAlert=newest?.id||0;
 }catch{}
}
function go(hash){if(location.hash==='#'+hash)render();else location.hash=hash}
function auth(kind='login'){
 const register=kind==='register',recover=kind==='recover';
 const label=register?t('Create account','கணக்கை உருவாக்கு'):recover?t('Reset password','கடவுச்சொல்லை மாற்று'):t('Sign in','உள்நுழைய');
 show(label,`<p>${register?t('Choose patient or practitioner after registration.','பதிவுக்குப் பிறகு பயனர் வகையைத் தேர்வு செய்யவும்.'):recover?t('Enter your account email to get a six-digit password reset code.','கடவுச்சொல்லை மாற்ற உங்கள் மின்னஞ்சலை உள்ளிடவும்.'):t('Use your PhysioConnect account from Android or the web.','உங்கள் PhysioConnect கணக்கைப் பயன்படுத்தவும்.')}</p>
 <form id="auth" class="stack">${register?input(t('Full name','முழுப் பெயர்'),'fullName','','required maxlength="120" autocomplete="name"'):''}
 ${input(t('Email','மின்னஞ்சல்'),'email','','required maxlength="254" autocomplete="email"','email')}
 ${recover?'':input(kind==='login'?t('Password','கடவுச்சொல்'):t('New password · 10+ characters','புதிய கடவுச்சொல் · 10+ எழுத்துகள்'),'password','',`required minlength="10" maxlength="128" autocomplete="${kind==='login'?'current':'new'}-password"`,'password')}
 ${register?`<details><summary>Have a pilot invitation?</summary>${input('Invitation code','invite','','autocomplete="off"')}</details>`:''}
 ${submit(recover?t('Send reset code','குறியீட்டை அனுப்பு'):label)}</form>
 <div class="bar">${kind==='login'?action('register',t('Create account','புதிய கணக்கு'),'text')+action('recover',t('Forgot password?','கடவுச்சொல் மறந்ததா?'),'text'):action('login',t('Back to sign in','உள்நுழைய'),'text')}</div>`);
 bindForm('#auth',async values=>{
   await authenticateForm(kind,values);
 });
}
async function authenticateForm(kind,values,challengeId='',otp=''){
 const reply=await api(kind,{...values,otpCapable:true,resetByEmail:kind==='recover',challengeId,otp});
 if(reply.otpRequired){emailCheck(kind,values,reply);return}

 if(kind==='recover'){
   if(!reply.passwordReset)throw Error('Please request a new password reset code.');
   session=null;
   auth('login');
   $('#auth [name="email"]').value=values.email;
   $('#auth').insertAdjacentHTML('afterbegin','<p role="status">'+t('Password updated. Sign in with your new password.','கடவுச்சொல் மாற்றப்பட்டது. மீண்டும் உள்நுழையவும்.')+'</p>');
   return;
 }
 session=await api('me');
 finishLogin();
}
function emailCheck(kind,values,challenge){
 const reset=kind==='recover';
 const resendAfter=Date.now()+60000;
 show(t('Check your email','மின்னஞ்சலைப் பாருங்கள்'),`<form id="emailCheck" class="stack">
 <p>${reset?t('If this email is registered, we’ll send a reset code to','பதிவு செய்யப்பட்டிருந்தால் குறியீடு அனுப்பப்படும்'):t('We sent a six-digit code to','ஆறு இலக்க குறியீடு அனுப்பப்பட்டது')} <b>${e(values.email)}</b>.</p>
 ${input(t('Verification code','சரிபார்ப்புக் குறியீடு'),'otp','','required pattern="[0-9]{6}" inputmode="numeric" autocomplete="one-time-code" maxlength="6" autofocus placeholder="000000"')}
 <small>${t('The code expires in five minutes. Use the latest email.','குறியீடு ஐந்து நிமிடங்களில் காலாவதியாகும்.')}</small>
 ${reset?input(t('New password · 10+ characters','புதிய கடவுச்சொல்'),'password','','required minlength="10" maxlength="128" autocomplete="new-password"','password')+input(t('Confirm new password','மீண்டும் உள்ளிடவும்'),'confirmation','','required minlength="10" maxlength="128" autocomplete="new-password"','password'):''}
 ${submit(reset?t('Reset password','கடவுச்சொல்லை மாற்று'):t('Verify email','மின்னஞ்சலைச் சரிபார்'))}
 <div class="bar"><button type="button" class="text" id="mailAgain" disabled></button><button type="button" class="text" id="editEmail">${t('Start over','மீண்டும் தொடங்கு')}</button></div>
 </form>`);
 const form=$('#emailCheck'),resend=$('#mailAgain'),restart=$('#editEmail');
 function countdown(){
   if(!form.isConnected)return;
   const n=Math.ceil((resendAfter-Date.now())/1000);
   resend.disabled=n>0||!!form.dataset.busy;
   resend.textContent=t('Resend code','மீண்டும் அனுப்பு')+(n>0?' ('+n+'s)':'');
   if(n>0)setTimeout(countdown,1000);
 }
 countdown();
 restart.onclick=()=>{if(!form.dataset.busy)auth(kind)};
 resend.onclick=async()=>{
   if(form.dataset.busy||Date.now()<resendAfter)return;
   form.dataset.busy="1";resend.disabled=true;
   try{
    await authenticateForm(kind,values);
   }catch(err){
    if(form.isConnected){$('.error',form)?.remove();form.insertAdjacentHTML('beforeend',errMsg(err))}
   }finally{delete form.dataset.busy;resend.disabled=false}
 };
 bindForm('#emailCheck',async d=>{
   resend.disabled=true;restart.disabled=true;
   try{
     if(reset&&d.password!==d.confirmation)throw Error(t('The passwords do not match.','கடவுச்சொற்கள் பொருந்தவில்லை.'));
     await authenticateForm(kind,reset?{email:values.email,password:d.password}:values,challenge.challengeId,d.otp.trim());
   }
   finally{restart.disabled=false;resend.disabled=Date.now()<resendAfter}
 });
}
function needsSetup(){
 if(!session?.me.role)return false;
 if(practitioner())return !session.profile;
 const u=session.me;
 return u.role==='patient'&&(!u.fullName?.trim()||!u.detailsConfirmed);
}
function finishLogin(){
 delete dialog.dataset.locked;close();
 if(!session.me.role){rolePicker();return}
 if(needsSetup()){go('setup');return}
 const next=practitioner()?'today':returnRoute&&returnRoute!=='setup'?returnRoute:'explore';returnRoute='';go(next);
}
function rolePicker(){
 show(t('How will you use PhysioConnect?','எவ்வாறு பயன்படுத்த விரும்புகிறீர்கள்?'),`<p>Choose one role for this account. This choice is permanent.</p><form class="stack" id="role"><label><select name="role" required>${option('','Choose a role','')}${option('patient',t('Patient · Find care','நோயாளர்'))}${option('therapist',t('Physiotherapist · Set up my practice','இயன்முறை மருத்துவர்'))}</select></label>${submit(t('Continue','தொடரவும்'))}${action('logout','Sign out','text')}</form>`);
 $('.round',dialog).hidden=true;
 bindForm('#role',async data=>{await api('role',data);session=await api('me');finishLogin()});
}


let providers=[],listVersion=0,visitFilter='upcoming',focusId='',resultState='',newCenter;
const cityLabel=()=>city==='Salem'?t('Salem','சேலம்'):t('Chennai','சென்னை');
const namePlate=name=>`<span class="avatar">${e((name||'?').split(' ').filter(Boolean).slice(-2).map(s=>s[0]).join('').toUpperCase())}</span>`;
const profileRating=p=>p.reviews?`★ ${Number(p.score).toFixed(1)} (${Number(p.reviews)})`:t('No reviews yet','இன்னும் மதிப்பீடு இல்லை');
function profileCard(p){
 return `<article class="practice card ${p.id===focusId?'focused':''}" data-id="${e(p.id)}"><div class="identity">${namePlate(p.fullName)}<div><h3>${e(p.fullName)} <span class="verified" title="Verified practitioner">${icon('verified',18)}</span></h3><p>${e(p.specializations)}</p></div></div>
 <div class="bar"><span>${icon('clinic',16)} ${e(p.clinicName)}</span>${action('focus',icon('pin',16)+Number(p.km).toFixed(1)+' km','text',`data-id="${e(p.id)}"`)}</div>
 <div class="bar"><small>${e(profileRating(p))}</small><strong>${t('From','கட்டணம்')} ${money(p.fromPrice)}</strong></div>
 <div class="modes">${[...new Set(p.services.map(s=>s.mode))].map(m=>`<span>${e(modeName(m))}</span>`).join('')}</div>
 <div class="bar line"><small>${p.next?t('Next','அடுத்து')+' · '+e(stamp(p.next.start)):t('Check availability','நேரம் பார்க்க')}</small>${action('book',t('View times','நேரங்கள்')+icon('arrow',15),'btn compact',`data-id="${e(p.id)}"`)}</div></article>`;
}
function switchCity(value){
 stopLocation();
 city=cityName(value);writePref('city',city);center={...cities[city]};customPoint=false;focusId='';render();
}
function focusPractice(id,fromMap=false){
 const p=providers.find(p=>p.id===id);if(!p)return;focusId=p.id;
 $$('.practice').forEach(el=>{el.classList.toggle('focused',el.dataset.id===p.id);if(fromMap&&el.dataset.id===p.id)el.scrollIntoView({block:'nearest'})});
 currentMap?.focus(p);
 $('#pinInfo').innerHTML=action('book',e(p.fullName)+' · '+money(p.fromPrice)+icon('arrow'),'btn',`data-id="${e(p.id)}"`);
 if(!fromMap&&innerWidth<780){$('#results').dataset.view='map';$('#mapWrap').scrollIntoView({block:'center'})}
}
function mapHere(){
 const box=$('#map');if(!box)return;
 currentMap?.destroy();newCenter=null;$('#areaSearch').hidden=true;$('#pinInfo').innerHTML='';
 currentMap=mountMap(box,{center,zoom:customPoint?15:12,points:providers,reset:center,selected:focusId,translate:t,onSelect:id=>focusPractice(id,true),onMove:p=>{stopLocation();newCenter=p;$('#areaSearch').hidden=city!=='Salem'||km(p,center)<0.05;$('#pinInfo').innerHTML=''}});
}
let stopLocation=()=>{};
function geolocate(button,limit,fn){
 stopLocation();
 if(!navigator.geolocation){toast('Select a point manually on the map.');return}
 const label=button.innerHTML;
 button.disabled=true;button.textContent=t('Finding location…','இருப்பிடத்தைத் தேடுகிறோம்…');
 let best=null,id=null,finished=false;
 const deadline=setTimeout(()=>finish(),20000);
 function cancel(){
   finished=true;clearTimeout(deadline);
   if(id!=null)navigator.geolocation.clearWatch(id);
   button.disabled=false;button.innerHTML=label;
   stopLocation=()=>{};
 }
 function finish(error){
   if(finished)return;
   cancel();
   if(!button.isConnected)return;
   if(error?.code===1){toast(t('Allow location access in site settings or place the pin manually.','இருப்பிட அனுமதி தேவை.'));return}
   if(!best||best.accuracy>limit){
     toast(t('Couldn’t get a precise location. Turn on precise location or move the pin manually.','இருப்பிடத்தை வரைபடத்தில் தேர்வு செய்யவும்.'));return;
   }
   const p={lat:best.latitude,lng:best.longitude};
   if(!salemArea(p)){
     toast(t('This reading is outside the Salem pilot. Your pin has not moved.','இந்த இடம் சேலத்திற்கு வெளியே உள்ளது.'));return;
   }
   fn(p);
   toast(t('Check your pin. Estimated accuracy','இருப்பிடத் துல்லியம்')+' ±'+Math.ceil(best.accuracy)+' m');
 }
 try{
   id=navigator.geolocation.watchPosition(({coords,timestamp})=>{
     if(finished||Date.now()-timestamp>30000||!Number.isFinite(coords.accuracy)||coords.accuracy<=0||
        !inRange({lat:coords.latitude,lng:coords.longitude}))return;
     if(!best||coords.accuracy<best.accuracy)best=coords;
     if(best.accuracy<=40&&salemArea({lat:best.latitude,lng:best.longitude}))finish();
   },err=>{if(err.code===1||err.code===3)finish(err)},{enableHighAccuracy:true,timeout:20000,maximumAge:0});
 }catch{finish()}
}
function exploration(){
 const salem=city==='Salem';
 main.innerHTML=`<div class="shell">
 <section class="hero"><div class="heroCopy"><span class="eyebrow"><i></i>${t('Tamil Nadu','தமிழ்நாடு')} · ${salem?t('Salem pilot','சேலம்'):t('Coming soon','விரைவில்')}</span>
 <h1>${t('Find a physiotherapist','இயன்முறை மருத்துவரைத் தேடுங்கள்')}<br>${t('in ','')}<em>${t(cityLabel(),city==='Salem'?'சேலத்தில்':'சென்னையில்')}</em></h1>
 <p>${t('Explore local practices and request a time that works for you.','அருகிலுள்ள மையங்களைப் பார்த்து நேரம் கோருங்கள்.')}</p></div></section>
 <form class="finder card" id="finder">
 <label>${icon('pin',22)}<select id="city" aria-label="City">${option('Salem',t('Salem','சேலம்'),city)}${option('Chennai',t('Chennai','சென்னை'),city)}</select></label>
 <label>${icon('search',22)}<input name="query" aria-label="Search" value="${e(filters.query)}" placeholder="${t('Specialty, practitioner or clinic','சிறப்பு, மருத்துவர் அல்லது மையம்')}" maxlength="120"></label>
 <label>${icon('clinic',21)}<select name="mode" aria-label="Consultation type">${option('',t('All visit types','அனைத்து வகைகளும்'),filters.mode)}${modes.map(m=>option(m,modeName(m),filters.mode)).join('')}</select></label>
 ${submit(icon('search')+t('Search','தேடு'))}</form>
 <div id="nextVisit"></div>
 <div class="bar toolbar"><div class="chips">${['',...modes].map(m=>action('mode',(m?icon(m.toLowerCase(),16):'')+(m?modeName(m):t('All','அனைத்தும்')),'chip'+(filters.mode===m?' on':''),`data-mode="${m}" aria-pressed="${filters.mode===m}"`)).join('')}</div>${action('filters',icon('filter')+t('Filters','வடிகட்டிகள்')+((filters.rating||filters.maxPrice!=null||filters.available)?' •':''),'outline')}</div>
 <div id="results" class="results" data-view="${view}">
 <div class="viewToggle">${action('mapView',icon('explore')+t('Map','வரைபடம்'),'text')}${action('listView',icon('list')+t('List','பட்டியல்'),'text')}${action('bothViews',t('Both','இரண்டும்'),'text')}</div>
 <section class="listPane"><div class="bar"><div><h2>${t('Nearby practices','அருகிலுள்ள மையங்கள்')}</h2><small id="distance">${customPoint?t('Within 30 km of your pin','30 கி.மீ. சுற்றளவு'):'30 km · '+cityLabel()}</small></div>
 <select class="sort" id="sort" aria-label="Sort results">${option('nearest',t('Nearest first','அருகில்'),filters.sort)}${option('soon',t('Soonest','விரைவில்'),filters.sort)}${option('fee',t('Lowest fee','குறைந்த கட்டணம்'),filters.sort)}</select></div>
 <div id="list" aria-live="polite">${loading()}</div></section>
 <section class="mapWrap" id="mapWrap"><div id="map" class="map"></div>
 ${action('locate',icon('gps',17)+t('Use my location','என் இருப்பிடம்'),'mapBtn locate')}
 ${action('searchArea',t('Search this area','இங்கு தேடு'),'mapBtn findHere','id="areaSearch" hidden')}
 ${action('resetCity',icon('back',15)+t('Back to Salem','சேலத்திற்கு'),'mapBtn reset')}
 <div id="pinInfo"></div></section>
 </div></div>`;
 $('#city').onchange=ev=>switchCity(ev.target.value);
 $('#sort').onchange=ev=>{filters.sort=ev.target.value;providers=sortProfiles(providers,filters.sort);if(providers.length)$('#list').innerHTML=providers.map(profileCard).join('')};
 bindForm('#finder',data=>{filters.query=data.query.trim();filters.mode=data.mode;exploration()});
 providers=[];mapHere();loadPractices();
 if(session&&session.me.role==='patient'){
   const marker=$('#nextVisit');
   api('appointments').then(x=>{
    if(!marker.isConnected)return;
    const v=x.appointments.filter(a=>active(a)&&a.end>Date.now()).sort((a,b)=>a.start-b.start)[0];
    if(v)marker.innerHTML=`<a class="upcoming" href="#visits">${icon('visits')} <b>${e(statusText(v.status))}</b><span>${e(v.therapistName)} · ${e(stamp(v.start))}</span>${icon('arrow')}</a>`;
   }).catch(()=>{});
 }
}
async function loadPractices(){
 const el=$('#list'),seq=++listVersion;
 if(city!=='Salem'){el.innerHTML=empty('pin',t('Chennai is coming soon','சென்னையில் விரைவில்'),t('We’re starting with practices in Salem.','முதலில் சேலத்தில் தொடங்குகிறோம்.'),action('resetCity',t('Explore Salem','சேலம்')));return}
 if(!session||session.me.role!=='patient'){
  el.innerHTML=empty('verified',t('Explore verified practices','சரிபார்க்கப்பட்ட மையங்கள்'),t('Sign in for live availability, fees and booking in the Salem pilot. Your map and filters will stay in place.','நேரம் மற்றும் கட்டண விவரங்களுக்கு உள்நுழையவும்.'),action('login',t('Sign in to explore','உள்நுழைய')+icon('arrow'))+action('register',t('Create account','புதிய கணக்கு'),'text'))+
  `<div class="trust"><div>${icon('verified')} ${t('Credentials reviewed before listing','சான்றுகள் சரிபார்க்கப்படும்')}</div><div>${icon('clock')} ${t('See fees and times before requesting','நேரமும் கட்டணமும் முன்பே தெரியும்')}</div></div>`;return
 }
 if(!salemArea(center)){el.innerHTML=empty('pin','Outside the pilot area','Choose Salem to view the pilot directory.',action('resetCity','Back to Salem'));return}
 try{
  const {sort,...params}=filters;
  const result=await api('nearby',{...center,...params});
  if(!el.isConnected||seq!==listVersion)return;
  providers=sortProfiles(result.profiles||[],sort).filter(salemArea);
  el.innerHTML=providers.length?providers.map(profileCard).join(''):empty('search',t('No matching practices','பொருந்தும் மையங்கள் இல்லை'),t('Try another area or clear your filters. Only approved practitioners are listed.','வேறு இடத்தில் தேடவும்.'),action('clear',t('Clear filters','அழி'),'outline'));
  mapHere();
 }catch(err){if(el.isConnected)el.innerHTML=errMsg(err)+action('retry','Retry')}
}
function filterBox(){
 show(t('Filter practices','வடிகட்டிகள்'),`<form class="stack" id="filterForm">${input(t('Maximum fee in ₹','அதிகபட்ச கட்டணம் ₹'),'fee',filters.maxPrice==null?'':filters.maxPrice/100,'min="0" step="0.01"','number')}
 <label>${t('Minimum rating','குறைந்தபட்ச மதிப்பீடு')}<select name="rating">${[0,3,4,4.5].map(n=>option(n,n?n+' ★':t('Any rating','அனைத்தும்'),filters.rating)).join('')}</select></label>
 <label class="tick"><input type="checkbox" name="available" ${filters.available?'checked':''}> ${t('Availability in the next 30 days','அடுத்த 30 நாட்களில் நேரம் உள்ளது')}</label>${submit(t('Apply filters','பயன்படுத்து'))}${action('clear',t('Reset all','அழி'),'text')}</form>`);
 bindForm('#filterForm',d=>{Object.assign(filters,{rating:+d.rating,maxPrice:d.fee===''?null:Math.round(+d.fee*100),available:!!d.available});close();exploration()});
}
let bookingSeq=0;
async function book(id,serviceId='',date='',replaces=''){
 const seq=++bookingSeq;
 if(!serviceId)serviceId=providers.find(p=>p.id===id)?.services?.[0]?.id||'';
 show(t('Visit details','சந்திப்பு விவரம்'),loading(),true);
 const pane=$('.body',dialog);
 try{
 const {profile:p,serviceId:sid,slots,today,date:chosen,settings,reviews}=await api('slots',{therapistId:id,serviceId,date});
 if(!pane.isConnected||seq!==bookingSeq)return;
 const service=p.services.find(s=>s.id===sid);
 const minutes=settings.responseMinutes||120;
 if(!salemArea(p)&&!replaces)throw Error('This practitioner is outside the Salem pilot.');
 pane.innerHTML=`<div class="identity">${namePlate(p.fullName)}<div><h2>${e(p.fullName)} ${icon('verified')}</h2><p>${e(p.qualifications)} · ${e(p.experience)} yr · ${e(profileRating(p))}</p></div></div>
 <p><strong>${e(p.specializations)}</strong></p><p>${e(p.bio)}</p><p>${icon('pin',16)} ${e(p.clinicName)} · ${e(p.clinicAddress)}</p>
 <details><summary>${t('Recent reviews','மதிப்புரைகள்')}</summary>${reviews?.length?reviews.map(r=>`<p>★ ${Number(r.rating)} · ${e(r.comment)}</p>`).join(''):e(profileRating(p))}</details>
 <form class="stack" id="bookForm">
 <label>${t('Service','சேவை')}<select id="service">${p.services.map(s=>option(s.id,modeName(s.mode)+' · '+s.name+' · '+s.duration+' min · '+money(s.price),sid)).join('')}</select></label>
 ${service.description?`<small>${e(service.description)}</small>`:''}
 ${input(t('Visit date · IST','தேதி · இந்திய நேரம்'),'date',chosen,`required id="date" min="${e(today)}" max="${day(30)}"`,'date')}
 ${slots.length?`<fieldset><legend>${t('Available times','கிடைக்கும் நேரங்கள்')}</legend><div class="slots">${slots.map(s=>`<label><input type="radio" name="start" value="${Number(s.start)}" required><span>${e(s.label||time(s.start,{hour:'numeric',minute:'2-digit'}))}</span></label>`).join('')}</div></fieldset>`:`<p>${t('No openings on this day. Pick another date.','வேறு தேதியைத் தேர்வு செய்யவும்.')}</p>`}
 ${service.mode==='Home'?`${area('Private visit address','address',session.me.address,'required maxlength="500"')}<small>Select the home location. This practice covers ${e(p.radius)} km from its clinic. Only the booking participants receive the address.</small><div id="homeMap" class="map picker"></div><label class="tick"><input type="checkbox" required> The center pin marks the visit address.</label>`:''}
 <div class="quote"><b>${e(service.name)} · ${money(service.price)}</b><p>${modeName(service.mode)} · ${service.duration} min</p><small>${t('Pay the practice directly. Requests need approval. The response window is up to','மையத்தில் நேரடியாகக் கட்டணம் செலுத்தவும். உறுதிப்படுத்தும் காலம்')} ${minutes} min.</small></div>
 ${replaces?`<label class="tick warning"><input type="checkbox" required> Requesting a different slot cancels the existing booking immediately, even if the new time is later declined.</label>`:''}
 ${slots.length?submit(replaces?'Cancel old time and request new time':t('Request appointment','சந்திப்பு கோரவும்')):''}</form>
 <div class="bar">${action('report','Report a concern','text',`data-id="${e(id)}"`)}</div>`;
 $('#service').onchange=ev=>book(id,ev.target.value,chosen,replaces);
 $('#date').onchange=ev=>{if(ev.target.value&&ev.target.validity.valid)book(id,sid,ev.target.value,replaces)};
 if($('#homeMap')) innerMap=mountMap($('#homeMap'),{center,zoom:14,pick:true,translate:t});
 const requestId=crypto.randomUUID();
 bindForm('#bookForm',async d=>{
  const payload=requestData(p,service,Number(d.start),minutes,requestId,replaces,innerMap?.position,d.address);
  await api('request',payload);close();visitFilter='pending';go('visits');toast(t('Request sent. Waiting for confirmation.','கோரிக்கை அனுப்பப்பட்டது.'));
 });
 }catch(err){if(pane.isConnected)pane.innerHTML=errMsg(err)+action('close','Close','outline')}
}


const decisionNames={CONFIRMED:'Confirm',DECLINED:'Decline',CANCELLED_BY_PATIENT:'Cancel visit',CANCELLED_BY_THERAPIST:'Cancel visit',COMPLETED:'Mark completed',NO_SHOW:'Mark no-show'};
const todayVisits=()=>visits.filter(v=>day(0,v.start)===day());
const pendingList=()=>visits.filter(v=>v.status==='REQUESTED').sort((a,b)=>a.expires-b.expires);
function visitCard(v){
 const name=practitioner()?v.patientName:v.therapistName;
 const st=visitState(v),params=`data-id="${e(v.id)}"`;
 const controllable=choices(v,session.me.role);
 return `<article class="visit card"><div class="bar"><b>${e(stamp(v.start))} IST</b><span class="status ${st}">${e(statusText(st))}</span></div>
 <h3>${e(name)}</h3><p>${e(v.service.name)} · ${modeName(v.service.mode)} · ${Number(v.service.duration)} min · ${money(v.service.price)}</p>
 ${v.address?`<p>${icon('pin',15)} ${e(v.address)}</p>`:''}
 ${st==='REQUESTED'?`<small>${t('Reply due by','பதில் அளிக்கும் நேரம்')} ${e(stamp(v.expires))}</small>`:''}
 <div class="row line">${v.chatId?`<a class="outline" href="#messages/${encodeURIComponent(v.chatId)}">${icon('messages',16)} ${t('Message','செய்தி')}</a>`:''}
 ${controllable.map(s=>action('decision',e(decisionNames[s]),s==='CONFIRMED'||s==='COMPLETED'?'btn compact':'text danger',params+` data-status="${s}"`)).join('')}
 ${!practitioner()&&controllable.includes('CANCELLED_BY_PATIENT')?action('reschedule',t('Change time','நேரம் மாற்று'),'text',params):''}
 ${!practitioner()&&st==='COMPLETED'&&!v.reviewed?action('review',t('Leave a review','மதிப்பிடு'),'outline',params):''}
 ${!practitioner()&&['DECLINED','EXPIRED'].includes(st)?action('book',t('Find another time','வேறு நேரம்'),'text',`data-id="${e(v.therapistId)}"`):''}
 ${action('report',t('Report','புகார்'),'text',params)}</div></article>`;
}
const titleBlock=(title,subtitle='',right='')=>`<div class="bar titleBlock"><div><h1>${e(title)}</h1>${subtitle?`<p>${e(subtitle)}</p>`:''}</div>${right}</div>`;
async function loadVisits(id){
 const data=await api('appointments');if(id!==epoch)return;
 visits=data.appointments||[];let panel='';
 if(practitioner()&&route==='today'){
  const p=session.profile,todays=todayVisits().filter(active).sort((a,b)=>a.start-b.start),requests=pendingList();
  const total=visits.filter(v=>v.status==='COMPLETED').length;
  const stats=[[requests.length,'Pending requests'],[todays.filter(v=>v.status==='CONFIRMED').length,'Confirmed today'],[total,'Completed visits']];
  const days=Array.from({length:7},(_,i)=>({value:day(i),label:time(Date.now()+i*86400000,{weekday:'short'}),n:visits.filter(v=>v.status==='CONFIRMED'&&v.date===day(i)).length}));
  const scale=Math.max(1,...days.map(d=>d.n));
  panel=`<section class="hero mini"><span class="eyebrow">${time(Date.now(),{weekday:'long',day:'numeric',month:'long'})} · IST</span><h1>Hello, ${e(session.me.fullName.split(' ')[0])}</h1><p>${requests.length?'Your pending requests are ordered by reply deadline.':'Your practice at a glance.'}</p></section>
  <div class="stats">${stats.map(([n,label])=>`<a href="#visits" class="card"><strong>${n}</strong><span>${label}</span></a>`).join('')}</div>
  ${!p?.verified||!Object.values(p.schedule?.weekly||{}).some(x=>x.length)?`<div class="card setup"><h3>${!p?'Complete your practitioner profile':p.feedback?'Update your credentials':!p.verified?'Review pending':'Set working hours'}</h3><p>${e(p?.feedback||'Your profile needs credentials, approval and bookable hours to appear in search.')}</p><a class="btn" href="#${!p||p.feedback?'profile':'hours'}">${!p||p.feedback?'Edit practice':'Edit availability'} ${icon('arrow')}</a></div>`:''}
  <div class="columns"><section><div class="bar"><h2>Requests</h2>${action('retry',t('Refresh','புதுப்பி'),'text')}</div>
  ${requests.map(visitCard).join('')||empty('verified','No requests waiting','New appointment requests will appear here.')}</section>
  <section><div class="bar"><h2>Today’s schedule</h2><a class="text" href="#hours">Edit hours</a></div>
  ${todays.filter(a=>a.status==='CONFIRMED').map(visitCard).join('')||'<p>No confirmed visits today.</p>'}
  <article class="card chart"><h3>Confirmed · Next 7 days</h3><div>${days.map(d=>`<button data-act="chart" data-date="${d.value}"><b>${d.n}</b><i style="height:${4+72*d.n/scale}px"></i>${d.label}</button>`).join('')}</div></article></section></div>`;
 }else{
  const items=visits.filter(a=>visitFilter==='upcoming'?active(a):visitFilter==='pending'?a.status==='REQUESTED':visitFilter==='past'?!active(a):a.date===visitFilter);
  if(visitFilter!=='past')items.sort((a,b)=>a.start-b.start);
  panel=titleBlock(pageTitle('visits'),t('All times in IST','இந்திய நேரம்'),action('retry',t('Refresh','புதுப்பி'),'outline'))+
   `<div class="chips">${[['upcoming',t('Active','நடப்பு')],['pending',t('Pending','காத்திருப்பு')],['past',t('History','வரலாறு')],...(/^\d/.test(visitFilter)?[[visitFilter,visitFilter]]:[])].map(([v,l])=>action('filterVisits',e(l),'chip'+(v===visitFilter?' on':''),`data-filter="${v}"`)).join('')}</div>
   <div class="visitGrid">${items.map(visitCard).join('')||empty('visits',t('No visits here yet','சந்திப்புகள் இல்லை'),t('Choose a different tab to see other visits.','வேறு பிரிவைத் தேர்ந்தெடுக்கவும்.'),practitioner()?'':'<a href="#explore" class="outline">'+pageTitle('explore')+'</a>')}</div>`;
 }
 main.innerHTML=`<div class="shell space">${panel}<small>${t('Updated','புதுப்பிப்பு')} ${time(Date.now(),{hour:'numeric',minute:'2-digit'})}</small></div>`;
}
function decide(v,status){
 show(decisionNames[status],`<form id="decision" class="stack"><p>${e(v.service.name)} · ${e(stamp(v.start))} IST</p><p>Both participants will see this change.</p>${submit('Continue')}${action('close','Back','outline')}</form>`);
 bindForm('#decision',async()=>{await api('decision',{id:v.id,status});close();render();toast('Visit updated.')});
}
function feedback(id,review){
 show(review?'Review this visit':'Report a concern',`<form class="stack" id="feedback">${review?`<label>Rating<select required name="rating">${option('','Select a rating','')}${[5,4,3,2,1].map(n=>option(n,n+' stars')).join('')}</select></label>`:'<small>Sent privately to the owner for review.</small>'}${area(review?'Public comment · omit private details':'Describe the issue','note','',`required maxlength="${review?500:1000}"`)}${submit('Submit')}</form>`);
 bindForm('#feedback',async d=>{await api(review?'review':'report',review?{id,rating:+d.rating,comment:d.note}:{id,text:d.note});close();toast('Thank you. Your feedback was submitted.');if(review)render()});
}
async function inbox(id,chat){
 const {chats}=await api('chats');if(id!==epoch)return;
 const current=chats.find(c=>c.id===chat),name=c=>practitioner()?c.patientName:c.therapistName;
 main.innerHTML=`<div class="shell space">${titleBlock(pageTitle('messages'),t('Conversations linked to your visits','உங்கள் சந்திப்புகள் தொடர்பான செய்திகள்'))}
 ${!chats.length?empty('messages',t('Your inbox is ready','செய்திகள் இல்லை'),t('A conversation opens after an appointment request.','சந்திப்பு கோரிய பின் உரையாடலாம்.')):`<div class="chatGrid card ${current?'open':''}"><div class="threads">${chats.map(c=>`<a class="identity ${c.id===chat?'on':''}" href="#messages/${encodeURIComponent(c.id)}">${namePlate(name(c))}<div><b>${e(name(c))}</b><small>${e(c.lastMessage||'Open conversation')}</small></div></a>`).join('')}</div><section class="thread">
 ${!current?empty('messages','Open a conversation','Choose a name to see messages.'):`<div class="bar"><a href="#messages" class="text">${icon('back')}${e(name(current))}</a>${action('report','Report','text',`data-id="${e(chat)}"`)}</div><div id="log" role="log"></div><form class="row" id="send"><input required maxlength="2000" name="text" aria-label="Message" placeholder="${t('Write a message','செய்தி எழுதுங்கள்')}">${submit(t('Send','அனுப்பு')+icon('arrow'))}</form>`}</section></div>`}</div>`;
 if(!current)return;
 let items=[],serial=0;
 async function fetchMessages(earlier=false){
   const seq=++serial,log=$('#log');
   const {messages}=await api('messages',{id:chat,...(earlier&&items.length?{before:items[0].created}:{})});
   if(id!==epoch||seq!==serial||!log?.isConnected)return;
   const stick=log.scrollHeight-log.scrollTop-log.clientHeight<50;
   const oldHeight=log.scrollHeight;
   const merged=new Map(items.map(m=>[m.id,m]));messages.forEach(m=>merged.set(m.id,m));
   items=[...merged.values()].sort((a,b)=>a.created-b.created);
   log.innerHTML=(items.length>=60?'<button class="text" id="earlier">Earlier messages</button>':'')+items.map(m=>`<div class="bubble ${m.sender===session.me.id?'mine':''}">${e(m.text)}<small>${stamp(m.created)} ${m.sender===session.me.id?(m.read?'· Read':'· Sent'):''}</small></div>`).join('');
   if($('#earlier'))$('#earlier').onclick=()=>fetchMessages(true).catch(err=>toast(err.message));
   if(earlier)log.scrollTop+=log.scrollHeight-oldHeight;
   else if(stick) log.scrollTop=log.scrollHeight;
 }
 let lastText='',rid='';
 bindForm('#send',async(d,f)=>{
   if(!d.text.trim())throw Error('Type a message.');
   if(lastText!==d.text){lastText=d.text;rid=crypto.randomUUID()}
   await api('send',{id:chat,requestId:rid,text:d.text});lastText='';if(f.elements.text.value===d.text)f.reset();await fetchMessages();
 });
 await fetchMessages();
 if(id===epoch)job=setInterval(()=>{if(!document.hidden&&!dialog.open)fetchMessages().catch(err=>toast(err.message))},12000);
}
async function alerts(id){
 const {alerts}=await api('alerts',{markRead:true});if(id!==epoch)return;newestAlert=alerts[0]?.id||0;
 if($('#badge'))$('#badge').className='';
 main.innerHTML=`<div class="shell narrow space">${titleBlock(pageTitle('bell'),'Visit and account activity',action('retry','Refresh','outline'))}<div class="bar card"><small>Browser alerts work while this tab is open.</small>${action('toggleAlerts',allowLocalAlerts?'Turn off':'Enable tab alerts','outline')}</div>${alerts.map(a=>`<a class="card alert" href="#${/message/i.test(a.text)?'messages':/profile/i.test(a.text)?'profile':'visits'}">${icon('bell')} <div><b>${e(a.text)}</b><small>${stamp(a.created)}</small></div>${icon('arrow')}</a>`).join('')||empty('bell',t('You’re up to date','புதிய அறிவிப்புகள் இல்லை'),'New alerts will appear here.')}</div>`;
}


async function reloadSession(){session=await api('me')}
function profile(setup=false){
 const u=session.me,p=session.profile||{},therapist=practitioner();
 const intro=setup?`<section class="setupWelcome"><div><span>${therapist?'Practitioner registration':t('Your patient account','உங்கள் நோயாளர் கணக்கு')}</span>
 <h1>${therapist?'Set up your practice':t('Welcome, ','வணக்கம், ')+e(u.fullName.trim().split(/\s+/)[0]||t('there','நண்பரே'))}</h1>
 <p>${therapist?'Enter your credentials, clinic location and services. Only the review team can see your proof.':t('Check your name before you explore care. You can add a phone number and home visit address now or later.','உங்கள் பெயரைச் சரிபார்க்கவும். தொலைபேசி எண் மற்றும் முகவரியைப் பிறகும் சேர்க்கலாம்.')}</p></div>
 <img src="/logo.svg" alt="" width="62" height="62"></section>`:titleBlock(therapist?'Practice profile':pageTitle('profile'),therapist?'Details shared with patients and the review team':'Your personal details',action('logout',t('Sign out','வெளியேறு'),'outline'));
 main.innerHTML=`<div class="shell narrow space profileSpace">${intro}
 ${therapist&&!setup?`<div class="card setup"><b>${p.verified?'Verified':p.feedback?'Returned for changes':p.hasProof?'Awaiting review':'Complete your application'}</b><p>${e(p.feedback||'Only verified practices with services and working hours can receive bookings. Changing credentials triggers a new review.')}</p></div>`:''}
 <form id="profileForm" class="card stack">
 ${therapist?'<div class="stack" data-part="0">':''}
 <h2>${therapist?'Professional details':t('Your details','உங்கள் விவரங்கள்')}</h2>
 ${input(t('Full name','முழுப் பெயர்'),'fullName',p.fullName||u.fullName,'required maxlength="120"')}
 ${therapist?`${input('Qualifications','qualifications',p.qualifications,'required maxlength="500"')}
 ${input('Professional registration · private','registration',p.registration,'required maxlength="150"')}
 ${input('Years of experience','experience',p.experience??0,'required min="0" max="80"','number')}
 ${input('Specialties','specializations',p.specializations,'required maxlength="300"')}
 ${area('About your practice and languages spoken','bio',p.bio,'required maxlength="1500"')}
 <label>${p.hasProof?'Replace document only if needed':'Private credential document'} · PDF, JPEG or PNG up to 650 KB<input type="file" accept="application/pdf,image/jpeg,image/png" name="proof" ${p.hasProof?'':'required'}></label>
 </div><div class="stack" data-part="1"><h2>Clinic location</h2>${input('Clinic name','clinicName',p.clinicName,'required maxlength="120"')}${area('Public address','clinicAddress',p.clinicAddress,'required maxlength="500"')}
 <div class="bar"><small>Drag the map under the pin or tap your clinic. Scroll outside the map to move the page.</small>${action('clinicGPS','Use GPS','text')}</div>
 <div id="practiceMap" class="map picker"></div><output id="coords"></output>
 <label class="tick"><input type="checkbox" required> I confirm the location and consent to listing my public practice details.</label>
 ${input('Home visit radius in km · 0 if unavailable','radius',p.radius??0,'required min="0" max="100"','number')}
 </div><div class="stack" data-part="2"><div class="bar"><h2>Services</h2>${action('addService','+ Add service','outline')}</div><small>Add one service per visit mode. Removing a service stops new requests for it.</small>
 <div id="services"></div></div>`:`${input(t('Phone (optional)','தொலைபேசி (விரும்பினால்)'),'phone',u.phone,'autocomplete="tel" maxlength="30"','tel')}${area(t('Home address (optional)','வீட்டு முகவரி'),'address',u.address,'autocomplete="street-address" maxlength="500"')}<small>${t('We’ll fill this address in when you request a home visit. You can change it before booking.','வீட்டு வருகைக்கு முன்பதிவு செய்யும்போது முகவரியை மாற்றலாம்.')}</small>`}
 ${submit(therapist?(p.hasProof?'Save practice':'Submit for review'):setup?t('Continue to find care','தொடரவும்'):t('Save changes','சேமிக்கவும்'))}</form>
 ${setup?action('logout',t('Sign out','வெளியேறு'),'text'):''}
 <div class="bar line">${action('help','Privacy & account removal','text')}${action('remove','Delete unused account','text danger')}</div></div>`;
 if(therapist){
  const point=p.id?p:cities.Salem;
  const coords=v=>{stopLocation();$('#coords').textContent=v.lat.toFixed(5)+', '+v.lng.toFixed(5)};
  currentMap=mountMap($('#practiceMap'),{center:point,zoom:p.id?15:12,pick:true,onMove:coords,translate:t});coords(point);
  (p.services?.length?p.services:[{}]).forEach(addService);
  if(setup)practiceSteps($('#profileForm'));
 }
 bindForm('#profileForm',async(d,form)=>{
  if(therapist){
   const services=$$('.service',form).map(node=>{
    const val=n=>$('[name="'+n+'"]',node).value;
    return {id:node.dataset.id,name:val('svcName'),mode:val('svcMode'),duration:Number(val('duration')),description:val('description'),price:Math.round(Number(val('fee'))*100)};
   });
   if(!services.length||services.length>30)throw Error('Offer between 1 and 30 services.');
   if(services.some(s=>s.mode==='Home')&&!Number(d.radius))throw Error('Enter your home visit coverage.');
   let proof='';
   if(d.proof?.size){
    if(d.proof.size>650000||!['image/png','image/jpeg','application/pdf'].includes(d.proof.type))throw Error('Select a PDF, JPEG or PNG up to 650 KB.');
    proof=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=()=>reject(Error('File could not be read.'));r.readAsDataURL(d.proof)});
   }
   const {lat,lng}=currentMap.position;
   if(!salemArea({lat,lng})&&!(p.id&&Math.abs(p.lat-lat)<0.0001&&Math.abs(p.lng-lng)<0.0001))throw Error('Choose a clinic location in the Salem pilot area.');
   await api('profile',{fullName:d.fullName,bio:d.bio,qualifications:d.qualifications,registration:d.registration,experience:+d.experience,specializations:d.specializations,clinicName:d.clinicName,clinicAddress:d.clinicAddress,radius:+d.radius,proof,services,lat,lng,revision:p.revision||0});
  }else await api('patient',d);
  await reloadSession();toast(t('Changes saved','சேமிக்கப்பட்டது'));
  if(setup&&!therapist){finishLogin();return}
  go(therapist&&!p.id?'hours':'profile');
 });
}
function practiceSteps(form){
 const parts=$$('[data-part]',form),save=$('[type="submit"]',form);
 let step=0;
 form.insertAdjacentHTML('afterbegin','<div id="setupProgress" aria-live="polite"></div>');
 save.insertAdjacentHTML('beforebegin','<div class="bar" id="stepControls"><button type="button" class="outline">Back</button><button type="button" class="btn">Continue</button></div>');
 const [back,next]=$$('#stepControls button');
 function draw(){
   parts.forEach((group,i)=>{group.hidden=i!==step});
   $('#setupProgress').innerHTML='<span>STEP '+(step+1)+' OF 3</span><progress aria-label="Practice setup" max="3" value="'+(step+1)+'"></progress>';
   save.hidden=step!==2;next.hidden=step===2;back.hidden=step===0;
   next.textContent=step===0?'Continue to clinic':'Continue to services';
   form.querySelector('.error')?.remove();
   window.scrollTo({top:0,behavior:'instant'});
 }
 function advance(){
   if(step>=2)return;
   const invalid=parts[step].querySelector(':invalid');
   if(invalid){invalid.reportValidity();return}
   if(step===0&&form.elements.proof.files[0]?.size>650000){toast('Choose a document up to 650 KB.');return}
   if(step===1&&!salemArea(currentMap.position)){toast('Choose a clinic in the Salem pilot area.');return}
   step++;draw();
 }
 back.onclick=()=>{if(step>0&&!form.dataset.busy){step--;draw()}};
 next.onclick=advance;
 form.addEventListener('keydown',event=>{
   if(event.key==='Enter'&&event.target.tagName==='INPUT'&&step<2){event.preventDefault();advance()}
 });
 form.addEventListener('submit',event=>{if(step<2){event.preventDefault();event.stopImmediatePropagation();advance()}},true);
 draw();
}
function addService(s={}){
 $('#services').insertAdjacentHTML('beforeend',`<section class="service stack" data-id="${e(s.id||crypto.randomUUID())}"><div class="bar"><strong>Consultation</strong>${action('removeService','Remove','text danger')}</div>
 ${input('Service name','svcName',s.name,'required maxlength="120"')}
 <div class="trio"><label>Mode<select name="svcMode">${modes.map(m=>option(m,modeName(m),s.mode||'Clinic')).join('')}</select></label>${input('Minutes','duration',s.duration??30,'required min="15" max="240" step="15"','number')}${input('Fee · ₹','fee',s.price!=null?s.price/100:'','required min="0" step=".01" max="1000000"','number')}</div>
 ${area('Description','description',s.description,'maxlength="500"')}</section>`);
}
function intervalRow(w={start:'09:00',end:'17:00'}){
 return `<div class="interval row"><input type="time" aria-label="Opening time" value="${e(w.start)}" step="900" required> – <input type="time" aria-label="Closing time" value="${e(w.end)}" step="900" required>${action('removeRange',icon('close',16),'round','aria-label="Remove interval"')}</div>`;
}
const dayBlock=(key,label,hours,exception=false)=>`<section data-day="${e(key)}" class="day ${exception?'exception':''}"><div class="bar"><b>${e(label)}</b><div class="row">${action('addRange','+ Hours','text')}${exception?action('removeDay','Remove override','text danger'):''}</div></div><div class="ranges">${hours.map(intervalRow).join('')}</div></section>`;
function hours(){
 const p=session.profile;
 if(!p){main.innerHTML=`<div class="shell space">${empty('clinic','Set up your practice first','Save your services before adding working hours.','<a class="btn" href="#profile">Set up practice</a>')}</div>`;return}
 const sc=p.schedule||{},weekly=sc.weekly||{},exceptions=sc.exceptions||{};
 main.innerHTML=`<div class="shell narrow space">${titleBlock('Working hours',sc.timeZone||'Asia/Kolkata')}
 <form class="card stack" id="hoursForm"><h2>Weekly schedule</h2><p>Use 15-minute increments. Add two periods for a break. An empty day is closed.</p>
 ${['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map((name,i)=>dayBlock(i+1,name,weekly[i+1]||[])).join('')}
 <hr><h2>Leave and special hours</h2><p>Override a single date. Leave it closed for a day off.</p>
 <div class="row"><input id="overrideDate" aria-label="Exception date" type="date" min="${day()}" value="${day()}">${action('override','Add override','outline')}</div>
 <div id="exceptions">${Object.entries(exceptions).sort().map(([key,rows])=>dayBlock(key,key,rows,true)).join('')}</div>
 <p class="warning">Existing bookings stay active when hours change. Check active visits and coordinate any conflicts before saving.</p>${submit('Save working hours')}</form></div>`;
 bindForm('#hoursForm',async()=>{
   const schedule={timeZone:sc.timeZone||'Asia/Kolkata',weekly:{},exceptions:{}};
   for(const block of $$('.day')){
    const windows=$$('.interval',block).map(row=>{const [a,b]=$$('input',row);return {start:a.value,end:b.value}}).sort((a,b)=>a.start.localeCompare(b.start));
    if(!windowsValid(windows))throw Error($('b',block).textContent+' has overlapping or invalid times.');
    schedule[block.classList.contains('exception')?'exceptions':'weekly'][block.dataset.day]=windows;
   }
   await api('schedule',{schedule,revision:p.revision});await reloadSession();toast('Schedule saved.');go('today');
 });
}
function help(){
 show('Help & privacy',`<div class="stack"><p>This Salem pilot helps you find a practice and coordinate appointments. Use the practice’s own contact details for care questions. Do not send medical records through chat.</p>
 <h3>What is shared?</h3><p>The web app uses the same PhysioConnect service as Android. Location is optional. Map tiles load from OpenStreetMap and reveal the area viewed. Search coordinates go to PhysioConnect. The selected practice receives the submitted home visit address.</p>
 <p>Choose Forgot password on the sign-in screen to get a reset code by email. You can delete an unused account from Profile. If you have bookings or submitted credentials, use the support request below for manual review.</p>
 ${session?action('accountSupport','Request account review or deletion','outline'):'<p>Sign in for account support.</p>'}
 <small>This test version has no payment collection. Confirm fees and arrangements with the practitioner.</small></div>`);
}
async function render(){
 stopLocation();
 const id=++epoch;clearInterval(job);if(dialog.dataset.locked)return;
 close();currentMap?.destroy();currentMap=null;
 route=location.hash.slice(1)||(practitioner()?'today':'explore');
 let [page,arg]=route.split('/');
 if(needsSetup()){
  route='setup';nav();profile(true);window.scrollTo({top:0,behavior:'instant'});return;
 }
 if(!session&&page!=='explore'){returnRoute=route;page='explore';route='explore';nav();exploration();auth();return}
 if(page==='setup'){finishLogin();return}
 if(practitioner()&&page==='explore'){go('today');return}
 if(!practitioner()&&['hours','today'].includes(page)){go('explore');return}
 nav();window.scrollTo({top:0,behavior:'instant'});
 if(session&&!session.me.role){main.innerHTML='';rolePicker();return}
 if(page==='explore'){exploration();return}
 main.innerHTML=loading();
 try{
  if(page==='today'||page==='visits'){
   if(practitioner()&&page==='today')await reloadSession();
   if(id!==epoch)return;await loadVisits(id);
   if(id===epoch)job=setInterval(()=>{if(!document.hidden&&!dialog.open){loadVisits(id).catch(err=>toast(err.message));refreshBadge()}},30000);
  }else if(page==='messages')await inbox(id,arg);
  else if(page==='bell')await alerts(id);
  else if(page==='profile'||page==='hours'){await reloadSession();if(id===epoch)(page==='hours'?hours:profile)()}
  else go(practitioner()?'today':'explore');
 }catch(err){if(id===epoch)main.innerHTML=`<div class="shell space">${errMsg(err)}${action('retry','Retry')}</div>`}
}
function resetFilters(){filters={query:'',mode:'',sort:'nearest',rating:0,maxPrice:null,available:false};close();exploration()}
document.addEventListener('click',async evt=>{
 const b=evt.target.closest('[data-act]');if(!b)return;
 const {act,id,mode,status,filter,date}=b.dataset;
 const v=visits.find(x=>x.id===id);
 try{
  switch(act){
   case 'close':if(!dialog.dataset.locked)close();break;
   case 'lang':tamil=!tamil;writePref('lang',tamil?'ta':'en');render();break;
   case 'login':case 'register':case 'recover':auth(act);break;
   case 'logout':{
    b.disabled=true;let problem='';
    try{await api('logout')}catch(err){problem=err.message}
    allowLocalAlerts=false;newestAlert=null;session=null;visits=[];providers=[];returnRoute='';center={...cities[city]};customPoint=false;filters.query='';close();go('explore');
    if(problem)toast('Sign-out could not be verified. Clear site data before leaving this device.');
    break;
   }
   case 'retry':render();break;
   case 'resetCity':switchCity('Salem');break;
   case 'clear':resetFilters();break;
   case 'mode':filters.mode=mode;filters.query=$('[name=query]').value;exploration();break;
   case 'filters':filterBox();break;
   case 'focus':focusPractice(id);break;
   case 'mapView':case 'listView':case 'bothViews':view=act==='listView'?'list':act==='mapView'?'map':'both';$('#results').dataset.view=view;break;
   case 'searchArea':if(newCenter){if(!salemArea(newCenter)){toast('Choose an area within 30 km of Salem.');break}center=newCenter;customPoint=true;exploration()}break;
   case 'locate':geolocate(b,500,p=>{city='Salem';writePref('city',city);center=p;customPoint=true;focusId='';exploration()});break;
   case 'book':book(id);break;
   case 'reschedule':if(v)book(v.therapistId,v.service.id,'',v.id);break;
   case 'chart':visitFilter=date;go('visits');break;
   case 'filterVisits':visitFilter=filter;render();break;
   case 'decision':if(v)decide(v,status);break;
   case 'review':case 'report':feedback(id,act==='review');break;
   case 'help':help();break;
   case 'toggleAlerts':{
     if(allowLocalAlerts){allowLocalAlerts=false;render();break}
     if(!window.Notification){toast('Use the in-app inbox on this browser.');break}
     const permission=await Notification.requestPermission();
     if(permission!=='granted'){toast('Notifications are off. Updates will remain in your inbox.');break}
     try{new Notification('PhysioConnect',{body:'Alerts are on for this session.'});allowLocalAlerts=true;render()}catch{toast('Use the in-app inbox on this device.')}
     break;
   }
   case 'accountSupport':feedback(session.me.id,false);$('#dialogTitle').textContent='Account support';$('textarea',dialog).value='I would like to request account deletion. ';break;
   case 'remove':
    show('Delete unused account',`<form id="withdraw" class="stack"><p>This permanently removes an account without visits or an application. Enter your current password to confirm.</p>${input('Password','password','','required autocomplete="current-password"','password')}${submit('Permanently delete account','btn red')}</form>`);
    bindForm('#withdraw',async d=>{await api('withdraw',d);session=null;visits=[];close();go('explore');toast('Account deleted.')});break;
   case 'clinicGPS':geolocate(b,100,p=>{if($('#practiceMap')){currentMap?.focus(p);$('#coords').textContent=p.lat.toFixed(5)+', '+p.lng.toFixed(5)}});break;
   case 'addService':addService();break;
   case 'removeService':b.closest('.service').remove();break;
   case 'addRange':$('.ranges',b.closest('.day')).insertAdjacentHTML('beforeend',intervalRow());break;
   case 'removeRange':b.closest('.interval').remove();break;
   case 'removeDay':b.closest('.day').remove();break;
   case 'override':{
    const value=$('#overrideDate').value;
    if(!value||value<day()||$$('.exception').some(n=>n.dataset.day===value)){toast('Choose a new date from today onwards.');break}
    $('#exceptions').insertAdjacentHTML('beforeend',dayBlock(value,value,[],true));break;
   }
  }
 }catch(err){toast(err.message)}
});
window.addEventListener('hashchange',render);
window.addEventListener('online',()=>toast('Back online. Refresh for the latest availability.'));
window.addEventListener('offline',()=>toast('Offline. Changes require an internet connection.'));
async function start(){
 try{await reloadSession()}catch(err){if(err.status!==401)toast(err.message)}
 await render();
 setInterval(()=>{if(session?.me.role&&!document.hidden&&route!=='bell')refreshBadge()},60000);
}
start();
