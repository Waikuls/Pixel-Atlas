'use strict';
const missions=new Map(),army=el('army'),units=army.getContext('2d');
const soldiers=new Image(),still=matchMedia('(prefers-reduced-motion: reduce)');
soldiers.src='assets/soldiers.png';
const captureTime=(r,sea=false)=>100000/attackPower(sea)*(3+2.5*Math.log2(1+r.km/5000));
const voyageTime=()=>1000*(skill.voyage||5);
const timeLabel=r=>((front.has(r.id)?captureTime(r):captureTime(r,true)+voyageTime())/1000).toFixed(1)+' s';
// Neutral parties stay on the roster while away, but cannot be sent twice.
function readyTroops(){
 let ready=troops;
 for(const m of missions.values())if(m.neutral)ready-=m.remaining;
 return ready;
}
const returnBonus=()=>(tech.equipped?40:0)+(skill.back||0);
// Scale with the span of the province: 10,000 km² needs 100 troops.
const minimumTroops=r=>Math.ceil(Math.sqrt(r.km));
function lossRange(r,sent,sea=false){
 const need=minimumTroops(r);
 if(sent<need)return null;
 // A thin party has more ground to cover per person. A very large one
 // carries its own overhead. The lowest expected loss is near 3x the minimum.
 const exposure=need*(.18+.20*need/sent)+.025*sent;
 const base=exposure*Math.sqrt(100/attackPower(sea));
 // Protection has diminishing returns so small journeys still have a cost.
 const expected=base*base/(base+returnBonus());
 const low=Math.max(1,Math.floor(expected*.88));
 return {low,high:Math.min(sent-1,Math.max(low+1,Math.ceil(expected*1.12)))};
}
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
function dispatch(to,sent){
 if(!Number.isSafeInteger(sent)||sent>readyTroops())return false;
 if(sent<minimumTroops(to)){notice('At least '+formatCount(minimumTroops(to))+' troops needed');return false}
 const sea=!front.has(to.id);
 const from=sea?portOfDeparture():to.adj.filter(id=>owned.has(id)).map(id=>regions[id]).sort((a,b)=>distance(a,to)-distance(b,to))[0];
 const route=sea?seaRoute(from.port,to.port):null;
 if(sea&&!route){notice('No sea route found.');return false}
 const card=document.createElement('button');
 card.innerHTML='<img alt=""><strong></strong><small></small><span></span><i></i>';
 card.firstChild.src=sea?iconBank.vessel:iconBank.trooper;
 card.querySelector('strong').textContent=to.n;
 card.title='View route from '+from.n+'  to '+to.n;
 const sailingTime=sea?voyageTime():0;
 const landMs=captureTime(to,sea),neutral=!rivalAt(to);
 // Roll once per successful dispatch, never when redrawing the preview.
 const range=neutral?lossRange(to,sent,sea):null;
 const losses=range?range.low+Math.floor(Math.random()*(range.high-range.low+1)):0;
 const m={from,to,card,route,sailingTime,neutral,start:performance.now(),duration:landMs+sailingTime,
  sent,remaining:sent,losses,back:neutral?0:Math.min(sent,returnBonus())};
 if(!neutral)troops-=sent;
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
 for(const [id,m] of missions){
  if(m.start+m.duration>cutoff)continue;
  if(m.losses){
   troops-=m.remaining-(m.sent-m.losses);
   m.remaining=m.sent-m.losses;
  }
  if(m.route)tech.ships++;
  if(m.back){
   const returned=Math.min(m.back,troopLimit()-troops-(training?.count||0));
   troops+=returned;civilians+=m.back-returned;
  }
  if(lab.open)showProjects();
  missions.delete(id);m.card.remove();claim(m.to,m);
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
  const {to,from,card,start,duration,sailingTime}=m;
  const elapsed=Math.max(0,now-start),progress=elapsed/duration;
  const landProgress=limit((elapsed-sailingTime)/(duration-sailingTime),0,1);
  // Derive cumulative losses from elapsed time, including skipped frames.
  if(m.losses){
   const remaining=m.sent-Math.floor(m.losses*landProgress);
   if(remaining<m.remaining){
    troops-=m.remaining-remaining;
    m.remaining=remaining;
    text('troops',formatCount(troops));
    if(workshop.open&&kind==='camp'&&!el('trainControls').hidden)updateBatch();
   }
  }
  const sailing=m.route&&elapsed<sailingTime;
  const walking=landProgress<.55;
  const countdown=Math.ceil((duration-elapsed)/1000)+' s';
  if(card.children[2].textContent!==countdown)card.children[2].textContent=countdown;
  const status=(sailing?'Sailing':walking?'Marching':'Capturing')+' · '+formatCount(m.remaining)+(m.remaining===1?' troop':' troops');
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
  const step=(still.matches?1:Math.min(1,landProgress/.55))*Math.max(.58,1-45/Math.max(1,d));
  const x=a.x+dx*step,y=a.y+dy*step;
  units.beginPath();units.moveTo(a.x,a.y);units.lineTo(b.x,b.y);
  units.strokeStyle='#49332cc7';units.lineWidth=5;units.stroke();
  units.setLineDash([6,5]);units.strokeStyle='#ffea95';units.lineWidth=2;units.stroke();units.setLineDash([]);
  units.beginPath();units.arc(b.x,b.y,8,0,Math.PI*2);
  units.lineWidth=5;units.strokeStyle='#683922';units.stroke();
  units.beginPath();units.arc(b.x,b.y,8,-Math.PI/2,progress*Math.PI*2-Math.PI/2);
  units.strokeStyle='#ffdc71';units.lineWidth=3;units.stroke();
  if(!soldiers.naturalWidth||cam.scale<1.5)continue;
  const size=d>150&&cam.vw>550?2:1,dir=dx<0?-1:1;
  units.save();units.translate(Math.round(x),Math.round(y));units.scale(dir*size,size);
  for(const i of d>100?[-1,0,1]:[0]){
   const cycle=Math.floor(elapsed/105)+i*2+2;
   const f=still.matches?6:walking?cycle%8:Math.min(7,cycle%14);
   units.drawImage(soldiers,f*32,walking?0:32,32,32,i?-28:-12,i*11-29,32,32);
  }
  units.restore();
 }
 if(missions.size||freightActive||cargoActive)requestMarchFrame();
}
