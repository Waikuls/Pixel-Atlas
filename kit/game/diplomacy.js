'use strict';
const diplomacy=(()=>{
 const goods={food:'อาหาร',fuel:'เชื้อเพลิง',...minerals};
 const stock=inventory,pending=new Map();
 const fmt=n=>n.toLocaleString('en-US');
 let current=null;

 const panel=document.createElement('dialog');
 panel.id='diplomacy';
 panel.setAttribute('aria-labelledby','diplomacyTitle');
 panel.innerHTML=`
  <div class="workTop">
   <div><h2 id="diplomacyTitle">การทูต</h2><span>ผู้เล่นจำลอง · เฉพาะเกมนี้</span></div>
   <button id="closeDiplomacy" autofocus aria-label="ปิดหน้าการทูต">${icon('close')}</button>
  </div>
  <div class="diplomacyBody">
   <nav id="delegations" aria-label="เลือกผู้เล่น"></nav>
   <section class="delegation" aria-labelledby="playerName">
    <div class="rivalHead">
     <div>
      <h3>${icon('flag')}<span id="playerName"></span></h3>
      <span id="playerRegion"></span>
     </div>
     <div class="rivalPower">กำลังพล<strong>${icon('units')}<span id="playerPower"></span></strong></div>
    </div>
    <div class="leaders">
     <figure><img id="pmFace" width="112" height="128" alt=""><figcaption>นายกรัฐมนตรี<b id="pmName"></b></figcaption></figure>
     <figure><img id="marshalFace" width="112" height="128" alt=""><figcaption>จอมพล<b id="marshalName"></b></figcaption></figure>
    </div>
    <table aria-label="ทรัพยากรของทั้งสองฝ่าย">
     <thead><tr><th scope="col">คลัง</th>
      <th scope="col"><svg viewBox="0 0 14 14" aria-hidden="true"><path fill="#ed7339" d="M2 5h10v6h-2v2H4v-2H2z"/><path fill="#ffc35d" d="M2 5h9v4H9v2H3V9H2z"/><path fill="#fff3bc" d="M3 6h3v2H3z"/><path fill="#97d884" d="M5 2H3V1h4v2h1V2h3V1h2v2h-2v1H8v2H6V4H5z"/></svg>อาหาร</th>
      <th scope="col"><svg viewBox="0 0 14 14" aria-hidden="true"><path fill="#e66c4a" d="M2 2h10v10H2z"/><path fill="#ffa164" d="M3 2h5v10H3z"/><path fill="#b8d6ea" d="M2 1h10v2H2zM2 6h10v2H2zM2 11h10v2H2z"/><path fill="#fff5cb" d="M4 1h3v2H4zM4 6h3v2H4zM4 11h3v2H4z"/></svg>เชื้อเพลิง</th>
      ${oreKeys.map(k=>'<th scope="col" class="'+k+'">'+minerals[k]+'</th>').join('')}
     </tr></thead>
     <tbody>
      <tr id="ourStock"><th scope="row">เรา</th>${'<td></td>'.repeat(Object.keys(goods).length)}</tr>
      <tr id="theirStock"><th scope="row"></th>${'<td></td>'.repeat(Object.keys(goods).length)}</tr>
     </tbody>
    </table>
    <div class="treatyActions">
     <button id="ally"></button>
     <button id="trade" aria-expanded="false" aria-controls="tradeForm">แลกทรัพยากร</button>
     <button id="war" aria-expanded="false" aria-controls="warChoice">ประกาศสงคราม</button>
     <button id="exportGoods" aria-expanded="false" aria-controls="tradeForm">ส่งออกทางอากาศ</button>
    </div>
    <div id="warChoice" hidden>
     <strong id="warTarget"></strong>
     <span>ความพอใจลดลง 20% และจะขอเป็นพันธมิตร แลกเปลี่ยน หรือส่งออกให้ฝ่ายนี้ไม่ได้จนจบรอบ</span>
     <button id="warCancel">ยกเลิก</button><button id="warConfirm">ยืนยันประกาศสงคราม</button>
    </div>
    <form id="tradeForm" novalidate hidden>
     <label>เราส่ง<select id="give"></select></label>
     <label>เราได้รับ<select id="receive"></select></label>
     <label><span id="amountLabel">จำนวนต่อฝ่าย</span><input id="amount" type="number" min="1" inputmode="numeric" step="1" value="10"></label>
     <span id="tradeHint"></span>
     <button class="gold" id="exchange">ยืนยันการแลก</button>
    </form>
    <p id="diplomacyStatus" role="status"></p>
   </section>
  </div>`;
 document.body.append(panel);
 const get=id=>panel.querySelector('#'+id);
 const list=get('delegations'),ally=get('ally'),trade=get('trade'),form=get('tradeForm');
 const send=get('exportGoods'),war=get('war'),choice=get('warChoice');
 function showWar(visible){
  choice.hidden=!visible;
  war.setAttribute('aria-expanded',String(visible));
  if(visible){
   get('warTarget').textContent='ประกาศสงครามกับ '+current.name+' · '+current.region.country+' หรือไม่';
   get('warCancel').focus();choice.scrollIntoView({block:'nearest'});
  }
 }
 const canDeclare=p=>active(p)&&!p.ally&&!p.war&&!pending.has(p);
 war.onclick=()=>{
  if(!canDeclare(current))return;
  const opening=choice.hidden;
  toggleTrade(false);showWar(opening);
 };
 get('warCancel').onclick=()=>{showWar(false);war.focus()};
 get('warConfirm').onclick=()=>{
  if(choice.hidden||!canDeclare(current))return;
  settleIncome();current.war=true;
  publish('สงคราม',capital.country+' ประกาศสงครามกับ '+current.region.country+' ('+current.name+')');
  changeApproval(-20);
  showWar(false);showRelations();update();
  status('ประกาศสงครามกับ '+current.name+' แล้ว');
 };
 let exporting=false;
 const canExport=()=>!current.war&&hasBuilding('airport')&&current.region.cc!==capital.cc;
 const give=get('give'),receive=get('receive'),amount=get('amount');
 for(const [key,name] of Object.entries(goods)){
  give.add(new Option(name,key));receive.add(new Option(name,key));
 }
 const active=p=>!!capital&&!!p&&rivals.includes(p);
 const canAlly=p=>canDeclare(p)&&!missions.has(p.region.id);
 function status(s){
  const message=get('diplomacyStatus');
  message.textContent=s;
  if(s&&panel.open)message.scrollIntoView({block:'nearest'});
 }

 function showStocks(){
  const ours=get('ourStock').cells,theirs=get('theirStock').cells;
  theirs[0].textContent=current.name;
  Object.keys(goods).forEach((key,i)=>{
   ours[i+1].textContent=fmt(stock[key]);
   theirs[i+1].textContent=fmt(current.stock[key]);
  });
 }
 function showRelations(){
  for(const [i,p] of rivals.entries()){
   const row=list.children[i];
   row.setAttribute('aria-pressed',String(p===current));
   row.querySelector('small').textContent=p.ally?'พันธมิตร':p.war?'คู่สงคราม':p.region.country+' · '+minerals[oreOf(p.region)];
   row.classList.toggle('atWar',!!p.war);
   row.classList.toggle('allied',p.ally);
  }
  war.disabled=!canDeclare(current);
  war.textContent=current.war?'อยู่ในสงคราม':'ประกาศสงคราม';
  trade.disabled=send.disabled=!!current.war;
  ally.disabled=!canAlly(current);
  ally.classList.toggle('gold',!ally.disabled);
  ally.classList.toggle('allied',current.ally);
  ally.textContent=current.ally?'เป็นพันธมิตรแล้ว':pending.has(current)?'รอการตอบรับ':missions.has(current.region.id)?'กำลังยึดจังหวัด':'ขอเป็นพันธมิตร';
 }
 function toggleTrade(visible,outbound=false){
  showWar(false);
  exporting=visible&&outbound;
  send.setAttribute('aria-expanded',String(exporting));
  send.textContent=exporting?'ปิดการส่งออก':'ส่งออกทางอากาศ';
  receive.parentElement.hidden=exporting;
  form.classList.toggle('exporting',exporting);
  get('amountLabel').textContent=exporting?'จำนวนที่ส่ง':'จำนวนต่อฝ่าย';
  get('exchange').textContent=exporting?'ยืนยันส่งออก':'ยืนยันการแลก';
  trade.setAttribute('aria-expanded',String(visible&&!exporting));
  trade.textContent=visible&&!exporting?'ปิดการแลก':'แลกทรัพยากร';
  form.hidden=!visible;
  status('');
  if(visible){
   give.value='food';receive.value=oreOf(current.region);amount.value=10;
   validate();
   form.scrollIntoView({block:'nearest'});
  }
 }
 function select(p){
  if(!active(p))return refresh();
  current=p;
  panel.style.setProperty('--flag',p.color);
  get('playerName').textContent=p.name;
  get('playerRegion').textContent=p.region.n+' · '+p.region.country+' · แร่'+minerals[oreOf(p.region)];
  get('playerPower').textContent=fmt(p.power);
  for(const role of ['pm','marshal']){
   get(role+'Name').textContent=p[role].name;
   get(role+'Face').src=p[role].src;
  }
  toggleTrade(false);
  showRelations();showStocks();
  panel.scrollTop=0;
  list.querySelector('[aria-pressed=true]').scrollIntoView({block:'nearest',inline:'nearest'});
 }
 function refresh(player){
  for(const [p,timer] of pending){
   if(!active(p)){clearTimeout(timer);pending.delete(p)}
  }
  if(!panel.open)return;
  if(!capital||!rivals.length){panel.close();return}
  const lost=!player&&current&&!active(current);
  list.replaceChildren();
  for(const p of rivals){
   const row=document.createElement('button');
   row.dataset.player=p.id;
   row.style.setProperty('--flag',p.color);
   row.innerHTML=icon('flag')+'<span><b></b><small></small></span>';
   row.querySelector('b').textContent=p.name;
   row.onclick=()=>select(p);
   list.append(row);
  }
  if(player||lost||!current)select(player||rivals[0]);
  else showRelations();
  if(lost)status('ผู้เล่นก่อนหน้าเสียจังหวัดแล้ว');
 }
 function open(p=rivals[0]){
  if(!active(p))return;
  if(!panel.open)panel.showModal();
  refresh(p);
 }
 function reset(){
  panel.close();
  for(const timer of pending.values())clearTimeout(timer);
  pending.clear();
  current=null;
  list.replaceChildren();
 }

 ally.onclick=()=>{
  showWar(false);
  const p=current;
  if(!active(p))return refresh();
  if(!canAlly(p))return;
  pending.set(p,setTimeout(()=>{
   pending.delete(p);
   if(!active(p))return refresh();
   if(canAlly(p)){
    p.ally=true;
    publish('พันธมิตร',capital.country+' และ '+p.region.country+' ('+p.name+') เป็นพันธมิตรกันแล้ว');
    update();
    if(panel.open&&current===p&&form.hidden)status(p.name+' ตอบรับคำขอเป็นพันธมิตรแล้ว');
   }
   if(panel.open)showRelations();
  },900));
  showRelations();
  status('ส่งคำขอถึง '+p.name+' แล้ว');
 };

 function validate(){
  const max=exporting?stock[give.value]:Math.min(stock[give.value],current.stock[receive.value]);
  amount.max=max;
  const n=amount.valueAsNumber;
  const error=exporting&&!canExport()?'ต้องมีสนามบินและเลือกประเทศอื่น':
    !exporting&&give.value===receive.value?'เลือกทรัพยากรต่างชนิดกัน':
    !Number.isSafeInteger(n)||n<1?'กรอกจำนวนเต็มตั้งแต่ 1 ขึ้นไป':
    n>stock[give.value]?'เรามี'+goods[give.value]+'ไม่พอ':
    !exporting&&n>current.stock[receive.value]?current.name+' มี'+goods[receive.value]+'ไม่พอ':'';
  get('tradeHint').textContent=error||(exporting?'ส่งให้ '+current.name+' โดยไม่รับของตอบแทน':'อัตรา 1 ต่อ 1')+' · สูงสุด '+fmt(max);
  get('tradeHint').classList.toggle('invalid',!!error);
  get('exchange').disabled=!!error;
  return !error;
 }
 trade.onclick=()=>active(current)?toggleTrade(form.hidden||exporting):refresh();
 send.onclick=()=>{
  if(!active(current))return refresh();
  if(!canExport()){
   toggleTrade(false);
   return status(hasBuilding('airport')?'เลือกผู้เล่นในประเทศอื่น':'สร้างสนามบินในเขตของเราก่อนส่งออก');
  }
  toggleTrade(!exporting,true);
 };
 form.oninput=()=>{
  if(!active(current))return refresh();
  status('');validate();
 };
 form.onsubmit=e=>{
  e.preventDefault();
  if(!active(current))return refresh();
  if(form.hidden||current.war||!validate())return;
  const from=give.value,to=receive.value,n=amount.valueAsNumber;
  stock[from]-=n;current.stock[from]+=n;
  const outbound=exporting;
  if(!outbound){current.stock[to]-=n;stock[to]+=n}
  publish('การค้า',capital.country+(outbound?' ส่งออก'+goods[from]+' '+fmt(n)+' ให้ ':' แลกเปลี่ยนทรัพยากรกับ ')+current.region.country);
  showStocks();toggleTrade(false);
  status(outbound?'ส่งออก'+goods[from]+' '+fmt(n)+' ให้ '+current.name+' แล้ว':
    'แลกสำเร็จ · ส่ง'+goods[from]+' '+fmt(n)+' รับ'+goods[to]+' '+fmt(n));
  (outbound?send:trade).focus();
 };
 get('closeDiplomacy').onclick=()=>panel.close();
 panel.onkeydown=e=>e.stopPropagation();
 function updateStock(){
  if(!panel.open||!active(current))return;
  showStocks();
  if(!form.hidden)validate();
 }
 return {open,refresh,reset,updateStock};
})();
