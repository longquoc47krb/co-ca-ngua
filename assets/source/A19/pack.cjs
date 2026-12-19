const fs=require('fs'),{chromium}=require('../../../node_modules/.pnpm/playwright@1.66.0/node_modules/playwright')
process.chdir(__dirname)
const ids='thuc_ngua khien_men gieo_lai hat_lui re_cuon dong_bang song_nguoc ao_lua'.split(' ')
const skills=require('../../../packages/content/packs/skills.json')
const png=file=>'data:image/png;base64,'+fs.readFileSync(file+'.png').toString('base64')
;(async()=>{
const browser=await chromium.launch()
try{
const page=await browser.newPage()
const result=await page.evaluate(async({src,old,frames,labels})=>{
function canvas(w,h=w){
 const el=document.createElement('canvas');el.width=w;el.height=h
 const c=el.getContext('2d');c.imageSmoothingQuality='high';return c
}
async function load(url){const im=new Image();im.src=url;await im.decode();return im}
const art=await load(src),mask=await load(old),sheet=canvas(1088,544),compare=canvas(520,690)
for(const c of [sheet,compare]){
 c.fillStyle='#092e29';c.fillRect(0,0,1100,700)
 c.fillStyle='#ffeac0';c.textAlign='center';c.font='bold 16px Arial'
}
const out={}
const cols=[96,207,290,376,468]
;['Kỹ năng','Cũ','32 px','48 px','64 px'].forEach((s,i)=>compare.fillText(s,cols[i],28))
for(let i=0;i<8;i++){
 const x=i%4,y=i>>2,cy=84+i*80
 const f=frames[i]
 compare.fillText(labels[i],96,cy+5)
 compare.drawImage(mask,f.x,f.y,f.w,f.h,183,cy-24,48,48)
 for(const n of [256,128]){
  const c=canvas(n)
  c.beginPath();c.arc(n/2,n/2,n*.485,0,2*Math.PI);c.clip()
  c.drawImage(art,x*art.width/4,y*art.height/2,art.width/4,art.height/2,0,0,n,n)
  const url=c.canvas.toDataURL('image/webp',.86)
  out[n+'/'+i]=url
  const im=await load(url)
  if(n===256)sheet.drawImage(im,x*272+8,y*272+8)
  else [32,48,64].forEach((s,j)=>compare.drawImage(im,cols[j+2]-s/2,cy-s/2,s,s))
 }
}
out.contact=sheet.canvas.toDataURL();out.before_after=compare.canvas.toDataURL()
return out
},{src:png('source'),old:png('backup/v2/skill_icon_atlas'),frames:Object.values(require('./backup/v2/skill_icon_atlas.json').frames),labels:ids.map(id=>skills['skill.'+id].name)})
let total=0
for(const [key,url] of Object.entries(result)){
 const [size,i]=key.split('/'),b=Buffer.from(url.split(',')[1],'base64')
 if(i===undefined){fs.writeFileSync(key+'.png',b);continue}
 const dir='candidate/'+size
 fs.mkdirSync(dir,{recursive:true})
 fs.writeFileSync(dir+'/'+ids[i]+'.webp',b,{flag:'wx'});total+=b.length
}
console.log(total)
}finally{await browser.close()}
})()

