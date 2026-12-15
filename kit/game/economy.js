'use strict';
let policy=pmSkills.arin;
const mineCycle=()=>policy.cycle||5;
const houseGrowth=()=>250+(policy.housing||0),houseApproval=()=>10+(policy.approval||0);
const capitalPopulation=5000,provincePopulation=500;
let civilians=0,treasury=0,approval=80,training,incomeClock,lastIncome;
const formatCount=n=>n.toLocaleString('en-US');
const minerals={amber:'Amber',sapphire:'Sapphire',ruby:'Ruby'};
const oreKeys=Object.keys(minerals);
const emptyOre={amber:0,sapphire:0,ruby:0};
const supplies={food:120,fuel:60,...emptyOre},inventory={...supplies},mineWork={...emptyOre};
const oreOf=r=>countries.get(r.cc).ore;
function rollDeposits(){
 const bag=[];
 for(const country of countries.values()){
  if(!bag.length)bag.push(...oreKeys);
  country.ore=bag.splice(Math.floor(Math.random()*bag.length),1)[0];
 }
}
const protesting=()=>approval<40;
function changeApproval(delta){
 const before=protesting();
 approval=Math.max(0,Math.min(100,approval+delta));
 if(before!==protesting())publish(protesting()?'Protest':'Economy',capital.country+
  (protesting()?' faces protests. Income paused. Build houses to restore approval.':' ends protests and resumes earning income.'));
}
function industry(){
 const levels={factory:0,...emptyOre};
 for(const [id,items] of sites)for(const b of items){
  if(b.id==='factory')levels.factory+=b.level;
  if(b.id==='mine')levels[oreOf(regions[id])]+=b.level;
 }
 return levels;
}
function addHousing(){civilians+=houseGrowth();changeApproval(houseApproval())}
const taxIncome=()=>Math.floor(civilians*(policy.tax||1)/100);
const factoryIncome=levels=>(15+(policy.factory||0))*levels.factory;
const income=(levels=industry())=>protesting()?0:taxIncome()+factoryIncome(levels);
const economyPanel=el('economyPanel');
el('openEconomy').onclick=()=>{
 text('approvalRule','Declaring war −20 points · Training '+(skill.approvalStep||50)+' civilians −1');
 text('pmPolicy',policy.name+' · '+policy.title);
 text('pmEffect',policy.text);
 text('housing','Build or upgrade a house +'+houseApproval());
 text('mineRate','(+ production every '+mineCycle()+'s)');
 hideLists();economyPanel.showModal();updateEconomy();
};
el('closeEconomy').onclick=()=>economyPanel.close();
el('housing').onclick=()=>{economyPanel.close();openBuildings();selectDesign('house')};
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
 const levels=industry(),rate=income(levels);
 text('income','+'+formatCount(rate)+'/s');
 text('approval',(protesting()?'Protest':'Approval')+' '+approval+'%');
 el('economy').classList.toggle('protest',protesting());
 el('approvalBar').value=approval;
 if(economyPanel.open){
  text('publicMood',(protesting()?'Protesting':'Approval')+' · '+approval+'%');
  text('revenue',protesting()?'Income paused':'+'+formatCount(rate)+' / sec');
  text('tax',protesting()?'0':'+'+formatCount(taxIncome()));
  text('output',protesting()?'0':'+'+formatCount(factoryIncome(levels)));
  for(const key of oreKeys)text(key,formatCount(inventory[key])+' (+'+levels[key]+')');
 }
 el('trainees').hidden=!training;
 const plant=tech.nuclear&&bestPlant(),left=plant&&remainingCD(plant);
 el('strikeClock').hidden=!left;
 if(left)text('strikeClock','Nuclear CD · '+left+'s');
 if(training)text('trainees','Train '+training.count+' people · '+Math.ceil((training.end-performance.now())/1000)+' s');
}
let reliefSeconds=0;
function collectIncome(ticks){
 const levels=industry();
 // Emergency recovery only runs while a protest blocks even the cheapest housing.
 let paid=ticks;
 if(protesting()&&treasury<prices.house){
  const wait=Math.min(ticks,3*(40-approval)-reliefSeconds);
  reliefSeconds+=wait;paid-=wait;
  changeApproval(Math.floor(reliefSeconds/3));reliefSeconds%=3;
 }
 treasury+=paid*income(levels);
 for(const key of oreKeys){
  const work=mineWork[key]+ticks*levels[key];
  inventory[key]+=Math.floor(work/mineCycle());
  mineWork[key]=work%mineCycle();
 }
}
function settleIncome(){
 const now=performance.now(),ticks=Math.floor((now-lastIncome)/1000);
 if(ticks>0){
  lastIncome+=ticks*1000;
  collectIncome(ticks);
  diplomacy.updateStock();
  if(el('nationalStats').closest('dialog[open]'))showStrike(regions[el('nationalStats').dataset.region]);
  accrueResearch(now);
  if(workshop.open)showPrice();
  if(isPlacing()||fieldsCharging)render();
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
  civilians=capitalPopulation;treasury=1500+(policy.funds||0);
 }else{
  settleIncome();civilians+=provincePopulation+(policy.growth||0);
 }
}
function clearEconomy(){
 clearInterval(incomeClock);training=null;civilians=treasury=0;
 reliefSeconds=0;approval=80;Object.assign(inventory,supplies);Object.assign(mineWork,emptyOre);
 economyPanel.close();rollDeposits();
}
const batch=el('batch');
const approvalCost=n=>Math.ceil(n/(skill.approvalStep||50));
const trainingCost=n=>2*n;
const batchLimit=()=>Math.max(0,Math.min(skill.batch||reinforcements,civilians-100,troopLimit()-troops));
function showTraining(visible){
 el('trainControls').hidden=!visible;
 if(!visible)return;
 const max=batchLimit();
 batch.max=max;batch.value=max;
 batch.disabled=!!training||max<1;
 updateBatch();
}
function updateBatch(){
 const n=batch.valueAsNumber;
 const valid=Number.isSafeInteger(n)&&n>0&&n<=batchLimit(),price=trainingCost(n);
 text('siteStatus','Troops '+formatCount(troops)+' / '+formatCount(troopLimit())+' · Approval '+approval+'%'+(valid?' → '+Math.max(0,approval-approvalCost(n))+'%':''));
 text('placeRecruit',training?'Training '+training.count+' people':civilians<=100?'Keep 100 civilians':troops>=troopLimit()?'Barracks full':!valid?'Enter 1 to '+batch.max+' people':treasury<price?'Need '+formatCount(price-treasury)+' more':'Train '+n+' · '+(skill.seconds||4)+' s · Cost '+formatCount(price));
 el('placeRecruit').disabled=!!training||!valid||treasury<price;
}
batch.oninput=updateBatch;
el('placeRecruit').onclick=()=>{
 if(!workshop.open||kind!=='camp'||!owned.has(site?.id)||!sites.get(site.id)?.some(b=>b.id==='camp'))return;
 settleIncome();updateBatch();if(el('placeRecruit').disabled)return;
 const count=batch.valueAsNumber;
 treasury-=trainingCost(count);
 civilians-=count;
 changeApproval(-approvalCost(count));
 training={count,end:performance.now()+1000*(skill.seconds||4)};
 workshop.close();update();
 notice('Send '+count+' civilians to train.');
};
