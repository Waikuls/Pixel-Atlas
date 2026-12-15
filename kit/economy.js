'use strict';
// Free cosmetics only. These balances never authorize wallet transactions.
const Economy={
 ticket:300,
 prices:[0,600,1200,2400,4800,9000],
 seconds:2*60*60,
 rewardText:'Win 500 coins. On defeat, earn 2 coins per province captured after your starting province, up to 100 coins. Ties and early exits pay no match coins.',
 goal(total){return Math.ceil(total*80/100)},
 outcome({taken,best,time},total){
  const target=this.goal(total);
  if(taken>=target)return 'win';
  if(best>=target)return 'loss';
  if(time<this.seconds)return 'quit';
  return taken===best?'draw':taken>best?'win':'loss'
 },
 reward(taken,outcome){
  const xp=Math.min(30, Math.floor(taken/5)*5);
  const captured=Math.max(0,taken-1);
  const coins=outcome==='win'?500:outcome==='loss'?Math.min(100,captured*2):0;
  return {coins,xp:xp+(outcome==='win'?40:0)}
 },
 redeem(state,n){
  if((n!==1&&n!==5)||state.coins<n*this.ticket||!Number.isSafeInteger(state.tickets+n))return false;
  state.coins-=n*this.ticket;state.tickets+=n;
  return true
 },
 buy(state,skins,i){
  if(!Number.isSafeInteger(i)||skins[i]?.index!==i||state.owned.includes(i))return false;
  const price=this.prices[skins[i].rank];
  if(!price||state.coins<price)return false;
  state.coins-=price;state.owned.push(i);
  return true
 }
};
if(typeof module!=='undefined'&&module.exports)module.exports=Economy;
