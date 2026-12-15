'use strict';
// Troops includes every garrison. Only a dispatched mission reduces that total.
const garrisons=new Map(),forceMarkers=[];
const armyPanel=el('armyPanel'),station=el('station'),unitCount=el('unitCount'),unitSource=el('unitSource');
let movingFrom=0;
function forceSize(id){
 if(id)return garrisons.get(id)||0;
 let reserve=troops;
 for(const n of garrisons.values())reserve-=n;
 return reserve;
}
function setGarrison(id,n){
 if(n)garrisons.set(id,n);
 else garrisons.delete(id);
}
const forceName=id=>id?regions[id].n:'Reserves';
function readyForce(id,to){
 return Number.isSafeInteger(id)&&forceSize(id)>=captureCost&&(id===0||owned.has(id)&&(front.has(to.id)?to.adj.includes(id):!!regions[id].port));
}
function updateForces(target){
 el('organize').hidden=!capital;
 if(armyPanel.open)showForces();
 el('sendFrom').hidden=true;
 const previous=unitSource.dataset.target===String(target?.id)?unitSource.value:'';
 unitSource.replaceChildren();
 if(!target)return true;
 unitSource.dataset.target=target.id;
 const ids=[...garrisons.keys(),0].filter(id=>readyForce(id,target));
 for(const id of ids)unitSource.add(new Option(forceName(id)+' · '+formatCount(forceSize(id)),id));
 if(ids.length&&previous&&ids.includes(Number(previous)))unitSource.value=previous;
 el('sendFrom').hidden=!ids.length||!garrisons.size;
 return ids.length>0;
}
function openArmy(id=0){
 if(!capital||isPlacing())return;
 hideLists();el('tip').hidden=true;
 movingFrom=id||(!forceSize(0)&&garrisons.size?garrisons.keys().next().value:0);
 const target=owned.has(selected?.id)?selected:last;
 showForces(target.id===movingFrom?0:target.id);
 armyPanel.showModal();
}
el('organize').onclick=()=>openArmy();
el('closeArmy').onclick=()=>armyPanel.close();
function showForces(destination=Number(station.value)){
 text('armyPassive',commanderName+' · '+marshalPassive());
 const roster=el('roster');
 text('forceTotal',formatCount(troops)+' troops · '+formatCount(troops-forceSize(0))+' stationed');
 roster.replaceChildren();
 for(const id of [0,...garrisons.keys()]){
  const button=document.createElement('button');
  button.innerHTML='<img alt=""><span></span><b></b>';
  button.firstChild.src=iconBank.trooper;
  button.querySelector('span').textContent=forceName(id);
  button.lastChild.textContent=formatCount(forceSize(id));
  button.dataset.force=id;
  button.setAttribute('aria-pressed',id===movingFrom);
  button.onclick=()=>{
   movingFrom=id;showForces();
   roster.querySelector('[aria-pressed=true]').focus();
  };
  roster.append(button);
 }
 station.replaceChildren();
 for(const id of [0,...owned])if(id!==movingFrom){
  station.add(new Option(forceName(id)+' · '+formatCount(forceSize(id)),id));
 }
 if(destination!==movingFrom)station.value=destination;
 unitCount.max=forceSize(movingFrom);
 if(!armyPanel.open||!unitCount.value||unitCount.valueAsNumber>+unitCount.max)unitCount.value=Math.min(captureCost,+unitCount.max);
 checkMove();
}
function checkMove(){
 const n=unitCount.valueAsNumber,id=Number(station.value),available=forceSize(movingFrom);
 const valid=capital&&!isPlacing()&&station.value!==''&&id!==movingFrom&&(id===0||owned.has(id))&&
  (!movingFrom||owned.has(movingFrom))&&Number.isSafeInteger(n)&&n>0&&n<=available;
 el('moveUnits').disabled=!valid;
 text('moveUnits',!id?'Recall troops':movingFrom?'Move troops':'Station troops');
 text('transferHint',valid?forceName(id)+' · '+formatCount(forceSize(id))+' → '+formatCount(forceSize(id)+n):
  !available?'No troops here. Select another force or train more.':'Enter 1 to '+formatCount(available)+' troops.');
 return valid;
}
station.onchange=unitCount.oninput=checkMove;
for(const [id,amount] of [['oneUnit',n=>Math.min(captureCost,n)],['halfUnit',n=>Math.ceil(n/2)],['allUnits',n=>n]]){
 el(id).onclick=()=>{unitCount.value=amount(forceSize(movingFrom));checkMove()};
}
el('transfer').onsubmit=e=>{
 e.preventDefault();
 if(!armyPanel.open||!checkMove())return;
 const id=Number(station.value),n=unitCount.valueAsNumber;
 if(movingFrom)setGarrison(movingFrom,forceSize(movingFrom)-n);
 if(id)setGarrison(id,forceSize(id)+n);
 armyPanel.close();
 choose(regions[id]||capital);
 notice(formatCount(n)+' troops moved to '+forceName(id));
};

