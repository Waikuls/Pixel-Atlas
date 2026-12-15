'use strict';
art('alarm',(r,p)=>{
 p(ink,6,6,20,21,6);p('b52d48',8,8,16,18,5);p('ff644e',9,8,12,15,4);
 r('fff1ad',14,11,4,7);r('fff1ad',14,20,4,3);
 r(ink,3,24,26,6);r('9eb6d6',5,25,22,3);
 r(gold,15,0,2,4);r(gold,3,6,3,3);r(gold,26,6,3,3);
});
art('coins',(r,p,s)=>{
 for(const [x,y] of [[2,20],[2,15],[2,10],[14,21],[14,16]]){
  p(brown,x,y,16,8);p('dc8426',x+1,y+1,14,6,1);p(cream,x+1,y+1,14,3,1);r(gold,x+3,y+4,3,3);
 }
 s(20,7);
});
art('treaty',(r,p,s)=>{
 p(ink,5,7,23,21);p('61b4ad',6,8,21,19);p(ink,2,3,22,21);p('fff0c4',3,4,20,19);
 r('a87341',6,8,13,2);r('a87341',6,12,10,2);r('a87341',6,16,6,2);
 r('ac3437',17,23,4,7);r('ac3437',23,23,4,7);p('c3742b',15,13,14,13,4);p(gold,16,14,12,10,3);s(21,18);
});
const newsTypes={
 Nuclear:[structures.nuclear[3],'#baf686'],
 Defense:[structures.sam[3],'#76ebff'],
 Settlement:[structures.house[3],'#ffd37d'],Territory:[iconBank.flag,'#97d7ff'],Military:[iconBank.trooper,'#c2b6ff'],
 War:[iconBank.alarm,'#ff9e91'],Protest:[iconBank.alarm,'#ffb17a'],Allies:[iconBank.treaty,'#77ebc1'],
 Trade:[iconBank.coins,'#ffdc87'],Economy:[structures.factory[3],'#92e9cc']
};
const newsGlobe=el('globe').cloneNode(true);
newsGlobe.removeAttribute('id');
el('newsPanel').firstElementChild.prepend(newsGlobe);
function publish(category,headline){
 const feed=el('headlines'),item=document.createElement('li'),bar=el('newsBar');
 const elapsed=Math.floor((performance.now()-started)/1000);
 const [src,color]=newsTypes[category];
 item.innerHTML='<img alt=""><b></b><time></time><span></span>';
 item.style.setProperty('--accent',color);
 item.firstChild.src=src;
 item.querySelector('time').textContent=[Math.floor(elapsed/60),elapsed%60].map(n=>String(n).padStart(2,'0')).join(':');
 item.querySelector('b').textContent=category;
 item.lastChild.textContent=headline;
 feed.prepend(item);
 if(feed.children.length>50)feed.lastChild.remove();
 text('newsCount',feed.children.length+(feed.children.length===1?' event':' events')+' this round · Newest first');
 bar.hidden=false;bar.style.setProperty('--accent',color);
 el('newsIcon').src=src;
 text('headline',headline);
 bar.title=headline;
}
el('newsBar').onclick=()=>{
 hideLists();el('newsPanel').showModal();el('headlines').scrollTop=0;
};
el('closeNews').onclick=()=>el('newsPanel').close();
