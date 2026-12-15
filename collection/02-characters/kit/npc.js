/* Pixel Atlas • NPC. Vanilla JS, zero dependencies. */
(function(root){
'use strict';
const characters=[
  {
    "id": "mali",
    "name": "Mali",
    "role": "Barista",
    "category": "civilian"
  },
  {
    "id": "kham",
    "name": "Uncle Kham",
    "role": "Farmer",
    "category": "civilian"
  },
  {
    "id": "dao",
    "name": "Miss Dao",
    "role": "Teacher",
    "category": "civilian"
  },
  {
    "id": "nathi",
    "name": "Nathi",
    "role": "Photographer",
    "category": "civilian"
  },
  {
    "id": "bua",
    "name": "Aunt Bua",
    "role": "Fruit vendor",
    "category": "civilian"
  },
  {
    "id": "sing",
    "name": "Sing",
    "role": "Mechanic",
    "category": "civilian"
  },
  {
    "id": "fah",
    "name": "Fah",
    "role": "Student",
    "category": "civilian"
  },
  {
    "id": "wayu",
    "name": "Wayu",
    "role": "Courier",
    "category": "civilian"
  },
  {
    "id": "ines",
    "name": "Ines",
    "role": "Florist",
    "category": "civilian"
  },
  {
    "id": "kenji",
    "name": "Kenji",
    "role": "Noodle shop owner",
    "category": "civilian"
  },
  {
    "id": "amara",
    "name": "Amara",
    "role": "Musician",
    "category": "civilian"
  },
  {
    "id": "erik",
    "name": "Erik",
    "role": "Fisherman",
    "category": "civilian"
  },
  {
    "id": "noor",
    "name": "Noor",
    "role": "Librarian",
    "category": "civilian"
  },
  {
    "id": "tiago",
    "name": "Tiago",
    "role": "Skater",
    "category": "civilian"
  },
  {
    "id": "mei",
    "name": "Mei",
    "role": "Tailor",
    "category": "civilian"
  },
  {
    "id": "luca",
    "name": "Luca",
    "role": "Baker",
    "category": "civilian"
  },
  {
    "id": "yuna",
    "name": "Yuna",
    "role": "Tea picker",
    "category": "civilian"
  },
  {
    "id": "omar",
    "name": "Omar",
    "role": "Shepherd",
    "category": "civilian"
  },
  {
    "id": "fern",
    "name": "Fern",
    "role": "Beekeeper",
    "category": "civilian"
  },
  {
    "id": "moss",
    "name": "Moss",
    "role": "Potter",
    "category": "civilian"
  },
  {
    "id": "rita",
    "name": "Rita",
    "role": "Hairdresser",
    "category": "civilian"
  },
  {
    "id": "ben",
    "name": "Ben",
    "role": "Office worker",
    "category": "civilian"
  },
  {
    "id": "zuri",
    "name": "Zuri",
    "role": "Radio DJ",
    "category": "civilian"
  },
  {
    "id": "paul",
    "name": "Paul",
    "role": "Bus driver",
    "category": "civilian"
  },
  {
    "id": "kai",
    "name": "Kai",
    "role": "Private",
    "category": "soldier"
  },
  {
    "id": "sena",
    "name": "Sena",
    "role": "Signal officer",
    "category": "soldier"
  },
  {
    "id": "bram",
    "name": "Bram",
    "role": "Engineer",
    "category": "soldier"
  },
  {
    "id": "liv",
    "name": "Liv",
    "role": "Private",
    "category": "soldier"
  },
  {
    "id": "noah",
    "name": "Noah",
    "role": "Transport officer",
    "category": "soldier"
  },
  {
    "id": "lin",
    "name": "Lin",
    "role": "Medic",
    "category": "soldier"
  },
  {
    "id": "rafi",
    "name": "Rafi",
    "role": "Private",
    "category": "soldier"
  },
  {
    "id": "anya",
    "name": "Anya",
    "role": "Private",
    "category": "soldier"
  },
  {
    "id": "alden",
    "name": "Alden",
    "role": "Marshal",
    "category": "marshal"
  },
  {
    "id": "vega",
    "name": "Vega",
    "role": "Marshal",
    "category": "marshal"
  },
  {
    "id": "soren",
    "name": "Soren",
    "role": "Marshal",
    "category": "marshal"
  },
  {
    "id": "shion",
    "name": "Shion",
    "role": "Marshal",
    "category": "marshal"
  },
  {
    "id": "dario",
    "name": "Dario",
    "role": "Marshal",
    "category": "marshal"
  },
  {
    "id": "astra",
    "name": "Astra",
    "role": "Marshal",
    "category": "marshal"
  },
  {
    "id": "tarek",
    "name": "Tarek",
    "role": "Marshal",
    "category": "marshal"
  },
  {
    "id": "mira",
    "name": "Mira",
    "role": "Marshal",
    "category": "marshal"
  },
  {
    "id": "silas",
    "name": "Silas",
    "role": "Admiral",
    "category": "marshal"
  },
  {
    "id": "arin",
    "name": "Arin",
    "role": "Prime Minister",
    "category": "player"
  },
  {
    "id": "selene",
    "name": "Selene",
    "role": "Prime Minister",
    "category": "player"
  },
  {
    "id": "idris",
    "name": "Idris",
    "role": "Prime Minister",
    "category": "player"
  },
  {
    "id": "maeve",
    "name": "Maeve",
    "role": "Prime Minister",
    "category": "player"
  },
  {
    "id": "lio",
    "name": "Lio",
    "role": "Prime Minister",
    "category": "player"
  },
  {
    "id": "nia",
    "name": "Nia",
    "role": "Prime Minister",
    "category": "player"
  },
  {
    "id": "oren",
    "name": "Oren",
    "role": "Prime Minister",
    "category": "player"
  },
  {
    "id": "leila",
    "name": "Leila",
    "role": "Prime Minister",
    "category": "player"
  },
  {
    "id": "ellis",
    "name": "Ellis",
    "role": "Prime Minister",
    "category": "player"
  }
];
const W=112,H=128;
function draw(ctx,sheet,face=0,mouth=0,x=0,y=0,scale=1){
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(sheet,W*mouth,H*face,W,H,Math.round(x),Math.round(y),Math.round(W*scale),Math.round(H*scale));
}
function faceAt(seconds,character=0,mode='auto'){
 const t=(seconds+character*1.31)%9.8;
 if(mode==='smile')return 5;
 for(const when of [1.26,4.43,7.90,8.20]){
   const diff=t-when;
   if(diff>=0&&diff<.17)return diff<.043||diff>.121?1:2;
 }
 if(mode==='brow')return 3;
 if(mode==='normal')return 0;
 return t>.34&&t<.91||t>5.17&&t<5.98?3:t>2.55&&t<3.03?4:t>6.46&&t<6.94?5:0;
}
const demo=[0,0,0,1,2,1,0,5,4,2,5,1,3,3,5,0,0,0,0,1,4,4,1,5,3,1,2,2,1,0,0,0,0,0,1,2,5,4,1,3,5,1,0,0,1,4,2,5,3,1,0,5,2,1,0,0,0,0,0,0];
function mouthAt(time){return demo[Math.floor(time*12)%demo.length]||0}
// Pre-compute mouth cues from decoded speech. Works independently of the frame
// rate and visual playback, so pausing, scrubbing and resuming stay in sync.
function analyze(buffer,hz=20){
 const rate=buffer.sampleRate, data=buffer.getChannelData(0);
 const length=Math.ceil(buffer.duration*hz);
 const energy=new Float32Array(length),tone=new Float32Array(length);
 const frames=new Uint8Array(length);
 const width=Math.floor(rate/hz);
 for(let i=0;i<length;i++){
  let a=0,d=0,prev=0;
  const start=Math.floor(i*rate/hz),end=Math.min(data.length,start+width);
  for(let j=start;j<end;j++){
    const v=data[j];a+=v*v;d+=(v-prev)*(v-prev);prev=v;
  }
  energy[i]=Math.sqrt(a/Math.max(1,end-start));
  tone[i]=rate/(2*Math.PI)*Math.sqrt(d/Math.max(a,1e-10));
 }
 const sorted=energy.slice().sort(),ref=Math.max(.0001,sorted[Math.floor(length*.94)]||0);
 const noise=Math.min(ref*.105,Math.max(.00008,ref*.048,(sorted[Math.floor(length*.08)]||0)*1.6));
 // Calibrate against voiced segments of this speaker, ignoring gaps and hiss.
 const voiced=tone.filter((s,i)=>energy[i]>ref*.34&&s>70&&s<2700).sort();
 const mid=voiced.length?Math.max(180,voiced[Math.floor(voiced.length*.5)]):650;
 let held=0;
 for(let i=0;i<length;i++){
  let level=energy[i];energy[i]=Math.min(1,level/ref);
  const s=tone[i];let m=0;
  if(level>=noise&&level>.00008){
    if(s>2900||energy[i]<.10)m=5;
    else if(energy[i]<.31)m=1;
    else if(s<mid*.82&&energy[i]<.93)m=3;
    else if(s>mid*1.36)m=2;
    else if(energy[i]>.67)m=4;
    else m=1;
    if(m===frames[i-1]&&held>=5&&s<2500)m=m===1?2:1;
    if(frames[i-1]>0&&held<1&&energy[i]>.15&&s<2200)m=frames[i-1];
  }
  frames[i]=m;held=m===frames[i-1]?held+1:0;
 }
 return {hz,frames,energy,at:t=>frames[Math.floor(t*hz)]||0};
}
const api={characters,W,H,draw,faceAt,mouthAt,analyze};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.PixelNPC=api;
})(globalThis);
