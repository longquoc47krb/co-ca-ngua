const fs=require('fs'),{chromium}=require('../../../../node_modules/.pnpm/playwright@1.66.0/node_modules/playwright')
process.chdir(__dirname)
;(async()=>{
const browser=await chromium.launch()
try{
let page=await browser.newPage()
await page.exposeFunction('save',(name,data)=>fs.writeFileSync(name,Buffer.from(data.split(',')[1],'base64')))
await page.evaluate(async source=>{
const load=async src=>{let im=new Image();im.src=src;await im.decode();return im}
let horse=await load(source)
function ctx(w,h=w){let e=document.createElement('canvas');e.width=w;e.height=h;let c=e.getContext('2d');c.imageSmoothingQuality='high';return c}
const {sin,cos,PI,abs,pow}=Math,T=2*PI
const pal={wind:['#007c76','#36efbf','#dcfff3'],stone:['#853415','#ff992e','#fff3ae'],cloud:['#5367ce','#a6cbff','#fff6ec'],lightning:['#6315cb','#bf61ff','#fff89b'],roots:['#115431','#80e833','#eeff85'],ice:['#1342cd','#33cdff','#efffff'],wave:['#082fa2','#009dff','#a2ffff'],fire:['#b40925','#ff5508','#fff196']}
let sheets=[]
for(let [id,[D,M,H]] of Object.entries(pal)){
 let sheet=ctx(1024)
 for(let i=0;i<16;i++){
 let c=ctx(256),t=i/15,a=T*t,g=[.55,.27,.45,.74,.95,1][i]||1,p=Math.max(0,(i-2)/13),r=31+70*(1-(1-p)**4),power=Math.exp(-((i-5)**2)/20)
 c.translate(128,192);c.lineCap=c.lineJoin='round'
 function stops(g,cols){cols.forEach((col,j)=>g.addColorStop(j/(cols.length-1),col));return g}
 function grad(x,y,u,v,...cols){return stops(c.createLinearGradient(x,y,u,v),cols)}
 function glow(x,y,r,col=M,k=1){
 c.save();c.globalAlpha*=k;c.fillStyle=stops(c.createRadialGradient(x,y,0,x,y,r),[col,col+'85',col+'25',col+'00']);c.fillRect(x-r,y-r,r*2,r*2);c.restore()}
 function shape(points,col){c.beginPath();points.forEach(([x,y])=>c.lineTo(x,y));c.closePath();c.fillStyle=col;c.fill()}
 function local(x,y,b,k,fn){c.save();c.translate(x,y);c.rotate(b);c.scale(k,k);fn();c.restore()}
 function stroke(w,col){c.strokeStyle=col;c.lineWidth=w;c.stroke()}
 function star(x,y,s,col=H){glow(x,y,2.6*s,col,.58);shape([[x,y-s],[x+s*.2,y-s*.2],[x+s*.75,y],[x+s*.2,y+s*.2],[x,y+s],[x-s*.2,y+s*.2],[x-s*.75,y],[x-s*.2,y-s*.2]],col)}
 function ribbon(fn,w,col,steps=40){
 let left=[],right=[]
 for(let j=0;j<=steps;j++){
 let q=j/steps,[x,y]=fn(q),[u,v]=fn(q+.001),b=Math.atan2(v-y,u-x)+PI/2,h=w*Math.sin(q*PI)**.68*(.3+q)
 left.push([x+h*cos(b),y+h*sin(b)]);right.unshift([x-h*cos(b),y-h*sin(b)])}
 shape([...left,...right],col)}
 function flare(fn,w,m=M,h=H){
 c.save();c.shadowColor=m;c.shadowBlur=11;ribbon(fn,w,D+'d9');c.shadowBlur=0;ribbon(fn,w*.73,m);ribbon(fn,w*.25,h);c.restore()}
 // Pulsing ground sigil and impact shock front
 c.save();c.scale(1,.31)
 glow(0,0,105,D,.72);glow(0,0,r,M,.54)
 for(let j=0;j<3;j++){
 let radius=r*(1-j*.13)
 c.beginPath();c.arc(0,0,radius,0,T)
 stroke(j===0?8:3,D);stroke(j===0?4:1.7,j===0?H:M)
 }
 for(let j=0;j<16;j++)local(0,0,T*j/16+a*.23,1,()=>shape([[-6,-r*.84],[0,-r*.53],[6,-r*.84],[0,-r*.74]],M))
 c.restore()
 if(i<=2)for(let j=0;j<8;j++){let b=j*PI/4+a;flare(q=>[(90-64*q)*cos(b+q*.45),31*sin(b+q*.45)-44*(1-q)],2)}
 if(i>=2){
 for(let j=0;j<15;j++){
 let b=j*2.4,d=100*(.6+.36*sin(42*j)),x=d*cos(b),y=d*sin(b)*.44
 c.save();c.globalAlpha=power*.69;flare(q=>[x*q,y*q],2+j%3);c.restore()
 }
 if(id==='fire'){
 for(let side of [-1,1])for(let j=0;j<8;j++){
 let x=side*(33+j*7),h=g*(87+53*power+36*sin(j*7.1+a*2+side))*(1-.5*p)
 let fn=q=>[x+side*((14+5*side)*sin(q*9-a*2+j*.69+side)*q+10*sin(q*4)),17-q*h]
 glow(x,-45,48,D,.74)
 c.save();c.shadowColor=M;c.shadowBlur=15
 ribbon(fn,22,grad(x,10,x,-h,D,M,D+'88'));c.shadowBlur=0
 ribbon(q=>fn(q*.89),16,grad(x,0,x,-h,'#fff882','#ff9000','#fe2a00'))
 ribbon(q=>fn(q*.64),6,H);if(j%2)flare(q=>fn(.65+q*.35),1.9);c.restore()
 }
 }
 if(id==='wind'||id==='wave'){
 let wet=id==='wave',dir=wet?-1:1
 for(let j=0;j<4;j++){
 let fn=q=>{let b=dir*(a*1.4+q*4.9+j*1.79),s=(60+q*40)*g
 return [s*cos(b),23*sin(b)+10-(wet?39:100)*g*q**2-8*j]}
 flare(fn,wet?15:6)
 if(wet)for(let k=0;k<22;k++){let [x,y]=fn(.55+k*.019);glow(x,y-7-5*sin(k*8),4+(k%4),H)}
 }
 if(wet)for(let s of [-1,1]){
 let fn=q=>[s*(38+62*sin(q*3.18)),15-g*(90*q-21*sin(5*q)+14*sin(a+s))]
 flare(fn,24);for(let j=0;j<44;j++){let [x,y]=fn(.64+j*.008);glow(x+sin(j*5)*12,y-12*cos(j*2+a),8,H);glow(x+sin(j*4)*13,y-15-12*cos(j*2+a),3,H)}
 }
 }
 if(id==='lightning'){
 for(let j of [-1,1]){
 let pts=[[0,5]]
 for(let k=1;k<=12;k++)pts.push([j*(35+26*sin(k*.3)+19*cos(k*2.51+i*.52+j*1.3)),4-15*k*g])
 for(let k=1;k<pts.length;k++){
 let [x,y]=pts[k]
 c.beginPath();c.moveTo(...pts[k-1]);c.lineTo(x,y)
 c.shadowColor=D;c.shadowBlur=14;stroke(11,D+'a8');c.shadowBlur=0;stroke(6,M);stroke(3.5,H)
 if(k%3===1){c.beginPath();c.moveTo(x,y);c.lineTo(x+j*16,y-10);c.lineTo(x+j*16,y-19);c.lineTo(x+j*35,y-29);stroke(4,D);stroke(1.9,H)}
 }}
 star(0,-4,27*power)
 }

 if(id==='cloud'){
 for(let j=0;j<48;j++){
 let b=j*2.4+a*1.4,x=75*g*cos(b),y=24*sin(b)-48*p-9*sin(5*b),d=17+12*abs(sin(j*54))
 let f=c.createRadialGradient(x-6,y-10,0,x,y,d)
 c.fillStyle=stops(f,['#fffceb','#d3e5ff','#86a5dfdd','#4b469d00']);c.fillRect(x-d,y-d,2*d,2*d)
 }
 for(let j=0;j<7;j++){
 let b=a+j*T/7
 flare(q=>[75*cos(b)+20*(1-q)*cos(7*q),20*sin(b)-38*p+15*(1-q)*sin(7*q)],2)
 star(88*cos(b),-20-(j%3+1)*35*g,8,'#ffde53')
 }
 }
 if(id==='roots'){
 for(let j=0;j<9;j++){
 let b=j*2.4,x=74*cos(b),y=27*sin(b),side=Math.sign(x)
 let fn=q=>[x+side*(13*sin(q*7+a+j)-14*q),y-q*g*(32+abs(x)*.87)]
 c.save();c.shadowColor=M;c.shadowBlur=9;ribbon(fn,15,'#422215');c.shadowBlur=0
 ribbon(fn,11,grad(x,y,x,y-94,'#5c2b19','#bc773a','#397813'));ribbon(fn,3,'#ffd171')
 for(let v of [.42,.63,.84]){
 let [u,h]=fn(v);local(u,h,side*v*5,g,()=>shape([[0,0],[5,-13],[21,-16],[17,-5]],grad(0,0,16,-15,D,M,H)))
 }c.restore()
 }}
 if(id==='ice'||id==='stone'){
 let stone=id==='stone'
 for(let j=0;j<10;j++){
 let b=j*T/10+.14,x=74*cos(b),y=26*sin(b)
 if(stone){
 let q=Math.min(1,i/6),d=(1-q)*27
 local(x+d*cos(b),y-d-20*p,b*.25,1,()=>{
 shape([[-21,-17],[9,-22],[19,-9],[17,9],[-12,15],[-23,4]],grad(-10,-20,10,14,'#e8c692','#866045','#362638'))
 shape([[-21,-17],[9,-22],[19,-9],[-5,-6]],'#ffdc9a')
 flare(u=>[6*sin(u*8),-11+u*19],2)
 })
 }else{
 local(x,y,cos(b)*.39,g,()=>{
 let h=-(32+82*abs(cos(b)))*(1+.24*sin(j*67))
 glow(0,-21,30)
 shape([[-14,2],[-17,h*.64],[2,h],[15,h*.69],[11,2]],grad(-16,0,15,0,D,M,H,'#268fff'))
 shape([[2,h],[-5,h*.44],[14,h*.69]],'#dbffff')
 shape([[-5,h*.44],[11,1],[14,h*.69]],'#086bd4aa')
 star(2,h,5)
 })
 }}
 if(stone)local(0,-25,0,g,()=>{
 glow(0,0,62)
 let poly=[[-43,-30],[0,-47],[43,-30],[37,5],[0,40],[-37,5]]
 shape(poly,grad(-37,-35,22,40,H,'#a6601b','#ffca69',D))
 shape(poly.map(([x,y])=>[x*.82,y*.82]),grad(-32,-12,33,17,'#533635','#bc8651','#413546'))
 for(let j=0;j<8;j++)local(0,-5,j*T/8,1,()=>shape([[-6,0],[0,-24],[6,0]],gold()))
 function gold(){return grad(0,0,0,-24,H,M)}
 star(0,-6,11)
 })
 }}
 for(let j=0;j<32;j++){
 let u=(t+j*.317)%1,x=(j%2?1:-1)*(40+58*abs(sin(j*3.7+a*.35))),y=22-u*182
 c.save();c.globalAlpha=g*sin(u*PI)
 if(id==='wind'&&j%3===0)local(x,y,j+a,g,()=>shape([[-12,0],[3,-8],[14,-4],[4,3]],grad(-10,0,12,0,'#298742','#dcff7c')))
 else if(id==='fire'||id==='lightning')flare(q=>[x+q*5,y-q*(j%15+5)],1.4)
 else star(x,y,2+j%5)
 c.restore()
 }
 c.globalCompositeOperation='destination-out'
 c.fillStyle=stops(c.createRadialGradient(10,-108,12,10,-108,58),['#000f','#000a','#0000']);c.fillRect(-50,-171,120,125)
 sheet.globalAlpha=[.005,.29,.56,.78,.97,1,.98,.94,.86,.76,.64,.49,.32,.18,.08,.005][i]
 sheet.drawImage(c.canvas,i%4*256+7,(i>>2)*256+10.5,242,242)
 }
 let url
 for(let q=.9;q>=.2;q-=.05){url=sheet.canvas.toDataURL('image/webp',q);if(url.length*.75<407000)break}
 await save('fx_'+id+'.webp',url)
 sheets.push(await load(url))
}
for(let f=0;f<=48;f++){
 let c=ctx(800,400)
 c.fillStyle='#123539';c.fillRect(0,0,800,400)
 sheets.forEach((im,j)=>{
 let x=j%4*200,y=(j>>2)*200
 c.fillStyle=['#dcb078','#843840','#204c71','#e8b944'][(j+(j>>2))%4]
 c.beginPath();c.roundRect(x+4,y+4,192,192,18);c.fill()
 c.drawImage(horse,x+36,y+27,128,128)
 let i=f===48?5:Math.min(15,Math.floor((f%24)*.05*16/[.9,1,1,.8,1,1.1,1.1,1][j]))
 c.drawImage(im,i%4*256,(i>>2)*256,256,256,x+2,y+1,196,196)
 })
 await save(f===48?'preview.png':'seq/'+f+'.png',c.canvas.toDataURL())
}
},'data:image/png;base64,'+fs.readFileSync('../../../runtime/piece/horse_base/v1/horse.png').toString('base64'))
}finally{await browser.close()}
})()

