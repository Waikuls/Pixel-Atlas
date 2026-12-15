'use strict';
const startingTroops=1000,captureCost=200,reinforcements=500;
let troops=startingTroops;
const sites=new Map();
const workshop=el('construction');
const structures={
 house:['House','Community','Adds 250 civilians and 10 approval points per level.','assets/buildings/house.png'],
 fort:['Fort','Military','A fortified lookout for the province.','assets/buildings/fort.png'],
 camp:['Barracks','Military','Train up to 500 civilians at a time. Adds 500 troop slots per level','assets/buildings/camp.png'],
 factory:['Factory','Industry','Earns 15/s per level. Each new factory costs 750 more.','assets/buildings/factory.png'],
 mine:['Mine','Resources','Produces 1 local mineral every 5s per level.','assets/buildings/mine.png'],
 lab:['Research Lab','Science','One lab earns 1 research point per minute. Four labs earn 2 per minute.','assets/buildings/lab.png'],
 nuclear:['Nuclear Plant','Energy','Research and produce a unit. Each strike costs 6,000. The highest plant level sets the national cooldown.','assets/buildings/nuclear.png'],
 shipyard:['Shipyard','Transport','Build ships to move troops between coastal provinces.','assets/buildings/shipyard.png'],
 airport:['Airport','Transport','Export resources to other countries through Diplomacy.','assets/buildings/airport.png'],
 sam:['SAM','Defense','Automatically blocks one strike entering the blue circle. Each SAM recharges separately.','assets/buildings/sam.png']
};
const maxCamp=5;
let commander='shion',commanderName='Shion',skill={};
let site,kind,designBuilding;
const prices={house:200,fort:300,camp:500,factory:750,mine:400,lab:600,nuclear:1200,shipyard:650,airport:500,sam:12000};
function buildCost(id){
 if(id!=='factory')return prices[id];
 let n=1;
 for(const items of sites.values())for(const b of items)if(b.id===id)n++;
 return prices[id]*n;
}
const upgradePrices={...prices,nuclear:6000,sam:8000};
const upgradeCost=b=>Math.round(upgradePrices[b.id]*b.level*(policy.upgrade||1));
const maxLevel=b=>b.level>=(b.id==='camp'?maxCamp:cooldowns[b.id]?.length??Infinity);
function upgradeBuilding(b){
 if(maxLevel(b)||treasury<upgradeCost(b))return false;
 treasury-=upgradeCost(b);
 b.level++;
 if(b.id==='house')addHousing();
 if(b.id==='camp'&&b.level===maxCamp&&skill!==marshalSkills[commander]){
  skill=marshalSkills[commander];
  publish('Military','Barracks reached LV 5 · '+commanderName+' · '+skill.title+' active');
 }
 return true;
}
function marshalPassive(){
 const perk=marshalSkills[commander];
 return perk.title+' · '+(skill===perk?'Active':'Barracks LV 5 required')+' · '+perk.text;
}
function showCommander(camp){
 el('marshalCard').hidden=!camp;
 if(!camp)return;
 text('commanderName','Marshal '+commanderName+' · Barracks LV '+camp.level+' / '+maxCamp);
 text('commanderSkill',marshalPassive());
}
function showPrice(){
 const b=designBuilding;
 text('budget',site?'Treasury '+formatCount(treasury):'');
 el('upgradeSite').hidden=!b||b.id==='camp';
 if(kind==='camp'&&b)updateBatch();
 if(b&&cooldowns[b.id])text('siteStatus',cooldownStatus(b));
 if(!b)return;
 const button=el(b.id==='camp'?'upgradeCamp':'upgradeSite');
 const cost=upgradeCost(b);
 button.disabled=maxLevel(b)||treasury<cost;
 button.textContent=maxLevel(b)?'Max level':treasury<cost?'Price '+formatCount(cost)+' · Short by '+formatCount(cost-treasury):
    'Upgrade LV '+(b.level+1)+' · '+formatCount(cost);
 button.title='Upgrade cost '+formatCount(cost);
 if(maxLevel(b))button.removeAttribute('title');
}
el('upgradeSite').onclick=el('upgradeCamp').onclick=()=>{
 const b=designBuilding;
 if(!workshop.open||!b||!owned.has(site.id)||!sites.get(site.id)?.includes(b)||kind!==b.id)return;
 settleIncome();
 if(!upgradeBuilding(b))return;
 inspected=b;
 selectDesign(kind);update();
};
const sprites={};
for(const [id,[name,,,src]] of Object.entries(structures)){
 const card=document.createElement('button');
 card.dataset.type=id;
 const img=new Image(96,84);img.alt='';img.src=src;
 sprites[id]=img;
 const caption=document.createElement('span');caption.textContent=name;
 card.append(img,caption);
 card.onclick=()=>selectDesign(id);
 el('catalog').append(card);
}
art('trooper',(r,p)=>{
 p(ink,3,23,26,10,5);p('548862',5,25,22,7,3);r('375351',19,25,5,7);
 p(ink,6,7,20,20,5);p('d48052',7,9,18,16,4);p('ffc187',8,10,13,14,3);
 r(ink,10,15,3,4);r(ink,18,15,3,4);r('fffbca',10,15);r('fffbca',18,15);r('9c573d',13,21,5);
 p(ink,3,1,26,14,6);p('3e664c',5,3,22,10,4);p('76ab65',6,3,16,9,4);r('b3da79',10,4,8);
 r(ink,2,11,28,4);r('90bc6a',3,12,20,2);r('42664c',21,12,8,2);p('ffd96f',14,6,5,5,1);
});
el('soldier').src=iconBank.trooper;

