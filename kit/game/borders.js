'use strict';
// make.py encodes rectilinear contours as M/h/v/Z. Pair vertical crossings
// on each scanline using the same even-odd rule as the clickable paths.
function provinceRows(areas){
 const rows=[];
 for(const r of areas){
  const crossings=[],top=r.box[1];
  let x,y,startY;
  for(const cmd of r.path.matchAll(/M(\d+) (\d+)|h(-?\d+)|v(-?\d+)|Z/g)){
   if(cmd[1]){x=+cmd[1];y=startY=+cmd[2];continue}
   if(cmd[3]){x+=+cmd[3];continue}
   const end=cmd[4]?y+Number(cmd[4]):startY;
   for(let j=Math.min(y,end);j<Math.max(y,end);j++)(crossings[j-top]??=[]).push(x);
   y=end;
  }
  crossings.forEach((xs,j)=>{
   xs.sort((a,b)=>a-b);
   const row=rows[j+top]??=[];
   for(let i=0;i<xs.length;i+=2)row.push(xs[i],xs[i+1],r.id);
  });
 }
 return rows;
}
function makeBorders(areas){
 const rows=provinceRows(areas);
 const centers=[];
 for(const area of areas)(centers[Math.floor(area.y/4)]??=[]).push(area);
 const tile=512,cache=new Map();
 function sample(x,y,step,pitch,height){
  const grid=new Uint16Array(pitch*height);
  // Sample near cell centers with one extra cell on each side for smoothing.
  const offset=Math.floor((step-1)/2)-step;
  for(let j=0;j<height;j++){
   const row=rows[y+j*step+offset];
   if(!row)continue;
   for(let i=0;i<row.length;i+=3){
    if(row[i+1]<=x+offset||row[i]>x+offset+(pitch-1)*step)continue;
    const a=Math.max(0,Math.ceil((row[i]-x-offset)/step));
    const b=Math.min(pitch,Math.ceil((row[i+1]-x-offset)/step));
    grid.fill(row[i+2],j*pitch+a,j*pitch+b);
   }
  }
  // At coarse scales remove isolated one-cell spikes, retaining coastlines
  // and province centers. Use a halo so neighboring tiles agree.
  if(step>1){
   const raw=grid.slice();
   for(let j=1;j<height-1;j++)for(let i=1;i<pitch-1;i++){
    const p=j*pitch+i;
    if(!raw[p])continue;
    const l=raw[p-1],r=raw[p+1],u=raw[p-pitch],d=raw[p+pitch];
    const majority=l===r&&(l===u||l===d)?l:u===d&&(u===l||u===r)?u:0;
    if(!majority||majority===raw[p])continue;
    grid[p]=majority;
   }
   // A narrow province might fall between samples. Keep its label cell.
   for(let row=Math.floor(y/4);row<Math.ceil((y+(height-2)*step)/4);row++){
    if(!centers[row])continue;
    for(const r of centers[row]){
     const i=1+Math.floor((r.x-x)/step),j=1+Math.floor((r.y-y)/step);
     if(i>0&&i<pitch-1&&j>0&&j<height-1)grid[j*pitch+i]=r.id;
    }
   }
  }
  return grid;
 }
 function trace(x,y,step){
  // Compare each cell to its right and bottom neighbors. Include those
  // neighbors beyond the tile, so seams are drawn exactly once.
  const n=tile/step,pitch=n+3;
  const grid=sample(x,y,step,pitch,pitch);
  const lines=[[],[],[]];
  // Combine straight runs into one segment. Coast, province and country
  // are mutually exclusive, so neither neighbor can darken the same edge.
  for(const vertical of [false,true]){
   const row=vertical?1:pitch,col=vertical?pitch:1;
   for(let j=0;j<n;j++){
    let start=0,kind=0;
    for(let i=0;i<=n;i++){
     const index=(j+1)*row+(i+1)*col;
     const a=grid[index],b=grid[index+row];
     const next=i===n||a===b?0:!a||!b?1:regions[a].cc===regions[b].cc?2:3;
     if(next===kind)continue;
     if(kind){
      const end=(j+1)*step;
      if(vertical)lines[kind-1].push(x+end,y+start,x+end,y+i*step);
      else lines[kind-1].push(x+start,y+end,x+i*step,y+end);
     }
     kind=next;start=i*step;
    }
   }
  }
  return lines.map(a=>new Uint16Array(a));
 }
 // Match the visible grid for colored territories without replacing the
 // original polygons used for the world view and the closest zoom.
 const highlights=new Map();
 function shape(r,step){
  const key=r.id+','+step;
  if(highlights.has(key))return highlights.get(key);
  const [l,t,right,bottom]=r.box;
  const x=l-l%step,y=t-t%step;
  const pitch=Math.ceil((right-x)/step)+2,height=Math.ceil((bottom-y)/step)+2;
  const grid=sample(x,y,step,pitch,height);
  const fill=new Path2D(),edge=new Path2D();
  let start;
  function line(x,y,X,Y){edge.moveTo(x,y);edge.lineTo(X,Y)}
  for(let j=1;j<height-1;j++){
   const v=y+(j-1)*step;
   for(let i=1;i<pitch-1;i++){
    const p=j*pitch+i;
    if(grid[p]!==r.id)continue;
    const u=x+(i-1)*step;
    if(grid[p-1]!==r.id){
     start=u;
     line(u,v,u,v+step);
    }
    if(grid[p+1]!==r.id){
     fill.rect(start,v,u+step-start,step);
     line(u+step,v,u+step,v+step);
    }
    if(grid[p-pitch]!==r.id)line(u,v,u+step,v);
    if(grid[p+pitch]!==r.id)line(u,v+step,u+step,v+step);
   }
  }
  const result={fill,edge};
  highlights.set(key,result);
  return result;
 }
 // One terrain pixel at regional zoom, half a pixel closer in and
 // full detail once each source unit spans three CSS pixels.
 const stepFor=s=>s<6?4:s<12?2:1;
 function at(x,y,scale){
  const step=stepFor(scale);
  if(step===1)return null;
  // Sample the hovered cell with its four neighbors, just as in trace().
  const grid=sample(x-x%step,y-y%step,step,3,3);
  return regions[grid[4]];
 }
 function draw(cam,alpha){
  const {ctx,scale:s,left,top,ratio,vw,vh}=cam,k=s/4;
  const step=stepFor(s);
  const visible=[];
  const first=origin=>Math.max(0,Math.floor((-origin-2)/k/tile)*tile);
  const right=Math.min(cam.width*4,(vw-left+2)/k),bottom=Math.min(cam.height*4,(vh-top+2)/k);
  for(let y=first(top);y<bottom;y+=tile){
   for(let x=first(left);x<right;x+=tile){
    const key=x+','+y+','+step;
    if(!cache.has(key))cache.set(key,trace(x,y,step));
    visible.push(cache.get(key));
   }
  }
  ctx.save();
  ctx.setTransform(1,0,0,1,Math.round(left*ratio),Math.round(top*ratio));
  ctx.lineCap='square';
  function stroke(layer,color,width,opacity){
   if(!opacity)return;
   // Odd-width strokes need a half-device-pixel center for sharp edges.
   const w=Math.max(1,Math.round(width*ratio)),offset=(w%2)/2;
   const snap=v=>Math.round(v*k*ratio-offset)+offset;
   const path=new Path2D();
   for(const lines of visible){
    const a=lines[layer];
    for(let i=0;i<a.length;i+=4){
     path.moveTo(snap(a[i]),snap(a[i+1]));
     path.lineTo(snap(a[i+2]),snap(a[i+3]));
    }
   }
   ctx.lineWidth=w;ctx.strokeStyle=color;ctx.globalAlpha=opacity;
   ctx.stroke(path);
  }
  stroke(0,'#244756',1,alpha*.58);
  stroke(1,'#285456',limit(s*.11,.85,1.5),alpha*limit((s-2)/7,0,.50));
  stroke(2,'#233f50',limit(s*.22,1.45,2.5),alpha*.83);
  ctx.restore();
  return step;
 }
 // Unscaled boundary cells. Check every row, including indentations
 // and water inside the rectangle that a corner-only test would miss.
 function containsRect(r,x,y,w,h){
  const [left,top,right,bottom]=r.box;
  if(x<left||y<top||x+w>right||y+h>bottom)return false;
  for(let j=y;j<y+h;j++){
   const row=rows[j];
   let end=x;
   for(let i=0;row&&i<row.length&&end<x+w;i+=3){
    if(row[i+2]===r.id&&row[i]<=end&&row[i+1]>end)end=row[i+1];
   }
   if(end<x+w)return false;
  }
  return true;
 }
 return {draw,shape,at,containsRect};
}
