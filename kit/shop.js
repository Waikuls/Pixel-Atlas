'use strict';
function shopPanel(key='tickets'){
 const [op,arg]=key.split('-'),i=Number(arg),skin=list[i];
 const menu=selected=>tabs([['shop:tickets','Get tickets'],['shop:skins','Buy skins']],'shop:'+selected);
 const amount=n=>'<span class="shop-cost">'+icon('coin')+coins(n)+'<span class="coin-unit"> coins</span></span>';
 if(op==='tickets'){
  const price=Economy.ticket;
  const offer=n=>action('redeem:'+n,'Get '+n+'<span class="coin-unit"> ticket'+(n===1?'':'s')+' for </span>'+amount(price*n),n===1?'gold':'btn',st.coins<price*n);
  show('store','Shop',menu('tickets')+
   '<div class="exchange shop-rate">'+icon('coin')+coins(price)+sym('next')+icon('ticket')+'1</div>'+
   '<h2>One ticket per draw</h2><p>Earn coins by playing, completing missions and drawing duplicate skins.</p>'+
   '<div class="row center shop-offers">'+offer(1)+offer(5)+'</div>'+
   (st.coins<price?'<p class="note">You need '+coins(price-st.coins)+' more coins for a ticket.</p>':'')+
   '<div class="row minor">'+action('quests','View missions')+action('draw','Draw')+'</div>',currency());
  return
 }
 if(op==='skins'||op==='rank'||op==='back'){
  const tier=op==='skins'?1:op==='rank'?i:skin?.rank;
  const tiers=[1,2,3,4,5];
  if(!tiers.includes(tier))return;
  const filters=tiers.map(r=>'<button data-act="shop:rank-'+r+'" aria-pressed="'+(r===tier)+'" style="--tier:'+palette[r]+'">'+esc(list[r].rarity)+'</button>').join('');
  const items=list.filter(s=>s.rank===tier).map(s=>action('shop:pick-'+s.index,
   head(s.index)+'<b>'+esc(s.name)+'</b><small>'+esc(s.title)+'</small>'+
   (hasOutfit(s)?'<span class="shop-owned">'+sym('check')+'Owned</span>':amount(Economy.prices[tier])),'skin-tile')).join('');
  show('shopCatalog','Shop','<div class="shop-filter">'+menu('skins')+'<div class="shop-ranks">'+filters+'</div></div>'+
   '<div class="skin-grid" style="--tier:'+palette[tier]+'">'+items+'</div>',currency());
  if(op==='back')inside.querySelector('[data-act="shop:pick-'+i+'"]').focus();
  return
 }
 if(!skin?.rank)return;
 if(op==='buy'){
  if(!available(skin)||overlay!=='shopPreview'||!inside.querySelector('[data-act="shop:buy-'+i+'"]'))return;
  if(Economy.buy(st,list,i)){
   save();update();character(i);chime();toast(skin.title+' unlocked. Equip it now!');
   return
  }
 }else if(op!=='pick')return;
 const cost=Economy.prices[skin.rank],left=st.coins-cost,has=hasOutfit(skin);
 const status=!available(skin)?'Unlock '+esc(skin.name)+' in Character Draw first.':has?'Already owned':left>=0?'Balance after purchase · '+coins(left)+' coins':'You need '+coins(-left)+' more coins.';
 const next=!available(skin)?action('draw:characters','Character Draw','gold'):has?action('view:'+i,'Characters','gold'):left<0?action('quests','View missions','gold'):action('shop:buy-'+i,'Confirm purchase','gold');
 show('shopPreview','Skin preview','<div class="shop-preview">'+card(i,true)+'<div>'+rank(skin)+
  '<h2>'+esc(skin.title)+'</h2><p>'+(skin.category==='player'?'PM':'Marshal')+' · '+esc(skin.name)+'</p>'+
  (has?'':'<div>Price '+amount(cost)+'</div>')+'<p class="shop-left">'+status+'</p></div></div>'+
  '<div class="row center">'+action('shop:back-'+i,'Back')+next+'</div>',currency())
}
