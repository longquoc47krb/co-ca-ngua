const fs=require('fs'),{chromium}=require('../../../node_modules/.pnpm/playwright@1.66.0/node_modules/playwright')
process.chdir(__dirname)
;(async()=>{
const b=await chromium.launch()
try{
const p=await b.newPage()
const out=await p.evaluate(async urls=>{
const [m,v,h]=await Promise.all(urls.map(async u=>{let i=new Image();i.src=u;await i.decode();return i}))
function ctx(w,h=w){
 let e=document.createElement('canvas');e.width=w;e.height=h
 let c=e.getContext('2d');c.imageSmoothingQuality='high';c.lineJoin='round';return c
}
const a=ctx(640,128),d=ctx(256,128),t=ctx(256),f=ctx(1024),w=ctx(1024,512),q=ctx(700,490)
w.drawImage(v,12,12,488,488)
for(let i=0;i<5;i++)a.drawImage(m,i%3*512- (i===1?8:0),i>2?512:0,512,512,i*128+4,4,120,120)
function shape(c,path,color,line=0,edge='#321c37'){
 let l=new Path2D(path);c.fillStyle=color;c.fill(l)
 if(line){c.strokeStyle=edge;c.lineWidth=line;c.stroke(l)}
}
shape(d,'M64 9 L116 25 Q116 94 64 119 Q12 94 12 25Z','#7b3fb5',11)
shape(d,'M64 26L75 48L101 51L82 69L86 94L64 82L42 94L46 69L27 51L53 48Z','#fff4c8')
d.beginPath();d.arc(192,64,54,0,7);d.fillStyle='#0f7c8c';d.fill();d.lineWidth=11;d.strokeStyle='#132839';d.stroke()
shape(d,'M156 53Q171 19 192 43Q215 19 228 53Q234 72 192 99Q150 72 156 53','#fff4c8')
t.fillStyle='#a4582c';t.fillRect(0,0,256,256)
for(let [r,color] of [[14,'#ffd88a'],[22,'#9c572b'],[26,'#ffe6ab']]){
 t.fillStyle=color;t.beginPath();t.roundRect(r,r,256-2*r,256-2*r,30);t.fill()
}
for(let j=0;j<12;j++)for(let i=0;i<10;i++){
 t.fillStyle=(i+j)%2?'#ce822822':'#ffffff33';t.fillRect(28+i*20,32+j*16,19,15)
}
shape(t,'M128 40L207 68Q207 182 128 217Q49 182 49 68Z','#644131',7,'#ae6934')
shape(t,'M65 117L128 66L191 117L180 129L128 89L76 129ZM89 128L128 99L167 128V157L140 176V137H116V176L89 157Z','#fff5cf')
for(let k=1;k<15;k++){
 let c=ctx(256)
 for(let i=0;i<8;i++){
  let u=(k-i%4)/11
  if(u<=0||u>=1)continue
  let s=i%2?1:-1,r=i>>1,x=128+s*(14+u*(83-r*9)+13*Math.sin(u*5+r)),y=170-6*r-u*u*(105+r*12)
  c.save();c.translate(x,y);c.rotate(s*(1-u)*1.25)
  c.globalAlpha=Math.min(1,u*6,(1-u)*4)
  let z=(.8+.16*r)*Math.sin(Math.PI*u)**.55;c.scale(z,z)
  c.shadowBlur=12;c.shadowColor='#00cbff'
  shape(c,'M0 -9 Q14 -5 0 27 Q-14 -5 0 -9','#28dfff',2,'#147cf9')
  shape(c,'M0 -6Q7 -5 0 13Q-7 -5 0 -6','white')
  c.rotate(-s*u*4);c.translate(14,12)
  shape(c,'M0 -7L2 -2L6 0L2 2L0 7L-2 2L-6 0L-2 -2Z','#baffff')
  c.restore()
 }
 f.drawImage(c.canvas,k%4*256,Math.floor(k/4)*256)
}
q.fillStyle='#21483c';q.fillRect(0,0,700,490)
q.drawImage(a.canvas,30,0);q.drawImage(d.canvas,12,130);q.drawImage(t.canvas,276,132,120,120)
q.drawImage(a.canvas,422,150,160,32);q.drawImage(d.canvas,484,200,36,18)
q.drawImage(w.canvas,4,263,432,216)
for(let i=0;i<3;i++){
 let x=202+i*166,k=4+i*4;q.drawImage(h,x+40,318,90,90)
 q.drawImage(f.canvas,k%4*256,Math.floor(k/4)*256,256,256,x,280,170,170)
}
return Object.fromEntries(Object.entries({mode_icon_atlas:a,team_badge_atlas:d,fx_energy_drain:f,team_victory:w,tile:t,preview:q}).map(([n,c])=>[''+n+([t,q].includes(c)?'.png':'.webp'),c.canvas.toDataURL([t,q].includes(c)?'image/png':'image/webp',.94)]))
},['modes.png','victory.png','../../runtime/piece/horse_base/v1/horse.png'].map(n=>'data:image/png;base64,'+fs.readFileSync(n).toString('base64')))
for(let [n,u] of Object.entries(out))fs.writeFileSync(n,Buffer.from(u.split(',')[1],'base64'))
}finally{await b.close()}
})()
