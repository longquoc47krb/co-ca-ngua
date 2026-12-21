// Cảnh quanh bàn của một bản đồ: ba lớp ảnh nền (DOM, để GPU khỏi vẽ lại), đốm sáng bay và lửa bập bùng.
import type { ArenaDef } from '@ccn/engine';
import * as THREE from 'three';
import { imageUrl } from '../assets';
import { loadModel } from './loaders';

const LAYERS = ['far', 'mid', 'fore'] as const;
/** độ lệch tối đa (px) khi xoay camera; lớp càng gần càng trôi nhiều (≤ lề âm trong styles.css) */
const DRIFT = { far: 8, mid: 18, fore: 30 };
const MOTES = 70;

/** Dãy giả ngẫu nhiên cố định: cảnh giống nhau mọi lần mở. */
const noise = (i: number, k: number) => (Math.sin(i * 12.9898 + k * 78.233) * 43758.5453 % 1 + 1) % 1;

/** Bóng đổ dưới bàn và bụi cỏ, hoa, đá ven tường, để bàn nằm trên đồng cỏ chứ không lơ lửng. */
function groundDecor(spread: number): THREE.Group {
  const group = new THREE.Group();
  const edge = spread / 2 + 0.2;
  const shade = document.createElement('canvas'); shade.width = shade.height = 256;
  const g = shade.getContext('2d')!;
  g.filter = 'blur(18px)'; g.fillStyle = 'rgba(20, 16, 8, .62)'; g.fillRect(30, 34, 196, 196);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(edge * 2.6, edge * 2.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shade), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -0.56;
  group.add(shadow);

  const dummy = new THREE.Object3D();
  const scatter = (geo: THREE.BufferGeometry, colors: number[], count: number, seed: number, place: (i: number) => void) => {
    const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: true }), count);
    for (let i = 0; i < count; i++) {
      // rải theo bốn cạnh, ngay bên ngoài tường
      const along = (noise(i, seed) - 0.5) * edge * 2.1, out = edge + noise(i, seed + 1) * 0.75;
      const side = i % 4;
      dummy.position.set(side < 2 ? along : (side === 2 ? out : -out), -0.4, side < 2 ? (side === 0 ? out : -out) : along);
      dummy.rotation.set(0, noise(i, seed + 2) * Math.PI * 2, 0);
      dummy.scale.setScalar(0.6 + noise(i, seed + 3) * 0.8);
      place(i);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, new THREE.Color(colors[i % colors.length]));
    }
    group.add(mesh);
  };
  scatter(new THREE.IcosahedronGeometry(0.2, 1), [0x4f8f2b, 0x66a834, 0x3f7a28], 240, 1, () => { dummy.scale.y *= 0.75; });
  scatter(new THREE.DodecahedronGeometry(0.17, 0), [0x9a958a, 0x87837a, 0xaca595], 36, 7, () => { dummy.scale.y *= 0.65; });
  scatter(new THREE.IcosahedronGeometry(0.065, 0), [0xffffff, 0xf79ad3, 0xffd84d, 0xb59cff], 200, 13, () => { dummy.position.y = -0.1 + noise(dummy.position.x * 7, 3) * 0.14; });
  return group;
}

export class Scenery {
  private nodes: Partial<Record<(typeof LAYERS)[number], HTMLDivElement>> = {};
  private motes: THREE.Points | null = null;
  private flames: THREE.MeshStandardMaterial[] = [];
  private still = false;
  private disposed = false;
  private readonly host: HTMLElement;
  private readonly ground: THREE.Group;
  private foliage: THREE.Object3D | null = null;

