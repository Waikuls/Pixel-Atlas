// The market uses the lobby's own card renderer and modal. Only DemoTrades
// changes hands here, so a preview cannot consume an earned skin or ticket.
const skinMarket=(()=>{
 const key='pixel-atlas.market-demo.1',trades=DemoTrades;
 let book,log=[],user=0,page='browse',detail='',selected,draft,originTop=0,filters,volatile=false;
 const names=trades.players;
 const money=cents=>'$'+(cents/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
 const account=()=>book.accounts[user];
 const price=cents=>icon('credit')+money(cents);
 const label=i=>list[i].name+' · '+list[i].title;
 const mark=(act,html,cls='',off=false)=>'<button type="button" class="'+cls+'" data-mkt="'+act+'" '+(off?'disabled':'')+'>'+html+'</button>';
 const art=(i,animated=false)=>'<div class="mk-portrait" style="--tone:'+palette[list[i].rank]+'">'+card(i,animated)+'</div>';
 const title=i=>'<strong>'+list[i].title+'</strong>';
 const tier=i=>'<span class="mk-tier" style="color:'+palette[list[i].rank]+'"><i></i>'+list[i].rarity+'</span>';
 const tabNames={browse:'Browse',skins:'My skins',listings:'My listings',history:'Activity'};
 const emptyFilters=()=>({q:'',tier:0,kind:'all',sort:'recent'});
 const path={
  browse:'M2 3h6v6H2zm9 0h6v6h-6zm0 9h6v6h-6zm-9 0h6v6H2z',
  skins:'M1 3h3v12h10v3H1zm5-2h12v13H6zm2 2v9h8V3zM10 5h4v4h-4z',
  listings:'M2 1h9l8 8-10 10-8-8V1zm2 3v4h4V4z',
  history:'M3 4V2h4V1h6v2h3v3h2v8h-2v2h-3v2H6v-2H3v-3h3v2h7v-2h2V6h-2V4H6v2h2v3H1V4zM9 5h2v5h2v2H9z',
  search:'M4 1h8v2h2v2h2v6h-2v2l5 5-2 2-6-6H4v-2H2v-2H1V5h2V3h1zM5 4v2H4v4h2v1h5v-1h2V5h-2V4z'
 };
 const glyph=n=>'<svg viewBox="0 0 20 20" aria-hidden="true"><path fill-rule="evenodd" d="'+path[n]+'"/></svg>';
 // Draw an original dusk skyline in the same low-resolution style as the lobby.
 function skyline(){
  const canvas=el('marketSky'),w=canvas.width=540,h=canvas.height=42;
  const c=canvas.getContext('2d');
  function box(color,x,y,width=1,height=1){c.fillStyle=color;c.fillRect(x,y,width,height)}
  let seed=32;
  const rnd=n=>{seed=(seed*16807)%2147483647;return seed%n};
  ['#19284d','#2c3867','#4b5083','#826398','#d78393','#ffae78'].forEach((s,i)=>box(s,0,i*7,w,7));
  for(let j=0;j<82;j++){
   const x=rnd(w),y=rnd(23);
   box('#ffcda9',x,y);
   if(j%8===0){box('#ffe9af',x-1,y,3);box('#fffadc',x,y-1,1,3)}
  }
  for(let y=-10;y<=10;y++){
   const dx=Math.floor(Math.sqrt(106-y*y));
   box(y>5?'#ffc483':'#ffe3a0',290-dx,21+y,dx*2+1)
  }
  for(let j=0;j<36;j++)box('#f4afab',rnd(w),21+rnd(13),rnd(24)+3);
  for(let d=0;d<2;d++){
   for(let x=0;x<w;){
    const width=rnd(10)+5,y=26+rnd(15)+d*4;
    const color=d?'#142a45':'#454576';
    box(color,x,y,width,h-y);
    if(rnd(4)===0){box(color,x+2,y-3,width-4,3);box(color,x+3,y-8,1,7)}
    for(let a=x+1;a<x+width-1;a+=3)for(let b=y+2;b<h;b+=4)if(rnd(3)===0)box(d?'#f3b369':'#a57b98',a,b,1,2);
    x+=width+1
   }
  }
  for(const x of [187,207,336]){
   const y=x===207?11:16;
   box('#172b4c',x-4,y+5,9,28);box('#172b4c',x,y-6,1,12);
   for(let i=0;i<6;i++)box('#182743',x-i,y+i,i*2+1);
   box('#f5c788',x,y-6,5,2);
   for(let j=0;j<3;j++)box('#ffb371',x-2+j*2,y+7,1,3)
  }
 }
 function read(){
  try{log=JSON.parse(localStorage.getItem(key)||'[]');book=trades.replay(log)}
  catch{log=[];book=trades.start();volatile=true}
 }
 function submit(event){
  event.at=Date.now();event.user=user;
  let order;
  try{
   if(!volatile&&localStorage.getItem(key)!==(log.length?JSON.stringify(log):null)){
    read();home('browse');toast('The market changed. Review the updated listings.');return
   }
   order=trades.apply(book,event)
  }catch(err){toast(err.message);return}
  log.push(event);
  try{if(!volatile)localStorage.setItem(key,JSON.stringify(log))}catch{volatile=true}
  chime();receipt(order,event.type)
 }
 function open(){
  read();user=0;home('browse')
 }
 function shell(body,extra=''){
  const avatar=[54,11,26,65][user];
  const holder='<div class="mk-identity"><span class="mk-funds">'+price(account().cents)+'</span><label class="mk-user">'+head(avatar)+'<select id="mkPlayer" aria-label="Switch demo player">'+names.map((n,k)=>'<option value="'+k+'" '+(user===k?'selected':'')+'>'+n+'</option>').join('')+'</select>'+sym('down')+'</label></div>';
  const brand='<canvas id="marketSky" aria-hidden="true"></canvas>'+icon('market')+'<span>Skin Market</span><b>Demo</b>';
  const note=volatile?'Temporary demo · Changes will be lost on reload.':'Local demo · No real money or wallet. Switch players to try both sides.';
  show('market',brand,body+extra,holder);
  skyline();
  draw(el('mkPlayer').parentElement.querySelector('canvas').getContext('2d'),media.sheets[avatar],0,0);
  const foot=document.createElement('div');foot.className='mk-notice';foot.textContent=note;
  if(log.length)foot.insertAdjacentHTML('beforeend',mark('reset','Reset demo'));
  inside.append(foot);el('scroll').scrollTop=0
 }
 function home(tab,restore=false){
  page=tab;detail='';
  if(!restore)filters=emptyFilters();
  const field='<label class="mk-find">'+glyph('search')+'<input id="mkSearch" aria-label="Search skins or characters" placeholder="Search skins or characters" type="search" maxlength="60" value="'+esc(filters.q)+'"></label>';
  const mode=page==='browse'||page==='listings'?'<div class="mk-kinds">'+[['all','All'],['buy',page==='listings'?'Sale':'Buy'],['swap','Swap']].map(([k,t])=>mark('filter:'+k,t,filters.kind===k?'active':'')).join('')+'</div>':'';
  const select=(id,items,current)=>'<label class="mk-select"><select id="'+id+'" aria-label="'+(id==='mkTier'?'Filter rarity':'Sort order')+'">'+items.map(([k,t])=>'<option value="'+k+'" '+(k===current?'selected':'')+'>'+t+'</option>').join('')+'</select>'+sym('down')+'</label>';
  const rarity=select('mkTier',[[0,'All rarities'],...list.slice(1,6).map(s=>[s.rank,s.rarity])],filters.tier);
  const sort=select('mkSort',[['recent','Newest'],['tier','Top rarity'],...(page==='skins'?[]:[['low','Price ↑'],['high','Price ↓']])],filters.sort);
  const nav=Object.entries(tabNames).map(([k,t])=>mark('tab:'+k,glyph(k)+t+(k==='listings'&&mine().length?'<b>'+mine().length+'</b>':''),page===k?'active':'')).join('');
  const tabs='<div class="mk-tabs">'+nav+mark('tab:skins',sym('plus')+'Create listing','gold mk-create')+'</div>';
  const controls=page==='history'?'':'<div class="mk-tools">'+field+mode+rarity+sort+'</div>';
  shell(tabs+controls+'<div id="mkResults"></div>');
  renderRows();if(restore)el('scroll').scrollTop=originTop
 }
 function mine(){return book.orders.filter(o=>o.seller===user)}
 function renderRows(){
  const grid=el('mkResults');
  if(page==='history'){grid.innerHTML=activity();paint(grid);return}
  let rows=page==='skins'?account().skins.map(skin=>trades.listing(book,user,skin)||{skin}):page==='listings'?mine():book.orders.filter(o=>o.seller!==user);
  const {q,kind,sort,tier:level}=filters;
  rows=rows.filter(o=>(!level||list[o.skin].rank===level)&&
    (kind==='all'||(kind==='swap')===!!o.want)&&label(o.skin).toLowerCase().includes(q.trim().toLowerCase()));
  if(sort==='tier')rows.sort((a,b)=>list[b.skin].rank-list[a.skin].rank);
  if(sort==='low'||sort==='high')rows.sort((a,b)=>{
   if(!a.cents||!b.cents)return Number(!a.cents)-Number(!b.cents);
   return sort==='low'?a.cents-b.cents:b.cents-a.cents
  });
  const showPrice=o=>o.want?'<span class="mk-swap">'+sym('swap')+'Swap</span><span class="mk-request">'+head(o.want)+list[o.want].name+'</span>':'<span class="mk-ask">'+price(o.cents)+'</span><span class="mk-buy">Buy</span>';
  const tiles=rows.map(o=>{
   const s=list[o.skin],available=o.seller===undefined;
   const bottom=page==='skins'?(available?sym('plus')+'List skin':'Listed'+sym('next')):page==='listings'?(o.want?sym('swap')+'Swap':price(o.cents))+'<span>Manage</span>':showPrice(o);
   const seller=o.seller===undefined?'':names[o.seller];
   return '<button class="mk-tile" style="--tone:'+palette[s.rank]+'" data-mkt="'+(available?'sell:'+o.skin:'order:'+o.id)+'" aria-label="'+esc(label(o.skin)+' · '+s.rarity+' · '+(available?'List skin':(o.want?'Swap for '+label(o.want):money(o.cents))+' · '+seller))+'">'+
    '<span class="mk-top">'+tier(o.skin)+'<small>'+seller+'</small></span>'+art(o.skin)+title(o.skin)+
    '<span class="mk-bottom '+(page==='skins'?'mk-list':'')+'">'+bottom+'</span></button>'
  }).join('');
  const hint=page==='skins'?'<p class="mk-hint">Choose a demo skin to sell or swap. Your in-game collection is separate.</p>':'';
  const none=page==='listings'&&!mine().length;
  grid.innerHTML=hint+(tiles?'<div class="mk-grid">'+tiles+'</div>':empty(none?'No active listings':'No matching skins',none?'Choose a skin and set a price or ask for another skin.':'Try another name or change the filters.',none?'tab:skins':'tab:'+page,none?'Choose a skin':'Clear filters'));
  paint(grid)
 }
 function paint(node){
  for(const c of node.querySelectorAll('[data-card]')){
   const i=+c.dataset.card;render(c,media,i,0,0,'portrait',list[i].name,'',2,1.6)
  }
  for(const c of node.querySelectorAll('[data-head]'))draw(c.getContext('2d'),media.sheets[c.dataset.head],0,0)
 }
 function empty(name,line,cmd,btn){
  return '<div class="mk-empty">'+icon('market')+'<h2>'+name+'</h2><p>'+line+'</p>'+mark(cmd,btn,'btn')+'</div>'
 }
 function activity(){
  const rows=book.history.filter(o=>o.seller===user||o.user===user).map(o=>{
   const outgoing=user===o.seller;
   const event=o.type==='expired'?'Closed automatically':o.type==='cancel'?'Cancelled':o.type==='list'?'Listed':o.want?'Swapped':outgoing?'Sold':'Bought';
   const party=o.type==='take'?' · '+names[outgoing?o.user:o.seller]:'';
   const i=o.want&&o.type==='take'&&outgoing?o.want:o.skin;
   const amount=o.want?sym('swap')+label(i===o.skin?o.want:o.skin):(o.type==='take'?(outgoing?'+':'−'):'')+money(o.cents);
   return '<div class="mk-log">'+head(i)+'<div><b>'+event+party+'</b><strong>'+label(i)+'</strong><small>'+new Date(o.at).toLocaleString('en-US',{dateStyle:'medium',timeStyle:'short'})+'</small></div><span>'+amount+'</span></div>'
  }).join('');
  return rows||empty('No activity yet','Completed trades and listing updates will appear here.','tab:browse','Browse skins')
 }
 function back(){
  if(!detail)return false;
  if(detail==='receipt')home(page);
  else if(detail==='review'||detail==='pick')compose();
  else home(page,true);
  return true
 }
 function panel(name,body){
  shell('<div class="mk-sub">'+mark('back',sym('next')+'Back')+'<h2>'+name+'</h2></div><div class="mk-panel">'+body+'</div>')
 }
 function specimen(i,caption){
  return '<div class="mk-preview"><span>'+caption+'</span>'+art(i,true)+title(i)+'<small>'+list[i].name+'</small>'+tier(i)+'</div>'
 }
 function line(name,value){return '<div class="mk-line"><span>'+name+'</span><strong>'+value+'</strong></div>'}
 function owner(i){
  return book.accounts.findIndex(a=>a.skins.includes(i))
 }
 function available(i){
  const who=owner(i);
  return who!==-1&&!trades.listing(book,who,i)
 }
 function choices(){
  return list.filter(s=>s.rank&&!account().skins.includes(s.index)).sort((a,b)=>
   available(b.index)-available(a.index)||a.name.localeCompare(b.name,'en')||a.rank-b.rank)
 }
 function pick(){
  detail='pick';
  const filter='<div class="mk-tools"><label class="mk-find">'+glyph('search')+'<input type="search" id="mkPickSearch" maxlength="60" placeholder="Search skins or characters" aria-label="Search for a skin to request"></label>'+
   '<label class="mk-select"><select id="mkPickTier" aria-label="Rarity to request"><option value="0">All rarities</option>'+list.slice(1,6).map(s=>'<option value="'+s.rank+'">'+s.rarity+'</option>').join('')+'</select>'+sym('down')+'</label></div>';
  shell('<div class="mk-sub">'+mark('back',sym('next')+'Back')+'<h2>Choose a skin</h2></div>'+filter+'<div id="mkChoices"></div>');
  paintChoices()
 }
 function paintChoices(){
  const q=el('mkPickSearch').value.toLowerCase().trim(),level=+el('mkPickTier').value;
  const matches=choices().filter(s=>(!level||level===s.rank)&&label(s.index).toLowerCase().includes(q));
  const grid=el('mkChoices');
  grid.innerHTML=matches.map(s=>{
   const who=owner(s.index);
   const info=names[who]+(available(s.index)?' · Available':' · Listed');
   return mark('want:'+s.index,head(s.index)+'<span>'+tier(s.index)+title(s.index)+'<small>'+s.name+'</small><small>'+info+'</small></span>',draft.want===s.index?'selected':'')
  }).join('')||'<p>No matches. Try another name or rarity.</p>';
  paint(grid)
 }
 function compose(){
  detail='compose';
  const {skin,want}=draft;
  const picker=want?'<div class="mk-desired">Skin you want</div>'+mark('pick',head(want)+'<span>'+title(want)+'<small>'+list[want].name+'</small>'+tier(want)+'</span>'+sym('edit'),'mk-chosen')+
   '<p>'+(available(want)?'Switch to '+names[owner(want)]+' after publishing to accept this swap.':names[owner(want)]+' must cancel their listing first.')+'</p>':'';
  const ask='<label>Asking price in demo USD<input id="mkAsk" inputmode="decimal" autocomplete="off" placeholder="0.00" maxlength="7" value="'+esc(draft.ask)+'"></label><p id="mkHint">Enter $0.01 to $9,999.99.</p>';
  const ready=want||trades.price(draft.ask);
  const form='<div class="mk-form"><h2>Listing type</h2><div class="mk-kinds">'+mark('kind:price','Fixed price',!want?'active':'')+mark('kind:swap','1:1 swap',want?'active':'',!choices().length)+'</div>'+
    (want?picker:ask)+mark('review','Review listing','gold',!ready)+'</div>';
  panel('Create listing',specimen(skin,'Your skin')+form)
 }
 function review(){
  const {skin,want,ask}=draft;
  if(!want&&!trades.price(ask))return;
  detail='review';
  const pair=specimen(skin,'You list')+(want?'<div class="mk-arrows">'+sym('swap')+'</div>'+specimen(want,'You request'):'');
  const copy=want?'Anyone with this exact skin can accept the swap.':'Anyone with enough demo funds can buy this skin.';
  panel('Review listing',pair+'<div class="mk-form">'+line('Seller',names[user])+line('Type',want?'1:1 swap':'Fixed price')+
    (want?'':line('You receive',price(trades.price(ask))))+'<p>'+copy+' You can cancel before someone accepts.</p>'+mark('post','Publish listing','gold')+'</div>')
 }
 function orderDetail(order){
  if(!order){home(page);return}
  selected=order;detail='order';
  const {seller,skin,want,cents}=order,own=seller===user,issue=own?'':trades.blocked(book,user,order);
  const pair=specimen(skin,own?'You listed':'You get')+(want?'<div class="mk-arrows">'+sym('swap')+'</div>'+specimen(want,own?'You request':'You give'):'');
  const cost=want?'':line(own?'Asking price':'You pay',price(cents))+(own?'':line('Your balance',money(account().cents))+(issue?'':line('After purchase',money(account().cents-cents))));
  const message=own?'Switch demo players to try the other side.':issue||(want?'Both demo skins change hands when you confirm.':'This uses demo funds only.');
  const next=own?mark('cancel','Cancel listing','btn'):mark('take',want?'Confirm swap':'Confirm purchase','gold',!!issue);
  panel(own?'Manage listing':want?'Review swap':'Review purchase',pair+'<div class="mk-form">'+line('Seller',names[seller])+line('Type',want?'1:1 swap':'Fixed price')+cost+'<p class="'+(issue?'mk-warning':'')+'">'+message+'</p>'+next+'</div>')
 }
 function receipt(o,type){
  detail='receipt';const took=type==='take',added=type==='list';
  const summary=took?(o.want?'Swap complete':'Purchase complete'):added?'Listing published':'Listing cancelled';
  const copy=took?'You received '+label(o.skin)+' from '+names[o.seller]+' for '+(o.want?label(o.want):money(o.cents))+'.':added?'Your skin is listed for '+(o.want?label(o.want):money(o.cents))+'. Switch to another demo player to see the listing.':'Your demo skin is available to list again.';
  page=added?'listings':'skins';
  shell('<div class="mk-receipt"><span>'+sym('check')+'</span><h2>'+summary+'</h2>'+art(o.skin,true)+'<p>'+copy+'</p><div class="row center">'+mark('tab:browse','Browse market','btn')+mark('tab:'+page,added?'My listings':'My skins','gold')+'</div></div>')
 }
 function clicks(e){
  const btn=e.target.closest('[data-mkt]');
  if(!btn||btn.disabled||overlay!=='market')return;
  tone(468);
  const [cmd,value]=btn.dataset.mkt.split(':'),n=Number(value);
  switch(cmd){
   case 'tab':home(value);break;
   case 'reset':
    if(detail==='reset')return;
    detail='reset';
    shell('<div class="mk-receipt"><h2>Reset the demo market?</h2><p>This resets listings, balances, trades and skins for all four demo players. Your game progress stays the same.</p><div class="row center">'+mark('back','Keep demo','btn')+mark('restart','Reset market','gold')+'</div></div>');break;
   case 'restart':
    if(detail!=='reset')return;
    try{if(!volatile)localStorage.removeItem(key)}catch{volatile=true}
    book=trades.start();log=[];user=0;home('browse');break;
   case 'back':back();break;
   case 'filter':
    filters.kind=value;
    for(const b of btn.parentElement.children)b.classList.toggle('active',b===btn);
    renderRows();break;
   case 'order':
    originTop=el('scroll').scrollTop;orderDetail(book.orders.find(o=>o.id===n));break;
   case 'sell':
    originTop=el('scroll').scrollTop;draft={skin:n,want:0,ask:''};compose();break;
   case 'kind':
    draft.want=value==='swap'?choices()[0]?.index||0:0;compose();break;
   case 'pick':pick();break;
   case 'want':draft.want=n;compose();break;
   case 'review':review();break;
   case 'post':submit({type:'list',skin:draft.skin,want:draft.want,cents:draft.want?0:trades.price(draft.ask)});break;
   case 'cancel':case 'take':submit({type:cmd,id:selected.id});break
  }
 }
 const container=document.getElementById('inside');
 container.addEventListener('click',clicks);
 container.addEventListener('input',e=>{
  if(overlay!=='market')return;
  const {id,value}=e.target;
  if(id==='mkPickSearch')paintChoices();
  if(id==='mkSearch'){filters.q=value;renderRows()}
  if(id==='mkAsk'){
   draft.ask=value;
   const amount=trades.price(value);
   inside.querySelector('[data-mkt="review"]').disabled=!amount;
   el('mkHint').textContent=amount?'You receive '+money(amount)+' in demo funds when sold.':'Enter $0.01 to $9,999.99.'
  }
 });
 container.addEventListener('change',e=>{
  if(overlay!=='market')return;
  const {id,value}=e.target;
  if(id==='mkPlayer'){user=+value;home('browse')}
  if(id==='mkTier'){filters.tier=+value;renderRows()}
  if(id==='mkSort'){filters.sort=value;renderRows()}
  if(id==='mkPickTier')paintChoices()
 });
 return {open,back}
})();
