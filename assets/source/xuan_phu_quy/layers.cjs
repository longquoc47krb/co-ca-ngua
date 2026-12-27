const fs=require('fs'),{chromium}=require('@playwright/test')
process.chdir(__dirname)
;(async()=>{let b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{let page=await b.newPage()
await page.exposeFunction('save',(n,s)=>{fs.writeFileSync(n,Buffer.from(s.split(',')[1],'base64'))})
await page.exposeFunction('get',n=>'data:image/png;base64,'+fs.readFileSync(n).toString('base64'))
await page.evaluate(async()=>{
const canvas=(w,h=w)=>Object.assign(document.createElement('canvas'),{width:w,height:h}),load=async n=>{let i=new Image;i.src=await get(n);await i.decode();return i},ctx=c=>{let g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';return g}
let W=2560,H=1440
for(let [n,limit] of Object.entries({far:450000,mid:350000,fore:300000,brick:0,flora:0,grain:0})){
let i=n==='grain'?null:await load(n+'_original.png'),w=limit?W:({brick:1024,flora:512,grain:64})[n],h=limit?H:w,p=canvas(w,h),g=ctx(p)
if(n==='far'){
let sky=g.createLinearGradient(0,0,0,407);sky.addColorStop(0,'#040c3c');sky.addColorStop(1,'#06247d');g.fillStyle=sky;g.fillRect(0,0,W,420)
let start=402,sw=660,dx=1280-sw*918/1672
g.drawImage(i,0,0,i.width,427,dx,start,sw,135)
for(let side of [-1,1]){
let x=side<0?dx:dx+sw
for(let j=0;j<5;j++){
let w=[226,295,249,216,245][j],flip=j%2===0
g.save();g.translate(x+(side<0?-w:0)+(flip?w:0),start);g.scale(flip?-1:1,1)
g.drawImage(i,side<0?0:1172,0,side<0?426:500,427,0,0,w,135);g.restore();x+=side*w}}
for(let j=0;j<600;j++){let x=(j*137.31)%W,y=(j*j*7.137)%393;g.fillStyle='rgba(255,238,191,'+(.12+(j%7)*.075)+')';g.beginPath();g.arc(x,y,.44+(j%8)*.106,0,7);g.fill()}
g.drawImage(i,0,427,i.width,514,0,537,W,H-537)
let fade=g.createLinearGradient(0,402,0,420);fade.addColorStop(0,'#06247d');fade.addColorStop(1,'#06247d00');g.fillStyle=fade;g.fillRect(0,402,W,18)
}else if(n==='mid'||n==='fore'){
for(let j of [0,1]){
let left=n==='mid'?j*836:j*836,sw=836,sh=i.height,sx=n==='mid'?914:515,sy=n==='mid'?1440:580
g.drawImage(i,left,0,sw,sh,j?W-sx:0,h-sy,sx,sy)}
let d=g.getImageData(0,0,w,h)
for(let q=3;q<d.data.length;q+=4){let x=(q>>2)%w,a=d.data[q];d.data[q]=(x>=509&&x<w-509)||a<24?0:a>233?255:(a-24)*255/209}
g.putImageData(d,0,0)
}else if(n==='grain'){
for(let x=0;x<w;x++)for(let y=0;y<w;y++){let t=247+2*Math.sin(x*.21+y*.39+2*Math.cos(x*.22))+6*Math.sin(234*x*x+5*y*y+3*x*y);g.fillStyle='rgb('+[t,t,t].join()+')';g.fillRect(x,y,1,1)}
}else g.drawImage(i,0,0,w,h)
if(n==='brick'||n==='grain'){await save(n+'.jpg',p.toDataURL('image/jpeg',.94));continue}
await save(n+'.png',p.toDataURL())
if(!limit)continue
let q=.95,url
do{url=p.toDataURL('image/webp',q);q-=.025}while(url.length*.75>limit&&q>.05)
if(url.length*.75>limit)throw Error(n)
await save('../../runtime/background/xuan_phu_quy_'+n+'/v1/'+n+'.webp',url)
}})}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
