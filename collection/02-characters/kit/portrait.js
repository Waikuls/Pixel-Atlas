(function(root){
'use strict';
const {characters,draw}=root.PixelNPC;
const sizes={dialogue:[408,186],portrait:[160,186],clear:[112,128],green:[112,128]};
const words=[
  "วันนี้เอาเหมือนเดิมไหมคะ\nลาเต้เย็นหวานน้อย\nแล้วก็เพิ่มช็อตนึงใช่ไหม",
  "ได้กลิ่นข้าวใหม่ไหมล่ะ\nลุงเพิ่งไปสีมาเมื่อเช้า\nเอาไปลองหุงสักถุงสิ",
  "วันนี้เด็ก ๆ วาดรูปชุมชนกัน\nเชื่อไหม มีร้านไอศกรีม\nอยู่ในรูปทุกคนเลย",
  "แสงช่วงนี้สวยที่สุดแล้ว\nขยับมาทางซ้ายอีกนิดครับ\nนั่นแหละ มองกล้องเลย",
  "มะม่วงหวานเจี๊ยบเลยลูก\nป้าปอกให้ชิมก่อนนะ\nชอบค่อยซื้อกลับไป",
  "รถเสร็จแล้วครับ\nเสียงที่ดังตอนผ่านลูกระนาด\nก็หายแล้ว ลองขับดูนะ",
  "รถสายแปดเพิ่งผ่านไปเหรอ\nโธ่ อุตส่าห์วิ่งมาแล้วนะ\nวันนี้มีสอบด้วยสิ",
  "ผมมาถึงหน้าตึกแล้วครับ\nถุงที่ผูกโบสีฟ้าเป็นชานม\nอีกถุงเป็นข้าวนะครับ",
  "ดอกไม้ช่อนี้มีคนฝากไว้ค่ะ\nเขาบอกว่าถ้าคุณผ่านมา\nให้ยื่นให้เลย",
  "มาได้จังหวะเลย\nน้ำซุปเพิ่งได้ที่พอดี\nเอาไข่เพิ่มเหมือนเดิมไหม",
  "จำเพลงที่ลานเมืองได้ไหม\nฉันเจอแผ่นเก่าเข้าแล้ว\nมาฟังด้วยกันสิ",
  "เช้านี้หมอกลงหนาเชียว\nพอแดดออกเท่านั้นแหละ\nเห็นฝูงโลมาเต็มอ่าวเลย",
  "เล่มที่คุณจองมีคนคืนแล้วค่ะ\nฉันเก็บไว้ให้ที่เคาน์เตอร์\nแวะรับตอนเย็นก็ได้นะ",
  "เมื่อก่อนตรงนี้เป็นลานจอดรถ\nพวกเราช่วยกันซ่อมพื้น\nเดี๋ยวนี้คนมาเล่นทุกเย็นเลย",
  "กระดุมแบบนี้หาซื้อยากนะ\nลองดูในกล่องของฉันก่อน\nน่าจะเหลืออยู่สักเม็ด",
  "ขนมปังเพิ่งออกจากเตาครับ\nลองฟังเสียงตอนหักดูสิ\nกรอบนอกนุ่มในกำลังดีเลย",
  "ลองดมใบชาดูสิคะ\nรุ่นนี้เก็บตอนหมอกลง\nหอมเหมือนดอกไม้เลย",
  "เห็นเจ้าตัวเล็กนี่ไหม\nมันชอบเดินตามฉันเข้าครัว\nนึกว่าตัวเองเป็นหมาละมั้ง",
  "น้ำผึ้งรอบนี้สีอ่อนจัง\nช่วงนี้ดอกส้มบานเต็มสวน\nลองชิมดูสักช้อนสิ",
  "เห็นรอยเล็ก ๆ ตรงนี้ไหม\nแมวผมเหยียบตอนดินยังนิ่ม\nผมเลยเก็บไว้เป็นลายเซ็น",
  "วันนี้อยากลองทรงใหม่ไหม\nถ้ายังลังเลอยู่\nลองแสกข้างดูก่อนก็ได้",
  "ผมว่าผมลืมอะไรสักอย่าง\nอ้อ กาแฟผมนี่เอง\nยังวางอยู่หน้าลิฟต์เลย",
  "เพลงต่อไปมีคนขอมาค่ะ\nเขาฝากให้ทุกคนที่ยัง\nนั่งรถกลับบ้านอยู่ตอนนี้",
  "ถ้าจะไปตลาดเย็น\nลงป้ายหลังสะพานนะครับ\nเดี๋ยวผมเรียกให้",
  "ผมเพิ่งมาประจำที่นี่ครับ\nตอนเช้ามองออกไปจากค่าย\nเห็นหมอกเต็มหุบเขาเลย",
  "ได้ยินเสียงฉันไหมคะ\nที่นี่ฝนตกทั้งคืน\nเพิ่งซาเมื่อเช้านี้เอง",
  "สะพานซ่อมเสร็จแล้วครับ\nเด็ก ๆ จะได้เดินไปโรงเรียน\nไม่ต้องนั่งเรืออ้อมแล้ว",
  "หิมะตกตั้งแต่เมื่อคืน\nโชคดีที่แม่ส่งผ้าพันคอมา\nอุ่นกว่าที่คิดเยอะเลย",
  "ของจากในเมืองมาถึงแล้ว\nนอกจากข้าวกับน้ำดื่ม\nยังมีจดหมายถึงคุณด้วย",
  "วันนี้คนไข้คนสุดท้าย\nได้กลับบ้านแล้วค่ะ\nญาติเขามารอแต่เช้าเลย",
  "ลูกหมาตัวนี้ตามผมมา\nตั้งแต่หน้าค่าย\nตอนนี้หลับทับเป้ผมอยู่",
  "เห็นไฟที่หน้าต่างไหมคะ\nเมื่อวานยังมืดทั้งตึกอยู่เลย\nคนเริ่มกลับบ้านกันแล้ว",
  "ผมยังจำวันแรกที่มาที่นี่ได้\nตอนนั้นมีแค่ธงผืนเดียว\nดูสิ วันนี้เรามากันกี่คนแล้ว",
  "พักให้เต็มที่เถอะค่ะ\nคนที่มารับช่วงต่อ\nรออยู่ที่ลานแล้ว",
  "ยังมีที่ว่างอีกเยอะเลย\nถ้าไม่เชื่อผม ลองเปิดดู\nสมุดเล่มสีน้ำเงินนั่นสิ",
  "บนแผนที่ตรงนี้ยังว่างอยู่\nถ้าคุณเป็นคนตั้งเมืองแรก\nจะตั้งชื่อว่าอะไรคะ",
  "เมื่อวานผมยืนอยู่ที่นี่\nยังมองเห็นสุดเขตเราเลย\nวันนี้ต้องยืมกล้องคุณแล้ว",
  "ฉันสัญญากับคนที่นี่ไว้\nว่าหน้าหนาวปีนี้\nทุกคนจะได้อยู่บ้านตัวเอง",
  "ธงบนหอเปลี่ยนไปแล้ว\nแต่ชื่อเมืองยังเหมือนเดิม\nให้คนที่นี่เป็นคนเลือกเถอะ",
  "คืนนี้ฉันจะไปรับพวกเขา\nที่สถานีด้วยตัวเอง\nคุณไปด้วยกันไหม",
  "เห็นแสงที่ปลายแหลมไหม\nพอเห็นไฟดวงนั้นทีไร\nผมรู้ว่ากลับถึงบ้านแล้ว",
  "ก่อนเริ่มประชุมวันนี้\nผมอยากฟังเสียงจากทุกเมือง\nใครจะเริ่มก่อนครับ",
  "ฉันขอเดินไปเองค่ะ\nระหว่างทางจะได้แวะคุย\nกับคนที่ตลาดเช้าด้วย",
  "ในสมุดเล่มนี้มีชื่อทุกคน\nที่เขียนจดหมายถึงผม\nวันนี้เราตอบถึงไหนแล้ว",
  "ขอเวลาอีกห้านาทีค่ะ\nคนที่นั่งแถวหลังสุด\nยังไม่ได้พูดเลยสักคำ",
  "เมื่อก่อนผมข้ามแม่น้ำสายนี้\nด้วยเรือเที่ยวแรกทุกเช้า\nวันนี้เราได้เดินข้ามแล้ว",
  "พร้อมแล้วค่ะ เปิดไมค์เลย\nขอเริ่มจากคำถามที่ทุกคน\nส่งเข้ามาเมื่อคืนก่อนนะคะ",
  "อากาศข้างนอกหนาวมาก\nเปิดโถงใหญ่ให้คนเข้ามานั่ง\nแล้วเอาชาร้อนไปด้วยนะ",
  "ได้ยินเสียงหวูดเรือไหมคะ\nท่าเรือเปิดแล้ววันนี้\nฉันอยากไปต้อนรับพวกเขา",
  "เห็นเส้นสีฟ้าเส้นนี้ไหมครับ\nถ้ารถไฟสายนี้เปิดเมื่อไหร่\nเราจะไปถึงกันในครึ่งชั่วโมง"
];
const textLayer=document.createElement('canvas'),pen=textLayer.getContext('2d',{willReadFrequently:true});
let memo='';
const split=new Intl.Segmenter('th',{granularity:'word'});
const chars=new Intl.Segmenter('th',{granularity:'grapheme'});
function typeset(text,x,y,w,h,size,center=false){
 const font=px=>'bold '+px+'px Thonburi, "Leelawadee UI", "Noto Sans Thai", sans-serif';
 let lines=[];
 do{
  pen.font=font(size);lines=[];
  for(const par of text.split('\n')){
   let row='';
   const put=s=>{
    if(row&&pen.measureText(row+s).width>w){lines.push(row.trimEnd());row=''}
    row+=row?s:s.trimStart();
   };
   for(const tok of split.segment(par)){
    if(pen.measureText(tok.segment).width>w)for(const ch of chars.segment(tok.segment))put(ch.segment);else put(tok.segment);
   }
   lines.push(row);
  }
  if(lines.length*Math.ceil(size*1.64)<=h||size<=15)break;
  size--;
 }while(true);
 const lh=Math.ceil(size*1.64);
 pen.textBaseline='middle';pen.textAlign=center?'center':'left';
 const pos=center?y+h/2:y+lh/2;
 const rows=center?1:Math.max(1,Math.floor(h/lh));
 for(let i=0;i<Math.min(rows,lines.length);i++){
  const s=(center?text:lines[i])+(i===rows-1&&lines.length>rows&&!center?'…':'');
  pen.fillStyle='#fffbe9';pen.fillText(s,x,pos+lh*i+2,w);
  pen.fillStyle=center?'#1f5559':'#39293a';pen.fillText(s,x,pos+lh*i,w);
 }
}
function render(canvas,media,id,face,mouth,mode='portrait',name=characters[id].name,text=words[id],scale=4){
 const [w,h]=sizes[mode],offset=mode==='dialogue'?248:0;
 if(canvas.width!==w*scale||canvas.height!==h*scale){canvas.width=w*scale;canvas.height=h*scale}
 const c=canvas.getContext('2d');
 c.setTransform(scale,0,0,scale,0,0);c.imageSmoothingEnabled=false;
 c.clearRect(0,0,w,h);
 if(mode==='green'){c.fillStyle='#00ff00';c.fillRect(0,0,w,h)}
 if(mode==='clear'||mode==='green'){draw(c,media.sheets[id],face,mouth);return}
 if(offset)c.drawImage(media.box,0,0);
 c.drawImage(media.frames[id],offset,0);
 draw(c,media.sheets[id],face,mouth,offset+24,18);
 const key=[mode,id,name,text].join('|');
 if(memo!==key){
  memo=key;textLayer.width=w*2;textLayer.height=h*2;
  typeset(name,(offset+80)*2,307,198,52,30,true);
  if(offset){typeset(characters[id].role,75,32,300,44,24);typeset(text,43,99,415,212,28)}
  // The lettering uses a half-size pixel grid to retain Thai tone marks.
  const pixels=pen.getImageData(0,0,w*2,h*2),data=pixels.data;
  for(let i=3;i<data.length;i+=4)data[i]=data[i]>=109?255:0;
  pen.putImageData(pixels,0,0);
 }
 c.drawImage(textLayer,0,0,w,h);
}
const load=source=>new Promise((ok,fail)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>fail(Error(source.slice(0,80)));im.src=source});
async function preload(path=n=>n){
 const assets=await Promise.all([...characters.map(c=>'sheets/'+c.id+'.png'),...characters.map(c=>'frames/'+c.id+'.png'),'frames/dialogue.png'].map(f=>load(path(f))));
 return {sheets:assets.slice(0,characters.length),frames:assets.slice(characters.length,-1),box:assets.at(-1)};
}
root.PixelPortrait={render,preload,words,sizes};
})(globalThis);