function drawGarrisons(ctx,used){
 forceMarkers.length=0;
 if(!capital||isPlacing()||cam.scale<3||!soldiers.naturalWidth)return;
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.textAlign='center';ctx.font='bold 12px monospace';
 const ids=[...garrisons.keys()];
 if(!garrisons.has(capital.id)&&forceSize(0))ids.push(0);
 for(const id of ids){
  const r=regions[id]||capital,n=forceSize(id);
  const pos=cam.worldToScreen(r.x/4,r.y/4);
  if(pos.x<-90||pos.y<-90||pos.x>cam.vw+90||pos.y>cam.vh+90)continue;
  const label=(id?'':'R ')+formatCount(n);
  const compact=cam.scale<8||Math.sqrt(r.size)*cam.scale/4<85;
  const h=compact?17:24,half=Math.max(compact?15:23,Math.ceil(ctx.measureText(label).width/2)+5);
  // Keep the group's anchor inside its own province, even near coastlines.
  const fits=(x,y)=>{
   if(used.some(b=>Math.abs(x-b.x)<half+b.half&&Math.abs(y-b.y)<h+b.h))return false;
   const p=cam.screenToWorld(x,y);
   if(!cam.isLand(p.x,p.y))return false;
   const cell=borders.at(p.x*4,p.y*4,cam.scale);
   return cell?cell===r:hit.isPointInPath(r.path,p.x*4,p.y*4,'evenodd');
  };
  let spot;
  for(let radius=0;radius<=96&&!spot;radius+=8){
   for(let i=0;i<(radius?12:1);i++){
    const x=Math.round(pos.x+radius*Math.cos(i*Math.PI/6)),y=Math.round(pos.y+radius*Math.sin(i*Math.PI/6));
    if(fits(x,y)){spot={id,region:r,x,y,half,h};break}
   }
  }
  if(!spot)continue;
  const {x,y}=spot;
  if(x<0||x>=cam.vw||y<0||y>=cam.vh)continue;
  used.push(spot);forceMarkers.push(spot);
  const count=compact?1:n>=400?3:n>=200?2:1,size=compact?23:32;
  for(let i=0;i<count;i++)ctx.drawImage(soldiers,0,0,32,32,x-Math.round(size*.4)+(i-(count-1)/2)*15,y-h+(i%2)*3,size,size);
  const bottom=y+h;
  ctx.fillStyle=id?'#ffd47f':'#8eefc6';ctx.fillRect(x-half,bottom-17,half*2,17);
  ctx.fillStyle='#102638';ctx.fillRect(x-half+1,bottom-16,half*2-2,15);
  ctx.fillStyle=id?'#ffd47f':'#8eefc6';ctx.fillText(label,x,bottom-4);
 }
 ctx.restore();
}
