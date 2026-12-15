const iconBank={};
function art(name,paint){
 const a=document.createElement('canvas');a.width=a.height=32;
 const c=a.getContext('2d');
 const r=(col,x,y,w=1,h=1)=>{c.fillStyle='#'+col;c.fillRect(x,y,w,h)};
 const p=(col,x,y,w,h,s=2)=>{for(let i=0;i<h;i++){const d=Math.max(0,s-Math.min(i,h-i-1));r(col,x+d,y+i,w-d*2)}};
 const star=(x,y)=>{r('fff9bf',x-2,y,5);r('ffffee',x,y-2,1,5)};
 paint(r,p,star);iconBank[name]=a.toDataURL();
}
const ink='0c162d',brown='652744',orange='df702b',gold='ffb735',cream='fff195',dark='24213e',ice='bffff9';
art('coin',(r,p,s)=>{
 p(ink,3,3,26,27,8);p('ab5226',4,4,24,25,7);p(gold,4,3,24,23,7);p(cream,5,4,22,20,6);p('d06b21',7,6,18,17,5);p('ffb329',8,8,16,15,5);
 for(let i=-5;i<=5;i++){const w=5-Math.abs(i);r('d16b1b',16-w,16+i,w*2+1,2);r('ffeb76',16-w,15+i,w*2+1)}
 r('fffba9',14,14,3,4);s(7,8)
});
art('ticket',(r,p,s)=>{
 for(let i=0;i<27;i++){let y=12-Math.floor(i*.22),u=(i<2||i>24);
  r(ink,i+2,y,1,16);
  r('6731a8',i+2,y+1,1,14);r('b878fc',i+2,y+2,1,11);r('f7cdff',i+2,y+2);r('e5a4ff',i+2,y+12);
  if(u)r(ink,i+2,y+6,1,4);
 }
 for(let j=0;j<3;j++)r('653986',22,10+j*4,1,2);
 for(let j=-4;j<=4;j++){let m=Math.floor((5-Math.abs(j))*.72);r('632f98',13-m,17+j,m*2+1,2);r('fff0c0',13-m,16+j,m*2+1)}
 s(24,7)
});
art('chest',(r,p,s)=>{
 p(ink,1,9,30,21,3);p(brown,2,8,28,20,2);p('a43928',2,7,28,10,3);p('ed552e',3,8,26,7,3);r('ff9660',7,9,17,2);
 r('63283e',3,17,26,10);r('a13429',3,19,26,7);r('d54b2b',3,20,26,3);
 for(let x of [3,23]){r('943f22',x,10,6,18);r(gold,x,10,5,17);r('fb8430',x+3,11,2,15);r(cream,x,11,2,16);r(cream,x+2,8,4,2);r(brown,x+2,13,2,2);r(brown,x+2,22,2,2)}
 for(let y of [16,26]){r('8b3928',2,y-1,28,4);r(gold,2,y,28,2);r(cream,3,y,18)}
 p(ink,10,14,12,10);p(gold,11,14,10,9);p(cream,12,14,8,5,1);p(brown,13,16,6,6);p('ce49dc',14,16,4,5,1);r('ffd0ff',15,16,2,2);
 s(26,7);s(7,5);r('fff49e',17,3,2,2)
});
art('team',(r,p)=>{
 for(const [x,y,hair,face,cloth] of [[17,7,'8c3b33','ffb573','52cebe'],[3,10,'333859','ffcc8b','469ae7']]){
 p(ink,x-2,y+11,16,11,4);p(cloth,x-1,y+12,14,8,3);r('fff0c4',x+4,y+13,5,3);r('f45342',x+6,y+14,2,5);
 p(ink,x-2,y-4,16,18,4);p(hair,x-1,y-3,14,13,3);p(face,x+1,y+2,10,11,3);r('733035',x+3,y+6,1,3);r('733035',x+8,y+6,1,3);r(hair,x+1,y,9,4);r(hair,x,y+3,5,2);r(x>10?'e57338':'6076a4',x+2,y-1,7,2);r('ef754b',x+4,y+10,4)
 }
});
art('task',(r,p)=>{
 p(ink,4,3,24,28,3);p('9c472b',5,4,22,26);p('eb9450',6,4,20,24);r('ffcf85',7,5,18,22);r('fff5c9',8,6,16,19);
 p(ink,10,2,12,6);p('418aa6',11,3,10,4,1);r('8fece1',12,3,8,2);
 for(let i=0;i<3;i++){r('b8785e',16,11+i*5,6,2);r('157370',10,11+i*5,3,2);r('218b84',12,10+i*5,2,2)}
});
art('trophy',(r,p,s)=>{
 for(let x of [1,21]){p(ink,x,6,10,12);r(gold,x+1,7,8,8);r(dark,x+3,9,5,4);r(gold,x+4,14,5,4)}
 r(brown,12,15,8,11);r(gold,14,17,4,9);p(ink,6,24,20,7);r('98502d',8,25,16,4);r(cream,10,25,12,2);
 p('b45522',7,4,18,17,5);p(gold,8,4,16,15,5);r('fff08a',10,6,4,9);r('e27a26',20,7,3,8);r('ac5126',5,3,22,5);r(gold,6,3,20,4);r(cream,6,3,20,2);s(21,5)
});
art('gift',(r,p,s)=>{
 p(ink,3,10,26,20);r('bd3446',5,12,22,16);r('f45153',6,15,18,11);p('94233b',2,10,28,8);r('fa7351',3,11,26,4);r('ffa163',4,11,24,1);
 for(let x of [7,16]){p('e77a26',x,4,10,7);p('fff07b',x+1,4,8,6);r('b64b36',x+3,6,4,2)}
 r('f99430',13,9,7,19);r('ffda58',13,8,5,19);r('fff5b7',14,10,2,15);s(25,10)
});
art('flag',(r,p,s)=>{
 r(brown,6,4,3,26);r(cream,6,4,1,26);p(gold,4,1,6,6);
 for(let j=0;j<18;j++){let y=j<8?5:8;r('701e39',9+j,y,1,13);r('e3373e',9+j,y,1,10);r('ff7557',9+j,y,1,2)}
 s(15,11);
});
function icon(n){return '<img class="ico" alt="" src="'+iconBank[n]+'">'}
const glyphs={
 plus:'M7 2h3v5h5v3h-5v5H7v-5H2V7h5z',edit:'M11 2h2v1h1v1h1v2l-2 2-4-4zM8 5l4 4-7 7H1v-4z',
 settings:'M7 0h4v2h2v1h3v4h2v4h-2v4h-3v1h-2v2H7v-2H5v-1H2v-4H0V7h2V3h3V2h2z M7 5v1H6v1H5v4h1v1h1v1h4v-1h1v-1h1V7h-1V6h-1V5z',
 close:'M2 2h3v2h2v2h4V4h2V2h3v3h-2v2h-2v4h2v2h2v3h-3v-2h-2v-2H7v2H5v2H2v-3h2v-2h2V7H4V5H2z',
 arrow:'M5 2h3v2h3v2h3v2h2v2h-2v2h-3v2H8v2H5z',
 next:'M4 2h4v2h2v2h2v2h2v2h-2v2h-2v2H8v2H4v-3h2v-2h2V7H6V5H4z',
 swap:'M2 4h9V1l5 5-5 5V8H2zm14 10H7v3l-5-5 5-5v3h9z',
 full:'M1 1h6v2H3v4H1zm10 0h6v6h-2V3h-4zM1 11h2v4h4v2H1zm14 0h2v6h-6v-2h4z',
 check:'M1 8h3v2h2v2h2v-2h2V8h2V6h2V4h3v4h-2v2h-2v2h-2v2H9v2H5v-2H3v-2H1z',
 help:'M4 1h10v2h2v6h-3v2h-2v2H7V9h2V7h3V4H6v2H2V3h2z M7 15h4v3H7z',
 down:'M1 5h3v2h3v2h4V7h3V5h3v4h-3v2h-3v2H7v-2H4V9H1z'
};
function sym(n){return '<svg aria-hidden="true" viewBox="0 0 18 18" shape-rendering="crispEdges"><path fill-rule="evenodd" d="'+glyphs[n]+'"/></svg>'}
art('bot',(r,p,s)=>{
 r(ink,14,3,4,6);p(ink,12,0,8,7);p(gold,13,1,6,5);r(cream,14,2,2,2);
 p(ink,0,13,32,11);r('5eb3cb',1,15,30,6);p(ink,3,7,26,21,4);
 p('5495c3',5,8,22,18,3);p('cef1f5',6,9,20,14,2);p('17314a',7,12,18,10,2);
 for(const x of [10,19]){r('62fbd7',x,15,3,5);r('ecffbf',x,15,3,2)}
 r(ink,8,26,16,5);r('65aecb',10,27,12,3);r(gold,14,27,4,2)
});
// A striped trading stall and a blue token for the market preview.
art('market',(r,p,s)=>{
 p(ink,3,10,26,20);r('975037',5,13,22,14);r('ffd479',6,14,20,12);
 r('4a2641',8,14,16,9);r('271c36',8,16,16,3);
 r(brown,3,23,26,6);r('b06139',4,24,24,4);
 for(let x=5;x<28;x+=5)r('e69243',x,24,3,4);
 r(ink,2,21,28,3);r('ffe286',3,21,26,2);
 r(ink,5,3,22,3);r('e4943c',6,4,20,1);
 for(let j=0;j<10;j++){
  const pad=Math.floor(j/2),w=20+2*pad;
  r(ink,5-pad,5+j,w+2);
  for(let x=0;x<w;x++){
   const alt=Math.floor(5*x/w)%2;
   r(alt?(j<6?'fff3c5':'ffdc8a'):(j<6?'fb6358':'e6394f'),6-pad+x,5+j)
  }
 }
 for(let i=0;i<5;i++){
  const x=1+6*i;p(ink,x,12,6,5,1);
  p(i%2?'edaf68':'b1254d',x+1,12,4,4,1);r(i%2?'fff4c2':'ff6862',x+1,12,4,2)
 }
 p('4dd9bd',9,18,5,3,1);r(ice,10,18,2);
 p(gold,17,17,5,4,1);r(cream,18,18,3);s(26,6)
});
art('credit',(r,p,s)=>{
 p(ink,2,1,28,30,8);p('1c6393',4,3,24,26,7);p('41d6d4',4,2,24,24,7);
 p('bffff6',6,3,20,19,6);p('177f9d',7,6,18,17,5);
 for(let i=-6;i<=6;i++){const d=Math.floor((6-Math.abs(i))*.8);r(i<0?'dbffff':'5dffdf',16-d,14+i,1+2*d)}
 s(23,6)
});
