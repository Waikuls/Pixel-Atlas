'use strict';
const startingTroops=1000,reinforcements=500;
let troops=startingTroops;
const sites=new Map(),builtLots=new Set();
const workshop=el('construction');
const structures={
 house:['House','Community','Adds 250 civilians per level','assets/buildings/house.png'],
 fort:['Fort','Military','A fortified lookout for the province.','assets/buildings/fort.png'],
 camp:['Barracks','Military','Train up to 500 civilians at a time. Adds 500 troop slots per level','assets/buildings/camp.png'],
 factory:['Factory','Industry','Produces goods for the province.','assets/buildings/factory.png'],
 mine:['Mine','Resources','Supplies ore and raw materials to factories.','assets/buildings/mine.png'],
 lab:['Research Lab','Science','Research infantry, armor, tanks, shipyards and nuclear technology.','assets/buildings/lab.png'],
 nuclear:['Nuclear Plant','Energy','Research and produce a unit. Each strike costs 6,000. The highest plant level sets the national cooldown.','assets/buildings/nuclear.png'],
 shipyard:['Shipyard','Transport','Build near a coastal dock. Includes one ship. Cargo ships connect ports 300 km or more apart.','assets/buildings/shipyard.png'],
 airport:['Airport','Transport','Flights serve airports 600 km or more away. Also enables exports in Diplomacy.','assets/buildings/airport.png'],
 sam:['SAM','Defense','Automatically blocks one strike entering the blue circle. Each SAM recharges separately.','assets/buildings/sam.png']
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
const upgradeCost=b=>balance.upgrade(b.level,copies(b.id),b.id);
const maxLevel=b=>b.level>=(b.id==='camp'?maxCamp:cooldowns[b.id]?.length??Infinity);
function activateCommander(b){
 if(b.id==='camp'&&b.level===maxCamp&&skill!==marshalSkills[commander]){
  skill=marshalSkills[commander];
  publish('Military','Barracks reached LV 5 · '+commanderName+'’s skill is active');
 }
}
function upgradeBuilding(b){
 if(maxLevel(b)||treasury<upgradeCost(b))return false;
 treasury-=upgradeCost(b);
 b.level++;
 if(b.id==='house')civilians+=250;
 activateCommander(b);
 return true;
}
function marshalPassive(){
 return (skill===marshalSkills[commander]?'Skill active · ':'Skill at barracks LV 5 · ')+marshalSkills[commander].text;
}
function showCommander(camp){
 el('marshalCard').hidden=!camp;
 if(!camp)return;
 text('commanderName','Marshal '+commanderName+' · Barracks LV '+camp.level+' / '+maxCamp);
 text('commanderSkill',marshalPassive());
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
 if(cooldowns[b.id])text('siteStatus',cooldownStatus(b));
 if(b.id==='shipyard')text('siteStatus',!tech.shipyard?'Cargo port owned. Research shipyards to build ships.':!portOfDeparture()?'Capture a coastal province to sail.':tech.ships?'Ships ready '+tech.ships+' · See Available for coastal targets.':'Ships away. Build another in Research or wait for a return.');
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

// Four construction cells per terrain pixel, matching the province grid.
// The larger of two setbacks applies between their outside edges.
const lots={
 house:   {w:5, h:5, gap:1},
 fort:    {w:8, h:8, gap:2},
 camp:    {w:7, h:6, gap:2},
 factory: {w:9, h:8, gap:2},
 mine:    {w:9, h:6, gap:2},
 lab:     {w:6, h:6, gap:2},
 nuclear: {w:10,h:9, gap:3},
 sam:     {w:8, h:7, gap:2},
 shipyard:{w:10,h:6, gap:2},
 airport: {w:18,h:10,gap:4}
};
function lotLabel(id){
 const {w,h,gap}=lots[id];
 return w+' × '+h+' tiles · '+gap+'-tile gap';
}
let inspected,placement,placePointer,trainingView;
el('buildAction').insertAdjacentHTML('beforeend',`
 <button id="terminalAccess" hidden>Transport</button>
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
 designBuilding=existing;infrastructure.describe(existing);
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
 const curve=cooldowns[id]?' · Max LV '+cooldowns[id].length:(count?' · Upgrade ×'+balance.factor(count).toFixed(1):'')+' · Max ×2.5';
 text('priceCurve','Build ×'+balance.factor(count+1).toFixed(1)+curve);
 text('lotInfo',lotLabel(id));
 text('buildingName',name+(existing?' · LV '+existing.level:''));
 text('purpose',desc);
 text('siteStatus',!site?'Plant your flag to start building.':id==='camp'?'Troops '+troops.toLocaleString('en-US')+' / '+formatCount(troopLimit())+' troops':'Place over the same building type to upgrade.');
 if(site&&cooldowns[id])text('siteStatus',cooldownStatus(existing||{id,level:1}));
 if(!site)text('construct','Choose province');
 el('placeMove').hidden=!existing;
 text('placeMove',inspected===existing?'Move this building':'Move last building');
 el('placeMove').onclick=()=>beginPlacement(existing);
 const locked=site&&id==='shipyard'&&!tech.shipyard;
 if(!site)el('construct').disabled=false;
 if(locked)text('siteStatus','Research shipyards at the lab first.');
 el('terminalAccess').hidden=!cargo.minimum[id]||!site;
 if(id==='shipyard'&&!locked&&site&&!site.port)text('siteStatus','Choose a coastal province for a shipyard.');
 el('airportAccess').hidden=id!=='airport'||!hasBuilding(id)||!rivals.length;
 el('labAccess').hidden=!hasBuilding('lab')||!['lab','shipyard','nuclear','factory','camp'].includes(id);
 showCommander(id==='camp'&&existing);
 if(id==='camp')text('purpose','Train up to '+(skill.batch||reinforcements)+' civilians per batch. Each level adds 500 troop slots.');
 showTraining(id==='camp'&&!!existing);
 showPrice();
}
el('airportAccess').onclick=()=>{
 workshop.close();openDiplomacy(cargo.airPartner());el('exportGoods').click();
};
el('build').onclick=()=>openBuildings();
el('strength').onclick=()=>openBuildings(true);
el('closeBuild').onclick=()=>workshop.close();
el('construct').onclick=()=>beginPlacement();
el('placeCancel').onclick=cancelPlacement;
el('placeCenter').onclick=placeAtCenter;

function isPlacing(){return !!placement}
// Aim for 14 CSS pixels per tile. Keep the full lot and gap on small screens.
function placementZoom(id){
 const {w,h,gap}=lots[id];
 const fit=Math.floor(Math.min((board.clientWidth-28)/(w+2*gap),(board.clientHeight-32)/(h+2*gap)));
 return Math.min(Math.max(cam.scale,56),Math.max(4,fit)*4);
}
function beginPlacement(moving){
 workshop.close();
 if(!site||!owned.has(site.id)||!moving&&kind==='shipyard'&&!tech.shipyard)return;
 placement={id:kind,origin:site,moving,training:trainingView};
 placement.center=findLot(site,kind,moving);
 text('placeCenter',placement.id==='shipyard'?'Place near port':'Place at center');
 el('placeCenter').disabled=!placement.center;
 el('game').classList.add('placeActive');
 el('placeToolbar').hidden=false;
 el('placeModel').src=structures[kind][3];
 text('placeName',(moving?'Move ':'Place ')+structures[kind][0]+(moving?' · LV '+moving.level:'')+' · '+lotLabel(kind));
 el('placeCenter').title=(kind==='shipyard'?'Place near the dock in ':'Place near the center in ')+site.n;
 placeHint();
 el('placeCenter').focus({preventScroll:true});
 const {x,y}=moving||placement.center?.point||{x:site.x/4,y:site.y/4};
 const p=cam.worldToScreen(x,y),zoom=placementZoom(kind);
 const {w,h,gap}=lots[kind];
 const insetX=(w/2+gap)*zoom/4,insetY=(h/2+gap)*zoom/4;
 if(cam.scale!==zoom||p.x<insetX||p.y<insetY||p.x>cam.vw-insetX||p.y>cam.vh-insetY)fly(x,y,zoom);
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
function placeHint(result=placementPlan()){
 const message=result?.error|| (result?.upgrade
  ?'LV '+(result.upgrade.level+1)+' · Price '+formatCount(upgradeCost(result.upgrade))+' · Owned '+formatCount(treasury)
  :cargo.minimum[placement.id]&&result?.region?(placement.moving?'Free move':'Cost '+formatCount(buildPrice(placement.id)))+' · '+cargo.preview(result,placement.id,placement.moving)
  :placement.pin?(placement.moving?'Free move':'Cost '+formatCount(buildPrice(placement.id)))+' · Choose another spot or confirm here.'
  :placement.moving?'Moving is free. Preview the income change before placing.':'Cost '+formatCount(buildPrice(placement.id))+(cargo.minimum[placement.id]?' · '+(placement.id==='shipyard'?'Coastal ports':'Airports')+' · Min '+cargo.minimum[placement.id]+' km':' · Link nearby buildings for extra income.'));
 const hint=el('placeHint');
 if(hint.textContent!==message)hint.textContent=message;
 hint.classList.toggle('placeError',!!result?.error);
}
function requiredGap(a,b){return Math.max(lots[a].gap,lots[b].gap)}
function lotAt(point){
 for(const [id,items] of sites)for(const building of items){
  const {w,h}=lots[building.id];
  if(Math.abs(point.x-building.x)*8<w&&Math.abs(point.y-building.y)*8<h)return {region:regions[id],building};
 }
}
function snapLot(point,id){
 const {w,h}=lots[id];
 return {x:(Math.round(point.x*4-w/2)+w/2)/4,y:(Math.round(point.y*4-h/2)+h/2)/4};
}
function lotError(region,point,id,moving,neighbors=builtLots){
 const {w,h}=lots[id];
 if(id==='shipyard'){
  if(!region.port)return 'Shipyards require a coastal province.';
  const water=cargo.dock(region);
  if(Math.hypot(water.x-point.x,water.y-point.y)>8)return 'Build near the coastal dock or use the port button.';
 }
 if(!borders.containsRect(region,point.x*4-w/2,point.y*4-h/2,w,h))
  return 'The whole lot must fit inside one gold province.';
 // The same lot, border and setback rules apply to every owner.
 for(const b of neighbors){
  if(b===moving)continue;
  if(Math.abs(point.x-b.x)>6||Math.abs(point.y-b.y)>6)continue;
  const other=lots[b.id],space=requiredGap(id,b.id);
  const dx=Math.abs(point.x-b.x)*4-(w+other.w)/2;
  const dy=Math.abs(point.y-b.y)*4-(h+other.h)/2;
  if(Math.max(dx,dy)<space)return 'Leave a '+space+'-tile gap from the '+structures[b.id][0]+'.';
 }
}
function planBuilding(x,y){
 if(cam.scale<=borderStart())return {error:'Zoom in to choose a location.'};
 const {id,moving}=placement;
 const cursor=cam.screenToWorld(x,y);
 const target=moving?null:lotAt(cursor);
 if(target?.building.id===id&&owned.has(target.region.id)){
  const b=target.building,cost=upgradeCost(b);
  if(maxLevel(b))return {point:b,error:structures[id][0]+' at maximum level.'};
  if(treasury<cost)return {point:b,error:'Price '+formatCount(cost)+' · Need '+formatCount(cost-treasury)};
  return {region:target.region,point:b,upgrade:b};
 }
 const point=snapLot(cursor,id);
 const region=regionAt(x,y);
 if(!region||!owned.has(region.id))return {point,error:'Choose land in a gold province.'};
 return {region,point,error:lotError(region,point,id,moving)};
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
 if(marker.count>1)fly(marker.item.x,marker.item.y,Math.max(22,cam.scale*2));
 else if(marker.partner)openDiplomacy(marker.partner);
 else openBuildings(false,regions[marker.region],marker.item);
 return true;
}
function addToProvince(region,b){
 if(!sites.has(region.id))sites.set(region.id,[]);
 sites.get(region.id).push(b);
 builtLots.add(b);
 infrastructure.connect(b);
}
function inheritBuildings(region,buildings){
 for(const b of buildings){
  // Transfer the existing lot, keeping coordinates and upgrades. Foreign
  // terminal references must expire, even if this becomes a domestic route.
  const building={id:b.id,level:b.level,x:b.x,y:b.y};
  addToProvince(region,building);
  if(b.id==='house')civilians+=250*b.level;
  activateCommander(building);
 }
 if(workshop.open)selectDesign(kind);
 if(lab.open)showProjects();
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
  addToProvince(region,building);
  if(cargo.minimum[id])cargo.sync(building);
 }
 if(id==='house'&&!moving&&!upgrade)civilians+=250;
 if(id==='shipyard'&&!moving&&!upgrade)tech.ships++;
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
 const {x,y}=plan.point,zoom=placementZoom(placement.id);
 commitBuilding(plan);
 fly(x,y,zoom);
}
function findLot(r,id,moving,anchor,limitRadius=Infinity){
 const {w,h}=lots[id];
 const [left,top,right,bottom]=r.box;
 if(id==='shipyard'&&!r.port)return;
 const center=snapLot(id==='shipyard'?cargo.dock(r):anchor||{x:r.x/4,y:r.y/4},id);
 const maxRadius=id==='shipyard'?32:Math.min(limitRadius,Math.max(right-left,bottom-top));
 const range=maxRadius/4+6;
 const neighbors=[...builtLots].filter(b=>Math.abs(b.x-center.x)<=range&&Math.abs(b.y-center.y)<=range);
 if(right-left>=w&&bottom-top>=h&&r.size>=w*h){
  for(let radius=0;radius<=maxRadius;radius++){
   for(let dy=-radius;dy<=radius;dy++){
    const step=Math.abs(dy)===radius?1:2*radius;
    for(let dx=-radius;dx<=radius;dx+=step){
     const point={x:center.x+dx/4,y:center.y+dy/4};
     if(lotError(r,point,id,moving,neighbors))continue;
     return {region:r,point};
    }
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
 return placement.center||{error:'No room for this lot. Try another gold province.'};
}
el('map').addEventListener('pointermove',e=>{
 if(!placement||e.pointerType==='touch')return;
 if(placement.pin){
  placement.pin=null;
  text('placeCenter',placement.id==='shipyard'?'Place near port':'Place at center');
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
   if((overview||partner&&partner===other.partner&&region===other.region)&&Math.max(dx,dy)<32){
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
 if(cam.scale>=5)for(const p of rivals){
  if(p.plan)add(p.plan,p.plan.region,p);
  for(const b of p.buildings)add(b,b.region,p);
 }
 if(plan?.region&&!plan.upgrade)add(plan.point,plan.region.id);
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
 const cell=cam.scale/4;
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.textAlign='center';ctx.textBaseline='middle';
 function drawLot({x,y,side,count,partner,item},id,level,preview){
  const lot=lots[id],exact=placement&&!partner;
  const w=exact?lot.w*cell:side,h=exact?lot.h*cell:side;
  const left=x-w/2,top=y-h/2;
  if(left>=cam.vw||top>=cam.vh||left+w<0||top+h<0)return;
  const sprite=sprites[id];
  const width=Math.min(w,h*8/7),height=width*7/8;
  // Keep the pixel art proportional. Extend the apron under the airport.
  if(exact&&id==='airport'){
   ctx.fillStyle='#283949';ctx.fillRect(left,top+h*.53,w,h*.37);
   ctx.fillStyle='#708397';ctx.fillRect(left+cell*.3,top+h*.58,w-cell*.6,h*.26);
   ctx.fillStyle='#fff0ae';
   for(let i=0;i<lots[id].w/2;i++)ctx.fillRect(left+(i*2+.5)*cell,top+h*.69,cell,Math.max(1,cell*.22));
  }
  if(sprite.naturalWidth)ctx.drawImage(sprite,x-width/2,top,width,height);
  if(partner){
   const pending=partner.plan===item;
   const label=pending?(w>=55?'Building':'…'):count>1?'×'+count:w>=75?partner.cc+' · LV '+level:w>=46?partner.cc+' '+level:partner.cc;
   const width=Math.min(w,10+label.length*7);
   ctx.globalAlpha=1;
   ctx.fillStyle='#102638';ctx.fillRect(x-width/2,top+h-14,width,14);
   ctx.fillStyle=pending?'#ffda71':partner.war?'#ff9b82':'#fff7e4';
   ctx.font='bold 11px monospace';
   ctx.fillText(label,x,top+h-6,width-4);
   ctx.fillStyle=partner.color;ctx.fillRect(x-width/2,top+h,width,2);
   return;
  }
  const group=count>1;
  if(group||level>1||h>=30){
   const compact=w<42||h<35;
   const lh=compact?12:15,lw=compact?(group?27:18):42;
   ctx.fillStyle='#102638';ctx.fillRect(x-lw/2,top+h-lh,lw,lh);
   ctx.fillStyle=group||level>1?'#ffda71':'#fff7e4';
   ctx.font='bold '+(compact?10:12)+'px monospace';
   ctx.fillText(group?'×'+count:(compact?'':'LV ')+level,x,top+h-lh/2+1,lw-2);
  }
  if(preview){
   ctx.fillStyle=preview.error?'#eb36465c':preview.upgrade?'#ffc5364a':'#2de7ac40';
   ctx.fillRect(left,top,w,h);
   ctx.lineWidth=2;
   ctx.strokeStyle=preview.error?'#e3283c':preview.upgrade?'#ffda52':'#046852';
   ctx.strokeRect(left+1,top+1,w-2,h-2);
  }
 }
 if(cam.scale>borderStart()){
  // Draw setbacks below all sprites in a single pass so overlaps stay legible.
  if(placement){
   ctx.beginPath();
   for(const items of sites.values())for(const b of items){
    if(placement.moving===b)continue;
    const pos=cam.worldToScreen(b.x,b.y),pad=requiredGap(b.id,placement.id);
    const w=(lots[b.id].w+2*pad)*cell,h=(lots[b.id].h+2*pad)*cell;
    ctx.rect(pos.x-w/2,pos.y-h/2,w,h);
   }
   ctx.fillStyle='#84372038';ctx.fill();
   ctx.strokeStyle='#843720';ctx.lineWidth=1.5;ctx.setLineDash([5,3]);ctx.stroke();ctx.setLineDash([]);
  }
 }
 const ordered=[...markers.values()].sort((a,b)=>a.y-b.y);
 for(const marker of ordered){
  const {item:b,x,y,side,partner}=marker;
  if(b===result?.point)continue;
  const pending=partner&&partner.plan===b;
  ctx.globalAlpha=pending ? .55:placement?.moving===b ? .4 : 1;
  drawLot(marker,b.id,b.level||1);
  if(partner){
   ctx.globalAlpha=1;
   if(transportView.follows(b))continue;
   if(pending){
    const left=x-side/2,top=y+side/2;
    ctx.fillStyle='#11283c';ctx.fillRect(left,top,side,5);
    ctx.fillStyle='#ffda71';ctx.fillRect(left,top,side*limit((matchElapsed()/1000-b.start)/(b.end-b.start),0,1),4);
   }
  }else if(placement&&!placement.moving&&placement.id===b.id){
   const price=maxLevel(b)?'MAX':formatCount(upgradeCost(b));
   const w=lots[b.id].w*cell,top=y-lots[b.id].h*cell/2;
   ctx.fillStyle='#102638';ctx.fillRect(x-w/2,top,w,15);
   ctx.fillStyle=treasury>=upgradeCost(b)||maxLevel(b)?'#ffda71':'#ff9986';
   ctx.font='bold 12px monospace';ctx.fillText(price,x,top+8,w-2);
  }
 }
 if(placement?.id==='shipyard'){
  for(const id of owned){
   const r=regions[id];if(!r.port)continue;
   const water=cargo.dock(r),p=cam.worldToScreen(water.x,water.y);
   ctx.fillStyle='#102d48';ctx.fillRect(p.x-24,p.y-10,48,20);
   ctx.fillStyle='#94ecff';ctx.font='bold 12px monospace';ctx.fillText('Dock',p.x,p.y);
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
