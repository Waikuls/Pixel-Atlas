/* Palette slots in the game sprite. No edits are made to the grid of texture indices. */
const AtlasColors = (() => {
  const original = [
    'accea2','b0cfa3','b4d0a5','b6d2a6','b9d3a8','bdd4a9','bfd6ab','c2d7ac','c5d9ae',
    'e4d8c5','e2d5c2','e0d3c0','ded1bd','decebb','ddccb9','dbcab6','dac8b4','d8c6b1','d7c4af','d6c2ad',
    'dee4e8','dfd7bc'
  ];
  // Vegetation, dry ground, snow, exposed polar soil.
  const choices = [
    {id:'spring',title:'ใบไม้ผลิ',colors:['a8dba7','f5dfb6','f5f8f9','c9cac8']},
    {id:'mint',title:'มิ้นต์',colors:['a0dcca','f7d6b9','f4f9fb','c8cdd0']},
    {id:'sun',title:'แดดอ่อน',colors:['c3dfa3','f6d5a6','fbfaf5','d2cec7']},
    {id:'classic',title:'สีเดิม',colors:[original[0],original[9],original[20],original[21]]}
  ];
  const hex = n => Math.min(255,Math.max(0,Math.round(n))).toString(16).padStart(2,'0');
  const rgb = ink => ink.match(/../g).map(part=>parseInt(part,16));
  const mix = (from,to,t) => {
    const src=rgb(from),dest=rgb(to);
    return src.map((channel,k)=>hex(channel*(1-t)+dest[k]*t)).join('');
  };
  function ramp(a,b,n) {
    return Array.from({length:n},(_,i)=>mix(a,b,i/(n-1)));
  }
  // Each entry is one native palette index, with separate bands for ice and exposed rock.
  const terrain = {
    id:'terrain',title:'ภูมิประเทศ',
    labels:['ป่าเขตร้อน','ทุ่งหญ้า','ป่าเขตหนาว','ทุ่งหญ้าแห้ง','ทะเลทราย','ดินแดง','ที่สูง','หิมะ','ดินขั้วโลก'],
    colors:['70c79c','b0dc91','96cfb7','e2dc96','f8d18b','f1ac7d','dec4a8','f7fbff','bec1c3']
  };
  function regionInks(colors) {
    const [jungle,grass,taiga,steppe,sand,ochre,high,snow,soil]=colors;
    const adjust=(ink,r,g,b)=>rgb(ink).map((v,k)=>hex(v+[r,g,b][k])).join('');
    const range=(start,...points)=>[start,...points.flatMap(([end,n],i)=>ramp(i?points[i-1][0]:start,end,n+1).slice(1))];
    // The bands are art-directed independently for each ecosystem.
    return {
      tropical:range(adjust(jungle,-11,-6,6),[jungle,2],[grass,5],[steppe,4],[sand,3]),
      meadow:range(mix(jungle,taiga,.3),[mix(jungle,grass,.52),3],[grass,3],[mix(grass,steppe,.52),3],[steppe,3]),
      taiga:range(adjust(taiga,-18,-6,-6),[taiga,3],[mix(taiga,grass,.57),3],[mix(grass,steppe,.36),3]),
      tundra:range(taiga,[mix(taiga,steppe,.47),3],[mix(soil,steppe,.32),3],[mix(soil,snow,.7),4]),
      desert:range(mix(steppe,grass,.37),[steppe,2],[adjust(sand,4,12,16),3],[sand,3],[mix(sand,ochre,.75),3]),
      red:range(mix(steppe,grass,.43),[steppe,2],[mix(sand,ochre,.18),2],[ochre,4],[adjust(ochre,-10,-14,-9),2]),
      steppe:range(mix(taiga,grass,.5),[mix(grass,steppe,.75),4],[mix(steppe,high,.5),2],[mix(sand,high,.53),2],[mix(high,ochre,.4),2]),
      hills:range(mix(grass,steppe,.3),[mix(high,steppe,.42),3],[high,3],[mix(high,soil,.6),3],[mix(soil,snow,.57),3],[snow,2]),
      alpine:range(mix(grass,taiga,.43),[mix(taiga,steppe,.39),3],[mix(high,soil,.29),3],[mix(high,snow,.29),3],[mix(snow,soil,.19),3],[snow,2]),
      beach:[mix(sand,snow,.45),mix(steppe,snow,.43),mix(grass,sand,.47),mix(grass,snow,.3),mix(high,snow,.39),mix(taiga,snow,.24)],
      rock:range(soil,[adjust(soil,15,10,5),2],[mix(soil,snow,.45),3]),
      ice:range(adjust(snow,-47,-25,-12),[adjust(snow,-22,-11,-5),3],[snow,3])
    };
  }
  function inks(colors) {
    if(colors.length===terrain.colors.length)return Object.values(regionInks(colors)).flat();

    const [green,sand,ice,stone]=colors;
    if(colors.join('')===choices[3].colors.join(''))return [...original,...original,...original];
    const continental=[
      ...ramp(green,mix(green,'fff2b8',.43),9),
      ...ramp(sand,mix(sand,'c49376',.27),11),
      mix(ice,'bfc9d4',.22),mix(sand,'fff8d7',.51)
    ];
    // Snowfields stay connected. Only the existing coastal earth takes the stone ramp.
    const polar=[
      ...ramp(mix(stone,ice,.13),mix(stone,ice,.33),9),
      ...ramp(mix(stone,ice,.30),stone,11),
      ice,stone
    ];
    const islands=[
      ...ramp(ice,mix(ice,stone,.35),9),
      ...ramp(mix(ice,stone,.14),mix(ice,stone,.72),11),
      ice,stone
    ];
    return [...continental,...polar,...islands];
  }
  // The indexed PNG keeps coordinates and collision data independent of the rendered palette.
  function tint(source, colors, flatSea=false) {
    const bytes=Uint8Array.from(source),view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    if(![4,terrain.colors.length].includes(colors.length))throw new Error('Expected four or nine colors');
    const entries=inks(colors);
    for(let p=8;p+12<=bytes.length;p+=view.getUint32(p)+12){
      if(view.getUint32(p+4)!==0x504c5445) continue; // PLTE
      const end=p+8+view.getUint32(p);
      if(view.getUint32(p)!==(entries.length+16)*3)throw new Error('Palette and texture use different terrain layouts');
      if(flatSea) while(entries.length<view.getUint32(p)/3)entries.push('3a678f');
      entries.forEach((ink,i)=>{
        const rgb=parseInt(ink,16);
        bytes[p+8+i*3]=rgb>>>16;bytes[p+9+i*3]=rgb>>>8;bytes[p+10+i*3]=rgb;
      });
      let crc=0xffffffff;
      for(let j=p+4;j<end;j++){
        crc^=bytes[j];
        for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
      }
      view.setUint32(end,(crc^0xffffffff)>>>0);
      return bytes;
    }
    throw new Error('Missing map palette');
  }
  return {choices, original, terrain, regionInks, inks, tint};
})();
if(typeof module!=='undefined') module.exports=AtlasColors;
