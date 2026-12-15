// Generate the transparent map sprites from integer pixel shapes.
const {PNG}=require('pngjs'),fs=require('node:fs'),path=require('node:path');
const dest=path.join(__dirname,'../kit/game/assets/buildings');
fs.mkdirSync(dest,{recursive:true});
function draw(name,paint){
 const out=new PNG({width:64,height:56});
 function r(c,x,y,w=1,h=1){
  const color=Number.parseInt(c.slice(1),16);
  for(let j=Math.round(y);j<Math.round(y+h);j++)for(let i=Math.round(x);i<Math.round(x+w);i++)
   if(i>=0&&i<64&&j>=0&&j<56)out.data.writeUInt32BE(color*256+255,(j*64+i)*4);
 }
 function line(c,x,y,X,Y){
  const n=Math.max(Math.abs(X-x),Math.abs(Y-y),1);
  for(let i=0;i<=n;i++)r(c,x+(X-x)*i/n,y+(Y-y)*i/n);
 }
 function poly(c,points){
  const ys=points.map(p=>p[1]);
  for(let y=Math.min(...ys);y<=Math.max(...ys);y++){
   const xs=[];
   points.forEach(([x1,y1],i)=>{
    const [x2,y2]=points[(i+1)%points.length];
    if((y1>y)!==(y2>y))xs.push(x1+(y-y1)*(x2-x1)/(y2-y1));
   });
   xs.sort((a,b)=>a-b);
   for(let j=0;j<xs.length;j+=2)r(c,Math.ceil(xs[j]),y,Math.floor(xs[j+1])-Math.ceil(xs[j])+1);
  }
  points.forEach((p,i)=>line(c,...p,...points[(i+1)%points.length]));
 }
 function base(kind='grass'){
  const [side,top,lit,shade]={
    grass:['#456840','#8abe60','#c4df75','#65974e'],stone:['#586279','#a0adbb','#d6dae1','#7d8fa2'],
    water:['#246498','#48b8ce','#b2f5ed','#2b8fc1'],dirt:['#895345','#ca9355','#ffd581','#ad6b46']
  }[kind];
  function slab(c,x,y,w,h){
   for(let j=0;j<h;j++){const d=Math.max(0,4-Math.min(j,h-1-j))*2;r(c,x+d,y+j,w-d*2)}
  }
  slab('#192c42',2,35,60,20);slab(side,3,36,58,17);slab(lit,3,36,58,15);slab(top,4,36,56,14);
  slab(shade,10,38,47,10);r(lit,10,47,4);r(lit,45,49,6);r(shade,19,49,4);
 }
 paint({r,line,poly,base});
 fs.writeFileSync(path.join(dest,name+'.png'),PNG.sync.write(out));
}
for(const group of process.argv.length>2?process.argv.slice(2):['civic','industry','tech']){
 for(const [name,paint] of Object.entries(require('./'+group+'.cjs')))draw(name,paint);
}
