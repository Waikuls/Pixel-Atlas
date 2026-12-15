'use strict';
const leaders=[
 {
  "name": "Selene",
  "src": "assets/people/selene-uncommon.png"
 },
 {
  "name": "Idris",
  "src": "assets/people/idris-rare.png"
 },
 {
  "name": "Maeve",
  "src": "assets/people/maeve-epic.png"
 },
 {
  "name": "Lio",
  "src": "assets/people/lio-legendary.png"
 },
 {
  "name": "Nia",
  "src": "assets/people/nia-mythic.png"
 },
 {
  "name": "Oren",
  "src": "assets/people/oren-uncommon.png"
 },
 {
  "name": "Leila",
  "src": "assets/people/leila-rare.png"
 },
 {
  "name": "Ellis",
  "src": "assets/people/ellis-epic.png"
 },
 {
  "name": "Alden",
  "src": "assets/people/alden-uncommon.png"
 },
 {
  "name": "Vega",
  "src": "assets/people/vega-rare.png"
 },
 {
  "name": "Soren",
  "src": "assets/people/soren-epic.png"
 },
 {
  "name": "Shion",
  "src": "assets/people/shion-legendary.png"
 },
 {
  "name": "Dario",
  "src": "assets/people/dario-mythic.png"
 },
 {
  "name": "Astra",
  "src": "assets/people/astra-uncommon.png"
 },
 {
  "name": "Tarek",
  "src": "assets/people/tarek-rare.png"
 },
 {
  "name": "Mira",
  "src": "assets/people/mira-epic.png"
 }
];
const rivals=[];
const rivalAt=r=>r&&rivals.find(p=>p.provinces.has(r.id));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function populateRivals(){
 rivals.length=0;
 el('rivalMarks').replaceChildren();
 const names=['Cedar','Mango','Quartz','Orion','Seabird','Violet','Sora','Nova'];
 const colors=['#fa7876','#ec9a47','#76b5ff','#ad94ff','#43d5c7','#f08acd','#a2d851','#efbf62'];
 // Prefer adjacent foreign provinces so trade can start at the border.
 const byDistance=all.slice().sort((a,b)=>Number(capital.adj.includes(b.id))-Number(capital.adj.includes(a.id))||distance(a,capital)-distance(b,capital));
 const taken=new Set([capital.cc]);
 const nearby=byDistance.filter(r=>{
  if(taken.has(r.cc)||!r.adj.length)return false;
  taken.add(r.cc);return true;
 }).slice(0,3);
 for(const cc of ['USA','BRA','FRA','JPN','AUS','ZAF','IND','EGY','CAN']){
  if(nearby.length>=names.length)break;
  if(cc!==capital.cc&&!nearby.some(r=>r.cc===cc))nearby.push(countries.get(cc).items[0]);
 }
 // Fill the remaining seats with one simulated partner per country.
 const included=new Set([capital.cc,...nearby.map(r=>r.cc)]);
 for(const r of byDistance){
  if(nearby.length>=49)break;
  if(!included.has(r.cc)){included.add(r.cc);nearby.push(r)}
 }
 nearby.forEach((region,i)=>{
  const interval=i<names.length?45000+i*1000:Infinity;
  const player={id:region.id,region,provinces:new Set([region.id]),interval,nextTurn:interval,name:names[i]||region.cc+' Guild',color:colors[i%8],pm:leaders[i%8],marshal:leaders[i%8+8],
   power:600+(i*370+120)%1400,ally:false,war:false,stock:{food:230+i*15,ore:330-(i%8)*20,fuel:140+i*22}};
  infrastructure.register(player,i);cargo.register(player);
  rivals.push(player);
  const pin=document.createElement('button');
  pin.className='nation';pin.dataset.rival=player.id;pin.style.setProperty('--nation',player.color);
  pin.setAttribute('aria-label','View player '+player.name+' · '+region.n);
  pin.innerHTML=icon('flag')+'<span></span>';
  pin.querySelector('span').textContent=player.name;
  pin.onclick=()=>openDiplomacy(player);
  player.pin=pin;
  el('rivalMarks').append(pin);
 });
}
function rivalTarget(p){
 const free=id=>id!==capital.id&&!owned.has(id)&&!missions.has(id)&&!rivalAt(regions[id]);
 let coast;
 for(const id of p.provinces){
  const r=regions[id],next=r.adj.find(free);
  if(next!==undefined)return next;
  if(!coast&&r.port)coast=r;
 }
 // Island starts can reach another port once the land frontier runs out.
 if(!coast)return;
 let nearest,best=Infinity;
 for(const r of all){
  if(!r.port||!free(r.id))continue;
  const d=distance(coast,r);
  if(d<best){nearest=r.id;best=d}
 }
 return nearest;
}
function advanceRivals(elapsedMs,goal){
 if(!capital||!Number.isFinite(elapsedMs)||owned.size>=goal||rivals.some(p=>p.provinces.size>=goal))return false;
 let changed=false;
 // Replay missed turns chronologically, breaking simultaneous ties in roster order.
 while(true){
  let next;
  for(const p of rivals)if(p.nextTurn<=elapsedMs&&(!next||p.nextTurn<next.nextTurn))next=p;
  if(!next)return changed;
  const id=rivalTarget(next);
  if(id===undefined){
   // The other bots can only take more land during this catch-up.
   next.nextTurn=(Math.floor(elapsedMs/next.interval)+1)*next.interval;
   continue;
  }
  next.nextTurn+=next.interval;
  next.provinces.add(id);
  changed=true;
  if(next.provinces.size>=goal)return true;
 }
}
function openDiplomacy(p){
 if(isPlacing()||!capital)return;
 hideLists();el('tip').hidden=true;diplomacy.open(p);
}
el('players').onclick=()=>openDiplomacy();
el('inspect').onclick=()=>openDiplomacy(rivalAt(selected));
function positionRivals(markers){
 const used=[];
 for(const [index,p] of rivals.entries()){
  const pin=p.pin;
  const {x,y}=cam.worldToScreen(p.region.x/4,p.region.y/4);
  const near=cam.scale>=4;
  const depot=markers.get(p.hub);
  const atDepot=transportView.follows(p.harbor)||transportView.follows(p.hub)||depot&&Math.abs(x-depot.x)<depot.side/2+48&&Math.abs(y-depot.y)<depot.side/2+50;
  pin.hidden=atDepot||isPlacing()||(cam.scale<2&&index>=8)||x<9||x>cam.vw-9||y<(near?45:26)||y>cam.vh+15||
    used.some(q=>Math.abs(q.x-x)<(near?85:26)&&Math.abs(q.y-y)<36);
  if(pin.hidden)continue;
  used.push({x,y});
  pin.classList.toggle('named',near);
  pin.classList.toggle('friendly',p.ally);
  pin.classList.toggle('atWar',p.war);
  pin.style.left=Math.round(x)+'px';pin.style.top=Math.round(y-(near?15:0))+'px';
  pin.title=p.name+' · '+p.region.n+(p.ally?' · Allies':p.war?' · Enemy':'');
 }
}
function removeRival(r){
 const player=rivalAt(r);
 if(!player)return;
 player.provinces.delete(r.id);
 const pin=player.pin;
 if(!player.provinces.size){
  rivals.splice(rivals.indexOf(player),1);
  pin.remove();
 }else if(player.region.id===r.id){
  player.region=regions[player.provinces.values().next().value];
  infrastructure.relocate(player);cargo.register(player);
  pin.setAttribute('aria-label','View player '+player.name+' · '+player.region.n);
 }
 cargo.sync();
 diplomacy.refresh();
}
