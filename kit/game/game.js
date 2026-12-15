'use strict';
const board=el('map'),search=el('search'),dialog=el('question'),terrain=new Image();
const owned=new Set(),front=new Set(),goal=Economy.goal(all.length);
let cam,capital,selected,last,started,toastTimer,frame,trip,roundId=0;
const matchDuration=Economy.seconds*1000;
let matchClock,wallStart,finished=false;
const words=new Intl.DisplayNames(['en'],{type:'region'});
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
const countries=new Map();
for(const r of all){
 r.country=/^[A-Z]{2}$/.test(r.a2)?words.of(r.a2):r.c;
 if(!countries.has(r.cc))countries.set(r.cc,{n:r.country,cc:r.cc,items:[],keys:[r.country,r.c,r.cc,r.a2].map(normalize)});
 countries.get(r.cc).items.push(r);
 r.keys=[r.n,r.en||'',r.iso||'',...r.merged].map(normalize);
}
const canTake=r=>!!r&&r!==flight?.to&&(!capital||!owned.has(r.id)&&!missions.has(r.id)&&!rivalAt(r)?.ally&&(front.has(r.id)||!seaBlock(r)));
const available=()=>[...front].map(id=>regions[id]).filter(canTake);
function text(id,s){el(id).textContent=s}
function notice(s){
 clearTimeout(toastTimer);text('toast',s);el('toast').hidden=false;
 toastTimer=setTimeout(()=>el('toast').hidden=true,2000);
}
function render(){
 if(frame)return;
 frame=requestAnimationFrame(now=>{
  frame=null;
  if(trip){
   const {t,x,y,s,X,Y,S}=trip;
   const u=1-Math.pow(1-limit((now-t)/350,0,1),3);
   cam.set(x+(X-x)*u,y+(Y-y)*u,s*Math.pow(S/s,u));
   if(u>=1)trip=null;else render();
  }
  paint();
 });
}
function fly(X,Y,S){
 el('tip').hidden=true;
 S=limit(S,cam.fit,cam.max);
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){trip=null;cam.set(X,Y,S)}
 else trip={t:performance.now(),x:cam.cx,y:cam.cy,s:cam.scale,X,Y,S};
 render();
}
function focusOn(r,keep=false){
 const [x,y,X,Y]=r.box;
 const scale=limit(Math.min(cam.vw*1.65/(X-x),cam.vh*1.8/(Y-y)),cam.fit*1.5,cam.max);
 fly(r.x/4,r.y/4,keep?Math.max(scale,cam.scale):scale);
}
function hideLists(){
 el('frontier').hidden=el('results').hidden=true;
 el('near').setAttribute('aria-expanded','false');
}
const captureCost=balance.captureTroops,maxMissions=2;
function buildingNames(items){
 const counts=new Map();
 for(const {id} of items)counts.set(id,(counts.get(id)||0)+1);
 return [...counts].map(([id,n])=>structures[id][0]+(n>1?' ×'+n:'')).join(', ');
}
function update(){
 updateEconomy();
 const r=selected,info=r||last;
 const allowed=canTake(r),near=available(),player=rivalAt(r);
 el('botSettings').hidden=!!capital;
 el('research').hidden=!hasBuilding('lab');
 el('inspect').hidden=el('quickStats').hidden=!r;
 if(r){
  const {label,population,power,cost}=countryIntel(r);
  text('quickStats',label+' · Pop. '+population+' · Troops '+power+' · '+(typeof cost==='number'?'Cost '+cost:cost));
  text('inspectAction',player?(player.war?'Enemy':'View player'):'Details');
  text('inspectName',player?' · '+player.name:'');
 }
 if(el('nationalStats').closest('dialog[open]'))showIntel(regions[el('nationalStats').dataset.region]);
 el('players').hidden=!capital||!rivals.length;
 const sea=capital&&allowed&&!front.has(r.id);
 const cost=capital&&allowed?captureCost:0;
 const mine=r&&owned.has(r.id);
 const busy=cost>0&&missions.size>=maxMissions;
 const deployable=updateForces(cost&&!busy?r:null);
 const isolated=r&&!capital&&!r.adj.length;
 const canSail=readyPort();
 el('key').hidden=el('home').hidden=!capital;
 text('owned',formatCount(owned.size));text('goal',formatCount(goal));
 el('fill').style.width=Math.min(100,100*owned.size/goal)+'%';
 text('title',info?info.n:'Choose a starting province');
 el('country').hidden=!info;
 text('country',info?.country||'');
 let detail='Tap the map or search for a country or province.';
 if(r){
  if(!capital)detail=isolated?'No land borders. Coastal provinces can expand by sea.':'Plant your flag here or choose another province.';
  else if(mine)detail=(r===capital?'Capital · '+formatCount(forceSize(0))+' reserves':'Owned')+' · '+formatCount(forceSize(r.id))+' stationed · Manage in Army.';
  else if(missions.has(r.id))detail='Troops deployed. Capture starts when they reach the destination.';
  else if(player?.ally)detail=player.name+' is an ally.';
  else if(allowed)detail=(sea?'By sea · ':'')+r.km.toLocaleString('en-US')+' km² · Duration '+timeLabel(r)+' · Power '+attackPower(sea);
  else detail=seaBlock(r);
 }else if(last)detail=missions.size?'Troops sent to '+provinceCount(missions.size)+' · Tap a timer to view the route.':canSail?'Choose a coastal destination. Ships available '+tech.ships:near.length?'Captured! Select a mint-green province to expand.':'No provinces available by land. Research shipyards to cross the sea.';
 if(!deployable)detail='Move '+captureCost+' troops to '+(sea?'a coastal':'a nearby')+' garrison or the reserves in Army.';
 if(troops<cost)detail='Not enough troops. Tap Troops to open the barracks.';
 if(info?.merged.length&&!cost)detail=(info.merged.length>3?'Includes '+info.merged.length+' provinces':'Includes '+info.merged.join(' · '))+'  ·  '+detail;
 if(busy)detail='Both missions are active. Wait for one to finish.';
 if(player&&allowed&&!busy&&deployable&&troops>=cost){
  const local=player.buildings.filter(b=>b.region===r.id);
  if(local.length)detail+=' · Gain '+buildingNames(local);
 }
 if(r&&fallout.has(r.id))detail='Unclaimed · Capture to restore. '+detail;
 if(r&&flight?.to===r)detail='Strike in progress · '+r.n;
 text('detail',detail);
 el('cancel').hidden=!r;
 el('near').hidden=!near.length&&!canSail;
 text('neighborCount',canSail?'Available ⚓ '+tech.ships:(troops<captureCost?'Adjacent ':'Available ')+near.length);
 const confirm=el('confirm');
 confirm.disabled=busy||!deployable;
 el('strength').hidden=!capital;
 el('strength').classList.toggle('low',troops<captureCost);
 text('troops',troops.toLocaleString('en-US'));
 text('keyAction',troops<captureCost?'Adjacent':'Available');
 confirm.hidden=!!capital&&!allowed&&!!(near.length||missions.size||r||tech.ships);
 el('near').classList.toggle('prominent',confirm.hidden);
 confirm.innerHTML=!info?icon('search')+'Find province':allowed?(capital?icon('send')+(sea?'Send ship · ':'Send troops · ')+cost:icon('flag')+'Plant flag'):icon('restart')+'Restart';
 hideLists();render();
}
function choose(r,locate=true){
 selected=r;
 if(r&&locate)focusOn(r);
 update();
}
function capture(){
 if(capital&&matchElapsed()>=matchDuration)tickMatch();
 if(finished||isPlacing()||!canTake(selected))return;
 const r=selected;
 if(!capital){
  capital=r;started=performance.now();wallStart=Date.now();roundId++;
  populateRivals();claim(r);
  el('remaining').hidden=false;
  tickMatch();matchClock=setInterval(tickMatch,1000);return;
 }
 if(missions.size>=maxMissions)return;
 if(troops<captureCost){notice('Not enough troops');return}
 const source=Number(el('unitSource').value);
 if(!readyForce(source,r)){notice('Open Army to move troops.');return}
 if(!dispatch(r,regions[source]))return;
 if(source)setGarrison(source,forceSize(source)-captureCost);
 troops-=captureCost;
 selected=null;update();
}
function claim(r){
 if(finished||owned.has(r.id))return;
 fallout.delete(r.id);
 owned.add(r.id);front.delete(r.id);settleProvince();
 const acquired=removeRival(r);
 const gain=acquired.length?' · Gained '+buildingNames(acquired):'';
 for(const id of r.adj)if(!owned.has(id))front.add(id);
 publish(owned.size===1?'Settlement':'Territory',owned.size===1?capital.country+' founded a capital in '+r.n:capital.country+' captured '+r.n+gain+' · Controlled '+provinceCount(owned.size));
 last=r;if(selected===r)selected=null;update();
 if(owned.size>=goal){finishMatch();return}
 notice((owned.size===1?'Flag planted in ':'Captured ')+r.n+gain);
 if(dialog.open&&el('yes').onclick&&!el('nationalStats').closest('dialog[open]'))roundSummary();
}
function matchElapsed(){
 return Math.max(0,performance.now()-started,Date.now()-wallStart);
}
function tickMatch(){
 if(!capital||finished)return;
 const elapsed=Math.min(matchElapsed(),matchDuration),left=Economy.seconds-Math.floor(elapsed/1000);
 text('remaining',[Math.floor(left/3600),Math.floor(left/60)%60,left%60].map(n=>String(n).padStart(2,'0')).join(':'));
 if(!left){
  if(flight&&flight.stop+(flight.sam?400:0)<=started+matchDuration)finishFlight();
  settleCaptures(started+matchDuration);
  if(finished)return;
 }
 settleIncome();
 diplomacy.updateScores();
 if(!left||rivals.some(p=>p.provinces.size>=goal))finishMatch();
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tickMatch()});
function roundData(){
 const best=Math.max(0,...rivals.map(p=>p.provinces.size));
 const time=Math.min(Economy.seconds,Math.floor(matchElapsed()/1000));
 const round={id:roundId,time,taken:owned.size,best,peak:100*owned.size/all.length};
 round.won=Economy.outcome(round,all.length)==='win';
 return round;
}
function finishMatch(){
 if(finished)return;
 finished=true;flight=burst=null;
 clearInterval(matchClock);clearInterval(incomeClock);clearInterval(project?.timer);
 clearMissions();cancelPlacement();hideLists();diplomacy.reset();
 for(const box of document.querySelectorAll('dialog[open]'))box.close();
 const round=roundData(),outcome=Economy.outcome(round,all.length);
 const reward=Economy.reward(round.taken,outcome);
 if(parent!==window)parent.postMessage({type:'lobby-result',exit:false,round},'*');
 text('heading',outcome==='win'?'Victory':outcome==='loss'?'Defeat':'Draw');
 const reason=Math.max(round.taken,round.best)>=goal?'80% of the world captured.':'Time is up.';
 text('explanation',reason+'\nYour provinces   '+formatCount(round.taken)+'\nTop opponent   '+formatCount(round.best)+
  (parent!==window?'\n\nRound total   '+reward.coins+' coins · '+reward.xp+' XP':''));
 const other=el('yes').previousElementSibling;
 other.hidden=parent===window;other.textContent='Restart';
 other.onclick=()=>report(false);
 text('yes',parent===window?'Restart':'Return to lobby');
 el('yes').onclick=()=>report(parent!==window);
 dialog.oncancel=e=>e.preventDefault();
 dialog.showModal();
}
function report(exit){
 if(capital&&!finished&&matchElapsed()>=matchDuration){tickMatch();return}
 const round=capital&&!finished?roundData():null;
 if(parent!==window&&(round||exit))parent.postMessage({type:'lobby-result',exit,round},'*');
 clearInterval(matchClock);el('remaining').hidden=true;
 dialog.close();dialog.oncancel=null;finished=false;
 const other=el('yes').previousElementSibling;
 other.onclick=null;other.textContent='Cancel';
 clearStrikes();el('countryPanel').close();cancelPlacement();clearMissions();garrisons.clear();armyPanel.close();resetResearch();clearEconomy();skill={};
 el('headlines').replaceChildren();el('newsBar').hidden=true;
 diplomacy.reset();rivals.length=0;builtLots.clear();el('rivalMarks').replaceChildren();
 if(!exit){
  sites.clear();troops=startingTroops;
  owned.clear();front.clear();capital=selected=last=null;
  el('toast').hidden=true;search.value='';update();initialView();
 }
}
function roundSummary(){
 text('explanation',(missions.size?'Pending captures will be cancelled. ':'')+'You control '+provinceCount(owned.size)+'.'+(parent!==window?' Ending the match early pays no match coins.':' Your progress this round will be lost.'));
}
function ask(exit){
 if(finished)return;
 if(!capital)return report(exit);
 text('heading',exit?'Return to the lobby?':'Start a new round?');
 roundSummary();
 el('yes').previousElementSibling.hidden=false;
 text('yes',exit?'Return to lobby':'Restart');
 el('yes').onclick=()=>{dialog.close();report(exit)};
 dialog.showModal();
}
function row(list,r,subtitle,action){
 const b=document.createElement('button');
 b.innerHTML=icon(r.items?'world':'pin')+'<b></b><small></small>';
 b.querySelector('b').textContent=r.n;
 b.querySelector('small').textContent=subtitle;
 b.onclick=()=>{hideLists();search.blur();search.value='';action()};
 list.append(b);
}
function listTitle(box,s){
 box.replaceChildren();box.hidden=false;
 const h=document.createElement('h3');h.textContent=s;box.append(h);
 box.scrollTop=0;
}
function provinceCount(n){return n+(n===1?' province':' provinces')}
function showCountry(country){
 const items=country.items;
 const bounds=items.map(r=>r.box);
 const minX=Math.min(...bounds.map(b=>b[0])),minY=Math.min(...bounds.map(b=>b[1]));
 const maxX=Math.max(...bounds.map(b=>b[2])),maxY=Math.max(...bounds.map(b=>b[3]));
 fly((minX+maxX)/8,(minY+maxY)/8,3.55*Math.min(cam.vw/(maxX-minX),cam.vh/(maxY-minY)));
 const list=el('results');
 listTitle(list,country.n+'  ·  '+provinceCount(items.length));
 for(const r of items.slice().sort((a,b)=>a.n.localeCompare(b.n,'en')))row(list,r,r.iso||r.cc,()=>choose(r));
}
function suggestions(){
 const q=normalize(search.value),list=el('results');
 hideLists();
 const score=r=>r.keys.includes(q)?0:r.keys.some(k=>k.startsWith(q))?1:2;
 const matches=q?[...countries.values(),...all].filter(r=>r.keys.some(k=>k.includes(q))).sort((a,b)=>score(a)-score(b)).slice(0,65)
  :['THA','JPN','USA','BRA','FRA','AUS'].map(cc=>countries.get(cc));
 listTitle(list,!q?'Featured countries · Type to search':matches.length?'Search results':'No matches. Try a country or province name.');
 for(const r of matches){
  if(r.items)row(list,r,provinceCount(r.items.length),()=>showCountry(r));
  else row(list,r,r.country,()=>choose(r));
 }
}
search.onfocus=search.oninput=suggestions;
search.onclick=()=>{if(el('results').hidden)suggestions()};
el('near').onclick=()=>{
 const list=el('frontier'),wasOpen=!list.hidden;
 hideLists();if(wasOpen)return;
 el('near').setAttribute('aria-expanded','true');
 const near=available().sort((a,b)=>a.n.localeCompare(b.n,'en'));
 listTitle(list,'Adjacent provinces · '+near.length+' · Cost '+captureCost+' troops each');
 const port=readyPort();
 if(port)row(list,{n:'Coastal destinations'},'Ships ready '+tech.ships,()=>{
  const coasts=all.filter(r=>r.port&&!front.has(r.id)&&canTake(r));
  coasts.sort((a,b)=>distance(a,port)-distance(b,port));
  el('near').setAttribute('aria-expanded','true');
  listTitle(list,'By sea · '+coasts.length+' destinations · '+captureCost+' troops');
  for(const r of coasts)row(list,r,r.country+' · '+timeLabel(r),()=>choose(r));
  list.querySelector('button')?.focus({preventScroll:true});
 });
 for(const r of near)row(list,r,r.country+' · '+timeLabel(r),()=>choose(r));
};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#finder,#frontier,#near'))hideLists()});
el('confirm').onclick=()=>{
 if(isPlacing())return;
 if(canTake(selected))capture();
 else if(!capital)search.focus();
 else if(!selected&&!missions.size&&!available().length)ask(false);
};
el('cancel').onclick=()=>choose(null);
el('restart').onclick=()=>ask(false);
el('leave').onclick=()=>ask(true);
el('help').onclick=()=>{
 text('heading','Province Conquest');
 text('explanation',[
  '1. Pick Easy, Normal or Hard under Bots. Select a province, then plant your flag. All 49 bots start with the same resources as you.',
  'Open Diplomacy and select a player to see their next building and progress. Tap View map to watch construction or pick a finished building to find it.',
  '2. Use Army to station or recall troops. Choose a mint-green neighbor and send 200 troops from reserves or an adjacent garrison. Capture starts on arrival. Up to two missions can run together.',
  'Capture a rival province to keep its completed buildings and their levels. Unfinished construction is cancelled.',
  '3. Fit the entire lot in one gold province. Leave the larger of the two gaps between buildings. The Buildings menu shows how long you need at your current income. Use the menu or place the same type on top to upgrade. Standard upgrades cost 100 × current level² × the multiplier for that type.',
  'Connect buildings inside the circle. Gold routes to foreign depots pay both sides. Each extra copy adds 30% of the base price for that type, up to 2.5× for builds and upgrades. Tap Treasury for details.',
  '4. Civilians earn income. Tap Troops to train them. Barracks at LV 5 activate the marshal’s skill.',
  '5. Build a lab to research upgrades. Each new shipyard includes a ship. Own a coast and choose Available → Coastal destinations to send troops by sea.',
  'Coastal shipyards and airports send cargo automatically. Choose Transport to track ships and flights. Both countries earn gold on arrival.',
  '6. Tap a flag or player icon to negotiate or declare war. Airports enable exports. Tap World News for past events.',
  '7. After producing a nuclear unit, open Details or Diplomacy for a province. A strike costs 6,000. Blue SAM circles protect territory. Nuclear plants and SAMs have separate upgrade prices and shorter cooldowns up to LV 5.',
  '8. Capture 80% of the world ('+formatCount(goal)+' provinces) to win immediately. Otherwise, the most provinces after two hours wins. The clock starts when you plant your flag.',
  ...(parent===window?[]:['',Economy.rewardText]),
  '', 'Drag to pan. Scroll or pinch to zoom.',
  '', 'Based on Natural Earth Admin 1 version 5.1.1. Borders follow the pixel grid. Provinces smaller than 1,200 km² merge into neighboring provinces in the same country where possible.'
 ].join('\n'));
 el('yes').previousElementSibling.hidden=true;
 el('yes').onclick=null;text('yes','Got it');dialog.showModal();
};
el('full').hidden=!document.fullscreenEnabled;
el('full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{notice('Your browser blocked full screen.')}
};
function initialView(){
 trip=null;cam.resize();cam.home();
 if(cam.vh>cam.vw*1.12)cam.set(1496,404,Math.min(cam.vw/150,cam.vh/177));
 render();
}
el('world').onclick=()=>fly(1000,498,cam.fit);
el('home').onclick=()=>{choose(null);focusOn(last)};
el('plus').onclick=()=>fly(cam.cx,cam.cy,cam.scale*1.6);
el('minus').onclick=()=>fly(cam.cx,cam.cy,cam.scale/1.6);
el('mini').onclick=e=>{
 const b=el('overview').getBoundingClientRect();
 if(!e.detail)return el('world').click();
 fly((e.clientX-b.left)*2000/b.width,(e.clientY-b.top)*996/b.height,Math.max(2,cam.scale));
};
function clickAt(x,y,touch=false){
 if(buildingClick(x,y,touch))return;
 const marker=forceMarkers.find(m=>Math.abs(x-m.x)<m.half&&Math.abs(y-m.y)<m.h);
 if(marker){openArmy(marker.id);return}
 const r=regionAt(x,y);
 if(!r){notice('Zoom in and tap a province on land.');return}
 const size=Math.sqrt(r.size)*cam.scale/4;
 choose(r,size<70||cam.scale<=borderStart());
}
function tooltip(p){
 const tip=el('tip');
 if(isPlacing()||trip||!el('results').hidden||!el('frontier').hidden){tip.hidden=true;return}
 const marker=buildingAtScreen(p.x,p.y);
 if(marker){
  const {item,partner,count,x,y,side}=marker;
  const image=sprites[item.id].cloneNode();
  image.width=64;image.height=56;
  const name=document.createElement('strong'),detail=document.createElement('small');
  name.textContent=count>1?count+' buildings':structures[item.id][0]+(partner?' · '+partner.region.cc:' · LV '+item.level);
  detail.textContent=count>1?'Click to zoom in':partner?partner.region.country+' · Diplomacy':regions[marker.region].n+' · Manage building';
  tip.replaceChildren(image,name,detail);tip.hidden=false;
  tip.style.left=limit(x-tip.offsetWidth/2,4,cam.vw-tip.offsetWidth-5)+'px';
  const above=y-side/2-tip.offsetHeight-8;
  tip.style.top=(above>4?above:y+side/2+8)+'px';
  return;
 }
 const r=regionAt(p.x,p.y);
 tip.hidden=!r;
 if(!r)return;
 tip.innerHTML='<strong></strong><small></small>';
 tip.firstChild.textContent=r.n;
 tip.lastChild.textContent=r.country+(capital?' · '+(owned.has(r.id)?'Owned':missions.has(r.id)?(missions.get(r.id).capturing?'Capturing':'En route'):rivalAt(r)?.ally?'Allies':front.has(r.id)?(troops<captureCost?'Not enough troops':captureCost+' troops · '+timeLabel(r)):canTake(r)?'Send ship · '+timeLabel(r):r.port?'Coastal':'No shared border'):'');
 tip.style.left=limit(p.x+16,4,cam.vw-tip.offsetWidth-5)+'px';
 tip.style.top=(p.y>tip.offsetHeight+18?p.y-tip.offsetHeight-12:p.y+12)+'px';
}
function controls(c){
  const handles=new Map();
  const loc=e=>{const r=board.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}};
  const pinch=()=>{
    const [a,b]=[...handles.values()];
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
  };
  let gesture,moved=false;
  board.onpointerdown=e=>{
    if(e.button!==0||handles.size>=2||dialog.open)return;
    if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
    el('tip').hidden=true;
    const p=loc(e);handles.set(e.pointerId,p);trip=null;
    board.setPointerCapture(e.pointerId);
    if(handles.size===1){gesture={at:p,prev:p};moved=false}
    else{
      moved=true;trip=null;const mid=pinch();
      gesture={anchor:c.screenToWorld(mid.x,mid.y),s:c.scale,d:mid.d};
    }
  };
  board.onpointermove=e=>{
    const p=loc(e);
    if(!handles.has(e.pointerId)){
      if(e.pointerType!=='touch'){tooltip(p)}return;
    }
    handles.set(e.pointerId,p);
    if(handles.size===2){
      const mid=pinch();c.zoomAt(mid.x,mid.y,gesture.s*mid.d/gesture.d,gesture.anchor);
    }else{
      if(!moved&&Math.hypot(p.x-gesture.at.x,p.y-gesture.at.y)<(e.pointerType==='touch'?7:4))return;
      moved=true;trip=null;board.classList.add('drag');
      c.pan(p.x-gesture.prev.x,p.y-gesture.prev.y);gesture.prev=p;
    }
    render();
  };
  board.onpointerup=board.onpointercancel=board.onlostpointercapture=e=>{
    if(!handles.has(e.pointerId))return;
    const p=handles.get(e.pointerId);handles.delete(e.pointerId);
    if(handles.size===1){const q=[...handles.values()][0];gesture={at:q,prev:q};moved=true;return}
    board.classList.remove('drag');
    if(!moved&&e.type==='pointerup')clickAt(p.x,p.y,e.pointerType==='touch');
  };
  board.onpointerleave=()=>{el('tip').hidden=true};
  board.addEventListener('wheel',e=>{
    e.preventDefault();el('tip').hidden=true;trip=null;
    const p=loc(e),v=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?240:1);
    c.zoomAt(p.x,p.y,c.scale*Math.exp(limit(-v*(e.ctrlKey?.009:.0037),-.8,.8)));
    render();
  },{passive:false});
  board.oncontextmenu=e=>e.preventDefault();
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]'))return;
    const key=e.key.toLowerCase();
    if(key==='escape'&&isPlacing()){cancelPlacement();e.preventDefault();return}
    if(key==='escape'){
     if(!el('frontier').hidden||!el('results').hidden){hideLists();search.blur()}
     else choose(null);
     e.preventDefault();return;
    }
    if(e.target===search&&key==='enter'&&!e.isComposing){
      e.preventDefault();el('results').querySelector('button')?.click();return
    }
    if(['ArrowUp','ArrowDown'].includes(e.key)&&(!el('frontier').hidden||!el('results').hidden)){
      const buttons=[...document.querySelectorAll('.list:not([hidden]) button')];
      const i=buttons.indexOf(document.activeElement);
      buttons[(i+(key==='arrowup'?-1:1)+buttons.length)%buttons.length]?.focus();
      e.preventDefault();return
    }
    if(e.target===search)return;
    if(key==='/'){e.preventDefault();search.focus();return}
    const command={'+':'plus','=':'plus','-':'minus','0':'world','c':'home','f':'full'}[key];
    if(command&&!el(command).hidden)el(command).click();
    if(key.startsWith('arrow')){
      e.preventDefault();trip=null;
      c.pan(key==='arrowleft'?80:key==='arrowright'?-80:0,key==='arrowup'?80:key==='arrowdown'?-80:0);render();
    }
  });
}
function connect(){
 if(parent===window)return;
 el('leave').hidden=false;
 el('wordmark').style.display=el('globe').style.display='none';
 window.addEventListener('message',e=>{
  if(e.source!==parent||e.data?.type!=='lobby-init')return;
  const {name,mode,difficulty,face}=e.data;
  if(typeof name!=='string'||typeof face!=='string')return;
  if(!face.startsWith('data:image/png;base64,')&&!face.startsWith(new URL('../sheets/',document.baseURI).href))return;
  const data=e.data;
  if(!capital&&Object.hasOwn(marshalSkills,data.marshal)&&typeof data.marshalName==='string'&&typeof data.marshalFace==='string'&&
     (data.marshalFace.startsWith('data:image/png;base64,')||data.marshalFace.startsWith(new URL('../sheets/',document.baseURI).href))){
   commander=data.marshal;commanderName=data.marshalName.slice(0,24);
   el('commander').src=data.marshalFace;el('commander').style.width='600%';
  }
  const portrait=new Image();portrait.src=face;portrait.alt='';
  el('face').replaceChildren(portrait);el('profile').hidden=false;
  text('name',name.slice(0,14));text('mode',mode==='pvp'?'Multiplayer · Demo':'Bot · '+(['Easy','Medium','Hard'][difficulty]||'Medium'));
 });
 parent.postMessage({type:'lobby-ready',total:all.length},'*');
}
terrain.onload=()=>{
 cam=new PixelMap(board,terrain,landRuns);
 controls(cam);initialView();update();connect();
 // Opening or closing the troop selector changes the map height mid-flight.
 new ResizeObserver(()=>{cam.resize();render()}).observe(board);
 el('load').hidden=true;
};
terrain.onerror=()=>text('load','Could not load the map.');
terrain.src='assets/world.png';
