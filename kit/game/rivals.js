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
 rivals.length=0;lastBotSecond=0;
 el('rivalMarks').replaceChildren();
 const fits=r=>!!findLot(r,'house',null,null,36);
 const names=['Cedar','Mango','Quartz','Orion','Seabird','Violet','Sora','Nova'];
 const colors=['#fa7876','#ec9a47','#76b5ff','#ad94ff','#43d5c7','#f08acd','#a2d851','#efbf62'];
 // Prefer adjacent foreign provinces so trade can start at the border.
 const byDistance=all.slice().sort((a,b)=>Number(capital.adj.includes(b.id))-Number(capital.adj.includes(a.id))||distance(a,capital)-distance(b,capital));
 const taken=new Set([capital.cc]);
 const nearby=byDistance.filter(r=>{
  if(taken.has(r.cc)||!r.adj.length||!fits(r))return false;
  taken.add(r.cc);return true;
 }).slice(0,3);
 for(const cc of ['USA','BRA','FRA','JPN','AUS','ZAF','IND','EGY','CAN']){
  if(nearby.length>=names.length)break;
  if(cc===capital.cc||nearby.some(r=>r.cc===cc))continue;
  const site=countries.get(cc).items.find(fits);
  if(site)nearby.push(site);
 }
 // Fill the remaining seats with one simulated partner per country.
 const included=new Set([capital.cc,...nearby.map(r=>r.cc)]);
 for(const r of byDistance){
  if(nearby.length>=49)break;
  if(!included.has(r.cc)&&fits(r)){included.add(r.cc);nearby.push(r)}
 }
 nearby.forEach((region,i)=>{
  const player={id:region.id,cc:region.cc,country:region.country,region,provinces:new Set([region.id]),name:names[i]||region.cc+' Guild',
   color:colors[i%8],pm:leaders[i%8],marshal:leaders[i%8+8],ally:false,war:false,stock:diplomacy.newStock()};
  startBot(player,i);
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
  const coversPin=b=>{
   const m=markers.get(b);
   return transportView.follows(b)||m&&Math.abs(x-m.x)<m.side/2+48&&Math.abs(y-m.y)<m.side/2+50;
  };
  const atDepot=coversPin(p.plan)||p.buildings.some(coversPin);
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
 if(!player)return [];
 const captured=player.buildings.filter(b=>b.region===r.id);
 player.buildings=player.buildings.filter(b=>b.region!==r.id);
 player.provinces.delete(r.id);
 player.civilians=Math.max(0,player.civilians-500);
 player.blocked.clear();
 if(player.plan?.region===r.id)player.plan=null;
 if(player.order?.from===r.id)player.order=null;
 const pin=player.pin;
 if(!player.provinces.size){
  rivals.splice(rivals.indexOf(player),1);
  pin.remove();
 }else if(player.region.id===r.id){
  player.region=regions[player.provinces.values().next().value];
  pin.setAttribute('aria-label','View player '+player.name+' · '+player.region.n);
 }
 if(captured.length){
  loseBuildings(player,captured);
  inheritBuildings(r,captured);
  cargo.sync();
 }
 diplomacy.refresh();
 return captured;
}
