// Kiểm tra trong game: dựng Board3D thật qua Vite, chụp cổng đóng, đang mở, đã mở, kèm tường thành.
// Chạy `pnpm --filter @ccn/web dev` rồi: node assets/source/A29/ingame.cjs
const path = require('path'), { chromium } = require('../../../node_modules/.pnpm/playwright@1.66.0/node_modules/playwright')
;(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  try {
    const p = await b.newPage({ viewport: { width: 1200, height: 900 } })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => { if (m.type() === 'error' || m.text().startsWith('[asset]')) errors.push(m.text()) })
    await p.goto('http://localhost:5173/')
    const shot = (name) => p.screenshot({ path: path.join(__dirname, name) })
    await p.evaluate(async () => {
      const { Board3D } = await import('/src/three/Board3D.ts')
      document.body.innerHTML = '<div style="position:fixed;inset:0"><canvas id="t" style="width:100%;height:100%"></canvas></div>'
      const looks = ['#e0453a', '#3b7de0', '#f2b632', '#3fae5a'].map((color) => ({ color, ink: '#ffffff', name: '' }))
      const board = (window.board = new Board3D(document.getElementById('t'), { mapId: 'san-dinh', winMinStep: 3, mySeat: 0, looks, pieceSources: {}, onPick() {} }))
      const L = board.map.loopLength
      board.setPieces([0, 1, 2, 3].flatMap((s) => [{ id: s * 4, seat: s, prog: L - 1 }, { id: s * 4 + 1, seat: s, prog: L }]), [0, 1, 2, 3])
      board.setGates([0, 1, 2, 3], [])
      board.setBarriers([{ tile: 2, owner: 1 }, { tile: 3, owner: 1 }, { tile: 4, owner: 1 }])
    })
    await p.waitForTimeout(12000)
    // cận cảnh cổng đỏ, chỉ giữ hai quân đỏ hai bên cổng
    const closeUp = () => p.evaluate(() => {
      const board = window.board, gate = board.gates.gates.get(0).spot.pos
      board.autoFit = false
      board.controls.minDistance = 1
      board.controls.target.copy(gate)
      board.camera.clearViewOffset()
      board.camera.position.set(gate.x + 2.2, 2.8, gate.z - 2.4)
    })
    await closeUp()
    await p.waitForTimeout(1500)
    await shot('ingame_closed.png')
    await p.evaluate(() => { window.board.openGate(0, 0.25, true) })
    await p.waitForTimeout(3000)
    await shot('ingame_opening.png')
    await p.evaluate(() => window.board.setGates([0, 1, 2, 3], [0, 1]))
    await p.waitForTimeout(4000)
    await shot('ingame_open.png')
    await p.evaluate(() => window.board.dispose())
    console.log(errors.length ? errors : 'không có lỗi')
  } finally { await b.close() }
})()
