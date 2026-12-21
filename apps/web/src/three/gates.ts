// Cổng chuồng 3D. Chỉ vẽ: trạng thái khóa/mở do engine quyết định, model không tham gia va chạm hay chọn quân.
import * as THREE from 'three';
import { shapeTexture } from './fx';
import { loadRig } from './loaders';

export interface GateSpot {
  seat: number;
  color: number;
  /** giữa ranh giới ô trước cổng và bậc chuồng đầu tiên */
  pos: THREE.Vector3;
  /** các bậc chuồng theo thứ tự, để chạy luồng sáng */
  path: THREE.Vector3[];
  /** hướng +X của model quay về ô trên đường vòng; cánh cửa mở về phía chuồng */
  yaw: number;
}

interface Gate {
  spot: GateSpot;
  node: THREE.Object3D;
  mixer: THREE.AnimationMixer;
  clips: Map<string, THREE.AnimationClip>;
  materials: THREE.Material[];
  open: boolean;
  /** thời gian còn phải cập nhật mixer (giây); 0 = đứng yên, không tốn CPU */
  busy: number;
}

interface Spark { sprite: THREE.Sprite; from: THREE.Vector3; to: THREE.Vector3; delay: number; life: number; age: number }

export class HomeGates {
  private gates = new Map<number, Gate>();
  private sparks: Spark[] = [];
  private wanted = new Map<number, boolean>();
  private disposed = false;
  private rig: ReturnType<typeof loadRig> | null = null;

  constructor(private parent: THREE.Group, private spots: GateSpot[], private assetId: string) {}

  /** Đặt thẳng trạng thái (đầu trận, kết nối lại, tải ván đã lưu): không phát hoạt cảnh mở. */
  set(seats: number[], open: number[]) {
    for (const seat of seats) this.wanted.set(seat, open.includes(seat));
    void this.ensure().then(() => {
      for (const [seat, isOpen] of this.wanted) {
        const gate = this.gates.get(seat);
        if (gate && gate.open !== isOpen) this.play(gate, isOpen ? 'Gate_Open_Idle' : 'Gate_Closed_Idle', isOpen);
      }
    });
  }

  /** Hoạt cảnh mở cổng; `animate` false (giảm chuyển động) thì mở ngay. `particles`: thêm hạt sáng và luồng dẫn đường. */
  async open(seat: number, speed: number, animate: boolean, particles: boolean): Promise<number> {
    this.wanted.set(seat, true);
    await this.ensure();
    const gate = this.gates.get(seat);
    if (!gate || gate.open) return 0;
    if (!animate) { this.play(gate, 'Gate_Open_Idle', true); return 0; }
    this.play(gate, 'Gate_Open', true, speed);
    if (particles) this.burst(gate, speed);
    return (gate.clips.get('Gate_Open')?.duration ?? 0) / speed;
  }

  private ensure(): Promise<void> {
    this.rig ??= loadRig(this.assetId).catch((e) => { console.warn('[asset]', e); return null; });
    return this.rig.then((rig) => {
      if (!rig || this.disposed) return;
      for (const spot of this.spots) {
        if (this.gates.has(spot.seat) || !this.wanted.has(spot.seat)) continue;
        const node = rig.scene.clone(true);
        const materials: THREE.Material[] = [];
        const own = new Map<THREE.Material, THREE.MeshStandardMaterial>();
        node.traverse((o) => {
          const mesh = o as THREE.Mesh;
          if (!mesh.isMesh) return;
          mesh.castShadow = mesh.receiveShadow = true;
          const mat = mesh.material as THREE.MeshStandardMaterial;
          if (mat.name !== 'MAT_TeamColor' && mat.name !== 'MAT_Energy') return;
          let tint = own.get(mat);
          if (!tint) {
            tint = mat.clone();
            tint.color.set(spot.color);
            if (mat.name === 'MAT_Energy') tint.emissive.set(spot.color);
            own.set(mat, tint);
            materials.push(tint);
          }
          mesh.material = tint;
        });
        node.position.copy(spot.pos);
        node.rotation.y = spot.yaw;
        this.parent.add(node);
        const gate: Gate = { spot, node, mixer: new THREE.AnimationMixer(node), clips: new Map(rig.clips.map((c) => [c.name, c])), materials, open: false, busy: 0 };
        this.gates.set(spot.seat, gate);
        this.play(gate, 'Gate_Closed_Idle', false);
      }
    });
  }

  private play(gate: Gate, name: string, open: boolean, speed = 1) {
    gate.open = open;
    const clip = gate.clips.get(name);
    if (!clip) return;
    gate.mixer.stopAllAction();
    const action = gate.mixer.clipAction(clip);
    action.reset().setLoop(THREE.LoopOnce, 1);
    action.clampWhenFinished = true;
    action.timeScale = speed;
    action.play();
    // clip đứng yên: áp tư thế một lần rồi thôi
    gate.busy = name === 'Gate_Open' ? clip.duration / speed + 0.05 : 0;
    gate.mixer.update(0);
  }

  private burst(gate: Gate, speed: number) {
    const { pos, path, color } = gate.spot;
    const add = (from: THREE.Vector3, to: THREE.Vector3, delay: number, life: number, size: number) => {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: shapeTexture('star'), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      sprite.scale.setScalar(size);
      sprite.visible = false;
      this.parent.add(sprite);
      this.sparks.push({ sprite, from, to, delay: delay / speed, life: life / speed, age: 0 });
    };
    const lock = pos.clone().add(new THREE.Vector3(0, 0.3, 0));
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      add(lock, lock.clone().add(new THREE.Vector3(Math.cos(a) * 0.55, 0.2 + (i % 3) * 0.18, Math.sin(a) * 0.55)), 0.3, 0.6, 0.2);
    }
    // luồng sáng chạy dọc đường vào chuồng
    path.forEach((tile, i) => add(tile.clone().setY(pos.y + 0.22), tile.clone().setY(pos.y + 0.4), 0.55 + i * 0.09, 0.45, 0.55));
  }

  update(dt: number) {
    for (const gate of this.gates.values()) {
      if (gate.busy <= 0) continue;
      gate.busy -= dt;
      gate.mixer.update(dt);
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.age += dt;
      const k = (s.age - s.delay) / s.life;
      if (k < 0) continue;
      if (k >= 1) { s.sprite.removeFromParent(); s.sprite.material.dispose(); this.sparks.splice(i, 1); continue; }
      s.sprite.visible = true;
      s.sprite.position.lerpVectors(s.from, s.to, k);
      s.sprite.material.opacity = Math.sin(k * Math.PI);
    }
  }

  dispose() {
    this.disposed = true;
    for (const s of this.sparks) { s.sprite.removeFromParent(); s.sprite.material.dispose(); }
    this.sparks = [];
    for (const g of this.gates.values()) {
      g.mixer.stopAllAction();
      g.mixer.uncacheRoot(g.node);
      g.node.removeFromParent(); // hình học dùng chung với cache nên không giải phóng ở đây
      g.materials.forEach((m) => m.dispose());
    }
    this.gates.clear();
  }
}
