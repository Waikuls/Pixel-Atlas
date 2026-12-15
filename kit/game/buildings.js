'use strict';
const startingTroops=1000,captureCost=200,reinforcements=500;
let troops=startingTroops;
const sites=new Map();
const workshop=el('construction');
const structures={
 house:['House','Community','A home for local residents.','assets/buildings/house.png'],
 fort:['Fort','Military','A fortified lookout for the province.','assets/buildings/fort.png'],
 camp:['Barracks','Military','Recruit up to 500 troops at a time, to a maximum of 1,000.','assets/buildings/camp.png'],
 factory:['Factory','Industry','Produces goods for the province.','assets/buildings/factory.png'],
 mine:['Mine','Resources','Supplies ore and raw materials to factories.','assets/buildings/mine.png'],
 lab:['Research Lab','Science','Develops new technology for the city.','assets/buildings/lab.png'],
 nuclear:['Nuclear Plant','Energy','Generates power for homes and factories.','assets/buildings/nuclear.png'],
 shipyard:['Shipyard','Transport','Builds and repairs ships.','assets/buildings/shipyard.png'],
 airport:['Airport','Transport','Handles passenger flights and air freight.','assets/buildings/airport.png']
};
let site,kind;
const sprites={};
for(const [id,[name,,,src]] of Object.entries(structures)){
 const card=document.createElement('button');
 card.dataset.type=id;
 const img=new Image(96,84);img.alt='';img.src=src;
 sprites[id]=img;
 const caption=document.createElement('span');caption.textContent=name;
 card.append(img,caption);
 card.onclick=()=>selectDesign(id);
 el('catalog').append(card);
}
art('trooper',(r,p)=>{
 p(ink,3,23,26,10,5);p('548862',5,25,22,7,3);r('375351',19,25,5,7);
 p(ink,6,7,20,20,5);p('d48052',7,9,18,16,4);p('ffc187',8,10,13,14,3);
 r(ink,10,15,3,4);r(ink,18,15,3,4);r('fffbca',10,15);r('fffbca',18,15);r('9c573d',13,21,5);
 p(ink,3,1,26,14,6);p('3e664c',5,3,22,10,4);p('76ab65',6,3,16,9,4);r('b3da79',10,4,8);
 r(ink,2,11,28,4);r('90bc6a',3,12,20,2);r('42664c',21,12,8,2);p('ffd96f',14,6,5,5,1);
});
el('soldier').src=iconBank.trooper;

function openBuildings(training=false){
 hideLists();el('tip').hidden=true;
 site=selected&&owned.has(selected.id)?selected:last;
 if(training&&!sites.get(site?.id)?.includes('camp')){
  const existing=[...sites].find(([,ids])=>ids.includes('camp'));
  if(existing)site=regions[existing[0]];
 }
 const stocked=sites.get(site?.id)||[];
 selectDesign(training?'camp':stocked.at(-1)||'house');
 workshop.showModal();
 el('catalog').querySelector('[aria-pressed=true]').focus({preventScroll:true});
}
function selectDesign(id){
 kind=id;
 const items=sites.get(site?.id)||[],done=items.includes(kind);
 const [name,category,desc,src]=structures[id];
 text('siteName',site?site.n+' · '+site.country+'   '+items.length+'/9':'Preview buildings before planting your flag');
 for(const b of el('catalog').children){
  const has=items.includes(b.dataset.type);
  b.setAttribute('aria-pressed',b.dataset.type===id);
  b.classList.toggle('built',has);
  b.setAttribute('aria-label',structures[b.dataset.type][0]+(has?' Built':''));
 }
 el('model').src=src;
 text('sector',category);text('buildingName',name);text('purpose',desc);
 const training=kind==='camp'&&done;
 const add=Math.min(reinforcements,startingTroops-troops);
 text('siteStatus',!site?'Plant your flag to start building.':id==='camp'?'Troops '+troops.toLocaleString('en-US')+' / 1,000':done?'Already built here':'Limit of 1 per province');
 const action=el('construct');
 action.disabled=done&&(!training||!add);
 action.textContent=!site?'Choose province':!done?'Build '+name:training?(add?'Recruit +'+add:'At capacity'):'Built';
}
el('build').onclick=()=>openBuildings();
el('strength').onclick=()=>openBuildings(true);
el('closeBuild').onclick=()=>workshop.close();
el('construct').onclick=()=>{
 if(!site||!owned.has(site.id)){workshop.close();return}
 const items=sites.get(site.id)||[];
 if(items.includes(kind)){
  if(kind!=='camp'||troops>=startingTroops)return;
  troops=Math.min(startingTroops,troops+reinforcements);
  workshop.close();update();
  notice(troops.toLocaleString('en-US')+' troops ready for duty.');
  return;
 }
 items.push(kind);sites.set(site.id,items);
 if(kind==='camp'&&troops<startingTroops){
  selectDesign(kind);render();return;
 }
 workshop.close();
 if(!selected||owned.has(selected.id))choose(site,cam.scale<3);
 else update();
 notice('Built '+structures[kind][0]+' in '+site.n+'.');
};
function drawSite(ctx,ids,x,y,capitalFlag){
 const sprite=sprites[ids.at(-1)];
 if(!sprite.naturalWidth)return;
 ctx.imageSmoothingEnabled=false;
 ctx.drawImage(sprite,x-32,y-43,64,56);
 if(capitalFlag)flag(ctx,x-23,y-21,2);
 if(ids.length>1){
  ctx.fillStyle='#163247';ctx.fillRect(x+16,y-8,19,17);
  ctx.fillStyle='#fff4c2';ctx.fillText('+'+(ids.length-1),x+25,y+1,17);
 }
}
