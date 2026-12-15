const assert=require('node:assert/strict'),go=require('./go.cjs');
const Economy=require('./kit/economy.js');
assert.equal(Economy.seconds,7200);
assert.equal(Economy.goal(2955),2364);
assert.equal(Economy.goal(2956),2365);
for(const [taken,best,time,outcome,coins] of [
 [2363,1,7199,'quit',0],[2364,1,30,'win',500],[1,2364,30,'loss',0],
 [1,100,7200,'loss',0],[2,100,7200,'loss',2],[11,100,7200,'loss',20],
 [50,100,7200,'loss',98],[51,100,7200,'loss',100],[99,100,7200,'loss',100],
 [51,50,7200,'win',500],[49,50,7200,'loss',96],[50,50,7200,'draw',0]
]){
 const result=Economy.outcome({taken,best,time},2955);
 assert.equal(result,outcome);
 assert.equal(Economy.reward(taken,result).coins,coins);
}
go(async p=>{
 // Keep the accelerated rounds within a single daily mission period.
 await p.clock.install({time:new Date(2026,0,2,1)});
 const score=()=>p.evaluate(()=>[st.coins,st.xp,st.rounds,st.wins,st.count.play||0,st.count.win||0]);
 const [coins,xp]=await score();
 assert.deepEqual([coins,xp,await p.evaluate(()=>st.tickets)],[0,0,1]);
 await p.click('#start');
 const game=await (await p.waitForSelector('#match')).contentFrame();
 await game.waitForSelector('#leave');
 const click=id=>game.click('#'+id);
 const held=async()=>Number((await game.textContent('#owned')).replaceAll(',',''));
 assert.equal(await game.textContent('#goal'),'2,364');
 async function plant(){
  await game.fill('#search','Chiang Mai');
  await game.locator('#results button').first().click();
  await click('confirm');
  assert.equal(await game.textContent('#owned'),'1');
 }
 async function seed(count){
  // Keep each rival and the next adjacent target untouched.
  await game.evaluate(n=>{
   for(const r of all){
    if(owned.size>=n)break;
    if(!front.has(r.id)&&!rivalAt(r))owned.add(r.id);
   }
   update();
  },count);
  assert.equal(await held(),count);
 }
 async function dispatchOne(){
  await click('near');
  await game.locator('#frontier button').first().click();
  assert.equal(await game.textContent('#confirm'),'Send troops · 200');
  await click('confirm');
  return game.evaluate(()=>Math.ceil([...missions.values()][0].duration));
 }
 async function checkEnd(heading,amount,rounds){
  await game.waitForFunction(h=>dialog.open&&el('heading').textContent===h,heading);
  await p.waitForFunction(n=>st.rounds===n,rounds);
  const total=(await game.textContent('#explanation')).match(/^Round total\s+(\d+) coins\b/m);
  assert(total,'Missing Round total in match summary');
  assert.equal(Number(total[1]),amount);
  assert.equal(await game.evaluate(()=>missions.size),0);
  await p.keyboard.press('Escape');
  assert(await game.isVisible('#question'));
 }
 async function again(){
  await game.click('button[value=cancel]');
  await game.waitForFunction(()=>!capital&&!finished);
  assert.equal(await game.isVisible('#remaining'),false);
 }
 await click('help');
 for(const term of ['80%','two hours','500 coins','2 coins','100 coins'])assert((await game.textContent('#explanation')).includes(term),term);
 await click('yes');
 await p.clock.fastForward(7200000);
 assert.equal(await game.isVisible('#remaining'),false);
 await plant();
 assert.match(await game.textContent('#remaining'),/^0[12]:/);
 await p.clock.fastForward(31000);
 await dispatchOne();
 await click('restart');
 assert.match(await game.textContent('#explanation'),/Pending captures will be cancelled.*no match coins/);
 await click('yes');
 await p.waitForFunction(()=>st.rounds===1);
 assert.deepEqual(await score(),[coins,xp,1,0,0,0]);
 assert.equal(await game.evaluate(()=>missions.size),0);
 await plant();
 await p.clock.fastForward(46001);
 assert(await game.evaluate(()=>rivals.some(p=>p.provinces.size>1)));
 await click('help');
 await p.clock.fastForward(7200000);
 await checkEnd('Defeat',0,2);
 const loss=await p.evaluate(()=>st.records[0]);
 assert.equal(loss.time,7200);
 assert.equal(loss.taken,1);
 assert(loss.best>1);
 assert.deepEqual(await score(),[0,0,2,0,0,0]);
 for(const [count,payout,rounds,balance,totalXp] of [[11,20,3,20,10],[51,100,4,120,40]]){
  await again();
  await plant();
  await seed(count-1);
  await p.clock.fastForward((await dispatchOne())+100);
  assert.equal(await held(),count);
  await p.clock.fastForward(7200000);
  await checkEnd('Defeat',payout,rounds);
  const record=await p.evaluate(()=>st.records[0]);
  assert.deepEqual([record.time,record.taken,record.coins],[7200,count,payout]);
  assert(record.best>count);
  assert.deepEqual(await score(),[balance,totalXp,rounds,0,1,0]);
 }
 await again();
 await plant();
 await seed(2363);
 assert.equal(await game.textContent('#owned'),'2,363');
 assert(!await game.isVisible('#question'));
 const duration=await dispatchOne();
 await p.clock.fastForward(duration+100);
 await checkEnd('Victory',500,5);
 assert.equal(await held(),2364);
 assert.deepEqual(await score(),[620,110,5,1,1,1]);
 // Replaying the same result must not pay twice.
 await game.evaluate(()=>parent.postMessage({type:'lobby-result',exit:false,round:roundData()},'*'));
 await p.clock.fastForward(1000);
 assert.deepEqual(await score(),[620,110,5,1,1,1]);
 await again();
 await plant();
 await seed(210);
 await p.clock.fastForward(7200000);
 await checkEnd('Victory',500,6);
 assert.equal(await game.textContent('#remaining'),'00:00:00');
 assert.deepEqual(await score(),[1120,180,6,2,1,1]);
 await again();
 await plant();
 await game.evaluate(()=>{for(const p of rivals)p.nextTurn=Infinity});
 await p.clock.fastForward(7200000);
 await checkEnd('Draw',0,7);
 await click('yes');
 await p.waitForSelector('#start');
 const final=[1120,180,7,2,1,1];
 assert.deepEqual(await score(),final);
 await p.reload();
 await p.waitForSelector('#load',{state:'hidden'});
 assert.deepEqual(await score(),final);
 assert.deepEqual(await p.evaluate(()=>st.records.map(r=>[r.outcome,r.coins])),[
  ['draw',0],['win',500],['win',500],['loss',100],['loss',20],['loss',0],['quit',0]
 ]);
 await p.click('[data-act=quests]');
 for(const id of ['play','win']){
  const claim=p.locator('[data-act="claim:'+id+'"]');
  await claim.click();
  assert(await claim.isDisabled());
 }
 assert.equal((await score())[0],1370);
 console.log('Rewards OK: 2h, 80%, bots, pending orders, win, loss, draw, quit, replay, reload, daily missions');
});
