'use strict';
const leaders=[
 {
  "name": "เซลีน",
  "src": "assets/people/selene-uncommon.png"
 },
 {
  "name": "อิดริส",
  "src": "assets/people/idris-rare.png"
 },
 {
  "name": "เมฟ",
  "src": "assets/people/maeve-epic.png"
 },
 {
  "name": "ลีโอ",
  "src": "assets/people/lio-legendary.png"
 },
 {
  "name": "เนีย",
  "src": "assets/people/nia-mythic.png"
 },
 {
  "name": "โอเรน",
  "src": "assets/people/oren-uncommon.png"
 },
 {
  "name": "ไลลา",
  "src": "assets/people/leila-rare.png"
 },
 {
  "name": "เอลลิส",
  "src": "assets/people/ellis-epic.png"
 },
 {
  "name": "อัลเดน",
  "src": "assets/people/alden-uncommon.png"
 },
 {
  "name": "เวกา",
  "src": "assets/people/vega-rare.png"
 },
 {
  "name": "โซเรน",
  "src": "assets/people/soren-epic.png"
 },
 {
  "name": "ชิออน",
  "src": "assets/people/shion-legendary.png"
 },
 {
  "name": "ดาริโอ",
  "src": "assets/people/dario-mythic.png"
 },
 {
  "name": "แอสตรา",
  "src": "assets/people/astra-uncommon.png"
 },
 {
  "name": "ทาเรก",
  "src": "assets/people/tarek-rare.png"
 },
 {
  "name": "มิรา",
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
  pin.setAttribute('aria-label','ดูผู้เล่น '+player.name+' · '+region.n);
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
el('inspect').onclick=()=>openDiplomacy(rivalAt(selected));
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
  pin.title=p.name+' · '+p.region.n+(p.ally?' · พันธมิตร':p.war?' · คู่สงคราม':'');
 }
}
function removeRival(r){
 const player=rivalAt(r);
 if(!player)return;
 rivals.splice(rivals.indexOf(player),1);
 el('rivalMarks').querySelector('[data-rival="'+player.id+'"]').remove();
 diplomacy.refresh();
}
