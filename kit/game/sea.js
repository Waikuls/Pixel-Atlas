'use strict';
function portOfDeparture(){
 for(const [id,items] of sites)if(owned.has(id)&&regions[id].port&&items.some(b=>b.id==='shipyard'))return regions[id];
 for(const id of owned)if(regions[id].port)return regions[id];
}
const readyPort=()=>tech.ships&&hasBuilding('shipyard')&&portOfDeparture();
function seaBlock(r){
 if(!r.port)return 'This province is inland. Expand from a neighbor.';
 if(!tech.shipyard)return 'Research shipyards at the lab to travel by sea.';
 if(!hasBuilding('shipyard'))return 'Build a shipyard in your territory first.';
 if(!portOfDeparture())return 'You need at least one coastal province.';
 if(!tech.ships)return 'Ships away. Build another in Research or wait for a return.';
}
// Breadth-first search over the same pixel mask used by regionAt.
function seaRoute(start,end){
 const {width:w,land}=cam;
 const prev=new Int32Array(land.length).fill(-1),queue=new Int32Array(land.length);
 prev[start]=start;queue[0]=start;
 const offsets=[1,-1,w,-w,w+1,w-1,-w+1,-w-1];
 for(let head=0,tail=1;head<tail&&prev[end]===-1;head++){
  const u=queue[head],x=u%w;
  for(const step of offsets){
   const v=u+step;
   if(prev[v]!==-1||land[v]||Math.abs(x-v%w)>1)continue;
   if(Math.abs(step)>1&&Math.abs(step)!==w&&(land[u+v%w-x]||land[v-v%w+x]))continue;
   prev[v]=u;queue[tail++]=v;
  }
 }
 if(prev[end]===-1)return;
 const route=[];
 for(let v=end;;v=prev[v]){
  route.push({x:v%w+.5,y:Math.floor(v/w)+.5});
  if(v===start)break;
 }
 return route.reverse();
}
art('vessel',(r,p)=>{
 r(ink,14,2,2,12);r(ink,16,2,8,6);r(gold,16,3,7,4);r(cream,16,3,5);
 r(ink,9,9,11,8);r('e7f7ff',10,10,9,7);r('3677a1',11,11,3,2);r('3677a1',15,11,3,2);
 r(ink,6,14,18,6);r('9acde5',7,15,16,4);r('ffffff',7,15,16,1);
 for(let i=0;i<8;i++){
  const k=i>>1;
  r(ink,1+k,18+i,30-2*k);
  if(i&&i<7)r(i<3?'ffbb55':i<5?'20798d':'13465f',3+k,18+i,26-k*2);
 }
 r('a4ecff',3,26,24);r('78ddf3',9,28,15);
});
const vessel=new Image();vessel.src=iconBank.vessel;
let trackedShip=null;
// Round each corner between the midpoints of its two water edges. The
// quadratic stays inside the same water tile, even along a narrow coast.
function seaTrack(route){
 const points=[route[0]];
 for(let i=1;i<route.length;i++){
  const a=route[i-1],b=route[i];
  points.push({x:(a.x+b.x)/2,y:(a.y+b.y)/2})
 }
 points.push(route.at(-1));
 const path=new Path2D();
 path.moveTo(points[0].x,points[0].y);
 route.forEach((p,i)=>path.quadraticCurveTo(p.x,p.y,points[i+1].x,points[i+1].y));
 return {path,points}
}
function shipPosition(m,now){
 const t=still.matches ? .5 : limit((now-m.start)/m.sailingTime,0,1);
 const route=m.route,points=m.track.points;
 const step=t*route.length,i=Math.min(Math.floor(step),route.length-1),f=step-i;
 const a=points[i],b=route[i],c=points[i+1];
 const blend=(x,y,z)=>(1-f)**2*x+2*(1-f)*f*y+f*f*z;
 const pos=cam.worldToScreen(blend(a.x,b.x,c.x),blend(a.y,b.y,c.y));
 return {...pos,angle:Math.atan2(c.y-a.y,c.x-a.x),count:1}
}
function drawCourse(m){
 units.save();
 units.translate(cam.left,cam.top);units.scale(cam.scale,cam.scale);
 units.lineCap='round';
 units.lineWidth=4/cam.scale;units.strokeStyle='#15486b55';units.stroke(m.track.path);
 units.lineWidth=1.65/cam.scale;units.strokeStyle='#a9f6e7e0';units.stroke(m.track.path);
 units.restore();
 const end=m.route.at(-1),p=cam.worldToScreen(end.x,end.y);
 units.beginPath();units.arc(p.x,p.y,4,0,Math.PI*2);
 units.fillStyle='#ffdc81';units.fill();
 units.lineWidth=1.7;units.strokeStyle='#143e59';units.stroke()
}
function drawShip({x,y,angle,count},active,now){
 const side=active?48:34;
 units.save();
 units.translate(Math.round(x),Math.round(y));
 units.save();
 units.rotate(angle);
 const wake=units.createLinearGradient(-side,0,0,0);
 wake.addColorStop(0,'#bcffff00');wake.addColorStop(1,'#d1ffffbf');
 units.fillStyle=wake;
 units.beginPath();units.moveTo(-side,-7);units.lineTo(0,0);units.lineTo(-side,7);units.fill();
 units.restore();
 units.save();
 if(Math.cos(angle)<-0.01)units.scale(-1,1);
 const bob=still.matches?0:Math.round(Math.sin(now/240)*1.5);
 units.drawImage(vessel,-side/2,Math.round(-side*.73)+bob,side,side);
 units.restore();
 if(count>1){
  const label='×'+count;
  units.font='bold 12px monospace';
  const w=units.measureText(label).width+8;
  units.fillStyle='#10263b';units.fillRect(6,-side*.68,w,16);
  units.fillStyle='#fff1b8';units.textAlign='left';units.textBaseline='middle';
  units.fillText(label,10,-side*.68+8)
 }
 units.restore()
}
function drawFleet(now){
 const sailing=[];
 for(const m of missions.values()){
  if(m.route&&now-m.start<m.sailingTime)sailing.push(m);
  else if(m.route&&!m.arrived)m.card.classList.remove('tracked')
 }
 if(!sailing.length){trackedShip=null;return}
 // Reserve the tracked position first when ships overlap.
 if(!sailing.includes(trackedShip))trackedShip=sailing.at(-1);
 const index=sailing.indexOf(trackedShip);
 [sailing[0],sailing[index]]=[trackedShip,sailing[0]];
 const markers=[];
 for(const m of sailing){
  m.card.classList.toggle('tracked',m===trackedShip);
  m.track??=seaTrack(m.route);
  const p=shipPosition(m,now);
  const group=markers.find(q=>Math.abs(p.x-q.x)<34&&Math.abs(p.y-q.y)<30);
  if(group)group.count++;else markers.push(p)
 }
 drawCourse(trackedShip);
 for(let i=markers.length-1;i>=0;i--)drawShip(markers[i],i===0,now)
}
