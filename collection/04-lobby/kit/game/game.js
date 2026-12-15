'use strict';
const board=el('map'),terrain=new Image(),rates=[10,25,35,50,75];
let camera,g,view,phase='setup',origin=null,rate=1,share=25;
let hover=null,needsDraw=true,previous=0,simTime=0,dialogMode='',zoomTrip=null,lastHUD=0;
const handles=new Map(),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const pct=n=>(n/g.total*100).toFixed(2)+'%';
const count=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0');
const label=(id,s)=>{if(el(id).textContent!==s)el(id).textContent=s};
function notice(text,type='',duration=2450){
  const b=el('notice');b.hidden=!text;b.className='hud center '+type;b.textContent=text;
  clearTimeout(notice.timer);notice.timer=setTimeout(()=>b.hidden=true,duration);
}
function swatch(color){
  const d=document.createElement('span');d.className='dot';d.style.background=color;return d;
}
function fraction(q){
  share=q;
  for(const b of el('ratios').children){
    const on=Number(b.value)===q;b.classList.toggle('on',on);
    b.setAttribute('aria-pressed',String(on));
  }
  hud();
}
function setPhase(s){
  phase=s;hover=null;el('tip').hidden=true;el('leaders').hidden=true;
  const setup=!g.started;
  el('summary').hidden=setup;el('guide').hidden=!setup;
  el('setup').hidden=!setup;el('playing').hidden=setup;
  el('pause').disabled=setup;el('start').disabled=!origin;
  el('home').disabled=!origin;
  label('heading',origin?'Flag placed':'Choose a starting point');
  label('subtitle',origin?'Tap to move the flag or press Start game.':'Click open land to place your capital.');
  el('pause').innerHTML=icon('pause');
  needsDraw=true;hud();
}
function getHomeScale(){
  return limit(Math.round(Math.min(camera.vw/162,camera.vh/97)),5,12);
}
function fly(x,y,s,ms=500){
  if(reduce||!ms){camera.set(x,y,s);zoomTrip=null;needsDraw=true;return}
  zoomTrip={x,y,s,mx:camera.cx,my:camera.cy,ms,start:performance.now(),a:camera.scale};
}
function home(){
  const c=camera;
  const p=g.started?{x:g.me.ax,y:g.me.ay}:origin;
  if(!p)return;
  const s=g.started?getHomeScale():limit(Math.min(c.vw/305,c.vh/255),2,5.25);
  fly(p.x,p.y-(g.started?0:6),s,450);
}
function fitSetup(){
  // Keep the poles clear of both control bars while choosing a start.
  const margin=Math.max(el('top').getBoundingClientRect().bottom,camera.vh-el('dock').getBoundingClientRect().top)+6;
  camera.fit=Math.min(camera.vw/W,Math.max(camera.vh*.5,camera.vh-2*margin)/H);
  camera.home();
}
function setup(){
  origin=null;zoomTrip=null;
  setPhase('setup');fraction(25);fitSetup();
}
let peak=0;
function report(exit){
 if(parent===window)return;
 const round=g.started?{time:Math.floor(g.time),peak,won:g.trophy,taken:g.taken}:null;
 parent.postMessage({type:'lobby-result',exit,round},'*')
}
function reset(){
  if(g.started)report(false);
  peak=0;
  g.reset();view.effects=[];view.lastMap=-1;
  simTime=0;rate=1;el('speed').textContent='1×';
  el('fronts').replaceChildren();notice('');
  setup();
}
function start(){
  if(g.started||!origin)return;
  if(!g.begin(origin.x,origin.y,el('name').value)){
    notice('Choose another open spot on land.');return;
  }
  el('yourName').textContent=g.me.name;
  label('objective',g.island?'Whole island':'Goal 1%');
  el('name').blur();simTime=0;setPhase('playing');camera.resize();
  home();notice('Click open land to expand • Click a neighboring region to capture it', '',4500);
}
function target(x,y){
  const a=camera.screenToWorld(x,y);
  const id=camera.contains(a.x,a.y)?g.tiles[Math.floor(a.y)*W+Math.floor(a.x)]:-1;
  return {id,x:a.x,y:a.y};
}
function clickAt(x,y){
  if(dialogMode||phase==='over')return;
  const a=target(x,y);
  if(a.id<0){notice('Choose a spot on land.');return}
  if(!g.started){
    const p=g.location(a.x,a.y);
    if(!p){notice('No room here. Try an open spot nearby.');return}
    origin=p;zoomTrip=null;setPhase('setup');
    view.effect(p.x,p.y,'#fff6bb');notice('');needsDraw=true;return;
  }
  if(a.id===1){notice('Click outside your gold territory to expand.');return}
  if(!g.borders(g.me,a.id)){
    notice(a.id?'You need a shared border. Expand closer first.':'No open land nearby. Try a neighboring region.');return;
  }
  const order=g.send(g.me,a.id,share,a.x,a.y);
  if(!order){notice('Wait for more troops to arrive.');return}
  notice('');view.effect(a.x,a.y,a.id?'#ffefae':'#ffffff');
  hud();needsDraw=true;
}
function tooltip(){
  const tip=el('tip');
  if(!hover||hover.x<7||hover.y<7||handles.size||dialogMode||zoomTrip){tip.hidden=true;return}
  const a=target(hover.x,hover.y);
  if(a.id<0){tip.hidden=true;return}
  const f=g.factions[a.id],you=g.me;
  const who=el('who'),stats=el('stats'),action=el('action');
  const name=f?(f.name+(f.human?' · You':f.quiet?' · Bot':'')):'Open land';
  if(who.textContent!==name){
    who.replaceChildren(swatch(f?f.c:'#c5e7ae'),document.createTextNode(name));
  }
  const send=compact(Math.floor(you.troops*share/100));
  stats.hidden=!f||!g.started;
  if(f)stats.textContent='Troops '+compact(f.troops)+'  ·  Land '+pct(f.size);
  let text,type='';
  if(!g.started){text=f?'Already claimed':'Click to place your capital';type=f?'danger':''}
  else if(a.id===1)text='Your territory';
  else if(!g.borders(you,a.id)){
    type='danger';text=a.id?'No shared border':'No open land nearby';
  }
  else {text=(a.id?'Click to capture · ':'Click to expand · ')+send;type=a.id?'attack':''}
  action.textContent=text;action.className=type;tip.hidden=false;
  const w=tip.offsetWidth,h=tip.offsetHeight;
  tip.style.left=(hover.x+w+25>camera.vw?hover.x-w-16:hover.x+17)+'px';
  tip.style.top=(hover.y+h+28>camera.vh?hover.y-h-14:hover.y+17)+'px';
}
function leaderboard(){
  const panel=el('leaders');if(panel.hidden)return;
  const list=g.factions.slice(1).filter(f=>f.size).sort((a,b)=>b.size-a.size);
  const title=document.createElement('header');title.textContent='Land ranking · '+list.length+' left';
  panel.replaceChildren(title);
  const top=list.slice(0,6);if(!top.includes(g.me)&&g.me.size)top.push(g.me);
  for(const f of top){
    const row=document.createElement('div'),rank=document.createElement('b'),score=document.createElement('em');
    rank.textContent='#'+(list.indexOf(f)+1);score.textContent=pct(f.size);
    if(f.human)row.className='me';
    row.append(rank,swatch(f.c),document.createTextNode(f.name),score);panel.append(row);
  }
}
function orders(){
  const panel=el('fronts'),show=new Set();
  for(const o of g.orders){
    if((o.who!==1&&o.to!==1)||o.left<=0)continue;
    const incoming=o.who!==1,f=g.factions[incoming?o.who:o.to];
    if(!o.box){
      const row=o.box=document.createElement('div');row.className='front'+(incoming?' incoming':'');
      const title=document.createElement('strong');
      title.append(swatch(f?f.c:'#8fedbd'),document.createTextNode(!f?'Expand':(incoming?'Defend against ':'Capture ')+f.name));
      row.append(title,document.createElement('b'));
      if(!incoming){
        const back=document.createElement('button');back.innerHTML=icon('undo');
        back.title='Recall remaining troops';back.setAttribute('aria-label',back.title);
        back.onclick=()=>{if(o.left>0){g.cancel(o);hud();notice('Troops recalled')}};
        row.append(back);
      }
      const bar=document.createElement('div');bar.className='bar';bar.append(document.createElement('div'));row.append(bar);
      panel.append(row);
    }
    if(!o.box.isConnected)panel.append(o.box);
    show.add(o.box);
    o.box.querySelector('b').textContent=compact(o.left);
    o.box.querySelector('.bar>div').style.width=(100*o.left/o.original)+'%';
  }
  for(const row of [...panel.children])if(!show.has(row))row.remove();
}
function hud(){
  if(!g.started)return;
  const m=g.me;peak=Math.max(peak,m.size/g.total*100);
  label('troops',compact(m.troops));label('cap','/ '+compact(g.cap(m)));
  label('gain','+'+Math.round(g.income(m))+'/s');
  el('supply').style.width=Math.min(100,100*m.troops/g.cap(m))+'%';
  label('amount',compact(Math.floor(m.troops*share/100)));
  label('area',m.size.toLocaleString('en-US')+' tiles');
  label('percent',pct(m.size));label('clock',count(g.time));label('rank','#'+g.rank());
  el('fill').style.width=Math.min(100,m.size*100/g.goal)+'%';
  orders();leaderboard();
}
function closeDialog(){
  el('backdrop').hidden=true;dialogMode='';
  el('pause').innerHTML=icon('pause');previous=performance.now();needsDraw=true;
  if(document.activeElement instanceof HTMLButtonElement)document.activeElement.blur();
}
function modal(mode){
  if(dialogMode)return;
  dialogMode=mode;hover=null;el('tip').hidden=true;el('leaders').hidden=true;
  const over=mode==='over',win=mode==='win',restart=mode==='restart';
  const leave=mode==='leave';
  const names={leave:'Return to lobby?',help:'How to play',pause:'Paused',restart:'Restart game?',win:g.island?'You control the island!':'You control 1% of the world!',over:'You lost all your land'};
  el('symbol').innerHTML=icon(win?'cup':restart?'restart':mode==='pause'?'pause':mode==='help'?'help':'flag');
  label('title',names[mode]);
  const help='<p><b>1. Place your capital</b> Click open land to plant your flag. You can move it until you press Start game.</p><p><b>2. Expand</b> Click open land. Your gold territory spreads toward that spot. Click again to send more troops.</p><p><b>3. Capture land</b> Click a neighboring territory, including gray bot territory. Set the percentage of troops to send at the bottom. Use the arrow in the list to recall the remaining troops.</p><p><b>Goal</b> Control 1% of the land or take the entire island if it is smaller. You can keep playing after you reach your goal.</p><p>Drag to pan. Scroll or pinch to zoom. Press C to return to your territory and Space to pause.</p>';
  const stats='Time '+count(g.time)+' · Land '+pct(g.me.size)+'<br>Factions defeated '+g.taken;
  el('message').innerHTML=leave?'End this round and save your stats? You cannot resume this round.<br><br>'+stats:mode==='help'?help:restart?'You will lose your land and troops and choose a new starting point.':stats;
  el('backLobby').hidden=parent===window||!(win||over||mode==='pause');
  el('backLobby').onclick=()=>{if(win||over)report(true);else{closeDialog();modal('leave')}};
  el('ok').textContent=leave?'End round':over||restart?'Restart':mode==='help'?'Got it':'Resume';
  el('other').hidden=mode==='help'||over;el('other').textContent=restart||leave?'Cancel':'Restart';
  el('ok').onclick=()=>{if(leave){report(true);return}closeDialog();if(over||restart)reset()};
  el('other').onclick=()=>{closeDialog();if(!restart&&!leave)modal('restart')};
  if(mode==='pause')el('pause').innerHTML=icon('play');
  el('backdrop').hidden=false;el('ok').focus({preventScroll:true});
}
function pause(){
  if(dialogMode==='pause')closeDialog();
  else if(g.started&&!dialogMode)modal('pause');
}
function loop(now){
  requestAnimationFrame(loop);
  const delta=Math.min(.25,Math.max(0,(now-previous)/1000));previous=now;
  if(dialogMode||document.hidden)return;
  if(phase==='playing'){
    simTime+=delta*rate;
    while(simTime>=STEP){
      simTime-=STEP;g.tick();needsDraw=true;
      if(!g.me.size){phase='over';modal('over');break}
      if(!g.trophy&&g.me.size>=g.goal){g.trophy=true;modal('win');break}
    }
  }
  if(zoomTrip){
    const z=zoomTrip,t=limit((now-z.start)/z.ms,0,1),k=1-(1-t)**3;
    camera.set(z.mx+(z.x-z.mx)*k,z.my+(z.y-z.my)*k,z.a*(z.s/z.a)**k);
    if(t===1)zoomTrip=null;
    needsDraw=true;
  }
  if(needsDraw||view.effects.length||(!g.started&&origin&&!reduce&&now-lastHUD>65)){
    view.draw(now);tooltip();hud();
    needsDraw=false;lastHUD=now;
  }
}
function changeZoom(dir){
  const c=camera;
  const levels=[c.fit,.5,.75,1,1.5,2,3,4,5,6,8,10,12,16,20,24,32];
  const s=dir>0?levels.find(z=>z>c.scale+.001):levels.reverse().find(z=>z<c.scale-.001);
  if(s){zoomTrip=null;c.set(c.cx,c.cy,s);needsDraw=true}
}
function controls(){
  const c=camera;
  for(const q of rates){
    const b=document.createElement('button');
    b.textContent=q+'%';b.value=q;b.onclick=()=>fraction(q);
    el('ratios').append(b);
  }
  el('name').oninput=()=>needsDraw=true;
  el('name').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)start()};
  el('home').onclick=()=>home();el('world').onclick=()=>fly(W/2,H/2,c.fit);
  el('level').onclick=()=>fly(c.cx,c.cy,Math.max(c.fit,1),200);
  el('out').onclick=()=>changeZoom(-1);el('in').onclick=()=>changeZoom(1);
  el('help').onclick=()=>modal('help');
  el('start').onclick=start;
  el('speed').onclick=()=>{rate=rate===4?1:rate*2;label('speed',rate+'×')};
  el('restart').onclick=()=>g.started?modal('restart'):reset();
  el('pause').onclick=pause;
  el('ranking').onclick=()=>{el('leaders').hidden=!el('leaders').hidden;leaderboard()};
  if(!document.fullscreenEnabled)el('full').hidden=true;
  el('full').onclick=async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
    catch{notice('This browser does not support full screen.')}
  };
  const overview=el('overview');
  const relocate=e=>{
    const r=overview.getBoundingClientRect();
    zoomTrip=null;c.set((e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H,Math.max(c.scale,c.fit*3.5));needsDraw=true;
  };
  overview.onpointerdown=e=>{overview.setPointerCapture(e.pointerId);relocate(e)};
  overview.onpointermove=e=>{if(overview.hasPointerCapture(e.pointerId))relocate(e)};
  const loc=e=>{const r=board.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}};
  const pinch=()=>{
    const [a,b]=[...handles.values()];
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
  };
  let gesture,moved=false;
  board.onpointerdown=e=>{
    if(e.button!==0||handles.size>=2||dialogMode)return;
    if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
    el('leaders').hidden=true;el('tip').hidden=true;
    const p=loc(e);handles.set(e.pointerId,p);hover=null;
    board.setPointerCapture(e.pointerId);
    if(handles.size===1){gesture={at:p,prev:p};moved=false}
    else{
      moved=true;zoomTrip=null;const mid=pinch();
      gesture={anchor:c.screenToWorld(mid.x,mid.y),s:c.scale,d:mid.d};
    }
  };
  board.onpointermove=e=>{
    const p=loc(e);
    if(!handles.has(e.pointerId)){
      if(e.pointerType!=='touch'){hover=p;tooltip()}return;
    }
    handles.set(e.pointerId,p);
    if(handles.size===2){
      const mid=pinch();c.zoomAt(mid.x,mid.y,gesture.s*mid.d/gesture.d,gesture.anchor);
    }else{
      if(!moved&&Math.hypot(p.x-gesture.at.x,p.y-gesture.at.y)<(e.pointerType==='touch'?7:4))return;
      moved=true;zoomTrip=null;board.classList.add('drag');
      c.pan(p.x-gesture.prev.x,p.y-gesture.prev.y);gesture.prev=p;
    }
    needsDraw=true;
  };
  board.onpointerup=board.onpointercancel=board.onlostpointercapture=e=>{
    if(!handles.has(e.pointerId))return;
    const p=handles.get(e.pointerId);handles.delete(e.pointerId);
    if(handles.size===1){const q=[...handles.values()][0];gesture={at:q,prev:q};moved=true;return}
    board.classList.remove('drag');
    if(!moved&&e.type==='pointerup')clickAt(p.x,p.y);
  };
  board.onpointerleave=()=>{hover=null;el('tip').hidden=true};
  board.addEventListener('wheel',e=>{
    e.preventDefault();zoomTrip=null;
    const p=loc(e),v=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?240:1);
    c.zoomAt(p.x,p.y,c.scale*Math.exp(limit(-v*(e.ctrlKey?.009:.0037),-.8,.8)));
    needsDraw=true;
  },{passive:false});
  board.oncontextmenu=e=>e.preventDefault();
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.target instanceof HTMLInputElement)return;
    if(dialogMode){
      if(e.key==='Escape'&&dialogMode!=='over'||e.key===' '&&dialogMode==='pause'){
        e.preventDefault();closeDialog();
      }else if(e.key==='Tab'){
        e.preventDefault();
        const buttons=[...el('dialog').querySelectorAll('button:not([hidden])')];
        buttons[(buttons.indexOf(document.activeElement)+(e.shiftKey?-1:1)+buttons.length)%buttons.length].focus();
      }
      return;
    }
    if(e.key===' '&&e.target instanceof HTMLButtonElement&&!g.started)return;
    const key=e.key.toLowerCase();
    switch(key){
      case ' ':case 'p':pause();break;
      case 'escape':if(!el('leaders').hidden)el('leaders').hidden=true;else pause();break;
      case 'f':el('full').click();break;
      case 'r':el('restart').click();break;
      case 'c':home();break;
      case '0':el('world').click();break;
      case '1':el('level').click();break;
      case '+':case '=':changeZoom(1);break;
      case '-':case '_':changeZoom(-1);break;
      case '?':modal('help');break;
      case 'q':fraction(rates[Math.max(0,rates.indexOf(share)-1)]);break;
      case 'e':fraction(rates[Math.min(rates.length-1,rates.indexOf(share)+1)]);break;
      case 'arrowleft':case 'arrowright':case 'arrowup':case 'arrowdown':
        zoomTrip=null;c.pan(key==='arrowleft'?64:key==='arrowright'?-64:0,key==='arrowup'?64:key==='arrowdown'?-64:0);needsDraw=true;break;
      default:return;
    }
    e.preventDefault();
  });
  new ResizeObserver(()=>{
    if(c.vw===board.clientWidth&&c.vh===board.clientHeight)return;
    const fitted=c.scale<=c.fit+.001;
    zoomTrip=null;c.resize();
    if(!g.started&&fitted)fitSetup();
    needsDraw=true;
    if(dialogMode)view.draw(performance.now());
  }).observe(board);
  document.addEventListener('visibilitychange',()=>{
    previous=performance.now();if(document.hidden&&phase==='playing'&&!dialogMode)modal('pause');
  });
}
terrain.onload=()=>{
  camera=new PixelMap(board,terrain,landRuns);
  g=new Realm(camera.land,initialRoster);
  view=new Display(camera,g);g.note=notice;
  controls();setup();
  if(parent!==window){
    el('leave').hidden=false;el('wordmark').style.display='none';
    el('leave').onclick=()=>g.started?modal('leave'):report(true);
    window.addEventListener('message',e=>{
      if(e.source!==parent||e.data?.type!=='lobby-init'||g.started)return;
      const {name,mode,difficulty,face}=e.data;
      if(typeof name==='string')el('name').value=name.slice(0,14);
      const level=Number.isInteger(difficulty)&&['Easy','Medium','Hard'][difficulty];
      label('modeName',mode==='pvp'?'Multiplayer · Preview':'Bot · '+(level||'Medium'));
      if(typeof face==='string'&&(face.startsWith('data:image/png;base64,')||face.startsWith(new URL('../sheets/',document.baseURI).href))){
        for(const badge of document.querySelectorAll('.personal>i')){
          const portrait=new Image();portrait.src=face;portrait.alt='';
          badge.replaceChildren(portrait);badge.classList.add('face')
        }
      }
    });
    parent.postMessage({type:'lobby-ready'},'*')
  }
  el('loading').hidden=true;requestAnimationFrame(loop);
};
terrain.onerror=()=>label('loading','Could not load the map');
terrain.src='assets/world.png';
