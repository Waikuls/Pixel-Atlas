'use strict';
// The match and the pacing simulation use the same prices and rates.
// "copies" counts just one owner's buildings of one type, across provinces.
const balance=(()=>{
 const initial=120,population=5000,captureTroops=200;
 // At the opening 360/min, saving straight for a house takes 90 s,
 // a mine 4 min, a factory 6 min and an airport 15 min. No timer gates.
 const build={house:660,fort:1020,camp:1200,mine:1560,factory:2280,lab:3000,shipyard:3720,airport:5520,nuclear:7320,sam:12000};
 const research={gun:[400,700,1000,1300],armor:[600],tank:[750],shipyard:[450],nuclear:[1600]};
 const produce={armor:250,tank:120,shipyard:350,nuclear:500};
 const factor=ordinal=>1+Math.min(5,Math.max(0,ordinal-1))*3/10;
 const price=(id,copies)=>Math.round(build[id]*factor(copies+1));
 const upgrade=(level,copies,id)=>id==='nuclear'?6000*level:id==='sam'?8000*level:Math.round(100*level**2*factor(copies));
 const taxes=people=>240+Math.floor(120*Math.sqrt(people/population));
 // No link ceiling. Doubling (links + 1) adds another 32/min locally or
 // 24/min to each partner on a bilateral route. Settle fractional credits.
 const bonus=links=>Math.round(3200*Math.log2(1+links))/100;
 const freight=routes=>Math.round(2400*Math.log2(1+routes))/100;
 const rate=(people,links,trade=0)=>taxes(people)+bonus(links)+trade;
 function credit(cash,remainder,perMinute,seconds){
  const amount=remainder+Math.round(perMinute*100)*seconds;
  return [cash+Math.floor(amount/6000),amount%6000];
 }
 return {initial,population,build,research,produce,factor,price,upgrade,captureTroops,taxes,bonus,freight,rate,credit};
})();
if(typeof module!=='undefined')module.exports=balance;
