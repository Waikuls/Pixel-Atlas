'use strict';
const fallout=new Set(),strikePrice=6000;
function strikeBlock(r){
 if(!capital||!tech.nuclear||!hasBuilding('nuclear'))return 'Research and build a nuclear plant first';
 if(r===capital)return 'Your capital is protected';
 if(rivalAt(r)?.ally)return 'Allied province protected';
 if(missions.has(r.id))return 'Capture in progress';
 if(fallout.has(r.id))return 'Already cleared · Capture to restore';
 if(!tech.stockpile)return 'Produce a nuclear unit in Research';
 if(treasury<strikePrice)return 'Need '+formatCount(strikePrice-treasury)+' more';
}
function showStrike(r){
 const button=el('strike');
 button.hidden=!tech.nuclear||!hasBuilding('nuclear');
 if(button.hidden)return;
 const reason=strikeBlock(r);
 button.disabled=!!reason;
 button.textContent=reason||'Nuclear strike · '+formatCount(strikePrice)+' · Stock '+tech.stockpile;
}
el('strike').onclick=()=>{
 const r=regions[el('nationalStats').dataset.region];
 if(!r||strikeBlock(r))return;
 text('heading','Reset '+r.n+'?');
 text('explanation','Spend '+formatCount(strikePrice)+' and 1 nuclear unit. This province turns green and loses its owner and buildings. It must be captured again.');
 el('yes').previousElementSibling.hidden=false;
 text('yes','Confirm');
 el('yes').onclick=()=>{
  dialog.close();
  if(strikeBlock(r))return;
  settleIncome();
  treasury-=strikePrice;tech.stockpile--;
  el('nationalStats').closest('dialog').close();
  removeRival(r);
  if(owned.delete(r.id)){
   const lost=sites.get(r.id)||[];
   accrueResearch(performance.now());
   labCount-=lost.filter(b=>b.id==='lab').length;
   sites.delete(r.id);garrisons.delete(r.id);
   if(![...sites.values()].some(items=>items.some(maxLevel)))skill={};
   civilians=Math.max(100,civilians-provincePopulation-(policy.growth||0)-
    lost.filter(b=>b.id==='house').reduce((sum,b)=>sum+b.level*houseGrowth(),0));
   if(last===r)last=capital;
   front.clear();
   for(const id of owned)for(const adj of regions[id].adj)if(!owned.has(adj))front.add(adj);
  }
  fallout.add(r.id);
  publish('Nuclear',r.n+' · Control lost. Green provinces must be captured again.');
  choose(r);
 };
 dialog.showModal();
};
