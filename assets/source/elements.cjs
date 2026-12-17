const {chromium}=require('../../node_modules/.pnpm/playwright@1.66.0/node_modules/playwright'),fs=require('fs')
process.chdir(__dirname)
const out='candidate/elements/'
fs.mkdirSync(out,{recursive:true})
const save=(name,url)=>fs.writeFileSync(name,Buffer.from(url.split(',')[1],'base64'))
;(async()=>{
const b=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage()
p.on('pageerror',console.error)
const inputs=['pair','six'].map(n=>'data:image/png;base64,'+fs.readFileSync('elements_'+n+'.png').toString('base64'))
const [files,preview,frames]=await p.evaluate(async urls=>{
function canvas(w,h=w){
 let c=document.createElement('canvas');c.width=w;c.height=h;let g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';return g
}
async function decode(src){const im=new Image();im.src=src;await im.decode();return im}
let imgs=await Promise.all(urls.map(decode)),files={},frames={}
for(let [n,id] of [1,5,2,3,4,6,7,8].entries()){
 let pair=n<2,im=imgs[+!pair],size=im.height/(pair?1:2),k=pair?n:n-2
 let src=canvas(size),dest=canvas(256)
 src.drawImage(im,-(k%3)*size,-Math.floor(k/3)*size)
 let a=src.getImageData(0,0,size,size)
 for(let j=3;j<a.data.length;j+=4)a.data[j]=(a.data[j]-28)*255/210
 src.putImageData(a,0,0)
 dest.drawImage(src.canvas,5,5,246,246)
 let url
 for(let q of [.97,.94,.91,.88,.85]){
  url=dest.canvas.toDataURL('image/webp',q)
  if(url.length<53500)break
 }
 files['c0'+id+'.webp']=url
}
const icons={
 boost:['','M4 8H12C17 8 16 1 11 4M2 13H18C23 13 22 6 19 7M6 18H13Q17 18 15 21'],
 shield:['M12 2L21 6L20 14L16 19L12 22L8 19L4 14L3 6Z','','M12 7L16 11L12 16L8 11Z'],
 reroll:['','M4 10A8 8 0 0 1 18 6L20 9M20 4V9H15M20 14A8 8 0 0 1 6 18L4 15M4 20V15H9'],
 push:['M13 2H20L14 10H21L8 23L11 14H4Z','M3 5H7M2 9H5'],
 roots:['M12 11Q11 2 3 3Q3 11 12 11M12 10Q13 1 21 3Q20 11 12 10','M12 10V21M12 13L6 15L3 20M12 13L18 15L21 20'],
 freeze:['','M12 2V22M9 4L12 7L15 4M9 20L12 17L15 20M3 7L21 17M3 17L21 7M4 11L7 9L7 5M17 19V15L21 13M3 13L7 15V19M17 5V9L21 11'],
 wave:['M2 17C8 16 6 5 14 4Q21 3 22 11Q15 6 14 13Q14 17 22 17Q17 23 12 19Q6 23 2 17Z'],
 mirage:['M11 1Q19 6 17 12L20 9C24 17 18 22 12 22S1 17 5 9L8 12Q13 7 11 1Z','','M12 12Q19 19 12 20Q6 19 12 12Z']
}
let atlas=canvas(1024,512),v=canvas(960,600)
let palette=['7fd6c2','a89279','cfd8ea','b58cf0','6fbf5a','6fc4f2','3b7fd0','f0663a']
for(let [i,[name,[fill,line,hole]]] of Object.entries(icons).entries()){
 let x=i%4*256,y=(i>>2)*256
 frames[name]={x,y,w:256,h:256}
 let g=atlas;g.save();g.translate(x+8,y+8);g.scale(10,10)
 g.lineJoin=g.lineCap='round';g.lineWidth=name==='freeze'?2.25:2.85;g.fillStyle=g.strokeStyle='#fff'
 if(fill)g.fill(new Path2D(fill))
 if(line)g.stroke(new Path2D(line))
 if(hole){g.globalCompositeOperation='destination-out';g.fill(new Path2D(hole))}
 g.restore()
 let a=i%4*240,b=(i>>2)*300,im=await decode(files['c0'+(i+1)+'.webp'])
 v.fillStyle='#173936';v.fillRect(a,b,240,300)
 v.fillStyle='#'+palette[i];v.fillRect(a+16,b+12,208,4)
 v.drawImage(im,a+12,b+18,216,216)
 v.save();v.beginPath();v.arc(a+43,b+260,18,0,7);v.clip();v.fillRect(a+25,b+242,36,36);v.drawImage(im,a+25,b+242,36,36);v.restore()
 v.drawImage(atlas.canvas,x,y,256,256,a+82,b+250,20,20)
 v.drawImage(atlas.canvas,x,y,256,256,a+120,b+239,42,42)
 v.font='bold 16px Arial';v.fillText('C0'+(i+1),a+180,b+266)
}
files['skill_icon_atlas.png']=atlas.canvas.toDataURL()
return [files,v.canvas.toDataURL(),frames]
},inputs)
for(const [name,url] of Object.entries(files))save(out+name,url)
save('elements_preview.png',preview)
fs.writeFileSync(out+'skill_icon_atlas.json',JSON.stringify({frames},null,2))
}finally{await b.close()}
})()
