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
function encode(id,g,max){for(let q of [.96,.92,.88,.84,.8,.76,.70,.64,.58,.50]){
 let u=g.canvas.toDataURL('image/webp',q)
 if(u.length*.75<max){files[id+'.webp']=u;return u}
}throw Error(id)}
const images={}
for(let [k,u] of Object.entries(input))images[k]=await decode(u)
const v=canvas(1000,790);v.fillStyle='#073f32';v.fillRect(0,0,1000,790)
let bg=canvas(2560,1440);bg.drawImage(images.landscape,0,0,2560,1440)
let wall=await decode(encode('background.lobby',bg,614400))
v.drawImage(wall,0,0,640,360);v.drawImage(wall,948,0,664,1440,645,0,166,360)
let logo=canvas(1024,512);fit(logo,images.logo,4,4,1016,504)
let text=await decode(encode('ui.logo',logo,204800));v.drawImage(text,188,14,264,132);v.drawImage(text,816,22,180,90)
let g=canvas(1254);g.drawImage(images.welcome_table,0,0);let pix=g.getImageData(0,0,1254,1254)
for(let i=3;i<pix.data.length;i+=4)pix.data[i]=(pix.data[i]-48)*1.25
g.putImageData(pix,0,0);images.welcome=g.canvas
for(let [id,layout] of Object.entries({
'ui.lobby_art':{welcome:[0,0,960,960],dice:[960,0,352,352],create_room:[960,512,528,512],join_room:[1488,512,560,512],crown:[1312,0,352,352],leaves:[1664,0,384,480],bag:[1312,352,168,160]},
'ui.victory_art':{victory:[0,0,1100,520],champion:[1100,0,560,768],podium:[0,520,1100,504],trophy:[1660,0,388,400]}})){
 let atlas=canvas(2048,1024),frames={}
 for(let [key,[x,y,w,h]] of Object.entries(layout)){
 let im=images[key],ratio=Math.min((w-12)/im.width,(h-12)/im.height)
 w=Math.round(im.width*ratio)+12;h=Math.round(im.height*ratio)+12
 atlas.drawImage(im,x+6,y+6,w-12,h-12);frames[key]={x,y,w,h}
 }
 files[id+'.json']={frames}
 let final=await decode(encode(id,atlas,710000))
 v.drawImage(final,id.includes('lobby')?0:500,370,500,250)
 if(frames.podium){
 let {x,y,w,h}=frames.podium
 v.drawImage(final,x,y,w,h,566,660,310,310*h/w)
 for(let [u,z] of [[.5,.12],[.18,.38],[.82,.41]]){
 v.fillStyle='#ea2455';v.beginPath();v.arc(566+310*u,660+310*h/w*z,3,0,7);v.fill()
 }
 }
}
v.drawImage(images.navigation,10,623,240,160)
files['ui_preview.png']=v.canvas.toDataURL();return files
},Object.fromEntries(['landscape','welcome_table','navigation','logo','dice','create_room','join_room','crown','leaves','bag','victory','champion','podium','trophy'].map((n,i)=>[n,url('ui_kit/'+(i<3?'':'art/')+n+'.png')])))
for(let ext of ['json','png'])fs.copyFileSync('ui_kit/navigation.'+ext,out+'ui.navigation_atlas.'+ext)
for(let [k,d] of Object.entries(data))fs.writeFileSync(out+k,typeof d=='string'?Buffer.from(d.split(',')[1],'base64'):JSON.stringify(d,null,2))
}finally{await b.close()}
})()
