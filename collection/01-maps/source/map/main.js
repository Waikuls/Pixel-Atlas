'use strict';
const el = id => document.getElementById(id);
const ns = 'http://www.w3.org/2000/svg';

// Pixel lettering and globe are drawn independently of the game texture.
function pixels(svg, color, rows, x0 = 0) {
  const path = document.createElementNS(ns,'path');
  let shape = '';
  rows.forEach((line, y) => [...line].forEach((ch, x) => {
    if (ch === '1') shape += 'M'+ (x+x0) +' '+y+'h1v1h-1z';
  }));
  path.setAttribute('d',shape);
  path.setAttribute('fill',color);
  svg.appendChild(path);
}
const chars = {
  P:[30,17,17,30,16,16,16], I:[31,4,4,4,4,4,31], X:[17,17,10,4,10,17,17],
  E:[31,16,16,30,16,16,31], L:[16,16,16,16,16,16,31],
  A:[14,17,17,31,17,17,17], T:[31,4,4,4,4,4,4], S:[15,16,16,14,1,1,30]
};
[...'PIXEL ATLAS'].forEach((letter,i)=>{
  if(chars[letter]) pixels(el('wordmark'), i<5 ? '#f7f3d9':'#f8cf75',chars[letter].map(n=>n.toString(2).padStart(5,'0')),i*6);
});
const globe = [
'....................','.......dddddd.......','.....ddaaagggdd.....','....daaaaggggggd....',
'...daagggggggbbbd...','..daagggggggbbbbbd..','..daggggagggbbgbbd..','.daaggggaabbbggggbd.',
'.daaaaggaabbbggggbd.','.daaabaaabbbbbggbbd.','.dabbgggggbbbbbbbcd.','.dbbgggggggbbbbbccd.',
'.dbbbgggggbbbbbbccd.','..dbbgggggbbbbcccd..','..dcbbgggbbbbccccd..','...dccgggbbbccccd...',
'....dccggccccccd....','.....ddccccccdd.....','.......dddddd.......','....................'];
for (let [key,color] of Object.entries({d:'#e7efd9',a:'#81d8e0',b:'#4097bf',c:'#2e7198',g:'#9ad197'}))
  pixels(el('globe'),color,globe.map(r=>[...r].map(v=>v===key?'1':'0').join('')));

