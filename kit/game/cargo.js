'use strict';
const cargo=(()=>{
 const {minimum,km,quote,domesticSlot}=cargoRules;
 const services=new Map(),paths=new Map();
 let clock=0,earned=0,delivered=0,latest=null;
 const dock=r=>({x:r.port%cam.width+.5,y:Math.floor(r.port/cam.width)+.5});
 function register(p){
  p.deliveryGold??=0;
  // Each simulated coastal operator has one physical port, independent
  // of its inland trade depot. Only actual airport depots serve flights.
  p.harbor=p.region.port?{id:'shipyard',...dock(p.region)}:null;
 }
 function terminal(b,r,partner=null){
  return {b,r,partner,point:b.id==='shipyard'?dock(r):{x:b.x,y:b.y}};
 }
 function destinations(from,ignore){
  const foreign=[],local=[];
  function consider(to){
   if(to.b===ignore||from.b===to.b||from.b.id!==to.b.id)return;
   const distance=km(from.point,to.point);
   if(distance<minimum[from.b.id]||km(from.b,to.b)<minimum[from.b.id])return;
   (to.partner?foreign:local).push({to,distance});
  }
  for(const p of rivals){
   if(p.war)continue;
   const dest=from.b.id==='shipyard'?p.harbor:p.hub;
   if(dest?.id===from.b.id)consider(terminal(dest,p.region,p));
  }
  for(const service of services.values())consider(service.from);
  const near=(a,b)=>a.distance-b.distance;
  return {foreign:foreign.sort(near),local:local.sort(near)};
 }
 function preview(plan,id,ignore){
  const {foreign,local}=destinations(terminal({...plan.point,id},plan.region),ignore);
  return foreign.length||local.length
   ?foreign.length+' foreign · '+local.length+' domestic · Min '+minimum[id]+' km'
   :'No eligible destination · Min '+minimum[id]+' km';
 }
 function airPartner(partner){
  for(const s of services.values()){
   if(s.from.b.id!=='airport')continue;
   const match=s.foreign.find(e=>!partner||e.to.partner===partner);
   if(match)return match.to.partner;
  }
 }
 function pathBetween(from,to){
  const start=from.r.port,end=to.r.port;
  const key=start+'-'+end;
  if(!paths.has(key)){
   // All r.port tiles are on the shared ocean component from make.py.
   // Use the map's real navigable path, including narrow straits.
   const path=seaRoute(start,end);
   let distance=0;
   if(path)for(let i=1;i<path.length;i++)distance+=km(path[i-1],path[i]);
   if(paths.size>=128)paths.delete(paths.keys().next().value);
   paths.set(key,path?{path,distance}:null);
  }
  return paths.get(key);
 }
 function schedule(service){
  const {from,foreign,local,turn}=service;
  const home=domesticSlot(foreign.length,turn);
  // Keep regular traffic regional. Every fifth sailing/flight offers
  // a longer route without locking any eligible operator out of rotation.
  const regional=foreign.length>4&&turn%5!==3;
  const abroad=regional?foreign.slice(0,4):foreign;
  for(const list of home?[local,abroad]:[abroad,local]){
   const index=list===local?'homeIndex':regional?'nearIndex':'awayIndex';
   for(let n=0;n<list.length;n++){
    const {to,distance}=list[service[index]++%list.length];
    if(services.get(to.b)?.trip?.to.b===from.b)continue;
    const route=from.b.id==='shipyard'?pathBetween(from,to):{distance};
    if(!route)continue;
    const fare=quote(from.b.id,route.distance,!to.partner);
    service.trip={from,to,...route,...fare,start:clock,end:clock+fare.duration};
    return;
   }
  }
  service.trip=null;
 }
 // Rebuild the candidate sets only when the map or diplomacy changes.
 // Cancel an affected journey without paying either end or disturbing others.
 function sync(changed){
  const current=new Set();
  for(const [id,items] of sites){
   if(!owned.has(id))continue;
   const r=regions[id];
   for(const b of items){
    if(!minimum[b.id]||b.id==='shipyard'&&!r.port)continue;
    current.add(b);
    if(!services.has(b))services.set(b,{turn:0,awayIndex:0,nearIndex:0,homeIndex:0});
    services.get(b).from=terminal(b,r);
   }
  }
  for(const b of services.keys())if(!current.has(b))services.delete(b);
  for(const s of services.values()){
   Object.assign(s,destinations(s.from));
   if(s.trip&&(s.from.b===changed||s.trip.to.b===changed||
      ![...s.foreign,...s.local].some(v=>v.to.b===s.trip.to.b)))s.trip=null;
  }
  for(const s of services.values())if(!s.trip)schedule(s);
  transportView.refresh(true);
 }
 function arrive(s){
  const {to,net}=s.trip;
  if(to.partner){
   to.partner.treasury+=net;
   to.partner.deliveryGold+=net;
  }
  treasury+=net;earned+=net;delivered++;
  latest=s.trip;
  s.turn++;s.trip=null;
 }
 function advance(seconds){
  const until=clock+seconds;
  let changed=false;
  // Settle at event times even when the tab was backgrounded. A long jump
  // and the same number of one-second updates must produce identical funds.
  while(clock<until){
   let next=until;
   for(const s of services.values())if(s.trip)next=Math.min(next,s.trip.end);
   clock=next;
   const arrived=[];
   for(const s of services.values()){
    if(!s.trip||s.trip.end>clock)continue;
    arrived.push(s);arrive(s);changed=true;
   }
   // Offer a cleared domestic lane to its waiting end first.
   if(arrived.length){
    for(const s of services.values())if(!s.trip&&!arrived.includes(s))schedule(s);
    for(const s of arrived)schedule(s);
   }
  }
  if(services.size)transportView.refresh(changed);
 }
 function reset(){
  services.clear();paths.clear();clock=earned=delivered=0;latest=null;
  transportView.reset();
 }
 return {services,register,sync,advance,reset,minimum,dock,preview,airPartner,
  get clock(){return clock},get earned(){return earned},get delivered(){return delivered},get latest(){return latest}};
})();
