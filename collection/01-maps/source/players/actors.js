'use strict';

// One unit is one pixel of the terrain. The position is the cross between
// the four central tiles of an even-sized, 8 by 8 marker.
const ringWidths = [4, 6, 8, 8, 8, 8, 6, 4];

class Simulation {
  constructor(roster, isLand) {
    this.initial = roster.map(p=>({...p}));
    this.isLand = isLand;
    this.reset();
  }
  reset() {
    this.seed = 651558;
    this.frame = 0;
    this.points = this.initial.map(p=>({...p, homeX:p.x, homeY:p.y,
      heading: Math.floor(this.random()*8), delay: Math.floor(this.random()*5)}));
  }
  random() {
    this.seed = (Math.imul(1664525,this.seed)+1013904223) >>> 0;
    return this.seed/4294967296;
  }
  canStand(x,y,actor) {
    for (let row=0;row<8;row++){
      const half=ringWidths[row]/2;
      for (let dx=-half;dx<half;dx++){
        if(!this.isLand(x+dx,y+row-4)) return false;
      }
    }
    return this.points.every(other=>other===actor || (other.x-x)**2+(other.y-y)**2>=14**2);
  }
  // Fixed 250 ms simulation steps. Only the bot centers move. A collision with
  // the coast, another actor, or the roaming limit forces a change of course.
  tick() {
    const directions=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
    this.frame++;
    for (const p of this.points) {
      if(this.frame%8===0 && this.random()<.65) p.score+=1+Math.floor(this.random()*9);
      if(p.kind!=='bot' || --p.delay>0) continue;
      p.delay=2+Math.floor(this.random()*4);
      if(this.random()<.35) p.heading=(p.heading+(this.random()<.5?7:1))%8;
      for(let j=0;j<8;j++){
        const h=(p.heading+[0,1,7,2,6,3,5,4][j])%8;
        const x=p.x+directions[h][0],y=p.y+directions[h][1];
        if((p.homeX-x)**2+(p.homeY-y)**2>12**2 || !this.canStand(x,y,p))continue;
        p.x=x; p.y=y; p.heading=h;
        break;
      }
    }
  }
}

class PointLayer {
  constructor(canvas,model) {
    this.canvas=canvas;
    this.ctx=canvas.getContext('2d');
    this.model=model;
    this.visible={player:true,bot:true};
    this.cache=new Map();
  }
  static shortScore(value) {
    return value>=1000?(value/1000).toFixed(2)+'K':String(value);
  }
  sprite(p,size=8,compact=false) {
    const bot=p.kind==='bot', color=bot?'#999691':p.color;
    const key=color+'/'+size+(compact?'s':'');
    if(this.cache.has(key))return this.cache.get(key);
    const stamp=document.createElement('canvas');
    stamp.width=stamp.height=size;
    const ctx=stamp.getContext('2d');
    const widths={
      3:[1,3,1],4:[2,4,4,2],5:[3,5,5,5,3],6:[2,4,6,6,4,2],
      7:[3,5,7,7,7,5,3],8:ringWidths
    }[size];
    for(let y=0;y<size;y++){
      const inset=(size-widths[y])/2;
      const edge=(y===0||y===size-1||size<=3);
      ctx.fillStyle=color;
      if(edge)ctx.fillRect(inset,y,widths[y],1);
      else{
        ctx.fillRect(inset,y,1,1);
        ctx.fillRect(size-inset-1,y,1,1);
        ctx.fillStyle=bot?'rgba(207,205,199,.58)':color+(size<8?'96':size===8&&compact?'80':'52');
        ctx.fillRect(inset+1,y,widths[y]-2,1);
      }
    }
    this.cache.set(key,stamp);
    return stamp;
  }
  label(p, cx,cy,d) {
    const ctx=this.ctx;
    const name=p.name,points=PointLayer.shortScore(p.score);
    const tint=p.color.slice(1).match(/../g).map(h=>parseInt(h,16));
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.lineJoin='round';
    ctx.font='900 100px Arial, sans-serif';
    const maxFont=d*.83/ctx.measureText(name).width*100;
    const font=Math.min(d*.226,maxFont);
    const line=(s,y,h)=>{
      ctx.font='900 '+h+'px Arial, sans-serif';
      ctx.lineWidth=d*.028;
      ctx.strokeStyle='rgba(255,255,255,.50)';
      ctx.fillStyle='rgb('+tint.map(v=>Math.round(v*.75)).join(',')+')';
      ctx.strokeText(s,cx,y);
      ctx.fillText(s,cx,y);
    };
    line(name,cy-d*.052,font);
    line(points,cy+d*.131,d*.133);
  }
  diameter(camera,p) {
    // Preserve a legible outline on displays that downsample the whole world.
    const minimum=Math.min(7,Math.max(3,10*camera.fit))+(p.kind==='player'?1:0);
    return Math.round(Math.max(minimum,8*camera.scale)*camera.ratio);
  }
  draw(camera) {
    const {canvas,ctx}=this;
    if(canvas.width!==camera.canvas.width||canvas.height!==camera.canvas.height){
      canvas.width=camera.canvas.width;
      canvas.height=camera.canvas.height;
    }
    const ratio=camera.ratio;
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.imageSmoothingEnabled=false;
    if(!this.visible.bot && !this.visible.player)return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(Math.round(camera.left*ratio),Math.round(camera.top*ratio),
      Math.round(camera.width*camera.scale*ratio),Math.round(camera.height*camera.scale*ratio));
    ctx.clip();
    for(const p of this.model.points) {
      if(!this.visible[p.kind])continue;
      const c=camera.worldToScreen(p.x,p.y);
      const d=this.diameter(camera,p);
      const left=Math.round(c.x*ratio-d/2),top=Math.round(c.y*ratio-d/2);
      if(left>=canvas.width||top>=canvas.height||left+d<0||top+d<0)continue;
      ctx.drawImage(this.sprite(p,Math.min(d,8),camera.scale<1),left,top,d,d);
      if(p.kind==='player'&&camera.scale>=7) this.label(p,left+d/2,top+d/2,d);
    }
    ctx.restore();
  }
  pick(camera,x,y,touch=false) {
    const at=camera.screenToWorld(x,y);
    if(!camera.contains(at.x,at.y))return null;
    let point=null,nearest=Infinity;
    for(const p of this.model.points) {
      if(!this.visible[p.kind])continue;
      const q=camera.worldToScreen(p.x,p.y);
      const dist=Math.hypot(q.x-x,q.y-y);
      const radius=this.diameter(camera,p)/(2*camera.ratio);
      if(dist<=Math.max(radius+2,touch?13:6)&&dist<nearest){
        nearest=dist; point=p;
      }
    }
    return point;
  }
  // Export the current state in true map coordinates, with transparent water
  // and no world image, camera offset, labels, minimap or toolbar.
  exportCanvas(width,height,kind=null) {
    const canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d');
    for(const p of this.model.points) {
      if(kind?p.kind===kind:this.visible[p.kind]) ctx.drawImage(this.sprite(p),p.x-4,p.y-4);
    }
    return canvas;
  }
}
