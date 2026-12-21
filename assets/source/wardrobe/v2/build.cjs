const fs=require('fs'),{chromium}=require('../../../../node_modules/.pnpm/playwright@1.66.0/node_modules/playwright')
process.chdir(__dirname)
const rt='../../../runtime/piece/'
const old=['body','outfit_scarf','outfit_racer','outfit_armor','head_flow','head_braid','head_spiky']
const paths=['silk.png',...['green','yellow','teal','orange'].map(n=>rt+'horse_courier_'+n+'/v1/'+n+'.png'),...old.flatMap(n=>['','_mask'].map(s=>rt+'wardrobe_'+n+'/v1/'+n+s+'.png'))]
;(async()=>{
const b=await chromium.launch()
try{
let p=await b.newPage()
let out=await p.evaluate(async({urls,old,colors})=>{
let [silk,...src]=await Promise.all(urls.map(async u=>{let a=new Image();a.src=u;await a.decode();return a}))
function ctx(w=512,h=w){
 let a=document.createElement('canvas');a.width=w;a.height=h
 let c=a.getContext('2d',{willReadFrequently:true});c.imageSmoothingQuality='high';c.lineCap='round';c.lineJoin='round';return c
}
let out={},layers={},masks={}
function draw(c,d,color,line=0){
 let path=new Path2D(d)
 if(line){c.strokeStyle=color;c.lineWidth=line;c.stroke(path)}
 else{c.fillStyle=color;c.fill(path)}
}
function grad(c,x,y,u,v,...cols){let g=c.createLinearGradient(x,y,u,v);cols.forEach((a,i)=>g.addColorStop(i/(cols.length-1),a));return g}
function save(n,c,m){
 layers[n]=c;masks[n]=m;out[n+'.png']=c.canvas.toDataURL();out[n+'_mask.png']=m.canvas.toDataURL()
}
function mask(n,c,test){
 let m=ctx(),a=c.getImageData(0,0,512,512),d=a.data,t=m.createImageData(512,512)
 for(let i=0;i<d.length;i+=4){
 if(d[i+3]<9){d[i+3]=0;continue}
 let v=test(i/4%512,i>>11,d[i],d[i+1],d[i+2],i)
 if(v>=0){d[i]=d[i+1]=d[i+2]=v;t.data.fill(255,i,i+4)}
 }
 c.putImageData(a,0,0);m.putImageData(t,0,0);save(n,c,m)
}
old.forEach((n,i)=>{
 let c=ctx(),m=ctx();c.drawImage(src[4+i*2],0,0);m.drawImage(src[5+i*2],0,0)
 layers[n]=c;masks[n]=m
 if(i<4)return
 function patch(d,g,tint=true){
  for(let a of [c,m]){
   if(!g||a===m&&!tint){a.save();a.globalCompositeOperation='destination-out';draw(a,d,'black');a.restore()}
   else draw(a,d,a===m?'white':g)
  }
 }
 const shadow=grad(c,175,158,212,165,'#383838','#616161','#3f3f3f','#292929')
 if(i===4){
 patch('M182 166Q177 226 173 252Q189 298 146 341L213 343V168Z')
 patch('M187 154Q174 216 167 240Q158 265 176 291Q188 264 184 231Q184 191 203 164L191 145Z',shadow)
 patch('M161 260Q190 315 132 333Q176 348 181 290Z',grad(c,150,321,182,331,'#575757','#363636','#696969'))
 }else if(i===5){
 patch('M145 40H193L191 81L170 93H145Z')
 patch('M174 50H196L192 81H174Z')
 patch('M172 116Q172 86 194 80Q190 106 202 126L190 157L172 129Z',shadow)
 patch('M175 364L211 329V403H167Q181 381 175 364Z')
 patch('M315 318L339 345L340 382L311 391Z')
 patch('M327 368L336 370L350 389H325Z')
 }else{
 patch('M194 135Q205 167 197 206L181 233Q211 241 215 189L230 153L213 126Z',shadow)
 patch('M166 239H209V253H166Z')
 patch('M199 205L187 237Q201 236 206 213Z','#525252')
 patch('M205 223Q211 155 213 134Q239 137 248 110Q284 85 319 113L337 112Q352 124 356 141L338 166L309 146L282 144L244 173Q219 155 211 208Z',grad(c,237,166,321,107,'#cccccc','#eeeeee','#f5f5f5','#dfdfdf'))
 patch('M300 106C316 108 318 101 326 116C332 132 346 140 342 162C332 143 320 137 314 129Q303 117 300 106Z','#fff',false)
 for(let a of [c,m]){
 a.save();a.clip(new Path2D('M267 138Q278 117 302 125L304 137Q286 132 267 141Z'));a.drawImage((a===m?masks:layers).head_flow.canvas,0,0);a.restore()
 }
 }
 if(i===6){
 patch('M182 201Q211 179 214 132Q227 211 190 239Q200 220 182 201Z',grad(c,185,202,213,213,'#989898','#4d4d4d','#282828'))
 patch('M179 237H206V247H179Z')
}
for(let [a,col] of [[c,'#eee'],[m,'white']]){
 a.save();a.globalCompositeOperation='destination-over'
 a.filter='blur(5px)'
 draw(a,'M181 138Q178 176 188 204L225 187L248 153Z',a===m?'white':'#c2c2c2')
 a.restore()
}
let pixels=c.getImageData(0,0,512,512),maskdata=m.getImageData(0,0,512,512)
 for(let k=0;k<pixels.data.length;k+=4){
 let x=k/4%512,y=k>>11
 if(x<248&&y>138&&y<237&&pixels.data[k+3]||i===6&&x>230&&y<82&&pixels.data[k+3]){
 maskdata.data.fill(255,k,k+4);pixels.data[k]=pixels.data[k+2]=pixels.data[k+1]
 }
 }
 c.putImageData(pixels,0,0);m.putImageData(maskdata,0,0)
 save(n,c,m)
})
let c=ctx()
c.save();c.transform(1,0,-.29,1,36,0);c.drawImage(silk,0,150,900,600,47,-7,426,142);c.restore()
mask('outfit_baba_front',c,(x,y,r,g,b)=>y>92?-1:(r+g+b)/3)
c=ctx()
c.save();c.clip(new Path2D('M180 220Q175 290 146 373Q149 397 256 397Q351 397 365 376Q338 315 319 220Z'))
c.drawImage(silk,965,97,730,730,125,221,265,179);c.restore()
c.save();c.globalCompositeOperation='destination-over'
draw(c,'M226 225Q187 235 185 255Q193 303 152 366Q224 403 361 373Q347 310 312 243Z',grad(c,165,271,344,290,'#888','#ddd','#fff','#ccc','#888'));c.restore()
mask('outfit_baba',c,(x,y,r,g,b)=>r-b>40?-1:(r+g+b)/3)
const paths=[
'M183 222Q189 243 250 250Q274 250 274 268H283Q284 247 306 248L301 227L343 240L425 366L379 372Q358 400 258 400Q145 397 129 371L100 355L157 268L178 265Z',
'M192 214Q215 233 258 234L272 249L294 232L293 210L320 215L412 365L347 395Q272 414 152 394L90 353L160 279L162 244Z',
'M182 225Q182 247 262 251L280 270L303 248L299 227L339 238L407 356L375 374Q251 427 134 374L115 350L178 269Z',
'M181 218Q190 237 256 243L278 259L302 242L299 220L343 230L406 356L375 375Q267 426 134 375L111 350L178 265Z']
;['stripe','hood','chevron','pocket'].forEach((name,i)=>{
 let a=ctx();a.save();a.translate(0,i===1?47:39);a.scale(1,i===1?.86:.89);a.clip(new Path2D(paths[i]));a.drawImage(src[i],0,0);a.restore()
a.save();a.globalCompositeOperation='destination-out'
draw(a,['M120 360Q147 302 181 279V250H85V360Z','M100 353Q146 300 165 283V254H88Z','M121 373Q150 308 181 281V248H90Z','M112 368Q142 315 179 278V255H99Z'][i],'black')
draw(a,i===1?'M295 226L326 241H380V200H295Z':'M300 234L332 255H380V211H300Z','black')
a.restore()
 mask('outfit_courier_'+name,a,(x,y,r,g,b)=>{
 let v=(r+g+b)/3
 if(r-b>45&&g>b+12&&x>260&&x<355)return -1
 if(i===0&&y<277&&g>r+12)return 100+g*.74
 if(i===0&&y>287&&((x>143&&x<150)||(x>157&&x<164)||(x>351&&x<358)||(x>365&&x<372)))return -1
 if(i===1&&b>r+30)return -1
 if(i===1&&y>307&&y<318&&x>179&&x<350)return -1
 if(i===2){
 if(g>r+25)return Math.min(210,g+45)
 let band=x<286?309+(x-164)*.36:352-(x-286)*.78
 if(y>band&&y<band+19&&x>161&&x<362)return -1
 }
 if(i===3&&y>315&&y<338&&x>176&&x<365)return -1
 return v
 })
})
let main=ctx(2048,1536),mm=ctx(2048,1536),frames={}
mm.fillStyle='black';mm.fillRect(0,0,2048,1536)
const ink='#351724',gold='#ffb71d'
function dot(c,x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
const names=['laugh','joy','cool','angry','cry','thumbs_up','fire','horse','fire_back','horse_back']
names.forEach((n,i)=>{
 let c=ctx(),m=ctx(),x=i%4*512,y=(i>>2)*512
 frames[n]={x,y,w:512,h:512}
 if(i<8){
 let g=grad(c,260,184,320,149,'#d3d3d3','#e4e4e4','#f2f2f2')
 let cover='M253 150Q280 132 314 145Q334 205 264 194Z M266 141Q277 117 301 124L307 138Z M355 143L362 141L372 176L356 170Z'
 c.filter='blur(4px)';draw(c,cover,g);c.filter='none'
 draw(c,'M259 150Q286 137 309 149Q321 163 314 191Q285 197 269 189Z M267 141Q279 119 301 124L305 138Z M357 143L362 144L370 175L358 168Z',g)
 c.save();c.globalCompositeOperation='destination-out';draw(c,'M235 118H262L252 151L236 160ZM304 113L355 114L353 143L314 136Z','black');c.restore();m.drawImage(c.canvas,0,0);m.globalCompositeOperation='source-in';m.fillStyle='white';m.fillRect(0,0,512,512)
 let a=ctx()
 if(i===2){
 draw(a,'M252 152Q283 146 315 153L353 150L371 145L376 166Q368 190 354 158Q331 153 316 164Q294 217 262 164Z','#111b35')
 draw(a,'M274 158L286 154L271 170Z M281 175L300 155L307 156Z M359 155L366 151L361 162Z','#75eaff')
 }else{
 draw(a,i===3||i===6?'M272 128L303 140':'M273 136Q284 122 298 131',ink,5)
 if([0,1,4,5].includes(i)){
 draw(a,['M273 156L303 169L272 179','M272 175Q288 144 305 174','','','M270 165Q284 181 304 159','M271 168Q283 154 305 170'][i],ink,7)
 draw(a,'M359 161Q362 148 366 162',ink,4)
 }else{
 dot(a,291,168,20,ink);dot(a,362,159,6,ink)
 dot(a,291,168,15,i===6?'#ff6821':'#884731');dot(a,293,169,10,ink);dot(a,298,160,5,'white')
 if(i===7)draw(a,'M292 150L296 163L309 167L296 172L292 185L287 173L274 167L287 163Z','#fff499')
 }
 if(i===4||i===0){
 draw(a,'M273 171Q244 213 268 218Q286 218 273 171M363 164Q351 193 365 192Q375 189 363 164','#53caff')
 dot(a,263,205,4,'white')
 }
 }
 a.filter='blur(2px)';draw(a,'M339 210Q348 196 382 211L377 231L361 244L344 237Z',grad(a,342,210,371,243,'#f9ad79','#fcbd8e'))
 a.filter='none';draw(a,i===4||i===3?'M345 230Q356 208 373 228':i===2?'M343 218Q358 234 376 216':'M342 210Q360 221 379 215Q361 255 342 210',ink,i===4||i===3||i===2?5:0)
 if(![2,3,4].includes(i))draw(a,'M351 228Q357 220 369 229Q360 239 351 228','#ff7682')
 if(i===5){let path='M389 236Q411 222 414 196C416 179 438 190 429 217L453 217Q470 221 458 245L450 268Q435 280 389 267Z';draw(a,path,'#863920',7);draw(a,path,grad(a,422,200,438,273,'#fff899',gold,'#dc6720'));draw(a,'M388 235V267','#fff2c8',12)}
 if(i===6)draw(a,'M395 156Q378 127 406 99L407 128L420 117Q433 149 395 156','#ff7017')
 if(i===7)draw(a,'M410 185L416 203L434 209L416 214L410 233L404 215L385 209L403 203Z',gold)
 let mask=m.getImageData(0,0,512,512),inkData=a.getImageData(0,0,512,512).data
 for(let j=0;j<mask.data.length;j+=4)if(mask.data[j+3]){
 mask.data[j+3]=255;mask.data.fill(inkData[j+3]>0?0:255,j,j+3)
 }
 m.putImageData(mask,0,0);c.drawImage(a.canvas,0,0)
 }else if(i===8){
 for(let j=0;j<9;j++){c.save();c.translate(253,266);c.rotate(-1.9+j*.46);c.translate(0,-158);draw(c,'M-45 28Q-89 -18 0 -91Q-7 -43 25 -44L36 -66Q91 33 0 73Z',grad(c,0,-91,0,50,'#ff4823','#ff9311','#fffe64'));c.restore()}
 }else{
 c.beginPath();c.arc(252,218,176,0,7);c.strokeStyle=gold;c.lineWidth=10;c.stroke()
 for(let j=0;j<12;j++)dot(c,252+198*Math.cos(j*.524),218+198*Math.sin(j*.524),8,'#ffe680')
 }
 main.drawImage(c.canvas,x,y);mm.drawImage(m.canvas,x,y)
})
save('emote',main,mm)
out['emote.json']=JSON.stringify({frames},null,2)
function tint(n,col,k){
 let a=ctx(),x=k==null?0:k%4*512,y=k==null?0:(k>>2)*512,d=layers[n].getImageData(x,y,512,512),m=masks[n].getImageData(x,y,512,512).data
 let rgb=col.slice(1).match(/../g).map(x=>parseInt(x,16))
 for(let j=0;j<m.length;j+=4)if(m[j])for(let z=0;z<3;z++)d.data[j+z]*=1-(1-rgb[z]/255)*m[j]/255*m[j+3]/255
 a.putImageData(d,0,0);return a.canvas
}
const heads=['flow','braid','spiky'],coats=['','scarf','racer','baba','armor','courier_stripe','courier_hood','courier_chevron','courier_pocket']
for(let em of [false,true]){
 let q=ctx((em?8:9)*512,1536)
 q.fillStyle='#122833';q.fillRect(0,0,q.canvas.width,1536)
 heads.forEach((head,j)=>(em?names.slice(0,8):coats).forEach((o,k)=>{
 let col=['#f3e6cf','#3a3634','#b4562e','#8a5a36','#9aa0a6','#e0b25a'][em?(j+k)%2:(j*3+k)%6],cloth=colors[(j*3+k)%10]
 function add(n,color=col,f){q.drawImage(tint(n,color,f),k*512,j*512)}
 if(em&&k>=6)add('emote',col,k+2)
 add('body')
 if(!em&&o)add('outfit_'+o,cloth)
 add('head_'+head)
 if(o==='baba')add('outfit_baba_front',cloth)
 if(em)add('emote',col,k)
 }))
 for(let j=0;j<3;j++){
 let row=ctx(em?2048:2700,em?162:260)
 for(let k=0;k<(em?8:9);k++)row.drawImage(q.canvas,k*512+(em?240:96),j*512+(em?110:145),em?256:300,em?162:260,k*(em?256:300),0,em?256:300,em?162:260)
 out['check'+em+j+'.png']=row.canvas.toDataURL()
}
let name=em?'expressions':'wardrobe'
 out[name+'.png']=q.canvas.toDataURL()
 let sm=ctx(q.canvas.width/4,384);sm.drawImage(q.canvas,0,0,sm.canvas.width,384);out[name+'_small.png']=sm.canvas.toDataURL()
 for(let j=0;j<3;j++){let a=ctx(512);a.drawImage(q.canvas,-512*(em?j+1:3),-512*j);out[name+j+'.png']=a.canvas.toDataURL()}
}
return out
},{urls:paths.map(n=>'data:image/png;base64,'+fs.readFileSync(n).toString('base64')),old,colors:require('../../../../packages/content/packs/theme.san-dinh.json').outfits.map(o=>o.color)})
for(let [n,u] of Object.entries(out))fs.writeFileSync(n,n.endsWith('json')?u:Buffer.from(u.split(',')[1],'base64'))
}finally{await b.close()}
})()
