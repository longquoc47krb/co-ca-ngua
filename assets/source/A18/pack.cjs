const fs=require('fs'),{chromium}=require('../../../node_modules/.pnpm/playwright@1.66.0/node_modules/playwright')
process.chdir(__dirname)
const runtime='../../runtime/ui/',root=runtime+'item_art/v1/', data=p=>'data:image/png;base64,'+fs.readFileSync(p+'.png').toString('base64')
const ids='tui_than_tai phu_thuc_ngua phu_khien_men phu_gieo_lai phu_hat_lui phu_re_cuon phu_dong_bang phu_song_nguoc phu_ao_lua giay_than_toc day_troi_chan gong_nang khoa_mieng ao_giap_vang bua_thanh_tay bua_pha_khien khien_day song_than binh_nang_luong active pickup'.split(' ')
const old=['item_icon_atlas','item_icon_atlas_b','item_icon_atlas_c'].map(n=>{
 const dir=runtime+n+'/v1'
 if(!fs.existsSync('backup/'+n))fs.cpSync(dir,'backup/'+n,{recursive:true})
 return [data(dir+'/'+n),JSON.parse(fs.readFileSync(dir+'/'+n+'.json')).frames]
})
;(async()=>{
const browser=await chromium.launch()
try{
const page=await browser.newPage()
await page.exposeFunction('save',(file,url)=>{
 fs.mkdirSync(require('path').dirname(file),{recursive:true})
 fs.writeFileSync(file,Buffer.from(url.split(',')[1],'base64'))
})
await page.evaluate(async({old,src,ids,root})=>{
const load=async src=>{let im=new Image();im.src=src;await im.decode();return im}
const [a,b]=await Promise.all(src.map(load))
const masks={}
for(let [url,frames] of old){let im=await load(url);for(let [n,f] of Object.entries(frames))masks[n]=[im,f.x,f.y,f.w,f.h]}
const names='lucky_bag charm_move charm_stone charm_reroll charm_push charm_root charm_ice charm_reverse charm_swap boot rope_tie shackle padlock gold_armor purify hammer thick_shield tsunami flask'.split(' ')
function ctx(w,h=w){let el=document.createElement('canvas');el.width=w;el.height=h;let c=el.getContext('2d');c.imageSmoothingQuality='high';return c}
const sheet=ctx(900,960),compare=ctx(800,800)
for(let c of [sheet,compare]){c.fillStyle='#092e29';c.fillRect(0,0,900,960);c.fillStyle='#fff3cb';c.textAlign='center';c.font='14px Arial'}
const tones='ff9f13 14eece bf8952 f7aa14 20daff 99db25 508fff 297bff 704cff 1aded5 9748c0 a35bea bc25ff 228aff 4ade72 ff5412 972aff 723bed 147fff'.split(' ')
for(let [i,id] of ids.entries()){
 const im=i<9?a:b,j=i<9?i:i-9, col=j%3,row=j/3|0
 let X=i<9?[0,410,845,1254]:[0,362,721,1086],Y=i<9?[0,414,820,1254]:[0,358,708,1080,1448]
 if(i===7||i===8)X[2]=828
 if(i===15||i===16||i===17)X[2]=692
 let x=X[col],y=Y[row],w=X[col+1]-x,h=Y[row+1]-y
 let cut=ctx(w,h);cut.drawImage(im,-x,-y,X[3],Y[Y.length-1])
 let d=cut.getImageData(0,0,w,h)
 for(let k=0;k<w*h;k++){
 let u=k%w,v=k/w|0,edge=Math.min(u,v,w-1-u,h-1-v)
 let alpha=d.data[k*4+3]
 if(alpha<210)d.data[k*4+3]=alpha*Math.min(1,edge/14)
 }
 cut.putImageData(d,0,0)
 let m=ctx(1024),s=854/Math.max(w,h)
 m.drawImage(cut.canvas,512-w*s/2,512-h*s/2,w*s,h*s)
 await save('master/'+id+'.png',m.canvas.toDataURL())
 let icon=ctx(1024),g=icon.createRadialGradient(480,445,0,512,512,700)
 g.addColorStop(0,'#'+(tones[i]||'ffcb24'));g.addColorStop(.68,'#142036');g.addColorStop(1,'#060817')
 icon.fillStyle=g;icon.fillRect(0,0,1024,1024);icon.drawImage(m.canvas,0,0)
 for(let [folder,n,c] of i<19?[['256',256,icon],['128',128,icon],['board',256,m]]:[['fx',256,m]]){
 let small=ctx(n);small.drawImage(c.canvas,0,0,n,n)
 await save(root+folder+'/'+id+'.webp',small.canvas.toDataURL('image/webp',.86))
 }
 let dx=i%5*180,dy=(i/5|0)*192
 sheet.drawImage(icon.canvas,dx+10,dy+5,160,160);sheet.fillText(id,dx+90,dy+184)
 if(i>=19)continue
 dx=i%2*400;dy=(i/2|0)*80
 compare.drawImage(...masks[names[i]],dx+15,dy+16,48,48)
 for(let n of [32,48,64])compare.drawImage(icon.canvas,dx+([32,48,64].indexOf(n)*76+90),dy+40-n/2,n,n)
 compare.fillStyle='#bf9765';compare.fillRect(dx+309,dy+8,64,64);compare.drawImage(m.canvas,dx+309,dy+8,64,64)
}
await save('contact.png',sheet.canvas.toDataURL());await save('before_after.png',compare.canvas.toDataURL())
},{old,src:[data('a'),data('b')],ids,root})
}finally{await browser.close()}
})()
