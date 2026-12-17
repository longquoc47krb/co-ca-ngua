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
await p.route('**/*',async r=>{
let f=new URL(r.request().url()).pathname.slice(1)
if(!f)return r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"/three/build/three.module.js"}}</script>'})
let path=f.startsWith('three/')?'../../apps/web/node_modules/'+f:f.startsWith('map.')?'../../packages/content/packs/'+f:f.startsWith('horse')?'../runtime/piece/horse_base/v1/'+f:out+f
return r.fulfill({path,contentType:f.endsWith('js')?'application/javascript':undefined})
})
await p.goto('http://preview.local/')
for(let size of [13,15]){
let [img,stats]=await p.evaluate(async size=>{
const T=await import('three'),{GLTFLoader}=await import('/three/examples/jsm/loaders/GLTFLoader.js')
const m=await (await fetch(size===13?'map.san-dinh.json':'map.san-dinh-56.json')).json()
let half=(size-1)/2,colors=[0xe0453a,0x3b7de0,0xf2b632,0x3fae5a]
const s=new T.Scene(),r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
r.setSize(1600,1280)
let scale=size/13,w=13.45*scale
let cam=new T.OrthographicCamera(-w,w,w*.8,-w*.8,.1,100)
cam.position.set(7,23,14);cam.lookAt(0,0,0)
let light=new T.DirectionalLight(0xfff2dd,2.12);light.position.set(-6,15,6)
s.add(light,new T.HemisphereLight(0xfffafa,0xffddb0,1.68))
let bg=await new T.TextureLoader().loadAsync('background.san_dinh.webp');bg.colorSpace=T.SRGBColorSpace;bg.repeat.set(.52,.65);bg.offset.set(.12,.12);s.background=bg
let gl={},loader=new GLTFLoader()
for(let n of 'san_dinh tile_path tile_gate tile_spawn tile_home yard center_emblem corner_decor dice item_box trap'.split(' '))gl[n]=(await loader.loadAsync((n=='san_dinh'?'board.':'prop.')+n+'.glb')).scene
function put(n,x,z,i=0,y=0){
let o=gl[n].clone();o.position.set(x,y,z)
o.traverse(v=>{if(v.material?.name=='tint_primary'){v.material=v.material.clone();v.material.color.setHex(colors[i])}})
s.add(o);return o}
put('san_dinh',0,0).scale.set(scale,1,scale);put('center_emblem',0,0)
for(let t of m.tiles){
let [a,b]=t.pos,x=a-half,z=b-half
let o=put('tile_'+(t.type==='normal'?'path':t.type),x,z,t.owner)
if(t.type==='gate')o.rotation.y=Math.atan2(z,-x)
}
const pics=await Promise.all(['horse.png','horse_mask.png','ui.emote_atlas.png','ui.emote_atlas.mask.png'].map(async n=>{let a=new Image();a.src=n;await a.decode();return a}))
function pawn(x,z,i,j){
let canvas=document.createElement('canvas');canvas.width=canvas.height=256;let g=canvas.getContext('2d')
let get=k=>{g.clearRect(0,0,256,256);if(j<0)g.drawImage(pics[k],0,0,256,256);else g.drawImage(pics[2+k],j%4*256,(j>>2)*256,256,256,0,0,256,256);return g.getImageData(0,0,256,256)}
let a=get(0),mask=get(1).data,d=a.data
for(let k=0;k<d.length;k+=4){
let l=j<0?d[k]:Math.min(255,135+d[k+2]*.5)
for(let c=0;c<3;c++)d[k+c]+=(l*(colors[i]>>(16-c*8)&255)/255-d[k+c])*mask[k+3]/255
}
g.putImageData(a,0,0)
let tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
let shadow=new T.Mesh(new T.CircleGeometry(.39,32),new T.MeshBasicMaterial({color:0x4e270b,transparent:true,opacity:.29,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.set(x,.124,z);s.add(shadow);let o=new T.Sprite(new T.SpriteMaterial({map:tex,depthWrite:false}));o.center.set(.5,.125);o.scale.setScalar(1.32);o.position.set(x,.12,z);s.add(o)
}
for(let i=0;i<4;i++){
let a=m.players[i],x=a.yardPos[0][0]-half+.7,z=a.yardPos[0][1]-half+.7
put('yard',x,z,i)
put('corner_decor',Math.sign(x)*(half+1.07),Math.sign(z)*(half+1.07),i).rotation.y=i*Math.PI/2
for(let [u,v] of a.homePos)put('tile_home',u-half,v-half,i)
a.yardPos.forEach(([u,v],k)=>pawn(u-half,v-half,i,k<2?i*2+k:-1))
}
put('item_box',-3,-half,0,.14);put('trap',2,half,0,.14);put('dice',0,0,0,.55).rotation.y=.34
r.render(s,cam)
let small=document.createElement('canvas');small.width=800;small.height=640;small.getContext('2d').drawImage(r.domElement,0,0,800,640)
return [[r.domElement.toDataURL(),small.toDataURL()],r.info.render]
},size)
console.log(size,stats)
save('bamboo_'+size+'.png',img[0]);save('bamboo_'+size+'_small.png',img[1])
}
}finally{await b.close()}
})()
