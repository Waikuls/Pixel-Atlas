// Reproducible affordability model, not a combat or network simulation.
// Ten players per policy. Everyone shares the same finite pool of provinces.
// Each turn represents 15 seconds to choose and complete one action.
const assert=require('node:assert/strict'),rules=require('./kit/game/balance.js');
const minutes=120,world=2955,step=15;
const plans=[
 ['Dispersed',0,['house','mine','factory','camp','lab','airport']],
 ['Connected',6,['house','mine','factory','camp','lab','airport']],
 ['Dense',15,['house','mine','factory','camp','lab','airport']],
 ['Repeat',15,['camp','house','house','house','house','house']],
 ['Research',10,['house','camp','lab','factory','mine','airport','shipyard']]
];
const create=([strategy,links,buildings],i)=>{
 const research=strategy==='Research'?[...rules.research.gun,...rules.research.armor,...rules.research.shipyard,rules.produce.shipyard,...rules.research.tank,rules.produce.armor]:[];
 const counts={};
 const costs=buildings.map(id=>{
  counts[id]=(counts[id]||0)+1;
  return {id,price:rules.price(id,counts[id]-1)}
 });
 if(research.length)costs.splice(-1,0,...research.map(price=>({price})));
 return {strategy,i,links,costs,built:0,held:1,cash:rules.initial,rem:0,people:rules.population,troops:1000,edges:0,earned:0,paid:0}
};
function run(){
 const players=plans.flatMap(plan=>Array.from({length:10},(_,i)=>create(plan,i)));
 let unclaimed=world-players.length;
 const data=[];
 for(let time=0;time<minutes*60;time+=step){
  // The first six seats of each policy share one bilateral route.
  // Each paired seat is credited once, using the same count on both ends.
  for(let i=0;i<players.length;i+=2){
   const a=players[i],b=players[i+1];
   a.trade=b.trade=(a.i<6&&a.built&&b.built)?rules.freight(1):0;
  }
  // Rotate the first actor, so the final province isn't always reserved for seat 1.
  for(let j=0;j<players.length;j++){
   const p=players[(j+time/step)%players.length];
   const rate=rules.rate(p.people,p.edges,p.trade),previous=p.cash;
   [p.cash,p.rem]=rules.credit(p.cash,p.rem,rate,step);
   p.earned+=p.cash-previous;
   if((time/step+p.i)%11===0)continue;
   const item=p.costs[0];
   if(!item&&!unclaimed)continue;
   if(!item&&p.troops<rules.captureTroops){
    const trained=Math.min(500,p.people);
    p.troops+=trained;p.people-=trained;continue;
   }
   if(item){
    if(p.cash<item.price)continue;
    p.cash-=item.price;p.paid+=item.price;
    p.costs.shift();
    if(item.id){
     p.built++;p.edges=Math.min(p.links,p.built*(p.built-1)/2);
     if(item.id==='house')p.people+=250;
    }
   }else{
    p.held++;unclaimed--;p.people+=500;p.troops-=rules.captureTroops;
    if(p.strategy==='Research')p.troops+=40;
   }
  }
  const minute=(time+step)/60;
  if([10,30,60,90,120].includes(minute)){
   const result={minute,unclaimed};
   for(const [name] of plans)result[name]=players.filter(p=>p.strategy===name).reduce((n,p)=>n+p.held,0)/10;
   data.push(result)
  }
 }
 assert.equal(unclaimed+players.reduce((n,p)=>n+p.held,0),world);
 for(const p of players){
  assert.equal(p.cash,rules.initial+p.earned-p.paid);
  assert(p.cash>=0&&p.people>=0&&p.troops>=0);
 }
 console.table(data);
 for(const n of [1,2,3,4,5,6,7,12])console.log(n,'houses · build',rules.price('house',n-1),'· upgrade LV 1',rules.upgrade(1,n));
}
run();
