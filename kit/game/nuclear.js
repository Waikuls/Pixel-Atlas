'use strict';
const fallout=new Set(),strikePrice=6000;
const cooldowns={nuclear:[60,50,42,35,30],sam:[75,60,50,40,32]};
const fieldRadius=level=>Math.min(5,3+.5*(level-1));
let lastLaunch=-Infinity,fieldsCharging=false,flight,burst;
function clearStrikes(){
 fallout.clear();flight=burst=null;lastLaunch=-Infinity;fieldsCharging=false;
}
function bestPlant(){
 let plant;
 for(const items of sites.values())for(const b of items)
  if(b.id==='nuclear'&&(!plant||b.level>plant.level))plant=b;
 return plant;
}
function remainingCD(b,now=performance.now()){
 const used=b.id==='sam'?b.usedAt??-Infinity:lastLaunch;
 return Math.max(0,Math.ceil(cooldowns[b.id][b.level-1]-(now-used)/1000));
}
function cooldownStatus(b){
 const {id,level}=b,cd=cooldowns[id],next=level<cd.length;
 const left=remainingCD(id==='sam'?b:bestPlant()||b);
 const radius=id==='sam'?'Radius '+fieldRadius(level)+(next?' → '+fieldRadius(level+1):'')+' tiles · ':'';
 return radius+'CD '+cd[level-1]+'s'+(next?' → '+cd[level]+'s':'')+'\n'+
   (id==='sam'?'SAM':'National')+' · '+(left?'Ready in '+left+'s':'Ready');
}
function strikeBlock(r){
 if(finished)return 'Match ended';
 const plant=bestPlant();
 if(!capital||!tech.nuclear||!plant)return 'Research and build a nuclear plant first';
 if(r===capital)return 'Your capital is protected';
 if(rivalAt(r)?.ally)return 'Allied province protected';
 if(missions.has(r.id))return 'Capture in progress';
 if(fallout.has(r.id))return 'Already cleared · Capture to restore';
 if(flight)return 'Strike in progress';
 const left=remainingCD(plant);
 if(left)return 'Nuclear cooldown · '+left+'s';
 if(!tech.stockpile)return 'Produce a nuclear unit in Research';
 if(treasury<strikePrice)return 'Need '+formatCount(strikePrice-treasury)+' more';
}
function showStrike(r){
 const button=el('strike');
 button.hidden=!tech.nuclear||!hasBuilding('nuclear');
 if(button.hidden)return;
 const reason=strikeBlock(r);
 button.disabled=!!reason;
 button.textContent=reason||'Nuclear strike · '+formatCount(strikePrice)+' · Stock '+tech.stockpile;
}
el('strike').onclick=()=>{
 const r=regions[el('nationalStats').dataset.region];
 if(!r||strikeBlock(r))return;
 text('heading','Strike '+r.n+'?');
 text('explanation','Spend '+formatCount(strikePrice)+' and 1 nuclear unit. A hit clears ownership and buildings. If a SAM intercepts, the province stays intact. No refund.\nNational cooldown · '+cooldowns.nuclear[bestPlant().level-1]+'s');
 el('yes').previousElementSibling.hidden=false;
 text('yes','Confirm');
 el('yes').onclick=()=>{
  dialog.close();
  if(matchElapsed()>=matchDuration){tickMatch();return}
  if(strikeBlock(r))return;
  settleIncome();
  treasury-=strikePrice;tech.stockpile--;
  el('nationalStats').closest('dialog').close();
  lastLaunch=performance.now();
  startFlight(bestPlant(),r);
 };
 dialog.showModal();
};
function clearProvince(r){
 settleIncome();
 removeRival(r);
 if(owned.delete(r.id)){
  const lost=sites.get(r.id)||[];
  for(const b of lost){builtLots.delete(b);infrastructure.disconnect(b)}
  sites.delete(r.id);garrisons.delete(r.id);
  if(lost.some(b=>cargo.minimum[b.id]))cargo.sync();
  if(![...sites.values()].some(items=>items.some(b=>b.id==='camp'&&maxLevel(b))))skill={};
  civilians=Math.max(0,civilians-500-lost.filter(b=>b.id==='house').reduce((sum,b)=>sum+b.level*250,0));
  if(last===r)last=capital;
  front.clear();
  for(const id of owned)for(const adj of regions[id].adj)if(!owned.has(adj))front.add(adj);
 }
 fallout.add(r.id);
 publish('Nuclear',r.n+' · Control lost. Green provinces must be captured again.');
 notice(r.n+' is now unclaimed.');
}
function startFlight(from,to){
 const dx=to.x/4-from.x,dy=to.y/4-from.y,d=Math.hypot(dx,dy);
 const height=Math.max(8,d*.38+Math.abs(dy)*.35);
 const bend=Math.max(0,4-Math.abs(dx));
 // The sprite and the shield circles share the same map coordinates at every zoom.
 const point=t=>{
  const u=t*t*(3-2*t),arc=4*t*(1-t);
  return {x:from.x+dx*u+bend*arc,y:from.y+dy*u-height*arc};
 };
 const start=lastLaunch+400,duration=3200;
 const shields=[];
 for(const items of sites.values())for(const b of items)if(b.id==='sam')shields.push(b);
 let end=1,sam;
 const steps=Math.max(120,Math.ceil((d+height*2)*4));
 let prev=from;
 for(let i=1;i<=steps&&shields.length;i++){
  const t=i/steps,pos=point(t);
  sam=shields.find(b=>!remainingCD(b,start+t*duration)&&distance(pos,b)<=fieldRadius(b.level)&&distance(prev,b)>fieldRadius(b.level));
  if(sam){end=t;break}
  prev=pos;
 }
 const at=point(end),stop=start+end*duration;
 flight={to,point,start,duration,end,stop,sam,at};
 choose(to,false);
 const zoom=Math.min(cam.vw*.66/(Math.abs(dx)+bend+4),cam.vh*.62/(Math.abs(dy)+height+3));
 fly(from.x+(dx+bend)/2,from.y+(dy-height)/2,zoom);
 requestMarchFrame();
}
function finishFlight(){
 const {to,at,sam,stop}=flight;
 flight=null;
 burst={at,blocked:!!sam,start:stop+(sam?400:0)};
 if(sam){
  sam.usedAt=stop;
  publish('Defense','SAM intercepted · '+to.n+' is safe.');
  notice('Intercepted · '+to.n+' is safe.');
 }else clearProvince(to);
 diplomacy.refresh();
 choose(to,false);
}
