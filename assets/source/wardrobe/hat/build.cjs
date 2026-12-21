const fs=require('fs'),{chromium}=require('../../../../node_modules/.pnpm/playwright@1.66.0/node_modules/playwright')
process.chdir(__dirname)
const data=n=>'data:image/png;base64,'+fs.readFileSync(n).toString('base64')
const files={hat:data('straw.png')}
for(let n of ['body','head_flow','head_spiky','head_braid','outfit_baba','emote']){
 const entry=require('../../../../docs/assets/ASSET_MANIFEST.json').assets.find(a=>a.id==='piece.wardrobe.'+n)
 for(let f of entry.files.slice(0,2))files[n+(f.role==='main'?'':'_mask')]=data('../../../runtime/'+f.path)
}
;(async()=>{
let browser=await chromium.launch()
try{
let p=await browser.newPage()
let out=await p.evaluate(async files=>{
function ctx(w=512,h=w){
 let a=document.createElement('canvas');a.width=w;a.height=h
 let c=a.getContext('2d',{willReadFrequently:true});c.imageSmoothingQuality='high';c.lineCap='round';return c
}
let out={},layers={}
for(let [n,url] of Object.entries(files)){
 let img=new Image();img.src=url;await img.decode()
 let a=ctx(img.width,img.height);a.drawImage(img,0,0);layers[n]=a
}
let ears=new Path2D('M192 85Q192 51 202 48C223 48 261 75 261 115L232 144Q190 131 191 85Z M320 60Q343 37 360 37Q374 42 366 109L335 110Z')
let cut=ctx();cut.fill(ears)
let holes=cut.getImageData(0,0,512,512).data
let a=ctx(),matrix=new DOMMatrix([.192,-.041,-.043,.17,235-.192*887+.043*700,109+.041*887-.17*700])
a.setTransform(matrix);a.drawImage(layers.hat.canvas,0,0)
let src=a.getImageData(0,0,512,512).data,inv=matrix.inverse()
for(let front of [true,false]){
 let n='outfit_baba_'+(front?'front':'back'),c=ctx(),m=ctx(),pic=c.createImageData(512,512),mask=m.createImageData(512,512)
 for(let j=0;j<src.length;j+=4){
  if(src[j+3]<12)continue
  let x=j/4%512,y=j>>11,u=inv.a*x+inv.c*y+inv.e,v=inv.b*x+inv.d*y+inv.f
  let arc=Math.sqrt(Math.max(0,1-((u-887)/830)**2)),rim=701-122*arc
  if(front?(holes[j+3]||v>rim+4):v<rim-5&&!holes[j+3])continue
  let r=src[j],g=src[j+1],b=src[j+2]
  if(front?v<rim-24:v<rim-24||v>rim+9&&v<698+92*arc){
   let l=(r+g+b)/3
   pic.data.fill(l,j,j+3);mask.data.fill(255,j,j+4)
  }else pic.data.set([r,g,b],j)
  pic.data[j+3]=src[j+3]
 }
 c.putImageData(pic,0,0);m.putImageData(mask,0,0)
 if(front){
  let cord=new Path2D('M170 105Q178 200 237 232')
  for(let d of [c,m]){
   for(let [w,v] of [[12,'#555'],[9,'#ccc'],[3,'#fff']]){
    d.strokeStyle=d===m?'white':v;d.lineWidth=w;d.stroke(cord)
   }
   d.beginPath();d.arc(237,232,9,0,7)
   let g=d.createRadialGradient(234,227,1,237,232,10)
   g.addColorStop(0,'#fffbd3');g.addColorStop(.5,'#ffca42');g.addColorStop(1,'#8d4204')
   d.fillStyle=g;if(d===m)d.globalCompositeOperation='destination-out';d.fill()
  }
 }
 let test=c.getImageData(0,0,512,512).data
 for(let j=3;j<test.length;j+=4)if(test[j]){
  let x=(j>>2)%512,y=j>>11
  if(x>=250&&x<=390&&y>135||front&&holes[j])throw Error('collision '+x+','+y)
 }
 for(let [key,d] of [[n,c],[n+'_mask',m]]){layers[key]=d;out[key+'.png']=d.canvas.toDataURL()}
}
for(let em of [false,true]){
 let q=ctx(em?2048:1536,em?1024:512);q.fillStyle='#10212e';q.fillRect(0,0,2048,1024)
 for(let k=0;k<(em?8:3);k++){
  let i=em?0:k,fur=['f3e6cf','8a5a36','9aa0a6'][i],cloth=['12cdba','ff531d','ad58f5'][i]
  function add(n,col=fur,f=0){
   let x=f%4*512,y=(f>>2)*512,d=layers[n].getImageData(x,y,512,512),m=layers[n+'_mask'].getImageData(x,y,512,512).data
   let rgb=col.match(/../g).map(t=>parseInt(t,16))
   for(let j=0;j<m.length;j+=4)if(m[j])for(let z=0;z<3;z++)d.data[j+z]*=1-(1-rgb[z]/255)*m[j]/255*m[j+3]/255
   let a=ctx();a.putImageData(d,0,0);q.drawImage(a.canvas,k%4*512,(k>>2)*512)
  }
  if(em&&k>=6)add('emote',fur,k+2)
  add('outfit_baba_back',cloth);add('body');add('outfit_baba',cloth);add('head_'+['flow','braid','spiky'][i]);add('outfit_baba_front',cloth)
  if(em)add('emote',fur,k)
 }
 out[em?'emotes.png':'styles.png']=q.canvas.toDataURL()
}
return out
},files)
for(let [n,u] of Object.entries(out))fs.writeFileSync(n,Buffer.from(u.split(',')[1],'base64'))
}finally{await browser.close()}
})()
