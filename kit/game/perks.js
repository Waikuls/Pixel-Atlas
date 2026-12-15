'use strict';
// Both the lobby and the map use the character ID, independent of the skin.
const marshalSkills={
 alden:{title:'Momentum',text:'Power +20',power:20},
 vega:{title:'Fast track',text:'Training time −50%',seconds:2},
 soren:{title:'Regroup',text:'30 extra troops return per capture',back:30},
 shion:{title:'Steady command',text:'Power +10 · 15 extra troops return per capture',power:10,back:15},
 dario:{title:'Heavy industry',text:'Tank power +25',tank:25},
 astra:{title:'Civic duty',text:'Train up to 750 · Lose 1 approval per 75 recruits',batch:750,approvalStep:75},
 tarek:{title:'Reserves',text:'Troop capacity +1,000 · Power +5',capacity:1000,power:5},
 mira:{title:'Specialist',text:'Power increases by 6 per infantry level',gun:6},
 silas:{title:'Fleet command',text:'Sailing time drops to 3 seconds · Naval power +20',voyage:3,sea:20}
};

const pmSkills={
 arin:{name:'Arin',title:'Founding grant',text:'Start with 750 extra treasury',funds:750},
 selene:{name:'Selene',title:'Industry',text:'Each factory level earns 1 more per second',factory:1},
 idris:{name:'Idris',title:'Prospecting',text:'Mines produce every 4s instead of 5s',cycle:4},
 maeve:{name:'Maeve',title:'Discovery',text:'Labs earn research points 20% faster',research:1.2},
 lio:{name:'Lio',title:'Public works',text:'Building upgrades cost 10% less',upgrade:0.9},
 nia:{name:'Nia',title:'New homes',text:'Each house level adds 100 extra civilians',housing:100},
 oren:{name:'Oren',title:'Revenue',text:'Civilian income increases by 10%',tax:1.1},
 leila:{name:'Leila',title:'Public trust',text:'Each house level restores 5 extra approval',approval:5},
 ellis:{name:'Ellis',title:'Settlement',text:'Each capture adds 100 extra civilians',growth:100}
};
