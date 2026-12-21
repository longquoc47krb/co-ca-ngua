const fs=require('fs'),{chromium}=require('../../node_modules/.pnpm/playwright@1.66.0/node_modules/playwright')
process.chdir(__dirname)
;(async()=>{
const b=await chromium.launch()
try{
const page=await b.newPage()
const files=['item_icon_atlas','item_icon_atlas_b','hud_icon_atlas','hud_glow_atlas'].map(n=>'../runtime/ui/'+n+'/v1/'+n)
const svg=fs.readFileSync('item_icon_atlas_c.svg','utf8')
const frames={}
Array.from(svg.matchAll(/id="(charm_\w+)"/g),([,n],i)=>frames[n]={x:i%4*256,y:(i>>2)*256,w:256,h:256})
const [png,preview]=await page.evaluate(async sheets=>{
let v=document.createElement('canvas');v.width=864;v.height=598
let h=v.getContext('2d');h.fillStyle='#073f32';h.fillRect(0,0,v.width,v.height)
let out
for(let [i,[src,frames]] of sheets.entries()){
let im=new Image();im.src=src;await im.decode()
if(!i){
 let a=document.createElement('canvas');a.width=1024;a.height=512;a.getContext('2d').drawImage(im,0,0);out=a.toDataURL()
}
for(let [k,[name,{x,y,w,height,h:hh}]] of Object.entries(frames).entries()){
 let u=(k%8)*108+54,y0=[0,135,248,465,465][i]+Math.floor(k/8)*104
 if(i===4){u=([0,1,2,3,4][k])*105+92;y0=528}
 let size=[64,43,43,30,42][i]
 h.drawImage(im,x,y,w,hh,u-size/2,y0+8,size,size)
 h.fillStyle=i?'#ceefd9':'#ffd571';h.font='13px Arial';h.textAlign='center'
 h.fillText(name,u,y0+size+24)
 if(i<3)h.drawImage(im,x,y,w,hh,u-10,y0+size+29,20,20)
}
}
return [out,v.toDataURL()]
},[['data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'),frames],...files.map(f=>['data:image/png;base64,'+fs.readFileSync(f+'.png').toString('base64'),JSON.parse(fs.readFileSync(f+'.json')).frames])])
fs.mkdirSync('candidate/charms',{recursive:true})
fs.writeFileSync('candidate/charms/item_icon_atlas_c.png',Buffer.from(png.split(',')[1],'base64'))
fs.writeFileSync('candidate/charms/item_icon_atlas_c.json',JSON.stringify({frames},null,2)+'\n')
fs.writeFileSync('charms_preview.png',Buffer.from(preview.split(',')[1],'base64'))
}finally{await b.close()}
})()
