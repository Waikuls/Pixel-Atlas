const assert=require('node:assert/strict'),go=require('./go.cjs');
go(async p=>{
 await p.emulateMedia({reducedMotion:'reduce'});
 assert.equal(await p.getAttribute('[data-skill="normal"]','aria-pressed'),'true');
 const stats={};
 for(const difficulty of ['easy','normal','hard']){
  const selector='[data-skill="'+difficulty+'"]';
  await p.click(selector);
  assert.equal(await p.getAttribute(selector,'aria-pressed'),'true');
  stats[difficulty]=await p.evaluate(difficulty=>{
   const check=(ok,msg)=>{if(!ok)throw Error(difficulty+' · '+msg)};
   const start=()=>{
    choose(all.find(r=>r.n==='Chiang Mai'),false);capture();
    clearInterval(matchClock);clearInterval(incomeClock);
   };
   // Advance the match clock without waiting in real time for a bot to save up.
   const tick=second=>{
    started=performance.now()-second*1000;
    wallStart=Date.now()-second*1000;
    tickMatch();
   };
   start();
   check(el('botSettings').hidden&&rivals.length===49,'Difficulty locks at flag placement');
   const sameStart=q=>q.style===botStyles[difficulty]&&q.provinces.size===1&&q.provinces.has(q.region.id)&&
    q.treasury===treasury&&q.civilians===civilians&&q.power===troops&&botRate(q)===income()&&
    !q.buildings.length&&!q.hub&&!q.ships&&!q.plan&&!q.routes.size&&
    Object.entries(diplomacy.newStock()).every(([k,v])=>q.stock[k]===v);
   check(rivals.every(sameStart)&&!builtLots.size,'All bots start with the same assets as the player');
   const bot=rivals[0];
   tick(5);
   check(rivals.every(q=>q.treasury===balance.credit(balance.initial,0,income(),5)[0]&&!q.buildings.length),'Same initial income');
   let t=5;
   while(!bot.plan&&t<180)tick(++t);
   const plan=bot.plan;
   check(plan&&!bot.buildings.length&&bot.treasury>=balance.price(plan.id,0),'First plan is funded and takes time');
   openDiplomacy(bot);
   tick(plan.end-1);
   check(el('botPlan').textContent.includes(structures[plan.id][0])&&el('botProgress').value>0&&el('botProgress').value<1,'Live plan in diplomacy');
   check(!bot.buildings.length&&!el('botLots').childElementCount,'No finished building before the deadline');
   el('watchBot').click();
   check(!el('diplomacy').open&&buildingLayout().get(plan)?.partner===bot,'Watch the planned lot on the map');
   const [cash]=balance.credit(bot.treasury,bot.remainder,botRate(bot),1);
   const cost=balance.price(plan.id,0);
   tick(plan.end);
   const b=bot.buildings[0];
   check(b?.id===plan.id&&!lotError(regions[b.region],b,b.id,b)&&bot.treasury===cash-cost,'One legal building and one payment');
   check(buildingLayout().get(b)?.partner===bot,'Finished building on the map');
   openDiplomacy(bot);
   check(el('botLots').childElementCount===1&&el('botLots').textContent.includes(structures[b.id][0]),'Completed lot listed');
   el('botLots').firstChild.click();
   check(selected?.id===b.region,'Building shortcut locates the correct province');
   tick(600);
   const territory=rivals.reduce((n,q)=>n+q.provinces.size,0);
   check(rivals.every(q=>q.treasury>=0&&q.power>=0&&q.civilians>=0),'No negative balances');
   if(difficulty==='normal'){
    tick(3600);
    const owner=rivals.find(q=>q.buildings.some(b=>b.id==='house'&&b.level>1&&q.buildings.some(x=>x.region!==b.region)));
    check(owner,'A developed country with several built provinces');
    const r=regions[owner.buildings.find(b=>b.id==='house'&&b.level>1).region];
    const acquired=owner.buildings.filter(b=>b.region===r.id);
    const kept=owner.buildings.filter(b=>b.region!==r.id);
    settleIncome();
    const before=civilians,budget=treasury;
    const residents=acquired.reduce((n,b)=>n+(b.id==='house'?250*b.level:0),0);
    claim(r);
    const lots=sites.get(r.id);
    check(lots?.length===acquired.length&&acquired.every(a=>lots.some(b=>b.id===a.id&&b.x===a.x&&b.y===a.y&&b.level===a.level)),'Keep building types, locations and levels');
    check(kept.length===owner.buildings.length&&kept.every(b=>owner.buildings.includes(b)),'Other provinces keep their buildings');
    check(civilians===before+500+residents&&treasury===budget,'Acquired housing is active and free');
    claim(r);
    check(civilians===before+500+residents&&sites.get(r.id).length===acquired.length,'No duplicate rewards');
    const other=regions[kept[0].region],lost=kept.filter(b=>b.region===other.id);
    clearProvince(other);
    check(fallout.has(other.id)&&!rivalAt(other)&&!sites.has(other.id)&&
     lost.every(b=>!builtLots.has(b))&&lots.every(b=>builtLots.has(b))&&
     civilians===before+500+residents,'Clearing a bot province frees its lots without transferring buildings');
   }
   report(false);
   check(!capital&&!rivals.length&&!sites.size&&!builtLots.size&&!cargo.services.size&&!el('botSettings').hidden,'Clean restart');
   if(difficulty==='normal'){
    // Capture before completion must cancel a queued build, even if the bot survives.
    start();tick(plan.end-1);
    const owner=rivals[0],draft=owner.plan;
    check(draft&&owner.provinces.size>1,'Pending build in an active country');
    claim(regions[draft.region]);tick(plan.end+1);
    check(owned.has(draft.region)&&!sites.has(draft.region)&&!owner.buildings.some(b=>b.region===draft.region),'No transfer of unfinished buildings');
    report(false);
    // Resume after both deadlines. Only the order that finished after the
    // house was completed should receive it.
    for(const offset of [-1,1]){
     start();
     const bot=rivals[0],r=bot.region;
     started=performance.now()-180000;lastIncome=started;wallStart=Date.now()-180000;
     settleThrough((plan.end-3)*1000);
     check(bot.plan?.end===plan.end,'Construction underway before pause');
     choose(r,false);capture();
     const m=missions.get(r.id);
     check(m,'Live capture order');
     m.start=started+(plan.end+offset)*1000-m.duration;
     settleIncome();
     const transferred=!!sites.get(r.id)?.some(b=>b.id===plan.id);
     check(owned.has(r.id)&&transferred===(offset>0),'Apply capture and construction in deadline order');
     report(false);
    }
   }
   return {firstBuilding:plan.end,territory};
  },difficulty);
 }
 assert(stats.easy.firstBuilding>stats.normal.firstBuilding&&stats.normal.firstBuilding>stats.hard.firstBuilding);
 assert(stats.easy.territory<stats.normal.territory&&stats.normal.territory<stats.hard.territory);
 // Foreign airports open during the hour. A suspended tab must not pay
 // deliveries for the time before the first destination was built.
 await p.click('[data-skill="normal"]');
 const [jump,live]=await p.evaluate(()=>[3600,1].map(step=>{
  choose(all.find(r=>r.n==='Queensland'),false);capture();
  clearInterval(matchClock);clearInterval(incomeClock);
  site=capital;kind='airport';treasury=balance.build.airport;beginPlacement();placeAtCenter();
  if(cargo.services.size!==1||cargo.airPartner())throw Error('Expected one idle player airport');
  started=Math.floor(started);lastIncome=started;
  for(let t=step;t<=3600;t+=step){
   advanceRivals(t*1000,goal);
   creditIncome(started+t*1000);
  }
  const result={treasury,remainder,earned:cargo.earned,delivered:cargo.delivered,
   bots:rivals.map(q=>({id:q.id,treasury:q.treasury,remainder:q.remainder,deliveryGold:q.deliveryGold,
    civilians:q.civilians,power:q.power,ships:q.ships,provinces:[...q.provinces],buildings:q.buildings,
    plan:q.plan,training:q.training,target:q.order?.to.id,nextTurn:q.nextTurn}))};
  report(false);
  return result;
 }));
 assert(live.delivered>0&&live.earned>0);
 assert.equal(live.bots.length,49);
 assert.equal(live.bots.reduce((sum,b)=>sum+b.deliveryGold,0),live.earned);
 assert.deepEqual(jump,live,'One hour of catch-up must match one-second ticks');
 console.log('One-hour bot and cargo settlement matched',live.delivered,'deliveries,',live.earned,'gold');
 console.log('Bot starts, difficulty, live building, spending, capture and restart passed',stats);
},'province-map.html');
