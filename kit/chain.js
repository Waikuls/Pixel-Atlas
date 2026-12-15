'use strict';
const chainPanel=(()=>{
 const crown='<svg class="sol-gem" viewBox="0 0 28 16" role="img" aria-label="Sol Crown">'+
  '<path fill="#160f35" d="M0 2h5v2h2v2h3V3h2V0h4v3h2v3h3V4h2V2h5v6h-2v5h-2v3H4v-3H2V8H0z"/>'+
  '<path fill="#9869f4" d="M2 4h2v2h2v2h5V6h2V2h2v4h2v2h5V6h2V4h2v3h-2v5h-2v2H6v-2H4V7H2z"/>'+
  '<path fill="#79ffce" d="M2 4h2v3H2zM24 4h2v3h-2zM6 12h16v2H6zM12 5h4v3h2v2h-8V8h2z"/>'+
  '<path fill="#fff4af" d="M13 2h2v6h-2zM8 12h3v2H8zM6 8h2v2H6zM20 8h2v2h-2z"/></svg>';
 const localLinks='<a href="http://127.0.0.1:3961/">Local demo</a> · <a href="http://127.0.0.1:3962/">KUB Testnet</a>';
 const short=id=>'<code title="'+esc(id)+'">'+esc(id.length>16?id.slice(0,6)+'…'+id.slice(-5):id)+'</code>';
 const btn=(key,label,style='btn')=>action('chain:'+key,label,style);
 const active=()=>modal.open&&overlay==='chain';
 const prices=new Map();
 let session,account,phantom,role,inventory,nfts,page='claim',busy=false,notice='',error=false;
 function ownership(data){
  inventory=data;
  const chief=el('chief'),owns=!!data?.owned.length;
  chief.classList.toggle('sol-crown',owns);
  if(owns&&!chief.querySelector('.sol-gem'))chief.insertAdjacentHTML('beforeend',crown);
  if(!owns)chief.querySelector('.sol-gem')?.remove();
 }
 function clear(){
  session=account=phantom=role=nfts=null;
  page='claim';prices.clear();ownership(null);el('chainEntry').classList.remove('connected');
 }
 function report(text,isError=false){
  notice=text;error=isError;
  if(!active())return;
  const msg=el('chainStatus');
  msg.textContent=text;msg.classList.toggle('error',error);
  const hash=session?.lastHash;
  if(session?.mode==='testnet'&&/^0x[0-9a-f]{64}$/i.test(hash)){
   const a=document.createElement('a');a.href='https://testnet.kubscan.com/tx/'+hash;
   a.target='_blank';a.rel='noopener noreferrer';a.textContent='View latest transaction';msg.append(' ',a)
  }
 }
 function reward(demo){
  const has=inventory?.owned.length;
  const intro=has?'Your leader wears this crown in the lobby while you own it on KUB.':'Claim one crown on KUB per eligible NFT. Your original stays on Solana.';
  let html='<div class="sol-preview"><div>'+head(st.player)+crown+'</div><div><h2>Sol Crown</h2><p>'+intro+'</p></div></div>';
  if(!account)html+='<div class="row center">'+(demo?btn('seller','Play as seller','gold')+btn('buyer','Play as buyer'):btn('seller','Connect MetaMask','gold'))+'</div>';
  html+='<div class="entry"><div><strong>'+(demo?'Demo Phantom':'Phantom')+'</strong><p>'+(phantom?short(phantom):demo?'Uses a sample NFT':'Scan Solana Mainnet for NFTs')+'</p></div>'+
   (phantom?btn('scan','Scan again'):btn('phantom','Connect Phantom',account?'gold':'btn'))+'</div>';
  if(!nfts)return html;
  const canClaim=nfts.eligible&&session.ready&&account;
  if(!nfts.mints.length)return html+'<p>No unclaimed eligible NFTs found.</p>';
  html+=nfts.mints.map((mint,i)=>'<div class="entry"><div>Mint '+short(mint)+'</div>'+(canClaim?btn('claim-'+i,'Claim crown','gold'):'')+'</div>').join('');
  if(!canClaim)return html+'<p>'+(!account?'Connect your KUB wallet to claim a crown.':'NFTs found. Claims open once the game approves eligible mints.')+'</p>';
  return html+(demo?'':'<p>Sign a message in Phantom to prove ownership. Review the tKUB fee in MetaMask before confirming.</p>')
 }
 function owned(){
  return inventory.owned.map(({tokenId,listingId},i)=>'<div class="entry">'+crown+'<div>Sol Crown<p>'+short(tokenId)+'</p></div>'+
   (listingId?btn('cancel-'+i,'Cancel sale'):'<label>Mock USDT<input id="price-'+i+'" data-price="'+esc(tokenId)+'" inputmode="decimal" maxlength="36" placeholder="Price" aria-label="List price in Mock USDT"></label>'+btn('list-'+i,'List','gold'))+'</div>').join('')||
   '<p>No crowns in this wallet yet. Claim one with a Solana NFT or buy one in the market.</p>'
 }
 function market(){
  const rows=inventory.listings.map(({seller,tokenId,price},i)=>{
   const mine=seller.toLowerCase()===account.toLowerCase();
   return '<div class="entry">'+crown+'<div>Sol Crown · '+esc(price)+' Mock USDT<p>'+short(tokenId)+' · '+(mine?'Yours':short(seller))+'</p></div>'+
    (mine?btn('owned','Manage'):btn('buy-'+i,'Buy','gold'))+'</div>'
  }).join('');
  return '<div class="row center">'+btn('faucet','Get 100 Mock USDT')+'</div>'+(rows||'<p>No crowns listed yet.</p>')
 }
 function content(demo){
  let html='';
  if(!session.ready)html+='<p>Contracts pending. You can already scan your NFTs. <a href="/setup" target="_blank" rel="noopener">Set up Testnet</a></p>';
  if(account){
   html+='<div class="chain-user"><div><strong>'+(demo?(role==='seller'?'Seller':'Buyer'):'KUB')+'</strong> '+short(account)+
    (inventory?'<p><span>'+esc(inventory.kub)+' tKUB</span>'+(session.ready?'<span>'+esc(inventory.usdt)+' Mock USDT</span>':'')+'</p>':'')+'</div>'+btn('refresh','Refresh')+'</div>';
   if(session.ready&&inventory)html+=tabs([['chain:claim','Claim'],['chain:owned','Owned ('+inventory.owned.length+')'],['chain:market','Market ('+inventory.listings.length+')']],'chain:'+page);
  }
  html+=!inventory||page==='claim'?reward(demo):page==='owned'?owned():market();
  if(account||phantom)html+='<div class="row minor">'+(demo&&account?(role==='seller'?btn('buyer','Switch to buyer'):btn('seller','Switch to seller')):'')+btn('disconnect','Disconnect')+'</div>';
  html+='<p class="note">'+(demo?'All wallets and assets are simulated.':'Test assets only · tKUB and Mock USDT')+
   (['127.0.0.1','localhost'].includes(location.hostname)?'<br>'+localLinks:'')+'</p>';
  return html
 }
 function disablePending(){
  for(const b of inside.querySelectorAll('[data-act^="chain:"],input[data-price]'))b.disabled=busy
 }
 function render(){
  if(!active())return;
  const demo=session?.mode==='demo',label=demo?'Local demo':'KUB Testnet';
  show('chain','KUB wallet',session?content(demo):btn('load','Reconnect'),
   (session?'<small class="sample">'+label+'</small>':'')+'<div id="chainStatus" role="status"></div>');
  report(notice,error);
  for(const input of inside.querySelectorAll('input[data-price]')){
   input.value=prices.get(input.dataset.price)??(demo?'10':'');
   input.oninput=()=>prices.set(input.dataset.price,input.value)
  }
  disablePending()
 }
 async function init(){
  const {openSession}=await import('/atlas.js');
  const current=await openSession(()=>{
   if(session!==current)return;
   clear();report('Wallet or network changed. Please reconnect.',true);render()
  },text=>{if(session===current)report(text)});
  session=current;
 }
 async function refresh(s){
  if(!account||s!==session)return;
  try{
   const data=await s.refresh();
   if(s===session)ownership(data)
  }catch(err){
   if(s===session){ownership(null);page='claim'}
   throw err
  }
 }
 async function run(key){
  let s=session;
  const [op,index]=key.split('-');
  if(op==='disconnect'||(s?.mode==='demo'&&account&&['seller','buyer'].includes(op))){
   clear();await s.disconnect();s=null;
  }
  if(!s){await init();s=session}
  if(op==='seller'||op==='buyer'){
   const address=await s.connectKub(op);
   if(session!==s)return;
   account=address;role=op;el('chainEntry').classList.add('connected');
   page=op==='buyer'&&s.ready?'market':'claim';
  }
  if(op==='phantom'||op==='scan'){
   const address=phantom||await s.connectPhantom();
   if(session!==s)return;
   phantom=address;nfts=null;report('Scanning Solana NFTs…');
   const result=await s.nfts();
   if(session===s){nfts=result;report('Found '+result.mints.length+(result.mints.length===1?' NFT':' NFTs'))}
   return
  }
  if(op==='claim'){
   const mint=nfts.mints[index];
   await s.claim(mint);
   if(s!==session)return;
   nfts.mints=nfts.mints.filter(m=>m!==mint);
   page='owned'
  }else if(op==='faucet')await s.faucet();
  else if(op==='buy'||op==='list'||op==='cancel'){
   let order;
   if(op==='buy'){
    const {id,price}=inventory.listings[index];order={action:'buy',id,price}
   }else{
    const {tokenId,listingId}=inventory.owned[index];
    if(op==='list'){
     const price=el('price-'+index).value.trim();
     if(!/^(0|[1-9]\d*)(\.\d{1,6})?$/.test(price)||Number(price)<=0)throw new Error('Enter a positive price with up to six decimal places.');
     order={action:'list',tokenId,price}
    }else order={action:'cancel',id:listingId}
   }
   await s.trade(order);
   if(session!==s)return;
   if(op==='list')prices.delete(order.tokenId);
   page=op==='list'?'market':'owned'
  }
  await refresh(s);
  if(session!==s)return;
  const message={claim:'Sol Crown claimed. Return to the lobby to see it.',buy:'Purchase complete. Your crown is equipped in the lobby.',list:'Crown listed for sale.',cancel:'Listing canceled.',faucet:'Received 100 Mock USDT.',disconnect:'Wallet disconnected.',refresh:'Balances and ownership updated.'};
  if(op==='claim'||op==='buy')chime();
  report(message[op]||'')
 }
 async function panel(key){
  if(!key){
   if(location.protocol==='file:')return show('chain','KUB wallet','<p>Open the game on a local server to connect your wallet. You can also keep playing offline.</p>'+localLinks);
   if(!session&&!busy)notice='';
   show('chain','KUB wallet','');render();
   if(session&&!account)return;
   key=session?'refresh':'load'
  }
  if(busy)return;
  if(key==='sync'&&(!account||root.hidden))return;
  if(['claim','owned','market'].includes(key)){
   page=key;report('');render();el('scroll').scrollTop=0;return
  }
  busy=true;
  if(active())disablePending();
  report(key==='sync'||key==='refresh'?'Checking balances and ownership…':'Working…');
  try{await run(key)}
  catch(err){
   let message=err?.shortMessage||err?.message||'Could not connect. Please try again.';
   if(err?.code===4001)message='Request canceled. You can try again.';
   if(message.startsWith('Install MetaMask'))message='Install MetaMask and reopen the game to connect to KUB Testnet.';
   if(message.startsWith('Open the HTTPS game page'))message='Open the game in a browser with Phantom installed.';
   if(message==='Insufficient USDT')message='Get more Mock USDT before buying.';
   report(message,true)
  }finally{busy=false;render()}
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)panel('sync')});
 return panel
})();
