const fs=require('fs'), {chromium}=require('../../../node_modules/.pnpm/playwright@1.66.0/node_modules/playwright')
process.chdir(__dirname)
;(async()=>{
const browser=await chromium.launch()
try{
const p=await browser.newPage()
const result=await p.evaluate(async urls=>{
function ctx(w,h=w){let c=document.createElement('canvas');c.width=w;c.height=h;let g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.lineJoin=g.lineCap='round';return g}
let [art,titles,bg]=await Promise.all(urls.map(async src=>{let i=new Image();i.src=src;await i.decode();return i}))
let files={},v=ctx(1200,1080),a=ctx(1536,896),frames={},icons=ctx(768,512),keys={}
function png(name,g){files[name+'.png']=g.canvas.toDataURL()}
function fit(g,img,x,y,w,h){let s=Math.min(w/img.width,h/img.height);g.drawImage(img,x+(w-img.width*s)/2,y+(h-img.height*s)/2,img.width*s,img.height*s)}
v.fillStyle='#123d36';v.fillRect(0,0,1200,1080)
v.drawImage(bg,16,16,240,426)
let wall=ctx(bg.width,bg.height);wall.drawImage(bg,0,0);files['sunrise.webp']=wall.canvas.toDataURL('image/webp',.92)
for(let [i,name] of 'create_room join_room dice bag crown trophy welcome champion leaves logo victory podium'.split(' ').entries()){
 let wide=i>=9,x=wide?0:(i%3)*418,y=wide?(i-9)*512:[0,418,803][Math.floor(i/3)],w=wide?1024:418,h=wide?512:[418,385,451][Math.floor(i/3)]
 let g=ctx(w,h);g.drawImage(wide?titles:art,-x,-y)
 let d=g.getImageData(0,0,w,h),l=w,t=h,r=0,b=0
 for(let j=3;j<d.data.length;j+=4){
 let col=(j>>2)%w,row=Math.floor(j/4/w)
 let alpha=d.data[j]=wide?(d.data[j]-12)*1.12:(d.data[j]-219)*9
 if(alpha>30){l=Math.min(l,col);r=Math.max(r,col);t=Math.min(t,row);b=Math.max(b,row)}
 }
 g.putImageData(d,0,0)
 let tile=ctx(r-l+13,b-t+13);tile.drawImage(g.canvas,6-l,6-t)
 png('art/'+name,tile)
 if(wide)fit(v,tile.canvas,274+(i-9)*305,14,294,164)
 else fit(v,tile.canvas,265+i%5*182,187+Math.floor(i/5)*133,177,130)
}
function box(g,x,y,w,h,r,cols){
 let c=g.createLinearGradient(0,y,0,y+h)
 cols.forEach((col,i)=>c.addColorStop(i/Math.max(1,cols.length-1),col))
 g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=c;g.fill()
}
const palettes={
 gold:['#64310b','#ce6903','#fff5a6','#ffe757','#ffbb14','#ffab03','#fa8f02'],
 cream:['#77451f','#dc9932','#ffffff','#fffdf0','#ffefc8','#ffe3ae','#f3c376'],
 jade:['#092b23','#b87a22','#ffef98','#19765c','#0a593e','#074734','#053623'],
 disabled:['#394944','#72857b','#d1dacf','#c6cdc4','#aab7aa','#9aaa9e','#8c9d91']}
function sprite(name,x,y,w,h,palette,r,pressed=false,panel=false){
 let g=ctx(w,h),[dark,side,edge,...face]=palettes[palette],off=pressed?9:0
 function rect(inset,top,bottom,colors){box(g,inset,top+off,w-2*inset,h-top-bottom-off,r-inset,colors)}
 rect(4,5,4,[dark]);rect(6,4,8,[edge,side,side]);rect(7,3,pressed?10:18,[edge,side,edge,side])
 rect(10,6,pressed?13:21,[edge,...face]);rect(13,9,pressed?16:24,panel?['#fffdf0','#fff3da','#ffe8bd']:face)
 rect(15,10,pressed?18:26,['#ffffff7a','#ffffff00','#ffffff00'])
 png('controls/'+name,g);a.drawImage(g.canvas,x,y);frames[name]={x,y,w,h}
}
for(let [i,c] of Object.keys(palettes).entries()){
 sprite(c,0,i*144,576,144,c,70)
 sprite(c+'_down',576,i*144,576,144,c,70,true)
 sprite(c+'_round',1152,i*144,144,144,c,72)
 sprite(c+'_square',1296,i*144,144,144,c,43)
}
sprite('panel',0,576,576,320,'cream',55,false,true)
sprite('card',576,576,288,320,'cream',50,false,true)
sprite('selected',864,576,288,320,'jade',50)
sprite('banner',1152,576,384,112,'jade',55)
for(let i=0;i<2;i++){
 let g=ctx(176,96);box(g,4,4,168,88,44,i?['#08591d','#5eea22']:['#6b7065','#b8bca9'])
 box(g,i?91:9,10,76,76,38,['#ffffff','#f0e5c4']);let name=i?'on':'off'
 png('controls/'+name,g);a.drawImage(g.canvas,1152+176*i,704);frames[name]={x:1152+176*i,y:704,w:176,h:96}
}
png('controls',a);files['controls.json']={frames}
v.drawImage(a.canvas,15,476,890,519)
const paths={
 back:'M20 12H4M11 5L4 12L11 19',next:'M9 5L16 12L9 19',down:'M5 9L12 16L19 9',plus:'M4 12H20M12 4V20',check:'M4 12L10 18L21 5',close:'M5 5L19 19M5 19L19 5',
 menu:'M4 5H20M4 12H20M4 19H20',copy:'M9 9H21V21H9ZM4 15V4H15',shirt:'M8 3Q12 9 16 3L22 7L19 12L17 10V21H7V10L5 12L2 7Z',edit:'M4 16L17 3L21 7L8 20L3 21ZM14 6L18 10',music:'M9 17V6L21 3V15M9 17a3 3 0 1 1 -6 0a3 3 0 1 1 6 0M21 15a3 3 0 1 1 -6 0a3 3 0 1 1 6 0',rules:'M12 6Q6 3 2 5V19Q6 17 12 20Q18 17 22 19V5Q17 3 12 6V20',
 history:'M3 11A9 9 0 1 1 5 18M2 5L3 11L8 9M12 7V12L16 15',profile:'M7 8a5 5 0 1 0 10 0a5 5 0 1 0 -10 0M3 21Q4 15 12 15T21 21',lock:'M5 10H19V21H5ZM8 10V7A4 4 0 0 1 16 7V10M12 15V17',settings:'M4 6H20M4 12H20M4 18H20M8 4V8M16 10V14M10 16V20',play:'M6 3L21 12L6 21Z',pause:'M8 4V20M16 4V20',
 flag:'M5 21V4Q9 2 13 5T21 5V15Q17 17 13 15T5 14',chat:'M3 5H21V17H11L5 21V17H3ZM8 11H16',info:'M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M12 11V16M12 7V7.2',exit:'M10 4H4V20H10M10 12H21M16 7L21 12L16 17',dice:'M4 4H20V20H4ZM8 8h.1M12 12h.1M16 16h.1',refresh:'M20 10A8 8 0 1 0 19 17M20 4V10H14'}
for(let [i,[name,d]] of Object.entries(paths).entries()){
 let x=i%6*128,y=(i>>0)-i%6;y=y/6*128;keys[name]={x,y,w:128,h:128}
 icons.save();icons.translate(x+7,y+7);icons.scale(4.75,4.75);icons.strokeStyle='#fff';icons.lineWidth=2.45;icons.stroke(new Path2D(d));icons.restore()
}
png('navigation',icons);files['navigation.json']={frames:keys}
v.drawImage(icons.canvas,915,490,273,182);v.drawImage(icons.canvas,915,750,144,96)
png('preview',v);return files
},['art_source','titles_source','sunrise'].map(n=>'data:image/png;base64,'+fs.readFileSync(n+'.png').toString('base64')))
for(let [n,d] of Object.entries(result))fs.writeFileSync(n,typeof d==='string'?Buffer.from(d.split(',')[1],'base64'):JSON.stringify(d,null,2))
}finally{await browser.close()}
})()
