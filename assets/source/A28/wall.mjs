// prop.barrier_wall: thành đá vuông rỗng giữa (quân đồng đội vẫn đứng được). Chạy: node assets/source/A28/wall.mjs
import * as T from '../../../apps/web/node_modules/three/build/three.module.js'
import { GLTFExporter } from '../../../apps/web/node_modules/three/examples/jsm/exporters/GLTFExporter.js'
import { mergeGeometries, mergeVertices } from '../../../apps/web/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

globalThis.FileReader = class {
  async readAsArrayBuffer(blob) { this.result = await blob.arrayBuffer(); this.onloadend() }
}

const pi = Math.PI
const groups = { natural: [], tint_primary: [] }
function add(color, geo, x = 0, y = 0, z = 0) {
  if (geo.index) geo = geo.toNonIndexed()
  geo.deleteAttribute('uv')
  const tint = color === 'tint_primary'
  const c = new T.Color(tint ? 0xffffff : color)
  const a = new Float32Array(geo.attributes.position.count * 3)
  for (let i = 0; i < a.length; i += 3) c.toArray(a, i)
  geo.setAttribute('color', new T.BufferAttribute(a, 3))
  groups[tint ? color : 'natural'].push(geo.translate(x, y, z))
}
const box = (color, w, h, d, x, y, z) => add(color, new T.BoxGeometry(w, h, d), x, y + h / 2, z)

const STONES = [0xa39a86, 0x8f8674, 0xb1a68f, 0x978d79]
const MORTAR = 0x5b5348, CAP = 0xc4b79b, MOSS = 0x5f7d3a, WOOD = 0x6e3f1f, GOLD = 0xe7a340
const R = 0.43 // tâm tường cách tâm ô
const POST = 0.46 // tâm tháp góc

// bốn đoạn tường
for (let side = 0; side < 4; side++) {
  const turn = (g) => g.rotateY((side * pi) / 2)
  const wall = (color, w, h, d, x, y, z = R) => add(color, turn(new T.BoxGeometry(w, h, d).translate(x, y + h / 2, z)))
  wall(MORTAR, 0.76, 0.215, 0.1, 0, 0)
  // hai hàng gạch so le, mỗi viên lồi ra khỏi mạch vữa
  for (const [row, widths] of [[0, [0.2, 0.19, 0.2, 0.17]], [1, [0.12, 0.2, 0.19, 0.25]]]) {
    let x = -0.38
    widths.forEach((w, i) => {
      wall(STONES[(side + row * 2 + i) % 4], w - 0.014, 0.096, 0.125 - ((i + row) % 2) * 0.008, x + w / 2, 0.008 + row * 0.104)
      x += w
    })
  }
  wall(CAP, 0.76, 0.035, 0.15, 0, 0.215)
  for (const x of [-0.22, 0, 0.22]) {
    wall(STONES[(side + 1) % 4], 0.11, 0.085, 0.12, x, 0.25)
    wall(CAP, 0.128, 0.022, 0.138, x, 0.335)
  }
  // khiên màu chủ tường ở mặt ngoài, viền vàng
  wall(GOLD, 0.15, 0.17, 0.014, 0, 0.07, R + 0.068)
  wall('tint_primary', 0.12, 0.14, 0.014, 0, 0.085, R + 0.078)
  // rêu chân tường
  for (const [x, w] of [[-0.27 + side * 0.03, 0.13], [0.22 - side * 0.02, 0.09]]) wall(MOSS, w, 0.03, 0.02, x, 0, R + 0.066)
}

// bốn tháp góc: hai tháp chéo cắm cờ màu chủ tường, hai tháp kia có mái
let n = 0
for (const [sx, sz] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) {
  const x = sx * POST, z = sz * POST
  box(MORTAR, 0.15, 0.03, 0.15, x, 0, z)
  add(STONES[n % 4], new T.CylinderGeometry(0.075, 0.086, 0.35, 8), x, 0.205, z)
  box(CAP, 0.17, 0.045, 0.17, x, 0.38, z)
  for (const [dx, dz] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) box(STONES[(n + 2) % 4], 0.055, 0.055, 0.055, x + dx * 0.055, 0.425, z + dz * 0.055)
  if (sx === sz) {
    add(WOOD, new T.CylinderGeometry(0.011, 0.011, 0.36, 6), x, 0.605, z)
    add(GOLD, new T.OctahedronGeometry(0.028), x, 0.8, z)
    // cờ đuôi nheo, hai mặt, nằm trên đường chéo nên không chạm ô bên cạnh
    const flag = new T.BufferGeometry()
    const a = [0, 0.785, 0], b = [0, 0.58, 0], c = [-sx * 0.19, 0.685, -sz * 0.19]
    flag.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...b], 3))
    flag.computeVertexNormals()
    add('tint_primary', flag, x, 0, z)
  } else {
    add('tint_primary', new T.ConeGeometry(0.115, 0.19, 4).rotateY(pi / 4), x, 0.52, z)
    add(GOLD, new T.OctahedronGeometry(0.022), x, 0.63, z)
  }
  n++
}

const scene = new T.Scene()
let triangles = 0
const bounds = new T.Box3()
for (const [name, parts] of Object.entries(groups)) {
  const geo = mergeGeometries(parts)
  triangles += geo.attributes.position.count / 3
  geo.computeBoundingBox(); bounds.union(geo.boundingBox)
  scene.add(new T.Mesh(mergeVertices(geo), new T.MeshStandardMaterial({ name, vertexColors: true, roughness: 0.8, flatShading: true })))
}
// không lấn sang ô bên cạnh (bước ô 1.1), đứng trên mặt ô
assert(Math.max(-bounds.min.x, bounds.max.x, -bounds.min.z, bounds.max.z) <= 0.56, 'quá rộng')
assert(bounds.min.y >= -1e-6 && bounds.max.y <= 0.85, 'sai chiều cao')
assert(triangles <= 1500, 'quá số tam giác')

const data = new Uint8Array(await new GLTFExporter().parseAsync(scene, { binary: true }))
assert(data.length <= 131072, 'quá dung lượng')
const out = new URL('../../runtime/prop/barrier_wall/v1/', import.meta.url)
mkdirSync(out, { recursive: true })
writeFileSync(new URL('barrier_wall.glb', out), data)
console.log({ triangles, bytes: data.length, size: bounds.getSize(new T.Vector3()).toArray() })
