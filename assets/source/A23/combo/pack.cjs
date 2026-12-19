const fs=require('fs'),{chromium}=require('../../../../node_modules/.pnpm/playwright@1.66.0/node_modules/playwright')
process.chdir(__dirname)
const src=p=>'data:image/png;base64,'+fs.readFileSync(p).toString('base64')
;(async()=>{
const b=await chromium.launch()
try{
const page=await b.newPage()
const results=await page.evaluate(async urls=>{
const load=async u=>{let i=new Image();i.src=u;await i.decode();return i}
const [art,horse]=await Promise.all(urls.map(load))
function canvas(w,h){let e=document.createElement('canvas');e.width=w;e.height=h;let c=e.getContext('2d');c.imageSmoothingQuality='high';return c}
const out={},tau=2*Math.PI,{sin,cos}=Math
function glow(c,x,y,r,color='#ff7300'){
 let g=c.createRadialGradient(x,y,0,x,y,r)
 for(let [t,a] of [[0,'ff'],[.3,'93'],[.65,'30'],[1,'00']])g.addColorStop(t,color+a)
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
function fire(c,w){
 c.shadowColor='#ff5b00';c.shadowBlur=9
 for(let [k,col] of [[1.9,'#ce4000af'],[1.25,'#ff9000'],[.54,'#fff29a']]){
 c.lineWidth=w*k;c.strokeStyle=col;c.stroke();c.shadowBlur=0
 }}
const burst=canvas(2048,768),trail=canvas(1024,512),banner=canvas(1536,384),bits=canvas(1024,256)
for(let l=0;l<3;l++){
 const y=[0,569,1080,1774],s=[.56,.56,.45][l]
 banner.drawImage(art,0,y[l],887,y[l+1]-y[l],512*l+6,192-( [376,901,1496][l]-y[l])*s,500,(y[l+1]-y[l])*s)
 for(let i=0;i<8;i++){
 let c=canvas(256,256),p=[.24,.16,.55,.81,.94,.98,1,1][i],r=(54+l*15)*p
 c.translate(128,128);c.scale(1,.64)
 glow(c,0,0,r*1.19,'#ed4700')
 if(l===2){c.beginPath();c.arc(0,0,r*1.07,0,tau);fire(c,1.9)
 c.beginPath();for(let j=0;j<32;j++){let a=j*tau/32+i*.055,d=r*(j%2?.67:.94);c.lineTo(d*cos(a),d*sin(a))}c.closePath();fire(c,2)}
 c.beginPath();c.arc(0,0,r*.87,0,tau);fire(c,4+l)
 if(l>0){c.beginPath();for(let j=0;j<6;j++) {let a=j*tau/6+i*.16;c.moveTo(r*.6*cos(a),r*.6*sin(a));c.arc(0,0,r*.6,a,a+.68)}fire(c,2.7)}
 c.scale(1,1/.64)
 for(let j=0;j<10+6*l;j++){
 let a=j*2.4,lng=r*(.62+.48*(.5+.5*sin(j*35))),x=cos(a)*lng,y=sin(a)*lng*.82
 c.save();c.translate(x,y);c.rotate(Math.atan2(y,x))
 glow(c,0,0,8)
 c.beginPath();c.moveTo(-lng*(i<5?.43:.13),0);c.lineTo(4,0);fire(c,1.3+j%4*.55)
 c.restore()
 }
 for(let j=0;j<12+l*8;j++){
 let a=j*2.399,d=Math.min(94,r*(.87+.57*Math.abs(sin(j*73)))),x=d*cos(a),y=d*sin(a)*.81
 glow(c,x,y,7,'#ff6900')
 c.beginPath();c.moveTo(x,y);c.lineTo(x*1.034,y*1.034);fire(c,1.3+j%3*.49)
 }
 c.scale(1,.47);glow(c,0,0,r*.79,'#ffad00');glow(c,0,0,r*.4,'#fff5aa')
 c.beginPath();c.moveTo(-r*.6,0);c.lineTo(r*.6,0);fire(c,3)
 burst.save();burst.beginPath();burst.rect(i*256+26,l*256+26,204,204);burst.clip()
 burst.globalAlpha=[.34,.64,.94,1,.85,.52,.23,.024][i]
 burst.drawImage(c.canvas,i*256,l*256);burst.restore()
 }}
for(let l=0;l<4;l++)for(let i=0;i<8;i++){
 let c=canvas(128,128),t=i*tau/8
 c.beginPath();c.rect(0,26,128,76);c.clip()
 for(let j=0;j<3+l;j++){
 c.beginPath()
 for(let x=-18;x<=146;x++){
 let a=tau*x/128,y=64+(j?8+l*2:3)*sin(a-t+j*2)+3*sin(2*a+t+j)+2*cos(3*a-t*2)
 c.lineTo(x,y)}
 fire(c,j?1.6:6)
 }
 for(let k=0;k<11;k++){
 let x=(k*37+i*16)%128,y=64+24*sin(k*18+t)
 for(let u of [x-128,x,x+128])glow(c,u,y,4+k%3,'#ffad00')
 }
 for(let x of [i*16-128,i*16,i*16+128]){
 let y=64+3*sin(3*t)+2*cos(t)
 glow(c,x,y,23);c.beginPath();c.moveTo(x-24,y-10);c.lineTo(x+8,y);c.lineTo(x-24,y+10);fire(c,3)
 }
 trail.drawImage(c.canvas,i*128,l*128)
}
const shapes=['M22 31 Q63 42 105 13 L86 88 Q54 114 18 101 Z','M68 8 C102 54 39 35 104 69 Q101 115 60 115 C6 104 19 65 43 41 Q37 60 50 60 Q75 50 68 8','M21 33 L97 12 L78 46 L108 77 L39 115 L52 67 Z','M62 9 Q68 59 118 60 Q71 66 66 118 Q56 72 10 67 Q54 56 62 9','M18 23 Q96 0 91 42 Q88 58 59 77 L103 90 L84 114 Q0 100 52 59 Q78 36 20 51 Z','M64 8 L105 58 L61 117 L22 70 Z','M23 91 Q72 77 85 9 Q132 88 43 109 Z','M13 44 L50 41 L73 11 L78 45 L115 62 L79 76 L66 112 L44 78 L12 81 L32 60 Z']
for(let [j,path] of shapes.entries()){
 let c=bits;c.save();c.translate(j*128+64,64);c.scale(.88,.88);c.translate(-64,-64)
 let [dark,mid,light]=[['#c54700','#ffab05','#fff398'],['#b50e12','#ff4024','#ffdf61'],['#006458','#00c99a','#afffea'],['#620a90','#ad41ff','#ffcfff']][j%4]
 let g=c.createLinearGradient(24,15,90,108)
 ;[dark,mid,light,mid,dark,light,mid].forEach((v,k)=>g.addColorStop(k/6,v))
 c.shadowBlur=8;c.shadowColor=mid;c.fillStyle=g;c.fill(new Path2D(path));c.shadowBlur=0
 c.clip(new Path2D(path));glow(c,57,53,24,light);c.restore()
}
for(let [k,c] of Object.entries({banner,burst,trail,confetti:bits}))out[k]=c.canvas.toDataURL('image/webp',k==='banner'?.85:k==='trail'?.74:.94)
let [B,E,T,F]=await Promise.all(Object.values(out).map(load))
const view=canvas(960,550)
for(let l=0;l<3;l++){
 let c=view;c.save();c.translate(l*320,0);c.fillStyle='#123733';c.fillRect(0,0,320,550)
 c.drawImage(B,l*512,0,512,384,4,-5,312,234)
 for(let j=0;j<2;j++){
 c.save();c.translate(0,211+155*j);c.fillStyle=j?'#253447':'#f6dfa6';c.beginPath();c.roundRect(5,0,310,148,20);c.fill()
 for(let u=0;u<3;u++)c.drawImage(T,3*128,l*128,128,128,42+64*u,66,64,64)
 c.drawImage(horse,17,17,92,92)
 c.drawImage(E,768,256*l,256,256,165,33,130,130)
 if(l)for(let k=0;k<l*4;k++)c.drawImage(F,k*128,0,128,128,109+k*25,11+27*(k%2),23,23)
 c.restore()
 }
 c.restore()
}
out.preview=view.canvas.toDataURL()
return out
},[src('ribbons.png'),src('../../../runtime/piece/horse_base/v1/horse.png')])
for(let [k,u] of Object.entries(results)){
 let data=Buffer.from(u.split(',')[1],'base64');console.log(k,data.length)
 fs.writeFileSync(k==='preview'?'preview.png':'combo_'+k+'.webp',data)
}
}finally{await b.close()}
})()

