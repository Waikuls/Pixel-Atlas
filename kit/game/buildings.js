'use strict';
const startingTroops=1000,captureCost=balance.captureTroops,reinforcements=500;
let troops=startingTroops;
const sites=new Map();
const workshop=el('construction');
const structures={
 house:['House','Community','Adds 250 civilians per level','assets/buildings/house.png'],
 fort:['Fort','Military','A fortified lookout for the province.','assets/buildings/fort.png'],
 camp:['Barracks','Military','Train up to 500 civilians at a time. Adds 500 troop slots per level','assets/buildings/camp.png'],
 factory:['Factory','Industry','Produces goods for the province.','assets/buildings/factory.png'],
 mine:['Mine','Resources','Supplies ore and raw materials to factories.','assets/buildings/mine.png'],
 lab:['Research Lab','Science','Research infantry, armor, tanks, shipyards and nuclear technology.','assets/buildings/lab.png'],
 nuclear:['Nuclear Plant','Energy','Produces nuclear resources after research.','assets/buildings/nuclear.png'],
 shipyard:['Shipyard','Transport','Build ships to move troops between coastal provinces.','assets/buildings/shipyard.png'],
 airport:['Airport','Transport','Export resources to other countries through Diplomacy.','assets/buildings/airport.png']
};
const maxCamp=5;
let commander='shion',commanderName='Shion',skill={};
let site,kind,designBuilding;
function copies(id){
 let count=0;
 for(const buildings of sites.values())for(const b of buildings)if(b.id===id)count++;
 return count;
}
const buildPrice=id=>balance.price(id,copies(id));
const upgradeCost=b=>balance.upgrade(b.level,copies(b.id));
const maxLevel=b=>b.id==='camp'&&b.level>=maxCamp;
function upgradeBuilding(b){
 if(maxLevel(b)||treasury<upgradeCost(b))return false;
 treasury-=upgradeCost(b);
 b.level++;
 if(b.id==='house')civilians+=250;
 if(b.id==='camp'&&b.level===maxCamp&&skill!==marshalSkills[commander]){
  skill=marshalSkills[commander];
  publish('Military','Barracks reached LV 5 · '+commanderName+'’s skill is active');
 }
 return true;
}
function showCommander(camp){
 el('marshalCard').hidden=!camp;
 if(!camp)return;
 const enabled=skill===marshalSkills[commander];
 text('commanderName','Marshal '+commanderName+' · Barracks LV '+camp.level+' / '+maxCamp);
 text('commanderSkill',(enabled?'Skill active · ':'Skill at barracks LV 5 · ')+marshalSkills[commander].text);
}
function showPrice(){
 const b=designBuilding;
 const price=buildPrice(kind);
 const saving=site&&treasury<price;
 el('savings').hidden=!saving;
 if(saving){
  text('savingsTotal',formatCount(treasury)+' / '+formatCount(price));
  text('savingsTime','Funds in '+savingsTime(price));
  el('savingsProgress').max=price;el('savingsProgress').value=treasury;
  el('savings').title='At current income of +'+formatCount(income())+'/min';
 }
 if(site){
  text('construct',treasury<price?'Need '+formatCount(price-treasury)+' more':'Place '+structures[kind][0]+' · '+formatCount(price));
  el('construct').disabled=treasury<price||kind==='shipyard'&&!tech.shipyard;
 }
 text('budget',site?'Treasury '+formatCount(treasury):'');
 el('upgradeSite').hidden=!b||b.id==='camp';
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
 const price=document.createElement('small');price.className='buildPrice';
 card.append(img,caption,price);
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

// The land footprint is independent of the icon size and the camera.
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
 designBuilding=existing;showPrice();infrastructure.describe(existing);
 text('siteName',site?site.n+' · '+site.country+' · '+items.length+' Buildings':'Preview buildings before planting your flag');
 for(const b of el('catalog').children){
  const has=items.some(item=>item.id===b.dataset.type);
  b.setAttribute('aria-pressed',b.dataset.type===id);
  b.classList.toggle('built',has);
  const cost=formatCount(buildPrice(b.dataset.type));
  b.querySelector('.buildPrice').textContent=cost;
  b.setAttribute('aria-label',structures[b.dataset.type][0]+(has?' Built':'')+' · '+cost);
 }
 el('model').src=src;
 const count=copies(id);
 text('sector',category+' · '+count+' owned');
 text('priceCurve','Build ×'+balance.factor(count+1).toFixed(1)+(count?' · Upgrade ×'+balance.factor(count).toFixed(1):'')+' · Max ×2.5');
 text('buildingName',name+(existing?' · LV '+existing.level:''));
 text('purpose',desc);
 text('siteStatus',!site?'Plant your flag to start building.':id==='camp'?'Troops '+troops.toLocaleString('en-US')+' / '+formatCount(troopLimit())+' troops':'Place over the same building type to upgrade.');
 if(!site)text('construct','Choose province');
 el('placeMove').hidden=!existing;
 text('placeMove',inspected===existing?'Move this building':'Move last building');
 el('placeMove').onclick=()=>beginPlacement(existing);
 const locked=site&&id==='shipyard'&&!tech.shipyard;
 if(!site)el('construct').disabled=false;
 if(locked)text('siteStatus','Research shipyards at the lab first.');
 el('airportAccess').hidden=id!=='airport'||!hasBuilding(id)||!rivals.length;
 el('labAccess').hidden=!hasBuilding('lab')||!['lab','shipyard','nuclear','factory','camp'].includes(id);
 showCommander(id==='camp'&&existing);
 if(id==='camp')text('purpose','Train up to '+(skill.batch||reinforcements)+' civilians per batch. Each level adds 500 troop slots.');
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
 placement.center=centerPlan();
 text('placeCenter','Place at center');
 el('placeCenter').disabled=!placement.center;
 el('game').classList.add('placeActive');
 el('placeToolbar').hidden=false;
 el('placeModel').src=structures[kind][3];
 text('placeName',(moving?'Move ':'Place ')+structures[kind][0]+(moving?' · LV '+moving.level:''));
 el('placeCenter').title='Place near the center in an empty spot in '+site.n;
 placeHint();
 el('placeCenter').focus({preventScroll:true});
 const {x,y}=moving||placement.center?.point||{x:site.x/4,y:site.y/4};
 const p=cam.worldToScreen(x,y);
 if(cam.scale<18||p.x<0||p.y<0||p.x>cam.vw||p.y>cam.vh)fly(x,y,Math.max(cam.scale,20));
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
  :placement.pin?(placement.moving?'Free move':'Cost '+formatCount(buildPrice(placement.id)))+' · Choose another spot or confirm here.'
  :placement.moving?'Moving is free. Preview the income change before placing.':'Cost '+formatCount(buildPrice(placement.id))+' · Link nearby buildings for extra income.');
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
 // A larger sprite can be tapped for an upgrade inside its blocked area.
 // Empty, valid land beside it must still place a new building.
 const marker=!moving&&lotAt(point,lotSize)&&buildingAtScreen(x,y);
 const onLot=marker&&!marker.partner&&marker.item.id===id&&
   Math.max(Math.abs(point.x-marker.item.x),Math.abs(point.y-marker.item.y))<lotSize;
 const target=onLot?{region:regions[marker.region],building:marker.item}:lotAt(point,lotSize/2);
 if(!moving&&target?.building.id===id&&owned.has(target.region.id)){
  if(maxLevel(target.building))return {error:'Barracks at maximum level.'};
  const cost=upgradeCost(target.building);
  if(treasury<cost)return {error:'Price '+formatCount(cost)+' · Need '+formatCount(cost-treasury)};
  return {region:target.region,point:target.building,upgrade:target.building};
 }
 if(infrastructure.hubAt(point,lotSize)||lotAt(point,lotSize,moving))return {error:'Another building is in the way. Choose an empty spot.'};
 return {region,point};
}
function buildingClick(x,y,touch){
 if(placement){
  settleIncome();
  const plan=planBuilding(x,y);
  if(touch){
   // Touch has no hover. Keep the chosen point anchored while panning.
   placePointer=null;
   placement.pin=cam.screenToWorld(x,y);
   text('placeCenter',plan.upgrade?'Upgrade here':'Confirm here');
   el('placeCenter').disabled=!!plan.error;
   if(plan.error)notice(plan.error);
   render();return true;
  }
  if(plan.error){placeHint(plan);notice(plan.error)}
  else commitBuilding(plan);
  return true;
 }
 if(cam.scale<=borderStart())return false;
 const marker=buildingAtScreen(x,y,touch);
 if(!marker)return false;
 if(marker.count>1)fly(marker.item.x,marker.item.y,22);
 else if(marker.partner)openDiplomacy(marker.partner);
 else openBuildings(false,regions[marker.region],marker.item);
 return true;
}
function commitBuilding({region,point,upgrade}){
 const {id,moving,origin,training}=placement;
 if(!owned.has(region.id)||!owned.has(origin.id))return cancelPlacement();
 const building=upgrade||moving||{id,level:1};
 if(upgrade){if(!upgradeBuilding(upgrade))return}
 else{
  if(!moving){
   const price=buildPrice(id);
   if(treasury<price){notice('Not enough funds.');return}
   treasury-=price;
  }
  if(moving){
   const rest=sites.get(origin.id).filter(b=>b!==moving);
   if(rest.length)sites.set(origin.id,rest);else sites.delete(origin.id);
  }
  building.x=point.x;building.y=point.y;
  if(!sites.has(region.id))sites.set(region.id,[]);
  sites.get(region.id).push(building);
  infrastructure.connect(building);
 }
 if(id==='house'&&!moving&&!upgrade)civilians+=250;
 cancelPlacement();
 if(!selected||owned.has(selected.id))choose(region,false);
 else update();
 notice((upgrade?'Upgrade ':moving?'Move ':'Build ')+structures[id][0]+' · LV '+building.level+' · '+region.n);
 if(training&&id==='camp')openBuildings(true,region,building);
}
// The keyboard shortcut searches outward in boundary units. Never auto-upgrade.
function placeAtCenter(){
 if(!placement)return;
 settleIncome();
 const plan=placement.pin?placementPlan():placement.center;
 if(!plan||plan.error){notice(plan?.error||'No space at the center. Choose a different spot.');return}
 const {x,y}=plan.point;
 commitBuilding(plan);
 fly(x,y,Math.max(20,cam.scale));
}
function centerPlan(){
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
    if(infrastructure.hubAt(point,lotSize)||lotAt(point,lotSize,moving)||!hit.isPointInPath(r.path,x,y,'evenodd'))continue;
    return {region:r,point};
   }
  }
 }
}
function placementPlan(){
 if(placement.pin){
  const p=cam.worldToScreen(placement.pin.x,placement.pin.y);
  return planBuilding(p.x,p.y);
 }
 if(placePointer)return planBuilding(placePointer.x,placePointer.y);
 return placement.center||{error:'No space at the center. Choose another spot.'};
}
el('map').addEventListener('pointermove',e=>{
 if(!placement||e.pointerType==='touch')return;
 if(placement.pin){
  placement.pin=null;
  text('placeCenter','Place at center');
  el('placeCenter').disabled=!placement.center;
 }
 const rect=el('map').getBoundingClientRect();
 placePointer={x:e.clientX-rect.left,y:e.clientY-rect.top};render();
});
el('map').addEventListener('pointerleave',()=>{
 if(placement&&placePointer){placePointer=null;placeHint();render()}
});
// Draw in CSS pixels. A minimum readable size avoids sub-pixel sprites at
// province zoom. Shrink close neighbors before allowing their edges to touch.
function buildingSize(){
 return Math.round(limit(28+cam.scale*2.3,32,112));
}
function buildingLayout(plan){
 const markers=new Map();
 if(cam.scale<=borderStart())return markers;
 const size=buildingSize(),overview=cam.scale<5&&!placement;
 function add(item,region,partner){
  const {x,y}=cam.worldToScreen(item.x,item.y);
  if(x<-size||y<-size||x>cam.vw+size||y>cam.vh+size)return;
  const marker={item,x,y,region,partner,side:overview?32:size,count:1};
  for(const other of markers.values()){
   const dx=Math.abs(x-other.x),dy=Math.abs(y-other.y);
   if(dx>=size+9||dy>=size+9)continue;
   if(overview&&Math.max(dx,dy)<32){
    other.count++;return;
   }
   // The sprite corners are transparent. Leave room for the rest of the art.
   const spacing=Math.max(32,Math.floor(Math.max(dx,dy)+(placement?-9:.35*Math.min(dx,dy))));
   marker.side=Math.min(marker.side,spacing);
   other.side=Math.min(other.side,spacing);
  }
  markers.set(item,marker);
 }
 for(const [region,items] of sites)for(const b of items)add(b,region);
 if(cam.scale>=5)for(const p of rivals)add(p.hub,p.region.id,p);
 if(plan?.point&&!plan.upgrade)add(plan.point,plan.region.id);
 return markers;
}
function buildingAtScreen(x,y,touch=false){
 let best,distance=Infinity;
 for(const marker of buildingLayout().values()){
  const half=Math.max(marker.side/2,touch?22:0);
  const dx=x-marker.x,dy=y-marker.y,d=dx*dx+dy*dy;
  if(Math.abs(dx)<=half&&Math.abs(dy)<=half&&d<distance){
   best=marker;distance=d;
  }
 }
 return best;
}
function drawBuildings(ctx,result,markers){
 if(cam.scale<=borderStart()&&!placement)return;
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.textAlign='center';ctx.textBaseline='middle';
 function drawLot({x,y,side,count},id,level,preview){
  const left=x-side/2,top=y-side/2;
  if(left>=cam.vw||top>=cam.vh||left+side<0||top+side<0)return;
  const sprite=sprites[id];
  if(preview){
   ctx.fillStyle=preview.error?'#ee474c80':preview.upgrade?'#ffce5288':'#39eaaca1';
   ctx.fillRect(left,top,side,side);
  }
  if(sprite.naturalWidth)ctx.drawImage(sprite,left,top,side,side*7/8);
  const group=count>1;
  if(group||level>1||side>=48){
   const compact=side<48;
   const h=compact?12:15,w=compact?(group?27:18):42;
   ctx.fillStyle='#102638';ctx.fillRect(x-w/2,top+side-h,w,h);
   ctx.fillStyle=group||level>1?'#ffda71':'#fff7e4';
   ctx.font='bold '+(compact?10:12)+'px monospace';
   ctx.fillText(group?'×'+count:(compact?'':'LV ')+level,x,top+side-h/2+1,w-2);
  }
  if(preview){
   ctx.lineWidth=2;
   ctx.strokeStyle=preview.error?'#ee474c':preview.upgrade?'#ffda52':'#046852';
   ctx.strokeRect(left+1,top+1,side-2,side-2);
  }
 }
 const ordered=[...markers.values()].sort((a,b)=>a.y-b.y);
 for(const marker of ordered){
  const {item:b,x,y,side,partner}=marker;
  if(b===result?.point)continue;
  ctx.globalAlpha=placement?.moving===b ? .4 : 1;
  drawLot(marker,b.id,b.level||1);
  if(partner){
   const title=partner.region.cc+(side<48?'':partner.war?' · Closed':' · Trade');
   ctx.font='bold 12px monospace';
   const w=ctx.measureText(title).width+12;
   ctx.fillStyle='#152939';ctx.fillRect(x-w/2,y-side/2-19,w,18);
   ctx.fillStyle=partner.war?'#ff9b82':'#ffe28a';ctx.fillText(title,x,y-side/2-10);
  }else if(placement&&!placement.moving&&placement.id===b.id){
   const price=maxLevel(b)?'MAX':formatCount(upgradeCost(b));
   ctx.fillStyle='#102638';ctx.fillRect(x-side/2,y-side/2,side,15);
   ctx.fillStyle=treasury>=upgradeCost(b)||maxLevel(b)?'#ffda71':'#ff9986';
   ctx.font='bold 12px monospace';ctx.fillText(price,x,y-side/2+8,side-2);
  }
 }
 if(placement){
  placeHint(result);
  if(placement.pin)el('placeCenter').disabled=!!result.error;
  const point=result.point||placement.pin;
  const p=point?cam.worldToScreen(point.x,point.y):placePointer;
  if(p&&cam.scale>borderStart()){
   ctx.globalAlpha=result.error ? .6 : .9;
   drawLot(markers.get(point)||{...p,side:buildingSize()},placement.id,result.upgrade?result.upgrade.level+1:placement.moving?.level||1,result);
  }
 }
 ctx.restore();
}
