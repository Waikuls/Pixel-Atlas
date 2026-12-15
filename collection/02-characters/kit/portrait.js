(function(root){
'use strict';
const {characters,draw}=root.PixelNPC;
const sizes={dialogue:[408,186],portrait:[160,186],clear:[112,128],green:[112,128]};
const words=[
  "The usual today?\nAn iced latte, less sugar,\nand an extra shot, right?",
  "Smell that fresh rice?\nI milled it this morning.\nTake a bag home to try!",
  "Today the children drew our town.\nGuess what? An ice cream shop\nwas in every picture!",
  "The light is perfect now.\nA little to the left, please.\nThat’s it. Look at the lens!",
  "These mangoes are sweet!\nLet me cut you a slice.\nTry before you buy.",
  "Your car is ready.\nThat rattle over bumps\nis gone. Take it for a spin!",
  "Did the number 8 just go by?\nOh no! I ran all this way.\nI have an exam today!",
  "I’m outside your building.\nBlue ribbon for the milk tea,\nthe other bag for the rice.",
  "Someone left you flowers.\nThey said if you came by,\nI should give them to you.",
  "Perfect timing!\nThe broth is ready.\nExtra egg as usual?",
  "Remember that song in the square?\nI found an old record.\nCome listen with me.",
  "Thick fog this morning.\nThen the sun came out,\nand the bay was full of dolphins!",
  "Your book is back.\nIt’s behind the desk.\nPick it up this evening.",
  "This was a parking lot.\nWe fixed the pavement.\nNow we skate here every night.",
  "Those buttons are rare.\nCheck my sewing box.\nI might have one left.",
  "Fresh out of the oven!\nHear that crackle?\nCrisp crust, soft center.",
  "Smell these tea leaves.\nWe picked them in the mist.\nSuch a floral scent!",
  "See this little lamb?\nIt follows me into the kitchen.\nIt thinks it’s a dog!",
  "This honey is so pale.\nThe orange trees are in bloom.\nTry a spoonful.",
  "See that little print right here?\nMy cat stepped in the wet clay.\nI kept it as my signature.",
  "Fancy a new haircut?\nIf you’re unsure,\ntry a side part first.",
  "I’m forgetting something.\nOh! My coffee!\nIt’s still by the elevator.",
  "This next song goes out\nto everyone still\non the ride home.",
  "For the night market,\nget off past the bridge.\nI’ll call your stop.",
  "I just got posted here.\nEvery morning from camp,\nI see fog fill the valley.",
  "Can you hear me?\nIt rained all night.\nIt only let up this morning.",
  "The bridge is fixed!\nThe children can walk to school\ninstead of taking the boat.",
  "It’s been snowing all night.\nGood thing Mom sent a scarf.\nIt’s warmer than I expected.",
  "Supplies came from town.\nAlong with rice and water,\nthere’s a letter for you.",
  "Our last patient\nwent home today.\nThe family came at dawn.",
  "This puppy followed me\nfrom the camp gate.\nNow it’s asleep on my pack.",
  "See that light in the window?\nYesterday it was all dark.\nPeople are coming home.",
  "I remember my first day.\nJust one flag stood here.\nLook how many of us there are now!",
  "Get some rest.\nThe next shift\nis waiting in the square.",
  "There’s plenty of room.\nDon’t believe me? Take a look\nin that blue book.",
  "This spot is still blank.\nIf you founded the first city,\nwhat would you name it?",
  "Yesterday, from here,\nI could see our entire border.\nToday I need binoculars!",
  "I gave my word\nthat this winter\neveryone would be home.",
  "The tower has a new flag.\nThe city still has its name.\nLet the people decide.",
  "I’ll meet them tonight\nat the station myself.\nWill you come along?",
  "See the light on the cape?\nWhenever I see it,\nI know I’m home.",
  "Before we begin,\nlet’s hear from every city.\nWho wants to go first?",
  "I’ll walk today.\nThat way I can chat\nwith people at the market.",
  "This book lists everyone\nwho wrote to me.\nHow many have we answered?",
  "Five more minutes, please.\nThe people in the back\nhaven’t had a chance to speak.",
  "I used to cross this river\non the first ferry every day.\nToday we walk across.",
  "Ready. Mic on, please.\nLet’s start with the questions\nyou sent in last night.",
  "It’s freezing outside.\nOpen the hall for everyone.\nBring some hot tea, too.",
  "Hear that ship’s horn?\nThe port reopened today.\nI want to welcome them back.",
  "See that blue line?\nWhen the railway opens,\nwe’ll be half an hour apart."
];
const textLayer=document.createElement('canvas'),pen=textLayer.getContext('2d',{willReadFrequently:true});
let memo='';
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
  // The lettering uses a half-size pixel grid for crisp text.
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
