const {chromium}=require('@playwright/test'),fs=require('fs'),root=process.cwd()
process.chdir(__dirname)
;(async()=>{let b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{let page=await b.newPage()
page.on('console',m=>{if(m.type()==='log'||m.type()==='error')console.log(m.text().slice(0,300))})
await page.route('http://local.test/**',async route=>{let n=new URL(route.request().url()).pathname.slice(1)
if(!n)return route.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"/three/build/three.module.js"}}</script>'})
let file=n.startsWith('three/')?root+'/apps/web/node_modules/'+n:root+'/assets/runtime/'+n
await route.fulfill({path:file})})
await page.goto('http://local.test/')
await page.exposeFunction('save',(n,url)=>fs.writeFileSync(n+'.png',Buffer.from(url.split(',')[1],'base64')))
let result=await page.evaluate(async data=>{
let T=await import('three'),{GLTFLoader}=await import('/three/examples/jsm/loaders/GLTFLoader.js'),loader=new GLTFLoader(),R=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
let S=new T.Scene(),M={},pi=Math.PI,stats={}
S.add(new T.HemisphereLight(0xfff6ea,0xffd4ac,1.82));let sun=new T.DirectionalLight(0xffedd5,2.12);sun.position.set(-4,12,7);S.add(sun)
let sheet=document.createElement('canvas');sheet.width=960;sheet.height=720;let g=sheet.getContext('2d');g.fillStyle='#3f1821';g.fillRect(0,0,960,720)
for(let [k,t] of Object.entries(data)){
let file=t.id.replace('.','/')+'/v1/'+k+'.glb',res=await loader.loadAsync('/'+file),o=res.scene;M[k]=o
let box=new T.Box3().setFromObject(o),v=box.getSize(new T.Vector3()),p=box.getCenter(new T.Vector3())
stats[k]={min:box.min.toArray(),max:box.max.toArray(),tri:0}
o.traverse(m=>{if(!m.isMesh)return;let a=m.geometry.attributes.position;stats[k].tri+=(m.geometry.index?.count||a.count)/3
if(m.material.name==='tint_primary')m.material.color.setHex(0x229696)
for(let i=0;i<a.count;i++){let x=a.getX(i),z=a.getZ(i),y=a.getY(i)
if(!Number.isFinite(x+y+z))throw Error(k)
if((k==='board'&&y>0||k==='wall_foliage')&&Math.max(Math.abs(x),Math.abs(z))<7.15)throw Error('intrusion '+k)
}})
if(stats[k].tri!==t.triangles)throw Error('triangles '+k)
if(k==='home_gate')for(let clip of res.animations){let mixer=new T.AnimationMixer(o);mixer.clipAction(clip).play();mixer.setTime(clip.duration*.5);mixer.stopAllAction()}
console.log(k,v.toArray().map(n=>n.toFixed(3)).join(','),box.min.y)
let r=Math.max(v.x,v.z,v.y)*.702,cam=new T.OrthographicCamera(-r,r,r,-r,.01,150)
cam.position.set(k==='home_gate'?48:11,k==='home_gate'?21:61,k==='home_gate'?23:40);cam.lookAt(p);S.add(o);R.setSize(768,768);R.render(S,cam)
await save(k,R.domElement.toDataURL());let idx=Object.keys(data).indexOf(k);g.drawImage(R.domElement,idx%4*240,Math.floor(idx/4)*240,240,240);S.remove(o)}
await save('models',sheet.toDataURL())
function add(k,x=0,z=0,color,a=0){let o=M[k].clone();o.position.set(x,0,z);o.rotation.y=a;if(color)o.traverse(m=>{if(m.material?.name==='tint_primary'){m.material=m.material.clone();m.material.color.setHex(color)}});S.add(o)}
add('board');add('wall_foliage');add('center_emblem')
for(let j=0;j<4;j++){let a=j*pi/2,c=Math.cos(a),s=Math.sin(a),col=[0xd61726,0x0d68d9,0xf6a511,0x16ae49][j]
function at(k,x,z,r=0){add(k,x*c+z*s,z*c-x*s,col,a+r)}
at('yard',-3.33,3.33)
for(let i=-6;i<6;i++)at(i===0?'tile_gate':i===-1?'tile_spawn':Math.abs(i)===4?'tile_safe':'tile_path',i*1.1,6.6,i===0?pi/2:0)
for(let i=1;i<6;i++)at('tile_home',0,i*1.1)}
let layers=[]
for(let n of ['far','mid','fore']){let i=new Image();i.src='/background/xuan_phu_quy_'+n+'/v1/'+n+'.webp';await i.decode();layers.push(i)
let temp=document.createElement('canvas');temp.width=i.width;temp.height=i.height;let h=temp.getContext('2d');h.drawImage(i,0,0)
let a=h.getImageData(512,0,1536,1440).data
if(i.width!==2560||i.height!==1440||a.some((v,j)=>j%4===3&&v!==(n==='far'?255:0)))throw Error(n)}
stats.views=[]
for(let [w,h,lift,n] of [[1600,900,.41,'xuan_phu_quy_concept_preview'],[1904,920,.41,'wide'],[540,1080,.27,'portrait'],[800,820,.27,'tablet'],[1280,960,.41,'classic']]){
let cam=new T.PerspectiveCamera(27,w/h,.1,140),polar=w/h<.85?.55:.76
function bounds(d){cam.position.set(0,d*Math.cos(polar),d*Math.sin(polar));cam.lookAt(0,0,0);cam.updateMatrixWorld();let xs=[],ys=[]
for(let x of [-8.5,8.5])for(let z of [-8.5,8.5])for(let y of [0,.9]){let v=new T.Vector3(x,y,z).project(cam);xs.push(v.x);ys.push(v.y)}
return [Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys),Math.max(...ys)+Math.min(...ys)]}
let lo=8,hi=80
for(let i=0;i<20;i++){let d=(lo+hi)/2,[x,y]=bounds(d);if(x<=1.94&&y<=1.72)hi=d;else lo=d}
cam.setViewOffset(w,h,0,-bounds(hi)[2]*h/4-.04*h,w,h)
let ground=(1-new T.Vector3(0,.27,-8.75).project(cam).y)*h/2
R.setSize(w,h);R.render(S,cam)
let C=document.createElement('canvas');C.width=w;C.height=h;let q=C.getContext('2d')
let shore
for(let [j,img] of layers.entries()){let z=Math.max((w+68)/2560,h*(j?1:1+lift)/1440)
q.drawImage(img,(w-2560*z)/2,h-1440*z,2560*z,1440*z);if(!j)shore=h-(1440-537)*z}
console.log(n,'shore',shore,'ground',ground);stats.views.push({n,shore,ground,lift});if(ground<=shore)throw Error('water')
q.shadowColor='#2b0a08aa';q.shadowBlur=16;q.shadowOffsetY=10;q.drawImage(R.domElement,0,0);await save(n,C.toDataURL())
if(w===1600){let small=document.createElement('canvas');small.width=896;small.height=504;small.getContext('2d').drawImage(C,0,0,896,504);await save('preview_small',small.toDataURL())}}
return stats},require('./models.json'));fs.writeFileSync('checks.json',JSON.stringify(result,null,2))
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
