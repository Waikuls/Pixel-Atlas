// Offline demo. Player inventories, prices in demo cents, and the event log are
// independent of the lobby save. No wallet, payment or network calls.
const DemoTrades=(()=>{
 const players=['Arin','Nova','Kai','Echo'];
 const initial=[
  // seller, skin, price in cents (zero for swaps), requested skin
  [1,23,2450],[2,58,0,4],[3,33,850],[2,53,4200],[1,10,0,65],
  [3,101,3250],[1,44,390],[2,107,0,89],[3,16,1750],[1,87,0,45],
  [2,41,2850],[3,67,125],[2,77,0,35],[3,94,1400],[1,15,720],
  [1,103,0,31],[2,64,1925],[3,5,0,17],[2,80,275],[3,70,1100]
 ];
 function start(){
  const accounts=[[65,4,45,56,19,31,104,89],[13,88,50],[3,38,61],[26,8,51]]
   .map(skins=>({skins,cents:25000}));
  const orders=initial.map(([seller,skin,cents,want=0],id)=>{
   accounts[seller].skins.push(skin);
   return {seller,skin,cents,want,id}
  });
  // Each non-default skin has exactly one demo owner. All 90 can be requested.
  for(let i=1;i<108;i++){
   if(valid(i)&&!accounts.some(a=>a.skins.includes(i)))accounts[1+i%3].skins.push(i)
  }
  return {accounts,orders,history:[],next:orders.length}
 }
 const valid=i=>Number.isInteger(i)&&i>0&&i<108&&i%6!==0;
 const has=(acct,skin)=>acct.skins.includes(skin);
 const listing=(book,user,skin)=>book.orders.find(o=>o.seller===user&&o.skin===skin);
 function price(text){
  const match=/^(\d{1,4})(?:\.(\d{1,2}))?$/.exec(text.trim());
  return match ? Number(match[1])*100+Number((match[2]||'').padEnd(2,'0')) : 0
 }
 function blocked(book,user,order){
  if(!order||!book.orders.includes(order))return 'Listing no longer available.';
  const buyer=book.accounts[user],seller=book.accounts[order.seller];
  if(user===order.seller)return 'This is your listing.';
  if(!has(seller,order.skin))return 'This skin is no longer available.';
  if(has(buyer,order.skin))return 'You already own this skin.';
  if(order.cents>buyer.cents)return 'Insufficient demo balance.';
  if(order.want){
   if(!has(buyer,order.want))return 'You don’t own the requested skin.';
   if(listing(book,user,order.want))return 'Cancel your listing for the requested skin first.';
   if(has(seller,order.want))return 'The seller already has the requested skin.'
  }
  return ''
 }
 function apply(book,event){
  const {type,user,id,skin,cents,want,at}=event;
  if(!Number.isInteger(user)||!book.accounts[user]||!Number.isSafeInteger(at)||at<0||at>8640000000000000)throw Error('Invalid demo event.');
  const account=book.accounts[user];
  let order=book.orders.find(o=>o.id===id);
  if(type==='list'){
   if(!valid(skin)||!has(account,skin)||listing(book,user,skin))throw Error('Choose an unlisted skin you own.');
   if(want===0){
    if(!Number.isSafeInteger(cents)||cents<1||cents>999999)throw Error('Enter a price from $0.01 to $9,999.99.')
   }else if(cents!==0||!valid(want)||has(account,want))throw Error('Choose a skin you don’t own.');
   order={seller:user,skin,cents,want,id:book.next++};
   book.orders.unshift(order)
  }else{
   if(!order)throw Error('Listing no longer available.');
   if(type==='cancel'){
    if(order.seller!==user)throw Error('Only the seller can cancel.')
   }else if(type==='take'){
    const issue=blocked(book,user,order);
    if(issue)throw Error(issue);
    const seller=book.accounts[order.seller];
    seller.skins=seller.skins.filter(i=>i!==order.skin);
    account.skins.unshift(order.skin);
    if(order.want){
     account.skins=account.skins.filter(i=>i!==order.want);
     seller.skins.unshift(order.want)
    }else{
     account.cents-=order.cents;seller.cents+=order.cents
    }
   }else throw Error('Unknown action.');
   book.orders=book.orders.filter(o=>o!==order);
   // A player who just received a skin no longer needs other offers requesting it.
   if(type==='take'){
    book.orders=book.orders.filter(o=>{
     if(!o.want||!has(book.accounts[o.seller],o.want))return true;
     book.history.unshift({...o,type:'expired',user:o.seller,at});
     return false
    })
   }
  }
  book.history.unshift({...order,user,type,at});
  return order
 }
 function replay(events){
  const book=start();
  for(const event of events)apply(book,event);
  return book
 }
 return {players,price,listing,blocked,start,apply,replay}
})();
if(typeof module!=='undefined')module.exports=DemoTrades;
