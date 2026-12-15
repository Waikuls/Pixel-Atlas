const go=require('./go.cjs'),assert=require('node:assert/strict');
const prices=require('./kit/game/balance.js');

assert.deepEqual([0,1,2,3,4,5,6,100].map(n=>prices.price('house',n)),[660,858,1056,1254,1452,1650,1650,1650]);
assert.deepEqual([1,2,3,4,5,6,100].map(n=>prices.upgrade(1,n)),[100,130,160,190,220,250,250]);
assert.equal(prices.upgrade(2,100),1000);
assert.equal(prices.price('mine',0),1560);
assert.equal(prices.captureTroops,200);
for(const fn of [prices.bonus,prices.freight]){
 assert(fn(350)>fn(349));
 const rate=fn(7);
 let paid=[0,0];
 for(let i=0;i<7200;i++)paid=prices.credit(...paid,rate,1);
 assert.deepEqual(paid,prices.credit(0,0,rate,7200));
}

go(async p=>{
 const result=await p.evaluate(()=>{
  const check=(ok,description)=>{if(!ok)throw new Error(description)};
  function start(name){
   const region=all.find(r=>r.n===name);
   choose(region,false);capture();clearInterval(incomeClock);
   check(capital===region&&rivals.length===49,'New round');
   cam.set(region.x/4,region.y/4,20);
   return region;
  }
  // Mature border-trade scenarios need real depots. These fixtures put the
  // factory on the closest legal lot to the player on the foreign side.
  function depot(p){
   const plan=findLot(p.region,'factory',null,{x:capital.x/4,y:capital.y/4});
   check(plan,'Depot fits in '+p.region.n);
   p.plan={id:'factory',level:1,region:p.region.id,...plan.point,end:0};
   p.treasury+=balance.build.factory;
   check(finishBotBuilding(p,0),'Build depot');
   return p.hub;
  }
  function advance(seconds){
   lastIncome=performance.now()-seconds*1000;
   settleIncome();
  }
  function put(id,x,y,moving,touch=false){
   site=capital;kind=id;beginPlacement(moving);trip=null;
   const pos=cam.worldToScreen(x,y);
   const plan=planBuilding(pos.x,pos.y);
   check(!plan.error,id+' at '+x+', '+y+' — '+plan.error);
   const before=infrastructure.preview(plan);
   buildingClick(pos.x,pos.y,touch);
   if(touch){
    check(placement?.pin&&!el('placeCenter').disabled,'Touch point pinned');
    el('placeCenter').click();trip=null;
   }
   check(!placement,'Construction complete');
   check(Math.abs(before.total-income())<.001,'Preview matches actual income');
   return sites.get(plan.region.id).at(-1);
  }
  start('Chiang Mai');
  const [first,second]=[...front].map(id=>regions[id]).filter(r=>!rivalAt(r));
  troops=captureCost-1;treasury=50000;choose(first,false);
  check(el('confirm').disabled,'Money cannot replace missing troops');
  capture();
  check(!missions.size&&treasury===50000&&troops===captureCost-1,'Rejected dispatch leaves both accounts alone');
  troops=400;treasury=0;update();
  check(!el('confirm').disabled&&el('confirm').textContent==='Send troops · 200','Empty treasury is allowed');
  el('confirm').click();
  check(missions.size===1&&forceSize(0)===200&&treasury===0,'First order uses only troops');
  choose(second,false);advance(1);
  check(el('confirm').textContent==='Send troops · 200'&&!el('confirm').disabled,'Income tick leaves order unchanged');
  treasury=12345;el('confirm').click();
  check(missions.size===2&&forceSize(0)===0&&treasury===12345,'Pending orders never increase or charge a fee');
  report(false);
  const r=start('Colorado'),x=r.x/4,y=r.y/4;
  check(treasury===120&&Object.keys(structures).every(id=>buildPrice(id)>treasury),'Save for every building');
  openBuildings(false,r);
  check(el('construct').disabled&&el('savingsTime').textContent==='Funds in 1:30','House starting wait');
  advance(89);
  check(el('construct').disabled&&treasury===654&&savingsTime(buildPrice('house'))==='0:01','House blocked through 89 s');
  advance(1);
  check(!el('construct').disabled&&treasury===660&&el('savings').hidden,'House ready at 90 s');
  selectDesign('airport');
  check(el('construct').disabled&&savingsTime(buildPrice('airport'))==='13:30','Remaining wait for airport');
  advance(809);
  check(el('construct').disabled&&treasury===5514,'Airport blocked through 14:59');
  el('construct').click();check(!placement,'Cannot start unpaid construction');
  advance(1);
  check(!el('construct').disabled&&treasury===5520,'Airport ready at 15:00');
  workshop.close();
  const a=put('house',x,y),b=put('house',x+6,y);
  const rate=income();
  cam.set(x,y,8.25);
  const marker=buildingLayout().get(a);
  check(marker.side>=40&&buildingAtScreen(marker.x+17,marker.y).item===a,'Larger clickable icon at province zoom');
  cam.set(x,y,3);
  check(buildingLayout().get(a).count===2,'Overview groups nearby buildings');
  cam.set(x,y,cam.max);
  check(buildingLayout().get(a).side>=96&&income()===rate&&infrastructure.radius===8,'Zoom changes only the art');
  cam.set(x,y,20);
  check(infrastructure.links()===1&&infrastructure.bonus()===32,'One domestic pair');
  put('house',x+12,y,null,true);
  check(infrastructure.links()===2&&treasury===2946,'Chain A-B-C with no A-C link');
  check(buildPrice('mine')===1560&&buildPrice('house')===1254&&upgradeCost(a)===160,'Type-specific prices');
  openBuildings(false,r,a);el('upgradeSite').click();workshop.close();
  check(treasury===2786&&a.level===2&&civilians===6000&&copies('house')===3,'Upgrade price, level and population');
  put('house',x+6,y);
  check(treasury===2626&&b.level===2&&infrastructure.links()===2,'Overlay upgrades once');
  put('house',x+20,y,b);
  check(treasury===2626&&infrastructure.links()===1&&copies('house')===3,'Free move and inclusive radius');
  put('house',x+20.25,y,b);
  check(infrastructure.links()===0,'Outside the radius');
  advance(14400);
  // A dense 5 x 4 group has more than a hundred unique pairs.
  for(let i=0;i<20;i++)put('mine',x-9+(i%5)*2.75,y+3+Math.floor(i/5)*2);
  check(infrastructure.links()>100&&copies('mine')===20,'No domestic link cap');
  const dense=infrastructure.links();
  cam.set(x,y,8.25);
  check([...buildingLayout().values()].every(m=>m.side>=32),'Minimum size at province zoom');
  check(infrastructure.links()===dense,'Zoom keeps the same network');
  report(false);
  check(!infrastructure.links()&&!infrastructure.routes()&&!treasury&&!remainder,'Reset');
  start('Montana');advance(600);
  const partner=rivals[0],hub=depot(partner);
  check(partner.region.cc==='CAN','Adjacent country');
  cam.set(hub.x,hub.y+6,24);
  const house=put('house',hub.x,hub.y+5,null,true);
  check(infrastructure.freight()===24&&partner.routes.size===1,'First international link');
  advance(60);
  check(partner.receipts===24&&partner.treasury===144&&treasury===3060+362+24,'Both treasuries paid');
  put('house',hub.x,hub.y+10,house);
  check(!partner.routes.size&&!infrastructure.freight(),'Move outside trade radius');
  advance(60);
  check(partner.receipts===24&&treasury===3060+2*362+24,'Both trade payments stopped');
  put('house',hub.x,hub.y+5,house);
  put('mine',hub.x+4,hub.y+4);
  check(partner.routes.size===2&&infrastructure.freight()===38.04,'Multiple routes to one partner');
  const cash=treasury;
  advance(6000);
  check(partner.receipts===3828&&treasury-cash===(362+32)*100+3804,'Fractional bilateral settlement');
  const pos=cam.worldToScreen(hub.x,hub.y);
  clickAt(pos.x,pos.y);
  check(el('diplomacy').open&&el('freightStatus').textContent.includes('38.04/min each'),'Depot inspection');
  el('war').click();el('warConfirm').click();
  const after=treasury;
  advance(60);
  check(partner.war&&infrastructure.freight()===0&&partner.receipts===3828&&treasury-after===394,'War stops freight only');
  el('closeDiplomacy').click();report(false);
  start('Chiang Mai');depot(rivals[0]);advance(90);
  site=capital;kind='house';beginPlacement();placeAtCenter();trip=null;
  check(infrastructure.routes()>0,'Asian border trade via center placement');
  const other=rivals.find(p=>p.routes.size);
  claim(other.region);
  check(!rivals.includes(other)&&!infrastructure.routes(),'Captured partner stops earning freight');
  report(false);
  start('Chiang Rai');depot(rivals[0]);depot(rivals[1]);advance(600);
  site=capital;kind='mine';beginPlacement();placeAtCenter();trip=null;
  const partners=rivals.filter(p=>p.routes.size);
  check(partners.length===2&&infrastructure.freight()===48,'Two partners at one building');
  advance(60);
  check(partners.every(p=>p.receipts===24)&&treasury===3720-1560+360+48,'Separate partner accounts');
  claim(partners[0].region);
  check(!rivals.includes(partners[0])&&partners[1].routes.has(sites.get(capital.id)[0]),'Second partner still connected');
  check(partners[1].routes.has(sites.get(partners[0].region.id)[0])&&infrastructure.freight()===balance.freight(2)&&buildPrice('mine')===2028,'Captured factory is a second active route');
  check(copies('factory')===1,'Acquired the former partner factory');
  const newSite=all.find(r=>r.n==='Colorado');claim(newSite);
  site=newSite;kind='mine';beginPlacement();placeAtCenter();trip=null;
  check(copies('mine')===2&&buildPrice('mine')===2496&&buildPrice('house')===660,'Count by owner across provinces');
  return {dense,partner:partner.region.cc,receipts:partner.receipts,partners:partners.map(p=>p.region.cc)};
 });
 console.log('Infrastructure, prices, moves, upgrades and bilateral freight passed',result);
},'province-map.html');
