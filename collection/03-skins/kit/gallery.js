(() => {
'use strict';
const $=id=>document.getElementById('skin-'+id);
const root=document.getElementById('collection');
const colors=['#d2e1ef','#79e6ae','#6fc6ff','#ce9cff','#ffcd62','#ff808c'];
const shadows=['#617892','#2c865f','#3263ab','#713caf','#b06722','#b52947'];
function crown(rank){
 const hue=colors[rank],dark=shadows[rank];
 const wings=[
  '<path d="M23 10H11V8H7v2h2v2h11v2h4z" fill="#bc7e38"/><path d="M23 9H11V7H7v2h2v2h11v2h4z" fill="#ffe299"/>',
  '<path d="M26 13h-8v-1h-6v2h3v1h4v2h7z" fill="#bb7738"/><path d="M25 13h-6v-1h-7v1h4v1h4v1h5z" fill="#ffd074"/>',
  '<path d="M24 7h-9V5H9V3H1v2h3v2h4v1h4v1h11z" fill="#ffc158"/><path d="M2 3h7v2h6v1H8V4H2z" fill="#fff2b9"/>',
  '<path d="M27 15h-3v1h-3v1h-2v1h7v-1h2zM28 5h-4V3h-2V1h-2v4h2v2h5z" fill="#ffdb88"/>',
  '<path d="M5 12h1v2h2v1H6v2H5v-2H3v-1h2zM16 0h1v1h1v1h-1v1h-1V2h-1V1h1z" fill="'+hue+'"/>'
 ].slice(0,rank).join('');
 $('crown').innerHTML='<svg viewBox="0 0 69 19"><g>'+wings+'</g><g transform="translate(69 0) scale(-1 1)">'+wings+'</g>'+
 '<path fill="#b07234" d="M32 0h5v2h2v2h3v2h3v6h-3v2h-2v2h-3v2h-2v1h-2v-1h-2v-2h-2v-2h-2v-2h-3V6h3V4h3V2h2z"/>'+
 '<path fill="#ffdf8b" d="M32 0h5v2h2v2h3v2h2v4h-2v2h-2v2h-2v2h-2v2h-3v-2h-2v-2h-2v-2h-2v-2h-2V6h2V4h3V2h2z"/>'+
 '<path fill="#28213a" d="M32 2h5v2h2v2h2v4h-2v2h-2v2h-2v2h-1v-2h-2v-2h-2v-2h-2V6h2V4h2z"/>'+
 '<path fill="'+dark+'" d="M33 4h3v2h2v1h1v3h-2v2h-2v2h-1v-2h-2v-2h-2V7h1V6h2z"/>'+
 '<path fill="'+hue+'" d="M33 4h3v2h2v1h1v2h-5v3h-2v-2h-2V7h1V6h2z"/>'+
 '<path fill="#fff9d8" d="M33 5h2v2h-2v2h-2V7h2z"/></svg>';
}

globalThis.startGallery=function(){
 const {list,draw,download,edit,scene,setScene,thumbnail}=globalThis.Skins;
 const stage=root.querySelector('.skin-stage'),active=$('active').querySelector('canvas'),pair=$('pair').querySelector('canvas');
 let selected=list[53],comparing=false,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let t=0,reveal=0,previous=0;
 const recent={marshal:48,player:54};
 function tiles(container,count){
  return Array.from({length:count},()=>{
   const b=document.createElement('button'),pic=document.createElement('canvas');
   const crop=document.createElement('span'),label=document.createElement('b');
   crop.append(pic);b.append(crop,label);container.append(b);
   return {b,pic,label};
  });
 }
 const roster=tiles($('roster'),9),ranks=tiles($('ranks'),6);
 const scenes=$('scenes'),options=tiles($('options'),list.length/6);
 function applyScene(index){
  setScene(selected.index,index);
  scenes.close();
  choose(selected.index);
 }
 $('background').onclick=()=>{
  const current=scene(selected.index);
  $('scenes-tier').textContent=selected.rarity;
  $('reset').disabled=current===selected.index;
  options.forEach(({b,pic,label},i)=>{
   const s=list[i*6+selected.rank];
   label.textContent=s.name;
   b.title=s.name+' · '+s.title+(s===selected?' · Original background':'');
   b.setAttribute('aria-label',b.title);
   b.setAttribute('aria-pressed',s.index===current);
   b.onclick=()=>applyScene(s.index);
   thumbnail(pic,s.index);
  });
  scenes.showModal();
  $('options').scrollTop=0;
 };
 $('reset').onclick=()=>applyScene(selected.index);
 $('close').onclick=()=>scenes.close();
 scenes.onclick=e=>{if(e.target===scenes)scenes.close()};
 function paint(){
  const intro=paused?Infinity:t-reveal;
  draw(active,selected.index,t,intro,3);
  if(comparing)draw(pair,selected.index-selected.rank,t,Infinity,3);
  for(const item of roster)draw(item.pic,item.index,t,Infinity,2);
 }
 function syncCompare(){
  $('compare').disabled=!selected.rank;
  if(!selected.rank)comparing=false;
  $('pair').hidden=!comparing;
  stage.classList.toggle('comparing',comparing);
  $('compare').setAttribute('aria-pressed',comparing);
  $('compare').querySelector('span').textContent=comparing?'Single view':'Compare';
  $('compare').title=$('compare').getAttribute('aria-label');
  $('active').querySelector('b').textContent=selected.rarity;
  paint();
 }
 function choose(index){
  selected=list[index];
  const {rank,category,name,role,title,rarity}=selected;
  $('background').hidden=rank<4;
  const alternate=rank>=4&&scene(index)!==index;
  $('background').classList.toggle('changed',alternate);
  $('background').title=alternate?'Background by '+list[scene(index)].name:'Background';
  recent[category]=index-rank;
  reveal=t;
  root.style.setProperty('--tint',colors[rank]);
  for(const b of $('categories').children)b.setAttribute('aria-pressed',b.dataset.category===category);
  crown(rank);
  $('tier').textContent=rank?rarity:'Default';
  $('title').textContent=rank?title:'Original outfit';
  $('identity').textContent=name+'  ·  '+role;
  const base=category==='marshal'?0:54;
  function assign(tile,i,text,tip){
   tile.index=i;tile.b.onclick=()=>choose(i);
   tile.b.setAttribute('aria-pressed',i===index);
   tile.b.title=tip;tile.b.setAttribute('aria-label',tip);
   tile.label.textContent=text;
  }
  roster.forEach((tile,k)=>{
   const i=base+6*k+rank,s=list[i];
   assign(tile,i,s.name,s.name+' · '+s.title);
  });
  ranks.forEach((tile,k)=>{
   const i=index-rank+k,s=list[i];
   tile.b.style.setProperty('--tier',colors[k]);
   assign(tile,i,s.rarity,k?s.rarity+' · '+s.title:'Default · Original outfit');
   draw(tile.pic,i,0,Infinity,2);
  });
  syncCompare();
 }
 const step=d=>choose(roster[(Math.floor(selected.index/6)+d+9)%9].index);
 $('prev').onclick=()=>step(-1);
 $('next').onclick=()=>step(1);
 $('compare').onclick=()=>{comparing=!comparing;syncCompare()};
 for(const b of $('categories').children)b.onclick=()=>choose(recent[b.dataset.category]+selected.rank);
 $('card').onclick=()=>download(selected.index,'card');
 $('sheet').onclick=()=>download(selected.index,'sheet');
 $('edit').onclick=()=>edit(selected.index);
 function motion(){
  const b=$('motion');
  b.title=paused?'Play animation':'Pause animation';
  b.setAttribute('aria-label',b.title);
  b.querySelector('path').setAttribute('d',paused?'M4 2h3v2h3v2h3v2h2v2h-2v2h-3v2H7v2H4z':'M4 3h4v12H4zm6 0h4v12h-4z');
 }
 $('motion').onclick=()=>{paused=!paused;motion();paint()};
 function frame(now){
  requestAnimationFrame(frame);
  if(root.hidden||paused||scenes.open){previous=now;return}
  if(now-previous<80)return;
  t+=Math.min(.1,(now-previous)/1000);previous=now;paint();
 }
 Skins.repaint=paint;motion();choose(53);requestAnimationFrame(frame);
};
})();
