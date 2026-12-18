const fs=require('fs'),{chromium}=require('../../node_modules/.pnpm/playwright@1.66.0/node_modules/playwright')
process.chdir(__dirname)
const out='candidate/dec18/'
fs.mkdirSync(out,{recursive:true})
const url=f=>'data:image/png;base64,'+fs.readFileSync(f).toString('base64')
;(async()=>{
const b=await chromium.launch()
try{
const p=await b.newPage()
const data=await p.evaluate(async input=>{
function canvas(w,h=w){let c=document.createElement('canvas');c.width=w;c.height=h;let g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.lineCap=g.lineJoin='round';return g}
async function decode(src){let im=new Image();im.src=src;await im.decode();return im}
function fit(g,img,x,y,w,h){let r=Math.min(w/img.width,h/img.height);let a=Math.round(img.width*r),b=Math.round(img.height*r);g.drawImage(img,x+Math.floor((w-a)/2),y+Math.floor((h-b)/2),a,b)}
const files={}
function encode(id,g,max){for(let q of [.96,.92,.88,.84,.8,.76,.70,.64,.58,.50,.42,.35,.28,.2,.15,.1]){
 let u=g.canvas.toDataURL('image/webp',q)
 if(u.length*.75<max){files[id+'.webp']=u;return u}
}throw Error(id)}
let names='fire ice wind stone cloud lightning roots wave capture trap talisman grass firecracker spikes rope horseshoe bell fortune'.split(' ').slice(0,input.n)
const colors='#ff8a3d #9fe2ff #7fd6c2 #b59a7c #e8eefc #fff27a #6fbf5a #5aa8ff #ff6a4a #d0503a #ffd45a #9be15a #ff5a4a #d8c39a #e6c27a #aab6c6 #ffe08a #ffc83a'.split(' ')
const horse=await decode(input.horse),preview=canvas(900,Math.ceil(names.length/2)*162)
let g,C,t,f,idx
const {sin,cos,PI,abs,pow}=Math,T=2*PI,white='#fffde4',gold='#ffcd39',brown='#69301b',sky='#2977c7'
const sat=x=>Math.min(1,Math.max(0,x)),ease=x=>1-(1-sat(x))**3,rand=i=>abs(sin(i*973.42+idx*243.61)*4532.7)%1
function at(x,y,r,s,fn,alpha=1){g.save();g.translate(x,y);g.rotate(r);g.scale(s,s);g.globalAlpha*=sat(alpha);fn();g.restore()}
function path(d,fill,stroke,width=2){
 let p=typeof d=='string'?new Path2D(d):d
 if(fill){g.fillStyle=fill;g.fill(p)}
 if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke(p)}
}
function oval(x,y,w,h,c,s,l){let p=new Path2D();p.ellipse(x,y,w,h,0,0,T);path(p,c,s,l)}
function grad(y,h,...c){let a=g.createLinearGradient(0,y,0,y+h);c.forEach((v,i)=>a.addColorStop(i/(c.length-1),v));return a}
function glow(x,y,r,c){let a=g.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,c+'b0');a.addColorStop(1,c+'00');oval(x,y,r,r,a)}
function gem(x,y,r,c=white,rot=0){
 at(x,y,rot,r,()=>path('M0 -1Q.12 -.12 .72 0Q.12 .12 0 1Q-.12 .12 -.72 0Q-.12 -.12 0 -1',c))
}
function ring(x,y,r,c,w=3,a=1,flat=.29){
 at(x,y,0,1,()=>{oval(0,0,r,r*flat,null,c,w+2);oval(0,0,r,r*flat,null,white,w*.42)},a)
}
function crystal(x,y,h,w,r,ice){
 at(x,y,r,1,()=>{
 g.scale(w,h)
 path('M-1 -.12L-.7 -.78L0 -1L.85 -.72L1 -.1L0 0Z',grad(-1,1,white,C,ice?'#197ccc':'#865128'))
 path('M0 -1L.85 -.72L1 -.1L0 0L.32 -.66Z',ice?'#438af4':'#996029')
 path('M-.7 -.78L0 -1L.32 -.66L-.48 -.56Z',white)
 path('M-.7 -.78L-.48 -.56L0 0L-1 -.12Z',ice?'#6fe9ff':'#f6c967')
 })
 at(x,y,r,1,()=>path('M0 '+(-h)+'L'+(-w*.7)+' '+(-h*.78)+'L'+(-w)+' '+(-h*.12)+'L0 0L'+w+' '+(-h*.1)+'L'+(w*.85)+' '+(-h*.72)+'Z',null,ice?'#efffff':'#64391f',1.6))
}
function draw(name){
 let k=ease(t*3),pulse=sin(t*PI),rise=ease(t*2.7),z=1-sat((t-.68)*3)*.55
 if(name==='fire'){
 ring(128,192,90*k,'#ff5230',4,pulse)
 for(let j=0;j<9;j++){
 let x=47+j*20,y=188+16*sin(j*PI/8),h=(38+114*abs(j-4)/4)*(1+.14*sin(j*7+t*18))*rise*z
 at(x,y,0,1,()=>{
 glow(0,-h*.44,37,'#ff6221')
 g.scale(1,h/120);let q=14*sin(t*13+j)
 let flame='M0 0C-31 -6 -18 -31 -21 -59Q-17 -51 -10 -47C-19 -83 '+q+' -74 '+q+' -120Q30 -84 11 -51Q15 -46 21 -68C18 -42 37 -16 0 0Z'
 path(flame,grad(-112,111,'#ffdf35','#ff381b','#e12116'),'#ba3419',1.3)
 g.scale(.68,.78);path(flame,grad(-120,120,'#ff9511','#ffda21','#fff59c'))
 g.scale(.55,.6);path(flame,white)
 })
 }
 for(let i=0;i<27;i++){
 let u=(t+rand(i))%1,x=128+(i%2?1:-1)*(43+rand(i+4)*61)+7*sin(u*8),y=191-u*166
 at(x,y,.5*sin(i+t*9),sin(PI*u),()=>{glow(0,0,8,C);oval(0,0,2,5,gold)})
 }
 }
 if(name==='ice'){
 ring(128,191,94*k,sky,3,pulse)
 for(let j of [0,8,1,7,2,6,3,5,4]){
 let a=abs(j-4)/4,x=67+j*15,y=183+26*(1-a*a)
 let s=ease(3*t-rand(j)*.6)
 crystal(x,y,(24+a*(77+28*sin(j*7)))*s*z,13*s+.2,(j-4)*.081,true)
 gem(x+(j-4)*6,y-(25+73*a)*s*z,8*(1+cos(j+19*t))*.6)
 }
 for(let i=0;i<13;i++){
 let u=(t*.86+rand(i))%1
 at(128+(i%2?1:-1)*(30+64*rand(i+17))+9*sin(5*u+i),22+157*u,t*3+i,(.42+.56*rand(i+2))*sin(u*PI),()=>{
 for(let j=0;j<6;j++){g.rotate(T/6);path('M0 0V-12M-4 -10L0 -6L4 -10',null,'#388cd7',4);path('M0 0V-12M-4 -10L0 -6L4 -10',null,white,2)}
 })
 }
 }
 function leaf(x,y,r,s,col=C){
 at(x,y,r,s,()=>{path('M-12 0Q-4 -14 14 0Q0 15 -12 0',col,'#285630',1.6);path('M-11 0Q-4 -11 13 0L-11 0','#e6ff88');path('M-10 0L9 0',null,'#428539',1.4)})
 }
 function shield(x,y,s,stone){
 at(x,y,0,s,()=>{
 let d='M0 -41L38 -27L34 7Q30 30 0 46Q-30 30 -34 7L-38 -27Z'
 path(d,grad(-42,87,white,C,stone?'#805641':'#e47712'),brown,4)
 g.scale(.84,.84);path(d,grad(-42,85,stone?'#ead5ba':'#ffec82',stone?'#85634a':'#e99319'),white,3)
 path('M0 -40V41L-30 11L-37 -26Z','#ffffff40')
 if(stone)path('M-33 -4L-18 -7L-13 -18M20 25L16 13L31 7',null,'#684528',3)
 path('M0 -24L16 -2L0 22L-16 -2Z',stone?'#72432a':'#ae4d19',white,2);gem(0,0,15)
 })
 }
 function dust(x,y,s,alpha,cloud=false){
 at(x,y,0,s,()=>{
 for(let [dx,dy,r] of [[-15,0,12],[10,0,16],[0,-8,16]])oval(dx,dy,r,r*.84,grad(dy-r,2*r,white,cloud?C:'#e1bc8e',cloud?'#95b6e3':'#b48051'))
 },alpha)
 }
 function star(x,y,r,theta){
 at(x,y,theta,r,()=>{let p=new Path2D()
 for(let i=0;i<10;i++){let a=i*PI/5,s=i%2?.51:1;p.lineTo(s*sin(a),-s*cos(a))}p.closePath();path(p,grad(-1,2,white,gold,'#ff9216'),'#a65313',.1)})
 }
 function spray(N,x,y,phase,mode){
 for(let i=0;i<N;i++){
 let a=T*(i+.2)/N,r=(48+rand(i)*52)*ease(phase),X=x+cos(a)*r,Y=y+sin(a)*r*.72-48*phase+phase**2*56
 let s=(.42+.68*rand(i+5))*sin(PI*sat(phase))
 if(mode==='red')at(X,Y,a+phase*8,s,()=>path('M-4 -8H4V8H-4Z',i%3?'#ff3826':'#ffc34a','#982d1b',1))
 else if(i%3)gem(X,Y,12*s,white,a)
 else star(X,Y,s*17,a+t*4)
 }}
 if(name==='wind'||name==='wave'){
 let water=name==='wave',dir=water?-1:1
 for(let j=0;j<3;j++){
 let angle=t*8*dir+j*T/3,rad=(75+j*9)*(.65+.35*k)
 let base=water?181-18*j:208-108*t-j*20
 let trail=[];for(let i=0;i<=44;i++){
 let u=i/44,A=angle+u*dir*3.6,B=A+dir*.102
 let X=a=>128+rad*cos(a),Y=a=>base+rad*.39*sin(a)-(water?20:38)*u
 let w=.6+u*(water?25:11)
 trail.push([X(A),Y(A),w])
 }
 for(let [scale,col] of [[1.18,water?'#125bb3':'#288778'],[1,C],[.32,white]]){
 let p=new Path2D()
 for(let [x,y,w] of trail)p.lineTo(x,y-w*.5*scale)
 for(let [x,y,w] of trail.slice().reverse())p.lineTo(x,y+w*.5*scale)
 p.closePath();path(p,col)
 }
 let a=angle+dir*3.6,x=128+rad*cos(a),y=base+rad*.39*sin(a)-(water?20:38)
 if(water)at(x,y,a,1,()=>{path('M-15 -4C-5 -40 41 -15 17 9Q21 -13 1 1Z',C,'#d4ffff',4);for(let i=0;i<5;i++)oval(-13+i*5,-11-sin(i*.7)*6,4,3,white)})
 else leaf(x,y,a,1.18,'#93dc54')
 }
 for(let i=0;i<18;i++){
 let u=(rand(i)+t)%1,x=128+sin(i*4+dir*t*6)*(60+41*rand(i+3)),y=water?194-102*sin(PI*u):202-160*u
 if(water)at(x,y,cos(i+t*6),sin(PI*u),()=>oval(0,0,3,6,C,'#e1ffff',1.5))
 else if(i%2)leaf(x,y,i+t*8,.88*sin(PI*u),'#75ce54');else gem(x,y,7*sin(PI*u))
 }
 }
 if(name==='stone'||name==='talisman'){
 let rock=name==='stone'
 ring(128,191,80*rise,C,4,pulse)
 if(rock)for(let i=0;i<12;i++){
 let a=i*T/12,r=92-64*k+65*ease((t-.67)*3),x=128+r*cos(a),y=168+r*.59*sin(a)
 at(x,y,t*6+i,.55+rand(i),()=>{path('M-10 0L-7 -9L4 -11L11 -4L7 8L-5 9Z',C,'#66402a');path('M-10 0L-7 -9L4 -11L8 -5L-4 -1Z','#fff1c8');path('M-4 -1L10 -4L6 8L-5 9Z','#875c41')},1-.6*sin(PI*t))
 }
 else {
 let a=t*T*1.2
 at(128+78*cos(a),132+38*sin(a),t*8,1,()=>{
 path('M-15 -26H15V27H-15Z',grad(-26,53,white,gold,'#e9911d'),'#974120')
 path('M-11 -22H11V22H-11Z',null,'#d95824')
 path('M0 -14L8 0L0 14L-8 0Z','#ee6134');gem(0,0,9)
 })
 spray(14,128,149,t,'gold')
 }
 let size=ease((t-.16)*4)*(1-ease((t-.74)*3.8))
 if(size>.01){glow(128,171,53*size,C);shield(128,181,size*.87,rock)}
 }
 if(name==='cloud'){
 for(let j=0;j<7;j++){let a=j*T/7+t*T;dust(128+78*cos(a),154+38*sin(a)-36*t,.6+.32*cos(a),.88,true)}
 spray(21,128,124,sat((t-.25)*1.4),'gold')
 }
 if(name==='lightning'){
 let hit=sat(t*4)
 for(let i of [-1,1]){
 let x=128+i*49
 let d='M'+(x+i*21)+' 10l'+(-i*29)+' 47l'+(i*16)+' -3l'+(-i*32)+' 54l'+(i*15)+' -5L128 193'
 g.save();g.beginPath();g.rect(0,0,256,hit*204);g.clip()
 for(let [col,w] of [['#8143db69',25],['#7835d2',14],[C,9],[white,3]])path(d,null,col,w*(.68+.32*cos(f*3)))
 g.restore()
 }
 if(t>.2){let u=(t-.2)*1.25;ring(128,190,99*ease(u),'#9455ff',4,1-u);glow(128,183,43,C)
 for(let i=0;i<16;i++){let a=i*T/16,x=128+94*ease(u)*cos(a),y=177+52*ease(u)*sin(a)
 at(x,y,a,sin(PI*u),()=>path('M-18 0L4 -6L2 0L18 -2L-6 7L-3 1Z','#be72ff','#fff6c9',1.5))}}
 }
 if(['roots','trap','spikes','grass'].includes(name)){
 let trap=name==='trap',spike=trap||name==='spikes',grass=name==='grass'
 if(spike){
 ring(128,190,98*k,trap?'#fc3928':brown,5,pulse)
 for(let i=-4;i<=4;i++){
 let h=(32+rand(i+7)*39)*ease((t-.09)*6)*z
 if(h>1)crystal(128+i*19,205-i*i*1.3,h,8,i*.09,false)
 }
 if(trap){for(let i of [-1,1])at(128+i*83,101,t*.1,1,()=>path('M-12 7L0 -9L12 7L0 0Z','#ff311e',white,2))}
 }
 if(!spike||trap)for(let j of [-1,1]){
 let n=grass?10:3
 for(let i=0;i<n;i++){
 let h=(grass?42+rand(i)*50:trap?69:115-i*19)*ease(t*3.5-i*.048)*z
 let x=128+j*(grass?i*8:6+i*5),y=205-i*1.1
 if(grass)at(x,y,j*(i*.092+.09)+.13*sin(i+7*t),1,()=>{
 path('M-6 0Q-14 -28 4 '+(-h)+'Q12 -18 5 0Z',grad(-h,h,'#faff98',C,'#479133'),'#316527',1.5)
 })
 else {
 let d='M'+x+' '+y+'q'+(j*(68+i*9))+' '+(-h*.12)+' '+(j*59)+' '+(-h*.55)+'t'+(j*10)+' '+(-h*.45)
 path(d,null,'#4b321a',10-i);path(d,null,trap?'#b46a3f':C,6-i);path(d,null,'#ffe698',1.4)
 leaf(x+j*69,y-h,j*1.2,1.12,trap?'#e05622':C)
 }
 }
 }
 if(!spike)for(let i=0;i<9;i++){let u=(t+rand(i))%1;leaf(128+(i%2?1:-1)*(48+rand(i)*49)+9*sin(u*6),194-131*u,t*7+i,sin(PI*u))}
 }
 if(name==='capture'){
 let u=ease(t)
 ring(128,152,103*u,C,5,1-t,.64)
 for(let i=0;i<11;i++){
 let a=i*T/11,x=128+76*u*cos(a),y=164+47*u*sin(a)
 dust(x,y,.2+t*.64,1-t)
 at(x,y,a,.4+pulse*.6,()=>path('M-29 -8L22 0L-29 8Z',C,'#ffeba2',2))
 }
 spray(24,128,139,t,'gold')
 }
 if(name==='firecracker'){
 for(let j=0;j<3;j++){
 let u=(t-.17*j)*1.55,x=[64,194,100][j],y=[142,128,189][j]
 if(u<=0||u>=1)continue
 if(u<.24)at(x,y,u*3-1,.93,()=>{path('M-10 -21H10V21H-10Z','#f72d21',brown);for(let y of [-16,16])path('M-10 '+y+'h20',null,gold,5);gem(0,-23,13)})
 else{
 let v=(u-.24)/.76
 dust(x,y-47*v,.75+v,1-v);at(x,y,0,.56,()=>spray(19,0,0,v,'red'))
 star(x,y,30*(1-v),v*3);gem(x,y,31*(1-v))
 }
 }
 }
 if(name==='rope'){
 let r=96-48*ease((t-.38)*2),y=159+t*32
 for(let j=0;j<2;j++){
 let p=new Path2D(),n=Math.floor(84*ease(t*1.52-j*.33))
 for(let i=0;i<=n;i++){
 let a=T*i/84
 p.lineTo(128+r*cos(a),y+j*11+23*sin(a)-a*1.2)
 }
 path(p,null,brown,10);path(p,null,C,6);g.setLineDash([3,7]);g.lineDashOffset=t*44;path(p,null,'#946038',5);g.setLineDash([])
 }
 if(t>.5)for(let j of [-1,1])at(128+j*(r+16),y,0,1,()=>lineBurst())
 }
 function lineBurst(){for(let i=-1;i<=1;i++)at(0,0,i*.7,1,()=>path('M0 -12V-26',null,white,3))}
 if(name==='horseshoe'){
 let a=T*t,x=128+80*cos(a),y=139+61*sin(a)
 for(let i=1;i<15;i++){let u=a-i*.11;gem(128+80*cos(u),139+61*sin(u),(16-i)*.72,i%3?white:'#ffd25e',u)}
 at(x,y,a*2.4,.86,()=>{
 let p='M-21 -22L-23 3C-23 37 23 37 23 3L21 -22'
 path(p,null,'#273348',19);path(p,null,grad(-22,46,white,C,'#748099',white),14)
 for(let side of [-1,1])for(let i=0;i<3;i++)oval(side*22,-14+11*i,2.7,2.7,'#384155')
 gem(-16,18,11)
 })
 }
 if(name==='bell'){
 let a=.58*sin(t*19),x=70,y=98
 for(let i=0;i<3;i++){
 let u=(t*2+i/3)%1
 ring(x,y+17,50*u,C,2.5,1-u,.78)
 }
 at(x,y,a,.88,()=>{
 oval(0,-30,7,8,null,brown,6);oval(0,24,8,8,gold,brown)
 path('M-31 20Q-20 9 -20 -8C-20 -38 20 -38 20 -8Q20 9 31 20Z',grad(-25,44,white,C,'#dc8120',gold),brown,3)
 path('M-22 10H22',null,brown,3);gem(-10,-9,11)
 })
 for(let i=0;i<6;i++){
 let u=(t+rand(i))%1
 at(65+i*29,174-130*u,.3*sin(u*6+i),sin(PI*u),()=>{
 path('M0 0V-22L13 -26V-5',null,brown,7);path('M0 0V-22L13 -26V-5',null,C,4)
 oval(-4,0,6,4,C,brown);oval(9,-5,6,4,C,brown)
 })
 }
 }
 if(name==='fortune'){
 at(128,180,.13*sin(t*17),k,()=>{
 path('M-16 -14Q-51 34 0 33Q51 34 16 -14L27 -33Q0 -25 -27 -33Z',grad(-32,66,'#ffad31','#e33c18','#9b1919'),brown,3)
 oval(0,-29,26,7,'#71251a',C,3);path('M-18 -13H18',null,gold,5);star(0,10,14,0)
 })
 for(let i=0;i<14;i++){
 let u=sat((t-rand(i)*.35)*1.6)
 if(!u||u===1)continue
 let x=128+(i%2?1:-1)*(59+rand(i+7)*47)*ease(u),y=155-(392+rand(i+5)*125)*u*(1-u)+50*u
 at(x,y,t*4+i,sin(PI*u)**.4,()=>{
 g.scale(.28+.72*abs(cos(i+12*t)),1);oval(0,0,12,13,'#e68111',brown)
 oval(-1,-1,11,11,C,white);path('M-4 -4H4V4H-4Z','#a65716');gem(-6,-7,6)
 })
 }
 }
}
for([idx,name] of names.entries()){
 C=colors[idx];let sheet=canvas(1024)
 for(f=1;f<15;f++){
 t=f/15;g=canvas(512);g.scale(2,2)
 draw(name)
 let a=g.getImageData(0,0,512,512),d=a.data
 for(let j=3;j<d.length;j+=4){
 let x=(j>>2)%512/2,y=(j>>11)/2
 let edge=Math.min(x-4,y-4,251-x,251-y)
 let face=Math.hypot((x-137)/41,(y-111)/40)
 d[j]*=sat(edge/8)*sat(Math.min(t*5,(1-t)*4))*(.08+.92*sat((face-.56)/.56))
 }
 g.putImageData(a,0,0);let small=canvas(256);small.drawImage(g.canvas,0,0,256,256);let frame=small.getImageData(0,0,256,256);for(let l=3;l<frame.data.length;l+=4)frame.data[l]=Math.round(frame.data[l]/17)*17;sheet.putImageData(frame,f%4*256,(f>>2)*256)
 }
 let img=await decode(encode('vfx.fx_'+name,sheet,163840))
 let x=idx%2*450,y=(idx>>1)*162
 preview.fillStyle='#14292d';preview.fillRect(x,y,450,162)
 preview.fillStyle='#fff6dc';preview.font='bold 14px Arial';preview.fillText(name,x+6,y+16)
 for(let [i,n] of [3,7,11].entries()){
 let l=x+i*149+2,top=y+21
 preview.fillStyle=['#835638','#b6362c','#3069bb','#dfaa26','#388a46'][(idx+i)%5]
 preview.fillRect(l,top,145,139)
 preview.drawImage(horse,l+38,top+43,70,70)
 preview.drawImage(img,n%4*256,(n>>2)*256,256,256,l+3,top,139,139)
 }
}
files[input.n===2?'fire_ice.png':'fx_preview.png']=preview.canvas.toDataURL()
return files
},{horse:url('../runtime/piece/horse_base/v1/horse.png'),n:Number(process.argv[2]||18)})
for(let [k,d] of Object.entries(data))fs.writeFileSync(out+k,typeof d=='string'?Buffer.from(d.split(',')[1],'base64'):JSON.stringify(d,null,2))
}finally{await b.close()}
})()
