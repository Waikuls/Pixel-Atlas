const go=require('./go.cjs'),assert=require('node:assert/strict');
async function search(p,s){
 await p.fill('#search',s);
 await p.locator('#results button').first().click();
 await p.waitForFunction(()=>!trip);
}
// Backdate later orders so only the first march needs a real-time wait.
async function finishMissions(p){
 const count=await p.evaluate(()=>{
  for(const m of missions.values())m.start-=m.duration;
  render();
  return missions.size;
 });
 assert(count>0);
 await p.waitForFunction(()=>missions.size===0);
}
async function test(p,snap){
 const layers=()=>p.evaluate(()=>{
  const {ctx}=cam,{stroke,fill,drawImage}=ctx;
  const seen={borders:false,owned:false};
  ctx.stroke=function(...args){seen.borders=true;stroke.apply(this,args)};
  ctx.drawImage=function(image,...args){if(image!==cam.image)seen.borders=true;drawImage.call(this,image,...args)};
  ctx.fill=function(path,...args){if(path===capital?.path)seen.owned=true;fill.call(this,path,...args)};
  try{paint();return seen}
  finally{delete ctx.stroke;delete ctx.drawImage;delete ctx.fill}
 });
 const stats=await p.evaluate(()=>{
 const centers=all.filter(r=>!hit.isPointInPath(r.path,r.x,r.y,'evenodd')||!cam.isLand(r.x/4,r.y/4)).map(r=>r.n);
 return [all.length,countries.size,countries.get('THA').items.length,centers,all.filter(a=>a.adj.some(b=>!regions[b].adj.includes(a.id)||b===a.id)).length];
 });
 assert.deepEqual(stats,[1811,172,34,[],0]);
 assert(await p.evaluate(()=>all.every(r=>Number.isFinite(r.km)&&r.km>0)));
 assert.deepEqual(await layers(),{borders:false,owned:false});
 await p.click('#build');
 assert.equal(await p.locator('#catalog button').count(),10);
 assert(await p.evaluate(()=>Object.values(sprites).every(img=>img.naturalWidth===64&&img.naturalHeight===56)));
 await p.keyboard.press('Escape');
 await search(p,'Thailand');
 assert.deepEqual(await layers(),{borders:true,owned:false});
 assert.equal(await p.locator('#results button').count(),34);
 await p.locator('#results button:has-text("Chiang Mai")').first().click();
 await p.waitForTimeout(500);
 await p.click('#confirm');
 assert.equal(await p.textContent('#owned'),'1');
 const adjacent=await p.evaluate(()=>[...front].map(i=>regions[i].n));
 assert(adjacent.includes('Shan State')&&adjacent.includes('Lampang')&&!adjacent.includes('Bangkok'));
 async function mapClick(name){
  const at=await p.evaluate(n=>{
   const r=all.find(v=>v.n===n);
   const b=board.getBoundingClientRect(),q=cam.worldToScreen(r.x/4,r.y/4);
   return [b.x+q.x,b.y+q.y];
  },name);
  await p.mouse.click(...at);
  assert.equal(await p.textContent('#title'),name);
  await p.click('#confirm');
 }
 assert.equal(await p.textContent('#troops'),'1,000');
 await p.click('#build');
 await p.click('[data-type="house"]');
 await p.click('#construct');
 await p.click('#placeCenter');
 await p.waitForFunction(()=>!trip);
 assert.equal(await p.evaluate(()=>sites.get(capital.id)[0].id),'house');
 const center=await p.evaluate(()=>{
  const b=board.getBoundingClientRect(),q=cam.worldToScreen(capital.x/4,capital.y/4);
  return [b.x+q.x,b.y+q.y];
 });
 const build=async id=>{
  await p.click('#build');await p.click('[data-type="'+id+'"]');await p.click('#construct');
 };
 await build('fort');
 await p.mouse.click(...center);
 assert(await p.evaluate(()=>isPlacing()&&sites.get(capital.id).length===1&&el('placeHint').classList.contains('placeError')));
 await p.keyboard.press('Escape');
 await build('house');await p.mouse.click(...center);
 assert.deepEqual(await p.evaluate(()=>sites.get(capital.id).map(b=>b.level)),[2]);
 await build('fort');
 await p.mouse.click(center[0]+25,center[1]);
 assert(await p.evaluate(()=>isPlacing()&&sites.get(capital.id).length===1));
 await p.click('#placeCenter');await p.waitForFunction(()=>!trip);
 assert(await p.evaluate(()=>{
  const [a,b]=sites.get(capital.id);
  return Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y))>=lotSize;
 }));
 await p.click('#players');
 assert.equal(await p.locator('#delegations button').count(),8);
 await p.locator('#delegations button').last().click();
 assert(await p.evaluate(()=>el('pmFace').naturalWidth&&el('marshalFace').naturalWidth&&el('playerPower').textContent.length>0));
 assert(await p.evaluate(()=>el('playerPower').textContent===formatCount(rivals.at(-1).power)));
 assert.match(await p.textContent('#playerPopulation'),/^≈/);
 assert.equal(await p.textContent('#captureEstimate'),'200 troops');
 await p.click('#trade');await p.fill('#amount','140');
 assert(await p.isDisabled('#exchange'));
 await p.fill('#amount','10');await p.click('#exchange');
 assert.deepEqual(await p.evaluate(()=>[inventory.food,inventory.fuel,inventory[oreOf(rivals.at(-1).region)]]),[110,60,10]);
 await p.click('#ally');await p.waitForFunction(()=>rivals.at(-1).ally);
 assert.equal(await p.textContent('#captureEstimate'),'Allied');
 assert(await p.evaluate(()=>{const r=rivals.at(-1).region;return countryIntel(r).targets===countries.get(r.cc).items.length-1}));
 await p.click('#closeDiplomacy');
 await p.evaluate(()=>focusOn(capital));await p.waitForFunction(()=>!trip);
 await mapClick('Lampang');
 assert.equal(await p.textContent('#troops'),'800');
 const march=await p.evaluate(()=>{
  const m=[...missions.values()][0];
  const large=all.find(r=>r.n==='Shan State');
  choose(m.to,false);capture();
  return {from:m.from.n,to:m.to.n,start:m.start,duration:m.duration,
   single:missions.size===1&&missions.get(m.to.id)===m&&troops===800,
   larger:large.km>m.to.km&&captureTime(large)>m.duration,
   pending:owned.size===1&&!owned.has(m.to.id)&&m.duration===captureTime(m.to)};
 });
 assert.equal(march.from,'Chiang Mai');assert.equal(march.to,'Lampang');
 assert(march.single&&march.larger&&march.pending&&march.duration>0);
 await p.waitForFunction(()=>missions.size===0,null,{timeout:12000});
 assert(await p.evaluate(({start,duration})=>performance.now()-start>=duration,march));
 assert.equal(await p.textContent('#owned'),'2');
 assert.equal(await p.textContent('#troops'),'800');
 await search(p,'Tak');await p.click('#confirm');await finishMissions(p);
 await p.mouse.move(0,0);
 await p.click('#near');
 await p.click('#frontier button:has-text("Chiang Rai")');
 await p.waitForTimeout(390);
 await p.click('#confirm');
 await finishMissions(p);
 await p.waitForTimeout(2100);
 await snap('four');
 await p.click('#world');
 await p.waitForFunction(()=>!trip);
 assert.deepEqual(await layers(),{borders:false,owned:true});
 await search(p,'Samut Prakan');
 assert.equal(await p.textContent('#title'),'Bangkok');
 assert((await p.getAttribute('#title','title')).includes('Samut Prakan'));
 assert(await p.evaluate(()=>selected.merged.includes('Samut Prakan')&&selected.country==='Thailand'));
 assert.equal(await p.isVisible('#confirm'),false);
 assert.equal(await p.textContent('#owned'),'4');
 await search(p,'Shan State');
 await p.click('#confirm');
 await search(p,'Phrae');await p.click('#confirm');
 assert.deepEqual(await p.evaluate(()=>[missions.size,owned.size]),[2,4]);
 assert.equal(await p.textContent('#troops'),'0');
 await finishMissions(p);
 assert.equal(await p.textContent('#owned'),'6');
 await search(p,'Uttaradit');
 assert(await p.isDisabled('#confirm'));
 assert.equal(await p.evaluate(()=>{capture();return owned.size}),6);
 await p.click('#strength');
 assert.equal(await p.textContent('#buildingName'),'Barracks');
 await p.click('#construct');
 await p.click('#placeCenter');
 const before=await p.evaluate(()=>[civilians,treasury,income()]);
 assert.equal(await p.inputValue('#batch'),'500');
 await p.fill('#batch','501');assert(await p.isDisabled('#placeRecruit'));
 await p.fill('#batch','500');await p.click('#placeRecruit');
 assert.deepEqual(await p.evaluate(()=>[civilians,troops,income()]),[before[0]-500,0,before[2]-5]);
 await p.waitForFunction(()=>!training,null,{timeout:6000});
 assert(await p.evaluate(n=>treasury>n-1000&&treasury<n,before[1]));
 assert.equal(await p.textContent('#troops'),'500');
 await p.click('#confirm');
 assert.equal(await p.textContent('#troops'),'300');
 await finishMissions(p);
 assert.equal(await p.textContent('#owned'),'7');
 await search(p,'Nan');await p.click('#confirm');
 assert.equal(await p.evaluate(()=>missions.size),1);
 await p.click('#restart');await p.click('#yes');
 assert(await p.evaluate(()=>!missions.size&&!owned.size&&!sites.size&&troops===startingTroops));
 await search(p,'California');await p.click('#confirm');
 assert(await p.evaluate(()=>[...front].some(i=>regions[i].n==='Nevada')));
 await p.click('#restart');await p.click('#yes');
 await search(p,'Hokkaido');
 assert((await p.textContent('#detail')).includes('No land borders'));
 await p.click('#confirm');
 assert.equal(await p.textContent('#owned'),'1');assert.equal(await p.isVisible('#near'),false);
 await p.click('#restart');await p.click('#yes');
 await p.setViewportSize({width:375,height:740}); await snap('initialphone');
 await search(p,'Chiang Mai');await p.click('#confirm');await p.click('#near');
 await p.click('#frontier button:has-text("Lampang")');await p.waitForTimeout(450);await p.click('#confirm');
 await finishMissions(p);
 assert.equal(await p.textContent('#owned'),'2');
 console.log('map tests OK',stats);
}
async function development(p){
 await p.clock.install();
 await search(p,'Surat Thani');await p.click('#confirm');
 assert.deepEqual(await p.evaluate(()=>[civilians,income(),tech.ships]),[5000,50,0]);
 assert(await p.evaluate(()=>all.filter(r=>r.port).every(r=>!cam.land[r.port])));
 const build=async id=>{
  await p.click('#build');await p.click('[data-type="'+id+'"]');
  await p.click('#construct');await p.click('#placeCenter');
  await p.clock.runFor(400);
  assert(await p.evaluate(()=>!trip&&!isPlacing()),'Unable to place '+id);
 };
 await p.click('#players');await p.click('#exportGoods');
 assert(await p.isHidden('#tradeForm'));
 await p.click('#closeDiplomacy');
 await p.click('#build');await p.click('[data-type="shipyard"]');
 assert(await p.isDisabled('#construct'));await p.click('#closeBuild');
 await p.clock.fastForward(120000);
 assert(await p.evaluate(()=>researchPoints===0&&!labCount&&oreKeys.every(k=>rivals.some(r=>oreOf(r.region)===k))));
 await build('lab');await p.click('#research');
 assert(await p.isDisabled('[data-project="gun"]'));
 assert(await p.evaluate(()=>{startProject('gun');return !project&&!researchPoints}));
 await p.clock.fastForward(30000);assert.equal(await p.textContent('#rpBalance'),'0');
 await p.clock.fastForward(31000);assert.equal(await p.textContent('#rpBalance'),'1');
 await p.click('#closeLab');await build('airport');
 assert.deepEqual(await p.evaluate(()=>{
  const b=sites.get(capital.id).find(b=>b.id==='airport');
  const prices=[];
  for(let i=1;i<=4;i++)prices.push(upgradeCost({id:'airport',level:i}));
  const before=treasury;
  openBuildings(false,capital,b);
  el('upgradeSite').click();el('upgradeSite').click();
  const paid=before-treasury;
  treasury=1499;showPrice();
  el('upgradeSite').click();
  const blocked=el('upgradeSite').disabled&&!upgradeBuilding(b);
  const left=treasury;
  workshop.close();
  beginPlacement();
  const at=cam.worldToScreen(b.x,b.y);
  const rejected=!!planBuilding(at.x,at.y).error;
  const beforeLevel=b.level;
  settleIncome();treasury=1500;
  clickAt(at.x,at.y);
  const exact=b.level===4&&treasury===0&&!isPlacing();
  return [prices,paid,beforeLevel,blocked,left,rejected,exact];
 }),[[500,1000,1500,2000],1500,3,true,1499,true,true]);
 await p.click('#players');await p.click('#exportGoods');
 assert(await p.isHidden('#receive'));await p.fill('#amount','11');await p.click('#exchange');
 assert.deepEqual(await p.locator('#ourStock td').allTextContents(),['109','60','0','0','0']);
 assert.deepEqual(await p.evaluate(()=>[rivals[0].stock.food,rivals[0].stock[oreOf(rivals[0].region)]]),[241,330]);
 const target=await p.evaluate(()=>rivals.findIndex(r=>rivals.some(b=>r!==b&&oreOf(r.region)===oreOf(b.region))));
 await p.locator('#delegations button').nth(target).click();
 await p.click('#war');await p.click('#warCancel');assert(await p.evaluate(()=>approval===80&&!rivals.some(r=>r.war)));
 await p.click('#war');await p.click('#warConfirm');
 assert(await p.evaluate(()=>approval===60&&rivals.some(r=>r.war)&&['ally','trade','exportGoods','war'].every(k=>el(k).disabled)));
 await p.click('#closeDiplomacy');
 assert.match(await p.textContent('#headline'),/Thailand declared war on/);
 await p.click('#newsBar');assert.equal(await p.locator('#headlines li').count(),3);
 assert.deepEqual(await p.locator('#headlines b').allTextContents(),['War','Trade','Settlement']);
 assert(await p.evaluate(()=>[...el('headlines').querySelectorAll('img')].every(img=>img.naturalWidth)));
 await p.click('#closeNews');
 await p.click('#research');
 await p.clock.fastForward(46*60000);
 const run=async (id,cost=0)=>{
  assert(await p.isEnabled('[data-project="'+id+'"]'));
  assert.equal(await p.evaluate(id=>{
   accrueResearch(performance.now());
   const before=researchPoints;
   lab.querySelector('[data-project="'+id+'"]').click();
   startProject(id);
   return project?.id===id?before-researchPoints:null;
  },id),cost);
  await p.clock.fastForward(7100);
  assert(await p.evaluate(()=>!project));
 };
 await run('gun',1);
 assert(await p.isDisabled('[data-project="gun"]'));
 assert(await p.evaluate(()=>{const before=researchPoints;startProject('gun');return !project&&before===researchPoints}));
 await p.click('#closeLab');await p.click('#players');
 for(const [key,n] of Object.entries({amber:15,sapphire:20,ruby:20})){
  const i=await p.evaluate(k=>rivals.findIndex(r=>!r.war&&oreOf(r.region)===k),key);
  await p.locator('#delegations button').nth(i).click();
  await p.click('#trade');assert.equal(await p.inputValue('#receive'),key);
  await p.fill('#amount',String(n));await p.click('#exchange');
  assert.equal(await p.evaluate(k=>inventory[k],key),n);
 }
 await p.click('#closeDiplomacy');await p.click('#research');
 for(let i=2;i<=4;i++){
  await run('gun',[0,1,3,6,10][i]);assert.equal(await p.evaluate(()=>attackPower()),100+10*i);
 }
 assert.deepEqual(await p.evaluate(()=>oreKeys.map(k=>inventory[k])),[5,5,0]);
 assert(await p.isDisabled('[data-project="gun"]'));
 for(const [id,cost] of Object.entries({armor:3,tank:6,nuclear:15,shipyard:2}))await run(id,cost);
 await p.click('#closeLab');
 await search(p,'Hokkaido');assert(await p.isHidden('#confirm'));
 for(const id of ['shipyard','camp','factory','nuclear'])await build(id);
 assert(await p.isHidden('#confirm'));
 await p.click('#research');
 for(const id of ['armor','tank','nuclear','shipyard'])await run(id);
 assert.deepEqual(await p.evaluate(()=>[tech.equipped,tech.tanks,tech.stockpile,tech.ships,attackPower()]),[1,1,1,1,165]);
 assert.match(await p.textContent('#projects'),/Vest equipped/);
 await p.click('#closeLab');
 await p.click('#strength');
 for(let i=0;i<3;i++)await p.click('#upgradeCamp');
 assert.equal(await p.evaluate(()=>attackPower()),165);
 await p.click('#upgradeCamp');
 assert(await p.isDisabled('#upgradeCamp'));
 assert.equal(await p.evaluate(()=>attackPower()),175);
 await p.click('#closeBuild');
 assert(await p.evaluate(()=>!canTake(all.find(r=>r.n==='Chiang Mai'))));
 await p.click('#organize');await p.fill('#unitCount','300');await p.click('#moveUnits');
 await search(p,'Hokkaido');
 assert.equal(await p.inputValue('#unitSource'),await p.evaluate(()=>String(capital.id)));
 assert.match(await p.textContent('#confirm'),/Send ship/);
 await p.click('#confirm');await p.waitForFunction(()=>!trip);
 assert(await p.evaluate(()=>{
  const [m]=missions.values();
  return m.route.length>10&&m.route.every(p=>!cam.isLand(p.x,p.y))&&m.back===55&&
   tech.ships===0&&tech.tanks===0&&troops===800&&forceSize(capital.id)===100&&!canTake(all.find(r=>r.n==='California'));
 }));
 await p.clock.fastForward(5200);
 await p.waitForFunction(()=>[...missions.values()][0].arrived);
 await p.clock.fastForward(18000);
 assert.deepEqual(await p.evaluate(()=>[owned.size,tech.ships,troops,civilians]),[2,1,855,5500]);
 await build('lab');
 await p.click('#organize');await p.click('#oneUnit');await p.click('#moveUnits');
 assert(await p.evaluate(()=>labCount===2&&forceSize(last.id)===200));
 await p.click('#inspect');
 assert(await p.isEnabled('#strike'));
 await p.click('#strike');await p.keyboard.press('Escape');
 assert(await p.evaluate(()=>tech.stockpile===1&&!fallout.size));
 await p.click('#closeCountry');
 await p.click('#research');
 assert(await p.isDisabled('[data-project="tank"]'));
 assert(await p.evaluate(()=>{startProject('tank');return !project&&oreKeys.every(k=>inventory[k]===0)}));
 await p.click('[data-project="shipyard"]');await p.click('#closeLab');
 await p.click('#inspect');await p.click('#strike');
 assert(await p.evaluate(()=>{
  const balance=treasury;
  treasury=5999;el('yes').click();
  const protectedState=treasury===5999&&tech.stockpile===1&&!fallout.size;
  treasury=balance;
  return protectedState;
 }));
 await p.click('#strike');
 assert(await p.evaluate(()=>{settleIncome();const n=treasury;el('yes').click();return n-treasury===strikePrice}));
 assert(await p.evaluate(()=>flight?.to===selected&&!fallout.size&&owned.has(selected.id)));
 await p.clock.fastForward(3700);
 assert(await p.evaluate(()=>!tech.stockpile&&fallout.has(selected.id)&&!owned.has(selected.id)&&owned.size===1&&canTake(selected)));
 assert(await p.evaluate(()=>!sites.has(selected.id)&&labCount===1&&!garrisons.has(selected.id)&&forceSize(0)===755));
 assert.equal(await p.textContent('#toast'),await p.textContent('#title')+' is now unclaimed.');
 assert.equal(await p.textContent('#quickStats'),'Unclaimed · Pop. 0 · Troops 0 · Cost 200');
 await p.click('#confirm');await finishMissions(p);
 assert(await p.evaluate(()=>!fallout.size&&owned.has(last.id)&&owned.size===2&&countryIntel(last).label==='Your nation'&&!sites.has(last.id)));
 await p.clock.fastForward(60000);
 await p.click('#research');await run('nuclear');await p.click('#closeLab');
 const neighbor=await p.evaluate(()=>{
  const player=rivals.find(p=>countries.get(p.region.cc).items.length>1);
  choose(countries.get(player.region.cc).items.find(r=>r!==player.region));
  return {id:player.id,name:player.name,targets:countryIntel(selected).targets};
 });
 await p.click('#inspect');await p.click('#strike');await p.click('#yes');
 await p.clock.fastForward(3700);
 await p.click('#inspect');
 assert.match(await p.textContent('#countrySubtitle'),/ · Unclaimed$/);
 assert.deepEqual(await p.locator('#nationalStats b').allTextContents(),['0','0','200 troops']);
 assert(await p.isDisabled('#strike'));
 assert(await p.evaluate(({id,name,targets})=>{
  const other=countryIntel(regions[id]);
  return other.label===name&&other.population==='≈'+formatCount(5000+500*(targets-2))&&countryIntel(selected).targets===targets;
 },neighbor));
 await p.click('#closeCountry');
 await p.click('#strength');await p.click('#placeRecruit');
 assert(await p.evaluate(()=>approval===50));
 const deposits=await p.evaluate(()=>[...countries.values()].map(c=>c.ore));
 await p.click('#restart');await p.click('#yes');await p.clock.runFor(10000);
 assert.notDeepEqual(await p.evaluate(()=>[...countries.values()].map(c=>c.ore)),deposits);
 assert(await p.evaluate(()=>!researchPoints&&!labCount&&!progress&&approval===80&&inventory.food===120));
 assert(await p.evaluate(()=>!fallout.size&&!project&&!training&&!rivals.length&&!el('headlines').childElementCount&&!civilians&&!treasury&&
  Object.values(tech).every(v=>!v)&&troops===startingTroops&&attackPower()===100));
 await search(p,'California');await p.click('#confirm');
 await build('lab');await p.click('#build');await p.click('#upgradeSite');
 await p.click('#placeMove');await p.click('#placeCenter');await p.waitForFunction(()=>!trip);
 assert(await p.evaluate(()=>labCount===1&&!researchPoints));
 await p.evaluate(()=>collectIncome(40));
 for(let i=0;i<3;i++)await build('lab');
 await p.clock.runFor(31000);
 assert(await p.evaluate(()=>labCount===4&&researchPoints===1));
 await build('factory');assert.deepEqual(await p.evaluate(()=>[income(),buildCost('factory')]),[65,1500]);
 await p.click('#build');await p.click('#upgradeSite');await p.click('#closeBuild');
 assert.equal(await p.evaluate(()=>income()),80);
 await build('mine');
 assert.deepEqual(await p.evaluate(()=>{
  const key=oreOf(capital),before=inventory[key];
  collectIncome(4);collectIncome(1);
  return [industry()[key],inventory[key]-before];
 }),[1,1]);
 await p.click('#players');
 for(let i=0;i<3;i++){
  await p.locator('#delegations button').nth(i).click();await p.click('#war');await p.click('#warConfirm');
 }
 await p.click('#closeDiplomacy');
 assert.match(await p.textContent('#headline'),/protests/);
 const frozen=await p.evaluate(()=>treasury);
 await p.clock.runFor(31000);
 await p.evaluate(()=>settleIncome());
 assert.deepEqual(await p.evaluate(()=>[approval,income(),treasury,researchPoints]),[20,0,frozen,2]);
 assert(await p.evaluate(()=>inventory[oreOf(capital)]>=7));
 await p.click('#openEconomy');await p.click('#housing');await p.click('#construct');await p.click('#placeCenter');
 assert.equal(await p.evaluate(()=>income()),0);
 await p.click('#build');await p.click('#upgradeSite');await p.click('#closeBuild');
 assert.deepEqual(await p.evaluate(()=>[approval,income()]),[40,85]);
 await p.evaluate(()=>{collectIncome(5)});
 assert(await p.evaluate(n=>treasury>=n-400+425,frozen));
 await p.evaluate(()=>{
  const foreign=all.find(r=>oreOf(r)!==oreOf(capital)&&r.km>100000);
  claim(foreign);choose(foreign);
 });
 await build('mine');await p.evaluate(()=>{collectIncome(5)});
 assert(await p.evaluate(()=>inventory[oreOf(last)]===1&&inventory[oreOf(capital)]>=8));
 assert.deepEqual(await p.evaluate(()=>{
  treasury=0;approval=20;collectIncome(59);
  const before=[treasury,approval];
  collectIncome(1);
  return [...before,treasury,approval,income()>0];
 }),[0,39,0,40,true]);
 await p.click('#strength');await p.click('#construct');await p.click('#placeCenter');
 assert(await p.evaluate(()=>isPlacing()&&!hasBuilding('camp')));
 await p.evaluate(()=>{treasury=500;el('placeCenter').click()});
 assert(await p.evaluate(()=>treasury===0&&hasBuilding('camp')&&!isPlacing()));
 await p.fill('#batch','500');assert(await p.isDisabled('#placeRecruit'));
 assert(await p.evaluate(()=>{treasury=1000;updateBatch();el('placeRecruit').click();return treasury===0&&training?.count===500}));
 console.log('economy, research, diplomacy, command and sea tests OK');
}
async function shields(p){
 await p.clock.install();
 await p.evaluate(()=>{
  choose(all.find(r=>r.n==='Chiang Mai'));capture();
  claim(all.find(r=>r.n==='Lampang'));
  treasury=300000;tech.nuclear=1;tech.stockpile=3;
  openBuildings(false,capital);selectDesign('nuclear');beginPlacement();placeAtCenter();
  choose(last);
 });
 await p.click('#build');await p.click('[data-type="sam"]');
 assert.match(await p.textContent('#construct'),/12,000/);
 await p.click('#construct');await p.click('#placeCenter');
 assert(await p.evaluate(()=>prices.sam>strikePrice&&hasBuilding('sam')&&sites.get(last.id)[0].level===1));
 const launch=async()=>{await p.click('#inspect');await p.click('#strike');await p.click('#yes')};
 await launch();
 assert(await p.evaluate(()=>flight.sam&&flight.end<1&&flight.point(.5).y<flight.point(0).y&&flight.point(.5).y<flight.point(1).y));
 assert.match(await p.textContent('#strikeClock'),/Nuclear CD/);
 await p.clock.fastForward(4100);
 assert(await p.evaluate(()=>!flight&&!fallout.size&&owned.has(selected.id)&&tech.stockpile===2&&remainingCD(sites.get(selected.id)[0])>0));
 assert.match(await p.textContent('#headline'),/intercepted/);
 await p.click('#inspect');assert(await p.isDisabled('#strike'));
 assert.match(await p.textContent('#strike'),/cooldown/);
 await p.click('#closeCountry');await p.click('#build');await p.click('#placeMove');await p.click('#placeCenter');
 assert(await p.evaluate(()=>remainingCD(sites.get(last.id)[0])>0));
 await p.clock.fastForward(57000);
 await launch();
 assert(await p.evaluate(()=>!flight.sam));
 await p.clock.fastForward(3700);
 assert(await p.evaluate(()=>fallout.has(selected.id)&&!hasBuilding('sam')&&tech.stockpile===1));
 await p.evaluate(()=>{claim(selected);choose(last);openBuildings();selectDesign('sam');beginPlacement();placeAtCenter()});
 for(const id of ['sam','nuclear']){
  await p.evaluate(id=>openBuildings(false,id==='sam'?last:capital),id);
  for(let i=1;i<5;i++){
   assert(await p.evaluate(i=>designBuilding.level===i&&upgradeCost(designBuilding)===(kind==='sam'?8000:6000)*i,i));
   await p.click('#upgradeSite');
  }
  assert(await p.isDisabled('#upgradeSite'));
  assert(await p.evaluate(()=>designBuilding.level===5&&!upgradeBuilding(designBuilding)));
  await p.click('#closeBuild');
 }
 assert.deepEqual(await p.evaluate(()=>[fieldRadius(1),fieldRadius(5),remainingCD(bestPlant(),lastLaunch),cooldowns.sam[4]]),[3,5,30,32]);
 await p.clock.fastForward(31000);await launch();
 await p.click('#restart');await p.click('#yes');await p.clock.fastForward(10000);
 assert(await p.evaluate(()=>!capital&&!flight&&!burst&&!fallout.size&&!sites.size&&lastLaunch===-Infinity));
 console.log('SAM, cooldown, strike and restart tests OK');
}
async function checkMarshals(p){
 const results=await p.evaluate(()=>{
  const values=[];
  for(const id of Object.keys(marshalSkills)){
   commander=id;skill={};treasury=10000;
   const b={id:'camp',level:3};
   upgradeBuilding(b);
   if(skill.title)throw Error('Early activation');
   upgradeBuilding(b);
   if(skill!==marshalSkills[id])throw Error('Missing passive');
   switch(id){
    case 'alden':values.push(attackPower());break;
    case 'vega':values.push(skill.seconds);break;
    case 'soren':values.push(skill.back);break;
    case 'shion':values.push(attackPower(),skill.back);break;
    case 'dario':tech.tanks=1;values.push(attackPower());tech.tanks=0;break;
    case 'astra':values.push(skill.batch,approvalCost(750));break;
    case 'tarek':values.push(troopLimit(),attackPower());break;
    case 'mira':tech.gun=4;values.push(attackPower());tech.gun=0;break;
    case 'silas':values.push(voyageTime(),attackPower(true));break;
   }
  }
  return values;
 });
 assert.deepEqual(results,[120,2,30,110,15,150,750,10,2000,105,164,3000,120]);
}
async function deployment(p){
 await search(p,'Lamphun');
 assert.equal(await p.textContent('#title'),'Chiang Mai');
 assert.equal(await p.textContent('#goal'),'19');
 await p.click('#inspect');
 assert.equal(await p.textContent('#captureEstimate'),'Free start');
 assert.equal(await p.textContent('#countryEstimate'),'Thailand · 33 provinces × 200 = 6,600 troops');
 await p.click('#closeCountry');
 await p.click('#confirm');
 await p.waitForFunction(()=>forceMarkers.length===1);
 const home=await p.evaluate(()=>String(capital.id));
 const mark=await p.evaluate(()=>{
  const {x,y}=forceMarkers[0],b=board.getBoundingClientRect();
  return [x+b.left,y+b.top];
 });
 await p.mouse.click(...mark);
 assert(await p.isVisible('#armyPanel'));
 for(const n of ['0','0.5','1001']){
  await p.fill('#unitCount',n);assert(await p.isDisabled('#moveUnits'));
  await p.evaluate(()=>el('transfer').requestSubmit());
  assert(await p.evaluate(()=>!garrisons.size&&forceSize(0)===1000));
 }
 await p.click('#halfUnit');await p.click('#moveUnits');
 assert.deepEqual(await p.evaluate(()=>[troops,forceSize(0),forceSize(capital.id)]),[1000,500,500]);
 await p.click('#inspect');
 assert.deepEqual(await p.locator('#nationalStats b').allTextContents(),['5,000','1,000','Owned']);
 await p.click('#closeCountry');
 await search(p,'Lampang');
 assert.equal(await p.inputValue('#unitSource'),home);
 assert.match(await p.textContent('#quickStats'),/Cost 200$/);
 await p.click('#inspect');
 assert.deepEqual(await p.locator('#nationalStats b').allTextContents(),['≈16,500','0','200 troops']);
 await p.click('#closeCountry');
 await p.click('#confirm');
 assert(await p.evaluate(()=>troops===800&&forceSize(0)===500&&forceSize(capital.id)===300));
 assert(await p.evaluate(()=>countryIntel(capital).targets===32&&countryIntel(capital).pending===1));
 await finishMissions(p);
 const away=await p.evaluate(()=>String(last.id));
 await p.click('#organize');await p.locator('#roster button').last().click();
 await p.selectOption('#station',away);await p.click('#allUnits');await p.click('#moveUnits');
 assert(await p.evaluate(()=>!garrisons.has(capital.id)&&forceSize(last.id)===300&&forceSize(0)===500));
 await p.click('#organize');await p.click('#allUnits');await p.click('#moveUnits');
 assert(await p.evaluate(()=>!forceSize(0)&&forceSize(last.id)===800));
 await search(p,'Mae Hong Son');
 assert(await p.isDisabled('#confirm'));
 assert(await p.evaluate(()=>{capture();return !missions.size&&troops===800}));
 await p.click('#organize');await p.selectOption('#station','0');await p.click('#oneUnit');await p.click('#moveUnits');
 await search(p,'Chiang Rai');await p.selectOption('#unitSource','0');await p.click('#confirm');
 assert(await p.evaluate(()=>missions.size===1&&troops===600&&!forceSize(0)&&forceSize(last.id)===600));
 await p.click('#restart');await p.click('#yes');
 assert(await p.evaluate(()=>!garrisons.size&&forceSize(0)===1000&&el('organize').hidden));
 await checkMarshals(p);
 await checkPM(p);
 console.log('station, transfer, recall and deployment tests OK');
}
async function checkPM(p){
 const result=await p.evaluate(()=>{
  const values=[];
  for(const [id,pm] of Object.entries(pmSkills)){
   policy=pm;
   switch(id){
    case 'arin': choose(all[0]);capture();values.push(treasury);break;
    case 'selene':values.push(factoryIncome({factory:1}));break;
    case 'idris':values.push(mineCycle());break;
    case 'maeve':labCount=4;values.push(researchRate());break;
    case 'lio':values.push(upgradeCost({id:'camp',level:2}));break;
    case 'nia':addHousing();values.push(civilians);break;
    case 'oren':values.push(taxIncome());break;
    case 'leila':approval=60;addHousing();values.push(approval);break;
    case 'ellis':claim(all[1]);values.push(civilians);break;
   }
  }
  return values;
 });
 assert.deepEqual(result,[2250,18,4,2.4,900,5350,58,75,6200]);
}
async function embedded(p,snap){
 await p.evaluate(()=>character(72));
 assert.match(await p.textContent('.skillPreview'),/Discovery/);
 await p.click('[data-act="wear:72"]');
 await p.evaluate(()=>character(48));await p.click('[data-act="wear:48"]');
 await p.click('#start');const f=await (await p.waitForSelector('#match')).contentFrame();
 await f.waitForFunction(()=>typeof commander!=='undefined'&&commander==='silas');
 await f.locator('#search').fill('Chiang Mai');
 await f.locator('#results button').first().click();await p.waitForTimeout(500);
 await f.locator('#confirm').click();
 await f.click('#openEconomy');
 assert.equal(await f.textContent('#pmPolicy'),'Maeve · Discovery');
 await f.click('#closeEconomy');
 await f.click('#strength');await f.click('#construct');await f.click('#placeCenter');
 await f.evaluate(()=>{lastIncome-=120000;settleIncome()});
 for(let i=0;i<3;i++)await f.click('#upgradeCamp');
 assert.equal(await f.evaluate(()=>voyageTime()),5000);
 await f.click('#construct');await f.waitForFunction(()=>!trip);
 await f.evaluate(()=>{
  const camp=sites.get(capital.id)[0],p=cam.worldToScreen(camp.x,camp.y);
  clickAt(p.x,p.y);
 });
 assert.deepEqual(await f.evaluate(()=>[voyageTime(),attackPower(true),attackPower(),sites.get(capital.id)[0].level]),[3000,120,100,5]);
 await f.click('#closeBuild');await f.click('#organize');
 assert.match(await f.textContent('#armyPassive'),/Silas · Fleet command · Active/);
 await f.click('#closeArmy');await f.locator('#near').click();
 await f.locator('#frontier button:has-text("Lampang")').click();
 await p.waitForTimeout(500);await f.locator('#confirm').click();
 await finishMissions(f);
 await p.waitForTimeout(2200);
 await snap('embedded');
 await p.setViewportSize({width:390,height:800});await snap('phone');
 await f.locator('#leave').click();await f.locator('#yes').click();
 await p.waitForSelector('#start');assert.equal(await p.evaluate(()=>st.records[0].taken),2);
 console.log('lobby tests OK');
}
(async()=>{
 await go(shields,'province-map.html');
 await Promise.all([go(test,'province-map.html'),go(embedded),go(development,'province-map.html'),go(deployment,'province-map.html')]);
})()
