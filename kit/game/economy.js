'use strict';
let civilians=0,treasury=0,training,incomeClock,lastIncome;
const formatCount=n=>n.toLocaleString('en-US');
const income=()=>Math.floor(civilians/100);
function troopLimit(){
 let capacity=startingTroops+(skill.capacity||0);
 for(const items of sites.values())for(const b of items)if(b.id==='camp')capacity+=500*b.level;
 return capacity;
}
function updateEconomy(){
 el('economy').hidden=!capital;
 if(!capital)return;
 text('population',formatCount(civilians));
 text('treasury',formatCount(treasury));
 text('income','+'+formatCount(income())+'/s');
 el('trainees').hidden=!training;
 if(training)text('trainees','Train '+training.count+' people · '+Math.ceil((training.end-performance.now())/1000)+' s');
}
function settleIncome(){
 const now=performance.now(),ticks=Math.floor((now-lastIncome)/1000);
 if(ticks>0){
  treasury+=ticks*income();lastIncome+=ticks*1000;
  if(workshop.open)showPrice();
  if(isPlacing())render();
 }
 if(training&&now>=training.end){
  troops+=training.count;
  notice('Training complete · Gained '+training.count+' troops');
  training=null;
  if(workshop.open&&kind==='camp')selectDesign(kind);
  update();
 }else if(ticks||training)updateEconomy();
}
function settleProvince(){
 if(owned.size===1){
  lastIncome=performance.now();incomeClock=setInterval(settleIncome,250);
  civilians=5000;treasury=1000;
 }else{
  settleIncome();civilians+=500;
 }
}
function clearEconomy(){
 clearInterval(incomeClock);training=null;civilians=treasury=0;
}
const batch=el('batch');
function showTraining(visible){
 el('trainControls').hidden=!visible;
 if(!visible)return;
 const max=Math.min(skill.batch||reinforcements,civilians,troopLimit()-troops);
 batch.max=max;batch.value=Math.max(0,max);
 batch.disabled=!!training||max<1;
 updateBatch();
}
function updateBatch(){
 const n=batch.valueAsNumber;
 const valid=Number.isSafeInteger(n)&&n>0&&n<=Math.min(skill.batch||reinforcements,civilians,troopLimit()-troops);
 text('siteStatus','Troops '+formatCount(troops)+' / '+formatCount(troopLimit())+' · Civilians '+formatCount(civilians));
 text('placeRecruit',training?'Training '+training.count+' people':!civilians?'No civilians':troops>=troopLimit()?'Barracks full':valid?'Train '+n+' people · '+(skill.seconds||4)+' s':'Enter 1 to '+batch.max+' people');
 el('placeRecruit').disabled=!!training||!valid;
}
batch.oninput=updateBatch;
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
