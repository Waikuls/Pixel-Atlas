const go=require('./go.cjs'),assert=require('node:assert/strict');
go(async p=>{
 const result=await p.evaluate(()=>{
  const find=name=>all.find(r=>r.n===name);
  choose(find('Surat Thani'),false);capture();
  treasury=9000;tech.shipyard=1;tech.ships=3;
  site=capital;kind='shipyard';beginPlacement();placeAtCenter();
  for(const name of ['Chonburi','Rayong','Trat','Songkhla']){
   // Use the regular two mission slots, then stress the renderer with two extra ships.
   if(missions.size<maxMissions){choose(find(name),false);capture()}
   else dispatch(find(name),capital)
  }
  const fleet=[...missions.values()];
  trip=null;cam.set(1498,435,24);
  const start=performance.now();
  for(const m of fleet)m.start=start;
  // Observe the canvas during deterministic snapshots without advancing the match.
  const labels=[],sprites=[],tracked=[];
  const {drawImage,fillText,stroke}=units;
  let strokes=0;
  units.drawImage=function(img,...args){if(img===vessel)sprites.push(args);drawImage.call(this,img,...args)};
  units.fillText=function(label,...args){labels.push(label);fillText.call(this,label,...args)};
  units.stroke=function(path){if(path instanceof Path2D)strokes++;stroke.apply(this,arguments)};
  try{
   const snapshot=t=>{
    sprites.length=labels.length=strokes=0;
    drawFleet(start+t);
    tracked.push([...document.querySelectorAll('#operations .tracked strong')].map(el=>el.textContent));
    return [sprites.length,labels.slice(),strokes]
   };
   const grouped=snapshot(0);
   fleet[0].card.click();
   const split=snapshot(4000);
   fleet[0].start-=5000;
   snapshot(4000);
   const arrived=snapshot(5000);
   clearMissions();
   return {grouped,split,tracked,arrived,cleared:!trackedShip}
  }finally{
   delete units.drawImage;delete units.fillText;delete units.stroke
  }
 });
 assert.deepEqual(result.grouped,[1,['×4'],2]);
 assert.deepEqual(result.split,[4,[],2]);
 assert.deepEqual(result.tracked,[['Songkhla'],['Chonburi'],['Songkhla'],[]]);
 assert.deepEqual(result.arrived,[0,[],0]);
 assert(result.cleared);
 console.log('Fleet grouping, single course, selection and arrival OK')
},'province-map.html');
