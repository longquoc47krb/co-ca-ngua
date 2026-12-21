const fs=require('fs'),{chromium}=require('../../../../node_modules/.pnpm/playwright@1.66.0/node_modules/playwright')
process.chdir(__dirname)
const src=n=>'data:image/'+n.split('.').pop()+';base64,'+fs.readFileSync('../../../runtime/'+n).toString('base64')
;(async()=>{
let browser=await chromium.launch()
try{
let page=await browser.newPage()
await page.exposeFunction('write',(n,url)=>fs.writeFileSync(n,Buffer.from(url.split(',')[1],'base64')))
await page.evaluate(async urls=>{
const load=async url=>{let i=new Image();i.src=url;await i.decode();return i}
let [horse,bag]=await Promise.all(urls.map(load))
function ctx(w,h=w){let e=document.createElement('canvas');e.width=w;e.height=h;let c=e.getContext('2d');c.imageSmoothingQuality='high';return c}
const {sin,cos,PI}=Math,T=2*PI
const colors={shield:'ffffff ffffff',wind:'008877 85ffe1',stone:'75422b e6bd84',cloud:'6689c4 e1f6ff',lightning:'8726e2 ffea49',roots:'4d6113 95e959',ice:'007dd5 95efff',wave:'004ebe 32cfff',talisman:'d24b00 ffda47',grass:'27832d b9f44e',rope:'86421f f8c775',bell:'b6530e ffce46',fortune:'e35209 ffc430'}
let sheets=[]
for(let [id,pal] of Object.entries(colors)){
let [dark,mid]=pal.split(' ').map(h=>'#'+h),loop=id==='shield',sheet=ctx(1024,loop?512:1024)
for(let i=0;i<(loop?8:16);i++){
 let c=ctx(256),t=i/15,a=loop?T*i/8:t*T,grow=loop?1:Math.min(1,.13+i*.205),gold='#ffcf38'
 c.lineCap=c.lineJoin='round';c.translate(128,192)
 function light(x,y,r,col=mid){
 let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(.33,col+'95');g.addColorStop(1,col+'00')
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
 function star(x,y,r,col=mid){
 light(x,y,2.2*r,col);c.fillStyle='#fffdea';c.beginPath()
 for(let k=0;k<8;k++){let d=k%2?.26*r:r;c.lineTo(x+cos(k*PI/4)*d*.78,y+sin(k*PI/4)*d)}c.fill()}
 function grad(x,y,X,Y,...cl){let g=c.createLinearGradient(x,y,X,Y);cl.forEach((s,j)=>g.addColorStop(j/(cl.length-1),s));return g}
 function fill(p,col){c.fillStyle=col;c.fill(new Path2D(p))}
 function line(w,col){c.strokeStyle=col;c.lineWidth=w;c.stroke()}
 function shine(w){
 c.shadowBlur=12;c.shadowColor=dark;line(w*1.9,dark+'aa');c.shadowBlur=0;line(w*1.15,mid);line(w*.37,'#fffde0')}
 function ellipse(x,y,r,h){c.beginPath();c.ellipse(x,y,r,h,0,0,T)}
 function local(x,y,b,s,fn){c.save();c.translate(x,y);c.rotate(b);c.scale(s,s);fn();c.restore()}
 function leaf(x,y,b,s){local(x,y,b,s,()=>{
 fill('M-13 0Q0 -15 15 -4Q4 9 -13 0',grad(0,-9,0,5,'#efffa0','#85ca21','#18743a'))
 c.beginPath();c.moveTo(-12,0);c.lineTo(10,-4);line(1.3,'#e5ff94')})}
 let r=loop?85+3*sin(a):grow*(77+20*t)
 c.save();c.scale(1,.34);c.globalAlpha=loop?.42:.71
 ellipse(0,0,r,r);shine(4)
 c.beginPath()
 for(let j=0;j<=48;j++){let b=j*T/48+a*.25,d=r*(j%2?.69:.91);c.lineTo(d*cos(b),d*sin(b))}
 line(2.7,mid);c.restore()
 if(loop){
  let d=99+3*sin(a)
  c.save();c.translate(0,-65)
  c.beginPath();c.arc(0,0,d,0,T)
  let glow=c.createRadialGradient(0,0,58,0,0,d)
  for(let [v,h] of [[0,'00'],[.68,'20'],[1,'aa']])glow.addColorStop(v,'#ffffff'+h)
  c.fillStyle=glow;c.fill();line(2,'#ffffffbb')
  for(let j=0;j<6;j++){
   let b=j*T/6+a
   c.beginPath();c.arc(0,0,d-7+3*sin(a+j),b,b+.55+.2*cos(a+j));line(3,'white')
   star(d*cos(b),d*sin(b),4+2*sin(a+j))
  }
  c.restore()
 }
 if(id==='wind'||id==='wave'){
  let water=id==='wave'
  for(let j=0;j<3;j++){
   let y=(water?-7:10)-j*(water?18:38)*grow,b=a*(water?-1:1)+j*2
   c.save();c.translate(0,y);c.rotate((water?.055:.19)*sin(b));c.scale(1,.35)
   for(let k=0;k<48;k++){
    let q=b+k*.104,d=(65+j*11+9*sin(q*3+a))*grow
    c.beginPath();c.arc(0,0,d,q,q+.139);c.globalAlpha=.1+.88*k/48;shine((water?27:9)*(k+1)/48)
   }
   c.restore()
   if(water)for(let k=0;k<19;k++){
    let x=-81+9*k,h=5+10*(1+cos(k*.61+a))
    let u=k/18
    c.save();c.globalAlpha=.94*sin(u*PI)
    let Y=y+17*sin(PI*u)-h
    {light(x,Y,13,'#70cfff');ellipse(x,Y,6,4);c.fillStyle='#e3fcff';c.fill()}
    c.restore()
   }
  }
 }
 if(id==='stone'||id==='talisman'){
  let stone=id==='stone'
  for(let j=0;j<7;j++){
   let b=j*T/7+a*.32,d=109-57*grow+21*t
   local(cos(b)*d,24*sin(b)-16,stone?b+t:b*.24,stone?1:.8,()=>{
    if(stone){fill('M-18 0L-7 -15L15 -9L19 5L4 18L-15 11Z',grad(0,-15,4,15,'#fff2c8','#a98c79','#422e2c'));fill('M-18 0L-7 -15L15 -9L0 0Z','#edd3ad')}
    else{c.rotate(a);c.fillStyle='#ffcd43';c.fillRect(-8,-19,16,38);c.fillStyle='#bd3b13';c.fillRect(-5,-10,10,9)}
   })
  }
  local(0,-26,0,grow,()=>{
   light(0,0,63)
   fill('M-42 -30L0 -45L42 -30Q42 11 0 36Q-42 11 -42 -30',grad(-35,-40,27,29,'#fffbe1',mid,dark,mid))
   fill('M-34 -25L0 -37L34 -25Q32 10 0 27Q-32 10 -34 -25',grad(-32,0,32,0,dark,mid,dark))
   if(stone)fill('M0 -37L34 -25Q32 10 0 27Z','#453022a1')
   else {c.rotate(.26*cos(a));c.fillStyle='#ffe590';c.fillRect(-13,-34,26,55);fill('M0 -28L9 -13L0 9L-9 -13Z','#c7430b')}
   star(-3,-14,11)
  })
 }
 if(id==='cloud')for(let j=0;j<31;j++){
  let b=j*2.4+a,x=cos(b)*77*grow,y=19*sin(b)-t*62+9*sin(4*b),d=18+j%5*2
  let g=c.createRadialGradient(x-4,y-6,1,x,y,d)
  for(let [v,h] of [[0,'#fffefa'],[.48,'#e4f3fff7'],[.87,'#799bda55'],[1,'#7791da00']])g.addColorStop(v,h)
  c.fillStyle=g;c.fillRect(x-d,y-d,2*d,2*d);if(j%6===0)star(x,y-14,8,gold)
 }
 if(id==='lightning'){
  for(let j=-1;j<=1;j++){
   c.beginPath();c.moveTo(0,0)
   for(let k=1;k<=10;k++){let v=k/10;c.lineTo(((j?j*69:-36)+14*sin(k*9+i*.85+j))*Math.min(1,v*3),-v*(j?112:179)*grow)}
   shine(j?3.5:7)
  }
  light(0,-6,45);star(0,-7,23)
 }
 if(id==='grass'||id==='roots'||id==='ice'){
  for(let j=0;j<12;j++){
   let b=T*j/12,x=73*cos(b),y=20*sin(b),h=(38+53*Math.abs(cos(b)))*(1-.27*sin(17*j))*grow
   local(x,y,.38*cos(b)+.09*sin(a+j),1,()=>{
    if(id==='ice'){
     let w=12+j%5
     fill('M-'+w+' 0L-'+w+' -'+h*.58+'L0 -'+h+'L'+w+' -'+h*.72+'L'+w+' 1Z',grad(-w,0,w,0,'#005cab','#aafcff','#4eacf8','#edffff'))
     fill('M0 -'+h+'L'+w+' -'+h*.72+'L0 1Z','#ffffffa0')
     star(0,-h,5)
    }else if(id==='roots'){
     c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-42,-h*.22,38,-h*.6,0,-h)
     line(13,grad(0,0,0,-h,'#492716','#916032','#439027'));line(3,'#deab5d')
     leaf(0,-h,.6+j,1.1);leaf(5,-h*.71,-.5,1)
    }else{
     c.beginPath();c.moveTo(-6,0);c.quadraticCurveTo(-7,-h*.66,18,-h);c.quadraticCurveTo(3,-h*.61,6,0)
     c.fillStyle=grad(0,0,0,-h,'#1c672a','#86dd24','#e6ff93');c.fill()
    }
   })
  }
 }
 if(id==='rope'){
  for(let j=0;j<3;j++){
   let d=101-43*grow+5*sin(a),h=-44+j*21
   c.save();c.translate(0,h);c.rotate(.14*cos(j+a));c.scale(1,.35)
   c.beginPath();c.arc(0,0,d,j,j+T*grow);line(16,'#68391e');line(12,mid)
   c.setLineDash([4,9]);c.lineDashOffset=-22*t;line(11,'#b67639');line(5,'#ffe3a0');c.restore()
  }
 }
 if(id==='bell'){
  for(let j=0;j<3;j++){
   let q=(t*1.5+j/3)%1
   c.save();c.globalAlpha=1-q;ellipse(0,-29,36+70*q,20+51*q);shine(2.7);c.restore()
  }
  local(0,-48,.5*sin(2*a),grow,()=>{
   light(0,20,61)
   ellipse(0,37,10,10);c.fillStyle=gold;c.fill()
   fill('M-36 33Q-24 21 -24 0A24 24 0 0 1 24 0Q24 22 36 33Z',grad(-34,0,34,0,dark,gold,'#fffad1',gold,dark))
   ellipse(0,33,36,6);line(4,'#ffe192');star(-12,-9,8)
  })
  for(let j of [-1,1])local(j*70,-30-101*t,.16*j,1,()=>{
   ellipse(0,0,9,6);c.fillStyle=gold;c.fill()
   c.beginPath();c.moveTo(6,0);c.lineTo(6,-24);c.lineTo(17,-16);shine(3)
  })
 }
 if(id==='fortune'){
  local(0,-28,.1*sin(a),grow,()=>{light(0,-22,59);c.drawImage(bag,-52,-52,104,104)})
  for(let j=0;j<13;j++){
   let u=(t+j*.17)%1
   local(sin(j*24)*85,-30-137*4*u*(1-u),j+a,1,()=>{
    c.scale(.34+.66*Math.abs(cos(j+a*2)),1);ellipse(0,0,11,11);c.fillStyle=grad(0,-10,0,10,'#fff3a9',gold,dark);c.fill();line(2,'#ffde56')
    c.fillStyle='#a14604';c.fillRect(-3,-3,6,6)
   })
  }
 }
 if(!loop)for(let j=0;j<22;j++){
  let u=(j*.618+t*.91)%1,x=(j%2?-1:1)*(46+50*Math.abs(sin(j*3.8+a*.37))),y=14-u*178
  c.save();c.globalAlpha=sin(PI*u)*grow
  if((id==='wind'||id==='grass'||id==='roots')&&j%3===0)leaf(x,y,a+j,.7)
  else if(id==='ice'&&j%4===0)local(x,y,a,1,()=>{for(let k=0;k<3;k++){c.rotate(PI/3);c.beginPath();c.moveTo(-8,0);c.lineTo(8,0);line(2,'#d2faff')}})
  else star(x,y,2+j%5,id==='cloud'?gold:mid)
  c.restore()
 }
 if(!loop){
  c.globalCompositeOperation='destination-out'
  let g=c.createRadialGradient(10,-108,9,10,-108,52)
  g.addColorStop(0,'#000d');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(-45,-163,110,110)
 }
 sheet.globalAlpha=loop?1:[.006,.21,.6,.88,1,1,.98,.95,.89,.81,.7,.57,.4,.23,.09,.006][i]
 sheet.drawImage(c.canvas,i%4*256+5,(i>>2)*256+(loop?5:7.5),246,246)
}
let name=loop?'shield':'fx_'+id
let url
if(loop){
 let p=sheet.getImageData(0,0,1024,512)
 for(let j=0;j<p.data.length;j+=4)if(p.data[j+3])p.data[j]=p.data[j+1]=p.data[j+2]=255
 sheet.putImageData(p,0,0);url=sheet.canvas.toDataURL()
}else for(let q=.91;q>.25;q-=.04){url=sheet.canvas.toDataURL('image/webp',q);if(url.length*.75<408000)break}
await write(name+(loop?'.png':'.webp'),url)
sheets.push([id,await load(url)])
}
for(let f=0;f<49;f++){
 let c=ctx(800,640);c.fillStyle='#102d30';c.fillRect(0,0,800,640)
 sheets.forEach(([id,im],j)=>{
  let x=(j===12?300:j%4*200),y=(j>>2)*160
  c.fillStyle=['#dbb37a','#a84139','#226294','#e8bb3b'][(j+(j>>2))%4]
  c.beginPath();c.roundRect(x+4,y+4,192,152,16);c.fill()
  c.drawImage(horse,x+48,y+24,104,104)
  let fps=[12,16/.9,16,16,20,16,16/1.1,16/1.1,16,16/.9,16,16/1.1,16][j]
  let i=f===48?5:j?Math.min(15,Math.floor((f%24)*fps/20)):Math.floor(f*.6)%8
  c.drawImage(im,i%4*256,(i>>2)*256,256,256,x+28,y+(j?10:1),144,144)
  c.fillStyle='#122833';c.font='bold 13px Arial';c.fillRect(x+8,y+134,78,20);c.fillStyle='#fff2bd';c.fillText(id,x+14,y+149)
 })
 await write(f===48?'gallery.png':'seq/'+f+'.png',c.canvas.toDataURL())
}
},[src('piece/horse_base/v1/horse.png'),src('ui/item_art/v1/board/tui_than_tai.webp')])
}finally{await browser.close()}
})()

