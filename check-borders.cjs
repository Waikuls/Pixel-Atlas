const go=require('./go.cjs'),assert=require('node:assert/strict');

go(async p=>{
 const missing=await p.evaluate(()=>{
  const failures=[];
  for(const step of [4,2])for(const r of all){
   const {fill}=borders.shape(r,step);
   if(borders.at(r.x,r.y,step===4?4.4:8.3)!==r||!hit.isPointInPath(fill,r.x,r.y,'evenodd'))failures.push([r.n,step]);
  }
  return failures;
 });
 assert.deepEqual(missing,[],'coarse territory fills must cover their label cells');

 // Center on a tile corner in Africa. A whole-device-pixel pan across it
 // must leave the overlapping portion of the border layer unchanged.
 const checks=await p.evaluate(()=>{
  const canvas=document.createElement('canvas');
  const w=canvas.width=640,h=canvas.height=400;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  function render(scale,ratio,dx,dy){
   ctx.clearRect(0,0,w,h);
   const left=(w/2+dx-Math.round(1024*scale*ratio))/ratio;
   const top=(h/2+dy-Math.round(512*scale*ratio))/ratio;
   const step=borders.draw({ctx,left,top,scale,ratio,vw:w/ratio,vh:h/ratio,width:cam.width,height:cam.height},1);
   return {step,data:new Uint32Array(ctx.getImageData(0,0,w,h).data.buffer)};
  }
  return [1,1.5,2].flatMap(ratio=>[4.4,8.3,16.7].map(scale=>{
   const a=render(scale,ratio,0,0),b=render(scale,ratio,31,13);
   let drawn=0,changed=0;
   for(let y=3;y<h-16;y++)for(let x=3;x<w-34;x++){
    const pixel=a.data[y*w+x];
    if(pixel)drawn++;
    if(pixel!==b.data[(y+13)*w+x+31])changed++;
   }
   return {scale,ratio,step:a.step,drawn,changed};
  }));
 });
 for(const c of checks){
  assert.equal(c.step,c.scale<6?4:c.scale<12?2:1);
  assert(c.drawn>0,JSON.stringify(c));
  assert.equal(c.changed,0,JSON.stringify(c));
 }
 console.log('border tests OK');
},'province-map.html');
