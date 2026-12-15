# Pixel Atlas · Skin Collection

จอมพล 9 คนและนายกรัฐมนตรี 9 คน มีชุดเดิมและสกินใหม่คนละ 5 แบบ รวม 108 รูปลักษณ์
ทั้งชุดเป็นภาพและแอนิเมชันสำหรับเกม ไม่มีการสุ่มหรือค่าสถานะ

## ลองใช้แบบออฟไลน์

1. เปิด pixel-atlas-skins.html ในเบราว์เซอร์
2. เลือกหมวดและตัวละคร จากนั้นเลือกระดับใต้ภาพใหญ่ ทุกคนในตารางจะแสดงระดับเดียวกัน กด “เทียบชุดเดิม” เพื่อดูคู่กับชุดเริ่มต้น
3. ระดับ Legendary และ Mythic มีปุ่ม “เปลี่ยนฉาก” เลือกได้ 18 ฉากต่อระดับ สลับข้ามหมวดได้ สีกรอบและตราประจำตัวยังคงเดิม เอฟเฟกต์เคลื่อนไหวตามฉาก คืนค่าด้วย “ใช้ฉากเดิม”
4. กด “ภาพ PNG” เพื่อบันทึกภาพพร้อมกรอบและฉาก 640 × 744 หรือ “สไปรต์ PNG” สำหรับแผ่นภาพใบหน้าพื้นใส
5. กด “เปิดสตูดิโอ” เพื่อเปลี่ยนชื่อ บทพูด สีหน้า และเลือกบันทึกแบบบทสนทนา เฉพาะกรอบ พื้นใส หรือฉากเขียว
6. ถ้ามีเสียงพูด ให้ลากไฟล์เสียงลงในสตูดิโอ ปากจะขยับตามเสียงโดยประมาณ ระบบประมวลผลในเครื่อง ใช้ปุ่มบันทึกวิดีโอพร้อมเสียงในเบราว์เซอร์ที่รองรับ เช่น Chrome ไฟล์วิดีโอบางชนิดไม่รองรับพื้นใส หากต้องการแยกตัวละครในงานวิดีโอให้ใช้ฉากเขียว

ชื่อและบทพูดใช้ร่วมกันทั้งหกชุดของแต่ละคน การเลือกฉากแยกตามสกิน การแก้ไขอยู่ในแท็บนี้จนกว่าจะรีเฟรชหรือปิด จึงควรดาวน์โหลดภาพหรือวิดีโอที่ต้องการเก็บไว้

## การใช้ไฟล์กับเกม

- kit/atlas.json ระบุรหัสตัวละคร สกิน หมวด ลำดับความหายาก ฉาก และเอฟเฟกต์ ใช้ id เป็นชื่อไฟล์ เช่น silas-mythic.png และใช้ character จัดกลุ่มชุดของคนเดียวกัน
- kit/portraits เป็น PNG พื้นใส 112 × 128 พิกเซล ท่าปกติ
- kit/sheets เป็น PNG พื้นใส 672 × 768 แบ่งเป็น 6 แถว 6 คอลัมน์ เฟรมละ 112 × 128 เริ่มนับจาก 0
- แถวเลือกใบหน้า ปกติ หรี่ตา หลับตา ยกคิ้ว เหลือบตา ยิ้ม ตามลำดับ
- คอลัมน์เลือกรูปปาก ปิด เปิดเล็กน้อย กว้าง กลม อ้ากว้าง แคบ ตามลำดับ
- kit/frames เป็นกรอบพร้อมฉาก ไม่มีตัวละครและชื่อ ขนาด 160 × 186 วางสไปรต์ที่ (24, 18) จัดชื่อกึ่งกลางที่ (80, 166) และใช้การแสดงผลแบบ nearest neighbor
- kit/scenes และ kit/borders แยกฉากกับกรอบโปร่งใสสำหรับ Legendary และ Mythic ให้วาดพื้นที่ x=11 y=11 กว้าง 138 สูง 135 จากฉากที่เลือกลงตำแหน่งเดิมของการ์ด แล้ววางกรอบของสกินที่ (0, 0) จากนั้นจึงวาดตัวละครและชื่อ
- kit/cards เป็นภาพการ์ดพร้อมใช้แบบ PNG มีชื่อเดิมและฉากประจำชุด ภาพการ์ดเคลื่อนไหว GIF อยู่ในโฟลเดอร์เดียวกัน มี 60 เฟรมต่อไฟล์และไม่มีเสียง
- kit/index.html และไฟล์ JS, CSS คือซอร์สของคลังและสตูดิโอสำหรับเปิดผ่านเว็บเซิร์ฟเวอร์ หากเปิดแบบออฟไลน์ให้ใช้ pixel-atlas-skins.html ที่โฟลเดอร์หลัก
- kit/effects.js ใช้เวลาหน่วยวินาที เรียก SkinFX.back หลังวาดฉากและก่อนวาดตัวละคร เรียก SkinFX.front ทับตัวละคร สำหรับฉากสลับให้ส่งข้อมูลของฉากที่เลือก ดูตัวอย่างใน kit/portrait.js
- skins-marshals.png และ skins-pm.png เรียงตามระดับจากซ้ายไปขวา ส่วน skins-preview.gif สาธิตการสลับฉาก

## รายชื่อชุด

### จอมพล

| ตัวละคร | Uncommon | Rare | Epic | Legendary | Mythic |
|---|---|---|---|---|---|
| อัลเดน | Pine Reserve | Cabinet of Dawn | Winter Line | Order of the Sun | Crimson Standard |
| เวกา | Olive Terrace | Blue Horizon | Deep Frequency | Emerald Bloom | Jade Canopy |
| โซเรน | Sunday Archives | Westbound | Sealed Letter | Grand Archivist | Celestial Atlas |
| ชิออน | Tea Garden | Red Crossing | Maple Wind | Indigo Court | Night Sakura |
| ดาริโอ | Port Call | Copper Express | Afterburner | Gilded Tide | Arc Runner |
| แอสตรา | Silver Birch | Morning Council | Polar Night | Evening Star | Diamond Frost |
| ทาเรก | Sandstone | Oasis Guard | Midnight Caravan | Copper Dynasty | Solar Eclipse |
| มิรา | First Departure | Rose Recital | Radio Violet | Scarlet Overture | Festival of Lights |
| ไซลัส | Coastal Duty | Midnight Fleet | Arctic Commander | Emperor of the Sea | Black Tempest |

### นายกรัฐมนตรี

| ตัวละคร | Uncommon | Rare | Epic | Legendary | Mythic |
|---|---|---|---|---|---|
| อาริน | Weekend Leader | White House | State of Emergency | Golden Era | Supreme Authority |
| เซลีน | Morning Walk | Riviera | Rosewood | Pearl Regency | Firefly Gala |
| อิดริส | Slow Sunday | Urban Renewal | Last Train Home | Velvet Applause | Founder's Edition |
| เมฟ | Press Briefing | Harvest Visit | Spring Accord | Hall of Honour | Red Curtain |
| ลีโอ | Open Streets | Trail Survey | Airfield Visit | Desert Crossing | Copper Horizon |
| เนีย | Summer Fair | Equal Voices | Electric Avenue | Standing Ovation | Midnight Amethyst |
| โอเรน | Orchard Road | Autumn Reader | Winter Shelter | Jade Seal | Northern Lights |
| ไลลา | Olive Branch | Coastal Forum | Silk Road | Verdant Hall | Ocean Pearl |
| เอลลิส | City Planner | Blueprint | Late Shift | Blue Velvet | Neon Skyline |
