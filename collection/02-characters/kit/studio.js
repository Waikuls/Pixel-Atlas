'use strict';
const asset=name=>name;
const {characters,draw,analyze,mouthAt,faceAt}=PixelNPC;
const {preload,render,sizes,words}=PixelPortrait;
const names=characters.map(c=>c.name),lines=words.slice();
const stage=document.querySelector('.stage'),canvas=el('actor');
let media,id=0,mode='dialogue',mood='auto',audio=null,cue=null,source=null,buffer=null;
let playing=true,baseline=performance.now()*.001,position=0,repeat=true,record=null,loading=false,last='',scrubbing=false,rerun=false;
const fmt=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const clock=()=>buffer?audio.currentTime:performance.now()*.001;
const duration=()=>buffer?buffer.duration:10;
const time=()=>Math.min(duration(),position+(playing?clock()-baseline:0));
const support=window.MediaRecorder&&canvas.captureStream;
const msg=s=>el('hint').textContent=s;
function update(){
 el('play').innerHTML='<svg viewBox="0 0 16 16"><path d="'+(playing?'M2 1h4v14H2zM10 1h4v14h-4z':'M3 1h2v2h3v2h3v2h3v2h-3v2H8v2H5v2H3z')+'"/></svg>';
 el('play').setAttribute('aria-label',playing?'พักการเล่น':'เล่น');
 el('loop').setAttribute('aria-pressed',String(repeat));
 el('record').disabled=!buffer||!support||loading;
 el('record').querySelector('span').textContent=record?'หยุดและบันทึก':'บันทึกวิดีโอพร้อมเสียง';
 el('remove').hidden=!buffer;
 for(const x of document.querySelectorAll('button:not(#record),input,textarea'))x.disabled=!!record||loading;
 for(const b of document.querySelectorAll('[data-bg],[data-mood],#cast button'))b.setAttribute('aria-pressed',String(b.classList.contains('on')));
}
function fit(){
 const [w,h]=sizes[mode],space=mode==='dialogue'?14:8;
 const sc=Math.min((stage.clientWidth-2*space)/w,(stage.clientHeight-2*space)/h);
 canvas.style.width=Math.floor(w*sc)+'px';canvas.style.height=Math.floor(h*sc)+'px';
}
function frame(force=false){
 if(!media)return;
 const t=time(),face=faceAt(t,id,mood),mouth=playing||scrubbing?(cue?cue.at(t):mouthAt(t)):0;
 const k=id+'/'+mode+'/'+face+'/'+mouth;
 if(k!==last||force){render(canvas,media,id,face,mouth,mode,names[id],lines[id]);last=k}
}
const recent=[0,8,16],byCategory={civilian:0,soldier:24,marshal:40,player:41};
function choose(i){
 const group=Math.floor(i/8);
 const category=characters[i].category;byCategory[category]=i;
 el("groups").hidden=category!=="civilian";
 if(category==="civilian")recent[group]=i;
 el("cast").classList.toggle("nine",category==="marshal"||category==="player");
 el("nameLabel").textContent=category==="player"?"ชื่อผู้เล่น":"ชื่อในกรอบ";
 el("castLabel").textContent=category==="player"?"เลือกตัวผู้เล่น":"เลือกตัวละคร";
 for(const b of el("categories").children)b.setAttribute("aria-pressed",b.dataset.category===category);
 [...el("groups").children].forEach((button,k)=>button.setAttribute("aria-pressed",k===group));
 id=i;
 el('display').value=names[id];el('lines').value=lines[id];
 const dl=el('download');dl.download=characters[id].id+'-sprites.png';dl.href=media.sheets[id].src;
 [...el('cast').children].forEach((b,j)=>{b.hidden=characters[j].category!==category||(category==="civilian"&&Math.floor(j/8)!==group);b.classList.toggle('on',j===id)});update();frame(true);
}
function wave(){
 const ctx=el('wave').getContext('2d');
 const t=time(),end=duration(),pct=Math.max(0,Math.min(1,t/end));
 el('seek').value=Math.round(pct*10000);
 el('time').textContent=fmt(t)+' / '+fmt(end);
 const w=el('wave').width,h=el('wave').height;
 ctx.clearRect(0,0,w,h);
 const n=Math.max(20,Math.round(el('wave').clientWidth/5));
 for(let i=0;i<n;i++){
  let a=0;
  if(cue){
    const m=cue.energy.length/n;
    for(let j=Math.floor(i*m);j<(i+1)*m;j++)a=Math.max(a,cue.energy[j]||0);
  }else a=[.04,.45,.7,.56,1,.21][mouthAt(i/n*10)]*(.82+.16*Math.cos(i*3));
  ctx.fillStyle=i/n<pct?'#94e7ca':'#4d7189';
  const height=Math.floor(4+55*a);
  ctx.fillRect(Math.round(i*w/n),Math.floor((h-height)/2),Math.floor(w/n*.63),height);
 }
 ctx.fillStyle='#ffd27a';ctx.fillRect(Math.round(pct*w),0,3,h);
}
function silence(){
 if(source){source.onended=null;try{source.stop()}catch{}source.disconnect();source=null}
}
function pause(){
 position=time();playing=false;silence();update();frame();
}
function play(from=position){
 silence();if(from>=duration())from=0;
 position=from;playing=true;
 if(buffer){
  audio.resume().catch(()=>msg('กดเล่นอีกครั้งเพื่อเปิดเสียง'));
  source=audio.createBufferSource();source.buffer=buffer;source.connect(audio.destination);
  if(record)source.connect(record.destination);
  baseline=clock();source.onended=finished;source.start(0,from);
 }else baseline=clock();
 frame(true);update();
}
function finished(){
 silence();
 if(record){playing=false;position=0;frame(true);finishVideo();return}
 if(repeat)play(0);
 else{playing=false;position=0;update();frame()}
}
function tick(){
 requestAnimationFrame(tick);
 if(!media)return;
 if(playing&&!buffer&&time()>=duration())finished();
 frame(!!record);wave();
}
async function useFile(file){
 if(!file||record||loading)return;
 const wasPlaying=playing;pause();loading=true;update();msg('กำลังวิเคราะห์เสียงในเครื่อง…');
 try{
  if(!audio)audio=new (window.AudioContext||window.webkitAudioContext)();
  await audio.resume();
  const decoded=await audio.decodeAudioData(await file.arrayBuffer());
  if(!decoded.length)throw Error();
  const cues=analyze(decoded);
  buffer=decoded;cue=cues;position=0;repeat=false;
  el('filename').textContent=file.name;el('format').textContent=fmt(decoded.duration)+' · เลือกไฟล์ใหม่';
  msg(support?'กดบันทึกเพื่อเล่นและเก็บคลิปตั้งแต่ต้น':'เบราว์เซอร์นี้แสดงตัวอย่างได้ แต่บันทึกวิดีโอไม่ได้');
  play();
 }catch(e){
  msg('เปิดไฟล์ไม่ได้ ลองใช้ไฟล์เสียง MP3 หรือ WAV');if(wasPlaying)play();
 }finally{loading=false;el('file').value='';update()}
}
function resetAudio(){
 pause();buffer=cue=null;position=0;repeat=true;
 el('filename').textContent='เลือกหรือลากไฟล์เสียงมาวาง';el('format').textContent='MP3 · WAV · M4A';
 msg('ตัวอย่างไม่มีเสียง • ใส่เสียง AI เพื่อขยับปากตามเสียง');play();
}
function finishVideo(){
 const run=record;
 if(!run||run.ending)return;
 run.ending=true;pause();
 setTimeout(()=>{if(run.rec.state!=='inactive')run.rec.stop()},100);
}
function video(){
 if(record){finishVideo();return}
 if(!buffer||!support)return;
 pause();position=0;
 let stream,output;
 try{
  const web=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];
  const mp4=['video/mp4;codecs=avc1.42E028,mp4a.40.2','video/mp4'];
  const mime=(mode==='clear'?web.concat(mp4):mp4.concat(web)).find(t=>MediaRecorder.isTypeSupported(t));
  if(!mime)throw Error();
  output=audio.createMediaStreamDestination();
  stream=canvas.captureStream(30);stream.addTrack(output.stream.getAudioTracks()[0]);
  const r=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:5000000});
  record={rec:r,destination:output,ending:false};
  const parts=[];let failed=false;
  r.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
  r.onerror=()=>{failed=true;finishVideo()};
  r.onstop=()=>{
   stream.getTracks().forEach(t=>t.stop());record=null;
   if(failed||!parts.length){msg('บันทึกไม่ได้ ลองเปิดใน Chrome');update();return}
   const a=document.createElement('a');a.download=characters[id].id+'-'+mode+(mime.startsWith('video/mp4')?'.mp4':'.webm');
   a.href=URL.createObjectURL(new Blob(parts,{type:r.mimeType||mime}));a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),60000);msg('บันทึกคลิปพร้อมเสียงแล้ว');update();
  };
  r.start(500);play(0);
  msg('กำลังบันทึก · เปิดหน้านี้ค้างไว้จนเสียงจบ');
 }catch{
  if(stream)stream.getTracks().forEach(t=>t.stop());record=null;update();msg('บันทึกไม่ได้ ลองเปิดใน Chrome');
 }
}
function boot(){
 for(const b of el("categories").children)b.onclick=()=>choose(byCategory[b.dataset.category]);
 [...el("groups").children].forEach((button,k)=>button.onclick=()=>choose(recent[k]));
 characters.forEach((ch,i)=>{
  const b=document.createElement('button'),pic=document.createElement('canvas');pic.width=92;pic.height=108;
  const ctx=pic.getContext('2d');draw(ctx,media.sheets[i],0,0,-10,0,1);
  const info=document.createElement('div');info.innerHTML=ch.name+'<small>'+ch.role+'</small>';
  b.title=ch.role+" · "+ch.name;b.setAttribute("aria-label",b.title);b.append(pic,info);b.onclick=()=>choose(i);el('cast').append(b);
 });
 for(const key of ['bg','mood']){
  const buttons=[...document.querySelectorAll('[data-'+key+']')];
  buttons.forEach(b=>b.onclick=()=>{
   buttons.forEach(x=>x.classList.toggle('on',x===b));
   if(key==='bg'){
    mode=b.dataset.bg;stage.className='stage '+(mode==='dialogue'?'':'single ')+mode;
    msg(mode==='clear'?'วิดีโอบางเบราว์เซอร์อาจแสดงพื้นใสเป็นสีดำ':buffer?'กดบันทึกเพื่อเล่นและเก็บคลิปตั้งแต่ต้น':'ตัวอย่างไม่มีเสียง • ใส่เสียง AI เพื่อขยับปากตามเสียง');
    fit();
   }else mood=b.dataset.mood;
   update();frame(true);
  });
 }
 el('display').oninput=()=>{names[id]=el('display').value;frame(true)};
 el('lines').oninput=()=>{lines[id]=el('lines').value;frame(true)};
 el('loop').onclick=()=>{repeat=!repeat;update()};
 el('play').onclick=()=>playing?pause():play();
 el('record').onclick=video;
 el('seek').oninput=()=>{
   if(!scrubbing){rerun=playing;pause();scrubbing=true}
   position=el('seek').valueAsNumber*duration()/10000;frame();
 };
 el('seek').onchange=()=>{scrubbing=false;if(rerun)play();else frame()};
 el('pick').onclick=()=>el('file').click();
 el('file').onchange=()=>useFile(el('file').files[0]);
 el('remove').onclick=resetAudio;
 el('still').onclick=()=>{
  const a=document.createElement('a');a.download=characters[id].id+'-'+mode+'.png';
  try{a.href=canvas.toDataURL('image/png');a.click()}
  catch{msg('เปิดไฟล์ pixel-atlas-town.html แบบรวมไฟล์เพื่อบันทึกภาพ')}
 };
 document.addEventListener('dragover',e=>{e.preventDefault();el('pick').classList.add('drag')});
 document.addEventListener('dragleave',e=>{el('pick').classList.remove('drag')});
 document.addEventListener('drop',e=>{e.preventDefault();el('pick').classList.remove('drag');useFile(e.dataTransfer.files[0])});
 new ResizeObserver(fit).observe(stage);fit();choose(byCategory.player);resetAudio();tick();
}
preload(asset).then(result=>{media=result;boot()}).catch(()=>msg('เปิดภาพไม่สำเร็จ ลองแตก ZIP ก่อนเปิด index.html'));
