'use strict';
// All building centers use world coordinates. The economy and the map share
// this graph, with one undirected edge per pair, even across province borders.
const infrastructure=(()=>{
 const depotSize=2,radius=8;
 let edges=[];
 const lanes=[];
 const links=()=>edges.length;
 const bonus=()=>balance.bonus(links());
 const touchesRadius=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2<=radius**2;
 const routes=()=>rivals.reduce((sum,p)=>sum+(p.war?0:p.routes.size),0);
 const freight=()=>rivals.reduce((sum,p)=>sum+(p.war?0:balance.freight(p.routes.size)),0);
 const hubAt=(point,dx=depotSize/2,dy=dx)=>rivals.find(p=>Math.abs(p.hub.x-point.x)<dx&&Math.abs(p.hub.y-point.y)<dy);
 function register(p,index){
  Object.assign(p,{routes:new Set(),treasury:balance.initial,receipts:0,carry:0});
  relocate(p,['factory','mine','airport'][index%3]);
 }
 function relocate(p,id=p.hub.id){
  const r=p.region;
  // Put the depot just inside the boundary facing the capital. All checks
  // use the actual land mask and province, even for narrow coastal regions.
  const hub={id,x:r.x/4,y:r.y/4};
  const dx=capital.x-r.x,dy=capital.y-r.y,len=Math.hypot(dx,dy);
  const extent=Math.hypot(r.box[2]-r.box[0],r.box[3]-r.box[1]);
  let edge;
  for(let d=Math.min(len,extent);d>0;d-=2){
   const x=r.x+dx*d/len,y=r.y+dy*d/len;
   if(!cam.isLand(x/4,y/4)||!hit.isPointInPath(r.path,x,y,'evenodd'))continue;
   if(hubAt({x:x/4,y:y/4},depotSize))continue;
   if(!edge)edge={x:x/4,y:y/4};
   // Leave space for the sprite and for construction at a small capital.
   if(Math.abs(capital.x-x)<depotSize*4&&Math.abs(capital.y-y)<depotSize*4)continue;
   hub.x=x/4;hub.y=y/4;
   if(Math.hypot(hub.x-edge.x,hub.y-edge.y)>=depotSize/2)break;
  }
  p.hub=hub;
  p.routes.clear();
  if(!p.war)for(const building of nearby(hub))if(!cargo.minimum[building.id])p.routes.add(building);
 }
 function payPartners(ticks){
  for(const p of rivals){
   const rate=p.war?0:balance.freight(p.routes.size);
   const [earned,carry]=balance.credit(0,p.carry,rate,ticks);
   p.treasury+=earned;p.receipts+=earned;p.carry=carry;
  }
  diplomacy.showFreight();
 }
 const touches=([a,b],item)=>a===item||b===item;
 const degree=item=>edges.reduce((n,pair)=>n+Number(touches(pair,item)),0);
 function nearby(point,ignore){
  const found=[];
  for(const [region,items] of sites){
   if(!owned.has(region))continue;
   for(const b of items){
    if(b!==ignore&&touchesRadius(b,point))found.push(b);
   }
  }
  return found;
 }
 function disconnect(building){
  for(const p of rivals)p.routes.delete(building);
  edges=edges.filter(pair=>!touches(pair,building));
 }
 function connect(building){
  disconnect(building);
  if(!cargo.minimum[building.id])for(const p of rivals)if(!p.war&&touchesRadius(building,p.hub))p.routes.add(building);
  for(const other of nearby(building,building))edges.push([building,other]);
 }
 function clear(){edges=[];lanes.length=0}
 const count=n=>formatCount(n)+(n===1?' link':' links');
 const perMinute=n=>(n<0?'−':'+')+formatCount(Math.abs(n))+'/min';
 function summary(){
  text('infraCount',count(edges.length));
  text('infraValue',perMinute(bonus()));
  const n=routes();
  el('tradeSummary').hidden=!n;
  text('routeCount',n+(n===1?' route':' routes'));
  text('routeValue',perMinute(freight()));
 }
 function describe(b){
  const n=b?degree(b):0;
  const marginal=balance.bonus(links()+1)-bonus();
  const partners=rivals.filter(p=>!p.war&&p.routes.has(b)).map(p=>p.region.cc);
  text('infraDesign',b?count(n)+' · '+perMinute(bonus()-balance.bonus(links()-n))+(partners.length?' · Freight '+partners.join(', '):''):'Next link '+perMinute(marginal));
 }
 // Compare the proposed links with those that would be removed by a move.
 function preview(plan){
  if(!plan||plan.error)return null;
  const item=plan.upgrade||placement.moving;
  const neighbors=nearby(plan.point,item);
  const next=links()+neighbors.length-(item?degree(item):0);
  const people=civilians+(placement.id==='house'&&!placement.moving?250:0);
  const partners=[];
  let change=0,lost=false;
  for(const p of rivals){
   if(p.war)continue;
   const inRange=!cargo.minimum[placement.id]&&touchesRadius(p.hub,plan.point);
   if(inRange)partners.push(p);
   const diff=Number(inRange)-Number(p.routes.has(item));
   if(diff<0)lost=true;
   if(diff)change+=balance.freight(p.routes.size+diff)-balance.freight(p.routes.size);
  }
  return {neighbors,partners,change,lost,delta:balance.bonus(next)-bonus(),total:balance.rate(people,next,freight()+change)};
 }
 function showPreview(plan){
  const info=preview(plan);
  const panel=el('infraPreview');
  const n=info?.neighbors.length||0;
  const message=info?count(n):'Unavailable';
  const change=info?perMinute(info.delta):'—';
  const projected=info?perMinute(info.total):'—';
  if(el('infraDelta').textContent!==change)text('infraDelta',change);
  if(el('infraProjected').textContent!==projected)text('infraProjected',projected);
  if(el('infraNearby').textContent!==message)text('infraNearby',message);
  el('freightPreview').hidden=!info||(!info.partners.length&&!info.change);
  if(!el('freightPreview').hidden){
   const codes=info.partners.map(p=>p.region.cc);
   text('routePreview',info.lost?'Net freight':codes.length===1?codes[0]+' · each':codes.length+' partners');
   text('freightDelta',perMinute(info.change));
  }
  panel.classList.toggle('loss',!!info&&info.delta<0);
  return info;
 }
 // Animate parcels on the existing moving-unit layer. The map and graph
 // stay cached even when several freight lanes are in view.
 function drawParcels(ctx,now){
  const phase=still.matches ? .25 : now/4400%1;
  for(const {hub,to,pad} of lanes){
   for(const u of [phase,1-phase]){
    const t=pad+u*(1-2*pad);
    const x=Math.round(hub.x+(to.x-hub.x)*t),y=Math.round(hub.y+(to.y-hub.y)*t);
    ctx.fillStyle='#482d28';ctx.fillRect(x-5,y-5,10,10);
    ctx.fillStyle='#fff5a9';ctx.fillRect(x-3,y-3,6,6);
   }
  }
  return lanes.length>0&&!still.matches;
 }
 function draw(ctx,plan,markers){
  if(lanes.length)requestMarchFrame();
  lanes.length=0;
  const info=placement&&showPreview(plan);
  if(cam.scale<=borderStart()||(!placement&&cam.scale<5))return;
  const {scale:s,vw,vh}=cam,r=radius*s;
  const pos=p=>cam.worldToScreen(p.x,p.y);
  const visible=p=>p.x>=-r&&p.x<vw+r&&p.y>=-r&&p.y<vh+r;
  const stroke=(color,w,dash=[])=>{
   ctx.strokeStyle=color;ctx.lineWidth=w;ctx.setLineDash(dash);ctx.stroke();
  };
  const route=(a,b)=>{ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y)};
  ctx.save();
  ctx.lineCap='round';
  const moving=placement?.moving;
  const point=info&&pos(plan.point);
  if(point){
   ctx.beginPath();ctx.arc(point.x,point.y,r,0,2*Math.PI);
   ctx.fillStyle='#0b9a8840';ctx.fill();
   stroke('#093f49df',4);
   stroke('#96ffe2',2,[9,6]);
  }
  // Draw all active routes in one path. Never draw a moved building twice.
  ctx.beginPath();
  for(const pair of edges){
   if(info&&moving&&touches(pair,moving))continue;
   const a=pos(pair[0]);if(visible(a))route(a,pos(pair[1]));
  }
  const width=limit(s*.28,2,7);
  stroke('#153849cc',width);
  stroke('#54dbc3',width*.49);
  if(point){
   ctx.beginPath();
   for(const b of info.neighbors)route(point,pos(b));
   stroke('#073e4d',width+1);
   stroke('#bcffed',Math.max(2,width*.55),[7,5]);
   for(const b of info.neighbors){
    const p=pos(b),pad=(markers.get(b)?.side||buildingSize())/2+2;
    ctx.beginPath();ctx.rect(p.x-pad,p.y-pad,pad*2,pad*2);
    stroke('#163b48',4);stroke('#8bffe0',2);
   }
  }
  // Gold is reserved for freight. Two moving parcels show two-way flow.
  for(const p of rivals){
   if(p.war)continue;
   const hub=pos(p.hub);
   if(!visible(hub))continue;
   const lane=(item,draft)=>{
    const to=pos(item);
    ctx.beginPath();route(hub,to);
    stroke('#503525',width+2);stroke('#ffbb3f',width);
    stroke('#fff4bb',Math.max(1,width*.45),draft?[6,5]:[]);
    if(s<10||Math.max(hub.x,to.x)<0||Math.min(hub.x,to.x)>vw||
       Math.max(hub.y,to.y)<0||Math.min(hub.y,to.y)>vh)return;
    const half=Math.max(markers.get(item)?.side||0,markers.get(p.hub)?.side||0)/2;
    const pad=(half+5)/Math.max(Math.abs(hub.x-to.x),Math.abs(hub.y-to.y));
    if(pad<.5){lanes.push({hub,to,pad});requestMarchFrame()}
   };
   for(const b of p.routes)if(!info||moving!==b)lane(b,false);
   if(!plan?.upgrade&&info?.partners.includes(p))lane(plan.point,true);
  }
  ctx.restore();
 }
 return {register,relocate,hubAt,routes,freight,payPartners,links,bonus,connect,disconnect,clear,summary,describe,draw,drawParcels,preview,radius};
})();
