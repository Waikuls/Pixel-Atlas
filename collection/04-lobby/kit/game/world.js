'use strict';
// Coordinates here are native terrain pixels. Ocean is -1, open land 0, and
// faction IDs start at 1. No ownership data is ever painted onto the terrain.
const W=2000,H=996,N=W*H,DIR=[1,-1,W,-W],STEP=.1;
const ring=[4,6,8,8,8,8,6,4];
const limit=(n,a,b)=>Math.min(b,Math.max(a,n));
const compact=v=>v>=1e6?(v/1e6).toFixed(2)+'M':v>=1000?(v/1000).toFixed(2)+'K':Math.floor(v).toString();
const north=['Lake','Ash','Cloud','Ice','Mist','Iron','Amber','Pine','Stone','Red','Silver','Blue','Gold','Sage','Oak','Dawn','Wind','Sun','Snow','Wild','Moon','Reed','Sand','Storm'];
const south=['vale','grove','fell','crest','ford','peak','bay','wood','brook','hill','field','fall','bank','gate','haven','mont','rock','cliff','mere','leaf','ridge','ton','den','port'];
function rgba(hex,alpha){
  const n=parseInt(hex.slice(1),16);
  return ((alpha<<24)|((n&255)<<16)|(n&0xff00)|(n>>16))>>>0;
}
class Realm {
  constructor(land,roster){
    this.land=land;
    this.tiles=new Int16Array(N);
    this.seen=new Uint32Array(N);
    this.depth=new Uint16Array(N);
    this.marks=new Uint32Array(N);
    this.total=0;
    for(let i=0;i<N;i++)if(land[i])this.total++;
    this.stamp=0;
    this.factions=[null];
    this.roster=roster;
    this.started=false;
    this.note=()=>{};
    this.reset();
  }
  random(){this.rng=(Math.imul(this.rng,1664525)+1013904223)>>>0;return this.rng/4294967296}
  reset(){
    this.rng=458721;
    this.time=0;this.turn=0;this.goal=0;this.island=false;this.taken=0;this.trophy=false;
    this.orders=[];this.marks.fill(0);
    for(let i=0;i<N;i++)this.tiles[i]=this.land[i]?0:-1;
    this.factions=[null];
    this.me=this.add('Siam','#99501c','#ffbe4e','human',2450);
    for(let j=0;j<this.roster.length;j++){
      const r=this.roster[j],quiet=r.kind==='bot';
      const name=quiet?north[(j*7)%24]+south[Math.floor(j/24)*5%24]:r.name;
      const c=quiet?'#888680':r.color;
      const f=this.add(name,c,quiet?'#dedbd4':c,quiet?'bot':'rival',quiet?450+this.random()*210:820+this.random()*300);
      f.next=2+Math.floor(this.random()*(quiet?29:15));
      this.seed(f,r.x,r.y);
    }
    this.updateCenters();
    this.changed=true;this.started=false;
  }
  add(name,c,tint,kind,troops){
    const quiet=kind==='bot',human=kind==='human';
    const id=this.factions.length, rgb=parseInt(c.slice(1),16);
    const dim=x=>Math.floor((x&255)*.58);
    const f={id,name,c,kind,quiet,human,troops,edge:new Set(),size:0,sx:0,sy:0,
      ax:0,ay:0,depth:1,ink:human?'#442807':quiet?'#48494c':'rgb('+[dim(rgb>>16),dim(rgb>>8),dim(rgb)].join(',')+')',
      line:rgba(c,255),fill:rgba(tint,quiet?192:human?190:114),next:0};
    this.factions.push(f);return f;
  }
  canPlace(x,y){
    if(x<4||x>W-4||y<4||y>H-4)return false;
    for(let dy=-4;dy<4;dy++){
      const w=ring[dy+4]/2;
      for(let dx=-w;dx<w;dx++)if(this.tiles[(y+dy)*W+x+dx]!==0)return false;
    }
    return true;
  }
  // Snap only to nearby suitable, empty land. Reject clicks in water.
  location(x,y){
    if(x<0||x>=W||y<0||y>=H||this.tiles[Math.floor(y)*W+Math.floor(x)]!==0)return null;
    const u=Math.round(x),v=Math.round(y);
    for(let r=0;r<=7;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
      if((Math.abs(dx)===r||Math.abs(dy)===r)&&this.canPlace(u+dx,v+dy))return {x:u+dx,y:v+dy};
    }
    return null;
  }
  begin(x,y,name){
    if(this.started||!this.canPlace(x,y))return false;
    this.me.name=name.trim()||'Siam';
    this.seed(this.me,x,y);
    // On small islands the attainable goal is the entire connected island.
    const globalGoal=Math.ceil(this.total*.01);
    const list=[y*W+x],mark=++this.stamp;
    this.seen[list[0]]=mark;
    for(let k=0;k<list.length&&list.length<globalGoal;k++){
      const i=list[k];
      for(const dir of DIR){
        if((dir===-1&&i%W===0)||(dir===1&&i%W===W-1))continue;
        const j=i+dir;
        if(this.land[j]&&this.seen[j]!==mark){this.seen[j]=mark;list.push(j)}
      }
    }
    this.goal=Math.min(globalGoal,list.length);this.island=this.goal<globalGoal;
    this.started=true;this.updateCenters();
    return true;
  }
  seed(f,x,y){
    f.home={x,y};f.ax=x;f.ay=y;
    for(let dy=-4;dy<4;dy++){
      const w=ring[dy+4]/2;
      for(let dx=-w;dx<w;dx++)this.claim((y+dy)*W+x+dx,f);
    }
  }
  // Refresh only the changed border segment. Center of mass is updated
  // incrementally so losing territory cannot leave a label at a dead capital.
  paint(i){
    const id=this.tiles[i];if(id<=0)return;
    const f=this.factions[id],b=i%W===0||i%W===W-1||this.tiles[i-1]!==id||this.tiles[i+1]!==id||this.tiles[i-W]!==id||this.tiles[i+W]!==id;
    if(b)f.edge.add(i);else f.edge.delete(i);
    this.marks[i]=b?f.line:f.fill;
  }
  claim(i,f){
    const before=this.tiles[i];if(before<0||before===f.id)return;
    const x=i%W,y=(i/W)|0;
    if(before>0){
      const old=this.factions[before];
      old.edge.delete(i);old.size--;old.sx-=x;old.sy-=y;
      if(!old.size){
        old.troops=0;
        if(f.human){this.taken++;this.note('Captured territory from '+old.name,'win')}
      }
    }
    this.tiles[i]=f.id;f.size++;f.sx+=x;f.sy+=y;
    this.paint(i);
    if(x>0)this.paint(i-1);
    if(x<W-1)this.paint(i+1);
    if(y>0)this.paint(i-W);
    if(y<H-1)this.paint(i+W);
    this.changed=true;
  }
  // Compute the deepest interior pixel, with a center-of-mass tiebreaker.
  // This keeps labels inside crescent-shaped regions and away from the coast.
  updateCenters(){
    const d=this.depth,t=this.tiles,fs=this.factions;
    for(let j=1;j<fs.length;j++){
      const f=fs[j];if(!f.size)continue;
      f.bias=-Infinity;f.mx=f.sx/f.size;f.my=f.sy/f.size;
    }
    for(let i=0;i<N;i++){
      const a=t[i];if(a<=0)continue;
      d[i]=i>=W&&i%W&&t[i-1]===a&&t[i-W]===a&&t[i-W-1]===a&&t[i-W+1]===a?
        1+Math.min(d[i-1],d[i-W],d[i-W-1],d[i-W+1]):1;
    }
    for(let i=N-1;i>=0;i--){
      const a=t[i];if(a<=0)continue;
      const x=i%W,y=(i/W)|0;
      d[i]=i<N-W&&x<W-1&&t[i+1]===a&&t[i+W]===a&&t[i+W-1]===a&&t[i+W+1]===a?
        Math.min(d[i],1+Math.min(d[i+1],d[i+W],d[i+W-1],d[i+W+1])):1;
      const f=fs[a];
      const score=d[i]-.14*((x-f.mx)**2+(y-f.my)**2)/Math.max(3,Math.sqrt(f.size));
      if(score>f.bias){f.bias=score;f.ax=x+.5;f.ay=y+.5;f.depth=d[i]}
    }
  }
  borders(f,id){
    const t=this.tiles;
    for(const i of f.edge)if(t[i-W]===id||t[i+W]===id||(i%W&&t[i-1]===id)||(i%W!==W-1&&t[i+1]===id))return true;
    return false;
  }
  options(f){
    const neighbors=new Set(),t=this.tiles;
    for(const i of f.edge){
      const x=i%W;
      for(const dir of DIR){
        if((dir===-1&&!x)||(dir===1&&x===W-1))continue;
        const a=t[i+dir];
        if(a>=0&&a!==f.id)neighbors.add(a);
      }
    }
    return neighbors;
  }
  cap(f){return Math.round(5500+f.size**.77*85)}
  income(f){
    const rate=f.human?176+Math.sqrt(f.size)*11:f.quiet?31+Math.sqrt(f.size)*2.2:62+Math.sqrt(f.size)*4.3;
    return Math.max(0,rate*(1-.68*Math.min(1,f.troops/this.cap(f))));
  }
  send(f,target,share,x,y){
    if(!f.size||target<0||target===f.id||!this.borders(f,target))return false;
    const amount=Math.floor(f.troops*share/100);
    if(amount<25)return false;
    f.troops-=amount;
    let o=this.orders.find(e=>e.who===f.id&&e.to===target);
    if(!o){
      o={who:f.id,to:target,left:0,original:0,px:f.ax,py:f.ay,x,y,flag:0};
      this.orders.push(o);
      if(target===1)this.note(f.name+' is invading your territory','danger');
    }
    o.x=x;o.y=y;o.left+=amount;o.original+=amount;return o;
  }
  cancel(o){
    const f=this.factions[o.who];
    if(f.size)f.troops+=o.left;
    o.left=0;
  }
  decide(f){
    f.next=this.turn+Math.floor(14+this.random()*22);
    if(f.troops<145)return;
    const neighbors=this.options(f);
    if(neighbors.has(0)){
      const theta=this.random()*Math.PI*2;
      this.send(f,0,f.quiet?42:53,f.ax+Math.cos(theta)*20,f.ay+Math.sin(theta)*20);return;
    }
    if(this.time<(f.quiet?31:18)||this.random()<(f.quiet?.64:.29))return;
    let best=-1,v=0;
    for(const a of neighbors){
      const e=this.factions[a];
      if(!e||!e.size)continue;
      if(e.human&&(this.time<36||this.orders.some(o=>o.to===1)||this.random()<.65))continue;
      const value=(.65+this.random()*.45)*f.troops/(e.troops+e.size*.24+50);
      if(value>v&&value>(e.human?.84:f.quiet?1.5:1.06)){v=value;best=a}
    }
    if(best>0){
      const to=this.factions[best];this.send(f,best,38+this.random()*17,to.ax,to.ay);
    }
  }
  advance(o){
    const f=this.factions[o.who],e=this.factions[o.to],a=f.id;
    if(!f.size){o.left=0;return}
    if(e&&!e.size){this.cancel(o);return}
    const t=this.tiles,seen=this.seen,stamp=++this.stamp,choices=[];
    const mx=f.sx/f.size,my=f.sy/f.size;
    const dx=o.x-mx,dy=o.y-my,norm=Math.max(1,Math.hypot(dx,dy));
    const radius=Math.sqrt(f.size/Math.PI);
    const lean=f.human?.37:.16;
    const tx=mx+dx/norm*radius*lean,ty=my+dy/norm*radius*lean;
    // A candidate must touch our previous front on one of its four sides.
    // Randomized cost favors compact outlines with a bias toward the click.
    for(const i of f.edge){
      const ix=i%W;
      for(const dir of DIR){
        if((dir===-1&&!ix)||(dir===1&&ix===W-1))continue;
        const j=i+dir;if(t[j]!==o.to||seen[j]===stamp)continue;
        seen[j]=stamp;
        const x=j%W,y=(j/W)|0;
        const support=(t[j-1]===a)+(t[j+1]===a)+(t[j-W]===a)+(t[j+W]===a);
        const distance=e?Math.hypot(x-o.x,y-o.y)*.32:Math.hypot(x-tx,y-ty)*.79;
        choices.push({j,key:distance-1.6*support+this.random()*3.1});
      }
    }
    if(!choices.length){this.cancel(o);return}
    const limitTiles=Math.max(2,Math.floor((e?5:4)+Math.sqrt(o.left)*(e?.30:.49)));
    const amount=Math.min(choices.length,limitTiles);
    if(choices.length>amount)choices.sort((u,v)=>u.key-v.key);
    for(let n=0;n<amount;n++){
      const j=choices[n].j;
      const guard=e&&e.size?Math.min(32,e.troops/e.size):0;
      const cost=e?1.04+guard*.89:f.human?2.65:2;
      if(o.left<cost){
        if(e)e.troops=Math.max(0,e.troops-o.left*.9);
        o.left=0;break;
      }
      o.left-=cost;
      if(e)e.troops=Math.max(0,e.troops-guard);
      this.claim(j,f);
      if(n===0){o.px=j%W+.5;o.py=Math.floor(j/W)+.5}
    }
    if(e&&!e.size)this.cancel(o);
  }
  tick(){
    if(!this.started||!this.me.size)return;
    this.time=++this.turn*STEP;
    for(let j=1;j<this.factions.length;j++){
      const f=this.factions[j];if(!f.size)continue;
      f.troops+=Math.max(0,Math.min(this.cap(f)-f.troops,this.income(f)*STEP));
      if(!f.human&&this.turn>=f.next)this.decide(f);
    }
    for(let j=this.orders.length-1;j>=0;j--){
      const o=this.orders[j];
      if(o.left>0)this.advance(o);
      if(o.left<=0)this.orders.splice(j,1);
    }
    if(this.turn%6===0)this.updateCenters();
  }
  rank(){
    let r=1;
    for(let j=2;j<this.factions.length;j++)if(this.factions[j].size>this.me.size)r++;
    return r;
  }
}
