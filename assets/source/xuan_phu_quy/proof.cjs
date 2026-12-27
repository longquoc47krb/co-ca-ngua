const fs=require('fs'),{chromium}=require('@playwright/test')
process.chdir(__dirname)
;(async()=>{let b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{let page=await b.newPage()
await page.exposeFunction('save',(n,s)=>{fs.writeFileSync(n,Buffer.from(s.split(',')[1],'base64'))})
await page.exposeFunction('get',n=>'data:image/png;base64,'+fs.readFileSync(n).toString('base64'))
await page.evaluate(async()=>{
const canvas=(w,h=w)=>Object.assign(document.createElement('canvas'),{width:w,height:h}),load=async n=>{let i=new Image;i.src=await get(n);await i.decode();return i},ctx=c=>{let g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';return g}
let p=canvas(900,700),g=ctx(p);g.fillStyle='#29394b';g.fillRect(0,0,900,700);for(let [j,n] of ['far','mid','fore','brick','flora'].entries()){let i=await load(n+'_original.png');g.drawImage(i,...[[0,0,900,360],[0,360,450,220],[450,360,450,220],[0,580,120,120],[150,580,120,120]][j])}await save('proof.png',p.toDataURL())})}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
