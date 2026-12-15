'use strict';
let civilians=0,treasury=0,approval=80,training,incomeClock,lastIncome;
const formatCount=n=>n.toLocaleString('en-US');
const minerals={amber:'อำพัน',sapphire:'ไพลิน',ruby:'ทับทิม'};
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
 if(before!==protesting())publish(protesting()?'ประท้วง':'เศรษฐกิจ',capital.country+
  (protesting()?' เกิดการประท้วง รายได้หยุดชั่วคราว · สร้างบ้านเพื่อเพิ่มความพอใจ':' ยุติการประท้วงแล้ว รายได้กลับมาเป็นปกติ'));
}
function industry(){
 const levels={factory:0,...emptyOre};
 for(const [id,items] of sites)for(const b of items){
  if(b.id==='factory')levels.factory+=b.level;
  if(b.id==='mine')levels[oreOf(regions[id])]+=b.level;
 }
 return levels;
}
const income=(levels=industry())=>protesting()?0:Math.floor(civilians/100)+25*levels.factory;
const economyPanel=el('economyPanel');
el('openEconomy').onclick=()=>{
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
 text('income','+'+formatCount(rate)+'/วิ');
 text('approval',(protesting()?'ประท้วง':'พอใจ')+' '+approval+'%');
 el('economy').classList.toggle('protest',protesting());
 el('approvalBar').value=approval;
 if(economyPanel.open){
  text('publicMood',(protesting()?'กำลังประท้วง':'ความพอใจรัฐบาล')+' · '+approval+'%');
  text('revenue',protesting()?'หยุดรับรายได้':'+'+formatCount(rate)+' / วินาที');
  text('tax',protesting()?'0':'+'+formatCount(Math.floor(civilians/100)));
  text('output',protesting()?'0':'+'+formatCount(25*levels.factory));
  for(const key of oreKeys)text(key,formatCount(inventory[key])+' (+'+levels[key]+')');
 }
 el('trainees').hidden=!training;
 if(training)text('trainees','ฝึก '+training.count+' คน · '+Math.ceil((training.end-performance.now())/1000)+' วิ');
}
function settleIncome(){
 const now=performance.now(),ticks=Math.floor((now-lastIncome)/1000);
 if(ticks>0){
  const levels=industry();
  treasury+=ticks*income(levels);lastIncome+=ticks*1000;
  for(const key of oreKeys){
   mineWork[key]+=ticks*levels[key];
   inventory[key]+=Math.floor(mineWork[key]/5);
   mineWork[key]%=5;
  }
  diplomacy.updateStock();
  accrueResearch(now);
  if(workshop.open)showPrice();
  if(isPlacing())render();
 }
 if(training&&now>=training.end){
  troops+=training.count;
  notice('ฝึกสำเร็จ · กำลังพลเพิ่ม '+training.count+' นาย');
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
 approval=80;Object.assign(inventory,supplies);Object.assign(mineWork,emptyOre);
 economyPanel.close();rollDeposits();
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
 text('siteStatus','กำลังพล '+formatCount(troops)+' / '+formatCount(troopLimit())+' · พอใจ '+approval+'%'+(valid?' → '+Math.max(0,approval-Math.ceil(n/50))+'%':''));
 text('placeRecruit',training?'กำลังฝึก '+training.count+' คน':!civilians?'ไม่มีพลเรือน':troops>=troopLimit()?'ค่ายเต็มแล้ว':valid?'ฝึก '+n+' คน · '+(skill.seconds||4)+' วิ':'ระบุ 1 ถึง '+batch.max+' คน');
 el('placeRecruit').disabled=!!training||!valid;
}
batch.oninput=updateBatch;
el('placeRecruit').onclick=()=>{
 if(!workshop.open||kind!=='camp'||!owned.has(site?.id)||!sites.get(site.id)?.some(b=>b.id==='camp'))return;
 updateBatch();if(el('placeRecruit').disabled)return;
 settleIncome();
 const count=batch.valueAsNumber;
 civilians-=count;
 changeApproval(-Math.ceil(count/50));
 training={count,end:performance.now()+1000*(skill.seconds||4)};
 workshop.close();update();
 notice('ส่งพลเรือน '+count+' คนเข้าค่ายฝึก');
};
