const fs=require('fs'),{chromium}=require('../../../../node_modules/.pnpm/playwright@1.66.0/node_modules/playwright')
process.chdir(__dirname)
;(async()=>{
const browser=await chromium.launch()
try{
let page=await browser.newPage()
await page.exposeFunction('save',(n,u)=>fs.writeFileSync(n,Buffer.from(u.split(',')[1],'base64')))
await page.evaluate(async urls=>{
const load=async u=>{let im=new Image();im.src=u;await im.decode();return im}
const [horse,old]=await Promise.all(urls.map(load))
function ctx(w,h=w){let e=document.createElement('canvas');e.width=w;e.height=h;let c=e.getContext('2d');c.imageSmoothingQuality='high';return c}
const sheet=ctx(1024),T=Math.PI*2,{sin,cos}=Math
let seed=93218
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function fracture([x,y],[u,v],depth,rough=.22){
 if(!depth)return [[x,y],[u,v]]
 let a=(rand()-.5)*rough*2,b=.32+rand()*.36
 let m=[x+b*(u-x)-a*(v-y),y+b*(v-y)+a*(u-x)]
 return [...fracture([x,y],m,depth-1,rough*.94).slice(0,-1),...fracture(m,[u,v],depth-1,rough*.94)]
}
function discharge(nodes,side){
 let main=nodes.slice(1).flatMap((n,j)=>fracture(nodes[j],n,3).slice(0,-1));main.push(nodes.at(-1))
 let lines=[]
 for(let i=2;i<main.length-3;i+=2+Math.floor(rand()*5)){
  let [x,y]=main[i],d=rand()<.64?side:-side
  let u=Math.max(-112,Math.min(112,x+d*(14+rand()*50))),v=Math.min(18,y+12+65*rand())
  let branch=fracture([x,y],[u,v],4,.29)
  lines.push([branch,.5+rand()*.86,i/main.length])
  for(let j of [5,9]){
   let [a,b]=branch[j]
   lines.push([fracture([a,b],[a-d*rand()*26,b+rand()*24],3,.28),.58,i/main.length])
  }
 }
 return [...lines,[main,3.45,0]]
}
const first=discharge([[-21,-181],[-52,-158],[-45,-134],[-74,-92],[-53,-82],[-58,-61],[-20,-32],[0,0]],-1)
const second=discharge([[93,-181],[74,-149],[85,-123],[61,-88],[70,-74],[47,-34],[30,-36],[0,0]],1)
const cracks=Array.from({length:10},(_,j)=>{let a=j*T/10+rand()*.38;return fracture([0,0],[(62+rand()*44)*cos(a),34*sin(a)],4,.16)})
const sparks=Array.from({length:48},()=>[rand()*T,24+rand()*83,22+rand()*104,rand()*3,.8+rand()*2])
for(let i=0;i<16;i++){
 let c=ctx(256);c.translate(128,192);c.lineJoin=c.lineCap='round'
 let t=Math.max(0,(i-3)/12),impact=[0,.04,.17,.65,1,.82,.57,.74,.63,.48,.32,.22,.15,.09,.045,0][i]
 function glow(x,y,r,col,alpha){
 c.save();c.globalAlpha*=alpha;let g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,col);g.addColorStop(.35,col+'82');g.addColorStop(1,col+'00');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore()
 }
 function stroke(w,col){c.strokeStyle=col;c.lineWidth=w;c.stroke()}
 function path(pts){c.beginPath();for(let [x,y] of pts)c.lineTo(x,y)}
 function zap(lines,front,weight){
 if(weight<=0)return
 for(let [pts,w,delay] of lines){
 let trunk=w>2
 if(front<delay)continue
 let n=Math.min(pts.length,Math.ceil(pts.length*(front-delay)/(trunk?1:.25)))
 let power=weight*(trunk?1:.42+.58*rand())
 c.save();c.globalAlpha=power
 path(pts.slice(0,n))
 c.shadowColor='#5f0aff';c.shadowBlur=trunk?19:8;stroke(w*3.6,'#5312ceac')
 c.shadowBlur=trunk?7:3;c.shadowColor='#ba77ff';stroke(w*2,'#c07aff')
 c.shadowBlur=0;stroke(w,trunk?'#fffbc1':'#f6eaff')
 if(trunk){stroke(w*.5,'#fffffa');for(let j=2;j<n;j+=9)glow(...pts[j],14,'#ead5ff',.5)}
 c.restore()
 }}
 c.save();c.scale(1,.35);c.globalAlpha=impact
 let radius=24+78*(1-(1-t)**4)
 glow(0,0,112,'#6824ff',.9)
 c.beginPath();c.arc(0,0,radius,0,T);stroke(9,'#631bd6');stroke(4,'#dfacff')
 for(let j=0;j<12;j++){let a=j*T/12;path([[-.1,.9],[0,.72],[.1,.9]].map(([b,d])=>[radius*d*cos(a+b),radius*d*sin(a+b)]));stroke(3,'#e8bbff')}
 c.restore()
 c.save();c.globalAlpha=impact
 for(let pts of cracks){path(pts.slice(0,Math.floor(pts.length*Math.min(1,t*5+.27))));stroke(4,'#7637bc');stroke(1.6,'#ffed99')}
 c.restore()
 zap(first,[0,.22,.56,.94,1,1,1,1,1,1,1,1,1,1,1,1][i],[0,.35,.63,.86,1,.85,.6,.39,.21,.13,.08,0,0,0,0,0][i])
 zap(second,i===5?.36:i===6?.72:1,[0,0,0,0,0,.15,.4,.89,.71,.45,.26,.13,.04,0,0,0][i])
 c.save();c.globalAlpha=Math.min(1,impact*1.5)
 for(let [b,d,h,lag,w] of sparks){
 let q=(i-3-lag)/10;if(q<0||q>1)continue
 let pos=z=>[cos(b)*d*(1-(1-z)**2),sin(b)*d*z*.32-h*z*(1.8-1.65*z)]
 let [x,y]=pos(q)
 c.save();c.globalAlpha*=1-q;glow(x,y,w*3,'#cb6cff',1);path([[x,y],pos(Math.max(0,q-.067))]);stroke(w*1.9,'#8e39f3');stroke(w*.83,'#fff5ab');c.restore()
 }
 glow(0,0,46,'#ffc235',.95);glow(0,-3,21,'#fffcc0',1)
 c.scale(1,.12);glow(0,0,98,'#fff99c',1);c.restore()
 c.globalCompositeOperation='destination-out'
 let g=c.createRadialGradient(12,-107,12,12,-107,50);g.addColorStop(0,'#000f');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(-40,-160,105,106)
 sheet.drawImage(c.canvas,i%4*256+6,(i>>2)*256+9,244,244)
}
let url
for(let q=.94;q>.3;q-=.04){url=sheet.canvas.toDataURL('image/webp',q);if(url.length*.75<406000)break}
await save('fx_lightning.webp',url)
let art=await load(url)
function frame(c,x,y,i,img,color){
 c.fillStyle=color;c.fillRect(x,y,196,196);c.drawImage(horse,x+36,y+27,128,128)
 c.drawImage(img,i%4*256,(i>>2)*256,256,256,x+1,y,194,194)
}
let gallery=ctx(800,400)
for(let j=0;j<8;j++)frame(gallery,j%4*200,Math.floor(j/4)*200,[2,4,7,10][j%4],j<4?old:art,['#d9ae76','#803a36','#275889','#e4b944'][j%4])
await save('comparison.png',gallery.canvas.toDataURL())
for(let j=0;j<24;j++){
 let c=ctx(600,200);c.fillStyle='#0d242d';c.fillRect(0,0,600,200)
 for(let k=0;k<3;k++)frame(c,k*200+2,2,Math.min(j,15),art,['#e4bd85','#90413f','#244269'][k])
 await save('seq/'+j+'.png',c.canvas.toDataURL())
}
},['piece/horse_base/v1/horse.png','vfx/fx_lightning/v3/fx_lightning.webp'].map(n=>'data:image/'+n.split('.').pop()+';base64,'+fs.readFileSync('../../../runtime/'+n).toString('base64')))
}finally{await browser.close()}
})()
