'use strict';
const tech={gun:0,armor:0,tank:0,nuclear:0,shipyard:0,equipped:0,tanks:0,stockpile:0,ships:0};
const projects={
 gun:['ปืนทหาร',()=> 'เพิ่มพลังโจมตี '+(10+(skill.gun||0))+' ต่อขั้น · ขั้น 2–4 ใช้แร่','lab',[1,3,6,10]],
 armor:['เสื้อเกราะ','สวมให้ทหารอัตโนมัติ · กลับมา 40 นายเมื่อยึดสำเร็จ','camp',[3],'equipped','ผลิตเสื้อเกราะ'],
 tank:['รถถัง',()=> 'เพิ่มพลังโจมตี '+(25+(skill.tank||0))+' · ใช้ 1 คันต่อการยึด','factory',[6],'tanks','สร้างรถถัง'],
 shipyard:['อู่ต่อเรือ','ขนทหารข้ามทะเลระหว่างเขตชายฝั่ง','shipyard',[2],'ships','สร้างเรือ'],
 nuclear:['นิวเคลียร์','ปลดล็อกการผลิตเพื่อเก็บในคลัง','nuclear',[15],'stockpile','สร้างนิวเคลียร์']
};
const lab=el('researchPanel');
const researchCost=id=>projects[id][3][tech[id]]??0;
function mineralCost(id){
 if(id==='gun')return [null,{amber:10},{sapphire:15},{ruby:20}][tech.gun]||{};
 if(id==='tank'&&tech.tank)return {amber:5,sapphire:5};
 return {};
}
let researchPoints=0,labCount=0,progress=0,measuredAt=0,project;
function updateBadge(){
 text('rpBadge',formatCount(researchPoints));
 el('research').setAttribute('aria-label','ศูนย์วิจัยและการผลิต · '+researchPoints+' แต้มวิจัย');
}
function remaining(points){
 const seconds=Math.ceil((points-progress)*60/Math.sqrt(labCount));
 return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
}
// Settle the elapsed time at the previous rate before adding a new lab.
function accrueResearch(now,added=false){
 if(!labCount&&!added)return;
 progress+=(now-measuredAt)*Math.sqrt(labCount)/60000;
 measuredAt=now;
 const earned=Math.floor(progress);
 researchPoints+=earned;progress-=earned;
 if(added)labCount++;
 if(earned||added)updateBadge();
 if(lab.open)showFunding();
}
function showFunding(){
 text('rpBalance',formatCount(researchPoints));
 text('rpSource',labCount+' แห่ง · แต้มถัดไป '+remaining(1));
 el('rpProgress').value=progress;
 for(const b of lab.querySelectorAll('[data-project]')){
  const id=b.dataset.project,cost=researchCost(id);
  const materials=Object.entries(mineralCost(id));
  const short=materials.some(([k,n])=>inventory[k]<n);
  const ore=b.parentElement.querySelector('.materials');
  ore.textContent=project?.id===id?'':materials.map(([k,n])=>minerals[k]+' '+formatCount(inventory[k])+'/'+n).join(' · ');
  ore.classList.toggle('missing',short);
  if(id==='tank'&&tech.tank)b.disabled=!!project||hasBuilding('factory')&&short;
  if(!cost)continue;
  const lack=cost-researchPoints,active=project?.id===id;
  b.disabled=!!project||lack>0||short;
  const desc=b.parentElement.querySelector('small');
  desc.textContent=active?'กำลังวิจัย · ใช้ '+cost+' แต้ม':cost+' แต้ม'+(lack>0?' · รออีก '+remaining(lack):short?' · แร่ไม่พอ':' · พร้อมวิจัย');
  desc.classList.toggle('unlocked',active||lack<=0&&!short);
 }
}
function hasBuilding(id){
 for(const [region,items] of sites)if(owned.has(region)&&items.some(b=>b.id===id))return true;
 return false;
}
function attackPower(sea=false){
 return 100+(skill.power||0)+tech.gun*(10+(skill.gun||0))+(tech.tanks?25+(skill.tank||0):0)+(sea?skill.sea||0:0);
}
function resetResearch(){
 clearInterval(project?.timer);project=null;
 researchPoints=labCount=progress=measuredAt=0;
 updateBadge();
 for(const key in tech)tech[key]=0;
 lab.close();
}
function openResearch(){
 if(!hasBuilding('lab')||isPlacing())return;
 accrueResearch(performance.now());
 workshop.close();hideLists();el('tip').hidden=true;
 showProjects();lab.showModal();
}
el('research').onclick=el('labAccess').onclick=openResearch;
el('closeLab').onclick=()=>lab.close();
art('vest',(r,p)=>{
 for(const x of [6,19]){
  p(ink,x,2,7,14,1);r('647d72',x+2,4,3,8);r('adbe8a',x+2,4,3,2);
  r('233b40',x+1,7,5,3);r('d9b570',x+2,8,3);
 }
 p(ink,4,10,24,20,3);p('385651',6,12,20,16);r('789471',8,12,16,13);r('a3b783',8,12,16,2);
 r('233c40',11,14,10,4);r('f3d783',13,15,6,2);
 for(const x of [5,13,21]){
  p(ink,x,19,7,8,1);r('526f56',x+1,20,5,6);r('92a567',x+1,20,5,2);r('dbcd88',x+3,22);
 }
});
for(const [id,[name,,building]] of Object.entries(projects)){
 const row=document.createElement('section');
 row.innerHTML='<img alt=""><div><h3></h3><p></p><small></small><span class="materials"></span></div><button></button>';
 row.querySelector('img').src=id==='gun'?iconBank.trooper:id==='armor'?iconBank.vest:structures[building][3];
 row.querySelector('h3').textContent=name;
 row.lastChild.dataset.project=id;
 row.lastChild.onclick=()=>startProject(id);
 el('projects').append(row);
}
function showProjects(){
 text('power','พลังโจมตี '+attackPower());
 text('fleet','เรือพร้อมใช้ '+tech.ships);
 for(const b of lab.querySelectorAll('[data-project]')){
  const id=b.dataset.project;
  const [,description,building,levels,stock,produce]=projects[id],done=tech[id]===levels.length;
  b.parentElement.querySelector('p').textContent=typeof description==='function'?description():description;
  const complete=done&&(!stock||id==='armor'&&tech.equipped);
  const needs=done&&stock&&!hasBuilding(building);
  const desc=b.parentElement.querySelector('small');
  if(done){
   desc.textContent=needs?'ต้องมี'+structures[building][0]:id==='gun'?'ขั้นสูงสุด 4 / 4':
    id==='armor'?(tech.equipped?'สวมเสื้อเกราะแล้ว':'พร้อมผลิตที่ค่ายทหาร'):
    'ปลดล็อกแล้ว · '+(id==='shipyard'?'เรือพร้อมใช้ ':'ในคลัง ')+tech[stock];
   desc.classList.add('unlocked');
  }
  b.textContent=complete?'เสร็จแล้ว':needs?'สร้าง'+structures[building][0]:done?produce:id==='gun'?'วิจัยขั้น '+(tech.gun+1):'วิจัย';
  b.classList.toggle('gold',!done);
  b.disabled=!!complete||!!project;
 }
 showFunding();
 if(!project)text('labStatus','สะสมแต้มได้แม้ปิดหน้าต่าง · หาแร่จากเหมืองหรือการค้า');
 el('labProgress').hidden=!project;
}
function startProject(id){
 if(!lab.open||project||!hasBuilding('lab')||!Object.hasOwn(projects,id))return;
 const [name,,building,levels,stock,produce]=projects[id],make=tech[id]===levels.length;
 if(make&&(!stock||id==='armor'&&tech.equipped))return;
 if(make&&!hasBuilding(building)){
  lab.close();openBuildings();selectDesign(building);return;
 }
 accrueResearch(performance.now());
 const cost=researchCost(id),materials=Object.entries(mineralCost(id));
 if(researchPoints<cost||materials.some(([k,n])=>inventory[k]<n))return;
 for(const [k,n] of materials)inventory[k]-=n;
 researchPoints-=cost;updateBadge();
 const duration=make?2000:3000+(id==='gun'?tech.gun*1000:0);
 const label=make?produce:'วิจัย'+name+(id==='gun'?' ขั้น '+(tech.gun+1):'');
 const start=performance.now();
 project={id,timer:setInterval(tick,100)};
 showProjects();tick();
 function tick(){
  const elapsed=performance.now()-start;
  el('labProgress').value=Math.min(1,elapsed/duration);
  text('labStatus',label+' · อีก '+Math.ceil((duration-elapsed)/1000)+' วิ');
  if(elapsed<duration)return;
  clearInterval(project.timer);project=null;
  tech[make?stock:id]++;
  if(workshop.open&&kind==='shipyard')selectDesign(kind);
  showProjects();update();
  if(lab.open)text('labStatus',label+' สำเร็จ');
  else notice(label+' สำเร็จ');
 }
}
