'use strict';
function publish(category,headline){
 const feed=el('headlines'),item=document.createElement('li');
 const elapsed=Math.floor((performance.now()-started)/1000);
 const time=[Math.floor(elapsed/60),elapsed%60].map(n=>String(n).padStart(2,'0')).join(':');
 item.innerHTML='<time></time><b></b><span></span>';
 item.firstChild.textContent=time;
 item.querySelector('b').textContent=category;
 item.lastChild.textContent=headline;
 feed.prepend(item);
 if(feed.children.length>50)feed.lastChild.remove();
 const urgent=category==='สงคราม';
 item.classList.toggle('urgent',urgent);
 el('newsBar').hidden=false;
 el('newsBar').classList.toggle('urgent',urgent);
 text('headline',headline);
 el('newsBar').title=headline;
}
el('newsBar').onclick=()=>{
 hideLists();el('newsPanel').showModal();el('headlines').scrollTop=0;
};
el('closeNews').onclick=()=>el('newsPanel').close();
