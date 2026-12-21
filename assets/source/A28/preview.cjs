// Ảnh xem thử: ba ô liền nhau, hai góc nhìn. Chạy: node assets/source/A28/preview.cjs
const fs = require('fs'), path = require('path'), { chromium } = require('../../../node_modules/.pnpm/playwright@1.66.0/node_modules/playwright')
const root = path.resolve(__dirname, '../../..')
const html = `<canvas id=c width=1400 height=600></canvas><script type="importmap">{"imports":{"three":"/apps/web/node_modules/three/build/three.module.js"}}</script>
<script type="module">
import * as T from 'three'
import { GLTFLoader } from '/apps/web/node_modules/three/examples/jsm/loaders/GLTFLoader.js'
const r = new T.WebGLRenderer({ canvas: c, antialias: true }); r.shadowMap.enabled = true; r.setScissorTest(true)
const scene = new T.Scene(); scene.background = new T.Color(0x0b3f33)
scene.add(new T.HemisphereLight(0xfff4e0, 0x2a3a4a, 0.85))
const sun = new T.DirectionalLight(0xfff0d8, 1.7); sun.position.set(7, 15, 6); sun.castShadow = true; scene.add(sun)
const floor = new T.Mesh(new T.BoxGeometry(7, .1, 3), new T.MeshStandardMaterial({ color: 0x2f5d50 })); floor.position.y = -.05; floor.receiveShadow = true; scene.add(floor)
const wall = (await new GLTFLoader().loadAsync('/assets/runtime/prop/barrier_wall/v1/barrier_wall.glb')).scene
for (let i = -2; i <= 2; i++) {
  const tile = new T.Mesh(new T.BoxGeometry(.94, .14, .94), new T.MeshStandardMaterial({ color: 0xf4ead0 })); tile.position.set(i * 1.1, .07, 0); tile.receiveShadow = true; scene.add(tile)
  if (Math.abs(i) === 2) continue
  const node = wall.clone(true); node.position.set(i * 1.1, .14, 0)
  const color = [0xe0453a, 0x3b7de0, 0xf2b632][i + 1]
  node.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; if (o.material.name === 'tint_primary') { o.material = o.material.clone(); o.material.color.set(color) } })
  scene.add(node)
}
// khối thế chỗ quân đồng đội: đế 0.72, cao 1
const piece = new T.Mesh(new T.CylinderGeometry(.14, .34, 1, 20), new T.MeshStandardMaterial({ color: 0xf3efe2 })); piece.position.set(1.1, .64, 0); piece.castShadow = true; scene.add(piece)
for (const [x, polar, az] of [[0, .82, .5], [700, .35, 0]]) {
  const cam = new T.PerspectiveCamera(32, 700 / 600, .1, 100), d = 9
  cam.position.set(Math.sin(polar) * Math.sin(az) * d, Math.cos(polar) * d, Math.sin(polar) * Math.cos(az) * d); cam.lookAt(0, .2, 0)
  r.setViewport(x, 0, 700, 600); r.setScissor(x, 0, 700, 600); r.render(scene, cam)
}
window.done = c.toDataURL()
</script>`
;(async () => {
  const b = await chromium.launch()
  try {
    const p = await b.newPage()
    p.on('pageerror', (e) => console.error(e.message))
    await p.route('http://preview/**', (route) => {
      const u = new URL(route.request().url()).pathname
      route.fulfill(u === '/' ? { contentType: 'text/html', body: html } : { contentType: u.endsWith('.js') ? 'text/javascript' : 'model/gltf-binary', body: fs.readFileSync(path.join(root, u)) })
    })
    await p.goto('http://preview/')
    await p.waitForFunction(() => window.done, null, { timeout: 30000 })
    fs.writeFileSync(path.join(__dirname, 'preview.png'), Buffer.from((await p.evaluate(() => window.done)).split(',')[1], 'base64'))
  } finally { await b.close() }
})()
