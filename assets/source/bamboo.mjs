import * as T from '../../apps/web/node_modules/three/build/three.module.js'
import { RoundedBoxGeometry } from '../../apps/web/node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { GLTFExporter } from '../../apps/web/node_modules/three/examples/jsm/exporters/GLTFExporter.js'
import { mergeGeometries } from '../../apps/web/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend()
  }
}
const gold=0xe7a340,wood=0x72391f,teal=0x397336,TINT='tint_primary'
const groups=new Map(),pi=Math.PI
function add(c,g,x=0,y=0,z=0){
 if(g.index)g=g.toNonIndexed()
 g.deleteAttribute('uv')
 const key=c===TINT?c:'natural'
 if(!groups.has(key))groups.set(key,[])
 if(!g.attributes.color){
 const a=new Float32Array(g.attributes.position.count*3),col=new T.Color(c===TINT?0xffffff:c)
 for(let i=0;i<a.length;i+=3)col.toArray(a,i)
 g.setAttribute('color',new T.BufferAttribute(a,3))}
 groups.get(key).push(g.translate(x,y,z))
}
function box(c,w,h,d,y,r=0,x=0,z=0){add(c,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),x,y,z)}
function disc(c,r,y,h,n=32,x=0,z=0,r2=r){add(c,new T.CylinderGeometry(r,r2,h,n),x,y+h/2,z)}
function ring(c,r,t,y,n=32,x=0,z=0){add(c,new T.TorusGeometry(r,t,6,n).rotateX(pi/2),x,y,z)}
function flat(c,pts,y){
 let s=new T.Shape(pts.map(([x,z])=>new T.Vector2(x,-z)))
 add(c,new T.ShapeGeometry(s).rotateX(-pi/2),0,y,0)
}
async function emit(id){
 const scene=new T.Scene();let count=0
 for(const [name,parts] of groups){
 let geo=mergeGeometries(parts);count+=geo.attributes.position.count/3
 scene.add(new T.Mesh(geo,new T.MeshStandardMaterial({name,vertexColors:true,roughness:.72})))}
 const data=await new GLTFExporter().parseAsync(scene,{binary:true})
 writeFileSync(new URL('./candidate/bamboo/'+id+'.glb',import.meta.url),new Uint8Array(data))
 console.log(id,count,data.byteLength)
 groups.clear()
}
box(0x542c20,17.34,.5,17.34,-.38,.19)
box(0xbb692e,17.46,.09,17.46,-.28,.04)
box(wood,17.5,.22,17.5,-.13,.095)
// Woven sedge. Alternating strand direction with a dark green selvage.
const weave=new T.PlaneGeometry(16,16,68,68).rotateX(-pi/2).toNonIndexed()
let rgb=[]
for(let j=0;j<68;j++)for(let i=0;i<68;i++){
 let edge=Math.min(i,j,67-i,67-j),warp=(i+j)%2
 let col=new T.Color(edge===1?0xd5a754:edge<4?0x496440:warp?0x92653c:0x986d45)
 for(let k=0;k<6;k++)rgb.push(...col.clone().multiplyScalar((warp?[.82,1.12,.82,1.12,1.12,.82]:[1.1,1.1,.83,1.1,.83,.83])[k]*(1+.044*Math.sin((warp?i:j)*38))).toArray())
}
weave.setAttribute('color',new T.Float32BufferAttribute(rgb,3));add(wood,weave)
for(let a=0;a<4;a++){
 let rot=a*pi/2
 function cane(c,x,z,r,len,y=-.038,n=12){add(c,new T.CylinderGeometry(r,r,len,n,1,true).rotateZ(pi/2).translate(x,y,z).rotateY(rot))}
 cane(0xdea343,0,8.37,.37,16.8)
 cane(0x9e551e,0,8.04,.115,16.22)
 cane(0xf0c167,0,7.95,.06,15.95,.005)
 for(let i=-3;i<=3;i++){
 let x=i*2.61
 cane(0x8f511e,x,8.37,.388,.104)
 cane(0xf7c969,x+.048,8.37,.395,.048)
 if(Math.abs(i)===3)for(let k of [-2,-1,1,2])cane(0xefe0a2,x+k*.092,8.37,.402,.072)
 }
 let x=8.33*(a<2?1:-1),z=8.33*(a%2?1:-1)
 disc(0xa96327,.415,-.23,.58,16,x,z);disc(0xf4c575,.37,.35,.03,16,x,z);disc(wood,.255,.38,.01,16,x,z)
}
await emit('board.san_dinh')
for(let kind of ['path','spawn','gate','home']){
 let size=kind==='home'?.8:.94,c=kind==='path'?0xffe6ae:TINT
 box(c,size,.14,size,.07,.065)
 let pos=groups.get(c===TINT?TINT:'natural')[0].attributes.position
 let colors=groups.get(c===TINT?TINT:'natural')[0].attributes.color
 for(let i=0;i<pos.count;i++){
 let y=pos.getY(i)
 if(y<.139)for(let k=0;k<3;k++)colors.array[i*3+k]*=y<.07?.33:.74
 if(kind==='gate'||kind==='spawn')pos.setY(i,y*.99)
 }
 if(kind==='gate')flat(0xfff9dd,[[-.31,-.09],[.01,-.09],[.01,-.255],[.33,0],[.01,.255],[.01,.09],[-.31,.09]],.14)
 if(kind==='spawn')flat(0xfff9dd,Array.from({length:10},(_,i)=>[Math.sin(i*pi/5)*(i%2?.142:.312),-Math.cos(i*pi/5)*(i%2?.142:.312)]),.14)
 if(kind==='gate'||kind==='spawn'){
 const geo=groups.get(TINT)[0]
 // Rebuild flush central face around the inlay.
 const corners=[],keep=[]
 for(let i=0;i<pos.count;i+=3){
 let row=[i,i+1,i+2]
 if(row.every(k=>pos.getY(k)>.1385)){
 for(let k of row)corners.push(Math.abs(pos.getX(k)))
 }else keep.push(...row)
 }
 const r=Math.max(...corners)
 const face=new T.Shape([[-r,-r],[r,-r],[r,r],[-r,r]].map(a=>new T.Vector2(...a)))
 const poly=kind==='gate'?[[-.31,-.09],[.01,-.09],[.01,-.255],[.33,0],[.01,.255],[.01,.09],[-.31,.09]]:Array.from({length:10},(_,i)=>[Math.sin(i*pi/5)*(i%2?.142:.312),-Math.cos(i*pi/5)*(i%2?.142:.312)])
 face.holes.push(new T.Path(poly.map(([x,z])=>new T.Vector2(x,-z))))
 for(let i=0;i<pos.count;i++)pos.setY(i,pos.getY(i)/.99)
 geo.setIndex(keep);groups.get(TINT)[0]=geo.toNonIndexed()
 add(TINT,new T.ShapeGeometry(face).rotateX(-pi/2),0,.14,0)
 }
 await emit('prop.tile_'+kind)
}
disc(wood,1.8,0,.085,56)
disc(0xd69f51,1.73,.085,.035,56)
for(let i=0;i<80;i++){
 let a=i*2.4,r=Math.sqrt(i/80)*1.46
 add(i%2?0xe9ba6b:0xc78c46,new T.PlaneGeometry(.28,.025).rotateX(-pi/2).rotateY(i*42),Math.cos(a)*r,.12,Math.sin(a)*r)
}
ring(TINT,1.68,.097,.142,32)
ring(0xffce74,1.566,.026,.127,22)
for(let i=0;i<16;i++){
 let a=i*pi/8,x=1.689*Math.cos(a),z=1.689*Math.sin(a)
 disc(0xb7742a,.105,.07,.17,6,x,z);add(0xffdb8e,new T.CircleGeometry(.09,6).rotateX(-pi/2),x,.241,z)
}
await emit('prop.yard')

