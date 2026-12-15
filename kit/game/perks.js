'use strict';
// Both the lobby and the map use the character ID, independent of the skin.
const marshalSkills={
 alden:{text:'พลังโจมตี +20',power:20},
 vega:{text:'ลดเวลาฝึกจาก 4 เป็น 2 วินาที',seconds:2},
 soren:{text:'กำลังพลกลับมาเพิ่ม 30 นายต่อเขต',back:30},
 shion:{text:'พลังโจมตี +10 · กำลังพลกลับมาเพิ่ม 15 นายต่อเขต',power:10,back:15},
 dario:{text:'เพิ่มพลังโจมตีของรถถังอีก 40',tank:40},
 astra:{text:'ฝึกได้ครั้งละ 700 คนใน 3 วินาที',batch:700,seconds:3},
 tarek:{text:'รองรับกำลังพลเพิ่ม 500 นาย · พลังโจมตี +5',capacity:500,power:5},
 mira:{text:'พลังโจมตีเพิ่มอีก 6 ต่อขั้นของปืน',gun:6},
 silas:{text:'ลดเวลาเดินเรือเหลือ 3 วินาที · พลังโจมตีทางเรือ +20',voyage:3,sea:20}
};
