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
 el('play').setAttribute('aria-label',playing?'Pause':'Play');
 el('loop').setAttribute('aria-pressed',String(repeat));
 el('record').disabled=!buffer||!support||loading;
 el('record').querySelector('span').textContent=record?'Stop and save':'Record video with audio';
 el('remove').hidden=!buffer;
 for(const x of el('studio').querySelectorAll('button:not(#record),input,textarea'))x.disabled=!!record||loading;
 for(const b of document.querySelectorAll('[data-bg],[data-mood]'))b.setAttribute('aria-pressed',String(b.classList.contains('on')));
}
function fit(){
 const [w,h]=sizes[mode],space=mode==='dialogue'?14:8;
 if(!stage.clientWidth)return;
 const sc=Math.min((stage.clientWidth-2*space)/w,(stage.clientHeight-2*space)/h);
 canvas.style.width=Math.floor(w*sc)+'px';canvas.style.height=Math.floor(h*sc)+'px';
}
function frame(force=false){
 if(!media||el("studio").hidden)return;
 const t=time(),face=faceAt(t,id,mood),mouth=playing||scrubbing?(cue?cue.at(t):mouthAt(t)):0;
 const k=Math.floor(t*20)+'/'+id+'/'+mode+'/'+face+'/'+mouth;
 if(k!==last||force){render(canvas,media,id,face,mouth,mode,names[id],lines[id],4,t,t);last=k}
}
const scene=id=>media.scenes[id];
const backgrounds=[],borders=[];
function thumbnail(canvas,i){
 canvas.width=138;canvas.height=135;
 canvas.getContext('2d').drawImage(backgrounds[i],11,11,138,135,0,0,138,135);
}
function setScene(i,j){
 if(!(characters[i]?.rank>=4&&characters[i].rank===characters[j]?.rank))return;
 const frame=document.createElement('canvas');frame.width=160;frame.height=186;
 const c=frame.getContext('2d');c.drawImage(backgrounds[j],11,11,138,135,11,11,138,135);c.drawImage(borders[i],0,0);
 media.frames[i]=frame;media.scenes[i]=j;
}
function drawCard(target,i,t,intro=Infinity,scale=2){
 const face=t===0?0:faceAt(t,Math.floor(i/6)+32);
 render(target,media,i,face,0,'portrait',names[i],'',scale,t,intro)
}
function download(i,type){
 const a=document.createElement('a');
 let file=characters[i].id;
 if(type==='sheet')a.href=media.sheets[i].src;
 else{
   const card=document.createElement('canvas');
   drawCard(card,i,0,Infinity,4);a.href=card.toDataURL();
   if(scene(i)!==i)file+='-bg-'+characters[scene(i)].character;
 }
 a.download=file+'-'+type+'.png';a.click();
}
let pageTop=0;
function edit(i){
 id=i;
 const ch=characters[id];pageTop=window.scrollY;
 el('collection').hidden=true;el('studio').hidden=false;
 el('nameLabel').textContent=ch.category==='player'?'Player name':'Display name';
 el('display').value=names[id];el('lines').value=lines[id];
 el('rarity').textContent=ch.rarity.toUpperCase();
 el('rarity').style.color=['#ccc','#79e6ae','#6fc6ff','#ce9cff','#ffcd62','#ff808c'][ch.rank];
 el('skinName').textContent=ch.rank?ch.title:'Original outfit';
 el('baseName').textContent=ch.name+' · '+ch.role+(scene(id)===id?'':' · Background by '+characters[scene(id)].name);
 const dl=el('download');dl.download=ch.id+'-sprites.png';dl.href=media.sheets[id].src;
 if(buffer){pause();position=0;frame(true);wave()}else play(0);
 el('back').focus();window.scrollTo(0,0);fit();update();frame(true);
}
el('back').onclick=()=>{
 if(record||loading)return;
 pause();el('studio').hidden=true;el('collection').hidden=false;
 Skins.repaint();el('skin-edit').focus({preventScroll:true});window.scrollTo(0,pageTop);
};
async function init(){
 media=await preload(asset);
 media.scenes=characters.map(s=>s.index);
 await Promise.all(characters.filter(s=>s.rank>=4).map(async s=>{
  const img=d=>PixelPortrait.load(asset(d+'/'+s.id+'.png'));
  [backgrounds[s.index],borders[s.index]]=await Promise.all([img('scenes'),img('borders')])
 }));
 globalThis.Skins={list:characters,draw:drawCard,download,edit,scene,setScene,thumbnail};
 boot();el('status').hidden=true;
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
  audio.resume().catch(()=>msg('Press Play again to enable sound.'));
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
 if(!media||el("studio").hidden)return;
 if(playing&&!buffer&&time()>=duration())finished();
 frame(!!record);wave();
}
async function useFile(file){
 if(!file||record||loading)return;
 const wasPlaying=playing;pause();loading=true;update();msg('Analyzing audio locally…');
 try{
  if(!audio)audio=new (window.AudioContext||window.webkitAudioContext)();
  await audio.resume();
  const decoded=await audio.decodeAudioData(await file.arrayBuffer());
  if(!decoded.length)throw Error();
  const cues=analyze(decoded);
  buffer=decoded;cue=cues;position=0;repeat=false;
  el('filename').textContent=file.name;el('format').textContent=fmt(decoded.duration)+' · Choose another file';
  msg(support?'Press Record to capture the clip from the start.':'This browser supports previews only. Recording is unavailable.');
  play();
 }catch(e){
  msg('Could not open the file. Try an MP3 or WAV.');if(wasPlaying)play();
 }finally{loading=false;el('file').value='';update()}
}
function resetAudio(){
 pause();buffer=cue=null;position=0;repeat=true;
 el('filename').textContent='Choose or drop an audio file';el('format').textContent='MP3 · WAV · M4A';
 msg('Silent preview. Add a voice clip to sync lip movement.');play();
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
   if(failed||!parts.length){msg('Recording failed. Try Chrome.');update();return}
   const a=document.createElement('a');a.download=characters[id].id+'-'+mode+(mime.startsWith('video/mp4')?'.mp4':'.webm');
   a.href=URL.createObjectURL(new Blob(parts,{type:r.mimeType||mime}));a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),60000);msg('Video saved with audio.');update();
  };
  r.start(500);play(0);
  msg('Recording. Keep this page open until the audio ends.');
 }catch{
  if(stream)stream.getTracks().forEach(t=>t.stop());record=null;update();msg('Recording failed. Try Chrome.');
 }
}
function boot(){
 for(const key of ['bg','mood']){
  const buttons=[...document.querySelectorAll('[data-'+key+']')];
  buttons.forEach(b=>b.onclick=()=>{
   buttons.forEach(x=>x.classList.toggle('on',x===b));
   if(key==='bg'){
    mode=b.dataset.bg;stage.className='stage '+(mode==='dialogue'?'':'single ')+mode;
    msg(mode==='clear'?'Some browsers show transparent video backgrounds in black.':buffer?'Press Record to capture the clip from the start.':'Silent preview. Add a voice clip to sync lip movement.');
    fit();
   }else mood=b.dataset.mood;
   update();frame(true);
  });
 }
 el('display').oninput=()=>{for(let k=id-id%6;k<id-id%6+6;k++)names[k]=el('display').value;frame(true)};
 el('lines').oninput=()=>{for(let k=id-id%6;k<id-id%6+6;k++)lines[k]=el('lines').value;frame(true)};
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
  catch{msg('Open the standalone pixel-atlas-skins.html file to save images.')}
 };
 document.addEventListener('dragover',e=>{e.preventDefault();if(el('studio').hidden)return;el('pick').classList.add('drag')});
 document.addEventListener('dragleave',e=>{el('pick').classList.remove('drag')});
 document.addEventListener('drop',e=>{e.preventDefault();if(el('studio').hidden)return;el('pick').classList.remove('drag');useFile(e.dataTransfer.files[0])});
 new ResizeObserver(fit).observe(stage);fit();startGallery();tick();
}
init().catch(e=>{console.error(e);el('status').textContent='Images failed to load. Open pixel-atlas-skins.html in the downloaded folder.'});
