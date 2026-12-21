const fs=require('fs'),{chromium}=require('../../../node_modules/.pnpm/playwright@1.66.0/node_modules/playwright')
process.chdir(__dirname)
;(async()=>{
const b=await chromium.launch()
try{
const p=await b.newPage()
let out=await p.evaluate(async ({urls,colors})=>{
let [s,i,h]=await Promise.all(urls.map(async u=>{let a=new Image();a.src=u;await a.decode();return a}))
function ctx(w=512,l=w){
 let a=document.createElement('canvas');a.width=w;a.height=l
 let c=a.getContext('2d',{willReadFrequently:true});c.imageSmoothingQuality='high';return c
}
let layers={},out={}
function clip(c,path,x=0,y=0,k=1,img=s,ky=k){
 c.save();c.translate(x,y);c.scale(k,ky);c.clip(new Path2D(path));c.drawImage(img,0,0);c.restore()
}
function layer(n){return layers[n]=ctx()}
let c=layer('body')
clip(c,'M230 176L346 184L381 270Q387 297 413 344L477 430L512 614H125L134 465L168 442L202 410Q237 353 236 311Q225 230 230 176',18,23,.76)
c.save()
c.globalCompositeOperation='destination-over'
let neck=c.createLinearGradient(180,0,315,0)
neck.addColorStop(0,'#958879');neck.addColorStop(.35,'#eee1cc');neck.addColorStop(1,'#aa9079')
c.fillStyle=neck;c.fill(new Path2D('M183 150L284 171L313 262L213 284L183 241Z'));c.restore()
const face='M188 20H410V268L324 241L308 239Q210 249 224 171L188 162Z'
c=layer('head_flow')
clip(c,'M80 15H415V257L326 240L309 239Q212 250 224 174L196 164Q181 189 181 239Q169 244 183 278L171 312L153 340L80 352Z',0,0,1,h)
c.save();c.globalCompositeOperation='destination-over'
c.clip(new Path2D("M133 156L204 170L195 280Q188 319 154 339L133 329Z"));c.drawImage(c.canvas,138,164,32,164,151,164,55,164);c.restore()
c=layer('head_braid')
clip(c,'M755 60L870 46L892 175L875 191Q887 231 872 289L875 313L867 375L870 433L847 437Q839 460 827 483L754 482Z',-442,21,.746, s,.77)
clip(c,'M980 225L1050 255L1084 308L1114 443L1103 480L1048 478L1047 434L1021 434L1018 379L996 327L984 272Z',-442,21,.746,s,.77)
clip(c,face,0,0,1,h)
c=layer('head_spiky')
clip(c,'M154 626H503V904L389 907Q263 920 269 797L259 778Q235 825 245 914L161 914Z',17,-448,.76,s,.75)
const features='M252 139L310 119L348 148L372 142L404 195L405 266L324 241L308 239Q210 249 224 171Z'
clip(c,features,0,0,1,h)
c.fillStyle='#fff';c.fill(new Path2D('M306 112Q325 118 343 141L344 161L327 142Z'))
c=layer('outfit_scarf')
clip(c,'M177 243L182 240Q187 267 254 277L319 289Q323 272 312 253Q340 261 339 283Q360 303 341 316L374 345L328 384L306 340L300 392L232 373L269 323Q203 353 173 314L171 296L183 276Z',0,0,1,h)
c=layer('outfit_armor')
clip(c,'M218 920L245 913L246 929Q271 939 350 951L359 984L366 951L389 940L385 915L423 925L508 1071L464 1101Q350 1154 168 1103L128 1095Z',17,-434,.76,s,.75)
c=layer('outfit_racer')
clip(c,'M851 944L861 940Q867 962 934 968L966 984L986 982L1013 968L1029 953L1035 992Q1101 1036 1077 1100Q939 1150 801 1097Q793 1039 855 990Z',-472,-456,.777,s,.767)
c=layer('outfit_baba')
clip(c,'M867 283Q879 305 943 314L956 334L967 313L988 295L994 303L998 341L1018 374L1048 440L1058 473Q970 502 830 474L861 405L869 360Z',-548,17,.848,s,.8)
// Extend silk under the removable plaits.
for(let y=258;y<394;y++){
 let l=Math.round(178-Math.max(0,y-300)*.34),r=Math.round(321+Math.max(0,y-268)*.42)
 let u=Math.round(199-Math.max(0,y-312)*.17),v=Math.round(289+Math.max(0,y-275)*.15)
 c.clearRect(0,y,u,1);c.clearRect(v,y,512-v,1)
 c.drawImage(c.canvas,u,y,5,1,l,y,u-l,1)
 c.drawImage(c.canvas,v-5,y,5,1,v,y,r-v,1)
}
c=layer('outfit_baba_front')
c.translate(6,3);c.rotate(-.08);clip(c,'M706 855L831 620L950 625L1040 669L1090 683L1160 693L1150 760L1119 786L1100 732L1076 703L1067 693Q877 683 727 858Z',-474,-448,.77,s,.75)
c.resetTransform()
let atlas=ctx(512,128)
for(let k=0;k<4;k++)atlas.drawImage(i,k%2*i.width/2,k>1?i.height/2:0,i.width/2,i.height/2,128*k+4,4,120,120)
out['tabs.webp']=atlas.canvas.toDataURL('image/webp',.94)
let masks={}
for(let [n,c] of Object.entries(layers)){
 let a=c.getImageData(0,0,512,512),m=ctx(),mdata=m.createImageData(512,512),d=a.data
 for(let j=0;j<d.length;j+=4){
  let x=j/4%512,y=j>>11,r=d[j],g=d[j+1],b=d[j+2]
  if(d[j+3]<16){d[j+3]=0;continue}
  let tint=true,v=(r+g+b)/3
  if(n==='body')tint=y<357||r-b<68
  else if(n.startsWith('head')){
   let face=x>194&&(y<229||x>319)
   if(face&&((((x-361)/41)**2+((y-214)/36)**2<1&&r-b>35)||(x>259&&y>=145&&y<193&&x<315&&(((x-291)/22)**2+((y-172)/24)**2<1||r<132))||(x>354&&y>130&&y<179)||(y<141&&y>121&&x>267&&x<304&&r<151)||(y<124&&r-g>54&&g>88)))tint=false
   if(n==='head_braid'&&y>291&&g-b>58)tint=false
   if(n==='head_spiky'&&x>=306&&x<=344&&y<=161&&r>249&&b>248)tint=false
   if(v<152&&tint)v=35+v*1.08
   if(n==='head_braid'&&y>188&&y<225&&x>242&&x<300){
    let a=.65*Math.exp(-((x-271)**2/274+(y-205)**2/93))
    d[j]=v+a*(255-v);d[j+1]=v*(1-a*.57);d[j+2]=v*(1-a*.52)
    mdata.data.fill(255,j,j+4);mdata.data[j+3]=255*(1-a);continue
   }
  }else{
   tint=r-b<38
   if(n==='outfit_baba_front'){tint=true;v*=1.14}
   if(n==='outfit_racer'&&v>218)tint=false
  }
  if(tint){
   d[j]=d[j+1]=d[j+2]=v
   mdata.data.fill(255,j,j+4)
  }
 }
 c.putImageData(a,0,0);m.putImageData(mdata,0,0);masks[n]=mdata.data
 out[n+'.png']=c.canvas.toDataURL();out[n+'_mask.png']=m.canvas.toDataURL()
}
let q=ctx(900,600);q.fillStyle='#336053';q.fillRect(0,0,900,600)
function draw(n,col,x,y){
 let a=layers[n].getImageData(0,0,512,512),m=masks[n],u=ctx()
 for(let j=0;j<m.length;j+=4)if(m[j])for(let z=0;z<3;z++)a.data[j+z]*=parseInt(col.slice(1+2*z,3+2*z),16)/255
 u.putImageData(a,0,0);q.drawImage(u.canvas,x,y,180,180)
}
;['flow','braid','spiky'].forEach((h,j)=>['','scarf','racer','baba','armor'].forEach((o,k)=>{
 let x=180*k,y=180*j,col=['#f3e6cf','#8a5a36','#b4562e','#3a3634','#9aa0a6','#e0b25a'][(5*j+k)%6],cloth=colors[(4*j+k)%10]
 draw('body',col,x,y)
 if(o)draw('outfit_'+o,cloth,x,y)
 draw('head_'+h,col,x,y)
 if(o==='baba')draw('outfit_baba_front',cloth,x,y)
}))
q.drawImage(atlas.canvas,386,550,128,32)
out['preview.png']=q.canvas.toDataURL()
let small=ctx(320,192)
small.drawImage(q.canvas,0,0,900,540,0,0,320,192)
out['small.png']=small.canvas.toDataURL()
return out
},{urls:['sheet.png','icons.png','../../runtime/piece/horse_base/v1/horse.png'].map(n=>'data:image/png;base64,'+fs.readFileSync(n).toString('base64')),colors:require('../../../packages/content/packs/theme.san-dinh.json').outfits.map(o=>o.color)})
for(let [n,u] of Object.entries(out))fs.writeFileSync(n,Buffer.from(u.split(',')[1],'base64'))
}finally{await b.close()}
})()
