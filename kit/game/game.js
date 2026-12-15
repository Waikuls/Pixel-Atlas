'use strict';
const board=el('map'),search=el('search'),dialog=el('question'),terrain=new Image();
const owned=new Set(),front=new Set(),goal=Math.ceil(all.length/100);
let cam,capital,selected,last,started,toastTimer,frame,trip;
const words=new Intl.DisplayNames(['th'],{type:'region'});
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
const countries=new Map();
for(const r of all){
 r.country=/^[A-Z]{2}$/.test(r.a2)?words.of(r.a2):r.c;
 if(!countries.has(r.cc))countries.set(r.cc,{n:r.country,cc:r.cc,items:[],keys:[r.country,r.c,r.cc,r.a2].map(normalize)});
 countries.get(r.cc).items.push(r);
 r.keys=[r.n,r.en||'',r.iso||'',...r.merged].map(normalize);
}
rollDeposits();
const canTake=r=>!!r&&(!capital||!owned.has(r.id)&&!missions.has(r.id)&&!rivalAt(r)?.ally&&(front.has(r.id)||!seaBlock(r)));
const available=()=>[...front].map(id=>regions[id]).filter(canTake);
function text(id,s){el(id).textContent=s}
function notice(s){
 clearTimeout(toastTimer);text('toast',s);el('toast').hidden=false;
 toastTimer=setTimeout(()=>el('toast').hidden=true,2000);
}
function render(){
 if(frame)return;
 frame=requestAnimationFrame(now=>{
  frame=null;
  if(trip){
   const {t,x,y,s,X,Y,S}=trip;
   const u=1-Math.pow(1-limit((now-t)/350,0,1),3);
   cam.set(x+(X-x)*u,y+(Y-y)*u,s*Math.pow(S/s,u));
   if(u>=1)trip=null;else render();
  }
  paint();
 });
}
function fly(X,Y,S){
 el('tip').hidden=true;
 S=limit(S,cam.fit,cam.max);
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){trip=null;cam.set(X,Y,S)}
 else trip={t:performance.now(),x:cam.cx,y:cam.cy,s:cam.scale,X,Y,S};
 render();
}
function focusOn(r,keep=false){
 const [x,y,X,Y]=r.box;
 const scale=limit(Math.min(cam.vw*1.65/(X-x),cam.vh*1.8/(Y-y)),cam.fit*1.5,cam.max);
 fly(r.x/4,r.y/4,keep?Math.max(scale,cam.scale):scale);
}
function hideLists(){
 el('frontier').hidden=el('results').hidden=true;
 el('near').setAttribute('aria-expanded','false');
}
function update(){
 updateEconomy();
 const r=selected,info=r||last;
 const allowed=canTake(r),near=available(),player=rivalAt(r);
 el('research').hidden=!hasBuilding('lab');
 el('inspect').hidden=!player;
 if(player)text('inspect',player.war?'คู่สงคราม · '+player.name:'ดูผู้เล่น · '+player.name);
 el('players').hidden=!capital||!rivals.length;
 const sea=capital&&allowed&&!front.has(r.id);
 const cost=capital&&allowed?captureCost:0;
 const mine=r&&owned.has(r.id);
 const isolated=r&&!capital&&!r.adj.length;
 el('key').hidden=el('home').hidden=!capital;
 text('owned',owned.size);text('goal',owned.size>=goal?all.length.toLocaleString('en-US'):goal);
 el('fill').style.width=Math.min(100,100*owned.size/goal)+'%';
 text('title',info?info.n:'เลือกจังหวัดเริ่มต้น');
 el('country').hidden=el('deposit').hidden=!info;
 text('country',info?.country||'');
 text('deposit',info?minerals[oreOf(info)]:'');
 let detail='แตะจังหวัดบนแผนที่ หรือค้นหาชื่อประเทศและจังหวัด';
 if(r){
  if(!capital)detail=isolated?'ไม่มีเขตติดกันทางบก ขยายต่อทางเรือได้หากติดชายฝั่ง':'ปักธงที่นี่ หรือแตะจังหวัดอื่นเพื่อเปลี่ยนจุดเริ่มต้น';
  else if(mine)detail=r===capital?'จังหวัดเริ่มต้นของเรา':'อยู่ในเขตของเราแล้ว';
  else if(missions.has(r.id))detail='ส่งทหารแล้ว · ดูเวลาที่เหลือบนแผนที่';
  else if(player?.ally)detail=player.name+' เป็นพันธมิตรของเรา';
  else if(allowed)detail=(sea?'ทางเรือ · ':'')+r.km.toLocaleString('en-US')+' ตร.กม. · ใช้เวลา '+timeLabel(r)+' · พลังโจมตี '+attackPower(sea);
  else detail=seaBlock(r);
 }else if(last)detail=missions.size?'กำลังยึด '+missions.size+' เขต · แตะแถบเวลาเพื่อดูทหาร':tech.ships&&portOfDeparture()?'เลือกชายฝั่งปลายทางเพื่อส่งเรือ · เรือว่าง '+tech.ships+' ลำ':near.length?'ยึดได้แล้ว เลือกเขตสีเขียวมิ้นต์เพื่อขยายต่อ':'ไม่มีเขตที่ยึดต่อได้ทางบก · วิจัยอู่ต่อเรือเพื่อเดินทางข้ามทะเล';
 if(troops<cost)detail='กำลังพลไม่พอ กดปุ่มกำลังพลเพื่อเปิดค่ายทหาร';
 if(info?.merged.length&&!cost)detail=(info.merged.length>3?'รวมพื้นที่เล็กอีก '+info.merged.length+' เขต':'รวม '+info.merged.join(' · '))+'  ·  '+detail;
 text('detail',detail);
 el('cancel').hidden=!r;
 el('near').hidden=!near.length;
 text('neighborCount',(troops<captureCost?'ติดกัน ':'ยึดได้ ')+near.length+' เขต');
 const confirm=el('confirm');
 confirm.disabled=troops<cost;
 el('strength').hidden=!capital;
 el('strength').classList.toggle('low',troops<captureCost);
 text('troops',troops.toLocaleString('en-US'));
 text('keyAction',troops<captureCost?'เขตติดกัน':'ยึดได้');
 confirm.hidden=!!capital&&!allowed&&!!(near.length||missions.size||r||tech.ships);
 el('near').classList.toggle('prominent',confirm.hidden);
 confirm.innerHTML=!info?icon('search')+'ค้นหาจังหวัด':allowed?(capital?icon('send')+(sea?'ส่งเรือ · ':'ส่งทหาร ')+cost+' นาย':icon('flag')+'ปักธงที่นี่'):icon('restart')+'เริ่มใหม่';
 hideLists();render();
}
function choose(r,locate=true){
 selected=r;
 if(r&&locate)focusOn(r);
 update();
}
function capture(){
 if(isPlacing()||!canTake(selected))return;
 const r=selected;
 if(!capital){
  capital=r;started=performance.now();
  populateRivals();claim(r);return;
 }
 if(troops<captureCost){notice('กำลังพลไม่พอ');return}
 if(!dispatch(r))return;
 troops-=captureCost;
 selected=null;update();
}
function claim(r){
 removeRival(r);
 owned.add(r.id);front.delete(r.id);settleProvince();
 for(const id of r.adj)if(!owned.has(id))front.add(id);
 publish(owned.size===1?'ตั้งเมือง':'ดินแดน',owned.size===1?capital.country+' ตั้งเมืองหลวงที่ '+r.n:capital.country+' ยึด '+r.n+' ได้แล้ว · ครอง '+owned.size+' เขต');
 last=r;if(selected===r)selected=null;update();
 notice(owned.size===goal?'ครบ '+goal+' เขตแล้ว! ยึดต่อได้เลย':(owned.size===1?'ปักธงที่':'ยึด')+r.n+(owned.size===1?'แล้ว':'สำเร็จ'));
}
function report(exit){
 const round=capital?{time:Math.floor((performance.now()-started)/1000),peak:100*owned.size/all.length,taken:owned.size,won:owned.size>=goal}:null;
 if(parent!==window)parent.postMessage({type:'lobby-result',exit,round},'*');
 cancelPlacement();clearMissions();resetResearch();clearEconomy();skill={};
 el('headlines').replaceChildren();el('newsBar').hidden=true;
 diplomacy.reset();rivals.length=0;el('rivalMarks').replaceChildren();
 if(!exit){
  sites.clear();troops=startingTroops;
  owned.clear();front.clear();capital=selected=last=null;
  el('toast').hidden=true;search.value='';update();initialView();
 }
}
function ask(exit){
 if(!capital)return report(exit);
 text('heading',exit?'กลับล็อบบี้ไหม':'เริ่มรอบใหม่ไหม');
 text('explanation',(missions.size?'การยึดที่ยังไม่เสร็จจะถูกยกเลิก · ':'')+'รอบนี้ครองได้ '+owned.size+' เขต'+(parent!==window?' ระบบจะบันทึกผลรอบนี้ในล็อบบี้':' ความคืบหน้ารอบนี้จะถูกล้าง'));
 el('yes').previousElementSibling.hidden=false;
 text('yes',exit?'กลับล็อบบี้':'เริ่มใหม่');
 el('yes').onclick=()=>{dialog.close();report(exit)};
 dialog.showModal();
}
function row(list,r,subtitle,action){
 const b=document.createElement('button');
 b.innerHTML=icon(r.items?'world':'pin')+'<b></b><small></small>';
 b.querySelector('b').textContent=r.n;
 b.querySelector('small').textContent=subtitle;
 b.onclick=()=>{hideLists();search.blur();search.value='';action()};
 list.append(b);
}
function listTitle(box,s){
 box.replaceChildren();box.hidden=false;
 const h=document.createElement('h3');h.textContent=s;box.append(h);
 box.scrollTop=0;
}
function showCountry(country){
 const items=country.items;
 const bounds=items.map(r=>r.box);
 const minX=Math.min(...bounds.map(b=>b[0])),minY=Math.min(...bounds.map(b=>b[1]));
 const maxX=Math.max(...bounds.map(b=>b[2])),maxY=Math.max(...bounds.map(b=>b[3]));
 fly((minX+maxX)/8,(minY+maxY)/8,3.55*Math.min(cam.vw/(maxX-minX),cam.vh/(maxY-minY)));
 const list=el('results');
 listTitle(list,country.n+' · '+minerals[country.ore]+' · '+items.length+' เขต');
 for(const r of items.slice().sort((a,b)=>a.n.localeCompare(b.n,'th')))row(list,r,r.en||r.iso,()=>choose(r));
}
function suggestions(){
 const q=normalize(search.value),list=el('results');
 hideLists();
 const score=r=>r.keys.includes(q)?0:r.keys.some(k=>k.startsWith(q))?1:2;
 const matches=q?[...countries.values(),...all].filter(r=>r.keys.some(k=>k.includes(q))).sort((a,b)=>score(a)-score(b)).slice(0,65)
  :['THA','JPN','USA','BRA','FRA','AUS'].map(cc=>countries.get(cc));
 listTitle(list,!q?'ตัวอย่างประเทศ · พิมพ์เพื่อค้นหาเพิ่มเติม':matches.length?'ผลการค้นหา':'ไม่พบเขตนี้ ลองค้นหาชื่อประเทศหรือชื่อภาษาอังกฤษ');
 for(const r of matches){
  if(r.items)row(list,r,r.items.length+' เขต · '+minerals[r.ore],()=>showCountry(r));
  else row(list,r,r.country+' · '+minerals[oreOf(r)],()=>choose(r));
 }
}
search.onfocus=search.oninput=suggestions;
search.onclick=()=>{if(el('results').hidden)suggestions()};
el('near').onclick=()=>{
 const list=el('frontier'),wasOpen=!list.hidden;
 hideLists();if(wasOpen)return;
 el('near').setAttribute('aria-expanded','true');
 const near=available().sort((a,b)=>a.n.localeCompare(b.n,'th'));
 listTitle(list,'เขตติดกัน · '+near.length+' เขต · ใช้ '+captureCost+' นายต่อเขต');
 for(const r of near)row(list,r,r.country+' · '+minerals[oreOf(r)]+' · '+timeLabel(r),()=>choose(r));
};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#finder,#frontier,#near'))hideLists()});
el('confirm').onclick=()=>{
 if(isPlacing())return;
 if(canTake(selected))capture();
 else if(!capital)search.focus();
 else if(!selected&&!missions.size&&!available().length)ask(false);
};
el('cancel').onclick=()=>choose(null);
el('restart').onclick=()=>ask(false);
el('leave').onclick=()=>ask(true);
el('help').onclick=()=>{
 text('heading','ศึกชิงจังหวัด');
 text('explanation',[
  '1. แตะจังหวัดหรือค้นหาชื่อ แล้วกดปักธงเพื่อเริ่ม',
  '2. เขตสีทองเป็นของเรา แตะเขตสีมิ้นต์เพื่อส่งทหาร 200 นาย เขตใหญ่ใช้เวลานานขึ้น',
  '3. วางอาคารในเขตสีทอง อัปเกรดผ่านเมนูหรือวางทับชนิดเดิม จ่าย 100 × เลเวลปัจจุบัน² จากเงินคลัง',
  '4. พลเรือนและโรงงานสร้างรายได้ ความพอใจต่ำกว่า 40% จะหยุดรับเงิน สร้างบ้านเพื่อฟื้นความพอใจ',
  '5. กดกำลังพลเพื่อส่งคนเข้าค่ายฝึก ค่าย LV 5 เปิดพาสซีฟจอมพลอัตโนมัติ',
  '6. ศูนย์วิจัย 1 แห่งได้ 1 แต้มต่อนาที แร่สุ่มตามประเทศทุกรอบ เลือกเขตแล้วสร้างเหมือง หรือแลกแร่ผ่านการทูต',
  '7. วิจัยอู่ต่อเรือ สร้างอู่แล้วผลิตเรือเพื่อยึดเขตชายฝั่ง',
  '8. แตะธงผู้เล่นหรือรูปคนเพื่อเจรจาหรือประกาศสงคราม สนามบินใช้ส่งออกทรัพยากร แตะข่าวโลกเพื่อดูประวัติ',
  '9. ยึดให้ครบ '+goal+' เขต หรือ 1% ของจำนวนเขต แล้วเล่นต่อได้',
  '', 'ลากเพื่อเลื่อน ใช้ล้อเมาส์หรือจีบสองนิ้วเพื่อซูม',
  '', 'อิง Natural Earth Admin 1 รุ่น 5.1.1 ปรับเส้นเขตตามพิกเซล เขตเล็กกว่า 1,200 ตร.กม. รวมกับเขตข้างเคียงในประเทศเดียวกันเมื่อทำได้'
 ].join('\n'));
 el('yes').previousElementSibling.hidden=true;
 el('yes').onclick=null;text('yes','เข้าใจแล้ว');dialog.showModal();
};
el('full').hidden=!document.fullscreenEnabled;
el('full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{notice('เบราว์เซอร์ไม่อนุญาตให้เปิดเต็มหน้าจอ')}
};
function initialView(){
 cam.resize();cam.home();
 if(cam.vh>cam.vw*1.12)cam.set(1496,404,Math.min(cam.vw/150,cam.vh/177));
 render();
}
el('world').onclick=()=>fly(1000,498,cam.fit);
el('home').onclick=()=>{choose(null);focusOn(last)};
el('plus').onclick=()=>fly(cam.cx,cam.cy,cam.scale*1.6);
el('minus').onclick=()=>fly(cam.cx,cam.cy,cam.scale/1.6);
el('mini').onclick=e=>{
 const b=el('overview').getBoundingClientRect();
 if(!e.detail)return el('world').click();
 fly((e.clientX-b.left)*2000/b.width,(e.clientY-b.top)*996/b.height,Math.max(2,cam.scale));
};
function clickAt(x,y){
 if(buildingClick(x,y))return;
 const r=regionAt(x,y);
 if(!r){notice('ซูมเข้าแล้วแตะจังหวัดบนแผ่นดิน');return}
 const size=Math.sqrt(r.size)*cam.scale/4;
 choose(r,size<70||cam.scale<=borderStart());
}
function tooltip(p){
 const tip=el('tip');
 if(isPlacing()||trip||!el('results').hidden||!el('frontier').hidden){tip.hidden=true;return}
 const r=regionAt(p.x,p.y);
 tip.hidden=!r;
 if(!r)return;
 tip.innerHTML='<strong></strong><small></small>';
 tip.firstChild.textContent=r.n;
 tip.lastChild.textContent=r.country+(capital?' · '+(owned.has(r.id)?'เขตของเรา':missions.has(r.id)?'กำลังยึด':rivalAt(r)?.ally?'พันธมิตร':front.has(r.id)?(troops<captureCost?'กำลังพลไม่พอ':captureCost+' นาย · '+timeLabel(r)):canTake(r)?'ส่งเรือ · '+timeLabel(r):r.port?'ชายฝั่ง':'ไม่ติดเขตของเรา'):'');
 tip.style.left=limit(p.x+16,4,cam.vw-tip.offsetWidth-5)+'px';
 tip.style.top=(p.y>tip.offsetHeight+18?p.y-tip.offsetHeight-12:p.y+12)+'px';
}
function controls(c){
  const handles=new Map();
  const loc=e=>{const r=board.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}};
  const pinch=()=>{
    const [a,b]=[...handles.values()];
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
  };
  let gesture,moved=false;
  board.onpointerdown=e=>{
    if(e.button!==0||handles.size>=2||dialog.open)return;
    if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
    el('tip').hidden=true;
    const p=loc(e);handles.set(e.pointerId,p);trip=null;
    board.setPointerCapture(e.pointerId);
    if(handles.size===1){gesture={at:p,prev:p};moved=false}
    else{
      moved=true;trip=null;const mid=pinch();
      gesture={anchor:c.screenToWorld(mid.x,mid.y),s:c.scale,d:mid.d};
    }
  };
  board.onpointermove=e=>{
    const p=loc(e);
    if(!handles.has(e.pointerId)){
      if(e.pointerType!=='touch'){tooltip(p)}return;
    }
    handles.set(e.pointerId,p);
    if(handles.size===2){
      const mid=pinch();c.zoomAt(mid.x,mid.y,gesture.s*mid.d/gesture.d,gesture.anchor);
    }else{
      if(!moved&&Math.hypot(p.x-gesture.at.x,p.y-gesture.at.y)<(e.pointerType==='touch'?7:4))return;
      moved=true;trip=null;board.classList.add('drag');
      c.pan(p.x-gesture.prev.x,p.y-gesture.prev.y);gesture.prev=p;
    }
    render();
  };
  board.onpointerup=board.onpointercancel=board.onlostpointercapture=e=>{
    if(!handles.has(e.pointerId))return;
    const p=handles.get(e.pointerId);handles.delete(e.pointerId);
    if(handles.size===1){const q=[...handles.values()][0];gesture={at:q,prev:q};moved=true;return}
    board.classList.remove('drag');
    if(!moved&&e.type==='pointerup')clickAt(p.x,p.y);
  };
  board.onpointerleave=()=>{el('tip').hidden=true};
  board.addEventListener('wheel',e=>{
    e.preventDefault();el('tip').hidden=true;trip=null;
    const p=loc(e),v=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?240:1);
    c.zoomAt(p.x,p.y,c.scale*Math.exp(limit(-v*(e.ctrlKey?.009:.0037),-.8,.8)));
    render();
  },{passive:false});
  board.oncontextmenu=e=>e.preventDefault();
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]'))return;
    const key=e.key.toLowerCase();
    if(key==='escape'&&isPlacing()){cancelPlacement();e.preventDefault();return}
    if(key==='escape'){
     if(!el('frontier').hidden||!el('results').hidden){hideLists();search.blur()}
     else choose(null);
     e.preventDefault();return;
    }
    if(e.target===search&&key==='enter'&&!e.isComposing){
      e.preventDefault();el('results').querySelector('button')?.click();return
    }
    if(['ArrowUp','ArrowDown'].includes(e.key)&&(!el('frontier').hidden||!el('results').hidden)){
      const buttons=[...document.querySelectorAll('.list:not([hidden]) button')];
      const i=buttons.indexOf(document.activeElement);
      buttons[(i+(key==='arrowup'?-1:1)+buttons.length)%buttons.length]?.focus();
      e.preventDefault();return
    }
    if(e.target===search)return;
    if(key==='/'){e.preventDefault();search.focus();return}
    const command={'+':'plus','=':'plus','-':'minus','0':'world','c':'home','f':'full'}[key];
    if(command&&!el(command).hidden)el(command).click();
    if(key.startsWith('arrow')){
      e.preventDefault();trip=null;
      c.pan(key==='arrowleft'?80:key==='arrowright'?-80:0,key==='arrowup'?80:key==='arrowdown'?-80:0);render();
    }
  });
}
function connect(){
 if(parent===window)return;
 el('leave').hidden=false;
 el('wordmark').style.display=el('globe').style.display='none';
 window.addEventListener('message',e=>{
  if(e.source!==parent||e.data?.type!=='lobby-init')return;
  const {name,mode,difficulty,face}=e.data;
  if(typeof name!=='string'||typeof face!=='string')return;
  if(!face.startsWith('data:image/png;base64,')&&!face.startsWith(new URL('../sheets/',document.baseURI).href))return;
  const data=e.data;
  if(!capital&&Object.hasOwn(marshalSkills,data.marshal)&&typeof data.marshalName==='string'&&typeof data.marshalFace==='string'&&
     (data.marshalFace.startsWith('data:image/png;base64,')||data.marshalFace.startsWith(new URL('../sheets/',document.baseURI).href))){
   commander=data.marshal;commanderName=data.marshalName.slice(0,24);
   el('commander').src=data.marshalFace;el('commander').style.width='600%';
  }
  const portrait=new Image();portrait.src=face;portrait.alt='';
  el('face').replaceChildren(portrait);el('profile').hidden=false;
  text('name',name.slice(0,14));text('mode',mode==='pvp'?'ผู้เล่นอื่น · ตัวอย่าง':'บอต · '+(['ง่าย','กลาง','ยาก'][difficulty]||'กลาง'));
 });
 parent.postMessage({type:'lobby-ready'},'*');
}
terrain.onload=()=>{
 cam=new PixelMap(board,terrain,landRuns);
 controls(cam);initialView();update();connect();
 new ResizeObserver(()=>{trip=null;cam.resize();render()}).observe(board);
 el('load').hidden=true;
};
terrain.onerror=()=>text('load','เปิดแผนที่ไม่ได้');
terrain.src='assets/world.png';
