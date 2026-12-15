const fs=require('fs'),read=f=>fs.readFileSync('kit/'+f,'utf8'),data={};
for(const d of ['sheets','frames','scenes','borders','game/assets']){
 for(const n of fs.readdirSync('kit/'+d).filter(n=>n.endsWith('.png')))data[d+'/'+n]='data:image/png;base64,'+fs.readFileSync('kit/'+d+'/'+n).toString('base64')
}
const packageHTML=(path,here)=>read(path+'index.html').replace(/<link rel="stylesheet" href="([a-z]+\.css)">/g,(_,n)=>'<style>'+read(path+n)+'</style>')
.replace(/<script src="((?:game\/)?[a-z]+\.js|\.\.\/economy\.js)"><\/script>/g,(_,n)=>'<script>\n'+(n==='bundle.js'?here:read(path+n))+'\n</script>');
const game=packageHTML('game/').replace(/assets\/(?:(?:buildings|people)\/)?[a-z-]+\.png/g,name=>data['game/'+name]||'data:image/png;base64,'+fs.readFileSync('kit/game/'+name).toString('base64'));
fs.writeFileSync('province-map.html',game);
// Local-file browsers block pixel reads from neighboring image files.
const maps=Object.fromEntries(Object.entries(data).filter(([name])=>name.startsWith('game/assets/')));
fs.writeFileSync('kit/bundle.js',"const maps="+JSON.stringify(maps)+",mediaPath=n=>location.protocol==='file:'&&maps[n]||n,gameSource='';");
const here='const files='+JSON.stringify(data)+',mediaPath=n=>files[n],gameSource='+JSON.stringify(game).replaceAll('<','\\u003c')+';';
fs.writeFileSync('pixel-atlas-provinces.html',packageHTML('',here));