// World texels. A single footprint drives placement, picking, preview and drawing.
const lotSize=2;
let inspected,placement,placePointer,trainingView;
el('buildAction').insertAdjacentHTML('beforeend',`
 <button id="airportAccess" hidden>Export resources</button>
 <button id="placeMove" hidden>Move</button>
`);
document.querySelector('#game footer').insertAdjacentHTML('beforeend',`
 <div id="placeToolbar" hidden>
  <img id="placeModel" alt="" width="56" height="49">
  <div class="placeInfo"><strong id="placeName"></strong><span id="placeHint" role="status"></span></div>
  <button id="placeCancel">Cancel</button>
  <button id="placeCenter" class="gold">Place at center</button>
 </div>`);

function openBuildings(training=false,region,building){
 if(isPlacing())return;
 if(flight)return notice('Wait for the strike to finish.');
 hideLists();el('tip').hidden=true;
 trainingView=training;
 site=region||(selected&&owned.has(selected.id)?selected:last);
 if(training&&!sites.get(site?.id)?.some(b=>b.id==='camp')){
  const existing=[...sites].find(([id,items])=>owned.has(id)&&items.some(b=>b.id==='camp'));
  if(existing)site=regions[existing[0]];
 }
 inspected=building;
 selectDesign(training?'camp':building?.id||sites.get(site?.id)?.at(-1)?.id||'house');
 workshop.showModal();
 const focus=training&&!el('trainControls').hidden&&!el('placeRecruit').disabled
  ?el('placeRecruit'):el('catalog').querySelector('[aria-pressed=true]');
 focus.focus({preventScroll:true});
}
function selectDesign(id){
 kind=id;
 const items=sites.get(site?.id)||[];
 const [name,category,desc,src]=structures[id];
 const existing=inspected?.id===id?inspected:items.findLast(b=>b.id===id);
 designBuilding=existing;showPrice();
 text('siteName',site?site.n+' · '+site.country+' · '+items.length+' Buildings':'Preview buildings before planting your flag');
 for(const b of el('catalog').children){
  const has=items.some(item=>item.id===b.dataset.type);
  b.setAttribute('aria-pressed',b.dataset.type===id);
  b.classList.toggle('built',has);
  b.setAttribute('aria-label',structures[b.dataset.type][0]+(has?' Built':''));
 }
 el('model').src=src;
 text('sector',category);
 text('buildingName',name+(existing?' · LV '+existing.level:''));
 text('purpose',id==='mine'&&site?site.country+' · '+minerals[oreOf(site)]+' +1 per '+mineCycle()+'s per level':desc);
 if(id==='house')text('purpose','Adds '+houseGrowth()+' civilians and '+houseApproval()+' approval points per level.');
 if(id==='factory')text('purpose','Earns '+factoryIncome({factory:1})+'/s per level. Each new factory costs 750 more.');
 if(id==='lab'&&policy.research)text('purpose','One lab earns 1.2 RP per minute. Four labs earn 2.4 per minute.');
 if(!site)text('siteStatus','Plant your flag to start building.');
 else if(cooldowns[id])text('siteStatus',cooldownStatus(existing||{id,level:1}));
 else text('siteStatus',id==='camp'?'Troops '+troops.toLocaleString('en-US')+' / '+formatCount(troopLimit())+' troops':'Place over the same building type to upgrade.');
 text('construct',site?'Place '+name+' · '+formatCount(buildCost(id)):'Choose province');
 el('placeMove').hidden=!existing;
 text('placeMove',inspected===existing?'Move this building':'Move last building');
 el('placeMove').onclick=()=>beginPlacement(existing);
 const locked=site&&id==='shipyard'&&!tech.shipyard;
 el('construct').disabled=!!locked;
 if(locked)text('siteStatus','Research shipyards at the lab first.');
 el('airportAccess').hidden=id!=='airport'||!hasBuilding(id)||!rivals.length;
 el('labAccess').hidden=!hasBuilding('lab')||!['lab','shipyard','nuclear','factory','camp'].includes(id);
 showCommander(id==='camp'&&existing);
 if(id==='camp')text('purpose','Train up to '+(skill.batch||reinforcements)+' per batch at 2 each. Keep 100 civilians. Each level adds 500 slots.');
 showTraining(id==='camp'&&!!existing);
}
el('airportAccess').onclick=()=>{
 workshop.close();openDiplomacy();el('exportGoods').click();
};
el('build').onclick=()=>openBuildings();
el('strength').onclick=()=>openBuildings(true);
el('closeBuild').onclick=()=>workshop.close();
el('construct').onclick=()=>beginPlacement();
el('placeCancel').onclick=cancelPlacement;
el('placeCenter').onclick=placeAtCenter;

