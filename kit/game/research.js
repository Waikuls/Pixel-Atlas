'use strict';
const tech={gun:0,armor:0,tank:0,nuclear:0,shipyard:0,equipped:0,tanks:0,stockpile:0,ships:0};
const projects={
 gun:['ปืนทหาร',()=> 'เพิ่มพลังโจมตี '+(10+(skill.gun||0))+' ต่อขั้น · ยึดพื้นที่เร็วขึ้น','lab',4],
 armor:['เกราะทหาร','ทหารกลับมา 40 นายเมื่อยึดสำเร็จ','camp',1,'equipped','สร้างเกราะ'],
 tank:['รถถัง',()=> 'เพิ่มพลังโจมตี '+(25+(skill.tank||0))+' · ใช้ 1 คันต่อการยึด','factory',1,'tanks','สร้างรถถัง'],
 shipyard:['อู่ต่อเรือ','ขนทหารข้ามทะเลระหว่างเขตชายฝั่ง','shipyard',1,'ships','สร้างเรือ'],
 nuclear:['นิวเคลียร์','ปลดล็อกการผลิตเพื่อเก็บในคลัง','nuclear',1,'stockpile','สร้างนิวเคลียร์']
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
function showProjects(){
 text('power','พลังโจมตี '+attackPower());
 text('fleet','เรือพร้อมใช้ '+tech.ships);
 for(const b of lab.querySelectorAll('[data-project]')){
  const id=b.dataset.project;
  const [,description,building,max,stock,produce]=projects[id],done=tech[id]===max;
  b.parentElement.querySelector('p').textContent=typeof description==='function'?description():description;
  const complete=done&&(!stock||id==='armor'&&tech.equipped);
  const needs=done&&stock&&!hasBuilding(building);
  const desc=b.parentElement.querySelector('small');
  desc.textContent=id==='gun'?'ขั้น '+tech.gun+' / 4':!done?'ยังไม่วิจัย':
   id==='armor'&&tech.equipped?'สวมเกราะแล้ว':!needs?'ปลดล็อกแล้ว · '+(id==='shipyard'?'เรือพร้อมใช้ ':'ในคลัง ')+tech[stock]:'ต้องมี'+structures[building][0];
  desc.classList.toggle('unlocked',!!tech[id]);
  b.textContent=complete?'เสร็จแล้ว':needs?'สร้าง'+structures[building][0]:done?produce:id==='gun'?'วิจัยขั้น '+(tech.gun+1):'วิจัย';
  b.classList.toggle('gold',!done);
  b.disabled=!!complete||!!project;
 }
 if(!project)text('labStatus','เลือกวิจัยหรือผลิตได้ทีละรายการ · ปิดหน้าต่างระหว่างรอได้');
 el('labProgress').hidden=!project;
}
function startProject(id){
 if(!lab.open||project||!hasBuilding('lab'))return;
 const [name,,building,max,stock,produce]=projects[id],make=tech[id]===max;
 if(make&&(!stock||id==='armor'&&tech.equipped))return;
 if(make&&!hasBuilding(building)){
  lab.close();openBuildings();selectDesign(building);return;
 }
 const duration=make?2000:3000+(id==='gun'?tech.gun*1000:0);
 const label=make?produce:'วิจัย'+name+(id==='gun'?' ขั้น '+(tech.gun+1):'');
 const start=performance.now();
 project={timer:setInterval(tick,100)};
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
