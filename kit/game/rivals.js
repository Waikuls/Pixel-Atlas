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
const rivalAt=r=>r&&rivals.find(p=>p.region.id===r.id);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function populateRivals(){
 const names=['Cedar','Mango','Quartz','Orion','Seabird','Violet','Sora','Nova'];
 const colors=['#fa7876','#ec9a47','#76b5ff','#ad94ff','#43d5c7','#f08acd','#a2d851','#efbf62'];
 const byDistance=all.slice().sort((a,b)=>distance(a,capital)-distance(b,capital));
 const taken=new Set([capital.cc]);
 const nearby=byDistance.filter(r=>{
  if(taken.has(r.cc)||!r.adj.length)return false;
  taken.add(r.cc);return true;
 }).slice(0,3);
 // Every resource must have a trading partner, even on an island start.
 for(const key of oreKeys){
  if(!nearby.some(r=>oreOf(r)===key))nearby.push(byDistance.find(r=>r.cc!==capital.cc&&oreOf(r)===key));
 }
 for(const cc of ['USA','BRA','FRA','JPN','AUS','ZAF','IND','EGY','CAN']){
  if(nearby.length>=names.length)break;
  if(cc!==capital.cc&&!nearby.some(r=>r.cc===cc))nearby.push(countries.get(cc).items[0]);
 }
 nearby.forEach((region,i)=>{
  const player={id:region.id,region,name:names[i],color:colors[i],pm:leaders[i],marshal:leaders[i+8],
   power:600+(i*370+120)%1400,ally:false,war:false,stock:{food:230+i*15,fuel:140+i*22,...emptyOre,[oreOf(region)]:330-i*20}};
  rivals.push(player);
  const pin=document.createElement('button');
  pin.className='nation';pin.dataset.rival=player.id;pin.style.setProperty('--nation',player.color);
  pin.setAttribute('aria-label','View player '+player.name+' · '+region.n);
  pin.innerHTML=icon('flag')+'<span></span>';
  pin.querySelector('span').textContent=player.name;
  pin.onclick=()=>openDiplomacy(player);
  el('rivalMarks').append(pin);
 });
}
function openDiplomacy(p){
 if(isPlacing()||!capital)return;
 hideLists();el('tip').hidden=true;diplomacy.open(p);
}
el('players').onclick=()=>openDiplomacy();
function countryIntel(r){
 const mine=owned.has(r.id),country=countries.get(r.cc);
 const remaining=country.items.filter(v=>!owned.has(v.id));
 const pending=remaining.filter(v=>missions.has(v.id)).length;
 const allied=remaining.some(v=>rivalAt(v)?.ally);
 const targets=remaining.length-pending-(allied?1:0)-(capital?0:1);
 const cost=mine?'Owned':!capital?'Free start':missions.has(r.id)?'Sent':rivalAt(r)?.ally?'Allied':captureCost;
 if(fallout.has(r.id))return {label:'Unclaimed',population:'0',power:'0',cost,targets,pending,allied};
 const player=!mine&&rivals.find(p=>p.region.cc===r.cc);
 const populated=remaining.filter(v=>!fallout.has(v.id)).length;
 const population=mine?formatCount(civilians):'≈'+formatCount(provincePopulation*populated+(player?capitalPopulation-provincePopulation:0));
 const power=formatCount(mine?troops:player?.power||0);
 const label=mine?'Your nation':player?.name||'Unclaimed';
 return {label,population,power,cost,targets,pending,allied};
}
function showIntel(r){
 const {population,power,cost,targets,pending,allied,label}=countryIntel(r);
 text('countrySubtitle',r.n+' · '+label);
 el('nationalStats').dataset.region=r.id;
 showStrike(r);
 text('playerPopulation',population);text('playerPower',power);text('captureEstimate',typeof cost==='number'?cost+' troops':cost);
 text('countryEstimate',r.country+' · '+provinceCount(targets)+' × '+captureCost+' = '+formatCount(targets*captureCost)+' troops');
 text('estimateNote',(capital?'Remaining provinces only. ':'First province free. ')+(pending?pending+' in progress. ':'')+
  (allied?'Allied province excluded. ':'')+'Total before troop returns.');
}
el('inspect').onclick=()=>{
 if(!selected||isPlacing())return;
 const player=rivalAt(selected);
 if(player)return openDiplomacy(player);
 hideLists();el('tip').hidden=true;
 text('countryTitle',selected.country);
 el('countryBody').append(el('nationalStats'));
 showIntel(selected);el('countryPanel').showModal();
};
el('closeCountry').onclick=()=>el('countryPanel').close();
function positionRivals(){
 const used=[];
 for(const p of rivals){
  const pin=el('rivalMarks').querySelector('[data-rival="'+p.id+'"]');
  const {x,y}=cam.worldToScreen(p.region.x/4,p.region.y/4);
  const near=cam.scale>=4;
  pin.hidden=isPlacing()||x<9||x>cam.vw-9||y<(near?45:26)||y>cam.vh+15||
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
 rivals.splice(rivals.indexOf(player),1);
 el('rivalMarks').querySelector('[data-rival="'+player.id+'"]').remove();
 diplomacy.refresh();
}
