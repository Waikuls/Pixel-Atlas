'use strict';
const {characters:list,draw,faceAt,mouthAt}=PixelNPC;
const {preload,load,render}=PixelPortrait;
const palette=['#c5d8e5','#6ce8ae','#65befe','#d59aff','#ffd066','#ff7c8c'];
const levels=['Easy','Medium','Hard'];
const roster=list.filter(s=>s.rank===0);
const starters={player:list.find(s=>s.id==='arin-default').index,marshal:list.find(s=>s.id==='dario-default').index};
const isStarter=s=>s.character===list[starters[s.category]].character;
const defaultState={
 version:1,profile:'',coins:0,tickets:1,xp:0,...starters,recruited:[],charLevels:{},owned:[],worn:{},scenes:{},difficulty:1,mode:'bot',
 draws:[],records:[],rounds:0,wins:0,best:0,missions:{},count:{},day:'',sound:true,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches
};
const localKey='pixel-atlas.provinces.1';
let st=structuredClone(defaultState),saved=true,snapshot;
function refreshProgress(){
 try{
 const raw=localStorage.getItem(localKey);
 if(raw===snapshot)return false;
 const v=JSON.parse(raw);
 if(raw===null)st=structuredClone(defaultState);
 else if(v?.version===1&&list[v.player]?.category==='player'&&list[v.marshal]?.category==='marshal'&&
    typeof v.profile==='string'&&Array.isArray(v.owned)&&v.owned.every(i=>list[i]?.rank)&&
    [v.coins,v.tickets,v.xp,v.rounds,v.wins].every(n=>Number.isSafeInteger(n)&&n>=0)&&Number.isFinite(v.best)&&
    Array.isArray(v.records)&&Array.isArray(v.draws)&&v.draws.every(r=>Number.isInteger(r.i)&&list[r.i])&&
    v.scenes&&v.worn&&v.missions&&v.count)st=Object.assign(structuredClone(defaultState),v);
 else{saved=false;return false}
 snapshot=raw;
 restoreRoster();
 delete st.region;
 if(!Number.isInteger(st.difficulty)||!levels[st.difficulty])st.difficulty=1;
 if(st.mode!=='pvp')st.mode='bot';
 return true
 }catch{saved=false;return false}
}
const nowDay=()=>new Date().toLocaleDateString('sv-SE');
function daily(){
 if(st.day!==nowDay()){st.day=nowDay();st.missions={};st.count={}}
}
function save(){
 try{
  if(!saved||localStorage.getItem(localKey)!==snapshot)return;
  const next=JSON.stringify(st);localStorage.setItem(localKey,next);snapshot=next
 }catch{saved=false}
}
const coins=n=>n.toLocaleString('en-US'),playerName=()=>st.profile||list[st.player].name,level=()=>1+Math.floor(st.xp/100);
const available=s=>isStarter(s)||st.recruited.includes(s.character);
const charLevel=s=>st.charLevels[s.character]??1;
const levelText=s=>'Lv.'+charLevel(s);
const hasOutfit=s=>s.rank===0?available(s):st.owned.includes(s.index);
const unlocked=s=>available(s)&&hasOutfit(s);
function restoreRoster(){
 // Older saves have outfits but no character unlocks. Keep the outfits for later.
 const recruits=new Set(Array.isArray(st.recruited)?st.recruited:[]);
 st.recruited=roster.filter(s=>!isStarter(s)&&recruits.has(s.character)).map(s=>s.character);
 // Character levels belong to the base character, independent of outfits and profile XP.
 st.charLevels=Object.fromEntries(roster.filter(available).map(s=>{
  const lv=st.charLevels?.[s.character];
  return [s.character,Number.isSafeInteger(lv)&&lv>0?lv:1]
 }));
 for(const role of Object.keys(starters)){
  const s=list[st[role]];
  if(!unlocked(s))st[role]=available(s)?s.index-s.rank:defaultState[role];
 }
}
refreshProgress();
const modal=el('modal'),inside=el('inside'),root=el('lobby');
let media,room,bgImages={},borders={},roomClock=0,prev=0,overlay='',focusSkin,category='marshal',spinTimer,drawResults=[],audioCtx;
const esc=s=>String(s).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
function toast(text){
 const b=el('toast');b.textContent=text;b.hidden=false;
 if(modal.open)modal.append(b);else document.body.append(b);
 clearTimeout(toast.timer);toast.timer=setTimeout(()=>{b.hidden=true},2600)
}
function tone(n,length=.08,vol=.045,delay=0){
 if(!st.sound)return;
 try{
  audioCtx??=new AudioContext();if(audioCtx.state==='suspended')audioCtx.resume();
  const x=audioCtx.createOscillator(),amp=audioCtx.createGain(),t=audioCtx.currentTime+delay;
  x.type='triangle';x.frequency.value=n;amp.gain.setValueAtTime(.001,t);amp.gain.linearRampToValueAtTime(vol,t+.012);amp.gain.exponentialRampToValueAtTime(.001,t+length);
  x.connect(amp);amp.connect(audioCtx.destination);x.start(t);x.stop(t+length+.02);
 }catch{}
}
function chime(){[523,659,784,1046].forEach((n,j)=>tone(n,.4,.075,j*.09))}
const scripts=[
 [1,()=>st.mode==='bot'?'The bots are set to '+levels[st.difficulty]+' today.':'We’ll share the map with other players this round.'],
 [0,()=> 'Which province should we start in?'],
 [1,()=> 'Search for a province and plant your flag.'],
 [0,()=> 'Any news from town?'],
 [1,()=> 'The bridge is open! I saw the first car cross this morning.'],
 [0,()=> 'Good. Everyone can get home a little earlier tonight.'],
 [1,()=> 'Your coffee’s getting cold, Prime Minister.'],
 [0,()=> 'Thanks! I lost track of time looking at the map.']
];
let lineIndex=-1,talkSince=0,who=1,text='';
function talk(msg){
 if(msg){lineIndex=-1;who=1;text=msg}
 else{lineIndex=(lineIndex+1)%scripts.length;who=scripts[lineIndex][0];text=scripts[lineIndex][1]()}
 el('speaker').textContent=who?list[st.marshal].name:playerName();el('line').textContent=text;talkSince=roomClock
}
function pose(i,side,t){
 const target=el(side?'general':'pm'),p=target.getContext('2d'),time=t-talkSince,active=who===side&&time<Math.min(4.6,text.length*.079+.55)&&st.motion;
 p.clearRect(0,0,112,128);draw(p,media.sheets[i],st.motion?faceAt(t,i):0,active?mouthAt(time):0)
}
function update(){
 daily();if(!media)return;document.body.classList.toggle('still',!st.motion);
 el('nick').textContent=playerName();el('level').textContent='LV.'+level();el('xp').style.width=(st.xp%100)+'%';
 el('money').textContent=coins(st.coins);el('tickets').textContent=st.tickets;
 el('pmName').textContent=playerName();el('marshalName').textContent=list[st.marshal].name;
 el('pmLevel').textContent=levelText(list[st.player]);el('marshalLevel').textContent=levelText(list[st.marshal]);
 const bot=st.mode==='bot';
 el('modeTitle').textContent=bot?'Vs. bots':'Multiplayer';
 el('place').textContent=bot?levels[st.difficulty]:'Preview';
 el('modeIcon').innerHTML=icon(bot?'bot':'team');
 const ctx=el('avatar').getContext('2d');ctx.clearRect(0,0,112,104);draw(ctx,media.sheets[st.player],0,0);
 el('badge').hidden=!missionList.some(([k,,max])=>!st.missions[k]&&(st.count[k]||0)>=max);
 pose(st.player,0,roomClock);pose(st.marshal,1,roomClock);room.tick(roomClock)
}
function loop(ms){
 requestAnimationFrame(loop);if(ms-prev<74)return;
 const dt=Math.min(.15,Math.max(0,(ms-prev)/1000));prev=ms;
 if(document.hidden||root.hidden)return;
 if(modal.open){if(st.motion)previewFrame();return}
 if(!st.motion)return;
 roomClock+=dt;room.tick(roomClock);
 if(roomClock-talkSince>7.3)talk();
 pose(st.player,0,roomClock);pose(st.marshal,1,roomClock)
}
function swapScene(i,j){
 if(list[i]?.rank<4||list[i]?.rank!==list[j]?.rank)return;
 const c=document.createElement('canvas');c.width=160;c.height=186;
 const g=c.getContext('2d');g.drawImage(bgImages[j],11,11,138,135,11,11,138,135);g.drawImage(borders[i],0,0);
 media.scenes[i]=j;media.frames[i]=c;st.scenes[i]=j
}
async function boot(){
 for(const node of document.querySelectorAll('[data-g]'))node.innerHTML=sym(node.dataset.g);
 for(const node of document.querySelectorAll('[data-art]'))node.innerHTML=icon(node.dataset.art);
 const [batch,world,mask]=await Promise.all([preload(mediaPath),load(mediaPath('game/assets/world.png')),load(mediaPath('game/assets/land-mask.png'))]);
 media=batch;media.scenes=list.map(s=>s.index);
 await Promise.all(list.filter(s=>s.rank>=4).map(async s=>{
  const f=d=>load(mediaPath(d+'/'+s.id+'.png'));[bgImages[s.index],borders[s.index]]=await Promise.all([f('scenes'),f('borders')])
 }));
 for(let [i,j] of Object.entries(st.scenes))if(bgImages[i]&&bgImages[j])swapScene(+i,j);
 room=controlRoom(el('vista'),world,mask);
 refreshProgress();
 if(!st.draws.length&&st.tickets===1&&!st.rounds)talk('Your first draw is free. Open Draw to use your ticket.');else talk();
 update();
 new ResizeObserver(()=>{if(!root.hidden){room.resize();update()}}).observe(el('room'));
 el('load').hidden=true;el('fullscreen').hidden=!document.fullscreenEnabled;
 requestAnimationFrame(loop);save();
 if(location.hash==='#market'||document.documentElement.dataset.preview==='market')skinMarket.open();
 if(!saved)toast('Progress will be lost when you close this page.')
}
const missionList=[
 ['play','Control 5 provinces in one round',1,100,'coin','flag'],
 ['win','Win a match',1,150,'coin','trophy'],
 ['talk','Talk to the marshal',3,50,'coin','team'],
 ['draw','Draw characters or skins',3,1,'ticket','chest']
];
function action(tag,title,style='btn',off=false){return '<button class="'+style+'" data-act="'+tag+'" '+(off?'disabled':'')+'>'+title+'</button>'}
const tabs=(rows,current)=>'<div class="tabs">'+rows.map(([key,name])=>'<button data-act="'+key+'" aria-pressed="'+(current===key)+'">'+name+'</button>').join('')+'</div>';
const currency=()=>'<span class="balance">'+icon('coin')+coins(st.coins)+icon('ticket')+st.tickets+'</span>';
let startTime=0;
function show(id,title,body,extra=''){
 const scroller=el('scroll'),same=modal.open&&overlay===id;
 const top=same?scroller.scrollTop:0;
 const focus=same&&document.activeElement?.dataset.act;
 el('toast').hidden=true;overlay=id;
 modal.className=id;
 inside.innerHTML='<div class="bar"><h1 id="title">'+title+'</h1>'+extra+'<button class="sq dismiss" aria-label="Close" data-act="close">'+sym('close')+'</button></div><div id="scroll">'+body+'</div>';
 if(!modal.open)modal.showModal();
 if(focus)inside.querySelector('[data-act="'+focus+'"]')?.focus({preventScroll:true});
 const grid=el('scroll');grid.scrollTop=top;
 const cast=grid.querySelector('.cast');
 if(cast&&cast.scrollWidth>cast.clientWidth){
  const item=cast.querySelector('.selected');
  cast.scrollLeft=item.offsetLeft-cast.offsetLeft-(cast.clientWidth-item.offsetWidth)/2
 }startTime=performance.now();
 for(const node of grid.querySelectorAll('[data-head]')){
  const i=+node.dataset.head;draw(node.getContext('2d'),media.sheets[i],0,0);
 }
 for(const node of grid.querySelectorAll('[data-card]')){
  const i=+node.dataset.card;render(node,media,i,0,0,'portrait',list[i].name,'',2);
 }
 for(const node of grid.querySelectorAll('[data-scene]')){
  node.getContext('2d').drawImage(bgImages[node.dataset.scene],11,11,138,135,0,0,138,135)
 }

 previewFrame()
}
function previewFrame(){
 const t=st.motion?(performance.now()-startTime)/1000:0;
 for(const node of inside.querySelectorAll('[data-anim]')){
  const i=+node.dataset.anim;
  render(node,media,i,t?faceAt(t,i):0,0,'portrait',list[i].name,'',2,t,t||Infinity)
 }
}
function dismiss(){
 clearTimeout(spinTimer);overlay='';modal.close();update()
}
function head(i){return '<canvas data-head="'+i+'" width="112" height="113"></canvas>'}
function card(i,animated=false){return '<canvas width="320" height="372" data-'+(animated?'anim':'card')+'="'+i+'"></canvas>'}
function rank(s){return '<b class="rank" style="color:'+palette[s.rank]+'">'+s.rarity+'</b>'}
function profile(){
 show('profile','Player profile','<div class="profilecard">'+card(st.player,true)+'<div><h2>'+esc(playerName())+'</h2><p>Level '+level()+' · '+st.xp%100+' / 100 XP</p><p>Marshal · '+list[st.marshal].name+'</p></div></div><form id="rename"><label>Player name<input maxlength="14" id="username" placeholder="'+list[st.player].name+'" autocomplete="off"></label><p>Leave blank to use the selected prime minister’s name.</p><button class="gold">Save name</button></form>');
 el('username').value=st.profile;el('rename').onsubmit=e=>{e.preventDefault();st.profile=el('username').value.trim();save();talk();dismiss()}
}
function character(index){
 const base=index-index%6;
 focusSkin=list[index];category=focusSkin.category;
 const current=list[st[category]].character;
 const priority=s=>s.character===current?0:available(s)?1:2;
 const items=roster.filter(s=>s.category===category).sort((a,b)=>priority(a)-priority(b));
 const stages=list.slice(base,base+6);
 const s=focusSkin,has=unlocked(s),wearing=st[category]===index;
 const menu=tabs([['wardrobe:player','Prime Minister'],['wardrobe:marshal','Marshal']], 'wardrobe:'+category);
 const cast=items.map(a=>{
   const worn=st.worn[a.character];
   const i=list[worn]?.character===a.character&&unlocked(list[worn])?Number(worn):a.index;
   const locked=!available(a),equipped=current===a.character;
   const status=locked?'Locked':(isStarter(a)?'Free · ':'')+levelText(a);
   const lv=locked?'':'<span class="charLevel">'+levelText(a)+'</span>';
   const badge=locked?'<em class="lock"></em>':isStarter(a)?'<span class="free">Free</span>':'';
   return '<button class="person '+(locked?'locked ':'')+(base===a.index?'selected':'')+'" data-act="view:'+i+'" aria-label="'+a.name+' · '+status+(equipped?' · Equipped':'')+'" aria-pressed="'+(base===a.index)+'">'+head(i)+'<b>'+a.name+'</b>'+lv+badge+(equipped?'<i>'+sym('check')+'</i>':'')+'</button>'
 }).join('');
 const ability=category==='marshal'?'<p class="skillPreview">Barracks Lv. 5 · '+marshalSkills[s.character].text+'</p>':'';
 const suits=stages.map(a=>'<button style="--tier:'+palette[a.rank]+'" class="suit '+(a.index===index?'selected':'')+'" data-act="view:'+a.index+'" title="'+(a.rank?a.title:'Default outfit')+'" aria-pressed="'+(a.index===index)+'"><div>'+head(a.index)+(hasOutfit(a)?'':'<em class="lock" aria-label="Locked"></em>')+'</div>'+a.rarity+'</button>').join('');
 const op=!available(s)?action('draw:characters','Character Draw','gold'):
  has?action('wear:'+index,wearing?'Equipped':'Equip','gold',wearing):action('draw:skins','Skin Draw','gold')+action('shop:pick-'+index,'Buy for '+coins(Economy.prices[s.rank])+' coins','btn');
 const status=!available(s)?'Unlock '+s.name+' in Character Draw':isStarter(s)?'Free starter':'Unlocked';
 const label='<b class="charStatus">'+(available(s)?levelText(s)+' · ':'')+(s.rank&&available(s)?rank(s):status)+'</b>';
 show('wardrobe','Characters','<div class="closet"><div>'+menu+'<div class="cast">'+cast+'</div></div><div class="dressing"><div class="heroCard">'+card(index,true)+'</div>'+label+'<h2>'+(s.rank?s.title:'Default outfit')+'</h2>'+ability+'<div class="suits">'+suits+'</div><div class="row center">'+(available(s)&&s.rank>=4?action('scenes','Change scene'):'')+op+'</div></div></div>','<small class="collectionCount">'+roster.filter(available).length+' / '+roster.length+' unlocked</small>')
}
function chooseScene(){
 const s=focusSkin,cur=media.scenes[s.index];
 const tiles=list.filter(a=>a.rank===s.rank).map(a=>'<button data-act="switch:'+a.index+'" class="sceneOption '+(cur===a.index?'selected':'')+'"><canvas width="138" height="135" data-scene="'+a.index+'"></canvas>'+a.name+'</button>').join('');
 show('scenes','Choose a scene · '+s.rarity,'<div class="scenelist">'+tiles+'</div><div class="center row">'+action('view:'+s.index,'Back')+action('switch:'+s.index,'Reset scene')+'</div>')
}
function equip(i){
 const s=list[i];if(!s||!unlocked(s))return;
 st.worn[s.character]=i;st[s.category]=i;save();chime();dismiss();talk('The team is ready. Let’s check the map!');toast('Equipped '+s.name+' · '+(s.rank?s.title:'Default outfit'))
}
// Integer weights keep the smallest tier at exactly one of 20,000 outcomes.
const skinWeights=[16579,3000,400,20,1],dupes=[30,60,120,300,600];
const skinTotal=skinWeights.reduce((sum,n)=>sum+n,0);
function skinTier(roll){
 let k=0;
 while(k<skinWeights.length-1&&roll>=skinWeights[k])roll-=skinWeights[k++];
 return k
}
let drawMode='characters';
const drawTabs=()=>tabs([['draw:characters',icon('team')+'Characters'],['draw:skins',icon('chest')+'Skins']],'draw:'+drawMode);
function drawPool(){
 return drawMode==='characters'?roster:roster.filter(available)
}
function pullBtns(){
 const btn=(n,style)=>action('pull:'+n,'Draw '+n+icon('ticket')+n,style);
 return '<div class="row center pulls">'+btn(1,'btn')+btn(10,'gold')+'</div>'
}
function drawHall(mode=drawMode){
 drawMode=mode;
 const chars=mode==='characters',pool=drawPool();
 const picks=[pool[0],pool[Math.floor(pool.length/2)],pool.at(-1)];
 const features=picks.map((s,j)=>card(s.index+(chars?0:[3,5,4][j]),true)).join('');
 const title=chars?'Character Draw':'Skin Draw';
 const detail=chars?'New characters start at Lv.1. Each duplicate adds one level.':'Get a skin for an unlocked character. Duplicates earn coins.';
 const progress=chars?roster.filter(available).length+' / '+roster.length+' unlocked':st.owned.length+' / '+(list.length-roster.length)+' collected';
 const banner='<section class="banner '+mode+'"><div class="rotate"></div><div class="features">'+features+'</div><div class="featureChest">'+icon('chest')+'</div></section>';
 const copy='<div class="drawcopy"><h2>'+title+'</h2><p>'+detail+'</p><b>'+progress+'</b></div>';
 const links='<div class="row minor">'+action('rates','Odds')+action('history','History')+action('store','Get tickets')+'</div>';
 show('draw','Draw',drawTabs()+banner+copy+pullBtns()+links,currency())
}
function rates(){
 const back=action('draw','Back to draw'),size=drawPool().length;
 if(drawMode==='characters'){
  show('info','Character odds','<p>Every character has a 1 in '+size+' chance per draw, including Arin and Dario. The same character can appear several times in a single batch.</p><p>New characters start at Lv.1. Each duplicate adds one level across all outfits. Character levels are separate from player XP and do not affect combat.</p>'+back);
  return
 }
 const html=skinWeights.map((n,i)=>'<tr><td>'+rank(list[i+1])+'</td><td>'+n*100/skinTotal+'%</td><td>'+dupes[i]+'</td></tr>').join('');
 show('info','Skin odds','<table><thead><tr><th>Tier</th><th>Chance</th><th>Coins per duplicate</th></tr></thead><tbody>'+html+'</tbody></table><p>Each draw is independent. Mythic has a 1 in '+coins(skinTotal)+' chance per draw, with no guaranteed drop.</p><p>All '+size+' unlocked characters are equally likely. Duplicate skins turn into coins.</p>'+back)
}
function rewardText(r){
 if(list[r.i].rank)return r.dup?'Duplicate +'+dupes[list[r.i].rank-1]+' coins':'New';
 if(!r.dup)return 'New · Lv.1';
 if(!Number.isSafeInteger(r.lv)||r.lv<2)return 'Level up';
 return 'Lv.'+(r.lv-1)+' → Lv.'+r.lv
}
function drawHistory(){
 const lines=st.draws.map(r=>{
  const s=list[r.i],name=s.rank?s.title:s.name,desc=s.rank?s.name+' · '+rank(s):'Character · '+s.role;
  return '<div class="entry">'+head(s.index)+'<div><strong>'+name+'</strong><p>'+desc+'</p></div><b>'+rewardText(r)+'</b></div>'
 }).join('');
 show('info','Last 50 draws',(lines||'<p>No draws yet.</p>')+action('draw','Back to draw'))
}
function pull(n){
 const chars=drawMode==='characters',pool=drawPool();
 if(!pool.length||(n!==1&&n!==10))return;
 if(st.tickets<n){shopPanel();toast('You need '+n+(n===1?' ticket':' tickets')+' for this draw.');return}
 daily();st.tickets-=n;st.count.draw=(st.count.draw||0)+n;drawResults=[];
 for(let j=0;j<n;j++){
  const base=pool[Math.floor(Math.random()*pool.length)];
  let result;
  if(chars){
   const dup=available(base),lv=dup?charLevel(base)+1:1;
   if(!dup)st.recruited.push(base.character);
   st.charLevels[base.character]=lv;
   result={i:base.index,dup,lv}
  }else{
   const k=skinTier(Math.floor(Math.random()*skinTotal));
   const i=base.index+k+1,dup=st.owned.includes(i);
   if(dup)st.coins+=dupes[k];else st.owned.push(i);
   result={i,dup}
  }
  drawResults.push(result);st.draws.unshift(result)
 }
 st.draws.length=Math.min(50,st.draws.length);save();update();
 if(!st.motion){reveal();return}
 show('spin','Opening chest…','<div class="banner"><div class="rotate"></div><div class="unbox">'+icon('chest')+'</div></div><div class="row center">'+action('reveal','Skip')+'</div>');
 for(let n=0;n<5;n++)tone(196+n*80,.21,.066,n*.14);
 spinTimer=setTimeout(reveal,960)
}
function reveal(){
 clearTimeout(spinTimer);chime();
 const multi=drawResults.length>1,chars=drawMode==='characters';
 const choices=drawResults.map((r,idx)=>{
  const s=list[r.i],caption=chars?'<b class="charStatus">'+s.role+'</b>':rank(s);
  const up=chars&&r.dup;
  return '<button class="prize'+(up?' levelUp':'')+'" data-act="view:'+r.i+'" style="--delay:'+(idx*.055)+'s;--tier:'+(chars?'var(--mint)':palette[s.rank])+'">'+card(r.i,!multi)+caption+'<strong>'+(chars?s.name:s.title)+'</strong><small>'+rewardText(r)+'</small></button>'
 }).join('');
 const prize=drawResults[0];
 const next=multi?action('pull:10','Draw 10 more '+icon('ticket')+'10','gold'):
  chars&&prize.dup?action('view:'+prize.i,'View character','gold'):action('wear:'+prize.i,'Equip','gold');
 show('results',chars?'Characters':'Skins','<div class="resultsGrid '+(multi?'multi':'')+'">'+choices+'</div><p class="note">Select a card to preview or equip.</p><div class="row center">'+action('draw','Back to draw')+next+'</div>',currency())
}
function quests(){
 daily();
 const body=missionList.map(([k,name,goal,n,pic,img])=>{
  let a=st.count[k]||0,done=!!st.missions[k];
  return '<div class="entry">'+icon(img)+'<div><strong>'+name+'</strong><p class="prizeLine">'+icon(pic)+' '+n+(goal?' · '+Math.min(a,goal)+' / '+goal:'')+'</p></div>'+action('claim:'+k,done?'Claimed':a>=goal?'Claim':'Pending',!done&&a>=goal?'gold':'btn',done||a<goal)+'</div>'
 }).join('');
 show('quests','Daily missions',body+'<p class="note">Missions reset at midnight on this device.</p>',currency())
}
function claim(key){
 daily();
 const mission=missionList.find(([k])=>k===key);
 if(!mission||st.missions[key]||(st.count[key]||0)<mission[2])return;
 const [,,,n,pic]=mission;
 st.missions[key]=true;st[pic==='coin'?'coins':'tickets']+=n;
 save();update();quests();chime();toast('Received '+n+(pic==='coin'?' coins':' ticket'))
}
function statsPage(){
 const labels={win:"Victory",loss:"Defeat",draw:"Draw",quit:"Left early"};
 const lines=st.records.map(r=>'<div class="entry">'+icon(r.won?'trophy':'flag')+'<div><strong>'+(labels[r.outcome]||(r.won?'Goal reached':'Round over'))+'</strong><p>'+Math.floor(r.time/60)+' min '+r.time%60+' sec · Provinces claimed '+r.taken+'</p></div><b>'+(r.coins===undefined?r.peak.toFixed(2)+'%':'+'+coins(r.coins)+' coins')+'</b></div>').join('');
 show('stats','My stats','<div class="figures"><div>Rounds<b>'+st.rounds+'</b></div><div>Wins<b>'+st.wins+'</b></div><div>Best share<b>'+st.best.toFixed(2)+'%</b></div></div><h2>Last 10 rounds</h2>'+(lines||'<p>Play your first round to see your stats.</p>')+'<p class="note">'+Economy.rewardText+'<br>Earn 5 XP per 5 provinces up to 30 XP, plus 40 XP for a win.</p>')
}
function selectMode(){
 const bot=st.mode==='bot';
 const options=[['bot','bot','Vs. bots'],['pvp','team','Multiplayer']].map(([id,pic,title])=>
  '<button data-act="type:'+id+'" aria-pressed="'+(st.mode===id)+'">'+icon(pic)+title+'</button>').join('');
 const tabs='<div class="gameTypes">'+options+'</div>';
 const desc=['Choose a starting province and expand at your own pace.','Claim neighboring provinces one at a time.','Plan a route across national borders.'];
 const stages=levels.map((name,i)=>'<button class="stage" data-act="level:'+i+'" aria-pressed="'+(st.difficulty===i)+'"><i>'+'<b></b>'.repeat(i+1)+'</i>'+name+'</button>').join('');
 const cpu='<h2>Difficulty</h2><div class="stages">'+stages+'</div><p>'+desc[st.difficulty]+'</p>';
 const others=[66,78,60,96,84].filter(i=>list[i].character!==list[st.player].character);
 const lineup=[others[0],others[1],st.player,others[2],others[3]].map((i,j)=>'<div>'+head(i)+(j===2?'<b>You</b>':'')+'</div>').join('');
 const players='<div class="lineup">'+lineup+'</div><p>Choose a starting province and expand on a shared map.</p>';
 show('mode','Game mode',tabs+(bot?cpu:players)+action('play',sym('arrow')+'Open map','gold'),'<small class="sample">Preview</small>');
}