disc(0x70412a,.699,0,.066,48)
disc(0x92612e,.65,.066,.01,48)
ring(0xefbb62,.639,.021,.076,32)
ring(0xfac768,.409,.015,.079,32)
for(let i=0;i<24;i++){
 let a=i*pi/12
 flat(gold,[[.45,a-.11],[.596,a],[.45,a+.11]].map(([r,t])=>[r*Math.cos(t),r*Math.sin(t)]),.082)
}
flat(0xffcf67,Array.from({length:24},(_,i)=>[Math.sin(i*pi/12)*(i%2?.212:.384),Math.cos(i*pi/12)*(i%2?.212:.384)]),.088)
disc(wood,.157,.088,.004,24);disc(gold,.113,.092,.005,24)
await emit('prop.center_emblem')
disc(0xb6512c,.43,0,.23,20,0,0,.33)
ring(0xec9150,.416,.039,.22,20)
disc(wood,.389,.22,.02,20)
for(let [x,z,h] of [[-.19,-.12,1.12],[.03,.16,.86],[.2,-.15,.75]]){
 disc(0x739332,.083,.22,h-.22,10,x,z)
 for(let y of [.4,.67,h])disc(0xb8c353,.094,y-.03,.033,10,x,z)
 for(let k=0;k<4;k++){
 let a=k*pi/2+h*10
 add(k%2?0x427634:0x86a731,new T.OctahedronGeometry(1).scale(.24,.026,.072).rotateZ(.29).translate(.18,0,0).rotateY(a),x,h-.14,z)
 }
}
disc(wood,.025,.24,.77,8,.29,.12)
add(wood,new T.CylinderGeometry(.025,.025,.48,8).rotateZ(pi/2),.36,1,.12)
add(TINT,new T.SphereGeometry(.19,12,8).scale(1,1.19,1),.52,.753,.12)
for(let y of [.535,.969])disc(gold,.105,y-.023,.046,10,.52,.12)
disc(0xbe3923,.022,.381,.144,8,.52,.12,.055)
await emit('prop.corner_decor')

