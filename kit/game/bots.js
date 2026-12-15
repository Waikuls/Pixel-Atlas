'use strict';
// Delays are in match seconds. Skill changes planning, never starting assets or prices.
const botStyles={
 easy:{name:'Easy',think:20,build:12,rest:90,opening:['house','mine','camp','factory','lab']},
 normal:{name:'Normal',think:8,build:7,rest:32,opening:['house','camp','mine','lab','factory']},
 hard:{name:'Hard',think:4,build:4,rest:8,opening:['house','camp','mine','factory','lab']}
};
let botStyle=botStyles.normal,lastBotSecond=0;
const skillButtons=el('botSettings').querySelectorAll('button');
for(const button of skillButtons)button.onclick=()=>{
 if(capital)return;
 botStyle=botStyles[button.dataset.skill];
 for(const other of skillButtons)other.setAttribute('aria-pressed',String(button===other));
};
function startBot(p,index){
 const offset=1+index%botStyle.think;
 Object.assign(p,{style:botStyle,index,blocked:new Set(),power:startingTroops,civilians:balance.population,
  treasury:balance.initial,receipts:0,carry:0,deliveryGold:0,remainder:0,paidThrough:0,
  buildings:[],routes:new Set(),links:0,ships:0,shipyard:false,plan:null,order:null,training:null,
  nextTurn:offset,thinkAt:offset,expandAt:offset+(botStyle===botStyles.easy?30:10)});
}
const botCount=(p,id)=>p.buildings.filter(b=>b.id===id).length;
const botRate=p=>balance.rate(p.civilians,p.links,0);
function payBot(p,second){
 if(second<=p.paidThrough)return;
 [p.treasury,p.remainder]=balance.credit(p.treasury,p.remainder,botRate(p),second-p.paidThrough);
 p.paidThrough=second;
}
function refreshBotBuildings(p){
 p.links=0;
 p.buildings.forEach((a,i)=>{
  for(let j=0;j<i;j++){
   const b=p.buildings[j];
   if(Math.hypot(a.x-b.x,a.y-b.y)<=infrastructure.radius)p.links++;
  }
 });
 infrastructure.refreshDepot(p);
}
function loseBuildings(p,items){
 for(const b of items){
  if(b.id==='house')p.civilians=Math.max(0,p.civilians-b.level*250);
  if(b.id==='shipyard')p.ships=Math.max(0,p.ships-1);
 }
 if(!botCount(p,'lab'))p.researchEnd=null;
 refreshBotBuildings(p);
}
function botGoal(p){
 const has=id=>p.buildings.some(b=>b.id===id);
 const coastal=[...p.provinces].some(id=>regions[id].port);
 // An isolated start needs a working port before it can expand.
 const island=coastal&&![...p.provinces].some(id=>regions[id].adj.some(a=>!p.provinces.has(a)));
 const order=island?['house','lab','shipyard',...p.style.opening]:p.style.opening;
 const options=[...order,'shipyard','airport'].filter(id=>!p.blocked.has(id)&&
  (id!=='shipyard'||coastal&&(p.shipyard||has('lab'))));
 let id=options.find(id=>!has(id));
 const upgrade=p.buildings.find(b=>b.level===1&&(b.id==='house'||b.id==='camp'));
 if(upgrade&&p.style!==botStyles.easy&&(!id||p.buildings.length>=3)){
  return {id:upgrade.id,upgrade,price:balance.upgrade(1,botCount(p,upgrade.id))};
 }
 if(!id){
  const more=options.filter(id=>!cargo.minimum[id]&&id!=='lab');
  id=more[(p.buildings.length+p.index)%more.length];
 }
 if(!id){
  // Small islands can still invest in an existing building.
  const home=p.buildings.find(b=>b.id==='house');
  if(!home)return null;
  return {id:home.id,upgrade:home,price:balance.upgrade(home.level,botCount(p,home.id))};
 }
 if(id==='shipyard'&&!p.shipyard)return {id:'research',price:balance.research.shipyard[0]};
 return {id,price:balance.price(id,botCount(p,id))};
}
function botLot(p,id){
 // Reserve land only when the placement is complete. All owners use findLot.
 const zones=[...p.provinces].map(i=>regions[i]).filter(r=>id!=='shipyard'||r.port);
 const count=r=>p.buildings.filter(b=>b.region===r.id).length;
 if(p.style===botStyles.easy)zones.sort((a,b)=>count(a)-count(b));
 else if(p.style===botStyles.hard)zones.sort((a,b)=>count(b)-count(a)||b.size-a.size);
 for(const r of zones){
  const anchor=p.buildings.find(b=>b.region===r.id);
  const plan=findLot(r,id,null,anchor,36);
  if(plan)return {id,region:r.id,...plan.point,level:1};
 }
}
function planBotBuilding(p,now){
 if(p.plan||p.researchEnd)return;
 const goal=botGoal(p);
 if(!goal||p.treasury<goal.price)return;
 if(goal.id==='research'){
  p.treasury-=goal.price;p.researchEnd=now+3;return;
 }
 if(goal.upgrade){
  p.treasury-=goal.price;goal.upgrade.level++;
  if(goal.id==='house')p.civilians+=250;
  return true;
 }
 const lot=botLot(p,goal.id);
 if(!lot){p.blocked.add(goal.id);return}
 p.plan={...lot,start:now,end:now+p.style.build};
 return true;
}
function finishBotBuilding(p,now){
 const b=p.plan;
 if(!b||b.end>now)return;
 p.plan=null;
 const price=balance.price(b.id,botCount(p,b.id));
 if(!p.provinces.has(b.region)||price>p.treasury||lotError(regions[b.region],b,b.id))return;
 p.treasury-=price;
 p.buildings.push(b);builtLots.add(b);
 if(b.id==='house')p.civilians+=250;
 if(b.id==='shipyard')p.ships++;
 refreshBotBuildings(p);
 return b;
}
function botTarget(p,occupied){
 const free=id=>id!==flight?.to.id&&!occupied.has(id)&&!missions.has(id);
 let best;
 for(const from of p.provinces)for(const id of regions[from].adj){
  if(!free(id))continue;
  const r=regions[id];
  if(p.style!==botStyles.hard)return {from,to:r,sea:false};
  // Prioritise shorter, connected moves, and secure a coast early.
  const score=Math.log2(1+r.km/5000)-r.adj.length*.15-(r.port&&!p.ships?1:0);
  if(!best||score<best.score)best={from,to:r,sea:false,score};
 }
 if(best||!p.ships)return best;
 const port=p.buildings.find(b=>b.id==='shipyard');
 if(!port)return;
 const from=port.region;
 for(const to of all){
  if(!to.port||!free(to.id))continue;
  const score=distance(regions[from],to);
  if(!best||score<best.score)best={from,to,sea:true,score};
 }
 return best;
}
function botTurn(p,now,occupied){
 if(!p.training&&p.power<captureCost*2&&botCount(p,'camp')){
  const count=Math.min(reinforcements,p.civilians);
  if(count){p.civilians-=count;p.training={count,end:now+4}}
 }
 if(p.order||p.power<captureCost||now<p.expandAt)return;
 const move=botTarget(p,occupied);
 if(!move){p.expandAt=now+30;return}
 const timing=travelTime(move.to,p.provinces.size,100,move.sea?5000:0);
 p.power-=captureCost;
 if(move.sea)p.ships--;
 p.order={...move,end:now+Math.ceil(timing.duration/1000)};
 occupied.add(move.to.id);
}
function advanceRivals(elapsedMs,goal){
 if(!capital||!Number.isFinite(elapsedMs)||owned.size>=goal)return false;
 const until=Math.floor(elapsedMs/1000),occupied=new Set(owned);
 let changed=false;
 for(const p of rivals){
  for(const id of p.provinces)occupied.add(id);
  if(p.order)occupied.add(p.order.to.id);
  if(p.plan)changed=true;
 }
 // Process only scheduled events, in the same order for normal and skipped frames.
 while(true){
  let p;
  for(const bot of rivals)if(bot.nextTurn<=until&&(!p||bot.nextTurn<p.nextTurn))p=bot;
  if(!p)break;
  const now=p.nextTurn;
  // Close the old ledger before changing a trade link or a destination.
  // This also lets a bot spend an incoming payment on its next decision.
  if(p.plan?.end<=now||p.routes.size||cargo.services.size)creditIncome(started+now*1000);
  payBot(p,now);
  if(p.training?.end<=now){p.power+=p.training.count;p.training=null}
  if(p.researchEnd&&p.researchEnd<=now){p.shipyard=true;p.researchEnd=null}
  if(p.order?.end<=now){
   const {from,to,sea}=p.order;
   if(sea&&botCount(p,'shipyard'))p.ships++;
   if(to!==flight?.to&&p.provinces.has(from)&&!owned.has(to.id)&&!missions.has(to.id)&&!rivalAt(to)){
    fallout.delete(to.id);p.provinces.add(to.id);p.civilians+=500;p.blocked.clear();
   }
   p.order=null;p.expandAt=now+p.style.rest;changed=true;
  }
  const b=finishBotBuilding(p,now);
  if(b&&cargo.minimum[b.id]&&cargo.services.size)cargo.sync();
  if(b&&placement){
   placement.center=findLot(placement.origin,placement.id,placement.moving);
   if(!placement.pin)el('placeCenter').disabled=!placement.center;
  }
  if(now>=p.thinkAt){
   if(planBotBuilding(p,now))changed=true;
   botTurn(p,now,occupied);
   p.thinkAt=now+p.style.think;
  }
  if(b)changed=true;
  p.nextTurn=Math.min(p.thinkAt,p.order?.end??Infinity,p.plan?.end??Infinity,p.training?.end??Infinity,p.researchEnd??Infinity);
  if(p.provinces.size>=goal)break;
 }
 for(const p of rivals)payBot(p,until);
 return changed;
}
