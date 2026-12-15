/* Pixel Atlas • NPC. Vanilla JS, zero dependencies. */
(function(root){
'use strict';
const characters=[
  {
    "id": "mali",
    "name": "มะลิ",
    "role": "บาริสต้า",
    "category": "civilian"
  },
  {
    "id": "kham",
    "name": "ลุงคำ",
    "role": "ชาวนา",
    "category": "civilian"
  },
  {
    "id": "dao",
    "name": "ครูดาว",
    "role": "ครูประถม",
    "category": "civilian"
  },
  {
    "id": "nathi",
    "name": "นที",
    "role": "ช่างภาพ",
    "category": "civilian"
  },
  {
    "id": "bua",
    "name": "ป้าบัว",
    "role": "แม่ค้าผลไม้",
    "category": "civilian"
  },
  {
    "id": "sing",
    "name": "สิงห์",
    "role": "ช่างซ่อมรถ",
    "category": "civilian"
  },
  {
    "id": "fah",
    "name": "ฟ้า",
    "role": "นักศึกษา",
    "category": "civilian"
  },
  {
    "id": "wayu",
    "name": "วายุ",
    "role": "ไรเดอร์ส่งอาหาร",
    "category": "civilian"
  },
  {
    "id": "ines",
    "name": "อิเนส",
    "role": "คนขายดอกไม้",
    "category": "civilian"
  },
  {
    "id": "kenji",
    "name": "เคนจิ",
    "role": "เจ้าของร้านบะหมี่",
    "category": "civilian"
  },
  {
    "id": "amara",
    "name": "อามารา",
    "role": "นักดนตรี",
    "category": "civilian"
  },
  {
    "id": "erik",
    "name": "เอริก",
    "role": "ชาวประมง",
    "category": "civilian"
  },
  {
    "id": "noor",
    "name": "นูร์",
    "role": "บรรณารักษ์",
    "category": "civilian"
  },
  {
    "id": "tiago",
    "name": "ติอาโก",
    "role": "นักสเกต",
    "category": "civilian"
  },
  {
    "id": "mei",
    "name": "เหม่ย",
    "role": "ช่างตัดเสื้อ",
    "category": "civilian"
  },
  {
    "id": "luca",
    "name": "ลูกา",
    "role": "ช่างทำขนมปัง",
    "category": "civilian"
  },
  {
    "id": "yuna",
    "name": "ยูนา",
    "role": "คนเก็บใบชา",
    "category": "civilian"
  },
  {
    "id": "omar",
    "name": "โอมาร์",
    "role": "คนเลี้ยงแกะ",
    "category": "civilian"
  },
  {
    "id": "fern",
    "name": "เฟิร์น",
    "role": "คนเลี้ยงผึ้ง",
    "category": "civilian"
  },
  {
    "id": "moss",
    "name": "มอส",
    "role": "ช่างปั้นดินเผา",
    "category": "civilian"
  },
  {
    "id": "rita",
    "name": "ริต้า",
    "role": "ช่างทำผม",
    "category": "civilian"
  },
  {
    "id": "ben",
    "name": "เบน",
    "role": "พนักงานออฟฟิศ",
    "category": "civilian"
  },
  {
    "id": "zuri",
    "name": "ซูรี",
    "role": "ดีเจวิทยุ",
    "category": "civilian"
  },
  {
    "id": "paul",
    "name": "พอล",
    "role": "คนขับรถเมล์",
    "category": "civilian"
  },
  {
    "id": "kai",
    "name": "ไค",
    "role": "พลทหาร",
    "category": "soldier"
  },
  {
    "id": "sena",
    "name": "เซนา",
    "role": "ทหารสื่อสาร",
    "category": "soldier"
  },
  {
    "id": "bram",
    "name": "บราม",
    "role": "ทหารช่าง",
    "category": "soldier"
  },
  {
    "id": "liv",
    "name": "ลีฟ",
    "role": "พลทหาร",
    "category": "soldier"
  },
  {
    "id": "noah",
    "name": "โนอาห์",
    "role": "ทหารขนส่ง",
    "category": "soldier"
  },
  {
    "id": "lin",
    "name": "ลิน",
    "role": "ทหารเสนารักษ์",
    "category": "soldier"
  },
  {
    "id": "rafi",
    "name": "ราฟี",
    "role": "พลทหาร",
    "category": "soldier"
  },
  {
    "id": "anya",
    "name": "อันยา",
    "role": "พลทหาร",
    "category": "soldier"
  },
  {
    "id": "alden",
    "name": "อัลเดน",
    "role": "จอมพล",
    "category": "marshal"
  },
  {
    "id": "vega",
    "name": "เวกา",
    "role": "จอมพล",
    "category": "marshal"
  },
  {
    "id": "soren",
    "name": "โซเรน",
    "role": "จอมพล",
    "category": "marshal"
  },
  {
    "id": "shion",
    "name": "ชิออน",
    "role": "จอมพล",
    "category": "marshal"
  },
  {
    "id": "dario",
    "name": "ดาริโอ",
    "role": "จอมพล",
    "category": "marshal"
  },
  {
    "id": "astra",
    "name": "แอสตรา",
    "role": "จอมพล",
    "category": "marshal"
  },
  {
    "id": "tarek",
    "name": "ทาเรก",
    "role": "จอมพล",
    "category": "marshal"
  },
  {
    "id": "mira",
    "name": "มิรา",
    "role": "จอมพล",
    "category": "marshal"
  },
  {
    "id": "silas",
    "name": "ไซลัส",
    "role": "จอมพลเรือ",
    "category": "marshal"
  },
  {
    "id": "arin",
    "name": "อาริน",
    "role": "นายกรัฐมนตรี",
    "category": "player"
  },
  {
    "id": "selene",
    "name": "เซลีน",
    "role": "นายกรัฐมนตรี",
    "category": "player"
  },
  {
    "id": "idris",
    "name": "อิดริส",
    "role": "นายกรัฐมนตรี",
    "category": "player"
  },
  {
    "id": "maeve",
    "name": "เมฟ",
    "role": "นายกรัฐมนตรี",
    "category": "player"
  },
  {
    "id": "lio",
    "name": "ลีโอ",
    "role": "นายกรัฐมนตรี",
    "category": "player"
  },
  {
    "id": "nia",
    "name": "เนีย",
    "role": "นายกรัฐมนตรี",
    "category": "player"
  },
  {
    "id": "oren",
    "name": "โอเรน",
    "role": "นายกรัฐมนตรี",
    "category": "player"
  },
  {
    "id": "leila",
    "name": "ไลลา",
    "role": "นายกรัฐมนตรี",
    "category": "player"
  },
  {
    "id": "ellis",
    "name": "เอลลิส",
    "role": "นายกรัฐมนตรี",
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
