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
document.querySelectorAll('[data-i]').forEach(v=>v.innerHTML=icon(v.dataset.i));
function crown(ctx,x,y,w){
  const unit=Math.max(1,Math.round(w/15));
  const pat=['.......x.......','x.....xyx.....x','xx...xyyyx...xx','xyx.xyywyyx.xyx','.xyxyywyyyyxyx.','.xyyyyyyyyyyyx.','.xooooooooooox.','..xyyyyyyyyyx..','..xxxxxxxxxxx..'];
  const c={x:'#61390c',y:'#ffd14a',o:'#e59429',w:'#fffbd4'};
  pat.forEach((r,j)=>{for(let i=0;i<r.length;i++){
    if(r[i]==='.')continue;
    ctx.fillStyle=c[r[i]];ctx.fillRect(Math.round(x+(i-7.5)*unit),Math.round(y+(j-9)*unit),unit,unit);
  }});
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
class Display {
  constructor(camera,game){
    this.cam=camera;this.g=game;
    this.layer=document.createElement('canvas');
    this.layer.width=W;this.layer.height=H;
    this.ctx=this.layer.getContext('2d');
    this.pixels=new ImageData(new Uint8ClampedArray(game.marks.buffer),W,H);
    this.tiny=el('overview').getContext('2d');
    this.lastMap=-1;this.effects=[];
  }
  effect(x,y,color){
    this.effects.push({x,y,color,start:performance.now()});
  }
  draw(now){
    const c=this.cam,g=this.g;
    if(g.changed){this.ctx.putImageData(this.pixels,0,0);g.changed=false}
    c.draw();
    const k=c.ctx,s=c.scale,d=c.ratio;
    k.save();k.setTransform(d*s,0,0,d*s,c.left*d,c.top*d);
    k.imageSmoothingEnabled=false;k.drawImage(this.layer,0,0);k.restore();
    const xy=(x,y)=>c.worldToScreen(x,y);
    if(!g.started&&origin){
      const p=xy(origin.x,origin.y),r=limit(23*s,34,124);
      k.save();
      k.strokeStyle='#5539199c';k.lineWidth=3;
      k.beginPath();k.arc(p.x,p.y,r,0,Math.PI*2);k.stroke();
      k.strokeStyle='#ffe698';k.lineWidth=2;
      k.setLineDash([6,6]);k.lineDashOffset=-(now/120)%12;k.stroke();
      k.fillStyle='#ffd07126';k.fill();k.restore();
      const u=Math.max(1.75,s);
      for(let j=0;j<8;j++){
        const w=ring[j],l=Math.round(p.x-w*u/2),y=Math.round(p.y+(j-4)*u);
        k.fillStyle='#754011';k.fillRect(l,y,Math.ceil(w*u),Math.ceil(u));
        if(j>0&&j<7){k.fillStyle='#ffc954';k.fillRect(l+Math.round(u),y,Math.round((w-2)*u),Math.ceil(u))}
      }
      flag(k,p.x,p.y,u);
      this.badge(p.x,p.y+4*u+18,el('name').value.trim()||'Siam','#ffda80',14);
    }else if(g.started){
      if(s>=.75){
        for(let j=g.factions.length-1;j>=1;j--){
          const f=g.factions[j];if(!f.size)continue;
          const p=xy(f.ax,f.ay);
          if(p.x<-100||p.x>c.vw+100||p.y<-45||p.y>c.vh+45)continue;
          this.label(f,p.x,p.y,s);
        }
      }
      const p=xy(g.me.ax,g.me.ay);
      if(g.me.size&&s<2.6&&g.me.depth*s<16)crown(k,p.x,p.y-5,18);
      for(const o of g.orders){
        if((o.who!==1&&o.to!==1)||!o.to||o.left<=0||s<1.8)continue;
        const p=xy(o.px,o.py);
        this.badge(p.x,p.y,compact(o.left),o.who===1?'#93efff':'#ffac9e',11);
      }
    }
    this.effects=this.effects.filter(e=>now-e.start<580);
    for(const e of this.effects){
      const p=xy(e.x,e.y),t=(now-e.start)/580;
      k.save();k.globalAlpha=1-t;k.strokeStyle=e.color;k.lineWidth=2.5;k.beginPath();k.arc(p.x,p.y,5+t*29,0,Math.PI*2);k.stroke();k.restore();
    }
    if(now-this.lastMap>600||this.lastMap<0){
      const m=this.tiny;m.drawImage(c.image,0,0,500,249);m.drawImage(this.layer,0,0,500,249);this.lastMap=now;
    }
    el('mini').hidden=!g.started&&s<=c.fit+.001;
    const box=el('window').style,pin=el('pin');
    box.left=100*Math.max(0,-c.left/s/W)+'%';box.top=100*Math.max(0,-c.top/s/H)+'%';
    box.width=100*(Math.min(1,(c.vw-c.left)/s/W)-Math.max(0,-c.left/s/W))+'%';box.height=100*(Math.min(1,(c.vh-c.top)/s/H)-Math.max(0,-c.top/s/H))+'%';
    pin.hidden=!origin;
    if(origin){
      pin.style.left=(g.started?g.me.ax:origin.x)*100/W+'%';
      pin.style.top=(g.started?g.me.ay:origin.y)*100/H+'%';
    }
    el('level').textContent=s<=c.fit+.001?'พอดี':Number(s.toFixed(1))+'×';
    el('out').disabled=s<=c.fit+.001;el('in').disabled=s>=c.max;
  }
  badge(x,y,t,color,font){
    const k=this.cam.ctx;
    k.font='bold '+font+'px Arial, Thonburi, sans-serif';
    const w=k.measureText(t).width+16;
    k.fillStyle='#102436ee';k.beginPath();k.roundRect(x-w/2,y-font/2-4,w,font+8,5);k.fill();
    k.fillStyle=color;k.textAlign='center';k.textBaseline='middle';k.fillText(t,x,y+.7);
  }
  label(f,x,y,s){
    const k=this.cam.ctx,r=f.depth*s;
    if(!f.human&&r<(f.quiet?14:9))return;
    const width=Math.max(r*2.08,Math.min(Math.sqrt(f.size)*s*.84,r*2.8));
    let font=Math.min(29,r*.55,width/Math.max(2.92,f.name.length*.59));
    if(f.human)font=limit(font,13,25);
    if(font<8.4)return;
    const size=Math.round(font);
    const line=(v,yy,h)=>{
      k.font='900 '+h+'px Arial, Thonburi, sans-serif';
      k.textAlign='center';k.textBaseline='middle';k.lineJoin='round';
      k.strokeStyle=f.human?'#ffd780ca':'#ffffff64';k.lineWidth=Math.max(1.4,h*.11);
      k.strokeText(v,x,yy);k.fillStyle=f.ink;k.fillText(v,x,yy);
    };
    const show=(font>=10&&r>=20)||f.human;
    const yy=y-(show?font*.29:0);
    if(f.human&&(s>=2.6||r>=16))crown(k,x,yy-size*.63,size*1.18);
    line(f.name,yy,size);
    if(show)line(compact(f.troops),yy+font*.89,Math.max(9,Math.round(size*.66)));
  }
}