box(0xf4be79,.9,.9,.9,0,.118)
for(const [axis,n] of [[[0,1,0],1],[[0,-1,0],6],[[1,0,0],3],[[-1,0,0],4],[[0,0,1],2],[[0,0,-1],5]]){
 const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(...axis))
 for(const d of ['4','08','048','0268','02468','023568'][n-1]){
 let pos=new T.Vector3((d%3-1)*.228,(Math.floor(d/3)-1)*.228,.4504).applyQuaternion(q)
 add(n===1?0xd62212:0x3c2119,new T.CircleGeometry(n===1?.124:.081,16).applyQuaternion(q),...pos)
 add(0xb16a32,new T.RingGeometry(n===1?.124:.081,n===1?.142:.096,14).applyQuaternion(q),...pos)
 }}
await emit('prop.dice')
box(0x41702b,.58,.38,.58,.19,.059)
box(0x739c32,.614,.118,.614,.39,.042)
for(let a of [-1,1]){
 box(0xffce72,.065,.442,.63,.225,0,a*.124)
 box(0xf9b951,.63,.44,.065,.224,0,0,a*.124)
 add(0xffc869,new T.TorusGeometry(.078,.018,4,10).scale(1.38,.75,1).rotateZ(a*.34),a*.105,.508,0)
}
disc(0xc83f1c,.063,.448,.09,10)
await emit('prop.item_box')
disc(wood,.383,0,.05,16)
ring(TINT,.345,.039,.053,16)
for(let i=0;i<8;i++){
 let x=.276*Math.cos(i*pi/4),z=.276*Math.sin(i*pi/4)
 disc(0x9eaa38,.043,.05,.096,6,x,z,.056)
 disc(0xffdb85,0,.146,.096,6,x,z,.045)
}
await emit('prop.trap')

