'use strict';
const startingTroops=1000,reinforcements=500;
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
const upgradeCost=b=>100*b.level*b.level;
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
 shipyard:{w:10,h:6, gap:2},
 airport: {w:18,h:10,gap:4}
};
function lotLabel(id){
 const {w,h,gap}=lots[id];
 return w+' × '+h+' tiles · '+gap+'-tile gap';
}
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
 text('lotInfo',lotLabel(id));
 text('buildingName',name+(existing?' · LV '+existing.level:''));
 text('purpose',desc);
 text('siteStatus',!site?'Plant your flag to start building.':id==='camp'?'Troops '+troops.toLocaleString('en-US')+' / '+formatCount(troopLimit())+' troops':'Place over the same building type to upgrade.');
 text('construct',site?'Place '+name:'Choose province');
 el('placeMove').hidden=!existing;
 text('placeMove',inspected===existing?'Move this building':'Move last building');
 el('placeMove').onclick=()=>beginPlacement(existing);
 const locked=site&&id==='shipyard'&&!tech.shipyard;
 el('construct').disabled=!!locked;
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
// Aim for 14 CSS pixels per tile. Keep the full lot and gap on small screens.
function placementZoom(id){
 const {w,h,gap}=lots[id];
 const fit=Math.floor(Math.min((board.clientWidth-28)/(w+2*gap),(board.clientHeight-32)/(h+2*gap)));
 return Math.min(Math.max(cam.scale,56),Math.max(4,fit)*4);
}
function beginPlacement(moving){
 workshop.close();
 if(!site||!owned.has(site.id)||kind==='shipyard'&&!tech.shipyard)return;
 placement={id:kind,origin:site,moving,training:trainingView};
 el('game').classList.add('placeActive');
 el('placeToolbar').hidden=false;
 el('placeModel').src=structures[kind][3];
 text('placeName',(moving?'Move ':'Place ')+structures[kind][0]+(moving?' · LV '+moving.level:'')+' · '+lotLabel(kind));
 el('placeCenter').title='Place near the center in an empty spot in '+site.n;
 placeHint();
 el('placeCenter').focus({preventScroll:true});
 const {x,y}=moving||{x:site.x/4,y:site.y/4};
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
function placeHint(result){
 const message=result?.error|| (result?.upgrade
  ?'LV '+(result.upgrade.level+1)+' · Price '+formatCount(upgradeCost(result.upgrade))+' · Owned '+formatCount(treasury)
  :placement.moving?'Tap an empty spot in your territory to move the building.':'Keep the lot inside a gold province and outside dashed lines. Tap the same type to upgrade.');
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
function lotError(region,point,id,moving){
 const {w,h}=lots[id];
 if(!borders.containsRect(region,point.x*4-w/2,point.y*4-h/2,w,h))
  return 'The whole lot must fit inside one gold province.';
 for(const items of sites.values())for(const b of items){
  if(b===moving)continue;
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
  if(maxLevel(b))return {point:b,error:'Barracks at maximum level.'};
  if(treasury<cost)return {point:b,error:'Price '+formatCount(cost)+' · Need '+formatCount(cost-treasury)};
  return {region:target.region,point:b,upgrade:b};
 }
 const point=snapLot(cursor,id);
 const region=regionAt(x,y);
 if(!region||!owned.has(region.id))return {point,error:'Choose land in a gold province.'};
 return {region,point,error:lotError(region,point,id,moving)};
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
 const target=lotAt(cam.screenToWorld(x,y));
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
  if(moving){
   const rest=sites.get(origin.id).filter(b=>b!==moving);
   if(rest.length)sites.set(origin.id,rest);else sites.delete(origin.id);
  }
  building.x=point.x;building.y=point.y;
  if(!sites.has(region.id))sites.set(region.id,[]);
  sites.get(region.id).push(building);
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
 const {origin:r,moving,id}=placement;
 const {w,h}=lots[id];
 const [left,top,right,bottom]=r.box;
 const center=snapLot({x:r.x/4,y:r.y/4},id);
 const maxRadius=Math.max(right-left,bottom-top);
 if(right-left>=w&&bottom-top>=h&&r.size>=w*h){
  for(let radius=0;radius<=maxRadius;radius++){
   for(let dy=-radius;dy<=radius;dy++){
    const step=Math.abs(dy)===radius?1:2*radius;
    for(let dx=-radius;dx<=radius;dx+=step){
     const point={x:center.x+dx/4,y:center.y+dy/4};
     if(lotError(r,point,id,moving))continue;
     commitBuilding({region:r,point});
     fly(point.x,point.y,placementZoom(id));
     return;
    }
   }
  }
 }
 placeHint({error:'No room for a '+w+' × '+h+' lot in '+r.n+'. Try another gold province.'});
}
el('map').addEventListener('pointerdown',previewLot);
el('map').addEventListener('pointermove',previewLot);
function previewLot(e){
 if(!placement)return;
 const rect=el('map').getBoundingClientRect();
 placePointer={x:e.clientX-rect.left,y:e.clientY-rect.top};render();
}
el('map').addEventListener('pointerleave',()=>{
 if(placement&&placePointer){placePointer=null;placeHint();render()}
});
function drawBuildings(ctx){
 if(cam.scale<=borderStart()&&!placement)return;
 const cell=cam.scale/4;
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.textAlign='center';ctx.textBaseline='middle';
 function drawLot({x,y},id,level,preview){
  const w=lots[id].w*cell,h=lots[id].h*cell;
  const left=x-w/2,top=y-h/2;
  if(left>=cam.vw||top>=cam.vh||left+w<0||top+h<0)return;
  const sprite=sprites[id];
  const width=Math.min(w,h*8/7),height=width*7/8;
  // Keep the pixel art proportional. Extend the apron under the airport.
  if(id==='airport'){
   ctx.fillStyle='#283949';ctx.fillRect(left,top+h*.53,w,h*.37);
   ctx.fillStyle='#708397';ctx.fillRect(left+cell*.3,top+h*.58,w-cell*.6,h*.26);
   ctx.fillStyle='#fff0ae';
   for(let i=0;i<lots[id].w/2;i++)ctx.fillRect(left+(i*2+.5)*cell,top+h*.69,cell,Math.max(1,cell*.22));
  }
  if(sprite.naturalWidth)ctx.drawImage(sprite,x-width/2,top,width,height);
  if(h>=17){
   const compact=w<35||h<30;
   const lh=compact?11:15,lw=compact?16:Math.min(w,42);
   ctx.fillStyle='#102638';ctx.fillRect(x-lw/2,top+h-lh,lw,lh);
   ctx.fillStyle=level>1?'#ffda71':'#fff7e4';
   ctx.font='bold '+(compact?10:12)+'px monospace';
   ctx.fillText((compact?'':'LV ')+level,x,top+h-lh/2+1,lw-2);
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
  for(const items of sites.values())for(const b of items){
   const pos=cam.worldToScreen(b.x,b.y);
   const lot=lots[b.id],w=lot.w*cell,h=lot.h*cell;
   const left=pos.x-w/2,top=pos.y-h/2;
   const moving=placement?.moving===b;
   ctx.globalAlpha=moving ? .4 : 1;
   drawLot(pos,b.id,b.level);
   ctx.globalAlpha=1;
   if(placement&&!placement.moving&&placement.id===b.id&&w>=25){
    const price=maxLevel(b)?'MAX':formatCount(upgradeCost(b));
    ctx.fillStyle='#102638';ctx.fillRect(left,top,w,15);
    ctx.fillStyle=treasury>=upgradeCost(b)||maxLevel(b)?'#ffda71':'#ff9986';
    ctx.font='bold 12px monospace';ctx.fillText(price,pos.x,top+8,w-2);
   }
  }
 }
 if(placement&&placePointer){
  const result=planBuilding(placePointer.x,placePointer.y);
  placeHint(result);
  if(result.point){
   const p=cam.worldToScreen(result.point.x,result.point.y);
   ctx.globalAlpha=result.error ? .8 : .95;
   drawLot(p,placement.id,result.upgrade?result.upgrade.level+1:placement.moving?.level||1,result);
  }
 }
 ctx.restore();
}
