'use strict';
const tau=Math.PI*2;
function circle(c,x,y,r,color,w=0){
 c.beginPath();c.arc(x,y,r,0,tau);
 if(w){c.strokeStyle=color;c.lineWidth=w;c.stroke()}
 else{c.fillStyle=color;c.fill()}
}
function drawFields(c){
 c.save();
 fieldsCharging=false;
 const now=performance.now();
 function field(pos,level,left){
  const {x,y}=pos,r=fieldRadius(level)*cam.scale;
  if(x+r<0||y+r<0||x-r>cam.vw||y-r>cam.vh)return;
  if(left)fieldsCharging=true;
  const tint=left?'#ffce72':'#8cffff';
  circle(c,x,y,r,left?'#ffac3914':'#0079cd28');
  c.setLineDash(left?[6,5]:[]);
  circle(c,x,y,r,'#10335cc9',4);
  circle(c,x,y,r,tint,2);
  c.setLineDash([]);
  if(r<26)return;
  for(let i=0;i<4;i++){
   const a=i*tau/4;
   circle(c,x+r*Math.cos(a),y+r*Math.sin(a),4,'#122b44');
   circle(c,x+r*Math.cos(a),y+r*Math.sin(a),2,tint);
  }
  if(left){
   c.fillStyle='#122b44';c.fillRect(x-23,y-r-10,46,20);
   c.fillStyle=tint;c.textAlign='center';c.font='bold 12px monospace';c.fillText(left+'s',x,y-r+4);
  }
 }
 for(const items of sites.values())for(const b of items)if(b.id==='sam'&&b!==placement?.moving)
  field(cam.worldToScreen(b.x,b.y),b.level,remainingCD(b,now));
 if(placement?.id==='sam'){
  const plan=placePointer&&planBuilding(placePointer.x,placePointer.y);
  const {moving,origin}=placement;
  const b=plan?.upgrade||moving;
  const pos=placePointer||(moving?cam.worldToScreen(moving.x,moving.y):cam.worldToScreen(origin.x/4,origin.y/4));
  if(!plan?.error)field(pos,plan?.upgrade?b.level+1:b?.level||1,b?remainingCD(b,now):0);
 }
 c.restore();
}
function drawStrike(c,now){
 const screen=p=>cam.worldToScreen(p.x,p.y);
 c.save();
 c.imageSmoothingEnabled=false;
 if(flight&&now>=flight.stop+(flight.sam?400:0))finishFlight();
 if(flight&&now>=flight.start&&!still.matches){
  const {point,start,stop,end,sam,at,duration}=flight;
  const t=Math.min(end,(now-start)/duration),pos=screen(point(t));
  const aim=screen(point(1)),r=19+3*Math.sin(t*24);
  circle(c,aim.x,aim.y,r,'#782e25',4);circle(c,aim.x,aim.y,r,'#ffe4a0',2);
  for(let i=40;i>0;i--){
   const p=screen(point(Math.max(0,t-i*.007))),s=3+Math.floor((40-i)/7)*2;
   c.globalAlpha=(41-i)/41;
   c.fillStyle=i>19?'#fff8d8':i>6?'#ff873b':'#ffe479';
   c.fillRect(Math.round(p.x)-s/2,Math.round(p.y)-s/2,s,s);
  }
  c.globalAlpha=1;
  const prev=screen(point(t-.002));
  c.save();c.translate(pos.x,pos.y);c.rotate(Math.atan2(pos.y-prev.y,pos.x-prev.x)+Math.PI/2);
  const pixel=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x*2,y*2,w*2,h*2)};
  pixel('#ff7334',-2,7,4,6);pixel('#fff6a6',-1,7,2,4);
  pixel('#17233e',-5,3,10,5);pixel('#17233e',-3,-6,6,13);
  pixel('#17233e',-2,-8,4,2);pixel('#17233e',-1,-9,2,1);
  pixel('#e64342',-4,4,8,3);pixel('#e64342',-2,-6,4,4);pixel('#ff7355',-1,-8,2,4);
  pixel('#fafff8',-2,-2,4,8);pixel('#9ebad7',1,-2,1,8);pixel('#ffb33d',-2,2,4,1);
  c.restore();
  if(sam&&now>=stop){
   const a=screen(sam),b=screen(at),u=(now-stop)/400;
   const x=a.x+(b.x-a.x)*u,y=a.y+(b.y-a.y)*u;
   c.beginPath();c.moveTo(a.x,a.y);c.lineTo(x,y);
   c.strokeStyle='#0959b5';c.lineWidth=7;c.stroke();
   c.strokeStyle='#95ffff';c.lineWidth=3;c.stroke();
   circle(c,x,y,9,'#55f5ff');circle(c,x,y,5,'#ffffff');
  }
 }
 if(burst){
  const {at,blocked,start}=burst,t=(now-start)/1200;
  if(t>=1||still.matches)burst=null;
  else{
   const {x,y}=screen(at),s=Math.min(1,cam.vh/390);
   c.translate(x,y);c.scale(s,s);
   c.globalAlpha=1-t*t;
   const col=blocked?'#66faff':'#ffc945';
   circle(c,0,0,12+102*Math.sqrt(t),blocked?'#176cc355':'#ed723745');
   circle(c,0,0,12+102*Math.sqrt(t),col,5*(1-t));
   for(let i=0;i<24;i++){
    const angle=i*2.4,d=(i%4*21+60)*Math.sqrt(t);
    c.fillStyle=i%2?col:'#fffbd8';
    c.fillRect(Math.round(Math.sin(angle)*d),Math.round(Math.cos(angle)*d+t*t*45),6,6);
   }
   if(!blocked){
    const rise=1-(1-t)**4;
    function puff(x,y,r){
     for(const [dy,k,color] of [[0,1,'#773043'],[-3,.88,'#e8492b'],[-6,.72,'#ff943a'],[-10,.48,'#ffe585']]){
      const w=Math.round(r*k/4);
      c.fillStyle=color;
      for(let j=-w;j<w;j++){
       const h=Math.round(Math.sqrt(w*w-j*j));
       c.fillRect(Math.round(x)+j*4,Math.round(y+dy)-h*4,4,h*8);
      }
     }
    }
    for(let i=-2;i<=2;i++)puff(i*24*rise,0,18+4*rise);
    for(let i=1;i<=4;i++)puff(0,-20*i*rise,16+t*6);
    for(const i of [-1,1,0])puff(i*33*rise,(-100+Math.abs(i)*15)*rise,18+rise*(24-Math.abs(i)*11));
   }
   if(t<.28)circle(c,0,0,40*(1-t/.28),'#fffde3');
  }
 }
 c.restore();
}
