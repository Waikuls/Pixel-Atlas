'use strict';
const diplomacy=(()=>{
 const goods={food:'Food',ore:'Ore',fuel:'Fuel'};
 const startingStock={food:120,ore:80,fuel:60};
 const stock={...startingStock},pending=new Map();
 const fmt=n=>n.toLocaleString('en-US');
 let current=null;

 const panel=document.createElement('dialog');
 panel.id='diplomacy';
 panel.setAttribute('aria-labelledby','diplomacyTitle');
 panel.innerHTML=`
  <div class="workTop">
   <div><h2 id="diplomacyTitle">Diplomacy</h2><span>Simulated players · This round only</span></div>
   <button id="closeDiplomacy" autofocus aria-label="Close diplomacy">${icon('close')}</button>
  </div>
  <div class="diplomacyBody">
   <nav id="delegations" aria-label="Choose player"></nav>
   <section class="delegation" aria-labelledby="playerName">
    <div class="rivalHead">
     <div>
      <h3>${icon('flag')}<span id="playerName"></span></h3>
      <span id="playerRegion"></span>
     </div>
    </div>
    <div id="rivalStats"></div>
    <div class="leaders">
     <figure><img id="pmFace" width="112" height="128" alt=""><figcaption>Prime Minister<b id="pmName"></b></figcaption></figure>
     <figure><img id="marshalFace" width="112" height="128" alt=""><figcaption>Marshal<b id="marshalName"></b></figcaption></figure>
    </div>
    <div id="botBoard">
     <div class="botHeading"><strong id="botLevel"></strong><span id="botEconomy"></span></div>
     <div class="botAction"><img id="nextBuilding" alt=""><div><b id="botPlan"></b><progress id="botProgress" max="1" aria-label="Building progress"></progress></div>
      <button id="watchBot">View map</button></div>
     <div id="botLots" aria-label="Buildings by province"></div>
    </div>
    <div id="freightPanel">
     <div><strong id="freightStatus"></strong><small id="partnerBalance"></small></div>
     <button id="findDepot">View depot</button>
    </div>
    <table aria-label="Resources on both sides">
     <thead><tr><th scope="col">Stock</th>
      <th scope="col"><svg viewBox="0 0 14 14" aria-hidden="true"><path fill="#ed7339" d="M2 5h10v6h-2v2H4v-2H2z"/><path fill="#ffc35d" d="M2 5h9v4H9v2H3V9H2z"/><path fill="#fff3bc" d="M3 6h3v2H3z"/><path fill="#97d884" d="M5 2H3V1h4v2h1V2h3V1h2v2h-2v1H8v2H6V4H5z"/></svg>Food</th>
      <th scope="col"><svg viewBox="0 0 14 14" aria-hidden="true"><path fill="#8297c6" d="M1 8h2V5h2V2h5v2h2v3h1v5H1z"/><path fill="#b6d5f4" d="M3 5h2V2h5v4H8v3H6v2H1V8h2z"/><path fill="#f7fcff" d="M5 3h3v2H5zM3 6h2v2H3z"/><path fill="#4f6d94" d="M9 9h2V7h2v5H9z"/></svg>Ore</th>
      <th scope="col"><svg viewBox="0 0 14 14" aria-hidden="true"><path fill="#e66c4a" d="M2 2h10v10H2z"/><path fill="#ffa164" d="M3 2h5v10H3z"/><path fill="#b8d6ea" d="M2 1h10v2H2zM2 6h10v2H2zM2 11h10v2H2z"/><path fill="#fff5cb" d="M4 1h3v2H4zM4 6h3v2H4zM4 11h3v2H4z"/></svg>Fuel</th>
     </tr></thead>
     <tbody>
      <tr id="ourStock"><th scope="row">Us</th><td></td><td></td><td></td></tr>
      <tr id="theirStock"><th scope="row"></th><td></td><td></td><td></td></tr>
     </tbody>
    </table>
    <div class="treatyActions">
     <button id="ally"></button>
     <button id="trade" aria-expanded="false" aria-controls="tradeForm">Trade resources</button>
     <button id="war" aria-expanded="false" aria-controls="warChoice">Declare war</button>
     <button id="exportGoods" aria-expanded="false" aria-controls="tradeForm">Air export</button>
    </div>
    <div id="warChoice" hidden>
     <strong id="warTarget"></strong>
     <span>Freight, alliances, trades and exports with this player will be unavailable for the rest of the round.</span>
     <button id="warCancel">Cancel</button><button id="warConfirm">Confirm declaration</button>
    </div>
    <form id="tradeForm" novalidate hidden>
     <label>You send<select id="give"></select></label>
     <label>You receive<select id="receive"></select></label>
     <label><span id="amountLabel">Amount per side</span><input id="amount" type="number" min="1" inputmode="numeric" step="1" value="10"></label>
     <span id="tradeHint"></span>
     <button class="gold" id="exchange">Confirm trade</button>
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
   get('warTarget').textContent='Declare war on '+current.name+' · '+current.country+'?';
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
  settleIncome();current.war=true;current.routes.clear();cargo.sync();
  publish('War',capital.country+' declared war on '+current.country+' ('+current.name+')');
  showWar(false);showRelations();update();
  status('War declared on '+current.name+'.');
 };
 let exporting=false;
 const canExport=()=>!current.war&&!!cargo.airPartner(current);
 const give=get('give'),receive=get('receive'),amount=get('amount');
 for(const [key,name] of Object.entries(goods)){
  give.add(new Option(name,key));receive.add(new Option(name,key));
 }
 const active=p=>!!capital&&!!p&&rivals.includes(p);
 const underAttack=p=>[...p.provinces].some(id=>missions.has(id)||flight?.to.id===id);
 const canAlly=p=>canDeclare(p)&&!underAttack(p);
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
 function showFreight(){
  if(!panel.open||!active(current))return;
  const p=current,n=p.routes.size;
  get('findDepot').hidden=!p.hub;
  get('freightStatus').textContent=p.war?'Freight suspended':!p.hub?'No trade depot yet':n?n+(n===1?' route':' routes')+' · +'+fmt(balance.freight(n))+'/min each':'Connect a building to this depot';
  get('partnerBalance').textContent=p.cc+' treasury '+fmt(p.treasury)+' · Local freight '+fmt(p.receipts)+' · Cargo '+fmt(p.deliveryGold);
 }
 get('findDepot').onclick=()=>{
  const p=current;
  if(!active(p)||!p.hub)return;
  panel.close();fly(p.hub.x,p.hub.y,Math.min(28,cam.vw/19));
  notice(p.country+' · '+(p.war?'Trade closed':'Build within range on your land'));
 };
 function watch(b){
  if(!active(current))return;
  const r=b?regions[b.region]:current.region;
  panel.close();choose(r,false);
  fly(b?.x??r.x/4,b?.y??r.y/4,Math.min(38,cam.vw/12));
 }
 get('watchBot').onclick=()=>watch(current.plan||current.buildings.at(-1));
 let shownBot,shownLots;
 function showBot(p){
  const goal=botGoal(p),b=p.plan,now=matchElapsed()/1000;
  const id=b?.id||(goal?.id==='research'?'shipyard':goal?.id||'house');
  const name=structures[id][0];
  get('botLevel').textContent=p.style.name+' · '+p.buildings.length+(p.buildings.length===1?' building':' buildings');
  get('botEconomy').textContent=fmt(p.civilians)+' civilians · +'+fmt(botRate(p)+balance.freight(p.routes.size))+'/min';
  if(get('nextBuilding').dataset.id!==id){
   get('nextBuilding').src=sprites[id].src;get('nextBuilding').dataset.id=id;
  }
  const left=t=>Math.max(0,Math.ceil(t-now))+'s';
  get('botPlan').textContent=b?'Building '+name+' · '+regions[b.region].n+' · '+left(b.end):
   p.researchEnd?'Researching shipyards · '+left(p.researchEnd):
   !goal?'No space for a building':
   p.treasury>=goal.price?'Planning '+name+' · '+left(p.thinkAt):
   (goal.upgrade?'Upgrade ':goal.id==='research'?'Research ':'Next: ')+name+' · '+fmt(p.treasury)+' / '+fmt(goal.price);
  get('botProgress').value=b?(now-b.start)/(b.end-b.start):p.researchEnd?1-(p.researchEnd-now)/3:goal?p.treasury/goal.price:0;
  const lots=get('botLots'),key=p.buildings.map(b=>b.region+'-'+b.id+'-'+b.level).join(',');
  if(shownBot===p&&shownLots===key)return;
  shownBot=p;shownLots=key;
  lots.replaceChildren();
  for(const item of p.buildings.slice().reverse()){
   const button=document.createElement('button'),image=new Image(28,25);
   image.src=sprites[item.id].src;image.alt='';
   button.append(image,structures[item.id][0]+' LV '+item.level+' · '+regions[item.region].n);
   button.onclick=()=>watch(item);
   lots.append(button);
  }
  lots.scrollLeft=0;
 }
 function showRelations(){
  const region=rivalAt(selected)===current?selected:current.region;
  showIntel(region);showBot(current);
  get('playerRegion').textContent=region.n+' · '+current.country+' · '+provinceCount(current.provinces.size);
  showFreight();
  for(const [i,p] of rivals.entries()){
   const row=list.children[i];
   row.querySelector('b').textContent=p.name+' · '+p.provinces.size;
   row.setAttribute('aria-pressed',String(p===current));
   row.querySelector('small').textContent=(p.ally?'Allies':p.war?'Enemy':p.country)+(cargo.airPartner(p)?' · Air':'');
   row.classList.toggle('atWar',!!p.war);
   row.classList.toggle('allied',p.ally);
  }
  war.disabled=!canDeclare(current);
  war.textContent=current.war?'At war':'Declare war';
  trade.disabled=send.disabled=!!current.war;
  ally.disabled=!canAlly(current);
  ally.classList.toggle('gold',!ally.disabled);
  ally.classList.toggle('allied',current.ally);
  ally.textContent=current.ally?'Allied':pending.has(current)?'Pending':underAttack(current)?'Capture in progress':'Request alliance';
 }
 function toggleTrade(visible,outbound=false){
  showWar(false);
  exporting=visible&&outbound;
  send.setAttribute('aria-expanded',String(exporting));
  send.textContent=exporting?'Close exports':'Air export';
  receive.parentElement.hidden=exporting;
  form.classList.toggle('exporting',exporting);
  get('amountLabel').textContent=exporting?'Amount to send':'Amount per side';
  get('exchange').textContent=exporting?'Confirm export':'Confirm trade';
  trade.setAttribute('aria-expanded',String(visible&&!exporting));
  trade.textContent=visible&&!exporting?'Close trade':'Trade resources';
  form.hidden=!visible;
  status('');
  if(visible){
   give.value='food';receive.value='ore';amount.value=10;
   validate();
   form.scrollIntoView({block:'nearest'});
  }
 }
 function select(p){
  if(!active(p))return refresh();
  current=p;
  panel.style.setProperty('--flag',p.color);
  get('playerName').textContent=p.name;
  get('rivalStats').append(el('nationalStats'));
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
   row.onclick=()=>select(p);
   list.append(row);
  }
  if(player||lost||!current)select(player||rivals[0]);
  else showRelations();
  if(lost)status('This player has lost their province.');
 }
 function open(p=rivals[0]){
  if(!active(p))return;
  if(!panel.open)panel.showModal();
  refresh(p);
 }
 function reset(){
  shownBot=null;get('botLots').replaceChildren();
  panel.close();
  for(const timer of pending.values())clearTimeout(timer);
  pending.clear();
  current=null;
  list.replaceChildren();
  Object.assign(stock,startingStock);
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
    publish('Allies',capital.country+' and '+p.country+' ('+p.name+') are now allies.');
    update();
    if(panel.open&&current===p&&form.hidden)status(p.name+' accepted your alliance request.');
   }
   if(panel.open)showRelations();
  },900));
  showRelations();
  status('Request sent to '+p.name+'.');
 };

 function validate(){
  const max=exporting?stock[give.value]:Math.min(stock[give.value],current.stock[receive.value]);
  amount.max=max;
  const n=amount.valueAsNumber;
  const error=exporting&&!canExport()?'Exports need two airports at least 600 km apart.':
    !exporting&&give.value===receive.value?'Choose two different resources.':
    !Number.isSafeInteger(n)||n<1?'Enter a whole number of 1 or more.':
    n>stock[give.value]?'You need more '+goods[give.value].toLowerCase()+'.':
    !exporting&&n>current.stock[receive.value]?current.name+' needs more '+goods[receive.value].toLowerCase()+'.':'';
  get('tradeHint').textContent=error||(exporting?'Send to '+current.name+' without receiving anything in return.':'Rate 1 to 1')+' · Max '+fmt(max);
  get('tradeHint').classList.toggle('invalid',!!error);
  get('exchange').disabled=!!error;
  return !error;
 }
 trade.onclick=()=>active(current)?toggleTrade(form.hidden||exporting):refresh();
 send.onclick=()=>{
  if(!active(current))return refresh();
  if(!canExport()){
   toggleTrade(false);
   return status(hasBuilding('airport')?'Select an open airport at least 600 km away.':'Build an airport in your territory to export resources.');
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
  publish('Trade',capital.country+(outbound?' exported '+goods[from]+' '+fmt(n)+' to ':' traded resources with ')+current.country);
  showStocks();toggleTrade(false);
  status(outbound?'Exported '+goods[from]+' '+fmt(n)+' to '+current.name+'.':
    'Trade complete · Sent '+goods[from]+' '+fmt(n)+' · Received '+goods[to]+' '+fmt(n));
  (outbound?send:trade).focus();
 };
 get('closeDiplomacy').onclick=()=>panel.close();
 panel.onkeydown=e=>e.stopPropagation();
 return {open,refresh,reset,showFreight,newStock:()=>({...startingStock}),updateScores(){if(panel.open&&current)showRelations()}};
})();
