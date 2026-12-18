import {project,unproject,escapeHTML as e,money} from './core.js';

// Only visible OSM raster tiles are requested. The browser handles standard HTTP caching.
export function mountMap(el,{center,zoom=12,points=[],radiusKm,pick=false,onMove,onPick,onSelect,selected,reset=center,translate=(v)=>v}){
 let pos={...center},z=zoom,drag=null,highlight=selected,failed=false;
 el.innerHTML='<div class="canvas" tabindex="0" role="region" aria-label="OpenStreetMap. Use the arrow and plus or minus keys."><div class="plane"><div class="tiles"></div><div class="markers"></div></div></div><span class="cross"></span><div class="mapControls"><button type="button" aria-label="Zoom in" data-z="1">+</button><button type="button" aria-label="Zoom out" data-z="-1">−</button><button type="button" aria-label="Recenter" data-z="reset">◎</button></div><div class="attribution"><a rel="noopener" target="_blank" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a></div><div class="tileError" hidden></div>';
 const surface=el.querySelector('.canvas'), plane=el.querySelector('.plane'), tiles=el.querySelector('.tiles'),pins=el.querySelector('.markers'),warn=el.querySelector('.tileError');
 // Web Mercator scale varies with latitude. Only the results map opens at radius scale.
 const diameter=(point,level)=>2*radiusKm*256*2**level/(2*Math.PI*6371*Math.cos(point.lat*Math.PI/180));
 function initialZoom(point){
  if(!radiusKm)return zoom;
  const available=Math.max(1,Math.min(el.clientWidth,el.clientHeight)-64);
  return Math.max(8,Math.min(18,Math.floor(Math.log2(available/diameter(point,0)))));
 }
 const ring=radiusKm?document.createElement('div'):null;
 if(ring){
  ring.className='searchRadius';
  ring.setAttribute('aria-hidden','true');
  plane.insertBefore(ring,pins);
  z=initialZoom(center);
 }
 function move(p,zoom=z,notify=true){
  pos=p;z=Math.max(8,Math.min(18,zoom));draw();
  if(notify)onMove?.(pos,z);
 }
 function draw(){
  if(!el.isConnected||!el.clientWidth)return;
  const w=el.clientWidth,h=el.clientHeight,mid=project(pos,z),left=mid.x-w/2,top=mid.y-h/2;
  if(ring){
   const size=diameter(pos,z);
   ring.hidden=size>Math.hypot(w,h)+4;
   if(!ring.hidden)ring.style.width=ring.style.height=size+'px';
  }
  const live=new Set();
  for(let i=Math.floor(left/256);i<Math.ceil((left+w)/256);i++)for(let j=Math.floor(top/256);j<Math.ceil((top+h)/256);j++){
   if(i<0||j<0||i>=2**z||j>=2**z) continue;
   const id=z+'-'+i+'-'+j;live.add(id);
   let tile=tiles.querySelector('[data-xy="'+id+'"]');
   if(!tile){
     tile=new Image();tile.draggable=false;tile.alt='';tile.dataset.xy=id;
     tile.onerror=()=>{if(!tile.isConnected||failed)return;failed=true;warn.hidden=false;warn.innerHTML='<button type="button">'+e(translate('Map unavailable · Retry','வரைபடத்தை மீண்டும் ஏற்றவும்'))+'</button>';warn.firstChild.onclick=()=>{failed=false;warn.hidden=true;tiles.replaceChildren();draw()}};
     tile.src='https://tile.openstreetmap.org/'+z+'/'+i+'/'+j+'.png';tiles.append(tile);
   }
   tile.style.transform='translate('+Math.round(i*256-left)+'px,'+Math.round(j*256-top)+'px)';
  }
  for(const img of Array.from(tiles.children))if(!live.has(img.dataset.xy))img.remove();
  pins.replaceChildren();
  const groups=[];
  for(const p of points){
   const xy=project(p,z),x=xy.x-left,y=xy.y-top;
   if(x<0||x>w||y<0||y>h)continue;
   const hit=groups.find(g=>Math.abs(g.x-x)<58&&Math.abs(g.y-y)<32);
   if(hit)hit.members.push(p);else groups.push({x,y,members:[p]});
  }
  groups.forEach(({x,y,members})=>{
   const btn=document.createElement('button'),p=members.find(item=>item.id===highlight)||members[0];
   btn.type='button';btn.className='mapPin'+(p.id===highlight?' chosen':'');
   btn.style.left=x+'px';btn.style.top=y+'px';btn.title=members.map(item=>item.fullName).join(', ');
   btn.textContent=members.length>1?String(members.length):money(p.fromPrice);
   btn.setAttribute('aria-label',btn.title);
   btn.onclick=()=>{if(members.length>1&&z<18)move({lat:p.lat,lng:p.lng},z+2);else onSelect?.(p.id)};
   pins.append(btn);
  });
 }
 el.querySelectorAll('[data-z]').forEach(b=>b.onclick=()=>b.dataset.z==='reset'?move({...reset},initialZoom(reset)):move(pos,z+Number(b.dataset.z),false));
 if(pick){
   let wheel=0;
   surface.addEventListener('wheel',ev=>{
     if(ev.ctrlKey)return;
     ev.preventDefault();
     wheel+=ev.deltaY*(ev.deltaMode?32:1);
     if(Math.abs(wheel)>=50){move(pos,z-Math.sign(wheel),false);wheel=0}
   },{passive:false});
 }
 surface.onpointerdown=ev=>{
   if(ev.target.closest('button')||ev.button!==0||drag)return;
   if(pick)ev.preventDefault();
   drag={x:ev.clientX,y:ev.clientY,id:ev.pointerId};surface.setPointerCapture(ev.pointerId);
 };
 surface.onpointermove=ev=>{if(drag?.id===ev.pointerId)plane.style.transform='translate('+(ev.clientX-drag.x)+'px,'+(ev.clientY-drag.y)+'px)'};
 surface.onlostpointercapture=surface.onpointercancel=()=>{drag=null;plane.style.transform=''};
 surface.onpointerup=ev=>{
   if(drag?.id!==ev.pointerId)return;
   const dx=ev.clientX-drag.x,dy=ev.clientY-drag.y,c=project(pos,z);drag=null;plane.style.transform='';
   if(Math.hypot(dx,dy)>4)move(unproject({x:c.x-dx,y:c.y-dy},z));
   else if(pick){
    const r=el.getBoundingClientRect();
    move(unproject({x:c.x+ev.clientX-r.left-r.width/2,y:c.y+ev.clientY-r.top-r.height/2},z));
    onPick?.(pos);
   }
 };
 surface.onkeydown=ev=>{
  if(ev.target!==surface)return;
  const delta={ArrowUp:[0,-85],ArrowDown:[0,85],ArrowLeft:[-85,0],ArrowRight:[85,0]}[ev.key];
  if(delta){ev.preventDefault();const c=project(pos,z);move(unproject({x:c.x+delta[0],y:c.y+delta[1]},z))}
  if(['+','=','-'].includes(ev.key)){ev.preventDefault();move(pos,z+(ev.key==='-'?-1:1),false)}
 };
 function localize(){
  surface.setAttribute('aria-label',translate('OpenStreetMap. Use arrows and plus or minus.','OpenStreetMap. அம்புக்குறிகள் மற்றும் கூட்டல் கழித்தல் விசைகளைப் பயன்படுத்தவும்.'));
  const labels=[translate('Zoom in','பெரிதாக்கு'),translate('Zoom out','சிறிதாக்கு'),translate('Recenter','மையத்திற்குத் திரும்பு')];
  el.querySelectorAll('[data-z]').forEach((b,i)=>b.setAttribute('aria-label',labels[i]));
 }
 const obs=new ResizeObserver(draw);obs.observe(el);localize();draw();
 return {update(center,items,language){
   translate=language;localize();points=items;
   if(pos.lat!==center.lat||pos.lng!==center.lng){
    pos=reset=center;
    if(ring)z=initialZoom(center);
   }
   draw()
 },destroy(){obs.disconnect();el.replaceChildren()}};
}
