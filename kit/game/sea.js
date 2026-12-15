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
function sail(m,elapsed){
 const route=m.route;
 const index=Math.floor((route.length-1)*(still.matches?.5:elapsed/m.sailingTime));
 const p=route[index],q=cam.worldToScreen(p.x,p.y);
 units.save();
 units.translate(cam.left,cam.top);units.scale(cam.scale,cam.scale);
 units.beginPath();
 for(const pos of route)units.lineTo(pos.x,pos.y);
 units.strokeStyle='#102b49';units.lineWidth=4/cam.scale;units.stroke();
 units.setLineDash([6/cam.scale,5/cam.scale]);units.strokeStyle='#99efff';units.lineWidth=2/cam.scale;units.stroke();
 units.restore();
 units.save();units.translate(Math.round(q.x),Math.round(q.y)+(still.matches?0:Math.round(Math.sin(elapsed/230)*2)));
 const next=route[Math.min(route.length-1,index+8)];
 units.scale(next.x<p.x?-1:1,1);
 units.drawImage(vessel,-24,-35,48,48);
 units.restore();
}
