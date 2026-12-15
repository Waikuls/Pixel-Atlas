'use strict';
const el = id => document.getElementById(id);
const ns = 'http://www.w3.org/2000/svg';

// Pixel lettering and globe are drawn independently of the game texture.
function pixels(svg, color, rows, x0 = 0) {
  const path = document.createElementNS(ns,'path');
  let shape = '';
  rows.forEach((line, y) => [...line].forEach((ch, x) => {
    if (ch === '1') shape += 'M'+ (x+x0) +' '+y+'h1v1h-1z';
  }));
  path.setAttribute('d',shape);
  path.setAttribute('fill',color);
  svg.appendChild(path);
}
const chars = {
  P:[30,17,17,30,16,16,16], I:[31,4,4,4,4,4,31], X:[17,17,10,4,10,17,17],
  E:[31,16,16,30,16,16,31], L:[16,16,16,16,16,16,31],
  W:[17,17,17,21,21,21,10], A:[14,17,17,31,17,17,17], R:[30,17,17,30,20,18,17]
};
[...'PIXEL WAR'].forEach((letter,i)=>{
  if(chars[letter]) pixels(el('wordmark'), i<5 ? '#f7f3d9':'#f8cf75',chars[letter].map(n=>n.toString(2).padStart(5,'0')),i*6);
});
const globe = [
'....................','.......dddddd.......','.....ddaaagggdd.....','....daaaaggggggd....',
'...daagggggggbbbd...','..daagggggggbbbbbd..','..daggggagggbbgbbd..','.daaggggaabbbggggbd.',
'.daaaaggaabbbggggbd.','.daaabaaabbbbbggbbd.','.dabbgggggbbbbbbbcd.','.dbbgggggggbbbbbccd.',
'.dbbbgggggbbbbbbccd.','..dbbgggggbbbbcccd..','..dcbbgggbbbbccccd..','...dccgggbbbccccd...',
'....dccggccccccd....','.....ddccccccdd.....','.......dddddd.......','....................'];
for (let [key,color] of Object.entries({d:'#e7efd9',a:'#81d8e0',b:'#4097bf',c:'#2e7198',g:'#9ad197'}))
  pixels(el('globe'),color,globe.map(r=>[...r].map(v=>v===key?'1':'0').join('')));
