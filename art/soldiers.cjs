// Eight poses per row, 32px cells, ground anchor (12,29).
const {PNG}=require('pngjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const sheet=new PNG({width:256,height:64});
const palette={
 X:'192c42',K:'303849',I:'4b6076',W:'aec8d4',Z:'ecffff',
 D:'254745',M:'39624c',G:'548659',L:'84b75f',H:'c6df84',
 T:'633f36',B:'a96943',O:'de8551',S:'ffbb78',F:'ffda98',
 Y:'ffbe34',A:'fff38d',R:'ff6a32',C:'47d7e7',s:'1b223c56'
};
for(const k in palette)palette[k]=parseInt(palette[k]+(k==='s'?'':'ff'),16);
const head=[
 '.....XXXXXXX....',
 '...XXHHHLLLGXX..',
 '..XHHLLLGGLGGX..',
 '.XHLLLGLMGYAGGX.',
 '.XLLGGMGLGAAGMX.',
 '.XGGMGGGGGGGMMX.',
 'XDDXXXXXXXXXXXXX',
 'XMMXGLHHHLLLGGGX',
 '.XXXTTXOOOOXXXX.',
 '..XSBSXSFSZXFSX.',
 '..XOBTXSSSXXSSX.',
 '...XXTXOOSSSSSFX',
 '....XXXBSSSTTSX.',
 '.....XDXBOOSOX..',
 '......XXXXXXXX..'
];
const uniform=[
 '...XXXXXX...',
 '.XXLLGLLGXX.',
 'XGMGGDMHGMX.',
 'XMLGGXDMGMX.',
 'XMGMDXGGDDX.',
 'XDDDDXDDMMX.',
 '.XIXBKXYBKX.',
 '.XDKKXXXXX..',
 '..XXX.......'
];
const pack=[
 '.XXXXX.',
 'XHHLLGX',
 'XGDGMGX',
 'XLLGGMX',
 'XDDDDMX',
 'XGYYGMX',
 'XGMMDMX',
 '.XXXXX.'
];
const arm=['.XXX.','XHLGX','XLGMX','XGDMX','.XXX.'];
const flash=['....Y..','..Y.Y.R','Y.AAYY.','YAZZAA.','.AZAA.Y','Y.YY.R.','..R.Y..'];
const feet=[[16,29,15],[14,29,14],[11,29,12],[9,29,11],[7,29,9],[7,27,11],[10,26,14],[14,27,16]];
function pose(i,fire){
 function box(c,x,y,w=1,h=1){
  assert(x>=0&&y>=0&&x+w<=32&&y+h<=32&&c in palette);
  for(let b=y;b<y+h;b++)for(let a=x;a<x+w;a++)
   sheet.data.writeUInt32BE(palette[c],4*((fire*32+b)*256+i*32+a));
 }
 function stamp(rows,x,y){
  rows.forEach((row,b)=>[...row].forEach((c,a)=>{if(c!=='.')box(c,x+a,y+b)}));
 }
 const bob=fire?[0,1,1,0,0,0,0,0][i]:[0,1,0,-1][i%4];
 const lean=fire?[0,-1,-1,0,0,0,1,1][i]:0;
 const y=15+bob;
 box('s',6,28,14,3);box('s',3,29,20);
 function leg([ankle,ground,knee],near){
  const hip=near?11:13;
  const bottom=ground-2;
  const top=y+5;
  for(let b=top;b<=bottom;b++){
   const t=(b-top)/(bottom-top);
   const x=Math.round((1-t)**2*hip+2*t*(1-t)*knee+t*t*ankle);
   box('X',x-2,b,5);
   box(near?'G':'M',x-1,b,2);box('D',x+1,b);
   if(near&&b===bottom-2)box('L',x-1,b,2);
  }
  stamp(near?['XXXXX.','XIIKXX','XKKKIX','XXXXXX']:['XXXXX.','XKKKXX','XKKKKX','XXXXXX'],ankle-2,ground-3);
 }
 leg(fire?[16,29,16]:feet[(i+4)%8],false);
 leg(fire?[8,29,10]:feet[i],true);
 const swing=[-3,-2,0,2,3,2,0,-2][i];
 if(!fire){
  const stride=Math.max(0,-swing);
  box('X',15,y+3-stride,5+stride,4);box('M',16,y+4-stride,3+stride,2);
  stamp(['.XX.','XFSX','XOSX','.XX.'],16-swing,y+4-stride);
 }
 stamp(uniform,7+lean,y);
 stamp(pack,2+lean,y+((fire?i===5:i===2)?-1:0));
 stamp(head,5+lean,3+bob);
 if(fire&&(i===1||i===2)){box('S',15+lean,12+bob,2);box('X',15+lean,13+bob,3)}
 if(fire){
  const x=lean+[0,-1,-1,0,0,0,0,0][i];
  const up=[0,-1,0,0,1,1,1,0][i];
  stamp(['..XXXXXXX....','XXWIICIIXXXX.','XIKKKKKKXWIX.','XXDXXXIXXXXX.','.....XXX.....'],13+x,16+up);
  box('X',19+x,19+up,4,3);box('S',20+x,19+up,2,2);
  box('X',9+lean,y+3,8,4);box('G',10+lean,y+4,5,2);
  stamp(arm,8+lean,y+2);
  stamp(['.XXX.','XFSSX','XBOSX','.XXX.'],13+x,18+up);
  if(i===0)stamp(flash,25,15);
  if(i===1)stamp(['..Y....','....R..','AY..A..','Y.R....','.....Y.','..Y....'],24,14);
  if(i===2){box('Y',27,13);box('R',30,17);box('O',25,20)}
  if(i===3){box('W',29,14);box('W',26,16)}
 }else{
  const hand=10+swing;
  box('X',Math.min(hand,10)-1,y+3,4+Math.abs(swing),3);
  box('G',Math.min(hand,10),y+4,2+Math.abs(swing));
  stamp(arm,8+Math.round(swing/2),y+2);
  stamp(['.XXX.','XFSSX','XBOSX','.XXX.'],hand-1,y+5-Math.floor(Math.abs(swing)/2));
 }
}
for(const row of [0,1])for(let i=0;i<8;i++)pose(i,row);
fs.writeFileSync(path.join(__dirname,'../kit/game/assets/soldiers.png'),PNG.sync.write(sheet));
