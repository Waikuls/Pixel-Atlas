(function(root){
'use strict';
const {characters,draw}=root.PixelNPC;
const sizes={dialogue:[408,186],portrait:[160,186],clear:[112,128],green:[112,128]};
const words=["I remember my first day.\nJust one flag stood here.\nLook how many of us there are now!","I remember my first day.\nJust one flag stood here.\nLook how many of us there are now!","I remember my first day.\nJust one flag stood here.\nLook how many of us there are now!","I remember my first day.\nJust one flag stood here.\nLook how many of us there are now!","I remember my first day.\nJust one flag stood here.\nLook how many of us there are now!","I remember my first day.\nJust one flag stood here.\nLook how many of us there are now!","Get some rest.\nThe next shift\nis waiting in the square.","Get some rest.\nThe next shift\nis waiting in the square.","Get some rest.\nThe next shift\nis waiting in the square.","Get some rest.\nThe next shift\nis waiting in the square.","Get some rest.\nThe next shift\nis waiting in the square.","Get some rest.\nThe next shift\nis waiting in the square.","There’s plenty of room.\nDon’t believe me? Take a look\nin that blue book.","There’s plenty of room.\nDon’t believe me? Take a look\nin that blue book.","There’s plenty of room.\nDon’t believe me? Take a look\nin that blue book.","There’s plenty of room.\nDon’t believe me? Take a look\nin that blue book.","There’s plenty of room.\nDon’t believe me? Take a look\nin that blue book.","There’s plenty of room.\nDon’t believe me? Take a look\nin that blue book.","This spot is still blank.\nIf you founded the first city,\nwhat would you name it?","This spot is still blank.\nIf you founded the first city,\nwhat would you name it?","This spot is still blank.\nIf you founded the first city,\nwhat would you name it?","This spot is still blank.\nIf you founded the first city,\nwhat would you name it?","This spot is still blank.\nIf you founded the first city,\nwhat would you name it?","This spot is still blank.\nIf you founded the first city,\nwhat would you name it?","Yesterday, from here,\nI could see our entire border.\nToday I need binoculars!","Yesterday, from here,\nI could see our entire border.\nToday I need binoculars!","Yesterday, from here,\nI could see our entire border.\nToday I need binoculars!","Yesterday, from here,\nI could see our entire border.\nToday I need binoculars!","Yesterday, from here,\nI could see our entire border.\nToday I need binoculars!","Yesterday, from here,\nI could see our entire border.\nToday I need binoculars!","I gave my word\nthat this winter\neveryone would be home.","I gave my word\nthat this winter\neveryone would be home.","I gave my word\nthat this winter\neveryone would be home.","I gave my word\nthat this winter\neveryone would be home.","I gave my word\nthat this winter\neveryone would be home.","I gave my word\nthat this winter\neveryone would be home.","The tower has a new flag.\nThe city still has its name.\nLet the people decide.","The tower has a new flag.\nThe city still has its name.\nLet the people decide.","The tower has a new flag.\nThe city still has its name.\nLet the people decide.","The tower has a new flag.\nThe city still has its name.\nLet the people decide.","The tower has a new flag.\nThe city still has its name.\nLet the people decide.","The tower has a new flag.\nThe city still has its name.\nLet the people decide.","I’ll meet them tonight\nat the station myself.\nWill you come along?","I’ll meet them tonight\nat the station myself.\nWill you come along?","I’ll meet them tonight\nat the station myself.\nWill you come along?","I’ll meet them tonight\nat the station myself.\nWill you come along?","I’ll meet them tonight\nat the station myself.\nWill you come along?","I’ll meet them tonight\nat the station myself.\nWill you come along?","See the light on the cape?\nWhenever I see it,\nI know I’m home.","See the light on the cape?\nWhenever I see it,\nI know I’m home.","See the light on the cape?\nWhenever I see it,\nI know I’m home.","See the light on the cape?\nWhenever I see it,\nI know I’m home.","See the light on the cape?\nWhenever I see it,\nI know I’m home.","See the light on the cape?\nWhenever I see it,\nI know I’m home.","Before we begin,\nlet’s hear from every city.\nWho wants to go first?","Before we begin,\nlet’s hear from every city.\nWho wants to go first?","Before we begin,\nlet’s hear from every city.\nWho wants to go first?","Before we begin,\nlet’s hear from every city.\nWho wants to go first?","Before we begin,\nlet’s hear from every city.\nWho wants to go first?","Before we begin,\nlet’s hear from every city.\nWho wants to go first?","I’ll walk today.\nThat way I can chat\nwith people at the market.","I’ll walk today.\nThat way I can chat\nwith people at the market.","I’ll walk today.\nThat way I can chat\nwith people at the market.","I’ll walk today.\nThat way I can chat\nwith people at the market.","I’ll walk today.\nThat way I can chat\nwith people at the market.","I’ll walk today.\nThat way I can chat\nwith people at the market.","This book lists everyone\nwho wrote to me.\nHow many have we answered?","This book lists everyone\nwho wrote to me.\nHow many have we answered?","This book lists everyone\nwho wrote to me.\nHow many have we answered?","This book lists everyone\nwho wrote to me.\nHow many have we answered?","This book lists everyone\nwho wrote to me.\nHow many have we answered?","This book lists everyone\nwho wrote to me.\nHow many have we answered?","Five more minutes, please.\nThe people in the back\nhaven’t had a chance to speak.","Five more minutes, please.\nThe people in the back\nhaven’t had a chance to speak.","Five more minutes, please.\nThe people in the back\nhaven’t had a chance to speak.","Five more minutes, please.\nThe people in the back\nhaven’t had a chance to speak.","Five more minutes, please.\nThe people in the back\nhaven’t had a chance to speak.","Five more minutes, please.\nThe people in the back\nhaven’t had a chance to speak.","I used to cross this river\non the first ferry every day.\nToday we walk across.","I used to cross this river\non the first ferry every day.\nToday we walk across.","I used to cross this river\non the first ferry every day.\nToday we walk across.","I used to cross this river\non the first ferry every day.\nToday we walk across.","I used to cross this river\non the first ferry every day.\nToday we walk across.","I used to cross this river\non the first ferry every day.\nToday we walk across.","Ready. Mic on, please.\nLet’s start with the questions\nyou sent in last night.","Ready. Mic on, please.\nLet’s start with the questions\nyou sent in last night.","Ready. Mic on, please.\nLet’s start with the questions\nyou sent in last night.","Ready. Mic on, please.\nLet’s start with the questions\nyou sent in last night.","Ready. Mic on, please.\nLet’s start with the questions\nyou sent in last night.","Ready. Mic on, please.\nLet’s start with the questions\nyou sent in last night.","It’s freezing outside.\nOpen the hall for everyone.\nBring some hot tea, too.","It’s freezing outside.\nOpen the hall for everyone.\nBring some hot tea, too.","It’s freezing outside.\nOpen the hall for everyone.\nBring some hot tea, too.","It’s freezing outside.\nOpen the hall for everyone.\nBring some hot tea, too.","It’s freezing outside.\nOpen the hall for everyone.\nBring some hot tea, too.","It’s freezing outside.\nOpen the hall for everyone.\nBring some hot tea, too.","Hear that ship’s horn?\nThe port reopened today.\nI want to welcome them back.","Hear that ship’s horn?\nThe port reopened today.\nI want to welcome them back.","Hear that ship’s horn?\nThe port reopened today.\nI want to welcome them back.","Hear that ship’s horn?\nThe port reopened today.\nI want to welcome them back.","Hear that ship’s horn?\nThe port reopened today.\nI want to welcome them back.","Hear that ship’s horn?\nThe port reopened today.\nI want to welcome them back.","See that blue line?\nWhen the railway opens,\nwe’ll be half an hour apart.","See that blue line?\nWhen the railway opens,\nwe’ll be half an hour apart.","See that blue line?\nWhen the railway opens,\nwe’ll be half an hour apart.","See that blue line?\nWhen the railway opens,\nwe’ll be half an hour apart.","See that blue line?\nWhen the railway opens,\nwe’ll be half an hour apart.","See that blue line?\nWhen the railway opens,\nwe’ll be half an hour apart."];
const textLayer=document.createElement('canvas'),pen=textLayer.getContext('2d',{willReadFrequently:true});
const labels=new Map();
const split=new Intl.Segmenter('en',{granularity:'word'});
const chars=new Intl.Segmenter('en',{granularity:'grapheme'});
function typeset(text,x,y,w,h,size,center=false){
 const font=px=>'bold '+px+'px Arial, sans-serif';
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
function render(canvas,media,id,face,mouth,mode='portrait',name=characters[id].name,text=words[id],scale=4,t=0,intro=Infinity){
 const [w,h]=sizes[mode],offset=mode==='dialogue'?248:0;
 if(canvas.width!==w*scale||canvas.height!==h*scale){canvas.width=w*scale;canvas.height=h*scale}
 const c=canvas.getContext('2d');
 c.setTransform(scale,0,0,scale,0,0);c.imageSmoothingEnabled=false;
 c.clearRect(0,0,w,h);
 if(mode==='green'){c.fillStyle='#00ff00';c.fillRect(0,0,w,h)}
 if(mode==='clear'||mode==='green'){draw(c,media.sheets[id],face,mouth);return}
 if(offset)c.drawImage(media.box,0,0);
 c.drawImage(media.frames[id],offset,0);
 const fx=characters[media.scenes?.[id]??id];
 c.save();c.translate(offset,0);
 SkinFX.back(c,fx,t,intro);
 draw(c,media.sheets[id],face,mouth,24,18);
 SkinFX.front(c,fx,t,intro);
 c.restore();
 const key=JSON.stringify([mode,id,name,text]);
 if(!labels.has(key)){
  textLayer.width=w*2;textLayer.height=h*2;
  typeset(name,(offset+80)*2,307,198,52,30,true);
  if(offset){typeset(characters[id].role,75,32,300,44,24);typeset(text,43,99,415,212,28)}
  // The lettering uses a half-size pixel grid for crisp text.
  const pixels=pen.getImageData(0,0,w*2,h*2),data=pixels.data;
  for(let i=3;i<data.length;i+=4)data[i]=data[i]>=109?255:0;
  pen.putImageData(pixels,0,0);
  if(labels.size>=64)labels.delete(labels.keys().next().value);
  const copy=document.createElement('canvas');copy.width=w*2;copy.height=h*2;
  copy.getContext('2d').drawImage(textLayer,0,0);labels.set(key,copy);
 }
 c.drawImage(labels.get(key),0,0,w,h);
}
const load=source=>new Promise((ok,fail)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>fail(Error(source.slice(0,80)));im.src=source});
async function preload(path=n=>n){
 const assets=await Promise.all([...characters.map(c=>'sheets/'+c.id+'.png'),...characters.map(c=>'frames/'+c.id+'.png'),'frames/dialogue.png'].map(f=>load(path(f))));
 return {sheets:assets.slice(0,characters.length),frames:assets.slice(characters.length,-1),box:assets.at(-1)};
}
root.PixelPortrait={render,load,preload,words,sizes};
})(globalThis);
