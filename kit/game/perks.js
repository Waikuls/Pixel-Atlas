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
