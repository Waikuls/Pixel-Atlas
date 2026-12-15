'use strict';
function paletteControl(change) {
  const find=id=>document.getElementById(id);
  const toggle=find('colors'), panel=find('color-panel'), download=find('download');
  const decode=str=>Uint8Array.from(atob(str),c=>c.charCodeAt(0));
  const terrainSource=decode(terrainTexture);
  let classicSource;
  const flat=download.getAttribute('href').endsWith('world-flat.png');
  const key='pixel-atlas-terrain-v2';
  const {terrain,tint}=AtlasColors;
  const choices=[terrain,...AtlasColors.choices];
  const labels=['Vegetation','Soil and sand','Snow','Polar soil'];
  let current=choices[0].colors.slice(), job=0, lastURL=null, ticket=0;
  try {
    const saved=JSON.parse(localStorage.getItem(key));
    if(Array.isArray(saved)&&[4,terrain.colors.length].includes(saved.length)&&saved.every(v=>typeof v==='string'&&/^[0-9a-f]{6}$/.test(v)))current=saved;
  } catch { /* Offline previews can disable storage. */ }
  const buttons=choices.map(item=>{
    const btn=document.createElement('button');
    btn.dataset.style=item.id;
    btn.innerHTML='<span class="samples" aria-hidden="true">'+item.colors.map(c=>'<i style="background:#'+c+'"></i>').join('')+'</span><span>'+item.title+'</span>';
    btn.onclick=()=>select(item.colors);
    find('styles').append(btn);
    return btn;
  });
  let fields=[];
  function buildInputs(names){
    find('inks').replaceChildren();
    fields=names.map((label,index)=>{
      const row=document.createElement('div');
      row.className='ink-row';
      row.innerHTML='<label><input type="color"><span></span></label><input class="hex" type="text" spellcheck="false" autocomplete="off" maxlength="7">';
      const color=row.querySelector('[type=color]'),hex=row.querySelector('.hex');
      row.querySelector('span').textContent=label;
      color.setAttribute('aria-label',label);
      hex.setAttribute('aria-label','Hex code for '+label);
      color.oninput=()=>select(current.map((ink,i)=>i===index?color.value.slice(1):ink));
      hex.onfocus=()=>hex.select();
      hex.oninput=()=>{
        const value=hex.value.trim().replace(/^#/,'').toLowerCase();
        if(/^[a-f0-9]{6}$/.test(value))select(current.map((ink,i)=>i===index?value:ink));
      };
      hex.onblur=()=>hex.value='#'+current[index].toUpperCase();
      hex.onkeydown=e=>{if(e.key==='Enter')hex.blur()};
      find('inks').append(row);
      return {color,hex};
    });
  }
  function openPanel(show) {
    panel.hidden=!show;
    toggle.setAttribute('aria-expanded',String(show));
    if(show)panel.scrollTop=0;
  }
  toggle.onclick=()=>openPanel(panel.hidden);
  find('close-colors').onclick=()=>{openPanel(false);toggle.focus()};
  find('reset-colors').onclick=()=>select(choices[0].colors);
  document.addEventListener('pointerdown',event=>{
    if(!panel.hidden&&!toggle.contains(event.target)&&!panel.contains(event.target))openPanel(false);
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&!panel.hidden){openPanel(false);toggle.focus()}
  });
  function refresh() {
    job=0;
    const source=current.length===4?(classicSource??=decode(atlasTexture)):terrainSource;
    const data=tint(source,current,flat);
    const nextURL=URL.createObjectURL(new Blob([data],{type:'image/png'}));
    const token=ticket,previous=lastURL,img=new Image();
    img.onload=()=>{
      if(token!==ticket) { URL.revokeObjectURL(nextURL); return; }
      change(img);
      lastURL=nextURL;
      download.href=nextURL;
      if(previous)URL.revokeObjectURL(previous);
    };
    img.onerror=()=>{
      URL.revokeObjectURL(nextURL);
      if(token!==ticket)return;
      find('status').textContent='Could not load the map. Please reload this page.';
      find('status').hidden=false;
    };
    img.src=nextURL;
  }
  function select(next) {
    current=next.slice();
    ticket++;
    const active=choices.findIndex(s=>s.colors.length===current.length&&s.colors.every((ink,i)=>ink===current[i]));
    buttons.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(active===i)));
    const detailed=current.length===terrain.colors.length;
    if(fields.length!==current.length)buildInputs(detailed?terrain.labels:labels);
    const palette=detailed?[0,1,4,7]:[0,1,2,3];
    toggle.querySelectorAll('i').forEach((square,i)=>square.style.backgroundColor='#'+current[palette[i]]);
    fields.forEach(({color,hex},i)=>{
      color.value='#'+current[i];
      if(document.activeElement!==hex)hex.value=color.value.toUpperCase();
    });
    try { localStorage.setItem(key,JSON.stringify(current)); } catch {}
    if(!job)job=requestAnimationFrame(refresh);
  }
  select(current);
}
