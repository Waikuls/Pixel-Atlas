const assert=require('node:assert/strict');
const rules=require('./kit/game/transport.js');
const go=require('./go.cjs');
for(const [n,share] of [[0,120],[1,40],[2,30],[3,12],[49,12]]){
 assert.equal(Array.from({length:120},(_,i)=>rules.domesticSlot(n,i)).filter(Boolean).length,share);
}
for(const id of ['airport','shipyard']){
 for(const d of [600,1200,3000,12000,30000]){
  const intl=rules.quote(id,d,false),local=rules.quote(id,d,true);
  assert.equal(intl.net,intl.gross-intl.costs);
  assert.equal(local.net,local.gross-local.costs);
  assert.equal(local.net,Math.round(intl.net*.3));
  assert(intl.net>0&&local.net>0&&intl.duration===intl.loading+intl.travel);
  assert(intl.net*60/intl.duration<150);
 }
}
go(async p=>{
 const data=await p.evaluate(()=>{
  const check=(ok,msg)=>{if(!ok)throw Error(msg)};
  function start(province='Queensland'){
   const r=all.find(r=>r.n===province);
   choose(r,false);capture();clearInterval(incomeClock);
   check(rivals.length===49,'Expected the player and 49 simulated countries');
   // Isolate delivery accounting from the bot clock. Fund completed,
   // geographically valid terminals without changing the starting balance.
   clearInterval(matchClock);
   for(const [i,p] of rivals.entries()){
    for(const id of ['shipyard','airport']){
     if(id==='airport'&&i%3!==2)continue;
     const lot=botLot(p,id);
     if(!lot)continue;
     p.plan={...lot,end:0};p.treasury+=balance.build[id];
     check(finishBotBuilding(p,0),'Build partner terminal');
    }
   }
   treasury=80000;tech.shipyard=1;return r;
  }
  function build(r,id,moving,origin){
   site=r;kind=id;beginPlacement();trip=null;
   check(placement?.center,'No placement for '+id+' in '+r.n);
   if(moving){
    const plan=placement.center;
    cancelPlacement();site=origin;beginPlacement(moving);
    commitBuilding(plan);
   }else placeAtCenter();
   trip=null;
   check(!placement,'Failed to commit '+id);
   return sites.get(r.id).at(-1);
  }
  function tick(seconds){
   lastIncome=performance.now()-seconds*1000;settleIncome();
  }
  const summary=[];
  for(const id of ['shipyard','airport']){
   const r=start();
   check(cargo.services.size===0,'No trade before building');
   if(id==='shipyard'){
    check(!!lotError(all.find(r=>r.n==='Colorado'),{x:0,y:0},id),'Inland shipyard');
    check(!!lotError(r,{x:r.x/4,y:r.y/4},id),'Too far from coastal dock');
   }
   const b=build(r,id),s=cargo.services.get(b),t=s.trip;
   check(t?.to.partner&&t.to.b.id===id&&t.distance>=cargo.minimum[id],'Same terminal type on a foreign route');
   if(id==='shipyard')check(t.path.length>1&&t.path.every(pt=>!cam.isLand(pt.x,pt.y)),'All sea steps are navigable');
   const ships=tech.ships,partner=t.to.partner,initial=treasury,foreign=partner.treasury,rate=income();
   tick(t.duration-1);
   check(!cargo.earned&&!partner.deliveryGold&&treasury===initial+Math.floor(rate*(t.duration-1)/60),'No payout before arrival');
   tick(1);
   check(cargo.delivered===1&&cargo.earned===t.net&&partner.treasury===foreign+t.net&&partner.deliveryGold===t.net,'Equal bilateral settlement');
   check(treasury===initial+Math.floor(rate*t.duration/60)+t.net,'No duplicate per-minute income');
   check(ships===Number(id==='shipyard')&&tech.ships===ships&&troops===startingTroops,'Civil freight leaves units alone');
   const interrupted=s.trip;
   tick(interrupted.duration-1);
   openDiplomacy(interrupted.to.partner);el('war').click();el('warConfirm').click();el('closeDiplomacy').click();
   tick(1);check(s.trip!==interrupted&&cargo.delivered===1&&s.trip?.to.partner!==interrupted.to.partner,'War cancels before settlement');
   const next=s.trip;
   tick(next.end-cargo.clock-1);
   const other=all.find(r=>r.n==='Western Australia');
   claim(other);build(other,id,b,r);tick(1);
   check(s.trip!==next&&cargo.delivered===1,'Move aborts stale payment');
   for(const p of rivals)p.war=true;
   cargo.sync();
   check(!s.trip,'No trips when all destinations unavailable');
   const otherType=id==='airport'?'shipyard':'airport';
   build(r,otherType);
   check(!s.trip,'No flight to a shipyard or ship to an airport');
   const second=build(r,id);
   const domestic=[s,cargo.services.get(second)].filter(a=>a.trip);
   check(domestic.length===1&&!domestic[0].trip.to.partner,'One active domestic lane');
   const local=domestic[0].trip;
   const cash=treasury,amount=cargo.earned;
   const [expected]=balance.credit(cash,remainder,income(),local.duration);
   tick(local.duration);
   check(cargo.earned===amount+local.net&&treasury===expected+local.net,'Domestic owner credited once');
   check(domestic[0].trip===null,'Other end gets the return slot');
   summary.push([id,Math.round(t.distance),t.net,local.net]);
   report(false);
   check(!cargo.services.size&&!cargo.delivered&&!cargo.earned&&el('cargoOpen').hidden,'Restart clears all routes');
   const same=start();
   for(const p of rivals)p.war=true;
   build(same,id);build(same,id);tick(600);
   check(!cargo.delivered&&[...cargo.services.values()].every(s=>!s.trip),'Nearby terminals must remain idle, even without foreign partners');
   report(false);
  }
  // Capture is a separate scenario: the acquired terminal now earns its own income.
  for(const id of ['shipyard','airport']){
   const r=start(),s=cargo.services.get(build(r,id)),target=s.trip.to.partner;
   const dest=target.region;
   claim(dest);
   check(!rivals.includes(target)&&s.trip?.to.partner!==target,'Captured destination removed');
   const terminal=sites.get(dest.id).find(b=>b.id===id);
   check(cargo.services.has(terminal)&&!s.foreign.some(v=>v.to.partner===target),'Acquired a working terminal');
   report(false);
  }
  // A rival that loses its capital may keep playing from an inland province.
  for(const id of ['shipyard','airport']){
   const r=start(),service=cargo.services.get(build(r,id)),old=service.trip;
   const partner=old.to.partner,inland=all.find(a=>!a.port&&!owned.has(a.id)&&!rivalAt(a));
   partner.provinces.add(inland.id);
   partner.deliveryGold=17;
   claim(partner.region);
   check(rivals.includes(partner)&&partner.region===inland&&!partner.buildings.length&&!partner.hub,'Move capital without duplicating terminals');
   check(partner.deliveryGold===17,'Keep prior delivery revenue on relocation');
   check(service.trip!==old&&!service.foreign.some(v=>v.to.b===old.to.b),'Retire route to old capital');
   report(false);
  }
  // Compare two hours of operations with one terminal of each kind.
  // This clock starts when both are built and excludes research expenses.
  const payback=[];
  for(const province of ['Queensland','California','Guangdong']){
   const r=start(province);
   const account={};
   for(const id of ['shipyard','airport']){
    build(r,id);account[id]={earned:0,minutes:null};
   }
   while(cargo.clock<7200){
    const flights=[...cargo.services.values()].map(s=>s.trip);
    const next=Math.min(7200,...flights.map(t=>t.end));
    cargo.advance(next-cargo.clock);
    for(const t of flights){
     if(t.end!==next)continue;
     const id=t.from.b.id,v=account[id];
     v.earned+=t.net;
     if(!v.minutes&&v.earned>=balance.build[id])v.minutes=Math.round(next/60);
    }
   }
   check(cargo.earned===account.airport.earned+account.shipyard.earned,'Income by terminal');
   for(const v of Object.values(account))check(v.minutes>=30&&v.minutes<=90,'Capital payback in '+province);
   payback.push([province,account.shipyard.minutes,account.airport.minutes]);
   report(false);
  }
  function simulate(split){
   const r=start();build(r,'airport');build(r,'shipyard');
   const begin=performance.now();
   if(split)for(let i=0;i<120;i++)tick(60);else tick(7200);
   const result=[cargo.earned,cargo.delivered,treasury,rivals.reduce((n,p)=>n+p.deliveryGold,0)];
   check(rivals.every(p=>p.treasury===balance.initial+p.deliveryGold),'Check all 49 partner ledgers');
   check(result[0]===result[3],'Foreign total matches all partners');
   check(performance.now()-begin<10000,'Simulation stalled');
   report(false);return result;
  }
  const large=simulate(false),small=simulate(true);
  check(String(large)===String(small),'Background settlement must match one-minute ticks');
  start();
  const r=capital;
  build(r,'shipyard');build(r,'airport');
  return {summary,large,payback};
 });
 await p.click('#cargoOpen');
 assert.equal(await p.textContent('#cargoActive'),'2 / 2');
 await p.click('.seaCard .cargoTrack');
 assert.match(await p.textContent('#trackTitle'),/Queensland → /);
 await p.click('#trackDetails');
 await p.setViewportSize({width:390,height:800});
 await p.click('.airCard .cargoTrack');
 await p.click('#stopTracking');
 await p.click('#ledgerButton');
 await p.click('#ledgerRoutes');
 assert.equal(await p.locator('#cargoList article').count(),2);
 assert(await p.evaluate(()=>el('cargoBoard').scrollWidth<=el('cargoBoard').clientWidth));
 console.log('Cargo routing, distance, bilateral receipts, cancellation and two-hour settlement passed',data);
},'province-map.html');
