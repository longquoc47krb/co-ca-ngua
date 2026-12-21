const fs=require('fs'),{chromium}=require('../../../node_modules/.pnpm/playwright@1.66.0/node_modules/playwright')
process.chdir(__dirname)
const src=n=>'data:image/png;base64,'+fs.readFileSync(n).toString('base64')
;(async()=>{const b=await chromium.launch()
try{
let p=await b.newPage()
let result=await p.evaluate(async data=>{
const load=async u=>{let i=new Image();i.src=u;await i.decode();return i}
function ctx(w,h=w){let e=document.createElement('canvas');e.width=w;e.height=h;let c=e.getContext('2d');c.imageSmoothingQuality='high';return c}
let out={}
let imgs=await Promise.all(data.src.map(load)),sheet=ctx(840,888),test=ctx(740,962)
for(let c of [sheet,test]){c.fillStyle='#0c262a';c.fillRect(0,0,900,1000);c.font='14px Arial';c.fillStyle='#ffe5aa'}
for(let q=.68;q>.2;q-=.035){
let bytes=0
for(let [i,[id,rarity]] of data.items.entries()){
let im=imgs[+(i>=12)],x=i%4,y=i<12?i>>2:(i-12)>>2,ys=i<12?[0,333,691,1086]:[0,313,625,943,1254],xs=i<12?[0,362,723,y===0?1086:1069,1448]:[0,313,627,940,1254]
let c=ctx(256)
c.fillStyle='#02021c';c.fillRect(0,0,256,256)
let w=xs[x+1]-xs[x],h=ys[y+1]-ys[y],k=230/Math.max(w,h)
c.drawImage(im,xs[x],ys[y],w,h,128-w*k/2,128-h*k/2,w*k,h*k)
c.strokeStyle=c.shadowColor={common:'#bfccd4',uncommon:'#7be495',rare:'#5ec8ff',epic:'#d18bff',legendary:'#ffd45e'}[rarity]
c.lineWidth=5;c.shadowBlur=12;c.beginPath();c.roundRect(5,5,246,246,24);c.stroke()
for(let n of [128,256]){
 let t=ctx(n);t.drawImage(c.canvas,0,0,n,n)
 let url=t.canvas.toDataURL('image/webp',q+(n===128?.045:0));out[n+'/'+id+'.webp']=url;bytes+=url.length*.75
}}
if(bytes<304000)break
}
for(let [i,[id]] of data.items.entries()){
 let x=i%5*168+9,y=Math.floor(i/5)*148+4
 sheet.drawImage(await load(out['256/'+id+'.webp']),x,y,125,125);sheet.fillText(id,x,y+141)
 let small=await load(out['128/'+id+'.webp'])
 x=i%2*370+7;y=(i>>1)*74+37
 test.fillText(id,x,y+4)
 for(let [j,n] of [32,48,64].entries())test.drawImage(small,x+143+j*70,y-n/2,n,n)
}
out['sizes.png']=test.canvas.toDataURL();out['contact.png']=sheet.canvas.toDataURL();return out
},{src:['a.png','b.png'].map(src),items:[...fs.readFileSync('../../../docs/assets/CODEX_PROMPT_ITEMS_V4.md','utf8').matchAll(/^\| \d+ \| .(\w+). \| [^|]+ \| (\w+) /gm)].map(m=>m.slice(1))})
for(let [file,url] of Object.entries(result)){
 fs.mkdirSync(require('path').dirname(file),{recursive:true})
 fs.writeFileSync(file,Buffer.from(url.split(',')[1],'base64'))
}
}finally{await b.close()}
})()
