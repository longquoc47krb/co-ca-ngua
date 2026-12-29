const fs=require('fs'),{chromium}=require('@playwright/test'),crypto=require('crypto'),assert=require('assert/strict')
const contract=require('../../../../docs/assets/TEAM_ASSET_CONTRACT.json'),requests=require('../../../../docs/assets/ASSET_REQUESTS.json').requests
const file='docs/assets/ASSET_MANIFEST.json',reg=JSON.parse(fs.readFileSync(file)),names=['four_symbols_badges','team_rings','team_banner','team_scoreboard','team_avatar_frame','team_particles','team_announcer_banners','team_victory_bg','team_identity_variants']
let info={}
for(let n of names){
let id=(n==='team_particles'?'vfx':'ui')+'.'+n,req=requests.find(t=>t.id===id),old=reg.assets.find(t=>t.id===id),version=n==='team_identity_variants'?1:2
assert.equal(req.status,'REQUESTED');assert.equal(old?.version||0,version-1)
let base='assets/runtime/'+id.replace('.','/')+'/v'
info[n]={base,dir:base+version+'/',id,version,max:req.budget.maxBytes,meta:old?.meta||{width:1536,height:1344,anchor:[.5,.5]}}
}
;(async()=>{
let browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'})
let report
try{
let p=await browser.newPage();p.on('console',m=>console.log(m.text()))
await p.exposeFunction('read',n=>'data:image/'+(n.endsWith('webp')?'webp':'png')+';base64,'+fs.readFileSync(n).toString('base64'))
await p.exposeFunction('save',(n,v)=>{fs.mkdirSync(require('path').dirname(n),{recursive:true});fs.writeFileSync(n,v.startsWith('data:')?Buffer.from(v.split(',')[1],'base64'):v)})
report=await p.evaluate(async({info,contract,src})=>{
let C=(w,h=w)=>Object.assign(document.createElement('canvas'),{width:w,height:h}),ctx=o=>o.getContext('2d',{willReadFrequently:true}),load=async f=>{let o=new Image;o.src=await read(f);await o.decode();return o}
let names=Object.keys(contract.teams),extra=['bach_ho','huyen_vu'],ev=contract.ids.announcerEvents,checks={},badges={},out={},g
function setup(o){g=ctx(o);g.imageSmoothingQuality='high';g.lineJoin='round';g.lineCap='round'}
let ink='#101525',gold='#ffd67a',white='#fcfbef'
function shape(p,f,b,w=1){if(typeof p==='string')p=new Path2D(p);if(f){g.fillStyle=f;g.fill(p)}if(b){g.lineWidth=w;g.strokeStyle=b;g.stroke(p)}}
function box(x,y,w,h,r,...a){let p=new Path2D;p.roundRect(x,y,w,h,r);shape(p,...a)}
function circ(x,y,r,...a){let p=new Path2D;p.arc(x,y,r,0,7);shape(p,...a)}
function grad(h,...cols){let z=g.createLinearGradient(0,0,0,h);cols.forEach((c,i)=>z.addColorStop(i/(cols.length-1),c));return z}
function halo(x,y,r,c){let z=g.createRadialGradient(x,y,0,x,y,r);z.addColorStop(0,c);z.addColorStop(1,c+'00');circ(x,y,r,z)}
for(let id of names){
let i=await load(extra.includes(id)?src+'../../four_symbols/'+id+'.png':src+id+'.png'),o=C(512);setup(o)
let t=C(i.width,i.height),h=ctx(t);h.drawImage(i,0,0);let a=h.getImageData(0,0,t.width,t.height).data,x=t.width,y=t.height,X=0,Y=0
for(let j=3;j<a.length;j+=4)if(a[j]>140){let xx=j>>2,yy=Math.floor(xx/t.width);xx%=t.width;x=Math.min(x,xx);X=Math.max(X,xx);y=Math.min(y,yy);Y=Math.max(Y,yy)}
g.drawImage(i,x,y,X-x+1,Y-y+1,15,15,482,482);badges[id]=o;await save(src+'master_'+id+'.png',o.toDataURL())}
for(let [n,d] of Object.entries(info)){
let {width:w,height:h}=d.meta,frames={},o=C(w,h);setup(o)
if(n==='team_victory_bg')continue
if(n==='team_rings'){o=C(w,768);d.meta.height=768;setup(o)}
if(!['four_symbols_badges','team_identity_variants'].includes(n)){
let old=await load(src+'../masters/'+n+'.png');g.drawImage(old,0,0);frames=JSON.parse(await (await fetch(await read(d.base+'1/'+n+'.json'))).text()).frames}
function frame(key,x,y,w,h,fn,meta={}){g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();fn();g.restore();frames[key]={x,y,w,h,...meta}}
if(n==='four_symbols_badges')names.forEach((id,i)=>frame(id,i*128,0,128,128,()=>g.drawImage(badges[id],0,0,128,128)))
for(let [i,id] of extra.entries()){
let {color:l,uiBackground:b}=contract.teams[id],m=i?'#535bcc':'#8194aa',a=i?'#99edff':'#fff8d1',metal=h=>grad(h,white,l,m,white,m)
function motif(x,y,r){g.save();g.translate(x,y);g.scale(r/12,r/12)
if(i){shape('M-13 4 Q-4 -17 12 -4 Q4 -4 6 2 Q2 -1 -2 4 Q-6 8 -13 4Z',a,b,1.6);circ(7,6,2,l)}
else for(let x of [-7,0,7])shape('M'+x+' 7l-3 -12l6 -2Z',white,ink,1.3)
g.restore()}
if(n==='team_rings')for(let [j,suffix] of ['','_s','_selected','_active','_completed'].entries()){
let size=j===1?64:128,col=[l,l,white,a,gold][j]
frame('ring_'+id+suffix,j===1?i*64:(j>1?j-1:j)*128,j===1?640:384+i*128,size,size,()=>{
g.scale(size/128,size/128);circ(64,64,54,null,ink,10);circ(64,64,54,null,col,7);circ(64,64,57,null,metal(128),2)
for(let k=0;k<(j===1?4:8);k++){g.save();g.translate(64,64);g.rotate(k*Math.PI/(j===1?2:4));g.translate(0,-54)
if(i)shape('M-18 3Q-11 -10 1 -5Q10 -2 17 -6Q12 6 1 5Z',m,col,1.5)
else shape('M-12 -5L-7 5H7L12 -5Z',b,col,2)
motif(0,0,8);g.restore()}
if(j===3)for(let u of [-1,1])for(let v of [-1,1])circ(64+38*u,64+38*v,3,gold)
})}
if(n==='team_banner')frame('banner_'+id,i*128,256,128,256,()=>{
box(60,12,8,239,4,metal(256),ink,2);box(43,244,42,9,4,gold,ink,2)
shape(i?'M14 36H114V184L91 208L64 188L37 208L14 184Z':'M14 36H114V186L64 215L14 186Z',grad(213,m,b,ink,m),gold,4)
for(let x of [24,40,84,100])shape('M'+x+' 42l3 133',null,'#ffffff18',7)
box(4,29,120,9,4,gold,ink,2);circ(64,18,10,b,gold,2);motif(64,18,7);motif(64,165,16);g.drawImage(badges[id],16,54,96,96)})
if(n==='team_avatar_frame')frame('frame_'+id,512+i*96,0,96,96,()=>{
circ(48,48,39,null,ink,14);circ(48,48,39,null,metal(96),11);circ(48,48,39,null,l,5)
for(let x of [10,86]){circ(x,48,8,b,gold,1);motif(x,48,7)}
g.globalCompositeOperation='destination-out';circ(48,48,32,white)},{portrait:{x:16,y:16,w:64,h:64}})
if(n==='team_scoreboard'){
frame('side_'+id,640*i,212,640,128,()=>{
shape('M24 5H616L635 24V104L616 123H24L5 104V24Z',grad(128,m,b,ink,b),metal(128),6)
for(let x of [26,614])for(let y of [26,102])motif(x,y,12)
for(let y of [13,115])shape('M50 '+y+'h540',null,gold,1.5)
},{slice:{left:48,right:48,top:36,bottom:36}})
frame('bar_fill_'+id,i*512,350,512,40,()=>{for(let j=0;j<8;j++){box(4+j*63,4,59,32,7,metal(40),gold,2);motif(34+j*63,20,11)}})}
if(n==='team_particles'){
for(let j=0;j<4;j++)frame((i?'water_':'silver_')+(j+1),j*64,128+i*128,64,64,()=>{
g.translate(32,32);g.rotate((j-1.5)*.33);halo(0,0,30,l);shape(i?'M0 -26Q30 8 8 23Q-22 31 -14 2Z':'M0 -29L5 -5L23 0L5 5L0 29L-5 5L-23 0L-5 -5Z',l,a,2);circ(-6,7,3,white)})
frame('glow_'+id,256,128+i*128,128,128,()=>halo(64,64,62,l))
frame('plus_one_'+id,384,128+i*128,128,128,()=>{halo(64,64,62,l);for(let [color,w] of [[ink,21],[a,13]])shape('M12 66H58M35 43V89M74 44L93 28V101M75 101H111',null,color,w)})}
if(n==='team_announcer_banners'||n==='team_identity_variants'){
let full=n==='team_identity_variants'
for(let [j,e] of ev.entries()){
let key=e+'_'+id
if(!full&&j>0&&j<5){frames[key]={...frames[ev[0]+'_'+id]};continue}
frame(key,i*768,(full?j:7+(j===0?0:j-4))*192,768,192,()=>{
for(let k of [0,1]){
g.save();if(k){g.translate(768,0);g.scale(-1,1)}
halo(125,96,91,j===6?m:l)
for(let z=0;z<3;z++){g.save();g.translate(0,z*18)
shape(i?'M12 30Q54 58 154 34L95 93Q31 83 12 30':'M12 29L142 47L123 102L43 74Z',grad(105,l,m,b),gold,3)
motif(55,57,14);g.restore()}g.restore()}
shape('M101 38H667L697 68V124L667 154H101L71 124V68Z',grad(185,m,b,ink,b),metal(185),5)
box(153,54,462,84,13,'#0b0b19b0')
for(let x of [120,648]){circ(x,96,48,ink,gold,3);g.drawImage(badges[id],x-46,50,92,92)}
for(let x of [200,568])motif(x,39,12)
for(let k=0;k<=j;k++){let x=384+(k-j/2)*22;shape('M'+x+' 144l7 10l-7 10l-7 -10Z',j===6?m:gold,ink,1)}
let x=384;shape('M384 13L413 38L384 62L355 38Z',b,metal(64),3);motif(x,38,16)
})}}
}
let raw=JSON.stringify({frames},null,2),q=n==='team_identity_variants'?.59:n==='team_announcer_banners'?.88:.97,url
do{url=o.toDataURL('image/webp',q);q-=.025}while(url.length*.75+raw.length>d.max&&q>.01)
if(url.length*.75+raw.length>d.max)throw Error(n)
await save(d.dir+n+'.webp',url);await save(d.dir+n+'.json',raw);await save(src+n+'.png',o.toDataURL())
let img=await load(d.dir+n+'.webp');out[n]={img,frames};checks[n]={quality:q+.025,frames:Object.keys(frames).length,width:o.width,height:o.height}
console.log(n,checks[n].frames,q+.025)
let dec=C(img.width,img.height);setup(dec);g.drawImage(img,0,0)
for(let [k,f] of Object.entries(frames)){
if(f.x+f.w>img.width||f.y+f.h>img.height)throw Error(k)
let px=g.getImageData(f.x,f.y,f.w,f.h).data
if(!px.some((v,i)=>i%4===3&&v>200))throw Error(k)
if((k.startsWith('ring_')||k.startsWith('frame_'))&&px[(f.w*f.h/2+f.w/2)*4+3])throw Error(k)
}}
let scenes=[],d=info.team_victory_bg
for(let id of ['azure_dragon','crimson_phoenix',...extra]){
let o=C(1920,1080);setup(o)
if(!extra.includes(id))g.drawImage(await load(d.base+'1/bg_'+id+'.webp'),0,0)
else{
g.drawImage(await load(src+id+'.png'),0,0,1920,1080)
let z=g.createLinearGradient(0,0,1920,0);for(let t of [0,.19,.81,1])z.addColorStop(t,t===0||t===1?'#070b1b00':'#070b1bb3')
box(0,0,1920,1080,0,z)}
let q=.76,url;do{url=o.toDataURL('image/webp',q);q-=.025}while(url.length*.75>76000&&q>.04)
let n='bg_'+id+'.webp';await save(d.dir+n,url)
let image=await load(d.dir+n);g.drawImage(image,0,0);scenes.push(image)
let p=g.getImageData(384,0,1152,1080).data,max=0,L=Array.from({length:256},(_,v)=>v<11?v/3294.6:((v/255+.055)/1.055)**2.4)
for(let k=0;k<p.length;k+=4)max=Math.max(max,.2126*L[p[k]]+.7152*L[p[k+1]]+.0722*L[p[k+2]])
checks[id]=1.05/(.05+max);if(checks[id]<4.5)throw Error(id)}
function stamp(n,k,x,y,w,h=w){let {img,frames}=out[n],r=frames[k];g.drawImage(img,r.x,r.y,r.w,r.h,x,y,w,h)}
let preview=C(1024,920);setup(preview);box(0,0,1024,920,0,'#101725')
for(let j=0;j<4;j++){
let x=j*256,id=names[j],art=contract.teams[id].art||id
for(let k=0;k<3;k++){let y=94*k;box(x,y,256,94,0,['#fff4df','#101725','#4a4a4a'][k])
g.filter=k===2?'grayscale(1)':'none';for(let [p,w] of [[50,86],[131,48],[187,24],[227,18]])stamp('four_symbols_badges',id,x+p-w/2,y+47-w/2,w);g.filter='none'}
stamp('team_banner','banner_'+art,x+2,291,112,224);stamp('team_avatar_frame','frame_'+art,x+138,303,90)
stamp('team_rings','ring_'+art,x+134,408,98)
stamp('team_scoreboard','side_'+art,x+6,531,244,49)
for(let k=0;k<4;k++)stamp('team_rings','ring_'+art+['_s','_selected','_active','_completed'][k],x+5+62*k,590,60)
stamp('team_announcer_banners','team_victory_'+art,x,667,256,64)
g.drawImage(scenes[[0,2,1,3][j]],x+3,751,250,141)}
await save(src+'preview.png',preview.toDataURL())
return checks},{info,contract,src:'assets/source/team-mode/v2/'})
}finally{await browser.close()}
fs.writeFileSync(__dirname+'/checks.json',JSON.stringify(report,null,2))
})().catch(e=>{console.error(e);process.exitCode=1})
