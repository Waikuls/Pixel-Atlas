'use strict';
let civilians=0,treasury=0,training,incomeClock,lastIncome;
const formatCount=n=>n.toLocaleString('en-US');
let remainder=0;
const income=()=>balance.rate(civilians,infrastructure.links(),infrastructure.freight());
const ledger=el('ledger');
el('ledgerButton').onclick=()=>{showLedger();ledger.showModal()};
el('closeLedger').onclick=()=>ledger.close();
// Match the one-second treasury ticks, including the fractional credit carried forward.
function savingsTime(cost){
 const seconds=Math.max(0,Math.ceil(((cost-treasury)*6000-remainder)/Math.round(income()*100)));
 return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
}
function showLedger(){
 const links=infrastructure.links(),extra=infrastructure.bonus();
 text('cashTotal',formatCount(treasury));
 text('deliveryCount',formatCount(cargo.delivered)+' completed');
 text('deliveryTotal','+'+formatCount(cargo.earned)+' gold');
 text('taxLabel',formatCount(civilians)+' civilians');
 text('taxValue','+'+balance.taxes(civilians));
 text('linkLabel','Infrastructure · '+links+(links===1?' link':' links'));
 text('linkValue','+'+formatCount(extra));
 const routes=infrastructure.routes();
 text('freightLabel','International freight · '+routes+(routes===1?' route':' routes'));
 text('freightValue','+'+formatCount(infrastructure.freight()));
 text('netValue','+'+formatCount(income()));
 text('yieldHint','Next local link +'+formatCount(balance.bonus(links+1)-extra)+'/min. Links have no limit. Gold routes pay both countries. Open Diplomacy to locate partner depots.');
}
function troopLimit(){
 let capacity=startingTroops+(skill.capacity||0);
 for(const items of sites.values())for(const b of items)if(b.id==='camp')capacity+=500*b.level;
 return capacity;
}
function updateEconomy(){
 el('economy').hidden=!capital;
 if(!capital)return;
 infrastructure.summary();
 text('population',formatCount(civilians));
 text('treasury',formatCount(treasury));
 text('income','+'+formatCount(income())+'/min');
 if(ledger.open)showLedger();
 el('trainees').hidden=!training;
 const plant=tech.nuclear&&bestPlant(),left=plant&&remainingCD(plant);
 el('strikeClock').hidden=!left;
 if(left)text('strikeClock','Nuclear CD · '+left+'s');
 if(training)text('trainees','Train '+training.count+' people · '+Math.ceil((training.end-performance.now())/1000)+' s');
}
function creditIncome(until){
 const ticks=Math.floor((until-lastIncome)/1000);
 if(ticks<=0)return;
 [treasury,remainder]=balance.credit(treasury,remainder,income(),ticks);
 cargo.advance(ticks);
 infrastructure.payPartners(ticks);
 lastIncome+=ticks*1000;
}
function settleIncome(){
 if(!capital||finished)return;
 const elapsed=Math.min(matchElapsed(),matchDuration);
 // A paused tab can resume with several completed captures. Apply those
 // changes of ownership at their deadlines before crediting the rest.
 if(missions.size)settleCaptures(started+elapsed);
 if(!finished)settleThrough(elapsed);
}
function settleThrough(elapsed){
 const second=Math.floor(elapsed/1000),now=started+elapsed,previous=lastIncome;
 let changed=false;
 if(second>lastBotSecond){
  lastBotSecond=second;
  changed=advanceRivals(elapsed,goal);
 }
 creditIncome(started+elapsed);
 const ticks=lastIncome!==previous;
 if(ticks){
  if(lab.open&&!project)showProjects();
  if(workshop.open)showPrice();
  if(el('nationalStats').closest('dialog[open]'))showStrike(regions[el('nationalStats').dataset.region]);
  if(isPlacing()||fieldsCharging)render();
 }
 if(training&&now>=training.end){
  troops+=training.count;
  notice('Training complete · Gained '+training.count+' troops');
  training=null;
  if(workshop.open&&kind==='camp')selectDesign(kind);
  update();
 }else if(ticks||training||changed)updateEconomy();
 if(changed){if(selected)update();else render()}
}
function settleProvince(){
 if(owned.size===1){
  lastIncome=started;incomeClock=setInterval(settleIncome,250);
  civilians=balance.population;treasury=balance.initial;remainder=0;
 }else{
  civilians+=500;
 }
}
function clearEconomy(){
 cargo.reset();infrastructure.clear();ledger.close();remainder=0;
 clearInterval(incomeClock);training=null;civilians=treasury=0;
}
const batch=el('batch');
function showTraining(visible){
 el('trainControls').hidden=!visible;
 if(!visible)return;
 updateBatch(true);
}
function updateBatch(reset=false){
 const max=Math.min(skill.batch||reinforcements,civilians,troopLimit()-troops);
 batch.max=max;
 if(reset)batch.value=Math.max(0,max);
 batch.disabled=!!training||max<1;
 const n=batch.valueAsNumber;
 const valid=Number.isSafeInteger(n)&&n>0&&n<=max;
 text('siteStatus','Troops '+formatCount(troops)+' / '+formatCount(troopLimit())+' · Civilians '+formatCount(civilians));
 text('placeRecruit',training?'Training '+training.count+' people':!civilians?'No civilians':troops>=troopLimit()?'Barracks full':valid?'Train '+n+' people · '+(skill.seconds||4)+' s':'Enter 1 to '+batch.max+' people');
 el('placeRecruit').disabled=!!training||!valid;
}
batch.oninput=()=>updateBatch();
el('placeRecruit').onclick=()=>{
 if(!workshop.open||kind!=='camp'||!owned.has(site?.id)||!sites.get(site.id)?.some(b=>b.id==='camp'))return;
 updateBatch();if(el('placeRecruit').disabled)return;
 settleIncome();
 const count=batch.valueAsNumber;
 civilians-=count;
 training={count,end:performance.now()+1000*(skill.seconds||4)};
 workshop.close();update();
 notice('Send '+count+' civilians to train.');
};
