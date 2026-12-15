'use strict';
art('airliner',(r,p)=>{
 // Port-side view of a high-wing freighter.
 for(let i=0;i<6;i++){
  r(ink,8+i,6+i,5+i,1);r(ink,2,7+i,4+i,1);
  if(i){r('7cacf2',10+i,6+i,2+i,1);r('ff9d45',3,7+i,2+i,1)}
 }
 p(ink,1,11,30,9,3);p('f4faff',2,12,28,7,3);
 r('4394dc',5,16,23,2);r(ink,24,13,4,2);
 for(let i=9;i<21;i+=3)r('265b90',i,13,2,2);
 for(let i=0;i<8;i++){
  r(ink,13-i,17+i,9-Math.floor(i/2),1);
  if(i<7)r('addafa',14-i,17+i,7-Math.floor(i/2),1);
 }
 r('ffbb55',7,23,4,1);
});
const transportView=(()=>{
 const panel=el('cargoBoard'),list=el('cargoList');
 const airliner=new Image();airliner.src=iconBank.airliner;
 const isSea=t=>t.from.b.id==='shipyard';
 const vehicle=t=>isSea(t)?vessel:airliner;
 const type=t=>isSea(t)?'Sea':'Air';
 const name=t=>t.r.n;
 const time=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
 const countdown=t=>{
  const left=Math.max(0,t.end-cargo.clock);
  return (left>t.travel?'Loading':isSea(t)?'At sea':'In flight')+' · ETA '+time(left);
 };
 let tracked=null;
 const follows=b=>!!b&&tracked?.to.b===b;
 const cards=new Map();
 function makeCard(service){
  const item=document.createElement('article');
  const ship=service.from.b.id==='shipyard';
  item.className=ship?'seaCard':'airCard';
  item.innerHTML=`
   <div class="cargoIcon"><img alt=""></div>
   <div class="cargoHead"><small></small><strong></strong></div>
   <button class="cargoTrack">Track</button>
   <div class="cargoProgress"><i></i></div>
   <div class="cargoETA"></div>
   <div class="cargoPayout"><span></span><b></b></div>`;
  const get=selector=>item.querySelector(selector);
  get('img').src=ship?iconBank.vessel:iconBank.airliner;
  get('button').onclick=()=>track(service);
  const t=service.trip;
  const mode=ship?'Sea':'Air';
  if(!t){
   item.classList.add('idle');
   get('small').textContent=mode+' · Waiting';
   get('strong').textContent=name(service.from);
   get('button').disabled=true;
   get('.cargoETA').textContent=service.local.length?'Waiting for the return lane to clear.':'No eligible '+(ship?'port':'airport')+' at least '+cargo.minimum[service.from.b.id]+' km away.';
  }else{
   get('small').textContent=type(t)+' · '+(t.to.partner?'International':'Domestic')+' · '+formatCount(Math.round(t.distance))+' km';
   get('strong').textContent=name(t.from)+' → '+name(t.to)+(t.to.partner?' ('+t.to.r.cc+')':'');
   get('.cargoPayout span').textContent='Fare '+formatCount(t.gross)+' − costs '+formatCount(t.costs);
   get('.cargoPayout b').textContent='+'+formatCount(t.net)+' gold'+(t.to.partner?' each':'');
   get('button').setAttribute('aria-label','Track '+mode.toLowerCase()+' shipment to '+name(t.to));
  }
  list.append(item);
  cards.set(service,{bar:get('.cargoProgress i'),eta:get('.cargoETA')});
 }
 function refresh(rebuild=false){
  const all=[...cargo.services.values()];
  const active=all.filter(s=>s.trip).length;
  el('cargoOpen').hidden=!all.length;
  text('cargoCount',active+' / '+all.length+' ›');
  if(tracked&&cargo.services.get(tracked.from.b)?.trip!==tracked){
   if(cargo.clock>=tracked.end)notice('Delivered to '+name(tracked.to)+' · +'+formatCount(tracked.net)+' gold');
   stop();
  }
  if(still.matches&&all.length)requestMarchFrame();
  if(tracked){
   const t=tracked;
   text('trackTitle',name(t.from)+' → '+name(t.to));
   text('trackStatus',countdown(t)+' · +'+formatCount(t.net)+' gold');
  }
  if(rebuild)render();
  if(!panel.open)return;
  if(rebuild){
   text('cargoActive',active+' / '+all.length);
   text('cargoDone',formatCount(cargo.delivered));
   text('cargoEarned','+'+formatCount(cargo.earned));
   const top=panel.scrollTop;
   list.replaceChildren();cards.clear();
   for(const service of all)makeCard(service);
   if(!all.length){
    const empty=document.createElement('p');
    empty.textContent='Build a coastal shipyard or an airport to start shipping.';
    list.append(empty);
   }
   const last=cargo.latest;
   el('lastArrival').hidden=!last;
   if(last)text('lastArrival','Last delivery · '+name(last.from)+' → '+name(last.to)+' · +'+formatCount(last.net)+' gold');
   panel.scrollTop=top;
  }
  for(const [s,card] of cards){
   const t=s.trip;if(!t)continue;
   card.eta.textContent=countdown(t);
   card.bar.style.width=100*(cargo.clock-t.start)/t.duration+'%';
  }
 }
 function open(){
  if(!capital||isPlacing())return;
  hideLists();el('tip').hidden=true;
  if(workshop.open)workshop.close();
  if(ledger.open)ledger.close();
  panel.showModal();refresh(true);panel.scrollTop=0;
 }
 function stop(){
  tracked=null;el('tracking').hidden=true;render();
 }
 function track(s){
  if(!s.trip)return;
  panel.close();tracked=s.trip;
  el('trackIcon').src=vehicle(tracked).src;
  el('tracking').hidden=false;refresh();
  const points=course(s.trip);
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
  for(const p of points){
   left=Math.min(left,p.x);right=Math.max(right,p.x);
   top=Math.min(top,p.y);bottom=Math.max(bottom,p.y);
  }
  const scale=Math.min(10,cam.vw*.68/(right-left+2),cam.vh*.52/(bottom-top+2));
  fly((left+right)/2,(top+bottom)/2,scale);
 }
 el('closeCargo').onclick=()=>panel.close();
 el('cargoOpen').onclick=el('ledgerRoutes').onclick=el('terminalAccess').onclick=el('trackDetails').onclick=open;
 el('stopTracking').onclick=stop;
 panel.onclose=()=>{if(!panel.open)cards.clear()};

 // Water paths are made of navigable cells. Flights use a bowed arc.
 // Cache it once so drawing and the moving sprite use precisely the same path.
 function course(t){
  if(t.path)return t.path;
  const a=t.from.point,b=t.to.point;
  const height=Math.min(55,Math.hypot(b.x-a.x,b.y-a.y)*.18,Math.min(a.y,b.y)*.8);
  t.path=Array.from({length:81},(_,i)=>{
   const f=i/80;
   return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f-4*height*f*(1-f)};
  });
  return t.path;
 }
 let visible=[];
 function drawRoutes(ctx){
  if(visible.length)requestMarchFrame();
  visible=[];
  if(isPlacing()||!cargo.services.size)return;
  const pos=p=>cam.worldToScreen(p.x,p.y);
  const screen=p=>p.x>-45&&p.y>-45&&p.x<cam.vw+45&&p.y<cam.vh+45;
  for(const s of cargo.services.values()){
   const t=s.trip;
   if(!t)continue;
   const points=course(t).map(pos);
   if(!points.some(screen))continue;
   visible.push({t,points});
  }
  if(!visible.length)return;
  requestMarchFrame();
  // Keep the overview quiet. Tracking reveals just one course, while
  // other vehicles stay visible and continue moving on their own paths.
  const focus=tracked?visible.find(v=>v.t===tracked):visible.length===1?visible[0]:null;
  if(!focus)return;
  const {t,points}=focus,sea=isSea(t);
  const a=points[0],b=points.at(-1);
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
  ctx.beginPath();ctx.moveTo(a.x,a.y);
  for(const p of points)ctx.lineTo(p.x,p.y);
  ctx.strokeStyle='#102d486e';ctx.lineWidth=4;ctx.stroke();
  ctx.strokeStyle=sea?'#a9f6e7':'#ffdf95';ctx.lineWidth=1.65;ctx.stroke();
  ctx.fillStyle=sea?'#a9f6e7':'#ffdf95';
  ctx.beginPath();ctx.arc(b.x,b.y,4,0,2*Math.PI);ctx.fill();
  ctx.strokeStyle='#143e59';ctx.lineWidth=1.6;ctx.stroke();
  ctx.restore();
 }
 function drawVehicle(ctx,{t,x,y,angle,count}){
  const img=vehicle(t),sea=isSea(t);
  if(!img.naturalWidth)return;
  const focus=t===tracked;
  const size=focus?48:cam.scale<2?27:34;
  ctx.save();ctx.translate(Math.round(x),Math.round(y));
  ctx.save();ctx.rotate(angle);
  if(cargo.clock>=t.start+t.loading){
   const length=size*1.25;
   const vapor=ctx.createLinearGradient(-length,0,0,0);
   vapor.addColorStop(0,'#ffffff00');
   vapor.addColorStop(1,sea?'#ceffffbb':'#fffff2e6');
   if(sea){
    ctx.fillStyle=vapor;
    ctx.beginPath();ctx.moveTo(-length,-7);ctx.lineTo(0,0);ctx.lineTo(-length,7);ctx.fill();
   }else{
    ctx.strokeStyle=vapor;ctx.lineWidth=1.65;ctx.beginPath();
    for(const d of [-1,1]){
     ctx.moveTo(-length,d*size*.12);ctx.lineTo(0,d*size*.075);
    }
    ctx.stroke();
   }
  }
  ctx.restore();
  ctx.save();
  if(!sea){
   ctx.rotate(angle);
   if(Math.cos(angle)<-0.001)ctx.scale(1,-1);
  }else if(Math.cos(angle)<-0.001)ctx.scale(-1,1);
  ctx.drawImage(img,-size/2,-size*(sea ? .68 : .5),size,size);
  ctx.restore();
  if(count>1){
   const label='×'+count;
   ctx.font='bold 12px monospace';
   const w=ctx.measureText(label).width+8;
   ctx.fillStyle='#10263b';ctx.fillRect(5,-size*.68,w,16);
   ctx.fillStyle='#fff1b8';ctx.textAlign='left';ctx.textBaseline='middle';
   ctx.fillText(label,9,-size*.68+8);
  }
  ctx.restore();
 }
 function drawVehicles(ctx,now){
  if(!visible.length||isPlacing())return false;
  const fraction=limit((now-lastIncome)/1000,0,1);
  const markers=[];
  // Reserve the tracked position first. Never combine a plane with a ship.
  for(const {t,points} of visible){
   const f=limit((cargo.clock+fraction-t.start-t.loading)/t.travel,0,1);
   const index=f*(points.length-1),i=Math.min(points.length-2,Math.floor(index));
   const p=points[i],q=points[i+1];
   const x=p.x+(q.x-p.x)*(index-i),y=p.y+(q.y-p.y)*(index-i);
   if(x<-45||y<-45||x>cam.vw+45||y>cam.vh+45)continue;
   const angle=Math.atan2(q.y-p.y,q.x-p.x);
   const item={t,x,y,angle,count:1};
   if(t===tracked)markers.unshift(item);else markers.push(item);
  }
  const groups=[];
  for(const item of markers){
   const group=groups.find(g=>isSea(g.t)===isSea(item.t)&&Math.abs(g.x-item.x)<34&&Math.abs(g.y-item.y)<30);
   if(group)group.count++;else groups.push(item);
  }
  for(let i=groups.length-1;i>=0;i--)drawVehicle(ctx,groups[i]);
  return !still.matches;
 }
 function reset(){
  panel.close();el('cargoOpen').hidden=true;el('tracking').hidden=true;
  cards.clear();visible=[];tracked=null;
 }
 return {refresh,drawRoutes,drawVehicles,reset,open,follows};
})();
