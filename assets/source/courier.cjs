const {chromium}=require('../../node_modules/.pnpm/playwright@1.66.0/node_modules/playwright'),fs=require('fs')
process.chdir(__dirname)
const out='candidate/courier/'
fs.mkdirSync(out,{recursive:true})
const save=(name,url)=>fs.writeFileSync(name,Buffer.from(url.split(',')[1],'base64'))
;(async()=>{
const b=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage()
p.on('pageerror',console.error)
const req=require('../../docs/assets/ASSET_REQUESTS.json').requests.filter(a=>a.id.startsWith('piece.horse.courier_')&&a.status==='REQUESTED').sort((a,b)=>a.priority.localeCompare(b.priority))
const urls=['courier_master','horse_courier_concept'].map(k=>'data:image/png;base64,'+fs.readFileSync(k+'.png').toString('base64'))
let result=await p.evaluate(async ([req,urls])=>{
function canvas(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;let g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';return g}
let imgs=await Promise.all(urls.map(async u=>{let im=new Image();im.src=u;await im.decode();return im}))
let v=canvas(1100,640),out={}
v.fillStyle='#254439';v.fillRect(0,0,1100,640)
for(let [i,a] of req.entries()){
let name=a.id.split('_').pop(),[primary,secondary]=a.description.match(/#[0-9a-f]{6}/ig).map(k=>k.slice(1).match(/../g).map(s=>parseInt(s,16)))
let yellow=name==='yellow',orange=name==='orange',green=name==='green'
let g=canvas(512,512),mask=canvas(512,512)
let s=yellow?.372:.77,cx=yellow?624:green?914:330,bottom=yellow?1235:orange?1236:605
g.drawImage(imgs[yellow?0:1],256-cx*s,488-bottom*s,1254*s,1254*s)
let main=g.getImageData(0,0,512,512),m=mask.createImageData(512,512)
for(let k=0;k<main.data.length;k+=4){
 let d=main.data,[r,bg,b,alpha]=d.subarray(k,k+4),x=(k/4%512-256)/s+cx-(green?584:0),y=(Math.floor(k/2048)-488)/s+bottom-(orange?627:0)
 if(alpha<36||(!yellow&&(x<64||x>598||y<0||y>612))){d.fill(0,k,k+4);continue}
 let tint=false,sub=false,L=0,h=0
 if(yellow){
 let stripe=y>=738&&y<767&&x>410&&x<872
 tint=y>491&&!stripe&&Math.max(r,bg,b)-Math.min(r,bg,b)<29&&b>=r-4&&r>58&&!(y<594&&x>471&&x<738)&&!(y>952&&y<1060&&r>b+2)
 sub=y>490&&b>bg+33&&b>r+25
 L=.85*bg+60;h=b/163
 }else if(y>460&&b>r+20&&b>bg+14){
 tint=true;L=92+b*.79
 }else if(y>=260&&y<493){
 if(orange){
 tint=(x>228||y>347&&x>193||y>386)&&r>bg+42&&bg>b+4&&bg<r*.61&&!(x>346&&x<377&&y>310)&&!(x>420&&x<454&&y>403&&y<433&&bg>115)
 L=68+r*.735
 }else if(green){
 tint=bg>r+11&&bg>b+8
 sub=tint&&y<316&&x>222&&x<431&&bg<115
 h=bg/80;L=122+bg*.84
 }else{
 tint=bg>r+12&&b>r+8
 sub=tint&&((x<231+(y-390)*.81&&x>207-(y-390)*.55&&y>389)||(x>454-(y-390)*.21&&y>385))
 h=bg/94;L=76+bg*.81
 }
 }
 if(sub){
 for(let j=0;j<3;j++)d[k+j]=secondary[j]*Math.min(1.23,h)+Math.max(0,h-1.15)*132
 }else if(tint){
 d[k]=d[k+1]=d[k+2]=Math.min(255,L)
 let w=255
 if(name==='graphite')w-=Math.max(0,L-227)*1.7
 else if(!yellow)w-=Math.max(0,Math.min(r,bg,b)-76)*.58
 m.data.fill(Math.max(0,w),k,k+4)
 }
}
g.putImageData(main,0,0);mask.putImageData(m,0,0)
out[name]=[g.canvas.toDataURL(),mask.canvas.toDataURL()]
for(let k=0;k<m.data.length;k+=4)for(let j=0;j<3;j++)main.data[k+j]*=1+(primary[j]/255-1)*m.data[k+3]/255
g.putImageData(main,0,0)
let x=i%5*220,y=Math.floor(i/5)*320
v.drawImage(g.canvas,x-12,y,244,244);v.drawImage(g.canvas,x+8,y+247,64,64);v.save();v.translate(x+143,y+247);v.scale(-1,1);v.drawImage(g.canvas,0,0,64,64);v.restore();v.drawImage(mask.canvas,x+150,y+247,64,64)
}
return [out,v.canvas.toDataURL()]
},[req,urls])
for(let [k,imgs] of Object.entries(result[0])){save(out+k+'.png',imgs[0]);save(out+k+'_mask.png',imgs[1])}
save('courier_preview.png',result[1])
}finally{await b.close()}
})()
