// Command room. The city, console and screen are drawn on a single low resolution grid.
function controlRoom(canvas,world,mask){
 const g=canvas.getContext('2d',{alpha:false});
 const bg=document.createElement('canvas'),map=document.createElement('canvas');
 let c=bg.getContext('2d'),W,H=256,L,T,M,N,S,d,seed=6187,stars=[],smoke=[],suns;
 const pick=n=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296*n)|0;
 const R=(color,x,y,w=1,h=1)=>{c.fillStyle='#'+color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
 function line(color,...a){for(let i=0;i<a.length-2;i+=2){
  const [x,y,u,v]=a.slice(i,i+4),k=Math.max(1,Math.abs(x-u),Math.abs(y-v));
  for(let j=0;j<=k;j++)R(color,x+(u-x)*j/k,y+(v-y)*j/k)
 }}
 function shape(color,...a){
  const yy=a.filter((_,i)=>i%2);
  for(let i=Math.round(Math.min(...yy));i<=Math.max(...yy);i++){
   const cut=[];for(let j=0;j<a.length;j+=2){const k=(j+2)%a.length;
    if((a[j+1]<=i)!==(a[k+1]<=i))cut.push(a[j]+(i-a[j+1])*(a[k]-a[j])/(a[k+1]-a[j+1]));
   }
   cut.sort((m,n)=>m-n);for(let j=0;j<cut.length;j+=2)R(color,cut[j],i,cut[j+1]-cut[j]+1)
  }
 }
 function box(col,x,y,w,h,r=2){
  for(let j=0;j<h;j++){let a=Math.max(0,r-Math.min(j,h-1-j));R(col,x+a,y+j,w-a*2)}
 }
 function oval(col,x,y,rx,ry=rx){
  for(let i=-ry;i<=ry;i++){let n=Math.round(rx*Math.sqrt(1-i*i/((ry+.14)**2)));R(col,x-n,y+i,n*2+1)}
 }
 function pair(action){
  c.save();action(0);c.translate(W,0);c.scale(-1,1);action(1);c.restore()
 }
 const sky=['373a73','4d4b8b','645590','905d98','b96595','e37988','f99878','ffc373','ffda86','f6a470','bc6279'];
 function mix(a,b,f){return [0,2,4].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-f)+parseInt(b.slice(i,i+2),16)*f).toString(16).padStart(2,'0')).join('')}
 function skyline(){
  const end=H*.78,hor=Math.floor(H*.46);
  for(let y=0;y<=end;y++){
    const p=Math.min(9.99,Math.floor((y/hor)*8*3)/3),j=Math.floor(p);
    R(mix(sky[j],sky[j+1],p-j),0,y,W)
  }
  suns=Math.max(18,Math.round(L*.51));
  const sy=Math.floor(hor*.76);
  for(let i=7;i>=1;i--)oval(i>4?'ffc26327':i>1?'ffe28845':'ffefaa',suns,sy,12+i*3);
  oval('fff9cd',suns,sy,15);
  for(let k=0;k<95;k++){
    const x=pick(W+20)-10,y=pick(hor),w=8+pick(36),h=pick(6)+1;
    const [a,b,f]=y<hor*.45?['654d81','8a598a','d4839f']:y<hor*.78?['bb6084','db7281','ffa679']:['ff9764','ffae6d','ffdf80'];
    if(Math.abs(x-suns)<26&&Math.abs(y-sy)<14)continue;
    const wide=4+pick(8);
    for(let i=0;i<wide;i++){const u=x+pick(w),v=pick(h);R(b,u,y-v,3+pick(13),v+1)}
    R(f,x-2,y,w+6);R(f,x-pick(8),y+2,pick(w));R(a,x+3,y-2,Math.floor(w*.75));
  }
  for(let i=0;i<38;i++)R('ffeaa5',suns-33+pick(48),sy+10+pick(28),pick(16)+3);
  for(let j=0;j<3;j++){
    let x=-6;
    const [a,b,e,warm]=[['bd6379','cc7379','ffbb70','ffcc75'],['784d77','935875','ee966f','ffba6c'],['383a60','4b4166','b36574','ffad64']][j];
    while(x<W){
     const w=6+pick(8+j*4),h=pick(21)+4;
     const y=hor+5+12*j-h;
     R(a,x,y,w,Math.ceil(end)-y);R(b,x,y,w,2);
     R(e,x<suns?x+w-2:x,y,2,Math.ceil(end)-y);R(e,x+1,y,w-2);
     if(pick(3)){R(a,x+2,y-4,w-5,4);R(e,x+2,y-4,1,6);R(b,x+5,y-9,1,6)}
     for(let k=2;k<w-1;k+=3)for(let f=y+4;f<end;f+=4)if(pick(7)<4)R(pick(5)?b:warm,x+k,f,1+pick(2),2);
     x+=w+pick(3)-1;
    }
  }
  function tower(x,y,w,b,col,accent) {
    R(b,x,y,w,H-y);R(col,x+1,y,w-4,H-y);R(accent,x,y,1,H-y);R(accent,x,y,w-2);
    R(b,x+3,y-6,w-8,6);R(col,x+5,y-10,w-11,6);R(b,x+5,y-19,1,19);R(b,x+w-7,y-14,1,14);
    stars.push([x+5,y-20]);
    for(let i=0;i<20;i++){R(b,x+1,y+2+i*5,w-3,1);
      for(let j=0;j<w-6;j+=4)R(['293050','68608c','ce7475','ffbb6d','a05c79'][pick(5)],x+2+j,y+4+i*5,2,2)
    }
    R('ffac77',x+w-4,y+5,1,21);R('f09067',x+w-4,y+27,1,9);
  }
  tower(Math.round(W-L*.56)-9,Math.floor(hor*.65),19,'39345b','55456a','f29777');
  tower(Math.floor(L*.16),hor+4,16,'292b4d','45345a','c57872');
  tower(W-22,hor-13,21,'232b4e','443558','cf7770');
  for(let i=0;i<58;i++){
    const x=pick(W),y=hor+16+pick(35);
    R('302e50',x,y,7+pick(11),H-y);R('995771',x,y,pick(7)+4);
    for(let j=0;j<7;j++)R(pick(2)?'535078':'ce7668',x+2,y+4+j*5,3)
  }
  for(let j=0;j<5;j++){let x=Math.round(W-L*.88)+j*7,y=hor-42+pick(11);line('4f3d67',x,y,x+2,y+2,x+5,y)}
 }
 function wall(){
   pair(()=>{
    // Window mullions and reflected light.
    const x=Math.floor(L*.85);
    shape('ffdea220',0,74,x,0,x+14,0,0,100);
    shape('ffe3ae12',0,107,x,7,x+8,7,0,119);
    R('392e50',x,0,5,H);R('825069',x,0);R('24223e',x+1,0,2,H);R('a26773',x+4,0,1,H);
    R('312745',0,Math.floor(H*.58),x,5);R('ae6570',0,Math.floor(H*.58),x,1);
    const j=Math.min(40,x-14);
    shape('10182c',0,0,j+18,0,9,41,9,H,0,H);
    shape('39425d',0,0,j+7,0,0,39);shape('19243b',0,0,j,0,0,32);
    line('b86d70',j+22,0,10,41,10,H);line('66425e',j+24,0,11,42,11,H);
    R('514261',4,40,2,H);R('1d2946',0,45,4,H);
    for(let i=0;i<4;i++)R('ffc588',4,55+6*i,2,4);
    R('192742',0,0,W*.5,6);R('39435c',30,6,W*.5);
    R('e29270',38,7,45);R('ffdfa0',42,7,38);
    R('0e1c30',L+12,0,15,T+6);R('374866',L+15,0,7,T+3);R('1c3146',L+21,0,3,T+3);
   })
 }
 function panel(){
  box('071829',L-9,T-8,M+18,N+20,7);box('43526c',L-8,T-7,M+16,N+16,6);
  box('243752',L-7,T-5,M+14,N+14,5);box('0c1c30',L-4,T-4,M+8,N+8,3);
  box('307785',L-2,T-2,M+4,N+4,2);box('0b2435',L-1,T-1,M+2,N+2,1);
  for(const x of [L-7,L+M+5]){
    for(const y of [T+1,T+N-3]){R('102036',x,y,3,3);R('8894a6',x,y,2,2)}
    R('58efd4',x,T+12,1,12);R('49aeb3',x,T+27,1,3);
  }
  pair(()=>{R('7292a2',L+2,T-7,M*.35,1);R('3a4a60',L+2,T+N+7,M*.35,1);
    for(let i=0;i<10;i++)R('0a192c',L+M*.35-i*4,T+N+5,2,3)})
  box('10172d',W/2-18,T+N+4,36,9);for(let i=0;i<6;i++)R(i<4?'55dabb':'364968',W/2-14+i*5,T+N+6,3,2);
 }
 function counter(){
  const y=d-15;
  R('0a1628',0,y-34,W,H-y+36);R('895370',0,y-35,W);R('fa9471',0,y-34,W);
  for(let x=6;x<W;x+=31){
    R('26334a',x,y-31,29,27);
    R('344766',x,y-30,29);
    R('162439',x+2,y-27,24,5);R('f4aa70',x+4,y-26,4,2);R('57bcc5',x+10,y-26,4,2);
    for(let k=0;k<5;k++)R('101e34',x+3,y-19+k*3,14);
  }
  pair(()=>{
    const w=Math.min(66,Math.floor(L*.62));
    shape('111b2e',0,y+11,0,y-60,w+1,y-54,w+7,y);
    shape('445270',0,y-58,w-1,y-53,w-1,y-13,0,y-13);
    shape('101d34',0,y-56,w-2,y-51,w-2,y-16,0,y-16);
    shape('11506a',0,y-53,w-5,y-48,w-5,y-20,0,y-20);
    for(let i=0;i<Math.floor((w-6)/3);i++){
      let h=pick(14)+3;R(i%3?'2c99a1':'72d2bb',2+i*3,y-23-h,2,h);
    }
    R('86e5d2',2,y-46,11,2);R('74b1bf',16,y-46,5);
    for(let f=0;f<10;f++)R(f%3?'56617b':'fd9362',3+f*4,y-12,3,2);
    R('172137',w*.36,y-7,11,14);
  });
  R('412d45',0,d-5,W,8);R('cc7561',0,d-4,W,2);
  R('a9554a',0,d-2,W,H);R('6e4050',0,d+5,W,H);R('945050',0,d+5,W,1);
  for(let i=0;i<280;i++)R(['543546','965251','a26054','613949'][pick(4)],pick(W),d+6+pick(H-d),5+pick(27));
  R('331f36',0,H-6,W,6);R('d88153',0,H-7,W);
  for(let i=0;i<6;i++)line('553046',W*i/5,d,W*i/5-30,H);
  // Folders, tablet and a steaming coffee.
  if(W>330){
    const a=Math.floor(L*.5),h=d+11;
    oval('442b3f',a,h+4,18,5);
    box('3b2740',a+6,h-13,10,11,2);box('edaf7d',a+6,h-13,9,9,2);box('744154',a+7,h-11,6,5,1);
    box('39263a',a-10,h-18,21,23,4);box('c27d6d',a-9,h-17,19,20,3);box('f0c18b',a-9,h-17,15,19,3);
    R('fff2ba',a-7,h-13,3,10);oval('fff0c1',a,h-16,9,3);oval('573342',a,h-16,8,2);
    smoke=[a,h-19];
    const x=W-a-26;
    for(let j=0;j<3;j++){
      let u=x+j*3,v=h+8-3*j;shape('33283e',u,v,u+5,v-19,u+35,v-19,u+38,v,u,v);
      shape(j===2?'fbd497':'ac7757',u+2,v-2,u+6,v-17,u+34,v-17,u+36,v-2);
      for(let i=0;i<4;i++)R('b38163',u+9,v-13+3*i,pick(10)+11)
    }
    line('293147',x+14,h+8,x+33,h-12);line('131f32',x+15,h+8,x+34,h-12);line('ffa763',x+30,h-10,x+33,h-13)
  }
 }
 const pts=[[.17,.295],[.26,.222],[.311,.593],[.512,.254],[.54,.54],[.701,.24],[.756,.41],[.85,.615],[.815,.317]];
 let xx,yy,ww,hh;
 function drawMap(){
  map.width=M;map.height=N;c=map.getContext('2d');c.imageSmoothingEnabled=false;
  for(let y=0;y<N;y++)R(mix('103b54','092339',Math.floor(18*y/N)/18),0,y,M);
  ww=Math.min(M-6,Math.round((N-5)*2.1));hh=Math.round(ww/2.1);
  xx=Math.round((M-ww)/2);yy=Math.round((N-hh)/2);
  const sampler=document.createElement('canvas');sampler.width=ww;sampler.height=hh;
  const ctx=sampler.getContext('2d',{willReadFrequently:true});ctx.drawImage(mask,0,0,ww,hh);
  const a=ctx.getImageData(0,0,ww,hh).data;ctx.drawImage(world,0,0,ww,hh);
  const b=ctx.getImageData(0,0,ww,hh).data;
  for(let j=0;j<hh;j++)for(let i=0;i<ww;i++){
   const k=4*(j*ww+i),v=a[k],x=xx+i,y=yy+j,coast=a[k-ww*4]<98||a[k-4]<98||a[k+4]<98;
   if(v>100){
    const snow=b[k+2]>207,land=snow?'7bc6cf':b[k]>201?'48bda9':b[k]>149?'3baba0':'268992';
    R(coast?'90edd2':land,x,y);
    if(a[k+ww*4]<90)R('237487',x,y+1);
   }else if(v>18)R('215e73',x,y)
  }
  const grid=Math.round(N/9);
  for(let x=Math.floor(M/2)%grid;x<M;x+=grid)R('86ede729',x,0,1,N);
  for(let y=N%grid;y<N;y+=grid)R('86ede729',0,y,M);
  for(let y=0;y<N;y+=3)R('09173514',0,y,M);
  for(let x of [2,M-3])for(let y of [2,N-3]){R('87ddd9',x===2?x:x-7,y,8);R('87ddd9',x,y===2?y:y-6,1,7)}
 }
 function glow(x,y,r,col){
  for(let i=0;i<32;i++){const a=i*Math.PI/16;R(col,x+r*Math.cos(a),y+r*Math.sin(a))}
 }
 function route(a,b,j,t){
  const x=xx+L+a[0]*ww,y=yy+T+a[1]*hh,u=xx+L+b[0]*ww,v=yy+T+b[1]*hh,dist=Math.hypot(x-u,y-v);
  function pos(k){return [x+(u-x)*k,y+(v-y)*k-dist*.63*k*(1-k)]}
  for(let i=2;i<dist;i+=3.5){const [a,b]=pos(i/dist);R(j%2?'ffda8299':'b7fff798',a,b,1.5,1)}
  const k=(j*.32+t*.08)%1,[p,q]=pos(k);
  R('ecfefe',p-1,q,3);R('ecfefe',p,q-1,1,3);
 }
 function resize(){
  const phone=canvas.clientHeight>canvas.clientWidth*(canvas.clientWidth<820?.8:1);canvas.parentElement.classList.toggle('phone',phone);
  H=phone?300:256;W=Math.max(140,Math.round(canvas.clientWidth/canvas.clientHeight*H));canvas.width=W;canvas.height=H;
  seed=711;stars=[];smoke=[];
  M=Math.floor(Math.min(W*(phone?.935:.685),phone?302:328)/2)*2;
  N=Math.min(154,Math.round(M*.484));T=phone?13:Math.max(14,Math.min(32,Math.round(85-N*.46)));
  L=Math.floor((W-M)/2);d=phone?(window.innerHeight<=695?195:215):220;
  bg.width=W;bg.height=H;c=bg.getContext('2d');
  skyline();wall();counter();panel();drawMap();
  const info=canvas.parentElement;
  info.style.setProperty('--horizon',d/H*100+'%');
  info.style.setProperty('--portrait',Math.floor(Math.min(canvas.clientWidth*(phone?.38:.2),canvas.clientHeight*(phone?.395:.38)))+'px');

 }
 function tick(t){
  c=g;c.imageSmoothingEnabled=false;c.drawImage(bg,0,0);
  stars.forEach(([x,y],i)=>{if(Math.sin(t*3+i)>0){R('f45456',x-1,y-1,3,3);R('ffe8be',x,y)}});
  if(smoke.length)for(let j=0;j<3;j++)for(let i=0;i<8;i++){
   const k=(i+t*4+j*6)%19;
   R('fff5de56',smoke[0]+Math.sin(j+k*.54+t)*2-j*2,smoke[1]-k,2,1)
  }
  c.drawImage(map,L,T);
  const scan=Math.round((t*.068%1)*M);
  for(let i=0;i<8;i++)if(scan-i>0)R(i?'6cfcea08':'b8ffcd24',L+scan-i,T,1,N);
  for(const [j,k] of [[0,2],[1,3],[3,4],[4,6],[3,5],[6,7],[5,8]])route(pts[j],pts[k],j+k,t);
  pts.forEach(([x,y],i)=>{
   let a=xx+L+x*ww,b=yy+T+y*hh;
   oval('123648',a,b,2);R('e5fcda',a-1,b-1,3,3);glow(a,b,4+Math.floor((t+i)%3),'befff26e')
  });

 }
 resize();
 return {resize,tick};
}