function isPlacing(){return !!placement}
function beginPlacement(moving){
 workshop.close();
 if(!site||!owned.has(site.id)||kind==='shipyard'&&!tech.shipyard)return;
 placement={id:kind,origin:site,moving,training:trainingView};
 el('game').classList.add('placeActive');
 el('placeToolbar').hidden=false;
 el('placeModel').src=structures[kind][3];
 text('placeName',(moving?'Move ':'Place ')+structures[kind][0]+(moving?' · LV '+moving.level:' · '+formatCount(buildCost(kind))));
 el('placeCenter').title='Place near the center in an empty spot in '+site.n;
 placeHint();
 el('placeCenter').focus({preventScroll:true});
 const {x,y}=moving||{x:site.x/4,y:site.y/4};
 const p=cam.worldToScreen(x,y);
 if(cam.scale<10||p.x<0||p.y<0||p.x>cam.vw||p.y>cam.vh)fly(x,y,Math.max(cam.scale,20));
 else render();
}
function cancelPlacement(){
 if(!placement)return;
 placement=placePointer=null;
 el('game').classList.remove('placeActive');
 el('placeToolbar').hidden=true;
 el('build').focus({preventScroll:true});
 render();
}
function placeHint(result){
 const message=result?.error|| (result?.upgrade
  ?'LV '+(result.upgrade.level+1)+' · Price '+formatCount(upgradeCost(result.upgrade))+' · Owned '+formatCount(treasury)
  :placement.id==='mine'?minerals[oreOf(result?.region||placement.origin)]+' · Pick an empty spot in your territory'
  :placement.moving?'Tap an empty spot in your territory to move the building.':'Tap a gold province to build. Place over the same type to upgrade.');
 const hint=el('placeHint');
 if(hint.textContent!==message)hint.textContent=message;
 hint.classList.toggle('placeError',!!result?.error);
}
function lotAt(point,distance,ignore){
 for(const [id,items] of sites){
  const building=items.find(item=>item!==ignore&&Math.abs(point.x-item.x)<distance&&Math.abs(point.y-item.y)<distance);
  if(building)return {region:regions[id],building};
 }
}
function planBuilding(x,y){
 const point=cam.screenToWorld(x,y);
 if(cam.scale<=borderStart())return {error:'Zoom in to choose a location.'};
 const region=regionAt(x,y);
 if(!region||!owned.has(region.id))return {error:'Choose land in a gold province.'};
 const {id,moving}=placement;
 const target=lotAt(point,lotSize/2);
 if(!moving&&target?.building.id===id&&owned.has(target.region.id)){
  if(maxLevel(target.building))return {error:structures[id][0]+' at maximum level.'};
  const cost=upgradeCost(target.building);
  if(treasury<cost)return {error:'Price '+formatCount(cost)+' · Need '+formatCount(cost-treasury)};
  return {region:target.region,point:target.building,upgrade:target.building};
 }
 if(lotAt(point,lotSize,moving))return {error:'Another building is in the way. Choose an empty spot.'};
 if(!moving&&treasury<buildCost(id))return {error:'Need '+formatCount(buildCost(id)-treasury)+' more to build.'};
 return {region,point};
}
function buildingClick(x,y){
 if(placement){
  settleIncome();
  const plan=planBuilding(x,y);
  if(plan.error){placeHint(plan);notice(plan.error)}
  else commitBuilding(plan);
  return true;
 }
 if(cam.scale<=borderStart())return false;
 const target=lotAt(cam.screenToWorld(x,y),lotSize/2);
 if(!target||!owned.has(target.region.id))return false;
 openBuildings(false,target.region,target.building);
 return true;
}
function commitBuilding({region,point,upgrade}){
 const {id,moving,origin,training}=placement;
 if(!owned.has(region.id)||!owned.has(origin.id))return cancelPlacement();
 const building=upgrade||moving||{id,level:1};
 if(upgrade){if(!upgradeBuilding(upgrade))return}
 else{
  if(!moving){
   const price=buildCost(id);
   if(treasury<price){placeHint({error:'Need '+formatCount(price-treasury)+' more to build.'});return}
   treasury-=price;
  }else{
   const rest=sites.get(origin.id).filter(b=>b!==moving);
   if(rest.length)sites.set(origin.id,rest);else sites.delete(origin.id);
  }
  building.x=point.x;building.y=point.y;
  if(!sites.has(region.id))sites.set(region.id,[]);
  sites.get(region.id).push(building);
 }
 if(id==='house'&&!moving&&!upgrade)addHousing();
 if(id==='lab'&&!moving&&!upgrade)accrueResearch(performance.now(),true);
 cancelPlacement();
 if(!selected||owned.has(selected.id))choose(region,false);
 else update();
 notice((upgrade?'Upgrade ':moving?'Move ':'Build ')+structures[id][0]+' · LV '+building.level+' · '+region.n);
 if(training&&id==='camp')openBuildings(true,region,building);
}
// The keyboard shortcut searches outward in boundary units. Never auto-upgrade.
function placeAtCenter(){
 if(!placement)return;
 const {origin:r,moving}=placement;
 const [left,top,right,bottom]=r.box;
 const maxRadius=Math.max(right-left,bottom-top);
 for(let radius=0;radius<=maxRadius;radius++){
  for(let dy=-radius;dy<=radius;dy++){
   const step=Math.abs(dy)===radius?1:2*radius;
   for(let dx=-radius;dx<=radius;dx+=step){
    const x=r.x+dx,y=r.y+dy;
    if(x<left||x>=right||y<top||y>=bottom||!cam.isLand(x/4,y/4))continue;
    const point={x:x/4,y:y/4};
    if(lotAt(point,lotSize,moving)||!hit.isPointInPath(r.path,x,y,'evenodd'))continue;
    settleIncome();commitBuilding({region:r,point});
    if(isPlacing())return;
    fly(point.x,point.y,Math.max(20,cam.scale));
    return;
   }
  }
 }
 placeHint({error:'No space at the center. Tap elsewhere or cancel.'});
}
el('map').addEventListener('pointermove',e=>{
 if(!placement||e.pointerType==='touch')return;
 const rect=el('map').getBoundingClientRect();
 placePointer={x:e.clientX-rect.left,y:e.clientY-rect.top};render();
});
el('map').addEventListener('pointerleave',()=>{
 if(placement&&placePointer){placePointer=null;placeHint();render()}
});
function drawBuildings(ctx){
 if(cam.scale<=borderStart()&&!placement)return;
 const side=lotSize*cam.scale;
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.textAlign='center';ctx.textBaseline='middle';
 function drawLot({x,y},id,level,preview){
  const left=x-side/2,top=y-side/2;
  if(left>=cam.vw||top>=cam.vh||left+side<0||top+side<0)return;
  const sprite=sprites[id];
  if(preview){
   ctx.fillStyle=preview.error?'#ee474c80':preview.upgrade?'#ffce5288':'#39eaaca1';
   ctx.fillRect(left,top,side,side);
  }
  if(sprite.naturalWidth)ctx.drawImage(sprite,left,top,side,side*7/8);
  if(side>=17){
   const compact=side<35;
   const h=compact?11:15,w=compact?16:Math.min(side,42);
   ctx.fillStyle='#102638';ctx.fillRect(x-w/2,top+side-h,w,h);
   ctx.fillStyle=level>1?'#ffda71':'#fff7e4';
   ctx.font='bold '+(compact?10:12)+'px monospace';
   ctx.fillText((compact?'':'LV ')+level,x,top+side-h/2+1,w-2);
  }
  if(preview){
   ctx.lineWidth=2;
   ctx.strokeStyle=preview.error?'#ee474c':preview.upgrade?'#ffda52':'#046852';
   ctx.strokeRect(left+1,top+1,side-2,side-2);
  }
 }
 if(cam.scale>borderStart()){
  for(const items of sites.values())for(const b of items){
   ctx.globalAlpha=placement?.moving===b ? .4 : 1;
   const pos=cam.worldToScreen(b.x,b.y);
   drawLot(pos,b.id,b.level);
   if(placement&&!placement.moving&&placement.id===b.id&&side>=30){
    const price=maxLevel(b)?'MAX':formatCount(upgradeCost(b));
    ctx.fillStyle='#102638';ctx.fillRect(pos.x-side/2,pos.y-side/2,side,15);
    ctx.fillStyle=treasury>=upgradeCost(b)||maxLevel(b)?'#ffda71':'#ff9986';
    ctx.font='bold 12px monospace';ctx.fillText(price,pos.x,pos.y-side/2+8,side-2);
   }
  }
 }
 if(placement&&placePointer){
  const result=planBuilding(placePointer.x,placePointer.y);
  placeHint(result);
  if(cam.scale>borderStart()){
   const p=result.upgrade?cam.worldToScreen(result.point.x,result.point.y):placePointer;
   ctx.globalAlpha=result.error ? .6 : .9;
   drawLot(p,placement.id,result.upgrade?result.upgrade.level+1:placement.moving?.level||1,result);
  }
 }
 ctx.restore();
}
