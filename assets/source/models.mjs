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
const gold=0xeaa443, wood=0x874022, teal=0x15796e
const groups=new Map()
function add(color,geo,x,y,z) {
  if (geo.index) geo=geo.toNonIndexed()
  geo.deleteAttribute('uv')
  if (!groups.has(color)) groups.set(color,[])
  groups.get(color).push(geo.translate(x,y,z))
}
function box(c,w,h,d,y,r=0,x=0,z=0) {
  add(c,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),x,y,z)
}
async function exportModel(name,limit) {
  const scene=new T.Scene()
  let triangles=0
  for(const [color,parts] of groups) {
    const geo=mergeGeometries(parts)
    triangles+=geo.attributes.position.count/3
    scene.add(new T.Mesh(geo,new T.MeshStandardMaterial({
      color,metalness:color === gold ? .55 : 0,roughness:color === gold ? .32 : .65
    })))
  }
  assert(triangles<=limit)
  const bounds=new T.Box3().setFromObject(scene)
  console.log(name,triangles,bounds)
  const glb=await new GLTFExporter().parseAsync(scene,{binary:true})
  writeFileSync(new URL('./candidate/'+name+'.glb',import.meta.url),new Uint8Array(glb))
  groups.clear()
}

// Flush inlaid sun motif. Split the felt into a recessed center and four strips.
box(0x582637,17.25,.32,17.25,-.51,.14)
box(gold,17.4,.10,17.4,-.36,.044)
box(wood,17.5,.38,17.5,-.16,.16)
box(gold,16.45,.13,16.45,.001,.06)
box(0x472526,16.12,.10,16.12,.015,.045)
// Lower the entire support below the playing plane.
for(const parts of groups.values()) for(const g of parts) g.translate(0,-.09,0)
box(teal,15.84,.045,15.84,-.0275)
for(const s of [-1,1]) {
  box(teal,15.84,.006,6.82,-.003,0,0,s*4.51)
  box(teal,6.82,.006,2.2,-.003,0,s*4.51,0)
  for(const t of [-1,1]) {
    add(gold,new T.CylinderGeometry(.19,.24,.09,8),8.32*s,0,8.32*t)
    add(0xac3821,new T.CylinderGeometry(.11,.13,.04,8),8.32*s,.054,8.32*t)
  }
}
const sun=new T.Shape()
for(let i=0;i<24;i++) {
  const a=i*Math.PI/12,r=i%2?.45:.79
  sun[i?'lineTo':'moveTo'](r*Math.sin(a),r*Math.cos(a))
}
add(0x56a88b,new T.ShapeGeometry(sun).rotateX(-Math.PI/2),0,0,0)
const inset=new T.Shape()
inset.moveTo(-1.1,-1.1)
inset.lineTo(1.1,-1.1)
inset.lineTo(1.1,1.1)
inset.lineTo(-1.1,1.1)
inset.holes.push(sun)
add(teal,new T.ShapeGeometry(inset).rotateX(-Math.PI/2),0,0,0)
await exportModel('board.san_dinh',12000)

box(0xffedd1,.9,.9,.9,0,.105)
for(const [axis,n] of [[[0,1,0],1],[[0,-1,0],6],[[1,0,0],3],[[-1,0,0],4],[[0,0,1],2],[[0,0,-1],5]]) {
  const rot=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(...axis))
  for(const digit of ['4','08','048','0268','02468','023568'][n-1]) {
    const center=new T.Vector3((digit%3-1)*.237,(Math.floor(digit/3)-1)*.237,.4504).applyQuaternion(rot)
    add(n===1?0xcd281b:0x232339,new T.CircleGeometry(n===1?.112:.079,16).applyQuaternion(rot),...center)
  }
}
await exportModel('prop.dice',800)

box(0xb93422,.50,.35,.50,.175,.045)
box(0xe4512a,.56,.13,.56,.406,.035)
for(const s of [-1,1]) {
  box(gold,.09,.35,.018,.175,0,0,s*.25)
  box(gold,.018,.35,.09,.175,0,s*.25,0)
  box(gold,.09,.12,.016,.41,0,0,s*.28)
  box(gold,.016,.12,.09,.41,0,s*.28,0)
  add(gold,new T.OctahedronGeometry(.086).scale(1.32,.8,1),s*.097,.531,0)
}
box(gold,.54,.02,.09,.472)
box(gold,.09,.021,.54,.473)
await exportModel('prop.item_box',600)

