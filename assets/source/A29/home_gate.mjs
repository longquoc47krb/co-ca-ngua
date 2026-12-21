// prop.home_gate: cổng chuồng hai cánh, kèm 4 clip. Chạy: node assets/source/A29/home_gate.mjs
import * as T from '../../../apps/web/node_modules/three/build/three.module.js'
import { RoundedBoxGeometry } from '../../../apps/web/node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { GLTFExporter } from '../../../apps/web/node_modules/three/examples/jsm/exporters/GLTFExporter.js'
import { mergeGeometries, mergeVertices } from '../../../apps/web/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

globalThis.FileReader = class {
  async readAsArrayBuffer(blob) { this.result = await blob.arrayBuffer(); this.onloadend() }
}

const pi = Math.PI
const mat = (name, color, extra = {}) => new T.MeshStandardMaterial({ name, color, vertexColors: true, roughness: 0.75, ...extra })
const M = {
  stone: mat('MAT_Stone', 0xa89f8b, { roughness: 0.9, flatShading: true }),
  gold: mat('MAT_Gold', 0xe7a340, { metalness: 0.45, roughness: 0.38 }),
  door: mat('MAT_Door', 0x7a4a26),
  team: mat('MAT_TeamColor', 0xffffff, { side: T.DoubleSide }),
  energy: mat('MAT_Energy', 0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6, roughness: 0.25 }),
  lock: mat('MAT_Lock', 0x3b3f4a, { metalness: 0.6, roughness: 0.4 }),
}

/** Một node gồm các khối, gộp theo material. Màu đỉnh tối dần xuống chân (giả ambient occlusion). */
function node(name, parts, x = 0, y = 0, z = 0) {
  const group = new T.Group()
  group.name = name
  group.position.set(x, y, z)
  const by = new Map()
  for (const [m, geo] of parts) by.set(m, [...(by.get(m) ?? []), geo.index ? geo.toNonIndexed() : geo])
  for (const [m, geos] of by) {
    for (const g of geos) {
      g.deleteAttribute('uv')
      const pos = g.attributes.position, c = new Float32Array(pos.count * 3)
      for (let i = 0; i < pos.count; i++) c.fill(Math.min(1, 0.62 + ((pos.getY(i) + y) / 0.3) * 0.38), i * 3, i * 3 + 3)
      g.setAttribute('color', new T.BufferAttribute(c, 3))
    }
    const mesh = new T.Mesh(mergeVertices(mergeGeometries(geos)), M[m])
    mesh.name = `${name}_${M[m].name}`
    group.add(mesh)
  }
  return group
}
const box = (w, h, d, x, y, z) => new T.BoxGeometry(w, h, d).translate(x, y, z)
const round = (w, h, d, x, y, z, r = 0.015) => new RoundedBoxGeometry(w, h, d, 1, r).translate(x, y, z)

const root = new T.Group()
root.name = 'Gate_Root'
const POST = 0.5, HINGE = 0.43

// ngưỡng cửa
root.add(node('Gate_Frame', [
  ['stone', box(0.15, 0.025, 1.14, 0, 0.0125, 0)],
  ['gold', box(0.018, 0.012, 0.86, 0.062, 0.03, 0)],
  ['gold', box(0.018, 0.012, 0.86, -0.062, 0.03, 0)],
]))

for (const [side, s] of [['L', -1], ['R', 1]]) {
  const z = s * POST
  root.add(node(`Gate_Pillar_${side}`, [
    ['stone', round(0.17, 0.08, 0.17, 0, 0.04, z)],
    ['stone', round(0.13, 0.42, 0.13, 0, 0.28, z)],
    ['stone', round(0.17, 0.055, 0.17, 0, 0.515, z)],
    ['gold', box(0.142, 0.022, 0.142, 0, 0.1, z)],
    ['gold', box(0.142, 0.022, 0.142, 0, 0.465, z)],
    // bốn chấu giữ tinh thể
    ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([dx, dz]) => ['gold', new T.ConeGeometry(0.018, 0.075, 4).translate(dx * 0.055, 0.575, z + dz * 0.055)]),
  ]))
}

// cánh cửa: gốc node nằm đúng bản lề, cánh vươn vào giữa cổng
for (const [side, s] of [['L', -1], ['R', 1]]) {
  const into = -s, at = (d) => into * d
  const planks = [0, 1, 2, 3].map((i) => ['door', box(0.04, 0.34 + (i === 3 ? 0.05 : i * 0.012), 0.098, 0, 0.045 + (0.34 + (i === 3 ? 0.05 : i * 0.012)) / 2, at(0.052 + i * 0.104))])
  root.add(node(`Gate_Door_${side}`, [
    ...planks,
    ['team', box(0.052, 0.085, 0.4, 0, 0.215, at(0.212))],
    ['gold', box(0.058, 0.028, 0.42, 0, 0.11, at(0.21))],
    ['gold', box(0.058, 0.028, 0.42, 0, 0.33, at(0.21))],
    ['gold', new T.CylinderGeometry(0.022, 0.022, 0.4, 8).translate(0, 0.23, at(0.012))],
    ...[0.11, 0.33].map((y) => ['gold', new T.SphereGeometry(0.02, 8, 6).translate(0.034, y, at(0.37))]),
  ], 0, 0, s * HINGE))
}

