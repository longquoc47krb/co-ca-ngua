const fs=require('fs'),{chromium}=require('../../../node_modules/.pnpm/playwright@1.66.0/node_modules/playwright')
process.chdir(__dirname)
const img=n=>'data:image/'+n.split('.').pop()+';base64,'+fs.readFileSync(n).toString('base64')
;(async()=>{
const b=await chromium.launch()
try{
let p=await b.newPage()
const {bg,atlas,frames}=await p.evaluate(async urls=>{
let [land,art]=await Promise.all(urls.map(async url=>{let i=new Image();i.src=url;await i.decode();return i}))
function canvas(w,h){let e=document.createElement('canvas');e.width=w;e.height=h;return e.getContext('2d')}
let l=canvas(land.width,land.height);l.drawImage(land,0,0)
let c=canvas(1536,1152),frames={}
let boxes={sign:[82,0,724,610],horse:[983,0,398,568],mat:[55,673,718,270],chick:[919,575,188,214],sparrow:[1218,587,230,188],dice:[872,794,251,190],butterfly:[1216,791,176,157]}
for(let [key,[x,y,w,h]] of Object.entries(boxes)){
 let dy=y+8;c.drawImage(art,x,y,w,h,x,dy,w,h)
 let f=c.getImageData(x,dy,w,h)
 for(let i=0;i<w*h;i++){
 let u=i%w,v=i/w|0
 if(Math.min(u,v,w-1-u,h-1-v)<4||f.data[i*4+3]<9)f.data[i*4+3]=0
 }
 c.putImageData(f,x,dy);frames[key]={x,y:dy,w,h}
}
for(let [i,key] of ['online','offline','recover','sound','settings'].entries()){
 let x=20+i*156,y=1010;frames[key]={x,y,w:128,h:128}
 c.save();c.translate(x+64,y+64);c.scale(4.6,4.6)
 c.lineWidth=2;c.lineCap=c.lineJoin='round'
 c.fillStyle=c.strokeStyle=['#005844','#006957','#ffdc62','#fff3c4','#fff3c4'][i]
 const path=(s,fill=false)=>c[fill?'fill':'stroke'](new Path2D(s))
 if(i===0){
 for(let w of [10,4]){c.beginPath();c.ellipse(0,0,w,10,0,0,Math.PI*2);c.stroke()}
 path('M-9 -4H9M-9 4H9')}
 if(i===1){
 path('M-11 4Q-10 -10 -4 -7Q0 -5 4 -7Q10 -10 11 4Q11 11 5 6L3 4H-3L-5 6Q-11 11 -11 4Z',true)
 c.globalCompositeOperation='destination-out';path('M-7 -1H-2M-4.5 -3.5V1.5M4 0H4.3M7 -3H7.3')}
 if(i===2){c.lineWidth=3.3;c.beginPath();c.arc(4,-4,5,0,Math.PI*2);c.stroke();path('M0 0L-9 9M-8 8L-6 10M-5 5L-3 7')}
 if(i===3){path('M-10 -3H-6L0 -8V8L-6 3H-10Z',true);path('M4 -4Q8 0 4 4M7 -7Q14 0 7 7')}
 if(i===4){c.lineWidth=4;for(let j=0;j<8;j++){path('M0 -7V-9');c.rotate(Math.PI/4)}c.beginPath();c.arc(0,0,6,0,Math.PI*2);c.stroke()}
 c.restore()
}
return {bg:l.canvas.toDataURL('image/webp',.91),atlas:c.canvas.toDataURL('image/webp',.93),frames}
},['background.png','props.png'].map(img))
fs.mkdirSync('candidate',{recursive:true})
for(let [key,url] of Object.entries({meadow:bg,farm:atlas}))fs.writeFileSync('candidate/'+key+'.webp',Buffer.from(url.split(',')[1],'base64'))
fs.writeFileSync('candidate/farm.json',JSON.stringify({frames},null,2)+'\n')
const sprite=(key,cls=key)=>{let {x,y,w,h}=frames[key];return '<div class="sprite '+cls+'" style="aspect-ratio:'+w+'/'+h+';background-size:'+153600/w+'% '+115200/h+'%;background-position:'+100*x/(1536-w)+'% '+100*y/(1152-h)+'%"></div>'}
let html=`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Cờ Cá Ngựa · Welcome</title><style>
*{box-sizing:border-box}body{margin:0;background:#244f30 url(candidate/meadow.webp) center/cover;min-height:100svh;display:grid;place-items:center;font-family:Arial,sans-serif}
main{position:relative;width:min(96vw,180svh,1700px);aspect-ratio:1.9;container-type:inline-size}
.sprite{background-image:url(candidate/farm.webp);background-repeat:no-repeat;position:absolute}
.logo{position:absolute;width:27%;left:16%;top:8%;filter:drop-shadow(0 .25cqw .2cqw #593e2255)}
.mat{width:38%;left:10.5%;bottom:5%;filter:drop-shadow(0 .5cqw .3cqw #32200077)}
.horse{width:18%;bottom:13%;left:20.5%}.chick{width:7.3%;left:38.6%;bottom:13%}.dice{width:10%;left:13%;bottom:11%}
.horse,.chick,.dice{filter:drop-shadow(0 .3cqw .16cqw #512a1188)}.butterfly{width:5%;left:38%;top:39%}
.menu{position:absolute;width:38%;left:52%;top:23%;aspect-ratio:724/610;container-type:inline-size}
.sign{width:100%;inset:0}.sparrow{width:17%;top:-4.7%;left:56%}
.actions{position:absolute;inset:19% 16% 27%;display:grid;grid-template-rows:29% 27% 23% 14%;gap:2.3%;align-items:center}
.action,.control{border:solid .35cqw #fff0ad;display:flex;align-items:center;justify-content:center;gap:3%;background:linear-gradient(#ffdf57,#ffac05 80%);border-radius:20cqw;color:#004b37;font-size:5cqw;font-weight:1000;height:90%;box-shadow:inset 0 -.6cqw .4cqw #b4530044,0 .67cqw #974707,0 1cqw 1cqw #43190080;text-shadow:0 .2cqw #fff6}
.action .sprite,.control .sprite{position:relative;width:10%}.action:nth-child(2){background:linear-gradient(#fffdf5,#ffe9b9);font-size:4.6cqw}
.action:nth-child(3){background:linear-gradient(#a24d20,#78340e);color:#fff6d9;font-size:4cqw;border-color:#eead58;text-shadow:0 .2cqw #431700}
small{font-size:2.54cqw;text-align:center;font-weight:bold;color:#fff9e9;text-shadow:0 1px 3px #562100,0 0 4px #522000}
nav{position:absolute;top:2%;right:2%;display:flex;gap:10px}.control{background:#005341;width:clamp(42px,4vw,68px);aspect-ratio:1;border:2px solid #ffe27b;box-shadow:0 3px 6px #0005}.control .sprite{width:60%}
@media(max-aspect-ratio:1/1){main{width:min(100vw,56svh);aspect-ratio:.52}.logo{width:54%;left:23%;top:4.8%}.mat{width:85%;left:7.5%;bottom:48%}.horse{width:37%;left:31%;bottom:54%}.chick{width:17%;left:69%;bottom:54%}.dice{width:22%;left:13%;bottom:53%}.butterfly{width:12%;left:69%;top:23%}.menu{width:98%;left:1%;top:56%}.sparrow{left:70%;top:-7.7%}small{font-size:2.85cqw;text-wrap:balance}}
</style><main><img class="logo" src="../../runtime/ui/logo/v2/logo.webp">${['mat','horse','dice','chick','butterfly'].map(k=>sprite(k)).join('')}<section class="menu">${sprite('sign')+sprite('sparrow')}<div class="actions">${['Chơi online','Chơi offline','Khôi phục hồ sơ'].map((n,i)=>'<div class="action">'+sprite(['online','offline','recover'][i])+n+'</div>').join('')}<small>Không cần đăng ký. Chơi offline không cần mạng.</small></div></section></main><nav><div class="control">${sprite('sound')}</div><div class="control">${sprite('settings')}</div></nav>`
fs.writeFileSync('preview.html',html)
for(let [key,width,height] of [['desktop',1280,720],['mobile',390,844]]){
await p.setViewportSize({width,height});await p.goto(require('url').pathToFileURL(require('path').resolve('preview.html')).href)
await p.screenshot({path:key+'.png'})
}
}finally{await b.close()}
})()
