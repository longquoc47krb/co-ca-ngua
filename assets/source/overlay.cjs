const {chromium}=require('../../node_modules/.pnpm/playwright@1.66.0/node_modules/playwright'),fs=require('fs')
process.chdir(__dirname)
const out='candidate/overlay/'
fs.mkdirSync(out,{recursive:true})
const save=(name,url)=>fs.writeFileSync(name,Buffer.from(url.split(',')[1],'base64'))
;(async()=>{
const b=await chromium.launch()
try{
const p=await b.newPage()
const paths=['overlay_master.png']
for(let [n,f] of [['courier_teal','teal'],['courier_yellow','yellow'],['base','horse']])for(let s of ['','_mask'])paths.push('../runtime/piece/horse_'+n+'/v1/'+f+s+'.png')
const res=await p.evaluate(async urls=>{
const imgs=await Promise.all(urls.map(async src=>{let i=new Image();i.src=src;await i.decode();return i}))
function canvas(w=512,h=w){let c=document.createElement('canvas');c.width=w;c.height=h;let g=c.getContext('2d',{willReadFrequently:true});g.lineCap=g.lineJoin='round';g.imageSmoothingQuality='high';return g}
const names='laugh joy cool angry cry thumbs_up fire horse'.split(' '),frames={},atlas=canvas(1024)
let g,ink='#301712',white='#fffdf6'
function shape(d,c,s,w=4){let p=new Path2D(d);if(c){g.fillStyle=c;g.fill(p)}if(s){g.strokeStyle=s;g.lineWidth=w;g.stroke(p)}}
function line(d,s=ink,w=6){shape(d,null,s,w)}
function oval(x,y,a,b,c){g.beginPath();g.ellipse(x,y,a,b,0,0,7);g.fillStyle=c;g.fill()}
function grad(y,h,...colors){let l=g.createLinearGradient(0,y,0,y+h);colors.forEach((c,i)=>l.addColorStop(i/(colors.length-1),c));return l}
function at(x,y,s,fn,rot=0){g.save();g.translate(x,y);g.rotate(rot);g.scale(s,s);fn();g.restore()}
function star(){shape('M0 -30Q4 -3 24 0Q4 4 0 30Q-4 5 -24 0Q-4 -3 0 -30Z','#fffca4','#ea8b06',5)}
function drop(){shape('M0 -30C-6 -15 -27 4 -15 17C-7 29 19 24 17 5Q16 -5 0 -30Z',grad(-25,46,'#dfffff','#42dafa','#1687fc'),'#145ca6',3);oval(-6,4,4,8,white)}
function flame(){shape('M-22 20Q-48 -9 -21 -41Q-24 -22 -13 -22C-22 -52 16 -56 5 -86Q37 -62 22 -22L32 -36Q53 7 20 25Z',grad(-70,80,'#ffb000','#ff4212','#c22e0e'),'#b5250b',3);shape('M-14 18Q-23 6 -9 -17L-6 -7Q9 -24 6 -42Q31 -6 13 19Z','#fff064')}
function publish(name,i){
 const x=i%4*256,y=(i>>2)*256
 frames[name]={x,y,w:256,h:256}
 atlas.drawImage(g.canvas,x,y,256,256)
}
for(let [i,name] of names.entries()){
 g=canvas()
 if(i===6){oval(267,160,139,99,'#ff6412');oval(268,164,128,86,'#ffc126');for(let [x,y,s,r] of [[163,197,1.6,-.53],[147,125,1.12,-.7],[205,91,1,-.5],[310,109,1.08,.5],[366,158,1,.47],[379,222,1.13,.47]])at(x,y,s,flame,r)}
 if(i===7){
 shape('M149 267Q52 227 25 332Q48 308 67 321Q37 326 30 352Q92 368 149 289Z',grad(247,110,'#502216','#aa5c33','#492014'),ink,6)
 for(let [x,y,r] of [[80,411,25],[55,400,14],[110,397,31],[141,414,22]]){oval(x,y,r+3,r*.78+3,'#987864');oval(x,y,r,r*.78,'#fff0d1')}
 for(let [x,y,w] of [[32,135,122],[15,179,115],[40,206,82],[16,250,103]])shape('M'+x+' '+y+'l'+w+' -11v17Z','#52bafa','#1966aa',3)
 }
 if(i>=6)publish(name+'_back',i+2)
 g=canvas()
 g.drawImage(imgs[0],-5,-3,522,522)
 let pix=g.getImageData(0,0,512,512)
 for(let j=3;j<pix.data.length;j+=4){
 let y=j>>11,x=(j>>2)%512,limit=x>315?224:221
 pix.data[j]=pix.data[j]<40?0:Math.min(255,pix.data[j]*1.055)*Math.max(0,Math.min(1,(limit-y-1)/6))
 }
 g.putImageData(pix,0,0)
 for(let far of [false,true]){
 if(i===2)continue
 g.save();g.translate(far?349:280,far?151:161);g.scale(far?-.38:1,far?.75:1)
 if(i===7){line('M-29 -17L18 1L-23 15',ink,10);line('M-26 -33L12 -19',ink,6)}else if(i===0||i===1||i===5){
 line('M-27 4Q-5 -27 21 2',ink,10);line('M-26 4l-10 -5',ink,5)
 line('M-19 -28Q-5 -39 9 -33','#65321e',5)
 }else{
 let mad=i===3||i===6||i===7
 oval(0,1,26,24,ink);oval(0,3,24,21,white)
 oval(5,3,19,21,grad(-12,39,ink,i===6?'#ff570c':'#88421c'))
 oval(6,0,15,16,'#200f12');oval(12,-7,6,6,white);oval(-3,7,3,3,white)
 if(mad){shape('M-31 -28L28 -28L27 -3L-28 -20Z','#f7dec1');line('M-32 -24Q0 -13 24 -4',ink,9)}
 else line('M-32 -21Q-12 -16 8 -35',ink,7)
 }
 g.restore()
 }
 if(i===0){for(let [x,y,r] of [[407,69,-.5],[430,96,0],[421,132,.65]])at(x,y,.85,()=>shape('M-21 -3L23 -13L23 11L-21 4Z','#ffde31','#c4670b',5),r)}
 if(i===1){at(229,172,1.05,drop,1.13);at(381,159,.9,drop,-1.05);at(406,197,.51,drop,-.67)}
 if(i===2){
 let lens=grad(129,58,'#141329','#373352','#080b1a')
 shape('M204 149L244 139L244 149L205 157Z',ink)
 shape('M235 137Q275 126 319 134L336 132L362 125Q377 124 374 141Q374 174 354 174Q340 174 335 147Q324 142 319 152Q313 193 273 190Q244 187 235 137Z',lens,'#130f11',7)
 shape('M250 142L269 138L253 163Z M259 170L281 137L291 137L266 177Z M343 138L358 132L346 154Z','#9895ad')
 at(384,116,.72,star)
 }
 if(i===3){
 at(408,70,1,()=>{for(let k=0;k<4;k++){line('M-4 -31Q-4 -7 -29 -6',white,16);line('M-4 -31Q-4 -7 -29 -6','#ef321c',10);g.rotate(Math.PI/2)}})
 }
 if(i===4){
 for(let [x,y,s] of [[277,180,.66],[350,169,.57]])at(x,y,s,()=>{shape('M-25 -6Q-10 -15 21 -4C21 20 7 24 12 56Q-13 69 -23 53Q-12 24 -25 -6Z',grad(-6,58,'#b2faff','#1595ef','#72efff'),'#1680ce',3);line('M-14 -4Q-6 11 -9 31',white,5)})
 at(231,202,.62,drop,.4)
 }
 if(i===3||i===4){
 let a=g.createRadialGradient(349,212,13,349,212,27);a.addColorStop(0,'#f6af7c');a.addColorStop(1,'#f6af7c00');g.fillStyle=a;g.fillRect(316,190,64,34)
 shape('M331 219Q346 191 365 215Q363 226 349 226Q338 226 331 219Z',grad(207,17,'#491510','#b3341b','#ed7551'),'#8b371f',2);oval(349,221,10,3,'#f8876e');g.clearRect(319,224,60,12)
 }
 if(i===5)at(413,224,.91,()=>{
 shape('M-40 68Q-60 64 -56 16Q-56 0 -38 -9Q-8 -27 -7 -61C-5 -83 22 -76 22 -48L18 -22Q64 -24 59 1L47 47Q43 69 10 70Z',grad(-60,135,white,'#ffebc8','#e79d60'),ink,6)
 for(let j=0;j<3;j++)at(40-j*4,j*22,1,()=>shape('M-20 -10Q-35 3 -15 13H8Q26 8 15 -10Z',grad(-10,24,white,'#eda165'),'#83451e',3))
 line('M-42 9Q-11 -17 8 1Q18 12 -3 17L-16 23','#9c5426',4)
 })
 if(i===6){at(96,202,.7,flame,-.4);at(412,88,.52,flame,.5)}
 if(i===7){line('M105 92L38 102M87 113L65 117',white,6);at(399,148,.68,drop,-.7)}
 publish(name,i)
}
const v=canvas(1536,768),small=canvas(768,384)
v.fillStyle='#26534b';v.fillRect(0,0,1536,768)
for(let [row,[x,y,s,color]] of [[0,0,1,'12cdba'],[25,9,.89,'ffce00'],[6,5,1.02,'e0453a']].entries()){
 g=canvas()
 function read(n){g.clearRect(0,0,512,512);g.drawImage(imgs[n],0,0);return g.getImageData(0,0,512,512)}
 let main=read(1+row*2),mask=read(2+row*2).data
 let rgb=color.match(/../g).map(a=>parseInt(a,16))
 for(let j=0;j<mask.length;j+=4)for(let k=0;k<3;k++)main.data[j+k]*=1+(rgb[k]/255-1)*mask[j+3]/255
 g.putImageData(main,0,0)
 for(let [i,name] of names.entries()){
 let c=canvas()
 function layer(f){if(f)c.drawImage(atlas.canvas,f.x,f.y,256,256,x,y,512*s,512*s)}
 layer(frames[name+'_back']);c.drawImage(g.canvas,0,0);layer(frames[name])
 v.drawImage(c.canvas,i*192,row*256,192,192)
 v.drawImage(c.canvas,i*192+32,row*256+192,64,64)
 v.save();v.translate(i*192+160,row*256+192);v.scale(-1,1);v.drawImage(c.canvas,0,0,64,64);v.restore()
 }
}
small.drawImage(v.canvas,0,0,768,384)
return [atlas.canvas.toDataURL(),{frames},v.canvas.toDataURL(),small.canvas.toDataURL()]
},paths.map(f=>'data:image/png;base64,'+fs.readFileSync(f).toString('base64')))
save(out+'overlay.png',res[0]);fs.writeFileSync(out+'overlay.json',JSON.stringify(res[1],null,2))
save('overlay_preview.png',res[2]);save(out+'small.png',res[3])
}finally{await b.close()}
})()