  constructor(private canvas: HTMLCanvasElement, scene: THREE.Scene, def: NonNullable<ArenaDef['scene']>, spread: number, grow: number) {
    for (const name of LAYERS) {
      const node = document.createElement('div');
      node.className = `scenery scenery-${name}`;
      node.setAttribute('aria-hidden', 'true');
      this.nodes[name] = node;
      void imageUrl(def.layers[name]).then((url) => { if (url && !this.disposed) node.style.backgroundImage = `url("${url}")`; });
    }
    // biến CSS thay vì gán `top`, để màn dọc dùng được giá trị riêng
    if (def.lift !== undefined) this.nodes.far!.style.setProperty('--lift', `-${def.lift}%`);
    if (def.liftPortrait !== undefined) this.nodes.far!.style.setProperty('--lift-portrait', `-${def.liftPortrait}%`);
    // trong trận, cảnh trải kín cả màn hình phía sau HUD; nơi khác thì nằm trong khung của canvas
    this.host = canvas.closest<HTMLElement>('.match') ?? canvas.parentElement!;
    // thuộc tính data, không dùng class: React ghi đè className mỗi khi vẽ lại
    this.host.dataset.scenic = '';
    this.host.append(this.nodes.far!, this.nodes.mid!, this.nodes.fore!);
    this.ground = groundDecor(spread);
    scene.add(this.ground);
    if (def.wallDecor) void loadModel(def.wallDecor).then((model) => {
      if (!model || this.disposed) return;
      // có hình vẽ tay thì bỏ cỏ đá dựng bằng code, chỉ giữ bóng đổ
      for (const o of this.ground.children.filter((c) => c instanceof THREE.InstancedMesh)) { o.removeFromParent(); (o as THREE.InstancedMesh).geometry.dispose(); }
      model.scale.x *= grow; model.scale.z *= grow;
      this.foliage = model;
      scene.add(model);
    }).catch((e) => console.warn('[asset]', e));
    if (def.motes) {
      const pos = new Float32Array(MOTES * 3);
      // rải đều theo dãy giả ngẫu nhiên cố định, khỏi cần Math.random
      for (let i = 0; i < MOTES; i++) pos.set([((i * 0.618) % 1 - 0.5) * spread, 0.5 + ((i * 0.381) % 1) * 2.6, ((i * 0.757) % 1 - 0.5) * spread], i * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const dot = document.createElement('canvas'); dot.width = dot.height = 32;
      const g = dot.getContext('2d')!;
      const glow = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      glow.addColorStop(0, '#ffffff'); glow.addColorStop(0.35, 'rgba(255,255,255,.7)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = glow; g.fillRect(0, 0, 32, 32);
      this.motes = new THREE.Points(geo, new THREE.PointsMaterial({ color: def.motes, map: new THREE.CanvasTexture(dot), size: 0.16, transparent: true, depthWrite: false, opacity: 0.85 }));
      scene.add(this.motes);
    }
  }

  /** Material tên `fire` trong model (đuốc) được cho bập bùng. */
  addFlames(model: THREE.Object3D) {
    model.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (m?.name === 'fire' && !this.flames.includes(m)) this.flames.push(m);
    });
  }

  /** Chế độ nhẹ hoặc giảm chuyển động: nền đứng yên, không đốm sáng. */
  setStill(still: boolean) {
    this.still = still;
    if (this.motes) this.motes.visible = !still;
    if (still) for (const name of LAYERS) this.nodes[name]!.style.transform = '';
  }

  /** `turn`: góc xoay camera so với hướng ghế mình (radian). */
  update(time: number, turn: number) {
    if (this.still) return;
    const k = Math.sin(turn);
    for (const name of LAYERS) this.nodes[name]!.style.transform = `translateX(${(k * DRIFT[name]).toFixed(1)}px)`;
    if (this.motes) {
      this.motes.rotation.y = time * 0.03;
      this.motes.position.y = Math.sin(time * 0.6) * 0.2;
    }
    this.flames.forEach((m, i) => { m.emissiveIntensity = 1 + Math.sin(time * 9 + i) * 0.18 + Math.sin(time * 23 + i * 2) * 0.1; });
  }

  dispose() {
    this.disposed = true;
    for (const name of LAYERS) this.nodes[name]!.remove();
    delete this.host.dataset.scenic;
    this.ground.removeFromParent();
    this.foliage?.removeFromParent();
    this.ground.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.geometry.dispose();
      const mat = m.material as THREE.MeshBasicMaterial;
      mat.map?.dispose(); mat.dispose();
    });
    if (this.motes) {
      (this.motes.material as THREE.PointsMaterial).map?.dispose();
      (this.motes.material as THREE.Material).dispose();
      this.motes.geometry.dispose();
      this.motes.removeFromParent();
    }
  }
}
