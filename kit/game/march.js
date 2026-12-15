'use strict';
const missions=new Map(),army=el('army'),units=army.getContext('2d');
const soldiers=new Image(),still=matchMedia('(prefers-reduced-motion: reduce)');
soldiers.src='assets/soldiers.png';
const voyageTime=()=>1000*(skill.voyage||5);
function missionTiming(r){
 const sea=!front.has(r.id);
 return travelTime(r,owned.size,attackPower(sea),sea?voyageTime():0);
}
function travelTime(r,count,power,sailingTime){
 const base=100000/power*Math.min(7,1+(count-1)/4)*(3+2.5*Math.log2(1+r.km/5000));
 // Lengthen the march without shortening the time spent securing the province.
 const marchTime=Math.max(5000,base*.85),holdTime=base*.45;
 return {sailingTime,marchTime,holdTime,duration:sailingTime+marchTime+holdTime};
}
const timeLabel=r=>(missionTiming(r).duration/1000).toFixed(1)+' s';
let marchFrame;
function follow({from,to,route,start,sailingTime}){
 if(route){
  if(performance.now()-start>=sailingTime)return focusOn(to);
  const xs=route.map(p=>p.x),ys=route.map(p=>p.y);
  const x=Math.min(...xs),y=Math.min(...ys),X=Math.max(...xs),Y=Math.max(...ys);
  return fly((x+X)/2,(y+Y)/2,Math.min(cam.vw*.72/(X-x+2),cam.vh*.68/(Y-y+2)));
 }
 const s=Math.min(cam.max,cam.vw*2.25/Math.max(1,Math.abs(from.x-to.x)),cam.vh*2/Math.max(1,Math.abs(from.y-to.y)));
 fly((from.x+to.x)/8,(from.y+to.y)/8,s);
}
function dispatch(to,origin){
 const sea=!front.has(to.id);
 const from=origin||(sea?portOfDeparture():to.adj.filter(id=>owned.has(id)).map(id=>regions[id]).sort((a,b)=>distance(a,to)-distance(b,to))[0]);
 const route=sea?seaRoute(from.port,to.port):null;
 if(sea&&!route){notice('No sea route found.');return false}
 const card=document.createElement('button');
 card.innerHTML='<img alt=""><strong></strong><small></small><span></span><i></i>';
 card.firstChild.src=sea?iconBank.vessel:iconBank.trooper;
 card.querySelector('strong').textContent=to.n;
 card.title='View route from '+from.n+'  to '+to.n;
 const back=(tech.equipped?40:0)+(skill.back||0);
 const m={from,to,card,route,back,start:performance.now(),...missionTiming(to)};
 if(sea)tech.ships--;
 if(tech.tanks)tech.tanks--;
 missions.set(to.id,m);
 card.onclick=()=>{
  if(m.route&&!m.arrived)trackedShip=m;
  follow(m)
 };
 if(route)trackedShip=m;
 el('operations').prepend(card);
 follow(m);
 requestMarchFrame();
 return true;
}
function requestMarchFrame(){
 if(!marchFrame)marchFrame=requestAnimationFrame(tickMarch);
}
function clearMissions(){
 cancelAnimationFrame(marchFrame);marchFrame=null;
 trackedShip=null;missions.clear();el('operations').replaceChildren();
 units.clearRect(0,0,army.width,army.height);
}
// Include orders completed by the deadline even when animation frames were suspended.
function settleCaptures(cutoff){
 if(!missions.size)return;
 const due=[...missions.values()].filter(m=>m.start+m.duration<=cutoff);
 for(const m of due.sort((a,b)=>(a.start+a.duration)-(b.start+b.duration))){
  settleThrough(m.start+m.duration-started);
  if(m.route)tech.ships++;
  if(m.back){
   const returned=Math.max(0,Math.min(m.back,troopLimit()-troops-(training?.count||0)));
   troops+=returned;civilians+=m.back-returned;
  }
  if(lab.open)showProjects();
  missions.delete(m.to.id);m.card.remove();claim(m.to);
  if(finished)return;
 }
}
function tickMarch(now){
 marchFrame=null;
 if(matchElapsed()>=matchDuration){tickMatch();return}
 settleCaptures(now);
 if(finished)return;
 if(army.width!==board.width||army.height!==board.height){army.width=board.width;army.height=board.height}
 units.setTransform(cam.ratio,0,0,cam.ratio,0,0);
 units.clearRect(0,0,cam.vw,cam.vh);
 units.imageSmoothingEnabled=false;
 const cargoActive=transportView.drawVehicles(units,now);
 const freightActive=infrastructure.drawParcels(units,now);
 drawFleet(now);
 for(const m of missions.values()){
  const {to,from,card,start,duration,sailingTime,marchTime,holdTime}=m;
  const elapsed=Math.max(0,now-start);
  const sailing=elapsed<sailingTime;
  const landTime=elapsed-sailingTime,walking=landTime<marchTime;
  const progress=walking?0:(landTime-marchTime)/holdTime;
  if(!walking&&!m.capturing){m.capturing=true;render()}
  const countdown=Math.ceil((duration-elapsed)/1000)+' s';
  if(card.children[2].textContent!==countdown)card.children[2].textContent=countdown;
  const status=(sailing?'Sailing':walking?'Marching':'Capturing')+' · '+captureCost+' troops';
  if(card.children[3].textContent!==status)card.children[3].textContent=status;
  card.lastChild.style.transform='scaleX('+progress+')';
  if(sailing)continue;
  const shore=m.route?.at(-1);
  if(shore&&!m.arrived){
   m.arrived=true;card.firstChild.src=iconBank.trooper;
   if(!selected&&!isPlacing()&&!document.querySelector('dialog[open]')&&missions.size===1)focusOn(to);
  }
  const a=shore?cam.worldToScreen(shore.x,shore.y):cam.worldToScreen(from.x/4,from.y/4),b=cam.worldToScreen(to.x/4,to.y/4);
  const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
  const step=walking?(still.matches?0:landTime/marchTime):1;
  const x=a.x+dx*step,y=a.y+dy*step;
  units.beginPath();units.moveTo(a.x,a.y);units.lineTo(b.x,b.y);
  units.strokeStyle='#49332cc7';units.lineWidth=5;units.stroke();
  units.setLineDash([6,5]);units.strokeStyle='#ffea95';units.lineWidth=2;units.stroke();units.setLineDash([]);
  units.beginPath();units.arc(b.x,b.y,8,0,Math.PI*2);
  units.lineWidth=5;units.strokeStyle='#683922';units.stroke();
  if(!walking){
   units.beginPath();units.arc(b.x,b.y,8,-Math.PI/2,progress*Math.PI*2-Math.PI/2);
   units.strokeStyle='#ffdc71';units.lineWidth=3;units.stroke();
  }
  if(!soldiers.naturalWidth||cam.scale<1.5)continue;
  const size=d>150&&cam.vw>550?2.25:1.125,dir=dx<0?-1:1;
  units.save();units.translate(Math.round(x),Math.round(y)-10);units.scale(dir*size,size);
  for(const i of d>100?[-1,1,0]:[0]){
   const cycle=Math.floor(landTime/(walking?145:105))+i*2+2;
   const f=still.matches?6:walking?cycle%8:Math.min(7,cycle%14);
   units.drawImage(soldiers,f*32,walking?0:32,32,32,i*18-13,i?-39:-29,32,32);
  }
  units.restore();
 }
 if(flight||burst)drawStrike(units,now);
 if(missions.size||freightActive||cargoActive||flight||burst)requestMarchFrame();
}
