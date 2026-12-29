const fs=require('fs'),assert=require('assert/strict'),crypto=require('crypto'),{chromium}=require('@playwright/test')
const id='ui.four_symbols_badges',name=id.split('.')[1],dir='ui/'+name+'/v1/',root='assets/runtime/'+dir,src=__dirname+'/',file='docs/assets/ASSET_MANIFEST.json'
const r=require('../../../docs/assets/ASSET_REQUESTS.json').requests.find(x=>x.id===id)
assert.equal(r.status,'REQUESTED')
const ready=process.argv.includes('--ready'),reg=JSON.parse(fs.readFileSync(file)),old=reg.assets.find(t=>t.id===id)
assert(ready?old?.status==='WIP':!old)
;(async()=>{
if(!ready){
fs.mkdirSync(root,{recursive:true})
const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'})
try{let p=await b.newPage()
await p.exposeFunction('save',(n,data)=>fs.writeFileSync(n.endsWith('webp')?root+n:src+n,Buffer.from(data.split(',')[1],'base64')))
let result=await p.evaluate(async url=>{
let load=async s=>{let i=new Image();i.src=s;await i.decode();return i},img=await load(url)
const canvas=(width,height)=>Object.assign(document.createElement('canvas'),{width,height}),atlas=canvas(512,256),g=atlas.getContext('2d'),frames={}
g.imageSmoothingQuality='high'
for(let [k,[cx,cy]] of [[311,308],[944,308],[311,931],[944,932]].entries()){
let key=['thanh_long','bach_ho','chu_tuoc','huyen_vu'][k],o=canvas(512,512),d=o.getContext('2d')
d.imageSmoothingQuality='high';d.beginPath();d.ellipse(256,256,244,243,0,0,7);d.fillStyle='#211725';d.fill();d.clip()
d.drawImage(img,cx-320,cy-320,640,640,0,0,512,512)
await save(key+'.png',o.toDataURL());g.drawImage(o,128*k,0,128,128)
frames[key]={x:128*k,y:0,w:128,h:128}}
let q=.98,encoded;do{encoded=atlas.toDataURL('image/webp',q);q-=.01}while(encoded.length*.75>60400)
let web=await load(encoded);if(web.width!==512||web.height!==256)throw Error('size')
g.clearRect(0,0,512,256);g.drawImage(web,0,0)
let buf=g.getImageData(0,0,512,256).data
for(let j=3;j<buf.length;j+=4){let x=(j>>2)%128,y=j>>11;if((y>=126||y<2||x<2||x>=126)&&buf[j])throw Error('bleed');if(Math.hypot(x-64,y-64)<57&&buf[j]<254)throw Error('hole')}
await save('four_symbols_badges.webp',encoded)
let proof=canvas(800,432),c=proof.getContext('2d');c.imageSmoothingQuality='high'
for(let i=0;i<3;i++){c.fillStyle=['#fff2d7','#0c1629','#494949'][i];c.fillRect(0,i*144,800,144)
c.filter=i===2?'grayscale(100%)':'none'
for(let k=0;k<4;k++)for(let [sz,pos] of [[96,54],[48,132],[24,178]])c.drawImage(web,128*k,0,128,128,k*200+pos-sz/2,i*144+72-sz/2,sz,sz)}
await save('preview.png',proof.toDataURL());return {frames}
},'data:image/png;base64,'+fs.readFileSync(src+'original.png').toString('base64'))
fs.writeFileSync(root+name+'.json',JSON.stringify(result,null,2)+'\n')
}finally{await b.close()}
}
let files=['webp','json'].map((ext,i)=>{let n=name+'.'+ext,data=fs.readFileSync(root+n);return {role:i?'atlas_data':'main',path:dir+n,bytes:data.length,sha256:crypto.createHash('sha256').update(data).digest('hex')}})
let size=files.reduce((s,x)=>s+x.bytes,0);console.log(size,r.budget.maxBytes);assert(size<=r.budget.maxBytes)
if(ready){assert.deepEqual(old.files,files);old.status='READY'}
else reg.assets.push({id,version:1,status:'WIP',type:'atlas',files,meta:{width:512,height:256,anchor:[.5,.5]},updatedAt:'2026-12-29',notes:'Original Four Symbols medallions created with OpenAI ImageGen. Source and small-size proofs in assets/source/four_symbols/.'})
fs.writeFileSync(file,JSON.stringify(reg,null,2)+'\n')
})().catch(e=>{console.error(e);process.exitCode=1})
