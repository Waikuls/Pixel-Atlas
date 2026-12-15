'use strict';
const symbols={
 help:'M10 2a8 8 0 1 0 .01 0 M7.5 7.3a2.5 2.5 0 1 1 3.6 2.3Q10 10 10 11.5 M10 14h.01',
 clock:'M10 2a8 8 0 1 0 .01 0M10 5v5l3 2',
 aim:'M10 3a7 7 0 1 0 .01 0 M10 1v4m0 10v4M1 10h4m10 0h4M10 9a1 1 0 1 0 .01 0',
 world:'M10 2a8 8 0 1 0 .01 0M2 10h16M10 2Q3 10 10 18Q17 10 10 2',
 pin:'M10 18C8 15 3.5 11 3.5 7.5a6.5 6.5 0 1 1 13 0C16.5 11 12 15 10 18zM10 5.5a2 2 0 1 0 .01 0',
 restart:'M3 8a7 7 0 1 1 .5 6M3 3v5h5',
 full:'M2 7V2h5m6 0h5v5m0 6v5h-5m-6 0H2v-5',
 plus:'M3 10h14M10 3v14',minus:'M3 10h14',
 cup:'M5 2h10v5a5 5 0 0 1-10 0zM5 4H2v2q0 4 4 4m9-6h3v2q0 4-4 4M10 12v5m-4 1h8',
 units:'M7 3a3 3 0 1 0 .01 0 M2 17v-1a5 5 0 0 1 10 0v1M13 3q5 2 0 6M14 11q4 0 4 6',
 send:'M3 17 16 4M6 4h10v10',
 undo:'M7 3 2 8l5 5 M2 8h10a5 5 0 0 1 0 10H8'
};
const solid={flag:'M3 1h2v1h8v2h5v9h-7v-2H5v8H3z',play:'M4 2h2v1h2v2h3v2h3v2h3v2h-3v2h-3v2H8v2H6v1H4z',pause:'M4 2h4v16H4zM12 2h4v16h-4z'};
function icon(k){
  return '<svg viewBox="0 0 20 20" aria-hidden="true"><path '+(solid[k]?'fill="currentColor"':'fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85"')+' d="'+(solid[k]||symbols[k])+'"/></svg>';
}
function flag(ctx,x,y,scale){
  const pat=['.xx...........','xwwx..........','.xxxxxxxxxx...','.xsxyyyyyyxxx.','.xsxyyyyyyyyxx','.xsxyywwyyyyyx','.xsxyyyyyyyyyx','.xsxyyyyyyyyyx','.xsxxxxxyyyyyx','.xsx...xxxxxxx','.xsx..........','.xsx..........','.xsx..........','.xsx..........','.xxx..........'];
  const c={x:'#4b3318',w:'#fff9ce',s:'#f7e7b5',y:'#ffbe37'};
  const s=limit(Math.round(scale*.65),2,4);
  pat.forEach((r,j)=>{for(let i=0;i<r.length;i++){
    if(r[i]==='.')continue;
    ctx.fillStyle=c[r[i]];ctx.fillRect(Math.round(x+(i-2.5)*s),Math.round(y+(j-15)*s),s,s);
  }});
}
const iconBank={};
function art(name,paint){
 const a=document.createElement('canvas');a.width=a.height=32;
 const c=a.getContext('2d');
 const r=(col,x,y,w=1,h=1)=>{c.fillStyle='#'+col;c.fillRect(x,y,w,h)};
 const p=(col,x,y,w,h,s=2)=>{for(let i=0;i<h;i++){const d=Math.max(0,s-Math.min(i,h-i-1));r(col,x+d,y+i,w-d*2)}};
 const star=(x,y)=>{r('fff9bf',x-2,y,5);r('ffffee',x,y-2,1,5)};
 paint(r,p,star);iconBank[name]=a.toDataURL();
}
const ink='0c162d',brown='652744',orange='df702b',gold='ffb735',cream='fff195',dark='24213e',ice='bffff9';
art('trophy',(r,p,s)=>{
 for(let x of [1,21]){p(ink,x,6,10,12);r(gold,x+1,7,8,8);r(dark,x+3,9,5,4);r(gold,x+4,14,5,4)}
 r(brown,12,15,8,11);r(gold,14,17,4,9);p(ink,6,24,20,7);r('98502d',8,25,16,4);r(cream,10,25,12,2);
 p('b45522',7,4,18,17,5);p(gold,8,4,16,15,5);r('fff08a',10,6,4,9);r('e27a26',20,7,3,8);r('ac5126',5,3,22,5);r(gold,6,3,20,4);r(cream,6,3,20,2);s(21,5)
});
art('flag',(r,p,s)=>{
 r(brown,6,4,3,26);r(cream,6,4,1,26);p(gold,4,1,6,6);
 for(let j=0;j<18;j++){let y=j<8?5:8;r('701e39',9+j,y,1,13);r('e3373e',9+j,y,1,10);r('ff7557',9+j,y,1,2)}
 s(15,11);
});
Object.assign(symbols,{
 close:'M4 4l12 12M4 16L16 4',
 search:'M14 14l4.5 4.5M9 2a7 7 0 1 0 .01 0',
 list:'M7 5h11M7 10h11M7 15h11M2 5h1M2 10h1M2 15h1',
 back:'M13 4l-6 6 6 6'
});
document.querySelectorAll('[data-i]').forEach(v=>v.innerHTML=icon(v.dataset.i));
el('cup').src=iconBank.trophy;
el('banner').src=iconBank.flag;
const limit=(x,l,h)=>Math.max(l,Math.min(x,h));
const all=Object.values(regions).sort((a,b)=>b.size-a.size);
const hit=document.createElement('canvas').getContext('2d');
const borders=makeBorders(all);
for(const r of all)r.path=new Path2D(r.path);
function regionAt(px,py){
 const p=cam.screenToWorld(px,py),x=p.x*4,y=p.y*4;
 if(!cam.isLand(p.x,p.y))return null;
 const cell=cam.scale>borderStart()&&borders.at(x,y,cam.scale);
 return cell||all.find(r=>x>=r.box[0]&&x<r.box[2]&&y>=r.box[1]&&y<r.box[3]&&hit.isPointInPath(r.path,x,y,'evenodd'));
}
const borderStart=()=>Math.max(1,cam.fit*1.4);
// Draw construction cells only on the owned portions of the visible map.
function drawLotGrid(ctx,here,k){
 if(!isPlacing()||k<6)return;
 const area=new Path2D();
 for(const r of here)if(owned.has(r.id))area.addPath(r.path);
 ctx.save();
 ctx.clip(area,'evenodd');
 const {left,top,vw,vh}=cam;
 const x0=Math.floor(-left/k),y0=Math.floor(-top/k);
 const x1=Math.ceil((vw-left)/k),y1=Math.ceil((vh-top)/k);
 ctx.beginPath();
 for(let x=x0;x<=x1;x++){ctx.moveTo(x,y0);ctx.lineTo(x,y1)}
 for(let y=y0;y<=y1;y++){ctx.moveTo(x0,y);ctx.lineTo(x1,y)}
 ctx.strokeStyle='#71441740';ctx.lineWidth=1/k;ctx.stroke();
 ctx.restore();
}
function paint(){
 cam.draw();
 const {ctx,scale:s,left,top,vw,vh}=cam;
 const k=s/4;
 const visible=({box:b})=>left+b[0]*k<vw && left+b[2]*k>0 && top+b[1]*k<vh && top+b[3]*k>0;
 const here=all.filter(visible);
 const borderAlpha=limit((s/borderStart()-1)/.6,0,1);
 const step=borderAlpha?borders.draw(cam,borderAlpha):1;
 ctx.save();
 ctx.translate(left,top);
 ctx.scale(k,k);
 function mark(r,fill,line,w){
  const shape=step>1?borders.shape(r,step):null;
  if(fill){ctx.fillStyle=fill;ctx.fill(shape?.fill||r.path,'evenodd')}
  if(!borderAlpha)return;
  ctx.globalAlpha=borderAlpha;
  ctx.lineWidth=w/k;ctx.strokeStyle=line;ctx.stroke(shape?.edge||r.path);
  ctx.globalAlpha=1;
 }
 ctx.lineJoin='miter';ctx.lineCap='square';
 const w=limit(s*.45,1.15,2.6);
 for(const r of here){
  const owner=rivalAt(r);
  if(owner)mark(r,owner.color+'b3',owner.color,w);
  if(front.has(r.id)&&canTake(r))mark(r,owner?null:'#35e3be66','#117062',w);
 }
 for(const m of missions.values())if(visible(m.to))mark(m.to,m.capturing?'#ff976b99':null,'#ad5633',w);
 for(const r of here)if(owned.has(r.id))mark(r,'#ffb72bc9','#98512a',w);
 for(const id of fallout)if(visible(regions[id]))mark(regions[id],'#76ec39eb','#276f17',w);
 if(selected&&!missions.has(selected.id)&&visible(selected)){
  const valid=canTake(selected);
  mark(selected,fallout.has(selected.id)?null:valid?'#ffe278c9':'#ffffff33','#142c3e',w+3);
  mark(selected,null,valid?'#fff4bb':'#ecf8ff',w);
 }
 drawLotGrid(ctx,here,k);
 ctx.restore();
 const plan=placement?placementPlan():null;
 const markers=buildingLayout(plan);
 infrastructure.draw(ctx,plan,markers);
 transportView.drawRoutes(ctx);
 drawFields(ctx,plan);
 // Prioritise the capital, current selection and frontier over neutral labels.
 const inPlay=r=>r===selected||owned.has(r.id)||front.has(r.id)||fallout.has(r.id);
 const order=r=>r===selected?4:r===capital?3:owned.has(r.id)?2:front.has(r.id)?1:0;
 const labels=here.filter(r=>inPlay(r)||s>=2.2&&Math.sqrt(r.size)*k>88).sort((a,b)=>order(b)-order(a));
 const used=[];
 for(const {x,y,side,partner} of markers.values()){
  used.push({x,y,half:side/2,h:side/2});
  if(partner)used.push({x,y:y-side/2-10,half:46,h:9});
 }
 drawGarrisons(ctx,used);
 ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
 for(const r of labels){
  const x=Math.round(left+r.x*k),y=Math.round(top+r.y*k),key=inPlay(r);
  if(x<0||x>=vw||y<0||y>=vh)continue;
  const label=r.n,showFlag=r===capital||(!capital&&r===selected);
  const buildings=sites.has(r.id)&&s>borderStart();
  let textY=y+(missions.has(r.id)?23:showFlag?15:0);
  ctx.font=(key?'bold ':'600 ')+(key?16:13)+'px system-ui, sans-serif';
  const half=ctx.measureText(label).width/2+6;
  if(!showFlag&&r!==selected&&(Math.sqrt(r.size)*k<Math.max(52,half*1.3)||s<1.55))continue;
  const marker=owned.has(r.id)&&forceMarkers.find(m=>m.region===r);
  if(showFlag){
   // Keep the capital flag beside a crowded settlement at province zoom.
   let pole=x,base=y;
   for(const b of markers.values()){
    if(Math.abs(b.x-pole-10)<b.side/2+16&&Math.abs(base-b.y-15)<b.side/2+16){
     if(s<10)pole=Math.min(pole,b.x-b.side/2-30);
     else base=Math.min(base,b.y-b.side/2-4);
    }
   }
   if(marker&&Math.abs(marker.x-pole)<marker.half+32)base=Math.min(base,marker.y-marker.h-2);
   flag(ctx,pole,base,3);
  }
  const crowded=()=>used.some(b=>Math.abs(x-b.x)<b.half+half&&Math.abs(textY-b.y)<b.h+13);
  if(buildings||marker)while(crowded()&&textY<y+s*3+20)textY+=Math.max(13,s/2);
  if(crowded())continue;
  if(s<1.5&&showFlag)continue;
  if(x<half||x>vw-half||textY<9||textY>vh-10)continue;
  const plus=r!==selected&&front.has(r.id)&&!missions.has(r.id)&&!rivalAt(r);
  used.push({x,y:textY,half,h:showFlag?44:plus?30:13});
  if(plus){
   ctx.fillStyle='#105b50';ctx.fillRect(x-7,y-26,14,14);
   ctx.fillStyle='#bdffde';ctx.fillRect(x-4,y-20,8,2);ctx.fillRect(x-1,y-23,2,8);
  }
  ctx.lineWidth=key?3.8:3;
  ctx.strokeStyle=key?(owned.has(r.id)||r===selected?'#fff0bf':'#bcffdf'):'#fffde1d4';
  ctx.fillStyle=key?(owned.has(r.id)||r===selected?'#653713':'#0e5143'):'#314d48';
  ctx.strokeText(label,x,textY);ctx.fillText(label,x,textY);
 }
 ctx.restore();
 drawBuildings(ctx,plan,markers);
 positionRivals(markers);
 const m=el('overview').getContext('2d');
 m.drawImage(cam.image,0,0,400,200);
 const a=-left/s/5,b=-top/s/5,mw=vw/s/5,mh=vh/s/5;
 m.fillStyle='#0c223769';m.beginPath();m.rect(0,0,400,200);m.rect(a,b,mw,mh);m.fill('evenodd');
 m.strokeStyle='#fffce6';m.lineWidth=4;m.strokeRect(a,b,Math.max(7,mw),Math.max(7,mh));
 const focus=selected||capital;
 if(focus){m.fillStyle='#55391e';m.fillRect(focus.x/20-7,focus.y/20-7,14,14);m.fillStyle='#ffca42';m.fillRect(focus.x/20-4,focus.y/20-4,8,8)}
 el('minus').disabled=el('world').disabled=s<=cam.fit+.001;
 el('plus').disabled=s>=cam.max;
}