function settings(){
 const switches=[['sound','Button and chest sounds'],['motion','Lobby animations']].map(([key,title])=>'<div class="entry"><div>'+title+'</div><button class="btn" aria-pressed="'+st[key]+'" data-act="toggle:'+key+'">'+(st[key]?'On':'Off')+'</button></div>').join('');
 show('settings','Settings',switches+'<p>'+(saved?'This browser saves character levels, outfits, tickets and stats automatically. Closing the game mid-round loses that round’s progress.':'This browser blocks saving. Closing the page will erase your progress.')+'</p>',currency())
}
function help(){
 show('help','How to play',[
 ['flag','Pick a starting province','Search for a country or province, or tap the map to see its borders. Plant your flag when you’re ready.'],
 ['team','Watch your rivals','Choose a bot difficulty before planting your flag. All 49 rivals start with the same resources as you. Open Diplomacy to follow construction. Capture a province to keep its finished buildings and levels.'],
 ['task','Expand your gold territory','Use Army to station troops. Send 200 from reserves or a nearby garrison to a mint-green province. Capture starts on arrival.'],
 ['flag','Build and train','Build on gold territory. Place the same building on top to upgrade it. Civilians generate income or train as troops. Level 5 barracks activate your marshal’s skill.'],
 ['task','Build infrastructure','Place buildings within the circle to connect them. Each extra copy increases build and upgrade prices for that type up to 2.5×. Gold routes to foreign depots pay both countries. Tap Treasury to check your income.'],
 ['world','Transport','Coastal shipyards and airports send cargo automatically. Check Transport in the treasury to track ships and flights. Both countries earn gold on arrival.'],
 ['task','Research and sail','Research and build a shipyard for one ship. Own a coast, then select Available → Coastal destinations to send troops by sea.'],
 ['team','Diplomacy and news','Tap a flag to negotiate, trade or declare war. Airports enable exports. Open World News for recent events.'],
 ['trophy','Win a match','The two-hour clock starts when you plant your flag. Take 80% for an instant win or lead in provinces when time runs out. '+Economy.rewardText],
 ['team','Change characters','Arin and Dario are free. Tap either one to preview the roster and equip unlocked characters.'],
 ['market','Skin Market','Try a fixed-price sale or a one-for-one swap. Switch demo players in the market to try both sides. Demo skins and balances stay separate from the game.'],
 ['chest','Draw characters and skins','Draw characters to unlock them or gain one level per duplicate. Draw skins for unlocked characters. Duplicate skins earn coins. Earn tickets from missions, or trade coins for tickets. You can also buy skins in the Shop.']
 ].map(([pic,name,line])=>'<div class="entry">'+icon(pic)+'<div><strong>'+name+'</strong><p>'+line+'</p></div></div>').join(''))
}
function play(){
 if(el('match'))return;
 if(modal.open)dismiss();
 root.hidden=true;el('toast').hidden=true;
 const frame=document.createElement('iframe');
 frame.id='match';frame.title='Province Conquest';frame.allowFullscreen=true;
 if(gameSource)frame.srcdoc=gameSource;else frame.src='game/index.html';
 document.body.append(frame);frame.focus()
}
function record(round,match){
 const {id,time,taken,best}=round;
 const total=Number(match.dataset.total);
 if(!Number.isSafeInteger(total)||total<1||!Number.isSafeInteger(id)||id!==Number(match.dataset.round||0)+1||
    !Number.isSafeInteger(time)||time<0||time>Economy.seconds||!Number.isSafeInteger(taken)||taken<1||taken>total||
    !Number.isSafeInteger(best)||best<0||best>total-taken)return;
 const outcome=Economy.outcome(round,total),won=outcome==='win',peak=100*taken/total;
 const prize=Economy.reward(taken,outcome);
 refreshProgress();
 if(!Number.isSafeInteger(st.coins+prize.coins)||!Number.isSafeInteger(st.xp+prize.xp))return;
 match.dataset.round=String(id);
 daily();st.rounds++;st.best=Math.max(st.best,peak);
 if(won){st.wins++;st.count.win=1}
 if(taken>=5)st.count.play=1;
 st.coins+=prize.coins;st.xp+=prize.xp;
 st.records.unshift({time,peak,won,taken,outcome,best,...prize});st.records.length=Math.min(10,st.records.length);save();
 return prize.coins?'+'+prize.coins+' coins · +'+prize.xp+' XP':'Round stats saved.'
}
window.addEventListener('message',e=>{
 const match=el('match');
 if(!match||e.source!==match.contentWindow)return;
 if(e.data?.type==='lobby-ready'){
  if(!Number.isSafeInteger(e.data.total)||e.data.total<1)return;
  match.dataset.total??=String(e.data.total);
  match.contentWindow.postMessage({type:'lobby-init',mode:st.mode,difficulty:st.difficulty,name:playerName(),face:media.sheets[st.player].src,
   marshal:list[st.marshal].character,marshalName:list[st.marshal].name,marshalFace:media.sheets[st.marshal].src},'*');
 }else if(e.data?.type==='lobby-result'){
  const message=e.data.round&&record(e.data.round,match);
  if(!e.data.exit)return;
  match.remove();root.hidden=false;room.resize();update();el('start').focus({preventScroll:true});
  chainPanel('sync');
  if(message){talk('Welcome back! Check Stats to see how we did.');toast(message)}
 }
});
modal.oncancel=e=>{e.preventDefault();if(overlay==='market'&&skinMarket.back())return;dismiss()};
modal.addEventListener('click',e=>{if(e.target===modal)dismiss()});
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-act]');
 if(!b||b.disabled||!media)return;
 const [a,k]=b.dataset.act.split(':'),n=Number(k);
 if(refreshProgress()){
  update();
  if(modal.open&&overlay!=='market'&&overlay!=='chain'){dismiss();toast('Your progress changed in another tab. Review your updated balance.');return}
 }
 if(a!=='toggle')tone(468);
 switch(a){
  case 'profile':profile();break;
  case 'full':
   try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('Full screen is unavailable on this device.')}break;
  case 'settings':settings();break;
  case 'toggle':
   st[k]=!st[k];tone(544);save();update();settings();break;
  case 'chain':chainPanel(k);break;
  case 'close':dismiss();break;
  case 'talk':daily();st.count.talk=(st.count.talk||0)+1;talk();save();update();break;
  case 'wardrobe':character(st[k||category]);break;
  case 'view':character(n);break;
  case 'scenes':chooseScene();break;
  case 'switch':swapScene(focusSkin.index,n);save();character(focusSkin.index);break;
  case 'wear':equip(n);break;
  case 'draw':drawHall(k);break;
  case 'pull':pull(n);break;
  case 'reveal':reveal();break;
  case 'rates':rates();break;
  case 'history':drawHistory();break;
  case 'store':shopPanel();break;
  case 'shop':shopPanel(k);break;
  case 'redeem':
   if(Economy.redeem(st,n)){save();update();shopPanel();chime();toast('Received '+n+(n===1?' ticket':' tickets'))}break;
  case 'market':skinMarket.open();break;
  case 'quests':quests();break;
  case 'claim':claim(k);break;
  case 'stats':statsPage();break;
  case 'help':help();break;
  case 'mode':selectMode();break;
  case 'type':case 'level':
   if(a==='type')st.mode=k;else st.difficulty=n;
   save();update();lineIndex=-1;talk();selectMode();break;
  case 'play':play();break
 }
});
boot().catch(err=>{console.error(err);el('load').textContent='Could not load the lobby. Reopen pixel-atlas-provinces.html in your browser.'});
