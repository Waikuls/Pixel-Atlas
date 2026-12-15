const go=require('./go.cjs'),assert=require('node:assert/strict');
// Advance production time between scenarios without skipping treasury deductions.
async function earn(p,minutes){
 await p.evaluate(m=>{lastIncome-=m*60000;settleIncome()},minutes);
}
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
 assert.deepEqual(stats,[2955,172,70,[],0]);
 assert(await p.evaluate(()=>all.every(r=>Number.isFinite(r.km)&&r.km>0)));
 // A larger area must never reduce the minimum or the loss range
 // for equal parties. Even a minimum-sized party must have survivors.
 assert(await p.evaluate(()=>{
  let prev=0,prior={low:0,high:0};
  for(const r of [...all].sort((a,b)=>a.km-b.km)){
   const n=minimumTroops(r),range=lossRange(r,2000),small=lossRange(r,n);
   if(n<prev||lossRange(r,n-1)||small.low<1||small.high<=small.low||small.high>=n||
      range.low<prior.low||range.high<prior.high)return false;
   prev=n;prior=range;
  }
  return true;
 }));
 assert.deepEqual(await layers(),{borders:false,owned:false});
 await p.click('#build');
 assert.equal(await p.locator('#catalog button').count(),9);
 assert(await p.evaluate(()=>Object.values(sprites).every(img=>img.naturalWidth===64&&img.naturalHeight===56)));
 await p.keyboard.press('Escape');
 await search(p,'Thailand');
 assert.deepEqual(await layers(),{borders:true,owned:false});
 assert.equal(await p.locator('#results button').count(),70);
 await p.locator('#results button:has-text("Chiang Mai")').first().click();
 await p.waitForTimeout(500);
 await p.click('#confirm');
 assert.equal(await p.textContent('#owned'),'1');
 assert(await p.isHidden('#troopShare'));
 const adjacent=await p.evaluate(()=>[...front].map(i=>regions[i].n));
 assert(adjacent.includes('Shan State')&&adjacent.includes('Lamphun')&&!adjacent.includes('Bangkok'));
 async function mapClick(name){
  const at=await p.evaluate(n=>{
   const r=all.find(v=>v.n===n);
   const b=board.getBoundingClientRect(),q=cam.worldToScreen(r.x/4,r.y/4);
   return [b.x+q.x,b.y+q.y];
  },name);
  await p.mouse.click(...at);
  assert.equal(await p.textContent('#title'),name);
  assert.match(await p.textContent('#confirm'),/Send troops · 150$/);
  for(const percent of [15,50,75,100,35]){
   await p.click('#troopShare button[value="'+percent+'"]');
   assert.equal(await p.textContent('#troopShare [aria-pressed=true]'),percent+'%');
   assert.equal(await p.textContent('#confirm'),'Send troops · '+(percent*10).toLocaleString('en-US'));
   assert.equal(await p.evaluate(()=>missions.size),0);
  }
  assert.match(await p.textContent('#detail'),/Min 64.*Est. losses 19–26 · 324–331 back/);
  await p.click('#confirm');
 }
 assert.equal(await p.textContent('#troops'),'1,000');
 await p.click('#build');
 await p.click('[data-type="house"]');
 assert(await p.isDisabled('#construct'));
 assert(await p.isVisible('#savings'));
 await earn(p,7);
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
  // A 5x5 house and an 8x8 fort must have at least two tiles between edges.
  return Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y))*4>=8.5;
 }));
 await p.click('#players');
 assert.equal(await p.locator('#delegations button').count(),49);
 await p.locator('#delegations button').last().click();
 assert(await p.evaluate(()=>el('pmFace').naturalWidth&&el('marshalFace').naturalWidth&&el('playerPower').textContent.length>0));
 await p.click('#trade');await p.fill('#amount','140');
 assert(await p.isDisabled('#exchange'));
 await p.fill('#amount','10');await p.click('#exchange');
 assert.deepEqual(await p.locator('#ourStock td').allTextContents(),['110','90','60']);
 await p.click('#ally');await p.waitForFunction(()=>rivals.at(-1).ally);
 await p.click('#closeDiplomacy');
 await p.evaluate(()=>focusOn(capital));await p.waitForFunction(()=>!trip);
 await mapClick('Lamphun');
 assert.equal(await p.textContent('#readyCount'),'650 ready');
 const march=await p.evaluate(()=>{
  const m=[...missions.values()][0];
  const large=all.find(r=>r.n==='Shan State');
  choose(m.to,false);capture();
  return {from:m.from.n,to:m.to.n,start:m.start,duration:m.duration,losses:m.losses,
   single:missions.size===1&&missions.get(m.to.id)===m&&readyTroops()===650&&m.sent===350&&m.neutral&&m.losses>=19&&m.losses<=26,
   larger:large.km>m.to.km&&captureTime(large)>m.duration,
   pending:owned.size===1&&!owned.has(m.to.id)&&m.duration===captureTime(m.to)};
 });
 assert.equal(march.from,'Chiang Mai');assert.equal(march.to,'Lamphun');
 assert(march.single&&march.larger&&march.pending&&march.duration>0);
 await p.waitForFunction(()=>troops<1000&&troops>981);
 assert(await p.evaluate(()=>{
  const [m]=missions.values();
  return readyTroops()===650&&m.remaining===troops-650&&el('operations').textContent.includes(m.remaining+' troops')&&el('troops').textContent===String(troops);
 }));
 await p.waitForFunction(()=>missions.size===0,null,{timeout:12000});
 assert(await p.evaluate(({start,duration})=>performance.now()-start>=duration,march));
 assert.equal(await p.textContent('#owned'),'2');
 assert.equal(await p.textContent('#troops'),String(1000-march.losses));
 assert(await p.isHidden('#readyCount'));
 assert((await p.textContent('#toast')).includes((350-march.losses)+' returned, '+march.losses+' lost'));
 await earn(p,12);
 await search(p,'Lampang');await p.click('#confirm');await finishMissions(p);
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
 assert((await p.textContent('#detail')).includes('Samut Prakan'));
 assert.equal(await p.isVisible('#confirm'),false);
 assert.equal(await p.textContent('#owned'),'4');
 await search(p,'Shan State');
 assert(await p.evaluate(()=>Math.abs(cam.cx-selected.x/4)<1&&Math.abs(cam.cy-selected.y/4)<1));
 const initial=await p.evaluate(()=>troops);
 assert(await p.isDisabled('#confirm'));
 assert.match(await p.textContent('#detail'),/Min 394.*Choose 50% or more/);
 assert(await p.evaluate(()=>{capture();return !missions.size&&readyTroops()===troops}));
 await p.click('#troopShare [value="50"]');
 await p.click('#confirm');
 await search(p,'Phrae');
 await p.click('#troopShare [value="75"]');
 const first=Math.floor(initial/2),second=Math.floor((initial-first)*.75);
 assert.equal(await p.textContent('#confirm'),'Send troops · '+second);
 await p.click('#confirm');
 assert.deepEqual(await p.evaluate(()=>[...missions.values()].map(m=>m.sent)),[first,second]);
 // Shan State is now an adjacent trading partner, Phrae is neutral.
 const [foreign,local]=await p.evaluate(()=>[...missions.values()].map(({neutral,losses})=>({neutral,losses})));
 assert.deepEqual(foreign,{neutral:false,losses:0});
 assert(local.neutral&&local.losses>0&&local.losses<second);
 const after=initial-first-local.losses;
 assert.deepEqual(await p.evaluate(()=>[missions.size,owned.size]),[2,4]);
 assert.equal(await p.evaluate(()=>readyTroops()),initial-first-second);
 await finishMissions(p);
 assert.equal(await p.textContent('#owned'),'6');
 assert.deepEqual(await p.evaluate(()=>[troops,readyTroops()]),[after,after]);
 // Sending everyone leaves no troops available for another march.
 await search(p,'Nan');
 await p.click('#troopShare [value="100"]');
 assert.equal(await p.textContent('#confirm'),'Send troops · '+after);
 await p.click('#confirm');
 assert.deepEqual(await p.evaluate(()=>[missions.size,readyTroops()]),[1,0]);
 await search(p,'Phayao');
 assert(await p.isDisabled('#confirm'));
 assert.deepEqual(await p.evaluate(()=>{capture();return [owned.size,missions.size]}),[6,1]);
 await finishMissions(p);
 assert(await p.evaluate(n=>troops>0&&troops<n&&readyTroops()===troops,after));
 await p.click('#strength');
 assert.equal(await p.textContent('#buildingName'),'Barracks');
 await p.click('#construct');
 await p.click('#placeCenter');
 const before=await p.evaluate(()=>[civilians,treasury,income(),troops]);
 assert.equal(await p.inputValue('#batch'),'500');
 await p.fill('#batch','501');assert(await p.isDisabled('#placeRecruit'));
 await p.fill('#batch','500');await p.click('#placeRecruit');
 assert.deepEqual(await p.evaluate(()=>[civilians,troops]),[before[0]-500,before[3]]);
 assert(await p.evaluate(was=>income()<was,before[2]));
 await p.waitForFunction(()=>!training,null,{timeout:6000});
 assert(await p.evaluate(n=>treasury>n,before[1]));
 assert.equal(await p.evaluate(()=>troops),before[3]+500);
 await p.click('#confirm');
 assert.equal(await p.evaluate(()=>readyTroops()),0);
 await finishMissions(p);
 assert.equal(await p.textContent('#owned'),'8');
 await p.evaluate(()=>{choose(available().find(r=>!rivalAt(r)),false);capture()});
 assert.equal(await p.evaluate(()=>missions.size),1);
 await p.click('#restart');await p.click('#yes');
 assert(await p.evaluate(()=>!missions.size&&!owned.size&&!sites.size&&troops===startingTroops));
 await search(p,'California');await p.click('#confirm');
 assert(await p.evaluate(()=>[...front].some(i=>regions[i].n==='Nevada')));
 await earn(p,20);
 // The runway extends beyond the sprite. Test its edges, a three-tile
 // gap, the exact four-tile limit and both orders of placement.
 await p.click('#build');await p.click('[data-type="airport"]');
 assert.match(await p.textContent('#lotInfo'),/18 × 10 tiles · 4-tile gap/);
 await p.click('#construct');await p.click('#placeCenter');await p.waitForFunction(()=>!trip);
 assert.deepEqual(await p.evaluate(()=>{
  const [airport]=sites.get(capital.id);
  const point=dx=>({x:airport.x+dx/4,y:airport.y});
  const at=dx=>cam.worldToScreen(point(dx).x,airport.y);
  const wing=lotAt(point(8))?.building===airport&&!lotAt(point(10));
  openBuildings(false,capital);selectDesign('house');beginPlacement();
  const near=at(14.5),ok=at(15.5);
  clickAt(near.x,near.y);
  const blocked=isPlacing()&&sites.get(capital.id).length===1&&el('placeHint').textContent.includes('4-tile gap');
  clickAt(ok.x,ok.y);
  const house=sites.get(capital.id)[1];
  if(!house)return [wing,blocked,false,false,false];
  openBuildings(false,capital,airport);beginPlacement(airport);
  const bad=at(1),good=at(-1);
  clickAt(bad.x,bad.y);
  const stillHere=isPlacing()&&sites.get(capital.id).includes(airport);
  const previous=airport.x;
  clickAt(good.x,good.y);
  const moved=!isPlacing()&&airport.x===previous-.25&&sites.get(capital.id).length===2;
  return [wing,blocked,house.x===previous+15.5/4,stillHere,moved];
 }),[true,true,true,true,true]);
 await p.click('#restart');await p.click('#yes');
 await search(p,'Bangkok');await p.click('#confirm');await earn(p,20);
 await p.click('#build');await p.click('[data-type="airport"]');await p.click('#construct');
 assert(await p.isDisabled('#placeCenter'));
 assert.match(await p.textContent('#placeHint'),/No room/);
 assert(await p.evaluate(()=>{
  const at=cam.worldToScreen(capital.x/4,capital.y/4);
  return isPlacing()&&!sites.size&&!!planBuilding(at.x,at.y).error;
 }));
 await p.click('#placeCancel');
 await p.click('#build');await p.click('[data-type="house"]');await p.click('#construct');await p.click('#placeCenter');
 assert(await p.evaluate(()=>sites.get(capital.id)?.[0].id==='house'));
 await p.click('#restart');await p.click('#yes');
 await search(p,'Hokkaido');
 assert((await p.textContent('#detail')).includes('No land borders'));
 await p.click('#confirm');
 assert.equal(await p.textContent('#owned'),'1');assert.equal(await p.isVisible('#near'),false);
 await p.click('#restart');await p.click('#yes');
 await p.setViewportSize({width:375,height:740}); await snap('initialphone');
 await search(p,'Chiang Mai');await p.click('#confirm');await p.click('#near');
 await p.click('#frontier button:has-text("Lamphun")');await p.waitForTimeout(450);
 assert.equal(await p.textContent('#troopShare [aria-pressed=true]'),'15%');
 await p.click('#troopShare [value="75"]');
 assert.equal(await p.textContent('#confirm'),'Send troops · 750');
 await p.click('#confirm');
 await finishMissions(p);
 assert.equal(await p.textContent('#owned'),'2');
 console.log('map tests OK',stats);
}
async function development(p){
 await p.clock.install();
 // Use a large coastal province for this six-building development scenario.
 await search(p,'Queensland');await p.click('#confirm');
 assert.deepEqual(await p.evaluate(()=>[civilians,income(),tech.ships]),[5000,360,0]);
 assert(await p.evaluate(()=>all.filter(r=>r.port).every(r=>!cam.land[r.port])));
 const build=async id=>{
  await p.click('#build');await p.click('[data-type="'+id+'"]');
  await p.click('#construct');await p.click('#placeCenter');
  await p.waitForFunction(()=>!trip);
  assert(await p.evaluate(()=>!isPlacing()),'Unable to place '+id);
 };
 await p.click('#players');await p.click('#exportGoods');
 assert(await p.isHidden('#tradeForm'));
 await p.click('#closeDiplomacy');
 await p.click('#build');await p.click('[data-type="shipyard"]');
 assert(await p.isDisabled('#construct'));await p.click('#closeBuild');
 await earn(p,26);
 await build('lab');await build('airport');
 assert.deepEqual(await p.evaluate(()=>{
  const b=sites.get(capital.id).find(b=>b.id==='airport');
  const prices=[];
  for(let i=1;i<=4;i++)prices.push(upgradeCost({level:i}));
  const before=treasury;
  openBuildings(false,capital,b);
  el('upgradeSite').click();el('upgradeSite').click();
  const paid=before-treasury;
  treasury=899;showPrice();
  el('upgradeSite').click();
  const blocked=el('upgradeSite').disabled&&!upgradeBuilding(b);
  const left=treasury;
  workshop.close();
  beginPlacement();
  const at=cam.worldToScreen(b.x,b.y);
  const rejected=!!planBuilding(at.x,at.y).error;
  const beforeLevel=b.level;
  treasury=900;
  clickAt(at.x,at.y);
  const exact=b.level===4&&treasury===0&&!isPlacing();
  return [prices,paid,beforeLevel,blocked,left,rejected,exact];
 }),[[100,400,900,1600],500,3,true,899,true,true]);
 await p.click('#players');await p.click('#exportGoods');
 assert(await p.isHidden('#tradeForm'),'A depot without an airport cannot receive air exports');
 const receiver=await p.evaluate(()=>cargo.airPartner().id);
 await p.click('#delegations [data-player="'+receiver+'"]');
 const previous=await p.locator('#theirStock td').allTextContents();
 await p.click('#exportGoods');
 assert(await p.isHidden('#receive'));await p.fill('#amount','11');await p.click('#exchange');
 assert.deepEqual(await p.locator('#ourStock td').allTextContents(),['109','80','60']);
 assert.deepEqual(await p.locator('#theirStock td').allTextContents(),[String(Number(previous[0])+11),...previous.slice(1)]);
 await p.locator('#delegations button').first().click();
 await p.click('#war');await p.click('#warCancel');assert(!await p.evaluate(()=>rivals[0].war));
 await p.click('#war');await p.click('#warConfirm');
 assert(await p.evaluate(()=>rivals[0].war&&['ally','trade','exportGoods','war'].every(k=>el(k).disabled)));
 await p.click('#closeDiplomacy');
 assert.match(await p.textContent('#headline'),/Australia declared war on/);
 await p.click('#newsBar');assert.equal(await p.locator('#headlines li').count(),3);
 await p.click('#closeNews');
 await earn(p,28);
 await p.click('#research');
 const run=async id=>{
  await p.click('[data-project="'+id+'"]');
  assert(await p.evaluate(()=>!!project));
  await p.clock.fastForward(7100);
  assert(await p.evaluate(()=>!project));
 };
 for(let i=1;i<=4;i++){
  await run('gun');assert.equal(await p.evaluate(()=>attackPower()),100+10*i);
 }
 assert(await p.isDisabled('[data-project="gun"]'));
 for(const id of ['armor','tank','nuclear','shipyard'])await run(id);
 await p.click('#closeLab');
 await search(p,'Hokkaido');assert(await p.isHidden('#confirm'));
 await earn(p,45);
 for(const id of ['shipyard','camp','factory','nuclear'])await build(id);
 assert(await p.isHidden('#confirm'));
 await p.click('#research');
 for(const id of ['armor','tank','nuclear','shipyard'])await run(id);
 assert.deepEqual(await p.evaluate(()=>[tech.equipped,tech.tanks,tech.stockpile,tech.ships,attackPower()]),[1,1,1,1,165]);
 await p.click('#closeLab');
 await p.click('#strength');
 for(let i=0;i<3;i++)await p.click('#upgradeCamp');
 assert.equal(await p.evaluate(()=>attackPower()),165);
 await p.click('#upgradeCamp');
 assert(await p.isDisabled('#upgradeCamp'));
 assert.equal(await p.evaluate(()=>attackPower()),175);
 await p.click('#closeBuild');
 assert(await p.evaluate(()=>!canTake(all.find(r=>r.n==='Chiang Mai'))));
 await p.click('#troopShare [value="50"]');
 const beforeSailing=await p.evaluate(()=>{
  const cash=treasury;treasury=0;clearInterval(incomeClock);update();return cash;
 });
 assert.equal(await p.textContent('#confirm'),'Send ship · 500');
 assert(await p.isEnabled('#confirm'));
 await p.click('#confirm');await p.waitForFunction(()=>!trip);
 assert(await p.evaluate(()=>{
  const [m]=missions.values();
  return m.route.length>10&&m.route.every(p=>!cam.isLand(p.x,p.y))&&m.back===55&&
   tech.ships===0&&tech.tanks===0&&m.sent===500&&troops===500&&!canTake(all.find(r=>r.n==='California'));
 }));
 assert.equal(await p.evaluate(()=>treasury),0);
 await p.evaluate(cash=>{treasury=cash;incomeClock=setInterval(settleIncome,250)},beforeSailing);
 await p.clock.fastForward(5200);
 await p.waitForFunction(()=>[...missions.values()][0].arrived);
 await p.clock.fastForward(18000);
 assert.deepEqual(await p.evaluate(()=>[owned.size,tech.ships,troops,civilians]),[2,1,555,5500]);
 await p.click('#research');await p.click('[data-project="tank"]');await p.click('#closeLab');
 await p.click('#strength');await p.click('#placeRecruit');
 await p.click('#restart');await p.click('#yes');await p.clock.fastForward(10000);
 assert(await p.evaluate(()=>!project&&!training&&!rivals.length&&!el('headlines').childElementCount&&!civilians&&!treasury&&
  Object.values(tech).every(v=>!v)&&troops===startingTroops&&attackPower()===100));
 console.log('economy, research, diplomacy, command and sea tests OK');
}
async function embedded(p,snap){
 await p.evaluate(()=>{st.recruited.push('silas');character(48)});await p.click('[data-act="wear:48"]');
 await p.click('#start');const f=await (await p.waitForSelector('#match')).contentFrame();
 await f.waitForFunction(()=>typeof commander!=='undefined'&&commander==='silas');
 await f.locator('#search').fill('Chiang Mai');
 await f.locator('#results button').first().click();await p.waitForTimeout(500);
 await f.locator('#confirm').click();
 await earn(f,7);
 await f.click('#strength');await f.click('#construct');await f.click('#placeCenter');
 await earn(f,6);
 for(let i=0;i<3;i++)await f.click('#upgradeCamp');
 assert.equal(await f.evaluate(()=>voyageTime()),5000);
 await f.click('#construct');await f.waitForFunction(()=>!trip);
 await f.evaluate(()=>{
  const camp=sites.get(capital.id)[0],p=cam.worldToScreen(camp.x,camp.y);
  clickAt(p.x,p.y);
 });
 assert.deepEqual(await f.evaluate(()=>[voyageTime(),attackPower(true),attackPower(),sites.get(capital.id)[0].level]),[3000,120,100,5]);
 await f.click('#closeBuild');await f.locator('#near').click();
 await f.locator('#frontier button:has-text("Lamphun")').click();
 await p.waitForTimeout(500);await f.locator('#confirm').click();
 await finishMissions(f);
 await p.waitForTimeout(2200);
 await snap('embedded');
 await p.setViewportSize({width:390,height:800});await snap('phone');
 await f.locator('#leave').click();await f.locator('#yes').click();
 await p.waitForSelector('#start');assert.equal(await p.evaluate(()=>st.records[0].taken),2);
 console.log('lobby tests OK');
}
(async()=>{await Promise.all([go(test,'province-map.html'),go(embedded),go(development,'province-map.html')])})()
