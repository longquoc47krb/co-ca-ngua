const {chromium}=require('../../node_modules/.pnpm/playwright@1.66.0/node_modules/playwright'),fs=require('fs')
process.chdir(__dirname)
const out='candidate/bamboo/'
fs.mkdirSync(out,{recursive:true})
const save=(name,url)=>fs.writeFileSync(name,Buffer.from(url.split(',')[1],'base64'))
;(async()=>{
const b=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage()
p.on('pageerror',console.error)
let result=await p.evaluate(async url=>{
const src=new Image();src.src=url;await src.decode()
let c=document.createElement('canvas'),g=c.getContext('2d'),v=document.createElement('canvas')
v.width=640;v.height=400;let h=v.getContext('2d');h.fillStyle='#163f39';h.fillRect(0,0,640,400)
let res={},row=0
const sets={
icon:{
dice:'M7 3H17Q21 3 21 7V17Q21 21 17 21H7Q3 21 3 17V7Q3 3 7 3Z|7 7 12 12 17 17',
camera:'M3 9Q3 7 5 7H8L10 4H14L16 7H19Q21 7 21 9V18Q21 20 19 20H5Q3 20 3 18Z|12 13 4.6',
fast_forward:'M3 5L12 12L3 19ZM13 5L22 12L13 19Z',
sound_on:'M3 9H6L11 5V19L6 15H3Z;M15 9Q18 12 15 15M19 5Q25 12 19 19',
sound_off:'M3 9H6L11 5V19L6 15H3Z;M15 9L21 15M21 9L15 15',
chat:'M3 10Q3 4 12 4T21 11Q21 18 12 18H10L5 21L6 17Q3 15 3 10Z|7 11 12 11 17 11',
menu:';M4 5H20M4 12H20M4 19H20',
trophy:'M7 4H17V9Q17 15 12 15T7 9Z;M7 6H2Q2 12 8 12M17 6H22Q22 12 16 12M12 15V21M7 21H17',
bot:'M3 11Q3 7 7 7H17Q21 7 21 11V17Q21 20 18 20H6Q3 20 3 17Z;M12 7V3M10 3H14|8 13 16 13',
offline:';M3 3L21 21M3 9Q5 7 6 7M11 5Q17 5 21 9M6 13Q8 11 10 11M17 12L18 13M10 17Q12 15 14 17M12 21h.1',
copy:'M10 8H19Q21 8 21 10V19Q21 21 19 21H10Q8 21 8 19V10Q8 8 10 8Z;M3 15V5Q3 3 5 3H15',
close:';M5 5L19 19M19 5L5 19',check:';M3 12L9 18L21 5',
sleep:';M3 11H12L3 20H12M14 4H21L14 11H21'},
skill_icon:{
boost:'M14 3L6 14H12L10 21L20 9H14Z;M3 7H7M2 18H5',
shield:'M12 3Q16 6 20 6Q20 17 12 21Q4 17 4 6Q8 6 12 3Z!M8 12L11 15L16 10',
reroll:';M4 10A8 8 0 0 1 18 6L20 9M20 4V9H15M20 14A8 8 0 0 1 6 18L4 15M4 20V15H9',
push:'M3 12L11 5V10H17V14H11V19Z;M21 5V19'},
item_icon:{
amulet:'M6 7L12 3L18 7V17H6Z;M9 18V21M15 18V21|12 11 3',
grass:'M11 20Q10 12 3 8Q9 8 11 13Q10 7 15 3Q13 10 14 14Q17 9 22 9Q17 13 15 20Z',
firecracker:'M6 11L13 8L18 18L11 21Z;M10 9Q8 4 14 4M18 4L20 3M18 7L21 8!M9 14L14 12',
trap:'M3 19L5 9L8 16L12 4L16 16L19 9L21 19Z',
rope:';M12 15C1 15 3 3 12 3C21 3 23 15 12 15L5 21M12 15L19 21M9 10Q12 5 15 10',
horseshoe:'M4 4H9V13A3 3 0 0 0 15 13V4H20V13A8 8 0 0 1 4 13Z|6 8 18 8',
bell:'M4 17Q7 14 6 11Q6 5 12 5T18 11Q17 14 20 17Z;M12 3V5M10 21H14',
lucky_bag:'M9 8L6 3Q12 5 18 3L15 8C25 18 19 21 12 21S-1 18 9 8Z|12 14 3.2'},
emote:Object.fromEntries('laugh joy cool angry cry thumbs_up fire horse'.split(' ').map(k=>[k,'']))}
for(let [name,set] of Object.entries(sets)){
c.width=1024;c.height=name=='emote'?512:1024
let frames={},i=0
for(let [key,s] of Object.entries(set)){
let x=i%4*256,y=(i>>2)*256;frames[key]={x,y,w:256,h:256}
g.save();g.translate(x,y)
if(name=='emote'){
g.drawImage(src,i%4*src.width/4,(i>>2)*src.height/2,src.width/4,src.height/2,0,0,256,256)

}else{
g.scale(10,10);g.translate(.8,.8);g.lineJoin=g.lineCap='round';g.lineWidth=2.9;g.strokeStyle=g.fillStyle='white'
let [q,l]=s.split('!'),[r,o]=q.split('|'),[f,t]=r.split(';')
if(f){let z=new Path2D(f);g.fill(z);g.stroke(z)}
if(t)g.stroke(new Path2D(t))
g.globalCompositeOperation='destination-out'
if(l)g.stroke(new Path2D(l))
if(o){let a=o.split(' ').map(Number);for(let k=0;k<a.length-1;k+=2){g.beginPath();g.arc(a[k],a[k+1],a.length==3?a[2]:1.75,0,7);g.fill()}}
}
g.restore()
let u=i%8*80,w=row+Math.floor(i/8)*80
h.drawImage(c,x,y,256,256,u,w,56,56);h.drawImage(c,x,y,256,256,u+56,w+18,20,20)
i++
}
row+=Math.ceil(i/8)*80
res['ui.'+name+'_atlas']=[c.toDataURL(),{frames}]
}
return [res,v.toDataURL()]
},'data:image/png;base64,'+fs.readFileSync('candidate/bamboo/ui.emote_atlas.png').toString('base64'))
for(let [id,[url,j]] of Object.entries(result[0])){if(id!='ui.emote_atlas')save(out+id+'.png',url);fs.writeFileSync(out+id+'.json',JSON.stringify(j))}
save('bamboo_icons.png',result[1])
}finally{await b.close()}
})()
