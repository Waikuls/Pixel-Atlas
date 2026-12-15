'use strict';
// Cargo is separate from locally linked depots and from military ships.
// Coordinates use the inverse of the projection in geography.py (approx. km).
const cargoRules=(()=>{
 const minimum={shipyard:300,airport:600};
 const sea=id=>id==='shipyard';
 const rad=Math.PI/180;
 function km(a,b){
  const lat=p=>(90-(p.y*.99155+10.9)*.18)*rad;
  const lon=p=>(p.x+Math.min(1,Math.max(0,(p.x+60.4-700)/649)))*.18*rad;
  const u=lat(a),v=lat(b);
  const h=Math.sin((u-v)/2)**2+Math.cos(u)*Math.cos(v)*Math.sin((lon(a)-lon(b))/2)**2;
  return 12742*Math.asin(Math.sqrt(Math.min(1,h)));
 }
 // Regular slots avoid long unlucky streaks. Count eligible foreign owners,
 // not their buildings. Domestic slots never bypass the distance filter.
 function domesticSlot(partners,turn){
  if(!partners)return true;
  const period=partners===1?3:partners===2?4:10;
  return (turn+1)%period===0;
 }
 function quote(id,distance,domestic){
  const ship=sea(id),d=distance/1000;
  const loading=ship?18:12;
  const travel=Math.ceil(ship?10+distance/45:8+distance/115);
  // Per endpoint. Longer routes pay more per delivery but also take longer.
  // Local freight has no export premium and settles once, to the one owner.
  const gross=Math.round(ship?48+43*Math.sqrt(d)+22*d:50+36*Math.sqrt(d)+12*d);
  const costs=Math.round(ship?15+16*d:24+10*d);
  const net=Math.round((gross-costs)*(domestic ? .30 : 1));
  return {loading,travel,duration:loading+travel,gross:net+costs,costs,net};
 }
 return {minimum,sea,km,domesticSlot,quote};
})();
if(typeof module!=='undefined')module.exports=cargoRules;
