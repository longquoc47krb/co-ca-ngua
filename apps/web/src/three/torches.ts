// Đuốc góc bàn: lửa bập bùng, quầng sáng cộng màu, ánh sáng hắt cục bộ và tàn lửa.
// Model cho sẵn mỗi ngọn lửa một node `flame_1..n` (gốc ở chân lửa); mọi tài nguyên tạo một lần, mỗi khung chỉ đổi số.
import * as THREE from 'three';
import { EMBERS_PER_TORCH, flicker, type TorchTier } from './torchMath';

export interface TorchColors { glow: string; light: string; ember: string }

const MAX_EMBERS = EMBERS_PER_TORCH.high;
const noise = (i: number, k: number) => (Math.sin(i * 12.9898 + k * 78.233) * 43758.5453 % 1 + 1) % 1;

function dot(stops: [number, string][]): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [at, color] of stops) grad.addColorStop(at, color);
  g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

interface Torch { node: THREE.Object3D; base: THREE.Quaternion; material: THREE.MeshStandardMaterial | null; halo: THREE.Sprite; light: THREE.PointLight }

export class Torches {
  private torches: Torch[] = [];
  private embers: THREE.Points;
  private readonly tilt = new THREE.Quaternion();
  private readonly euler = new THREE.Euler();
  private readonly color: THREE.Color;
  private readonly haloMap = dot([[0, 'rgba(255,255,255,.85)'], [0.3, 'rgba(255,255,255,.35)'], [1, 'rgba(255,255,255,0)']]);
  private readonly emberMap = dot([[0, '#ffffff'], [0.4, 'rgba(255,255,255,.8)'], [1, 'rgba(255,255,255,0)']]);
  private tier: TorchTier = 'high';

  /** null nếu model không có node `flame_*` (bản đồ dùng model cũ): nơi gọi giữ cách bập bùng đơn giản. */
  static from(model: THREE.Object3D, colors: TorchColors, tier: TorchTier, still: boolean): Torches | null {
    const flames: THREE.Object3D[] = [];
    model.traverse((o) => { if (/^flame_\d+$/.test(o.name)) flames.push(o); });
    return flames.length ? new Torches(model, flames, colors, tier, still) : null;
  }

  private constructor(private model: THREE.Object3D, flames: THREE.Object3D[], colors: TorchColors, tier: TorchTier, private still: boolean) {
    this.color = new THREE.Color(colors.ember);
    for (const node of flames) {
      // mỗi ngọn một bản material để độ sáng đổi riêng
      let material: THREE.MeshStandardMaterial | null = null;
      node.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        material ??= (mesh.material as THREE.MeshStandardMaterial).clone();
        mesh.material = material;
        mesh.castShadow = false;
      });
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.haloMap, color: colors.glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      halo.position.copy(node.position).y += 0.45;
      // tầm ngắn: chỉ hắt lên trụ, tường và cỏ quanh góc, không đổi màu đêm của cả bàn
      const light = new THREE.PointLight(colors.light, 0, 4.2, 2);
      light.position.copy(node.position).y += 0.9;
      light.position.x *= 0.96; light.position.z *= 0.96;
      model.add(halo, light);
      this.torches.push({ node, base: node.quaternion.clone(), material, halo, light });
    }
    const n = this.torches.length * MAX_EMBERS;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    // cộng màu: màu tối dần về đen chính là tan dần
    this.embers = new THREE.Points(geo, new THREE.PointsMaterial({ map: this.emberMap, size: 0.24, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.embers.frustumCulled = false;
    model.add(this.embers);
    this.setTier(tier);
    this.update(0);
  }

  setTier(tier: TorchTier) {
    this.tier = tier;
    for (const t of this.torches) t.light.visible = tier === 'high';
    this.embers.visible = !this.still && EMBERS_PER_TORCH[tier] > 0;
  }

  /** Giảm chuyển động: lửa và quầng đứng yên, không tàn lửa. */
  setStill(still: boolean) {
    this.still = still;
    this.setTier(this.tier);
    this.update(0);
  }

  update(time: number) {
    const count = EMBERS_PER_TORCH[this.tier];
    const pos = this.embers.geometry.getAttribute('position') as THREE.BufferAttribute;
    const col = this.embers.geometry.getAttribute('color') as THREE.BufferAttribute;
    this.torches.forEach((t, i) => {
      const f = this.still ? { height: 1, width: 1, tiltX: 0, tiltZ: 0, glow: 1 } : flicker(i, time);
      t.node.scale.set(f.width, f.height, f.width);
      this.tilt.setFromEuler(this.euler.set(f.tiltX, 0, f.tiltZ));
      t.node.quaternion.copy(t.base).premultiply(this.tilt);
      if (t.material) t.material.emissiveIntensity = f.glow;
      t.halo.scale.setScalar((this.tier === 'low' ? 1.5 : 1.9) * (0.9 + f.glow * 0.1));
      (t.halo.material as THREE.SpriteMaterial).opacity = (this.tier === 'low' ? 0.4 : 0.55) * f.glow;
      t.light.intensity = 7 * f.glow;
      for (let k = 0; k < MAX_EMBERS; k++) {
        const j = i * MAX_EMBERS + k;
        if (this.still || k >= count) { col.setXYZ(j, 0, 0, 0); continue; }
        const life = (time * (0.45 + noise(j, 1) * 0.5) + noise(j, 2)) % 1;
        // bay lên, tản ra và trôi nhẹ theo gió về một phía
        pos.setXYZ(j,
          t.node.position.x + (noise(j, 3) - 0.5) * 0.45 * (0.4 + life) + life * life * 0.6 + Math.sin(time * 3 + j) * 0.05,
          t.node.position.y + 0.55 + life * (1.6 + noise(j, 4) * 1.1),
          t.node.position.z + (noise(j, 5) - 0.5) * 0.45 * (0.4 + life) + life * life * 0.2);
        const fade = Math.min(1, (1 - life) * 1.5);
        col.setXYZ(j, this.color.r * fade, this.color.g * fade, this.color.b * fade);
      }
    });
    pos.needsUpdate = true; col.needsUpdate = true;
  }

  dispose() {
    for (const t of this.torches) {
      t.halo.removeFromParent(); (t.halo.material as THREE.Material).dispose();
      t.light.removeFromParent(); t.light.dispose();
      t.material?.dispose();
    }
    this.embers.removeFromParent();
    this.embers.geometry.dispose(); (this.embers.material as THREE.Material).dispose();
    this.haloMap.dispose(); this.emberMap.dispose();
    this.torches = [];
  }
}
