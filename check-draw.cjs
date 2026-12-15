const go=require('./go.cjs'),assert=require('node:assert/strict');

async function testDraw(p){
 const click=act=>p.click('#inside [data-act="'+act+'"]');
 const reload=async()=>{
  await p.reload();
  await p.waitForSelector('#load',{state:'hidden'})
 };
 const names=()=>p.locator('.cast .person b').allTextContents();
 const balances=()=>p.evaluate(()=>[st.tickets,st.coins,st.count.draw||0]);
 assert.deepEqual(await p.evaluate(()=>[list[st.player].name,list[st.marshal].name,roster.filter(available).length]),['Arin','Dario',2]);
 await p.click('#commander');
 assert.equal((await names())[0],'Dario');
 assert.equal(await p.locator('.cast .locked').count(),8);
 await p.click('.cast [data-act="view:0"]');
 assert.equal(await p.locator('[data-act^="wear:"]').count(),0);
 await click('wardrobe:player');
 assert.equal((await names())[0],'Arin');
 assert.equal(await p.locator('.cast .locked').count(),8);
 assert.equal(await p.locator('.person.selected .free').innerText(),'Free');
 await click('close');

 // Old saves keep their inventory, but a skin cannot bypass a character lock.
 await p.evaluate(()=>{
  delete st.recruited;
  Object.assign(st,{player:60,marshal:1,owned:[1],worn:{alden:1},draws:[{i:1,dup:false}],motion:false});
  save()
 });
 await reload();
 assert.deepEqual(await p.evaluate(()=>{equip(1);equip(60);return [st.player,st.marshal,st.owned,st.draws.length]}),[54,24,[1],1]);
 await p.setViewportSize({width:390,height:844});
 await p.click('#commander');
 assert.equal((await names())[0],'Dario');
 await p.click('.suits [data-act="view:25"]');
 await click('draw:skins');
 await click('rates');
 assert.deepEqual(await p.locator('tbody td:nth-child(2)').allTextContents(),['82.895%','15%','2%','0.1%','0.005%']);
 assert.deepEqual(await p.evaluate(()=>{
  const counts=[0,0,0,0,0];
  for(let roll=0;roll<skinTotal;roll++)counts[skinTier(roll)]++;
  return counts
 }),[16579,3000,400,20,1]);
 await click('draw');
 // First unlocked character and first tier, followed by the same skin again.
 await p.evaluate(()=>{Math.random=()=>0});
 await click('pull:1');
 await click('wear:25');
 assert.equal(await p.evaluate(()=>st.marshal),25);
 await p.click('nav [data-act="draw"]');await click('pull:1');
 assert.match(await p.locator('.prize').innerText(),/Duplicate \+30 coins/);
 assert.deepEqual(await balances(),[13,1230,2]);
 await click('draw');await click('draw:characters');
 await click('pull:1');
 await p.click('.prize');
 assert.deepEqual((await names()).slice(0,2),['Dario','Alden']);
 await click('wear:0');
 await reload();
 assert.deepEqual(await p.evaluate(()=>[st.marshal,st.recruited,unlocked(list[1]),st.draws.length]),[0,['alden'],true,4]);
 await p.click('#commander');
 assert.deepEqual((await names()).slice(0,2),['Alden','Dario']);
 await click('close');
 await p.click('nav [data-act="draw"]');
 await click('pull:10');
 assert.equal(await p.locator('.prize').count(),10);
 assert.deepEqual(await balances(),[2,1230,13]);
 await click('pull:5');
 assert.equal(await p.locator('#modal.store').count(),1);
 assert.deepEqual(await balances(),[2,1230,13]);
 await click('close');
 await p.click('header [data-act="settings"]');await click('demo');await click('close');
 await p.click('nav [data-act="draw"]');await click('pull:5');
 assert.equal(await p.locator('.prize').count(),5);
 await click('draw');
 assert.equal(await p.locator('[data-act^="pull:"]').count(),0);
 assert.equal(await p.evaluate(()=>{pull(1);return new Set(st.recruited).size}),16);
 assert.deepEqual(await balances(),[7,1230,18]);
 await click('history');
 assert.equal(await p.locator('.entry').count(),19);
 await reload();
 assert.equal(await p.evaluate(()=>roster.filter(available).length),18);
 console.log('Starter, legacy save, draw, equip and completion tests OK')
}
go(testDraw,process.argv[2]||'pixel-atlas-provinces.html');
