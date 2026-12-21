const fs=require('fs'),{chromium}=require('../../../node_modules/.pnpm/playwright@1.66.0/node_modules/playwright')
process.chdir(__dirname)
const icons={
firecracker_rat:['M2 16L7 10A4 4 0 1 1 14 9Q21 8 20 17Q17 21 2 18Z','M18 12Q24 9 19 6M18 3V5M15 6H16M21 4L22 3','M7 14h2.7v2.6H7Z'],
wind_sandal:['M4 15C6 10 6 1 13 2Q20 4 14 11Q10 14 10 19C8 25 0 22 4 15M14 14L23 9Q22 14 19 15L22 15Q20 20 13 19Z','','M6 7L10 9L16 6L15 9L11 12L9 16L7 15L8.5 11Z'],
thorn_clamp:['M2 10L5 3L8 8L11 2L14 8L19 3L21 11Q10 7 2 10M2 13L7 17L10 12L14 17L18 12L22 16Q13 28 2 13','M20 9L21 16'],
cool_water:['M4 9L9 4L11 5C20 -2 27 13 18 17Q12 20 8 13ZM5 13Q-1 22 5 22Q11 22 5 13','','M12 6Q19 3 20 11L17 12Q17 8 12 9Z'],
fishing_net:['M10 4Q12 0 14 4L22 17Q12 26 2 17Z','M3 18L2 19M12 21V22M21 18L22 19','M12 6L14 9L12 11L10 9ZM8 11L10.5 13.5L8 16L5.5 13.5ZM16 11L18.5 13.5L16 16L13.5 13.5ZM12 15L14.5 17.5L12 20L9.5 17.5Z'],
straw_hat:['M1 16Q4 11 11 4Q14 3 23 13Q16 11 1 16M3 18Q14 14 22 15Q11 19 3 18','M8 17Q15 26 18 15'],
incense:['M2 14H22Q20 22 12 22Q4 22 2 14','M8 15L6 7M12 15V3M16 15L18 7'],
lucky_coin:['M21 12A9 9 0 1 1 12 3L13 7L17 8L18 11ZM18 1L19.5 4.5L23 6L19.5 7L18 10L16.5 7L13 6L16.5 4.5Z','','M8 10H14V16H8Z'],
hook_rope:['M2 15L8 9L9 17Z','M5 15C5 24 16 23 16 15V9M19 6A3 3 0 1 1 13 6A3 3 0 1 1 19 6'],
mirror:['M2 20L10 11L14 15L5 23ZM22 9A7.5 7.5 0 1 1 7 9A7.5 7.5 0 1 1 22 9','','M10 10L16 4L18 6L12 12Z'],
thunder_drum:['M2 7C2 1 19 1 19 7S2 13 2 7M2 11Q7 15 12 13L9 19H13L12 22Q2 21 2 17ZM17 11L22 9L19 14H23L15 23L16 17H12Z'],
hourglass:['M3 2H21Q21 8 15 12Q21 16 21 22H3Q3 16 9 12Q3 8 3 2','','M7 5H17L15 8H9ZM7 19L12 15L17 19Z'],
compass:['M22 13A10 10 0 1 1 2 13A10 10 0 1 1 22 13','M10 4Q12 -1 14 4','M18 7L14 15L6 19L10 11Z'],
smoke_bomb:['M18 15A8 8 0 1 1 2 15A8 8 0 1 1 18 15M13 10L11 6L15 5L17 9Z','M14 7Q12 1 17 3T22 2','M4 15Q4 10 10 9V12Q7 12 7 15Z'],
dragon_scale:['M4 22Q0 7 19 1Q25 19 4 22','','M6 19L12 9L17 5L14 13Z'],
storm_flag:['M6 4Q11 1 16 4L23 3L19 8L22 14Q16 17 11 13L5 13Z','M7 3L3 21'],
phoenix_feather:['M5 18Q4 10 10 7L10 11Q13 3 22 2Q22 10 18 13L14 13L17 15Q13 19 5 18','M3 22L8 16','M7 17L18 6L10 18Z'],
time_lotus:['M12 2Q20 11 12 17Q4 11 12 2M2 8Q7 8 10 18Q2 16 2 8M22 8Q17 8 14 18Q22 16 22 8M1 17L12 20L23 17Q19 24 12 22Q5 24 1 17'],
swap_jade:['M12 6L18 12L12 18L6 12ZM12 1L19 4L13 8ZM12 23L5 20L11 16Z','M3 14Q1 5 14 4M21 10Q23 19 10 20'],
heaven_seal:['M3 13H21V18H3ZM2 20H22V23H2ZM7 14C7 10 2 8 6 4C10 0 21 1 19 8Q18 11 14 14Z','','M9 6H15L13 10H9Z']
}
;(async()=>{
const b=await chromium.launch()
try{
const page=await b.newPage()
const result=await page.evaluate(async({src,icons})=>{
const load=async url=>{let i=new Image();i.src=url;await i.decode();return i}
const imgs=await Promise.all(src.map(load))
function ctx(w,h=w){let e=document.createElement('canvas');e.width=w;e.height=h;let c=e.getContext('2d');c.imageSmoothingQuality='high';return c}
let out={},mask=ctx(1024,1280),sheet=ctx(840,1100),test=ctx(800,800),frames={}
for(let c of [sheet,test]){c.fillStyle='#0c262a';c.fillRect(0,0,900,1100);c.font='14px Arial';c.fillStyle='#ffe5aa'}
for(let [i,[id,[fill,line,cut]]] of Object.entries(icons).entries()){
 let x=i%4,y=i>>2
 frames[id]={x:x*256,y:y*256,w:256,h:256}
 let c=mask;c.save();c.translate(256*x+8,256*y+8);c.scale(10,10)
 c.fillStyle=c.strokeStyle='white';c.lineJoin=c.lineCap='round';c.lineWidth=2.6
 c.fill(new Path2D(fill));if(line)c.stroke(new Path2D(line))
 if(cut){c.globalCompositeOperation='destination-out';c.fill(new Path2D(cut))}
 c.restore()
 let im=imgs[+(i>=12)],u=im.width/4,rows=i<12?[0,350,698,1086]:[0,444,887],r=y%3
 let art=ctx(256),tone=['#bfccd4','#7be495','#5ec8ff','#d18bff','#ffd45e'][i<4?0:i<9?1:i<14?2:i<17?3:4]
 art.fillStyle='#060c20';art.fillRect(0,0,256,256)
 if(i===13||i===15)art.filter="brightness(1.3)"
 art.drawImage(im,x*u,rows[r],u,rows[r+1]-rows[r],10,10,236,236)
 art.filter="none";art.strokeStyle=tone;art.lineWidth=5;art.shadowColor=tone;art.shadowBlur=12
 art.beginPath();art.roundRect(5,5,246,246,24);art.stroke()
 for(let n of [128,256]){
 let small=ctx(n);small.drawImage(art.canvas,0,0,n,n)
 out[n+'/'+id+'.webp']=small.canvas.toDataURL('image/webp',n===128?.81:.78)
 }
 let dx=210*x+12,dy=218*y+6
 sheet.drawImage(await load(out['256/'+id+'.webp']),dx,dy,184,184)
 sheet.drawImage(mask.canvas,x*256,y*256,256,256,dx,dy+187,28,28);sheet.fillText(id,dx+36,dy+207)
 dx=i%2*400;dy=(i>>1)*80
 test.fillText(id,dx+8,dy+44)
 let decoded=await load(out['128/'+id+'.webp'])
 test.drawImage(mask.canvas,x*256,y*256,256,256,dx+137,dy+30,20,20)
 for(let [j,n] of [32,48,64].entries())test.drawImage(decoded,dx+178+j*72,dy+40-n/2,n,n)
}
out['item_icon_atlas_d.png']=mask.canvas.toDataURL();out['contact.png']=sheet.canvas.toDataURL();out['sizes.png']=test.canvas.toDataURL()
return {out,frames}
},{icons,src:['a','b'].map(n=>'data:image/png;base64,'+fs.readFileSync(n+'.png').toString('base64'))})
let total=0
for(let [file,url] of Object.entries(result.out)){
 const buf=Buffer.from(url.split(',')[1],'base64')
 fs.mkdirSync(require('path').dirname(file),{recursive:true})
 fs.writeFileSync(file,buf)
 if(file.endsWith('webp'))total+=buf.length
}
fs.writeFileSync('item_icon_atlas_d.json',JSON.stringify({frames:result.frames},null,2)+'\n')
console.log(total,fs.statSync('item_icon_atlas_d.png').size)
}finally{await b.close()}
})()

