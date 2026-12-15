'use strict';
const tech={gun:0,armor:0,tank:0,nuclear:0,shipyard:0,equipped:0,tanks:0,stockpile:0,ships:0};
const projects={
 gun:['Infantry',()=> 'Power '+(10+(skill.gun||0))+' per level · Faster captures','lab',4],
 armor:['Armor','Save up to 40 troops per capture','camp',1,'equipped','Produce armor'],
 tank:['Tank',()=> 'Power '+(25+(skill.tank||0))+' · Cost 1 per capture','factory',1,'tanks','Produce tank'],
 shipyard:['Shipyard','Transport troops between coastal provinces.','shipyard',1,'ships','Build ship'],
 nuclear:['Nuclear','Produce a unit, then open Details or Diplomacy. Each strike costs 6,000.','nuclear',1,'stockpile','Produce nuclear unit']
};
const lab=el('researchPanel');
let project;
function hasBuilding(id){
 for(const [region,items] of sites)if(owned.has(region)&&items.some(b=>b.id===id))return true;
 return false;
}
function attackPower(sea=false){
 return 100+(skill.power||0)+tech.gun*(10+(skill.gun||0))+(tech.tanks?25+(skill.tank||0):0)+(sea?skill.sea||0:0);
}
function resetResearch(){
 clearInterval(project?.timer);project=null;
 for(const key in tech)tech[key]=0;
 lab.close();
}
function openResearch(){
 if(!hasBuilding('lab')||isPlacing())return;
 workshop.close();hideLists();el('tip').hidden=true;
 showProjects();lab.showModal();
}
el('research').onclick=el('labAccess').onclick=openResearch;
el('closeLab').onclick=()=>lab.close();
for(const [id,[name,,building]] of Object.entries(projects)){
 const row=document.createElement('section');
 row.innerHTML='<img alt=""><div><h3></h3><p></p><small></small></div><button></button>';
 row.querySelector('img').src=id==='gun'?iconBank.trooper:structures[building][3];
 row.querySelector('h3').textContent=name;
 row.lastChild.dataset.project=id;
 row.lastChild.onclick=()=>startProject(id);
 el('projects').append(row);
}
function projectCost(id){
  return balance.research[id][tech[id]]??balance.produce[id];
}
function showProjects(){
 text('labCash','Treasury '+formatCount(treasury));
 text('power','Power '+attackPower());
 text('fleet','Ships ready '+tech.ships);
 for(const b of lab.querySelectorAll('[data-project]')){
  const id=b.dataset.project;
  const [,description,building,max,stock,produce]=projects[id],done=tech[id]===max;
  b.parentElement.querySelector('p').textContent=typeof description==='function'?description():description;
  const complete=done&&(!stock||id==='armor'&&tech.equipped);
  const needs=done&&stock&&!hasBuilding(building);
  const desc=b.parentElement.querySelector('small');
  desc.textContent=id==='gun'?'Level '+tech.gun+' / 4':!done?'Not researched':
   id==='armor'&&tech.equipped?'Equipped':!needs?'Unlocked · '+(id==='shipyard'?'Ships ready ':'In stock ')+tech[stock]:'Requires '+structures[building][0];
  desc.classList.toggle('unlocked',!!tech[id]);
  b.textContent=complete?'Complete':needs?'Build '+structures[building][0]:done?produce:id==='gun'?'Research level '+(tech.gun+1):'Research';
  b.classList.toggle('gold',!done);
  const cost=projectCost(id);
  if(!complete&&!needs)desc.textContent+=' · Cost '+formatCount(cost);
  b.disabled=!!complete||!!project||(!needs&&cost>treasury);
 }
 if(!project)text('labStatus','Run one project at a time. · You can close this window while waiting.');
 el('labProgress').hidden=!project;
}
function startProject(id){
 if(!lab.open||project||!hasBuilding('lab'))return;
 const [name,,building,max,stock,produce]=projects[id],make=tech[id]===max;
 if(make&&(!stock||id==='armor'&&tech.equipped))return;
 if(make&&!hasBuilding(building)){
  lab.close();openBuildings();selectDesign(building);return;
 }
 settleIncome();
 const cost=projectCost(id);
 if(treasury<cost)return;
 treasury-=cost;updateEconomy();
 const duration=make?2000:3000+(id==='gun'?tech.gun*1000:0);
 const label=make?produce:'Research '+name+(id==='gun'?' Level '+(tech.gun+1):'');
 const start=performance.now();
 project={timer:setInterval(tick,100)};
 showProjects();tick();
 function tick(){
  const elapsed=performance.now()-start;
  el('labProgress').value=Math.min(1,elapsed/duration);
  text('labStatus',label+' · Remaining '+Math.ceil((duration-elapsed)/1000)+' s');
  if(elapsed<duration)return;
  clearInterval(project.timer);project=null;
  tech[make?stock:id]++;
  if(workshop.open&&kind==='shipyard')selectDesign(kind);
  showProjects();update();
  if(lab.open)text('labStatus',label+' complete');
  else notice(label+' complete');
 }
}