// ổ khóa trước hai cánh (mặt +X)
const shackle = new T.TorusGeometry(0.05, 0.016, 6, 12, pi).rotateY(pi / 2).translate(0, 0.055, 0)
root.add(node('Gate_Lock', [
  ['lock', round(0.05, 0.12, 0.14, 0, -0.01, 0, 0.022)],
  ['gold', shackle],
  ['gold', new T.TorusGeometry(0.032, 0.008, 5, 14).rotateY(pi / 2).translate(0.027, -0.005, 0)],
  ['energy', new T.OctahedronGeometry(0.024).translate(0.028, -0.005, 0)],
], 0.065, 0.24, 0))

// huy hiệu hai trụ: khiên màu đội viền vàng
const shield = (w, h) => new T.ShapeGeometry(new T.Shape([[-w, h], [w, h], [w, -h * 0.2], [0, -h], [-w, -h * 0.2]].map((p) => new T.Vector2(...p))))
root.add(node('Gate_Emblem', [-1, 1].flatMap((s) => [1, -1].flatMap((face) => [
  ['gold', shield(0.052, 0.082).rotateY((face * pi) / 2).translate(face * 0.068, 0.3, s * POST)],
  ['team', shield(0.038, 0.064).rotateY((face * pi) / 2).translate(face * 0.071, 0.302, s * POST)],
]))))

// tinh thể trên đỉnh trụ
const energy = new T.Group()
energy.name = 'Gate_Energy'
for (const [side, s] of [['L', -1], ['R', 1]]) energy.add(node(`Gate_Energy_${side}`, [['energy', new T.OctahedronGeometry(0.058).scale(1, 1.45, 1)]], 0, 0.625, s * POST))
root.add(energy)

// ---------- animation ----------
const OPEN = 100 // độ; hai cánh mở về phía chuồng (-X)
const ease = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2)
const span = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)))
/** `pose(t)` → { angle (độ), lock (cỡ), shake (độ), glow (cỡ tinh thể) } */
function clip(name, seconds, pose) {
  const n = Math.max(2, Math.round(seconds * 30)) + 1
  const times = Array.from({ length: n }, (_, i) => (i * seconds) / (n - 1))
  const poses = times.map(pose)
  const quat = (node_, deg) => new T.QuaternionKeyframeTrack(`${node_}.quaternion`, times, poses.flatMap((p) => new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), (deg(p) * pi) / 180).toArray()))
  const scale = (node_, k) => new T.VectorKeyframeTrack(`${node_}.scale`, times, poses.flatMap((p) => [k(p), k(p), k(p)]))
  return new T.AnimationClip(name, seconds, [
    quat('Gate_Door_L', (p) => -p.angle + p.shake),
    quat('Gate_Door_R', (p) => p.angle - p.shake),
    scale('Gate_Lock', (p) => p.lock),
    new T.QuaternionKeyframeTrack('Gate_Lock.quaternion', times, poses.flatMap((p) => new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), (p.shake * 4 * pi) / 180).toArray())),
    scale('Gate_Energy_L', (p) => p.glow),
    scale('Gate_Energy_R', (p) => p.glow),
  ])
}
const breathe = (t, s) => 1 + Math.sin((t / s) * pi * 2) * 0.07
const clips = [
  clip('Gate_Closed_Idle', 2, (t) => ({ angle: 0, lock: 1, shake: 0, glow: breathe(t, 2) })),
  clip('Gate_Open', 1.2, (t) => ({
    shake: t < 0.2 ? Math.sin(t * 95) * 1.6 * (1 - t / 0.2) : 0,
    lock: t < 0.2 ? 1 : t < 0.26 ? 1 + 0.18 * span(t, 0.2, 0.26) : Math.max(0.001, 1.18 * (1 - ease(span(t, 0.26, 0.4)))),
    angle: t < 1 ? (OPEN + 2.5) * ease(span(t, 0.4, 1)) : OPEN + 2.5 * (1 - ease(span(t, 1, 1.2))),
    glow: 1 + Math.sin(span(t, 0, 0.6) * pi) * 0.7,
  })),
  clip('Gate_Open_Idle', 2, (t) => ({ angle: OPEN, lock: 0.001, shake: 0, glow: breathe(t, 2) })),
  clip('Gate_Close', 0.9, (t) => ({ angle: OPEN * (1 - ease(span(t, 0, 0.6))), lock: Math.max(0.001, ease(span(t, 0.6, 0.9))), shake: 0, glow: 1 })),
]

let triangles = 0
root.traverse((o) => { if (o.isMesh) triangles += o.geometry.index.count / 3 })
const size = new T.Box3().setFromObject(root).getSize(new T.Vector3())
assert(triangles >= 800 && triangles <= 2000, `tam giác: ${triangles}`)
assert(size.y <= 0.75 && size.z <= 1.2 && size.x <= 0.22, `kích thước: ${size.toArray()}`)
const scene = new T.Scene()
scene.add(root)
const data = new Uint8Array(await new GLTFExporter().parseAsync(scene, { binary: true, animations: clips }))
assert(data.length < 300 * 1024, `dung lượng: ${data.length}`)
const out = new URL('../../runtime/prop/home_gate/v1/', import.meta.url)
mkdirSync(out, { recursive: true })
writeFileSync(new URL('home_gate.glb', out), data)
console.log({ triangles, bytes: data.length, size: size.toArray().map((v) => +v.toFixed(3)), clips: clips.map((c) => `${c.name} ${c.duration}s`) })
