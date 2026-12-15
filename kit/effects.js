// Pixel Atlas. The caller supplies a 160 × 186 logical canvas and elapsed seconds.
// The scene moves independently of speech so the same effect can be used in game.
(function(root){
'use strict';
const TAU=Math.PI*2,fract=x=>x-Math.floor(x);
const dot=(ctx,x,y,color,w=1,h=1)=>{
 ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h);
};
function glint(c,x,y,r,color){
 const n=Math.round(r);
 if(n<=0)return;
 dot(c,x-n,y,color,n*2+1);dot(c,x,y-n,color,1,n*2+1);
 if(n>=3){dot(c,x-1,y-1,color,3,3);dot(c,x-1,y,'#fffeed',3);dot(c,x,y-1,'#fffeed',1,3)}
 else dot(c,x,y,'#fffeed');
}
function line(c,x,y,u,v,color){
 const n=Math.max(Math.abs(u-x),Math.abs(v-y),1);
 for(let i=0;i<=n;i++)dot(c,x+(u-x)*i/n,y+(v-y)*i/n,color);
}
function weather(c,t,s){
 const storm=s.fx==='storm',p=fract(t/5+s.index*.16);
 if(storm&&(p<.07)){
  // One fading bolt per five seconds, no rapid flicker.
  const x=s.character==='silas'?139:20,dir=x<80?1:-1;
  c.globalAlpha=.13*(1-p/.07);dot(c,11,11,'#dbfaff',138,135);
  const route=[[12,11],[-2,33],[6,29],[-6,54],[3,50],[-9,79]];
  for(let j=1;j<route.length;j++){
   const [a,b]=route[j-1],[g,h]=route[j];
   c.globalAlpha=.45*(1-p/.07);
   for(const k of [-1,1])line(c,x+dir*a+k,b,x+dir*g+k,h,'#8ce5ff');
   c.globalAlpha=.95*(1-p/.07);line(c,x+dir*a,b,x+dir*g,h,'#ffffff');
  }
  line(c,x+dir*3,42,x+dir*13,46,'#c4efff');line(c,x+dir*13,46,x+dir*17,64,'#c4efff');
 }
 for(let i=0;i<(storm?60:42);i++){
  const progress=fract(i*.38+t*(1+(i%4)/3)),x=12+138*fract(s.index*.02+i*.618-progress*(storm?.4:.15)),y=11+progress*140;
  c.globalAlpha=.35+(i%4)*.1;
  const n=i%3+(storm?6:4);
  for(let j=0;j<n;j++)dot(c,x-j*(storm?.4:.18),y+j,j<n-1?'#8aceff':'#effbff');
 }
}
function fireworks(c,t,s){
 for(let k=0;k<2;k++){
  const time=t/2.8+k*.51,num=Math.floor(time),u=fract(time),x=(k?29:130)+Math.sin(31*num)*5,y=43+Math.sin(49*num+k)*14;
  const color=['#ffe987','#ff7d9d','#7cffed','#f3a2ff'][(num+s.index+k)%4];
  if(u<.18){dot(c,x,115-u*400,color,1,7);dot(c,x,115-u*400,'#fffce4',2,2);continue}
  if(u>.87) continue;
  const p=(u-.18)/.69;
  c.globalAlpha=1-p*p;
  for(let i=0;i<18;i++){
   const r=(1-Math.pow(1-p,3))*(i%2?23:16),a=i*TAU/18+k;
   const ax=Math.cos(a),ay=Math.sin(a),tx=x+ax*r,ty=y+ay*r+p*p*17;
   line(c,tx-ax*(1-p)*4,ty-ay*(1-p)*4,tx,ty,color);
   if((i+p*10)%3>1)dot(c,tx,ty,'#fff8db');
  }
  if(p<.22)glint(c,x,y,(.22-p)*23,color);
 }
}
function motes(c,t,s){
 const f=s.fx,leaf=f==='leaves',petal=f==='petals',fall=leaf||petal||f==='snow';
 const count=(s.rank-1)*(fall?9:6);
 for(let i=0;i<count;i++){
  const u=fract(i*.733+s.index*.03+t*(.13+(i%4)*.038)*(f==='sparks'?2:1)),seed=fract(i*.618+s.index*.04);
  const x=12+seed*135+Math.sin(u*TAU+i*7)*(fall?9:5),y=fall?10+u*140:148-u*140;
  const pulse=Math.sin(u*Math.PI);
  c.globalAlpha=pulse*.75+.2;
  if(petal||leaf){
   const tilt=Math.sin(i*1.4+u*11)>.05?1:-1;
   dot(c,x-1,y+tilt,leaf?'#c1501a':'#f0639e',2);
   dot(c,x,y,leaf?'#ffb538':'#ffb9cd',3);
   dot(c,x+1,y-tilt,leaf?'#ffdc65':'#ffe3db',2);
  }else if(f==='snow'){
   const n=i%5?1:2;dot(c,x,y,'#ffffff',n,n);
   if(i%6===0&&u<.54)glint(c,x,y,2*Math.sin(2*u*Math.PI),'#dafbff');
  }else if(f==='neon'){
   const k=i%2?'#f787ff':'#56faff',h=6+i%5;
   c.globalAlpha=pulse*.5;dot(c,x,y,k,1,h);
   c.globalAlpha=pulse;dot(c,x,y,'#fdfcff',1,2);
   if(i%3===1)dot(c,x-1,y+2,k,3);
  }else if(f==='stars'){
   const b=fract(i*.21+t*.57);
   c.globalAlpha=.5+.5*Math.sin(TAU*b);dot(c,x,24+111*fract(.21*i),'#e8ffff');
   if(i%2===0)glint(c,x,24+111*fract(.21*i),2.4*Math.sin(TAU*b),'#ffc5ff');
  }else if(f==='glow'){
   const b=.5+.5*Math.sin(TAU*(u*2+i*.33)),h=s.character==='leila'?'#4deeff':s.character==='vega'?'#85ffcf':'#ffe858';
   c.globalAlpha=b*.33;dot(c,x-1,y-2,h,3,5);dot(c,x-2,y-1,h,5,3);
   c.globalAlpha=b;dot(c,x-1,y-1,h,3,3);dot(c,x,y,'#fcffcf');
  }else if(f==='gold'){
   const b=Math.sin(TAU*(t*.47+i*.21));
   dot(c,x,y,'#fff5ad',i%2+1,2);if(b>0&&i%2)glint(c,x,y,b*2.5,'#ffcf4a');
  }else{
   dot(c,x,y,'#ff6e38',1,2+i%3);dot(c,x,y,'#ffe288',1+i%2);
  }
 }
}
// Align Mythic ambient accents with the landmarks in the corresponding backgrounds.
function landmark(c,s,t){
 const pulse=.5+.5*Math.sin(t*2),id=s.character;
 if(id==='silas'){
  const a=t*1.6,x=26+56*Math.cos(a),spread=8*Math.sin(a);
  c.globalAlpha=.18;
  for(let j=-8;j<=8;j++){
   const f=j/8;
   line(c,26,34,x,34+spread+f*9,'#fff9c2');
  }
  c.globalAlpha=1;glint(c,26,34,2+pulse*3,'#fff9c2');
 }else if(id==='leila'){
  for(let i=0;i<10;i++){
   const x=(i%2?138:20)+8*Math.sin(.7*t+i),y=106+(i*7)%14+Math.cos(t+i);
   c.globalAlpha=.5+.5*Math.sin(2.1*t+i);dot(c,x,y,'#99fff1',3+i%4);
  }
 }else if(id==='tarek'){
  const a=t/2;
  for(let i=0;i<6;i++)glint(c,28+19*Math.cos(a+i*TAU/6),44+19*Math.sin(a+i*TAU/6),1.6,'#fff8a7');
 }else if(id==='oren'||id==='vega'){
  const u=fract(t*.16);
  c.globalAlpha=.62;
  for(let x=12;x<148;x+=2){
   const y=23+Math.sin(x*.12+u*TAU)*5+Math.cos(x*.09+u*TAU)*4;
   c.globalAlpha=.27*(1+Math.sin(.083*x+u*TAU));
   dot(c,x,y,'#75ffdb',2,2);c.globalAlpha*=.58;dot(c,x,y-5,'#5afbc5',2,5);
  }
 }else if(id==='mira'||id==='arin'||id==='dario'){
  for(let y=0;y<5;y++){
   c.globalAlpha=.41+.4*Math.sin(t*3+y);
   dot(c,17,94+6*y,'#fffabe',4,3);dot(c,139,94+6*y,'#abffff',4,3);
  }
 }
 for(let j=0;j<2;j++){
  const q=j?1-pulse:pulse,x=j?134:26;
  c.globalAlpha=1;
  if(id==='soren'){
   const a=t*.8+j*Math.PI;
   glint(c,x+14*Math.cos(a),47+15*Math.sin(a),2+q,'#ffefbd');
  }else if(id==='idris'){
   c.globalAlpha=.08+.15*q;dot(c,j?126:15,36,18,27,'#ffd052');
   c.globalAlpha=.8;glint(c,j?135:24,49,4*q,'#fff99d');
  }else if(id==='lio'||id==='ellis'){
   glint(c,x,27,3*q,id==='lio'?'#fff1a0':'#98fff9');
   const u=fract(t*.38+j*.31);
   dot(c,j?150-u*65:10+u*65,81,j?'#fff6e0':'#ff769d',5);
  }else if(id==='alden'||id==='nia'||id==='astra'){
   glint(c,j?140:19,45,4*q,'#fffbe9');
  }else if(id==='maeve'){
   c.globalAlpha=.14;
   for(let y=25;y<112;y++)dot(c,x+(j?-1:1)*(y-25)*q*.43-y*.1,y,'#ffe884',Math.round(y*.23));
  }else if(id==='selene'){
   glint(c,x+Math.sin(t+j)*12,91+8*Math.cos(t+j),3*q,'#fffe97');
  }
 }
 c.globalAlpha=1;
}
function back(c,s,t,intro=Infinity){
 if(s.rank<3)return;
 c.save();
 c.beginPath();
 c.rect(11,17,138,124);c.rect(16,141,128,5);c.rect(16,11,42,6);c.rect(102,11,42,6);c.clip();
 if(s.rank===5)landmark(c,s,t);
 if(s.rank===5&&intro>=0&&intro<.8){
  const u=intro/.8,k=.5*Math.sin(u*Math.PI);
  c.globalAlpha=k;
  const color=s.fx==='snow'||s.fx==='storm'?'#affaff':s.fx==='neon'?'#ffc7ec':'#ffebb2';
  for(let i=0;i<24;i++){
   const a=TAU*(i+s.index*.17)/24+.12*u,l=45+u*60;
   for(let j=0;j<3;j++){
    const angle=a+j*.022;
    line(c,80+Math.cos(angle)*l*.51,82+Math.sin(angle)*l*.51,80+Math.cos(angle)*l,82+Math.sin(angle)*l,color);
   }
  }
  c.globalAlpha=1;
 }
 if(s.fx==='rain'||s.fx==='storm')weather(c,t,s);
 else if(s.fx==='fireworks')fireworks(c,t,s);
 else motes(c,t,s);
 c.restore();
}
function front(c,s,t,intro=Infinity){
 if(s.rank<3)return;
 c.save();
 const r=s.rank,k=r===5?'#ffb18d':r===4?'#ffefa8':'#f1d1ff';
 const points=[[9,9],[149,146],[79,8],[5,79],[150,9],[10,147],[154,79]];
 const speed=r===3?.66:r===4?.95:1.18;
 const v=t*speed+s.index*.55;
 const [x,y]=points[Math.floor(v)%points.length];
 glint(c,x,y,Math.sin(fract(v)*Math.PI)*4-1,k);
 if(r>=4){
  for(let j=0;j<2;j++){
   const u=fract(t*(.36+.035*j)+.5*j+s.index*.19);
   const h=Math.round(125*u)+16;
   c.globalAlpha=Math.sin(u*Math.PI)*.86;
   for(let a=0;a<6;a++){
    dot(c,j?153:6,h-a,a===0?'#ffffdf':k);
    dot(c,j?154:5,h-a+2,k);
   }
   if(r===5)glint(c,j?154:5,h,2*Math.sin(u*Math.PI),k);
  }
 }
 if(r===5){
  // Occasional foreground detail near the shoulders leaves eyes and lips clear.
  const shade=s.fx==='neon'?'#50efff':s.fx==='snow'||s.fx==='storm'?'#bcf7ff':s.fx==='petals'?'#ffd4f0':'#ffefaa';
  c.globalAlpha=1;
  for(let j=0;j<4;j++){
   const u=fract(t*.48+j*.28+s.index*.27);
   const xx=(j%2?127:33)+Math.sin(j+u*5)*9,yy=141-u*45;
   if(s.fx==='petals'){
    c.globalAlpha=.95*Math.sin(u*Math.PI);dot(c,xx,yy,'#ff79a6',3,2);
    dot(c,xx+1,yy-1,'#ffc4dc',3);dot(c,xx,yy,'#ffebeb',2);c.globalAlpha=1;
   }else glint(c,xx,yy,2.5*Math.sin(u*Math.PI)-.33,shade);
  }
  if(intro>=0&&intro<.8){
   const p=intro/.8,peak=Math.sin(p*Math.PI);
   c.globalAlpha=peak;
   for(const dir of [-1,1]){
    for(let i=0;i<17;i++){
     const u=Math.max(0,Math.min(1,p*1.32-i*.02));
     const a=80+dir*Math.min(74,74*u*3),b=6+Math.max(0,166*(u-.33)*1.5);
     dot(c,a-1,b-1,i%2?k:'#fffee0',2,2);
     if(i===0)glint(c,a,b,peak*5,k);
    }
    for(let i=0;i<9;i++){
     const ax=80+dir*(36+p*(23+(i*7)%13)),ay=90+Math.cos(i*8)*p*58;
     glint(c,ax,ay,peak*(1+i%3),shade);
    }
   }
   glint(c,79,8,Math.sin(Math.min(1,p*2)*Math.PI)*6,shade);
  }
 }
 c.restore();
}
root.SkinFX={back,front};
})(globalThis);
