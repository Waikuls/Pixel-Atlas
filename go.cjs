const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),path=require('path');
module.exports=async function go(fn,f='pixel-atlas-provinces.html'){
const b=await chromium.launch({executablePath:process.env.BROWSER_PATH||(process.platform==='darwin' ? '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser' : undefined),headless:true,args:['--force-color-profile=srgb']});
try{const p=await b.newPage({viewport:{width:1440,height:900},offline:true});let errors=[];
p.setDefaultTimeout(3500);
p.on('console',e=>{if(e.type()==='error')console.error(e.text().slice(0,220))});p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack.slice(0,360))});
await p.goto(pathToFileURL(path.resolve(f)).href);await p.waitForSelector('#load',{state:'hidden'});
const snap=async(n,w,h)=>{if(w)await p.setViewportSize({width:w,height:h});await p.waitForTimeout(210);await p.screenshot({path:n+'.png'})};
await fn(p,snap);if(errors.length)throw Error(errors.join(' / '))
}finally{await b.close()}
}
