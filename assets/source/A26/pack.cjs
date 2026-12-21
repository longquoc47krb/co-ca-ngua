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
const [horse,wall,frost,bolt]=await Promise.all(data.map(load))
const tau=Math.PI*2,{cos,sin}=Math
function grad(c,colors,r=106){
 let g=c.createLinearGradient(-r*.5,-r,r*.5,r)
 colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g
}
function glow(c,x,y,r,col='#ff9000'){
 let g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,col);g.addColorStop(.42,col+'75');g.addColorStop(1,col+'00')
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}
function spark(c,x,y,r){
 glow(c,x,y,2*r);c.fillStyle='#fff4ae'
 c.beginPath();for(let j=0;j<8;j++){let a=j*tau/8,s=j%2?.28*r:r;c.lineTo(x+cos(a)*s*.75,y+sin(a)*s)}c.fill()
}
function disc(c,r,color){c.beginPath();c.arc(0,0,r,0,tau);c.fillStyle=color;c.fill()}
function wing(c,g){
 for(let s of [-1,1])for(let j=3;j>=0;j--){
  c.save();c.scale(s,1);c.translate(0,j*19);c.scale(1-.055*j,1)
  c.beginPath();c.moveTo(49,-37);c.quadraticCurveTo(98,-56,125,-98+j*6);c.quadraticCurveTo(115,-21,45,-8);c.closePath()
  c.fillStyle=g;c.fill();c.lineWidth=3;c.strokeStyle='#aa4b0e';c.stroke()
  c.restore()
 }
}
let badges=ctx(1024,256),level=ctx(2048,1024),barrier=ctx(1024,512),fire=ctx(1024,1024)
for(let l=0;l<4;l++){
 let c=badges;c.save();c.translate(l*256+128,128)
 let pal=[['#8e3917','#ffdb92','#bc662f','#68270e','#ffac62'],['#586881','#f3ffff','#91adc4','#34435a','#e5ffff'],['#bf6108','#fff59b','#f89a0c','#914100','#ffe378']][Math.min(2,l)]
 let metal=grad(c,pal)
 if(l===3){c.save();c.scale(.955,1);c.lineJoin="round";wing(c,metal);c.restore()}
 let r=l===3?93:99+l*5
 disc(c,r+3,'#4c290e');disc(c,r,metal);disc(c,r-8,'#532e1a');disc(c,r-12,metal);disc(c,r-24,'#080f23')
 disc(c,r-28,grad(c,['#0d1729','#24364c']))
 for(let j=0;j<8;j++){
  c.save();c.rotate(j*tau/8);c.translate(0,-r+15)
  if(l>=2&&j%2===0){
   c.beginPath();c.moveTo(0,-23);c.lineTo(17,0);c.lineTo(0,13);c.lineTo(-17,0);c.closePath()
   c.fillStyle=grad(c,['#ffed91','#f69717','#7e3304'],17);c.fill()
   c.scale(1,1.33);disc(c,7,l===3?'#20e6ff':'#ae2325')
  }else{disc(c,5,'#694229');disc(c,3,pal[1])}
  c.restore()
 }
 c.restore()
 for(let i=0;i<8;i++){
  c=ctx(256,256);c.translate(128,192)
  let t=i/7,h=[24,66,125,156,161,144,119,106][i],r=[24,40,60,76,86,93,97,98][i]
  let gold=grad(c,['#fff8b4','#ffb918','#ff7800','#fffaa3'],70)
  if(l===3&&i>1){
   c.save();c.translate(0,-55);c.scale(.79,.79);wing(c,gold);c.restore()
   c.save();c.translate(0,-h*.98);c.scale(1,.23);disc(c,45,'#ffab0033');c.strokeStyle='#ffb823';c.lineWidth=11;c.shadowColor='#ff7900';c.shadowBlur=7;c.stroke();c.restore()
  }
  if(l>0)for(let k=-l-2;k<=l+2;k++){if(Math.abs(k)<2)continue;
   let x=k*19
   c.beginPath();c.moveTo(0,0);c.lineTo(x-3,-h*.76);c.lineTo(x+3,-h*.76);c.closePath()
   let g=c.createLinearGradient(0,0,0,-h*.76);g.addColorStop(0,'#ff6f00');g.addColorStop(.67,'#ffae12b0');g.addColorStop(1,'#ffaa0000');c.fillStyle=g;c.fill()
  }
  for(let side of [-1,1]){
   let x=side*(52+l*6)
   let g=c.createLinearGradient(0,0,0,-h)
   g.addColorStop(0,'#ffe665');g.addColorStop(.5,'#ff9b00ae');g.addColorStop(1,'#ffb01100')
   c.fillStyle=g;c.shadowBlur=11;c.shadowColor='#ff5100';c.fillRect(x-10,-h,20,h)
   c.fillStyle=grad(c,['#ffd12d00','#fff9ae','#ff8c00'],h);c.fillRect(x-3,-h,6,h)
  }
  c.shadowBlur=0;c.save();c.scale(1,.32);glow(c,0,0,98)
  for(let k=0;k<2;k++){
   c.beginPath();c.arc(0,0,r*(1-k*.27),0,tau)
   for(let [w,col] of [[8,'#ce4800'],[4,'#ffdc38'],[1.8,'#fff8b1']]){
    c.lineWidth=w;c.strokeStyle=col;c.stroke()
   }
  }
  c.restore()
  if(l>1)for(let j=0;j<l*6;j++)spark(c,cos(j*2.39)*(46+36*t),-h*((j*.317+t)%1),3+j%5)
  level.save();level.beginPath();level.rect(256*i+20,256*l+20,216,216);level.clip()
  level.globalAlpha=[.18,.52,.86,1,.91,.61,.25,.018][i];level.drawImage(c.canvas,i*256,l*256);level.restore()
 }
}
for(let i=0;i<8;i++){
 let c=ctx(256,256);c.drawImage(wall,0,0,256,256);c.translate(128,128)
 for(let j=0;j<4;j++){
  c.rotate(tau/4);c.save();c.globalAlpha=.62+.31*sin(i*tau/8+j*1.57)
  glow(c,0,-86,24);spark(c,0,-86,7);c.restore()
 }
 barrier.drawImage(c.canvas,i%4*256,(i>>2)*256)
}
for(let i=0;i<16;i++){
 let c=ctx(256,256);c.translate(128,192)
 let t=i/15,s=Math.min(1,.2+i*.2),r=50+48*s
 c.save();c.scale(1,.37);glow(c,0,0,119,'#fa4100')
 for(let q=0;q<2;q++){
 c.beginPath()
 for(let j=0;j<=48;j++){
  let a=j*tau/48+t*.65,d=q?r*(j%2?.65:.88):r
  c.lineTo(d*cos(a),d*sin(a))
 }
 c.lineWidth=5;c.strokeStyle='#f33d04';c.stroke();c.strokeStyle='#ffd371';c.lineWidth=2;c.stroke()
 }
 c.restore()
 for(let side of [-1,1])for(let j=0;j<7;j++){
  let h=(105+51*sin(j*1.7+t*11))*s,x=side*(35+j*7),u=sin(t*13+j)*24
  c.save();c.translate(x,5-j*3)
  for(let k=0;k<3;k++){
   c.save();c.scale(1-k*.26,1-k*.22)
   c.beginPath();c.moveTo(-19,0);c.bezierCurveTo(-48,-h*.44,u+15,-h*.61,u,-h);c.bezierCurveTo(u+44,-h*.56,-5,-h*.47,20,0);c.closePath()
   c.shadowColor='#ff4000';c.shadowBlur=k?2:13
   c.fillStyle=grad(c,[['#ff2a02','#a10a04'],['#ff8400','#ff3a08'],['#ffe784','#ffc32d']][k],h);c.fill();c.restore()
  }
  c.restore()
 }
 for(let j=0;j<32;j++){
  let y=(j*.319+t*1.3)%1
  spark(c,(j%2?1:-1)*(35+68*Math.abs(sin(j*76+t))),-y*169,1.7+j%4)
 }
 fire.globalAlpha=[.01,.18,.49,.8,.96,1,1,.97,.94,.87,.77,.63,.45,.28,.12,.01][i]
 fire.drawImage(c.canvas,i%4*256+6,(i>>2)*256+9,244,244)
}
let pixels=badges.getImageData(0,0,1024,256)
for(let i=0;i<pixels.data.length;i++)if(i%4!==3)pixels.data[i]=Math.round(pixels.data[i]/8)*8
badges.putImageData(pixels,0,0)
out['level_badge_atlas.png']=badges.canvas.toDataURL()
for(let [n,c] of Object.entries({level_up_burst:level,barrier_tile:barrier,fx_fire:fire}))out[n+'.webp']=c.canvas.toDataURL('image/webp',.84)
let view=ctx(928,588)
for(let j=0;j<4;j++){
 let c=view;c.save();c.translate(j*232,0)
 c.fillStyle='#103836';c.fillRect(0,0,232,588)
 c.drawImage(badges.canvas,256*j,0,256,256,45,6,104,104)
 c.drawImage(badges.canvas,256*j,0,256,256,165,40,32,32)
 for(let k=0;k<2;k++){
 c.save();c.translate(0,115+157*k);c.fillStyle=k?'#21243d':'#f6dfac';c.fillRect(3,0,226,151)
 c.drawImage(horse,56,22,120,120);c.drawImage(level.canvas,768,j*256,256,256,36,10,160,160);c.restore()
 }
 c.fillStyle=j%2?'#373149':'#e6ce93';c.fillRect(3,429,226,155)
 c.drawImage(barrier.canvas,j*256,0,256,256,9,456,92,92)
 c.drawImage(horse,111,451,103,103);c.drawImage(fire.canvas,256,256,256,256,97,452,130,130)
 c.restore()
}
out['preview.png']=view.canvas.toDataURL()
for(let f=0;f<48;f++){
 let c=ctx(600,224)
 c.fillStyle='#153938';c.fillRect(0,0,600,224)
 for(let j=0;j<3;j++){
  c.save();c.translate(200*j,0);c.fillStyle=['#e7c78d','#993c2e','#275f85'][j]
  c.beginPath();c.roundRect(4,8,192,208,22);c.fill()
  c.drawImage(horse,29,46,142,142)
  let i=Math.floor(f*(j===0?12:16)/24)%16
  if(j===1)c.drawImage(bolt,0,(f%8)*128,1024,128,6,114,188,42)
  else c.drawImage(j===0?frost:fire.canvas,i%4*256,(i>>2)*256,256,256,-4,j===0?9:23,208,208)
  c.restore()
 }
 out['seq/'+f+'.png']=c.canvas.toDataURL()
}
return out
},[src('../../runtime/piece/horse_base/v1/horse.png'),src('../A27/wall.png'),...['aura_frost','chain_bolt'].map(n=>'data:image/webp;base64,'+fs.readFileSync('../../runtime/vfx/'+n+'/v2/'+n+'.webp').toString('base64'))])
for(let [file,url] of Object.entries(result)){
 fs.mkdirSync(require('path').dirname(file),{recursive:true})
 fs.writeFileSync(file,Buffer.from(url.split(',')[1],'base64'))
}
}finally{await b.close()}
})()



