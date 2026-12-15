'use strict';
// Both the lobby and the map use the character ID, independent of the skin.
const marshalSkills={
 alden:{text:'Power +20',power:20},
 vega:{text:'Training time falls from 4 to 2 seconds',seconds:2},
 soren:{text:'30 extra troops return per capture',back:30},
 shion:{text:'Power +10 · 15 extra troops return per capture',power:10,back:15},
 dario:{text:'Tank power increases by 40',tank:40},
 astra:{text:'Train up to 700 people in 3 seconds',batch:700,seconds:3},
 tarek:{text:'Extra troop capacity 500 troops · Power +5',capacity:500,power:5},
 mira:{text:'Power increases by 6 per infantry level',gun:6},
 silas:{text:'Sailing time drops to 3 seconds · Naval power +20',voyage:3,sea:20}
};

const pmSkills={
 arin:{name:'Arin',title:'Founding grant',text:'Start with 750 extra treasury',funds:750},
 selene:{name:'Selene',title:'Industry',text:'Each factory level earns 3 more per second',factory:3},
 idris:{name:'Idris',title:'Prospecting',text:'Mines produce every 4s instead of 5s',cycle:4},
 maeve:{name:'Maeve',title:'Discovery',text:'Labs earn research points 20% faster',research:1.2},
 lio:{name:'Lio',title:'Public works',text:'Building upgrades cost 10% less',upgrade:0.9},
 nia:{name:'Nia',title:'New homes',text:'Each house level adds 100 extra civilians',housing:100},
 oren:{name:'Oren',title:'Revenue',text:'Civilian income increases by 10%',tax:1.1},
 leila:{name:'Leila',title:'Public trust',text:'Each house level restores 5 extra approval',approval:5},
 ellis:{name:'Ellis',title:'Settlement',text:'Each capture adds 100 extra civilians',growth:100}
};