const views = {
  europe: [970.5,230.5,248,153], greenland:[724.5,90.5,330,150],
  antarctica:[595.5,900.5,212,145], thailand:[1491,411,155,142]
};
const board = el('map'),mini = el('mini'),overview = el('overview');
const viewButtons = [...document.querySelectorAll('[data-view]')];
let image;
let camera, preset='world', pointer=null, frame=0, lastTap=null;
const hands = new Map();
let gesture, moved=false;
const localPoint = e => {
  const r=board.getBoundingClientRect();
  return {x:e.clientX-r.left, y:e.clientY-r.top};
};
const pinch = () => {
  const [a,b] = [...hands.values()];
  return { x:(a.x+b.x)/2, y:(a.y+b.y)/2, length:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)) };
};
function updatePoint(){
  const p=pointer && camera.screenToWorld(pointer.x,pointer.y);
  const ok=p&&camera.contains(p.x,p.y);
  el('coords').textContent=ok ? 'X '+String(Math.floor(p.x)).padStart(4,'0')+'  Y '+String(Math.floor(p.y)).padStart(3,'0') : p ? 'นอกแผนที่' : camera.width+' × '+camera.height+' px';
  const kind=ok ? (camera.isLand(p.x,p.y)?'land':'water') : '';
  el('terrain').dataset.kind=kind;
  el('terrain').textContent=kind==='land'?'แผ่นดิน':kind==='water'?'น้ำ':'';
}
function draw(){
  frame=0;
  camera.draw();
  const c=camera, fit=c.scale<=c.fit+.00001;
  board.classList.toggle('grab',!fit);
  el('level').textContent=fit?'พอดี':Number(c.scale.toFixed(2))+'×';
  el('in').disabled=c.scale>=c.max-.00001;
  el('out').disabled=fit;
  if(fit) preset='world';
  viewButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===preset)));
  mini.hidden=c.scale<c.fit*1.6;
  if(!mini.hidden){
    const box=el('window');
    box.style.left=100*Math.max(0,-c.left/c.scale/c.width)+'%';
    box.style.top=100*Math.max(0,-c.top/c.scale/c.height)+'%';
    box.style.width=100*Math.min(1,c.vw/c.scale/c.width)+'%';
    box.style.height=100*Math.min(1,c.vh/c.scale/c.height)+'%';
  }
  updatePoint();
}
function redraw() { if(!frame) frame=requestAnimationFrame(draw); }
function jump(id) {
  preset=id;
  pointer=null;
  if(id==='world') camera.home();
  else{
    const [x,y,w,h]=views[id];
    const portrait=camera.vh>camera.vw*1.22;
    const fit=Math.min(camera.vw/(portrait ? w*.62 : w),camera.vh/h);
    const s=Math.max(1,Math.round(fit*camera.ratio)/camera.ratio);
    camera.set(x,y,s);
  }
  redraw();
}
function step(direction, at = {x:camera.vw/2,y:camera.vh/2}) {
  const levels=[camera.fit,.25,.5,.75,1,1.5,2,3,4,5,6,8,10,12,16,20,24,32].filter(n=>n>=camera.fit);
  const s=direction>0?levels.find(n=>n>camera.scale*1.10 || n===camera.max):levels.reverse().find(n=>n<camera.scale*.91 || n===camera.fit);
  if(s!==undefined){ preset=null; camera.zoomAt(at.x,at.y,s); redraw(); }
}
function trackMini(e){
  const r=overview.getBoundingClientRect();
  const x=(e.clientX-r.left)/r.width*camera.width, y=(e.clientY-r.top)/r.height*camera.height;
  camera.set(x,y,camera.scale);
  preset=null;pointer=null;redraw();
}
function start(){
  camera=new PixelMap(board,image,landRuns);
  overview.getContext('2d').drawImage(image,0,0,overview.width,overview.height);
  el('status').hidden=true;
  const reflow=()=>{
    camera.resize();
    if(preset) jump(preset); else redraw();
  };
  new ResizeObserver(reflow).observe(board);
  window.addEventListener('resize',reflow);
  if(camera.vh>camera.vw*1.22) jump('europe');
  draw();
  viewButtons.forEach(btn=>btn.onclick=()=>jump(btn.dataset.view));
  el('in').onclick=()=>step(1);
  el('out').onclick=()=>step(-1);
  el('fit').onclick=()=>jump('world');
  el('level').onclick=()=>{preset=null;camera.set(camera.cx,camera.cy,1);redraw();};
  if(!document.fullscreenEnabled)el('full').style.display='none';
  el('full').onclick=async()=>{
    try {
      if(document.fullscreenElement)await document.exitFullscreen();
      else if(document.fullscreenEnabled)await document.documentElement.requestFullscreen();
    } catch { el('full').style.display='none'; }
  };
  document.addEventListener('fullscreenchange',()=>{
    const name=document.fullscreenElement?'ออกจากเต็มหน้าจอ':'เต็มหน้าจอ';
    el('full').title=name+' (F)';el('full').setAttribute('aria-label',name);
  });
  overview.onpointerdown=e=>{overview.setPointerCapture(e.pointerId);trackMini(e)};
  overview.onpointermove=e=>{if(overview.hasPointerCapture(e.pointerId))trackMini(e)};
  board.addEventListener('wheel',e=>{
    e.preventDefault();
    pointer=localPoint(e);
    const delta=e.deltaY*(e.deltaMode===1?18:e.deltaMode===2?260:1);
    const rate=e.ctrlKey ? .01 : .0037;
    const s=camera.scale*Math.exp(-Math.max(-.85,Math.min(.85,delta*rate)));
    preset=null;
    camera.zoomAt(pointer.x,pointer.y,s);
    redraw();
  },{passive:false});
  board.onpointerdown=e=>{
    if(e.button!==0 || hands.size>=2)return;
    const p=localPoint(e);
    pointer=p;
    board.setPointerCapture(e.pointerId);
    hands.set(e.pointerId,p);
    if(hands.size===1){
      gesture={start:p,prev:p};moved=false;board.classList.add('grabbing');
    }else{
      const mid=pinch(); moved=true; lastTap=null;
      gesture={anchor:camera.screenToWorld(mid.x,mid.y),length:mid.length,scale:camera.scale};
    }
    updatePoint();
  };
  board.onpointermove=e=>{
    const p=localPoint(e);pointer=p;
    if(!hands.has(e.pointerId)){updatePoint();return}
    hands.set(e.pointerId,p);
    if(hands.size===2){
      const mid=pinch();
      camera.zoomAt(mid.x,mid.y,gesture.scale*mid.length/gesture.length,gesture.anchor);
    }else{
      if(!moved&&Math.hypot(p.x-gesture.start.x,p.y-gesture.start.y)<3)return;
      moved=true;
      camera.pan(p.x-gesture.prev.x,p.y-gesture.prev.y);gesture.prev=p;
    }
    preset=null;
    redraw();
  };
  function release(e){
    if(!hands.has(e.pointerId))return;
    const p=hands.get(e.pointerId);hands.delete(e.pointerId);
    if(hands.size===1){
      const q=[...hands.values()][0];gesture={start:q,prev:q};moved=true;return;
    }
    board.classList.remove('grabbing');
    if(!moved&&e.type==='pointerup'){
      const now=performance.now();
      if(lastTap&&now-lastTap.time<370&&Math.hypot(p.x-lastTap.x,p.y-lastTap.y)<26){
        preset=null;
        camera.zoomAt(p.x,p.y,camera.scale*(e.shiftKey ? .5 : 2));
        lastTap=null;redraw();
      }else lastTap={...p,time:now};
    }else lastTap=null;
  }
  board.onpointerup=board.onpointercancel=board.onlostpointercapture=release;
  board.onpointerleave=e=>{if(!hands.size&&e.pointerType==='mouse'){pointer=null;updatePoint()}};
  board.addEventListener('dblclick',e=>e.preventDefault());
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.target instanceof HTMLInputElement)return;
    const d=e.shiftKey?155:54;
    switch(e.key){
      case '0':case 'Home':jump('world');break;
      case '1':el('level').click();break;
      case '+':case '=':step(1);break;
      case '-':case '_':step(-1);break;
      case 'f':case 'F':el('full').click();break;
      case 'ArrowUp':camera.pan(0,d);preset=null;break;
      case 'ArrowDown':camera.pan(0,-d);preset=null;break;
      case 'ArrowLeft':camera.pan(d,0);preset=null;break;
      case 'ArrowRight':camera.pan(-d,0);preset=null;break;
      default:return;
    }
    e.preventDefault();redraw();
  });
}
// A palette switch replaces the sprite without resetting the camera or interaction state.
paletteControl(texture=>{
  image=texture;
  if(!camera){start();return}
  camera.image=image;
  overview.getContext('2d').drawImage(image,0,0,overview.width,overview.height);
  redraw();
});
