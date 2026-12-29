const fs=require('fs'),{chromium}=require('@playwright/test'),contract=require('../../../docs/assets/TEAM_ASSET_CONTRACT.json'),req=require('../../../docs/assets/ASSET_REQUESTS.json').requests
process.chdir(__dirname)
;(async()=>{let b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'})
try{let p=await b.newPage();p.on('console',m=>console.log(m.text()))
await p.exposeFunction('read',f=>'data:image/png;base64,'+fs.readFileSync(f).toString('base64'))
await p.exposeFunction('save',(n,s)=>{fs.mkdirSync(require('path').dirname(n),{recursive:true});fs.writeFileSync(n,s.startsWith('data:')?Buffer.from(s.split(',')[1],'base64'):s)})
await p.evaluate(async({contract,limits})=>{
let C=(w,h=w)=>Object.assign(document.createElement('canvas'),{width:w,height:h}),G=o=>o.getContext('2d',{willReadFrequently:true}),load=async f=>{let i=new Image;i.src=await read(f);await i.decode();return i}
let teams=Object.keys(contract.teams),events=contract.ids.announcerEvents,blue='#38BDF8',pink='#FB7185',gold='#ffcf69',ink='#100f20',snow='#fff7d5',pals=[[blue,'#102D4D','#2563EB','#BAE6FD'],[pink,'#4C1422','#dc2626','#ffbe73']],E=[],A={},files={},dest=n=>'../../runtime/'+(n==='team_particles'?'vfx':'ui')+'/'+n+'/v'+(n==='team_badge_atlas'?2:1)+'/'
let g,pi=Math.PI
function grad(h,...a){let z=g.createLinearGradient(0,0,0,h);a.forEach((v,j)=>z.addColorStop(j/(a.length-1),v));return z}
let metal=h=>grad(h,'#fffac7','#e09836','#fff3a7','#a45516','#fcd176')
function path(p,f,b,w=1){if(typeof p==='string')p=new Path2D(p);if(f){g.fillStyle=f;g.fill(p)}if(b){g.strokeStyle=b;g.lineWidth=w;g.stroke(p)}}
function box(x,y,w,h,r,...a){let p=new Path2D;p.roundRect(x,y,w,h,r);path(p,...a)}
function dot(x,y,r,...a){let p=new Path2D;p.arc(x,y,r,0,2*pi);path(p,...a)}
function star(x,y,r,n=4,t=.43){return new Path2D(Array.from({length:2*n},(_,i)=>(i?'L':'M')+(x+Math.sin(i*pi/n)*r*(i%2?t:1))+' '+(y-Math.cos(i*pi/n)*r*(i%2?t:1))).join('')+'Z')}
function halo(x,y,r,col){let z=g.createRadialGradient(x,y,0,x,y,r);z.addColorStop(0,col);z.addColorStop(1,col+'00');dot(x,y,r,z)}
function begin(o){g=G(o);g.lineJoin='round';g.lineCap='round';g.imageSmoothingQuality='high'}
function atlas(n,w,h){A[n]={o:C(w,h),frames:{},x:0,y:0,row:0};return (id,W,H,draw,meta={})=>{
let a=A[n];if(a.x+W>w){a.x=0;a.y+=a.row;a.row=0}if(a.y+H>h)throw Error(n)
let o=C(W,H);begin(o);draw(W,H);G(a.o).drawImage(o,a.x,a.y);a.frames[id]={x:a.x,y:a.y,w:W,h:H,...meta};a.x+=W;a.row=Math.max(a.row,H)}}
function stamp(n,id,x,y,w,h=w){let a=A[n],r=a.frames[id];g.drawImage(a.o,r.x,r.y,r.w,r.h,x,y,w,h)}
function panel(w,h,i,cut=20){let [l,d,m,b]=pals[i],z=cut
let poly=new Path2D('M'+z+' 5H'+(w-z)+'L'+(w-5)+' '+z+'V'+(h-z)+'L'+(w-z)+' '+(h-5)+'H'+z+'L5 '+(h-z)+'V'+z+'Z')
path(poly,grad(h,m,d,'#100f21',d),ink,9);path(poly,null,metal(h),5)
g.save();g.clip(poly);g.globalAlpha=.18;for(let j=-h;j<w;j+=23)path('M'+j+' 0l'+h+' '+h,null,b,.8);g.restore()
for(let x of [z,w-z])for(let y of [z,h-z])path(star(x,y,z*.43,4,.57),l,gold,1.5)}
function glyph(id,col=snow){let d={
triangle:'M50 10L94 87H6Z',square:'M13 13H87V87H13Z',done:'M8 52L24 36L42 53L77 13L94 29L43 88Z',you:'M8 27L33 44L50 13L67 44L92 27L81 77H19Z',ally:'M50 7L89 22L82 65L50 94L18 65L11 22Z',offline:'M10 38Q50 5 90 38M25 55Q50 35 75 55M45 72H55M14 12L86 88',assist:'M37 8H63V37H92V63H63V92H37V63H8V37H37Z',caution:'M50 6L96 90H4Z',attack:'M91 7L85 38L50 65L62 78L52 88L37 74L20 93L7 80L26 63L12 49L22 39L35 50L62 15Z',hold:'M16 38L40 56V13Q45 3 51 13V40H56V10Q62 1 67 11V40H72V18Q78 10 82 20V63L67 89H38L8 46Z',skill:'M57 7H85L60 40H80L25 95L40 57H19Z',cheer:'M50 92L10 51C-9 14 33 -1 50 27C67 -1 109 14 90 51Z',selected:star(50,50,45),star:star(50,50,46,5,.51)}
if(id==='circle')dot(50,50,40,col,ink,6)
else if(id==='enemy'||id==='invalid'){dot(50,50,32,null,col,11);path(id==='enemy'?'M50 6V27M50 73V94M6 50H27M73 50H94':'M27 27L73 73',null,col,10);if(id==='enemy')dot(50,50,6,col)}
else if(id==='offline')path(d[id],null,col,9)
else {path(d[id],col,ink,5);if(id==='caution'){path('M50 36V57',null,ink,9);dot(50,73,5,ink)}}}
function icon(id,x,y,w,col){g.save();g.translate(x,y);g.scale(w/100,w/100);glyph(id,col);g.restore()}
let emblem=atlas('team_emblems',1024,512),badge=atlas('team_badge_atlas',256,128),rings=atlas('team_rings',512,512),flags=atlas('team_banner',512,512)
for(let [i,t] of teams.entries()){
let [l,d,m,b]=pals[i],img=await load('emblem_'+t+'.png')
let master=C(512);begin(master);g.drawImage(img,0,0,512,512);let data=g.getImageData(0,0,512,512),x0=511,x1=0,y0=511,y1=0
for(let q=3;q<data.data.length;q+=4){let a=data.data[q],x=q>>2&511,y=q>>11;if(a<24)data.data[q]=0;if(a>120){x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1)}}
g.putImageData(data,0,0);let src=C(512);begin(src);let s=484/Math.max(x1-x0,y1-y0);g.drawImage(master,256-(x0+x1)*s/2,256-(y0+y1)*s/2,512*s,512*s);E.push(src);await save('masters/'+t+'.png',src.toDataURL())
emblem(t,256,256,()=>g.drawImage(src,0,0,256,256))
function mini(w){g.translate(w*.04,w*.04);g.scale(w*.0092,w*.0092)
if(!i){
path('M50 4L95 18L90 57Q83 78 50 97Q14 78 10 57L5 18Z',d,ink,7)
path('M50 4L95 18L90 57Q83 78 50 97Q14 78 10 57L5 18Z',d,metal(100),4)
path('M51 86Q28 74 27 56L14 62L26 43L14 43L35 31L21 13L51 25L43 10L66 26L69 34L88 40L84 55L76 60L74 52L55 46Q38 52 51 65L71 64L59 72L71 74Z',grad(80,'#ffffff',l,l,'#347aff'),ink,2.5)
path('M29 54Q40 34 57 44Q35 51 51 75Q30 66 36 51Z',b)
path('M46 29L65 34L58 39L53 38Z',ink);path('M50 30L62 34L56 35Z',snow)
path('M58 52L76 59L66 62Z',gold);dot(80,44,2.4,d)
}else{
path('M50 4L93 42L51 97L7 42Z',d,ink,7);path('M50 4L93 42L51 97L7 42Z',d,metal(100),4)
for(let j of [0,1]){g.save();if(j){g.translate(100,0);g.scale(-1,1)}
path('M49 76L17 58L30 57Q8 49 4 35L21 43Q5 30 3 9Q20 24 36 32L48 56Z',grad(70,'#ffda83',l,'#ed1742'),ink,3)
path('M6 14L33 34L41 50Q16 34 6 14Z',b);g.restore()}
path('M50 86Q29 66 43 44L47 34L34 24L44 25L36 13L54 19Q69 18 70 35L60 31Q47 39 58 52Q68 66 50 86Z',grad(85,'#fff9c2',gold,'#ff6a25'),d,3)
path('M50 78Q39 65 51 54Q49 61 56 64Z',snow);dot(56,26,2.6,d)
}}
badge(i?'team_b':'team_a',128,128,mini);emblem(t+'_s',64,64,mini)
for(let [j,suf] of ['','_s','_selected','_active','_completed'].entries()){
let w=j===1?64:128
rings('ring_'+t+suf,w,w,()=>{g.scale(w/128,w/128);let z=j===2?snow:j===4?gold:l
dot(64,64,54,null,ink,10);dot(64,64,54,null,z,6)
if(j!==1){dot(64,64,57,null,gold,1.8);dot(64,64,51,null,b,1)}
for(let k=0;k<4;k++){g.save();g.translate(64,64);g.rotate(k*pi/2);path(i?'M0 -61L8 -55L27 -52L15 -44L0 -49L-15 -44L-27 -52L-8 -55Z':'M0 -61L15 -56L10 -49L0 -47L-10 -49L-15 -56Z',d,gold,2);path(star(0,-54,6,4,.6),z);g.restore()}
if(j===3)for(let n=0;n<4;n++)path(star(64+39*Math.cos(pi/4+n*pi/2),64+39*Math.sin(pi/4+n*pi/2),6),snow)})}
function flag(w,h,pole=false){box(60,14,8,238,4,metal(h),ink,2);path(star(64,17,15,4,.45),gold,ink,2);box(44,245,40,8,3,metal(h),ink,2)
if(pole)return
path('M14 37H114V177L64 213L14 177Z',grad(210,m,d,d,m),gold,4);for(let x of [20,40,79,99])path('M'+x+' 41l6 134',null,'#ffffff18',7)
box(4,29,120,9,4,gold,ink,2);g.drawImage(src,15,58,98,98);path(star(64,178,15),gold)}
flags('banner_'+t,128,256,flag);if(i)flags('pole',128,256,(w,h)=>flag(w,h,true))}
let symbol=atlas('player_symbols',256,64)
for(let n of contract.ids.playerSymbols)symbol(n,64,64,()=>icon(n,2,2,60,'#ffffff'))
let plate=atlas('team_home_marker',1024,512)
for(let id of ['plate','start'])for(let k of ['mask','trim'])plate(id+'_'+k,256,256,()=>{
let p=id==='plate',mask=k==='mask',f=mask?grad(256,'#969696','#737373','#898989'):null
if(p)dot(128,128,111,f,mask?null:metal(256),17);else box(18,18,220,220,32,f,mask?null:metal(256),17)
if(!mask){if(p){dot(128,128,103,null,ink,3);for(let i=0;i<8;i++)path(star(128+111*Math.sin(i*pi/4),128+111*Math.cos(i*pi/4),10),gold,ink,2)}
else path(star(128,128,68,5,.51),metal(256),ink,4)}})
let score=atlas('team_scoreboard',2048,512),avatar=atlas('team_avatar_frame',1024,512),target=atlas('target_indicators',1024,256),ping=atlas('ping_icons',1024,256),lobby=atlas('team_lobby_card',2048,1024),ann=atlas('team_announcer_banners',2048,2048),fx=atlas('team_particles',1024,512)
let slice={slice:{left:48,top:36,right:48,bottom:36}}
for(let [i,t] of teams.entries()){let [l,d,m,b]=pals[i]
score('side_'+t,640,128,(w,h)=>panel(w,h,i,23),slice)
avatar('frame_'+t,96,96,()=>{dot(48,48,39,null,ink,14);dot(48,48,39,null,metal(96),11);dot(48,48,39,null,l,6)
for(let x of [10,86])path(star(x,48,9,i?4:6,.64),d,gold,2)
g.globalCompositeOperation='destination-out';dot(48,48,32,'white')},{portrait:{x:16,y:16,w:64,h:64}})
lobby('card_'+t,640,480,(w,h)=>{panel(w,h,i,32);g.globalAlpha=.27;g.drawImage(E[i],170,12,300,300);g.globalAlpha=1
for(let y of [217,331])box(45,y,550,100,18,'#0b0d1dce',l,2)},slice)
for(let [j,e] of events.entries())ann(e+'_'+t,768,192,()=>{
let dim=j===6,light=dim?'#b0b8c5':l
halo(131,96,95,light);halo(636,96,95,light)
for(let side of [0,1]){g.save();if(side){g.translate(768,0);g.scale(-1,1)}
for(let k=0;k<2+j%3;k++){g.save();g.translate(0,k*16);path(i?'M13 28Q49 61 145 35L124 99Q46 92 13 28':'M14 32L161 47L122 98L65 76Z',grad(110,light,d,m),metal(100),3);g.restore()}g.restore()}
g.save();g.translate(71,37);panel(626,118,i,30);g.restore()
box(153,56,462,80,12,'#0e0c1bd9')
for(let x of [120,648]){dot(x,96,48,ink,metal(192),5);g.drawImage(E[i],x-42,54,84,84)}
for(let k=0;k<7;k++){let x=384+(k-3)*35;path(star(x,36,k===3?21:5+(j+k)%5,k===3?4+j%4:4,.57),k===3?light:gold,ink,1.5)}
for(let y of [46,146])for(let u of [1,-1])path('M384 '+y+'l'+u*172+' 0',null,gold,1.8)
for(let k=0;k<=j;k++)path(star(384+(k-j/2)*18,155,8),snow)
})
for(let j=1;j<=4;j++)fx((i?'ember_':'crystal_')+j,64,64,()=>{g.translate(32,32);g.rotate(.26*j-.65);g.translate(-32,-32);halo(32,32,31,l);path(i?'M34 5Q29 22 47 33Q53 53 31 58Q9 46 22 32Q32 22 34 5':'M32 4L49 27L32 60L15 32Z',m,b,2);path('M32 10L42 32L30 51L28 30Z',b)})
fx('glow_'+(i?'crimson':'azure'),128,128,()=>halo(64,64,62,l))
fx('plus_one_'+(i?'crimson':'azure'),128,128,()=>{halo(64,64,63,l);path('M12 66H58M35 43V89M74 44L93 28V101M75 101H111',null,ink,21);path('M12 66H58M35 43V89M74 44L93 28V101M75 101H111',null,b,13)})
}
score('vs',128,128,()=>{path(star(64,64,59,4,.69),ink,metal(128),5);path('M32 46L42 85L58 46M96 48C61 37 60 64 81 64S95 91 65 81',null,gold,8)})
for(let [j,n] of ['bar_track',...teams.map(t=>'bar_fill_'+t)].entries())score(n,512,40,()=>{for(let i=0;i<8;i++)box(4+63*i,4,59,32,7,j?grad(40,snow,pals[j-1][0],pals[j-1][2]):ink,j?gold:'#ac905d',2)})
for(let [j,n] of ['pip_empty','pip_full','turn_marker'].entries())score(n,64,64,()=>{if(j===2)path('M5 13H59L32 54Z',metal(60),ink,4);else path(star(32,32,27,4,.7),j?gold:ink,gold,4)})
for(let [j,n] of ['done','you','ally','enemy','offline'].entries())avatar('badge_'+n,64,64,()=>{dot(32,32,29,ink,gold,2);icon(n,7,7,50,['#55e68c',gold,'#2dd4bf','#f97316','#c8c8d2'][j])})
for(let [j,n] of ['ally','enemy','invalid','selected','selected_pulse','assist'].entries())target(n,128,128,()=>{let col=['#2dd4bf','#f97316','#a7a7ae','#fff1ba','#ffcd43','#99e05c'][j];g.save();g.translate(64,87);g.scale(1,.58);dot(0,0,55,null,ink,10);if(j===1||j===4)g.setLineDash([32,11.2]);dot(0,0,55,null,col,6);g.restore();dot(64,25,22,ink,col,2);icon(j===4?'selected':n,44,5,40,col)})
for(let [j,n] of [...contract.ids.pings,'ring'].entries())ping(n,96,96,()=>{let z=[gold,'#36ebca','#ff6743','#d6e7ff','#c799ff','#ff81ad',snow][j]
if(j===6){dot(48,48,42,null,z,4);dot(48,48,33,null,'#fff8',2)}else{dot(48,48,43,ink,z,4);icon(n,12,12,72,z)}})
for(let [j,n] of ['slot_empty','slot_ai'].entries())lobby(n,256,128,()=>{box(5,5,246,118,19,'#0c1329',gold,3);if(!j)icon('assist',86,22,84,gold);else{box(81,34,94,68,15,metal(100));box(89,48,78,38,12,ink);for(let x of [110,146])dot(x,66,7,blue);path('M128 17V34',null,gold,6)}})
for(let [j,n] of ['2v2','1v1','ffa'].entries())lobby('mode_card_'+n,512,288,(w,h)=>{panel(w,h,0,24);let xs=[[135,377],[164,348],[111,256,401]][j]
xs.forEach((x,k)=>{g.drawImage(E[k%2],x-71,37,142,142);for(let t of j?[0]:[-1,1])path(star(x+t*28,213,23,4,.66),pals[k%2][0],gold,3)})},slice)
let catalog=[]
for(let [n,a] of Object.entries(A)){
let frames=a.frames,vfx=n==='team_particles',folder=dest(n)+n
let atlasJSON=JSON.stringify({frames},null,2),suffix=n==='team_home_marker'||n==='player_symbols'?'.png':'.webp'
let q=.97,url;do{url=a.o.toDataURL(suffix==='.png'?'image/png':'image/webp',q);q-=.04}while(suffix!=='.png'&&url.length*.75+atlasJSON.length>limits[n]&&q>.3)
if(url.length*.75+atlasJSON.length>limits[n])throw Error(n)
await save(folder+suffix,url);await save(folder+'.json',atlasJSON);await save('masters/'+n+'.png',a.o.toDataURL())
for(let [id,r] of Object.entries(frames)){let {x,y,w,h}=r;catalog.push({id:n+'#'+id,w,h});let o=C(w,h);G(o).drawImage(a.o,x,y,w,h,0,0,w,h);await save('frames/'+n+'/'+id+'.png',o.toDataURL())}
console.log(n,Object.keys(frames).length)}
let scenes=[]
for(let [i,t] of teams.entries()){let n='bg_'+t,o=C(1920,1080);begin(o);g.drawImage(await load(n+'.png'),0,0,1920,1080)
let z=g.createLinearGradient(0,0,1920,0);for(let x of [0,.19,.81,1])z.addColorStop(x,x===0||x===1?'#070a1600':'#070a16ad')
box(0,0,1920,1080,0,z);let q=.92,url;do{url=o.toDataURL('image/webp',q);q-=.03}while(url.length*.75>150000)
await save(dest('team_victory_bg')+n+'.webp',url);scenes.push(o);catalog.push({id:n,w:1920,h:1080})}
let small=C(840,252);begin(small)
for(let i=0;i<2;i++){box(i*420,0,420,252,0,i?'#111825':'#fff5de');for(let j=0;j<2;j++)for(let [k,w] of [18,24,32,64,108].entries())stamp('team_badge_atlas',j?'team_b':'team_a',i*420+[28,84,149,233,349][k]-w/2,63+j*126-w/2,w)}
await save('previews/badges.png',small.toDataURL())

let body=await load('../wardrobe/body.png'),head=await load('../wardrobe/v2/head_flow.png'),coat=await load('../wardrobe/outfit_armor.png'),mask=await load('../wardrobe/outfit_armor_mask.png')
let colors=['#ed2939','#116aea','#17ac54','#ffce32','#8c45da','#fa78c9','#ffffff','#171720'],horses=[]
for(let col of colors){
let h=C(512),d=C(512);begin(d);g.drawImage(mask,0,0);let m=g.getImageData(0,0,512,512).data
begin(h);g.drawImage(coat,0,0);let img=g.getImageData(0,0,512,512),v=img.data
for(let j=0;j<v.length;j+=4){let f=m[j]*m[j+3]/65025;for(let a=0;a<3;a++)v[j+a]*=1-f+f*parseInt(col.slice(1+2*a,3+2*a),16)/255}
g.putImageData(img,0,0);let q=C(512);begin(q);for(let im of [body,h,head])g.drawImage(im,0,0);horses.push(q)}
let ground=await load('../grassland/preview_small.png')
function title(t,x,y,size=22,col=snow){g.fillStyle=col;g.font='bold '+size+'px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(t,x,y)}
function piece(x,y,w,i,j,z){g.save();g.translate(x,y);g.scale(w/100,w/100)
g.save();g.scale(1,.56);dot(0,5,46,'#0008');stamp('team_rings','ring_'+teams[i],-50,-50,100);dot(0,0,39.5,colors[j],gold,2);g.restore()
g.drawImage(horses[j],-51,-93,102,102);stamp('team_badge_atlas',i?'team_b':'team_a',17,-47,34)
stamp('player_symbols',contract.ids.playerSymbols[z],-10,-6,20);g.restore()}
function bg(w,h){let o=C(w,h);begin(o);box(0,0,w,h,0,grad(h,'#142744','#080f20'));return o}
let overview=C(1600,900);begin(overview);g.drawImage(ground,0,0,1600,900)
for(let [j,[x,y]] of [[620,276],[949,276],[949,531],[620,531]].entries()){
let i=j%2,col=[0,1,4,6][j],side=j===0||j===3
stamp('team_banner','banner_'+teams[i],side?(j===0?351:278):(j===1?1194:1247),y-85,50,100)
piece(x,y+6,76,i,col,j)
let px=side?12:1318,py=y-75;g.save();g.translate(px,py);panel(270,112,i);stamp('team_avatar_frame','frame_'+teams[i],15,12,88);g.drawImage(horses[col],26,19,68,68)
title(['An','Bình','Lan','Minh'][j],175,40,25);stamp('player_symbols',contract.ids.playerSymbols[j],127,59,30);title('0 / 4',200,75,21);g.restore()}
function boardScore(x,y,k){g.save();g.translate(x,y);g.scale(k,k)
for(let i=0;i<2;i++){let x=i*396;stamp('team_scoreboard','side_'+teams[i],x,0,360,82);stamp('team_emblems',teams[i],x+14,5,70);title(i?'Hỏa Phượng':'Thiên Long',x+164,32,23);title('0 / 8',x+286,32,24);stamp('team_scoreboard','bar_track',x+90,51,215,17)}
stamp('team_scoreboard','vs',332,-5,92);g.restore()}
boardScore(422,10,1);for(let [j,n] of contract.ids.pings.entries())stamp('ping_icons',n,20+j*54,824,48)
stamp('target_indicators','ally',903,431,96);stamp('ping_icons','assist',986,409,62)
for(let [k,name] of ['ao_giap_vang','binh_nang_luong'].entries()){dot(1246+74*k,847,34,ink,gold,2);g.drawImage(await load('../../runtime/ui/item_art/v1/128/'+name+'.webp'),1219+k*74,820,54,54)}
for(let j=0;j<3;j++){dot(1394+j*74,847,34,ink,gold,2);stamp('ping_icons',['skill','attack','hold'][j],1369+j*74,822,50)}
await save('previews/01_gameplay.png',overview.toDataURL())
let identity=bg(1440,820);boardScore(342,26,1)
for(let i=0;i<2;i++){let x=30+i*704,t=teams[i];g.save();g.translate(x,144);panel(676,632,i,33);g.drawImage(E[i],39,37,307,307);stamp('team_banner','banner_'+t,406,29,157,314);title(i?'HỎA PHƯỢNG':'THIÊN LONG',338,376, 30)
for(let [j,n] of ['','_selected','_active','_completed'].entries())stamp('team_rings','ring_'+t+n,29+j*100,442,97)
stamp('team_avatar_frame','frame_'+t,452,439,108);stamp('team_home_marker','plate_trim',552,443,100);g.restore()}
await save('previews/02_identity.png',identity.toDataURL())
let tint=bg(1600,800)
for(let i=0;i<2;i++){title(i?'HỎA PHƯỢNG':'THIÊN LONG',800,48+i*270,26,pals[i][0]);for(let j=0;j<8;j++){piece(112+j*196,211+i*270,138,i,j,j%4);title(colors[j].toUpperCase(),112+j*196,276+i*270,18)}}
title('Cùng màu · khác đội',420,601);title('Cùng màu · cùng đội',1180,601)
for(let j=0;j<4;j++)piece([324,516,1084,1276][j],741,125,j===1?1:0,j<2?1:0,j)
await save('previews/03_colors.png',tint.toDataURL())
let states=bg(1600,1050)
for(let [j,label] of ['Phòng chờ','Chọn đội','Màu cá nhân','Trong trận','Chọn mục tiêu','Lời bình','Chiến thắng','Thất bại'].entries()){
g.save();g.translate(15+j%2*800,Math.floor(j/2)*262+9);box(0,0,770,244,16,'#23344c');title(label,385,23,21)
if(j===0)for(let k=0;k<3;k++)stamp('team_lobby_card',['mode_card_2v2','mode_card_1v1','mode_card_ffa'][k],20+245*k,66,232,140)
if(j===1)for(let k=0;k<2;k++)stamp('team_lobby_card','card_'+teams[k],102+k*306,44,252,188)
if(j===2)for(let k=0;k<8;k++){piece(64+92*k,145,82,0,k,k%4);dot(64+92*k,203,17,colors[k],gold,2)}
if(j===3){g.drawImage(overview,26,43,340,191);boardScore(377,102,.49)}
if(j===4)for(let [k,n] of ['ally','enemy','invalid','selected','assist'].entries())stamp('target_indicators',n,18+151*k,75,124)
if(j===5){stamp('team_announcer_banners','team_combo_crimson_phoenix',40,42,690,173);title('Song Hùng Hợp Kích',385,128,31)}
if(j>=6){g.drawImage(scenes[j-6],0,105,1920,650,20,44,730,186);stamp('team_announcer_banners',j===6?'team_victory_azure_dragon':'team_defeat_crimson_phoenix',70,55,630,160);title(label,385,135,29)}
g.restore()}
await save('previews/04_states.png',states.toDataURL())
let extras=[]
async function extra(name,w,h,draw){let o=C(w,h);begin(o);draw(w,h);await save('extras/'+name+'.png',o.toDataURL());extras.push({name,w,h});catalog.push({id:'extra#'+name,w,h,canvas:o})}
for(let [i,t] of teams.entries()){
let [l,d,m,b]=pals[i]
await extra('emblem_'+t+'_simplified',512,512,()=>stamp('team_badge_atlas',i?'team_b':'team_a',0,0,512))
await extra('emblem_'+t+'_mono',512,512,()=>{let r=new Path2D(i?'M256 448Q175 339 218 237L239 180L160 105L225 127L168 57L282 98Q357 98 369 183L302 164Q248 211 299 271Q351 339 256 448Z M204 350L56 270L121 272Q36 218 22 153L79 189Q34 130 24 40L168 161L197 217L178 277Z M308 350L456 270L391 272Q476 218 490 153L433 189Q478 130 488 40L344 161L315 217L334 277Z':'M246 469Q134 392 147 270L49 303L135 207L41 221L170 151L103 37L248 109L219 30L351 123L368 171L479 212L451 286L398 313L385 262L275 230Q187 277 270 334L372 329L303 373L380 388Z');path(r,'white');g.globalCompositeOperation='destination-out';if(i)dot(290,132,13,'white');else path('M230 141L339 167L294 194Z','white')})
await extra('home_flag_'+t,64,128,()=>stamp('team_banner','banner_'+t,0,0,64,128))
await extra('result_'+t,512,512,()=>{dot(256,256,206,null,metal(512),28);dot(256,256,181,null,l,8);for(let x of [50,462])path(star(x,256,46),l,gold,6)})
for(let layer of ['background','metal','slot','sweep','particles','glow','decor'])await extra('announcer_'+t+'_'+layer,768,192,()=>{
if(layer==='background')box(78,42,612,108,23,grad(170,m,d,ink,d))
if(layer==='metal')box(78,42,612,108,23,null,metal(180),6)
if(layer==='slot')dot(131,96,47,ink,metal(192),6)
if(layer==='sweep'){let z=g.createLinearGradient(290,0,455,50);z.addColorStop(0,'#fff0');z.addColorStop(.5,'#ffffff77');z.addColorStop(1,'#fff0');box(80,44,608,104,22,z)}
if(layer==='particles')for(let j=0;j<29;j++)path(star(18+j*26,19+(j*37%13)+(j%2)*140,2+j%6),j%2?l:gold)
if(layer==='glow')for(let x of [120,648])halo(x,96,92,l)
if(layer==='decor')for(let x of [0,1]){g.save();if(x){g.translate(768,0);g.scale(-1,1)}for(let j=0;j<3;j++){g.translate(0,19);path('M9 17L88 46L82 88Z',grad(90,l,d),gold,3)}g.restore()}
})}
for(let part of ['piece_base','home_base','home_lane','start_tile'])for(let mask of [false,true])await extra(part+(mask?'_tint_mask':'_neutral'),256,256,()=>{
let round=part.endsWith('base'),p=new Path2D()
if(round)p.arc(128,128,110,0,pi*2);else p.roundRect(18,18,220,220,32)
path(p,mask?'white':grad(256,'#fbfbfb','#bcbcbc'));if(!mask)path(p,null,metal(256),16);else{g.globalCompositeOperation='destination-out';path(p,null,'white',16)}})
await extra('character_tint_mask',512,512,()=>g.drawImage(mask,0,0))
await extra('color_picker_frame',512,288,()=>box(8,8,496,272,28,null,metal(288),7))
await extra('swatch_selected',96,96,()=>{dot(48,48,40,null,gold,6);icon('done',44,44,48,snow)})
await extra('preview_frame',256,256,()=>dot(128,128,115,null,metal(256),12))
await extra('invite',128,128,()=>{dot(54,39,25,gold);box(11,70,85,44,21,gold);icon('assist',66,57,60,snow)})
await extra('swap',128,128,()=>path('M12 37H99L81 19M116 91H29L47 109',null,gold,14))
await extra('mvp',128,128,()=>{dot(64,64,54,ink,metal(128),8);icon('you',18,18,92,gold)})
await extra('reward_rays',512,512,()=>{for(let j=0;j<24;j++){g.save();g.translate(256,256);g.rotate(j*pi/12);path('M0 0L-13 245H13Z',grad(245,'#ffdc8899','#ffc04b00'));g.restore()}})
await extra('confetti',768,432,()=>{for(let j=0;j<99;j++){g.save();g.translate(20+712*((j*.618)%1),20+(j*97)%380);g.rotate(j);box(-4,-7,8,14,1,[gold,blue,pink][j%3]);g.restore()}})
await extra('versus',768,432,()=>{for(let i=0;i<2;i++){g.save();box(i*384,0,384,432,0,pals[i][1]);g.globalAlpha=.35;g.drawImage(E[i],i*384+36,60,312,312);g.restore()}stamp('team_scoreboard','vs',320,152,128)})
let sheet=bg(1800,Math.ceil((catalog.length+7)/5)*206)
for(let [j,e] of [...catalog,...events.map(n=>({id:n,w:'OGG',h:'MP3'}))].entries()){
let x=j%5*360,y=Math.floor(j/5)*206;box(x+5,y+5,350,196,12,'#23344c')
let [n,id]=e.id.split('#')
if(n==='extra'){let sc=Math.min(305/e.w,125/e.h);g.drawImage(e.canvas,x+180-e.w*sc/2,y+75-e.h*sc/2,e.w*sc,e.h*sc)}else if(id){let scale=Math.min(308/e.w,126/e.h,2);stamp(n,id,x+180-e.w*scale/2,y+75-e.h*scale/2,e.w*scale,e.h*scale)}
else if(n.startsWith('bg_'))g.drawImage(scenes[Number(n.includes('crimson'))],x+70,y+10,220,124)
else title('♪',x+180,y+74,65,gold)
title(id||n,x+180,y+155,16);title((id?n+'  ·  ':'')+e.w+' × '+e.h,x+180,y+180,14,'#b4c9e0')}
await save('previews/05_contact_sheet.png',sheet.toDataURL())
let preview=C(800,850);begin(preview);g.drawImage(overview,0,0,800,450);g.drawImage(tint,0,450,800,400);await save('previews/preview.png',preview.toDataURL())
let check={}
for(let [n,a] of Object.entries(A)){
let ext=['player_symbols','team_home_marker'].includes(n)?'.png':'.webp',i=await load(dest(n)+n+ext),temp=C(i.width,i.height);begin(temp);g.drawImage(i,0,0)
if(i.width!==a.o.width||i.height!==a.o.height)throw Error(n)
for(let [id,{x,y,w,h}] of Object.entries(a.frames)){
let buf=g.getImageData(x,y,w,h).data,solid=0,empty=0
for(let j=0;j<buf.length;j+=4){let [r,v,b,t]=buf.subarray(j,j+4)
if(t>0)solid++;else empty++
if(id.endsWith('_mask')&&t>240&&(r!==v||r!==b||r<102||r>153))throw Error(id)}
if(!solid||!empty)throw Error('alpha '+id)
if((id.startsWith('ring_')||id.startsWith('frame_'))&&buf[(w*(h/2)+w/2)*4+3])throw Error(id)
}
check[n]={width:i.width,height:i.height,frames:Object.keys(a.frames).length}}
for(let t of teams){let i=await load(dest('team_victory_bg')+'bg_'+t+'.webp'),o=C(i.width,i.height);begin(o);g.drawImage(i,0,0)
let d=g.getImageData(384,0,1152,1080).data,max=0,lut=Array.from({length:256},(_,j)=>j<11?j/3294.6:((j/255+.055)/1.055)**2.4)
for(let j=0;j<d.length;j+=4)max=Math.max(max,.2126*lut[d[j]]+.7152*lut[d[j+1]]+.0722*lut[d[j+2]])
check[t]=1.05/(max+.05);console.log(t,check[t]);if(check[t]<4.5)throw Error('contrast')}
await save('checks.json',JSON.stringify(check,null,2))
},{contract,limits:Object.fromEntries(req.map(t=>[t.id.split('.')[1],t.budget.maxBytes]))})}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
