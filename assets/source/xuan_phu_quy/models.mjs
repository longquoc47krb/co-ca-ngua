import * as T from '../../../apps/web/node_modules/three/build/three.module.js'
import {GLTFExporter} from '../../../apps/web/node_modules/three/examples/jsm/exporters/GLTFExporter.js'
import {mergeGeometries,mergeVertices} from '../../../apps/web/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
globalThis.FileReader=class {async readAsArrayBuffer(b){this.result=await b.arrayBuffer();this.onloadend()}}
const pi=Math.PI,s=Math.sin,c=Math.cos,red=0xbf1722,dark=0x661820,wood=0x632e24,au=0xffc048,hi=0xffe593,bronze=0xa25115,jade=0x157246,iv=0xffe3a8,white=0xffffff,stone=0xb48260,slate=0x485455
let group={},angle=0
function put(o,x,y,z,col,mat='lacquer',rot=0){
o.rotateY(rot);o.translate(x,y,z);o.rotateY(angle)
if(o.index)o=o.toNonIndexed()
let rgb=new T.Color(col),a=o.attributes.position,b=[]
for(let i=0;i<a.count;i++){let k=mat==='fire'?1:.94+.055*Math.sin(9*a.getX(i)+13*a.getZ(i)+a.getY(i)*5);b.push(rgb.r*k,rgb.g*k,rgb.b*k)}
o.setAttribute('color',new T.Float32BufferAttribute(b,3))
;(group[mat]??=[]).push(o)}
function poly(x,y,z,pts,col,mat,rot){
let v=[],uv=[]
for(let i=0;i<pts.length;i++){for(let [a,b] of [[0,0],pts[(i+1)%pts.length],pts[i]]){v.push(a,0,b);uv.push(a+.5,b+.5)}}
let o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(v,3));o.setAttribute('uv',new T.Float32BufferAttribute(uv,2));o.computeVertexNormals();put(o,x,y,z,col,mat,rot)}
function flower(x,y,z,r,col,n=5,k=.52,rot=-pi/2){poly(x,y,z,Array.from({length:n*2},(_,i)=>{let a=rot+pi*i/n,l=r*(i%2?k:1);return [l*c(a),l*s(a)]}),col)}
function disc(x,y,z,b,t,h,col,n=24,mat,open=false,rot=0){put(new T.CylinderGeometry(t,b,h,n,1,open),x,y+h/2,z,col,mat,rot)}
function block(x,y,z,w,h,d,col,rot=0,mat){put(new T.BoxGeometry(w,h,d),x,y+h/2,z,col,mat,rot)}
function rim(x,y,z,r,w,col,n=40){put(new T.RingGeometry(r-w,r,n).rotateX(-pi/2),x,y,z,col)}
function pad(w,y,h,col,mat){let r=w/2,m=r-.075,pts=[[m,-r],[r,-m],[r,m],[m,r],[-m,r],[-r,m],[-r,-m],[-m,-r]],v=[],u=[]
for(let i=0;i<8;i++)for(let j of [0,1,2,2,1,3]){let [a,b]=pts[(i+(j>>1))%8],q=(j%2)?1-.018/r:1;v.push(a*q,y+h*(j%2),b*q);u.push(.5+a,.5+b)}
let o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(v,3));o.setAttribute('uv',new T.Float32BufferAttribute(u,2));o.computeVertexNormals();put(o,0,0,0,col,mat)
poly(0,y+h,0,pts.map(p=>p.map(a=>a*(1-.018/r))),col,mat)}
function lamp(x,z,y,team=false){
disc(x,y,z,.44,.37,.13,bronze,12);disc(x,y+.13,z,.37,.31,.08,au,12);disc(x,y+.21,z,.28,.34,.08,dark,12)
let m=team?'tint_primary':'fire'
put(new T.SphereGeometry(.34,16,10).scale(1,1.09,1),x,y+.59,z,team?white:0xff3820,m)
for(let i=0;i<8;i++)put(new T.TorusGeometry(.342,.012,4,12,pi).rotateZ(-pi/2).scale(1,1.09,1),x,y+.59,z,au,undefined,i*pi/4)
for(let a of [.29,.87])disc(x,y+a,z,.219,.219,.052,au,16)
disc(x,y+.922,z,.18,.075,.065,bronze,12);put(new T.SphereGeometry(.063,8,5),x,y+1.01,z,hi)}
function board(){
block(0,-.62,0,17.48,.619,17.48,wood);block(0,-.46,0,17.5,.052,17.5,au)
let floor=new T.PlaneGeometry(17.5,17.5).rotateX(-pi/2);for(let i=0;i<4;i++){let a=floor.attributes.uv;a.setXY(i,3*a.getX(i),3*a.getY(i))}put(floor,0,0,0,white,'brick')
for(let i=0;i<4;i++){angle=i*pi/2
block(0,-.112,8.08,17.48,.24,1.33,slate)
block(0,.124,7.39,14.96,.105,.13,au)
block(0,-.24,8.63,17.5,.12,.24,red)
for(let j=-7;j<=7;j++){let x=j*1.005
block(x,.12,8.09,.993,.113,1.22,stone)
block(x,.233,8.09,.958,.037,1.164,[0xe5b789,0xeec69c,0xecc095][(j+9)%3])
if(j!==0){for(let sign of [-1,1])block(x+sign*.298,.271,8.49,.21,.01,.033,bronze,sign*.55)}}
for(let [y,w,col] of [[.27,1.21,bronze],[.34,1.15,hi],[.41,.98,red],[.48,.74,dark],[.55,.62,red]])block(0,y,7.96,w*.9,.07,w*.9,col,pi/4)
flower(0,.623,7.96,.249,au,5,.69);disc(0,.625,7.96,.062,.062,.012,red,8)
block(8.11,-.18,8.11,1.27,.475,1.27,dark);block(8.11,.295,8.11,1.26,.072,1.26,au)
lamp(8.11,8.11,.367)}
angle=0}
function tile(kind){let w=kind==='home'?.8:.94
pad(w,0,.059,bronze);pad(w-.015,.059,.029,au);pad(w-.068,.088,kind==='path'?.046:.052,kind==='path'?iv:kind==='safe'?jade:white,['path','safe'].includes(kind)?'lacquer':'tint_primary')
if(kind==='spawn'||kind==='path'){flower(0,kind==='path'?.136:.141,0,kind==='spawn'?.337:.169,kind==='spawn'?hi:0x9e4721,5,kind==='spawn'?.46:.58);if(kind==='path')disc(0,.138,0,.039,.039,.002,au,6)}
if(kind==='gate')poly(0,.142,0,[[.34,0],[.01,.273],[.01,.114],[-.295,.114],[-.295,-.114],[.01,-.114],[.01,-.273]],hi)
if(kind==='home'){flower(0,.141,0,.163,au,4,.706,0);flower(0,.142,0,.084,hi,4,.706,0)}
if(kind==='safe'){rim(0,.141,0,.38,.029,au,24);for(let i=0;i<5;i++){let a=2*pi*i/5;disc(.184*s(a),.142,.184*c(a),.126,.11,.025,hi,7)}disc(0,.165,0,.108,.078,.032,red,10)}}
function round(yard){let r=yard?1.79:.864
disc(0,0,0,r*.964,r,.062,wood,48);disc(0,.062,0,r,r*.983,.039,au,48);disc(0,.101,0,r*.947,r*.937,.019,yard?white:red,48,yard?'tint_primary':'lacquer')
rim(0,.122,0,r*.918,.045,hi);rim(0,.123,0,r*.87,.024,au)
if(yard)for(let x of [-.77,.77])for(let z of [-.77,.77]){rim(x,.122,z,.428,.05,au,28);rim(x,.123,z,.374,.019,hi,24)}
for(let i=0;i<12;i++){let a=pi*i/6,b=yard?.563:.59
poly(0,.123,0,[[.08,0],[b*.61,-.06],[b,0],[b*.61,.06]],i%2?hi:au,undefined,a)
flower(.812*r*s(a),.124,.812*r*c(a),.058,au,4,.65,a)}
disc(0,.125,0,.164,.148,.013,au,18);disc(0,.138,0,.114,.099,.01,yard?red:jade,18)}
function foliage(){
for(let i=0;i<4;i++){angle=pi*i/2
for(let j of [-6.5,-5.56,-3.45,-2.54,2.31,3.32,5.35,6.43]){
let k=(i+Math.round(j*3)+32)%4, r=k%2?.39:.32
disc(j,-.42,8.74,.238,.324,.534,wood,8);disc(j,.07,8.74,.35,.35,.085,bronze,8,undefined,true);disc(j,.149,8.74,.34,.34,.032,au,8)
for(let a=0;a<3;a++){let o=new T.PlaneGeometry(2.78*r,.65),uv=o.attributes.uv
for(let p=0;p<uv.count;p++)uv.setXY(p,(uv.getX(p)+k%2)/2,(uv.getY(p)+Math.floor(k/2))/2)
put(o.rotateX(a===2?-pi/2:-.31),j,a===2?.405:.38,8.74,white,'mai_dao',a*pi/2+.28)}
for(let u of [-1,1])put(new T.OctahedronGeometry(.148).scale(1,.78,.83),j+u*.34,-.508,8.92,slate)}
}angle=0}
const req=JSON.parse(fs.readFileSync('../../../docs/assets/ASSET_REQUESTS.json')).requests.filter(x=>x.id.includes('xuan_phu_quy'))
let report={}
for(let t of req.filter(t=>t.format==='glb')){
let id=t.id,name=id.split('.')[1],k=name.replace('_xuan_phu_quy','').replace(/^xuan_phu_quy$/,'board')
group={};let obj=new T.Group(),json,bin
if(['home_gate','dice'].includes(k)){
json=JSON.parse(fs.readFileSync('../pho_viet/'+k+'_pho_viet.gltf'));bin=Buffer.from(json.buffers[0].uri.split(',')[1],'base64')
if(k==='home_gate'){
for(let m of json.materials){let val={MAT_Door:[.53,.009,.013,1],MAT_Stone:[.095,.17,.148,1],MAT_Gold:[1,.625,.075,1],MAT_Lock:[.97,.34,.035,1]}[m.name];if(val)m.pbrMetallicRoughness.baseColorFactor=val}
}else{
let a=json.accessors[json.meshes[0].primitives[0].attributes.COLOR_0],v=json.bufferViews[a.bufferView]
assert.equal(a.componentType,5126)
for(let i=0;i<a.count;i++){let off=(v.byteOffset||0)+(a.byteOffset||0)+i*(v.byteStride||12),r=bin.readFloatLE(off),g=bin.readFloatLE(off+4)
let rgb=r>.45&&g>.28?[r,g*.948,bin.readFloatLE(off+8)*.824]:r>.3&&g>.1?[.87,.48,.05]:r>.3?[.79,.009,.01]:[.004,.075,.044]
rgb.forEach((x,j)=>bin.writeFloatLE(x,off+j*4))}
}
}else{
if(k==='board')board()
if(k.startsWith('tile'))tile(k.slice(5))
if(k==='center_emblem'||k==='yard')round(k==='yard')
if(k==='corner_decor')lamp(0,0,0,true)
if(k==='wall_foliage')foliage()
for(let [name,parts] of Object.entries(group)){
let mat=new T.MeshStandardMaterial({name,vertexColors:true,roughness:.58,metalness:name==='lacquer'?.13:.01})
if(name==='fire'){mat.emissive.setHex(0xff3008);mat.emissiveIntensity=.69}
if(name==='mai_dao'){mat.side=T.DoubleSide;mat.alphaTest=.48}
let geo=mergeVertices(mergeGeometries(parts),.00001);obj.add(new T.Mesh(geo,mat))}
let buf=Buffer.from(await new GLTFExporter().parseAsync(obj,{binary:true})),p=20+buf.readUInt32LE(12)
json=JSON.parse(buf.subarray(20,p));bin=buf.subarray(p+8)
}
function pad4(buf,v=0){return Buffer.concat([buf,Buffer.alloc((4-buf.length%4)%4,v)])}
bin=pad4(bin)
for(let m of json.materials){
let file=({brick:'brick.jpg',mai_dao:'flora.png',lacquer:'grain.jpg',tint_primary:'grain.jpg'})[m.name];if(!file)continue
let bytes=fs.readFileSync(file)
json.images??=[];json.textures??=[];let index=json.images.findIndex(a=>a.name===file)
if(index<0){let view=json.bufferViews.push({buffer:0,byteOffset:bin.length,byteLength:bytes.length})-1
index=json.images.push({name:file,bufferView:view,mimeType:file.endsWith('png')?'image/png':'image/jpeg'})-1
json.textures.push({source:index});bin=pad4(Buffer.concat([bin,bytes]))}
m.pbrMetallicRoughness.baseColorTexture={index}}
json.buffers=[{byteLength:bin.length}]
let js=pad4(Buffer.from(JSON.stringify(json)),32),head=Buffer.alloc(20),bhead=Buffer.alloc(8)
;[0x46546c67,2,28+js.length+bin.length,js.length,0x4e4f534a].forEach((x,i)=>head.writeUInt32LE(x,4*i));bhead.writeUInt32LE(bin.length);bhead.write('BIN',4)
let bytes=Buffer.concat([head,js,bhead,bin]),triangles=json.meshes.flatMap(m=>m.primitives).reduce((n,p)=>n+json.accessors[p.indices??p.attributes.POSITION].count/3,0)
console.log(k,triangles,bytes.length)
assert(triangles<=t.budget.maxTriangles&&bytes.length<=t.budget.maxBytes)
let dir='../../runtime/'+t.category+'/'+name+'/v1/'
fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(dir+k+'.glb',bytes)
json.buffers[0].uri='data:application/octet-stream;base64,'+bin.toString('base64')
fs.writeFileSync(name+'.gltf',JSON.stringify(json))
report[k]={id,triangles,materials:json.materials.map(m=>m.name),animations:json.animations?.map(a=>a.name)}
}
fs.writeFileSync('models.json',JSON.stringify(report,null,2))
