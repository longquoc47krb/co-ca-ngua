import { getGfx, startLow, weakDevice } from '../quality';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ARENAS, TEAM_ASSETS, arenaId, getMap, progPosition, symbolOfSeat, teamArtOf, teamIdentityOf, tileIndex, type PieceSource, type MapDef, type Seat, type ArenaDef, type SeatLook } from '@ccn/engine';
import { THEME } from '../theme';
import { prefersReducedMotion } from '../cinematic/settings';
import { Scenery } from './scenery';
import { torchTier } from './torchMath';
import { Torches } from './torches';
import { HomeGates } from './gates';
import { createAura, createFx, loadStatusIcons, shapeTexture, statusTexture } from './fx';
import { loadBadgeTexture, loadEmoteTextures, loadFrameTexture, loadRawFrameTexture, loadModel, loadPieceTextures, loadSharedEmoteTextures, loadSheet, loadTexture, type Sheet } from './loaders';

/** màu ghế của bàn đang hiện (mỗi lúc chỉ có một bàn), đặt trong constructor */
const SEAT_HEX = [0, 0, 0, 0];

const K = 1.1; // khoảng cách giữa các ô (đơn vị thế giới)
const BASE_SIZE = 13; // cỡ lưới mà model bàn được dựng theo
const TILE_Y = 0.16;

interface Tween { t: number; dur: number; update: (k: number) => void; done: () => void; ease?: (k: number) => number }
const easeInOut = (k: number) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);

interface PieceView {
  id: number; seat: Seat; group: THREE.Group; prog: number; heading: number; base: THREE.Mesh;
  ring: THREE.Mesh;
  /** mũi tên trên đầu quân đi được */
  arrow: THREE.Sprite;
  /** có khi asset sprite đã nạp; không có thì dùng hình dựng sẵn */
  sprite?: { node: THREE.Sprite; textures: [THREE.Texture, THREE.Texture]; flipped: boolean };
  /** biểu cảm đang thay tạm hình quân */
  mood?: { textures: [THREE.Texture, THREE.Texture]; until: number };
}
const SPRITE_SIZE = 1.25; // canvas 512 cho quân cao ~1 đơn vị
const ARROW_Y = 1.5; // ngay trên tai ngựa

/** Mũi tên chỉ xuống, màu ghế, viền trắng và viền tối để nổi trên mọi nền. */
const arrowTextures = new Map<number, THREE.Texture>();
function arrowTexture(color: number): THREE.Texture {
  let t = arrowTextures.get(color);
  if (t) return t;
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128;
  const g = canvas.getContext('2d')!;
  g.beginPath();
  for (const [i, [x, y]] of [[42, 14], [86, 14], [86, 58], [112, 58], [64, 114], [16, 58], [42, 58]].entries()) g[i ? 'lineTo' : 'moveTo'](x, y);
  g.closePath();
  g.lineJoin = 'round';
  g.strokeStyle = '#1c1206'; g.lineWidth = 20; g.stroke();
  g.strokeStyle = '#ffffff'; g.lineWidth = 10; g.stroke();
  g.fillStyle = `#${color.toString(16).padStart(6, '0')}`; g.fill();
  t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace;
  arrowTextures.set(color, t);
  return t;
}
export type Mood = 'laugh' | 'joy' | 'cool' | 'angry' | 'cry' | 'thumbs_up' | 'fire' | 'horse';
/** Phần bàn cờ có model riêng; chưa có model thì giữ hình dựng sẵn. */
type Part = 'path' | 'safe' | 'spawn' | 'gate' | 'home' | 'yard' | 'center' | 'corner';
interface Slot { pos: THREE.Vector3; owner?: Seat; turn?: number }
/** nền xanh tre của giao diện, hiện khi chưa có ảnh trời */
const BACKDROP = 0x0b3f33;
const PART_ASSET: Record<Part, keyof typeof THEME.assets> = {
  path: 'tilePath', safe: 'tileSafe', spawn: 'tileSpawn', gate: 'tileGate', home: 'tileHome', yard: 'yard', center: 'centerEmblem', corner: 'cornerDecor',
};

/** Bản sao của model, material `tint_primary` mang màu ghế. */
function tinted(model: THREE.Object3D, owner: Seat | undefined): THREE.Object3D {
  const node = model.clone(true);
  if (owner === undefined) return node;
  node.traverse((o) => {
    const mesh = o as THREE.Mesh;
    const mat = mesh.material as THREE.MeshStandardMaterial | undefined;
    if (mat?.name !== 'tint_primary') return;
    const own = mat.clone(); own.color.set(SEAT_HEX[owner]);
    mesh.material = own;
  });
  return node;
}

export interface BoardOptions {
  mapId: string;
  /** bản đồ (cảnh chơi); bỏ trống là mặc định */
  arena?: string;
  winMinStep: number;
  mySeat: Seat;
  /** màu 4 ghế, theo áo người chơi chọn */
  looks: SeatLook[];
  /** hình quân của mỗi ghế theo thứ tự ưu tiên; dùng cái đầu tiên tải được */
  pieceSources: Partial<Record<Seat, PieceSource[]>>;
  /** trận có vật phẩm: nạp model hộp và bẫy */
  items?: boolean;
  onPick: (pieceId: number) => void;
  /** chọn một phương án đặt bằng cách chạm ô trên bàn (vùng cấm của Mộc) */
  onTileChoice?: (value: number) => void;
  /** chạm vào một quân không phải mục tiêu hợp lệ: xem hiệu ứng đang dính */
  /** rê chuột vào / nhấn giữ một quân (null = rời đi): xem hiệu ứng đang dính; (x, y) là tọa độ màn hình */
  onInspect?: (pieceId: number | null, x: number, y: number) => void;
  onQuality?: (low: boolean) => void;
  /** trận 2v2: vẽ vòng đội, huy hiệu đội, ký hiệu người chơi và cờ đội */
  teams?: boolean;
  /** biểu tượng Tứ Linh mỗi đội đã chọn */
  emblems?: [string | null, string | null];
}

function shade(hex: number, f: number): THREE.Color {
  const c = new THREE.Color(hex);
  return f >= 0 ? c.lerp(new THREE.Color(0xffffff), f) : c.lerp(new THREE.Color(0x000000), -f);
}

function starShape(r: number): THREE.Shape {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.45;
    const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
    if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

/** Hình đầu ngựa nhìn nghiêng, đùn thành khối low-poly (đơn vị ~ 1 = chiều cao quân) */
function horseShape(): THREE.Shape {
  const pts: [number, number][] = [
    [-0.17, 0.0], [-0.21, 0.30], [-0.15, 0.50], [-0.13, 0.66], [-0.05, 0.60], [0.0, 0.80], [0.05, 0.62],
    [0.15, 0.58], [0.30, 0.38], [0.36, 0.30], [0.33, 0.21], [0.20, 0.24], [0.12, 0.28], [0.12, 0.12], [0.20, 0.0],
  ];
  const s = new THREE.Shape();
  pts.forEach(([x, y], i) => (i === 0 ? s.moveTo(x, y) : s.lineTo(x, y)));
  s.closePath();
  return s;
}
const HORSE_GEO = (() => {
  const g = new THREE.ExtrudeGeometry(horseShape(), { depth: 0.2, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.03, bevelSegments: 1 });
  g.translate(0, 0, -0.1);
  return g;
})();
const MANE_GEO = (() => {
  const s = new THREE.Shape();
  s.moveTo(-0.14, 0.62); s.lineTo(-0.24, 0.40); s.lineTo(-0.22, 0.12); s.lineTo(-0.17, 0.02); s.lineTo(-0.13, 0.30); s.lineTo(-0.09, 0.60); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.26, bevelEnabled: false });
  g.translate(0, 0, -0.13);
  return g;
})();

function placeholderBox(): THREE.Object3D {
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), new THREE.MeshStandardMaterial({ color: 0xd2452f, roughness: 0.5, flatShading: true }));
  m.position.y = 0.21;
  const g = new THREE.Group(); g.add(m);
  return g;
}
/** bốn chông nhỏ ở góc ô, màu của chủ bẫy, không bị quân đứng giữa che hết */
function placeholderTrap(color: number): THREE.Object3D {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.4, flatShading: true });
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 4), mat);
    c.position.set(x * 0.32, 0.11, z * 0.32);
    g.add(c);
  }
  return g;
}

function patternMesh(seat: number): THREE.Object3D {
  const g = new THREE.Group();
  const dark = seat === 2;
  const mat = new THREE.MeshStandardMaterial({ color: dark ? 0x3a2a00 : 0xffffff, roughness: 0.5, flatShading: true });
  if (seat === 0) {
    for (const rot of [Math.PI / 4, -Math.PI / 4]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 0.045), mat);
      b.rotation.y = rot; g.add(b);
    }
  } else if (seat === 1) {
    for (const [x, z] of [[-0.065, 0.04], [0.065, 0.04], [0, -0.07]]) {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), mat);
      d.position.set(x, 0.01, z); d.scale.y = 0.6; g.add(d);
    }
  } else if (seat === 2) {
    const st = new THREE.Mesh(new THREE.ExtrudeGeometry(starShape(0.11), { depth: 0.03, bevelEnabled: false }), mat);
    st.rotation.x = -Math.PI / 2; g.add(st);
  } else {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 6), mat);
    leaf.scale.set(1, 0.3, 0.55); leaf.rotation.y = Math.PI / 5; g.add(leaf);
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.025, 0.02), mat);
    stem.position.set(-0.1, 0, 0.05); stem.rotation.y = Math.PI / 5; g.add(stem);
  }
  return g;
}

function buildPiece(seat: Seat): { group: THREE.Group; base: THREE.Mesh } {
  const color = SEAT_HEX[seat];
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, flatShading: true });
  const dark = new THREE.MeshStandardMaterial({ color: shade(color, -0.35), roughness: 0.7, flatShading: true });
  const group = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.36, 0.14, 16), mat);
  base.position.y = 0.07; base.castShadow = true; base.receiveShadow = true;
  group.add(base);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.1, 12), dark);
  collar.position.y = 0.19; collar.castShadow = true; group.add(collar);
  const horse = new THREE.Group();
  const head = new THREE.Mesh(HORSE_GEO, mat); head.castShadow = true;
  const mane = new THREE.Mesh(MANE_GEO, dark); mane.castShadow = true;
  horse.add(head, mane);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 4), new THREE.MeshBasicMaterial({ color: 0x111111 }));
  eye.position.set(0.17, 0.5, 0.115); const eye2 = eye.clone(); eye2.position.z = -0.115; horse.add(eye, eye2);
  horse.position.y = 0.22; horse.scale.setScalar(0.95);
  group.add(horse);
  const med = patternMesh(seat);
  med.position.set(-0.17, 0.155, 0.1);
  group.add(med);
  group.userData.horse = horse;
  return { group, base };
}

export class Board3D {
  readonly map: MapDef;
  /** bàn lớn hơn lưới gốc bao nhiêu lần */
  private grow = 1;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private world = new THREE.Group();
  private pieces = new Map<number, PieceView>();
  /** lớp nhận diện 2v2 */
  private teamTex = new Map<string, Promise<THREE.Texture | null>>();
  private teamFlags = new THREE.Group();
  private targetMarks = new Map<number, THREE.Sprite>();
  private markTime = 0;
  private tweens: Tween[] = [];
  /** quân sắp bị đá: không xếp chung ô với quân vừa tới, để không quân nào bị thu nhỏ trước khi đá */
  private leaving = new Set<number>();
  /** quân ngủ vì Đóng Băng: hiện tinh thể thay cho Zz */
  private frozen = new Set<number>();
  /** quân đang được đi lùi: vòng nước xoay dưới chân */
  private reversing = new Map<number, THREE.Group>();
  private raf = 0;
  private last = performance.now();
  private resizeObs: ResizeObserver;
  private autoFit = true;
  private fitted: { dist: number; az: number; polar: number; size: string } | null = null;
  private legal = new Set<number>();
  private tileChoices: { value: number; tiles: number[]; center: number }[] | null = null;
  private choicePreview: number | null = null;
  private choiceMarks = new THREE.Group();
  private ghost = new THREE.Group();
  private ghostRing: THREE.Mesh;
  private selected: number | null = null;
  private yardGlow: THREE.Mesh[] = [];
  private dice = [new THREE.Group(), new THREE.Group()];
  private tableMeshes: THREE.Object3D[] = [];
  private slots = {} as Record<Part, Slot[]>;
  private stand = {} as Record<Part, THREE.Object3D[]>;
  private emotes: (Partial<Record<Mood, [THREE.Texture, THREE.Texture]>> | null)[] = [];
  private pieceTextures: ([THREE.Texture, THREE.Texture] | null)[] = [];
  private captureSheet: Sheet | null = null;
  private fxSheets = new Map<string, Promise<Sheet | null>>();
  private skillSheet: Sheet | null = null;
  private shieldSheet: Sheet | null = null;
  private shielded = new Set<number>();
  private sleeping = new Set<number>();
  private sleepMarks = new Map<number, THREE.Sprite>();
  private sleepTex: THREE.Texture | null = null;
  private shieldFx = new Map<number, { node: THREE.Sprite; map: THREE.Texture | null }>();
  private statuses: { pieceId: number; kind: string; turns?: number; amount?: number }[] = [];
  private statusMarks: THREE.Sprite[] = [];
  private auras: NonNullable<ReturnType<typeof createAura>>[] = [];
  private trail: { pieceId: number; name: string; next: number } | null = null;
  /** sprite hoạt hình lặp (quầng duy trì), chạy trong vòng lặp */
  private loops = new Set<{ map: THREE.Texture; sheet: Sheet; node: THREE.Sprite | THREE.Mesh<THREE.BufferGeometry, THREE.Material> }>();
  private statusEpoch = 0;
  private badges: (THREE.Texture | null)[] = [];
  private boxModel: THREE.Object3D = placeholderBox();
  private trapModel: THREE.Object3D | null = null;
  private itemTiles: { tile: number; status: string }[] = [];
  private crates: THREE.Object3D[] = [];
  private itemSheets: { pickup: Sheet | null; respawn: Sheet | null } = { pickup: null, respawn: null };
  private shadowTex: THREE.Texture | null = null;
  private trapList: { tile: number; owner: Seat }[] = [];
  private boxes = new THREE.Group();
  private traps = new THREE.Group();
  private roots = new THREE.Group();
  private barrierGroup = new THREE.Group();
  private barrierEpoch = 0;
  private wallModel: Promise<THREE.Object3D | null> | null = null;
  private gates: HomeGates;
  /** bản đồ của trận: asset thay cho theme gốc và cảnh xung quanh */
  private readonly arena: ArenaDef;
  private readonly assetIds: typeof THEME.assets;
  private scenery: Scenery | null = null;
  private torches: Torches | null = null;
  private homeAzimuth = 0;
  private rootEpoch = 0;
  private disposed = false;
  private diceTex: THREE.CanvasTexture[] = [];
  private diceHome = new THREE.Vector3(0, 0.55, 0);
  private ray = new THREE.Raycaster();
  private ptr = new THREE.Vector2();
  private downAt: [number, number] | null = null;
  private time = 0;
  private slow = 0;
  private lowQ = false;
  private activeSeat: Seat | null = null;
  private shakeT = 0;
  private shakeAmp = 0.14;

  constructor(private canvas: HTMLCanvasElement, private opts: BoardOptions) {
    void loadStatusIcons().then((changed) => { if (changed) this.refreshStatuses(); });
    opts.looks.forEach((l, seat) => { SEAT_HEX[seat] = new THREE.Color(l.color).getHex(); });
    this.map = getMap(opts.mapId);
    this.arena = ARENAS[arenaId(opts.arena)];
    this.assetIds = { ...THEME.assets, ...this.arena.assets };
    this.grow = this.map.size / BASE_SIZE;
    const low = startLow();
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !low, alpha: !!this.arena.scene, powerPreference: low ? 'default' : 'high-performance' });
    this.renderer.setPixelRatio(low ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !low;
    if (low) { this.lowQ = true; this.opts.onQuality?.(true); }
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    // giao diện có ảnh nền riêng thì canvas trong suốt, không sương mù
    if (this.arena.scene) {
      this.renderer.setClearColor(0x000000, 0);
      this.scenery = new Scenery(canvas, this.scene, this.arena.scene, this.map.size * K + 3, this.grow);
      this.scenery.setStill(low || prefersReducedMotion());
    } else {
      this.scene.background = new THREE.Color(BACKDROP);
      this.scene.fog = new THREE.Fog(BACKDROP, 28 * this.grow, 60 * this.grow);
    }
    // cảnh có nền vẽ: ống kính hẹp hơn để bớt phối cảnh, bàn trông to và vuông vức
    this.camera = new THREE.PerspectiveCamera(this.arena.scene ? 27 : 38, 1, 0.1, 140);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enablePan = false;
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 9;
    this.controls.maxDistance = 26 * this.grow;
    this.controls.minPolarAngle = 0.25;
    this.controls.maxPolarAngle = 1.28;
    this.controls.rotateSpeed = 0.7;
    this.controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE };

    this.scene.add(this.world);
    this.world.add(this.boxes, this.traps, this.roots, this.barrierGroup);
    this.buildLights();
    this.buildBoard();
    this.gates = new HomeGates(this.world, ([0, 1, 2, 3] as Seat[]).map((seat) => {
      const path = this.map.players[seat].homePos.map((g) => this.worldOf(g));
      const out = this.worldOf(this.map.tiles[tileIndex(this.map, seat, this.map.loopLength - 1)].pos);
      const pos = out.clone().add(path[0]).multiplyScalar(0.5).setY(0.06);
      return { seat, color: SEAT_HEX[seat], pos, path, yaw: Math.atan2(-(out.z - path[0].z), out.x - path[0].x) };
    }), this.assetIds.homeGate);
    for (const die of this.dice) {
      die.add(this.buildDice());
      die.position.copy(this.diceHome);
      die.visible = false;
      this.world.add(die);
    }
    this.ghostRing = new THREE.Mesh(
      new THREE.RingGeometry(0.34, 0.5, 28),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, side: THREE.DoubleSide }),
    );
    this.ghostRing.rotation.x = -Math.PI / 2;
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.3, 1.1, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }),
    );
    beam.position.y = 0.55;
    this.ghost.add(this.ghostRing, beam);
    this.ghost.visible = false;
    this.world.add(this.ghost);

    this.resetCamera(opts.mySeat);
    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(canvas.parentElement ?? canvas);
    canvas.addEventListener('pointerdown', this.onDown);
    canvas.addEventListener('pointerup', this.onUp);
    canvas.addEventListener('pointermove', this.onMove);
    canvas.addEventListener('pointerleave', this.onLeave);
    canvas.addEventListener('contextmenu', this.noMenu);
    this.resize();
    this.raf = requestAnimationFrame(this.loop);
    void this.loadAssets();
  }

  // ---------- asset ----------
  /** Thay placeholder bằng asset khi có; thiếu asset nào thì giữ nguyên phần đó. */
  private async loadAssets() {
    const ids = this.assetIds;
    const apply = <T>(p: Promise<T | null>, use: (v: T) => void) =>
      p.then((v) => { if (v && !this.disposed) use(v); }).catch((e) => console.warn('[asset]', e));
    // phần bàn cờ: model nào có thì thay hình dựng sẵn của phần đó
    const parts = (Object.keys(PART_ASSET) as Part[]).map((part) => apply(loadModel(ids[PART_ASSET[part]]), (model) => this.dress(part, model)));
    const sleep = apply(loadFrameTexture(ids.icons, 'sleep'), (t) => { this.sleepTex = t; this.refreshSleeping(); });
    // huy hiệu nạp trước để sprite quân nào cũng có
    await Promise.all(THEME.seats.map((s, seat) =>
      apply(loadBadgeTexture(ids.emblems, s.emblem, this.opts.looks[seat].color, this.opts.looks[seat].ink), (t) => { this.badges[seat] = t; })));
    await Promise.all([
      ...parts, sleep,
      apply(loadModel(ids.board), (model) => {
        this.world.remove(...this.tableMeshes);
        this.tableMeshes = [model];
        const colors = this.arena.scene?.torches;
        this.torches = colors ? Torches.from(model, colors, torchTier(getGfx(), weakDevice(), this.lowQ), prefersReducedMotion()) : null;
        if (!this.torches) this.scenery?.addFlames(model);
        model.scale.x *= this.grow; model.scale.z *= this.grow;
        this.world.add(model);
      }),
      apply(loadModel(ids.dice), (model) => { for (const die of this.dice) { die.clear(); die.add(model.clone(true)); } }),
      ...(this.opts.items ? [
        apply(loadModel(ids.itemTile), (model) => { this.boxModel = model; this.drawBoxes(); }),
        apply(loadSheet(ids.itemPickupVfx), (sheet) => { this.itemSheets.pickup = sheet; }),
        apply(loadSheet(ids.itemRespawnVfx), (sheet) => { this.itemSheets.respawn = sheet; }),
        apply(loadTexture(ids.itemShadow), (t) => { this.shadowTex = t; this.drawBoxes(); }),
        apply(loadModel(ids.trap), (model) => { this.trapModel = model; this.drawTraps(); }),
      ] : []),
      ...(this.scenery ? [] : [apply(loadTexture(ids.background), (t) => { t.mapping = THREE.EquirectangularReflectionMapping; this.scene.background = t; })]),
      apply(loadSheet(ids.captureVfx), (sheet) => { this.captureSheet = sheet; }),
      apply(loadSheet(ids.skillVfx), (sheet) => { this.skillSheet = sheet; }),
      apply(loadSheet(ids.shieldVfx), (sheet) => { this.shieldSheet = sheet; this.refreshShields(); }),
      ...this.opts.looks.map((_, seat) =>
        apply((async () => {
          for (const source of this.opts.pieceSources[seat as Seat] ?? []) {
            const textures = await loadPieceTextures(source.layers);
            if (!textures) continue;
            // ngựa ghép có bộ nét mặt riêng; lớp nét mặt chung vẽ lại cả đầu nên chỉ hợp ngựa mặc định
            this.emotes[seat] = source.emote
              ? await loadSharedEmoteTextures(source.emote.asset, source.layers, { x: 0, y: 0, scale: 1 }, source.emote.color)
              : await loadSharedEmoteTextures(ids.emoteOverlay, source.layers, source.face) ?? await loadEmoteTextures(ids.emotes, source.color);
            return textures;
          }
          return null;
        })(), (textures) => {
          this.pieceTextures[seat] = textures;
          for (const pv of this.pieces.values()) if (pv.seat === seat) this.useSprite(pv);
        })),
    ]);
  }

  private dress(part: Part, model: THREE.Object3D) {
    this.world.remove(...(this.stand[part] ?? []));
    this.stand[part] = (this.slots[part] ?? []).map(({ pos, owner, turn }) => {
      const node = tinted(model, owner);
      node.position.copy(pos);
      node.rotation.y = turn ?? 0;
      this.world.add(node);
      return node;
    });
  }

  private put(part: Part, mesh: THREE.Object3D) {
    (this.stand[part] ??= []).push(mesh);
    this.world.add(mesh);
  }
  private slot(part: Part, slot: Slot) { (this.slots[part] ??= []).push(slot); }

  /** Quân đổi nét mặt trong chốc lát. Không có bộ biểu cảm thì bỏ qua. */
  react(pieceId: number, mood: Mood, seconds = 2) {
    const pv = this.pieces.get(pieceId);
    const textures = pv && this.emotes[pv.seat]?.[mood];
    if (!pv?.sprite || !textures) return;
    pv.mood = { textures, until: this.time + seconds };
    pv.sprite.node.material.map = textures[pv.sprite.flipped ? 1 : 0];
  }
  /** Biểu cảm người chơi gửi: quân đi xa nhất của họ diễn. */
  reactSeat(seat: Seat, mood: Mood) {
    const mine = [...this.pieces.values()].filter((p) => p.seat === seat).sort((a, b) => b.prog - a.prog);
    if (mine[0]) this.react(mine[0].id, mood);
  }

  private useSprite(pv: PieceView) {
    const textures = this.pieceTextures[pv.seat];
    if (!textures || pv.sprite) return;
    for (const child of pv.group.children) if (child !== pv.ring && !child.userData.fx) child.visible = false;
    const node = new THREE.Sprite(new THREE.SpriteMaterial({ map: textures[0], alphaTest: 0.35 }));
    node.center.set(0.5, 0.125); // neo tâm đế [0.5, 0.875] tính từ trên
    node.scale.setScalar(SPRITE_SIZE);
    node.position.y = 0.05;
    node.userData.pieceId = pv.id;
    pv.group.add(node);
    // vòng màu ghế dưới chân: men đế theo màu áo nên không dùng nó để nhận ghế được
    const seatRing = new THREE.Mesh(
      new THREE.RingGeometry(0.43, 0.54, 32),
      new THREE.MeshBasicMaterial({ color: SEAT_HEX[pv.seat], side: THREE.DoubleSide, depthWrite: false }),
    );
    seatRing.rotation.x = -Math.PI / 2; seatRing.position.y = 0.02;
    seatRing.userData.pieceId = pv.id;
    pv.group.add(seatRing);
    const badge = this.badges[pv.seat];
    if (badge) {
      const mark = new THREE.Sprite(new THREE.SpriteMaterial({ map: badge, alphaTest: 0.35, depthTest: false }));
      mark.center.set(-0.15, 0.4); // lệch sang góc dưới phải theo màn hình, không che mặt ngựa
      mark.scale.setScalar(0.3);
      mark.renderOrder = 1;
      mark.userData.pieceId = pv.id;
      pv.group.add(mark);
    }
    pv.sprite = { node, textures, flipped: false };
  }

  // ---------- dựng cảnh ----------
  private buildLights() {
    const look = this.arena.scene;
    this.scene.add(new THREE.HemisphereLight(look?.hemisphere.sky ?? 0xfff4e0, look?.hemisphere.ground ?? 0x2a3a4a, look?.hemisphere.intensity ?? 0.85));
    const sun = new THREE.DirectionalLight(look?.sun.color ?? 0xfff0d8, look?.sun.intensity ?? 1.7);
    sun.position.set(7, 15, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(this.lowQ ? 512 : 1536, this.lowQ ? 512 : 1536);
    const reach = 11 * this.grow;
    sun.shadow.camera.left = -reach; sun.shadow.camera.right = reach; sun.shadow.camera.top = reach; sun.shadow.camera.bottom = -reach;
    sun.shadow.camera.near = 1; sun.shadow.camera.far = 40;
    sun.shadow.bias = -0.0004;
    this.scene.add(sun);
  }

  private buildBoard() {
    const size = this.map.size * K + 3.2;
    const wood = new THREE.MeshStandardMaterial({ color: 0x6b4a2f, roughness: 0.85, flatShading: true });
    const base = new THREE.Mesh(new THREE.BoxGeometry(size, 0.5, size), wood);
    base.position.y = -0.27; base.receiveShadow = true; base.castShadow = true;
    const felt = new THREE.Mesh(new THREE.BoxGeometry(size - 0.7, 0.06, size - 0.7), new THREE.MeshStandardMaterial({ color: 0x2f5d50, roughness: 0.95 }));
    felt.position.y = 0.01; felt.receiveShadow = true;
    const rim = new THREE.Mesh(new THREE.BoxGeometry(size + 0.3, 0.12, size + 0.3), new THREE.MeshStandardMaterial({ color: 0x4a3220, roughness: 0.9 }));
    rim.position.y = -0.46;
    this.tableMeshes = [base, felt, rim];
    this.world.add(...this.tableMeshes);

    // Ô đường vòng
    const tileGeo = new THREE.BoxGeometry(0.94, 0.14, 0.94);
    for (const t of this.map.tiles) {
      let color: THREE.ColorRepresentation = 0xf4ead0;
      if (t.type === 'spawn') color = SEAT_HEX[t.owner!];
      else if (t.type === 'gate') color = shade(SEAT_HEX[t.owner!], 0.55);
      else if (t.type === 'safe') color = 0x8fd6a8;
      const m = new THREE.Mesh(tileGeo, new THREE.MeshStandardMaterial({ color, roughness: 0.6, flatShading: true }));
      const p = this.worldOf(t.pos, TILE_Y / 2 + 0.05);
      const part: Part = t.type === 'spawn' || t.type === 'gate' || t.type === 'safe' ? t.type : 'path';
      m.position.copy(p); m.receiveShadow = true; this.put(part, m);
      // mũi tên của model hướng +x, xoay vào tâm bàn
      this.slot(part, { pos: this.worldOf(t.pos, 0.06), owner: t.owner as Seat | undefined, turn: part === 'gate' ? Math.atan2(p.z, -p.x) : 0 });
      if (t.type === 'safe') {
        // dấu ô an toàn tạm (vòng tròn và ngôi sao): prop.tile_safe tải xong thì dress('safe') bỏ cả ô lẫn dấu
        const mat = new THREE.MeshStandardMaterial({ color: 0x1f8a5b, roughness: 0.5, flatShading: true });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.05, 6, 24), mat);
        const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), mat);
        ring.rotation.x = Math.PI / 2;
        star.scale.y = 0.25;
        ring.position.copy(p).setY(TILE_Y + 0.09);
        star.position.copy(ring.position);
        this.put('safe', ring); this.put('safe', star);
      }
      if (t.type === 'gate') {
        const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.34, 3), new THREE.MeshStandardMaterial({ color: SEAT_HEX[t.owner!], flatShading: true }));
        arrow.position.copy(p).setY(TILE_Y + 0.18);
        // đầu mũi tên chỉ vào tâm bàn
        const toCenter = new THREE.Vector3(-p.x, 0, -p.z).normalize();
        arrow.rotation.order = 'YXZ';
        arrow.rotation.set(Math.PI / 2, Math.atan2(toCenter.x, toCenter.z), 0);
        this.put('gate', arrow);
      }
    }
    // Cột đích + chuồng
    for (const seat of [0, 1, 2, 3] as Seat[]) {
      const pm = this.map.players[seat];
      pm.homePos.forEach((g, i) => {
        const win = i + 1 >= this.opts.winMinStep;
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(0.8, 0.14, 0.8),
          new THREE.MeshStandardMaterial({ color: shade(SEAT_HEX[seat], win ? 0.3 : 0.62), roughness: 0.6, flatShading: true }),
        );
        m.position.copy(this.worldOf(g, TILE_Y / 2 + 0.05)); m.receiveShadow = true; this.put('home', m);
        this.slot('home', { pos: this.worldOf(g, 0.06), owner: seat });
        if (win) {
          const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 10), new THREE.MeshStandardMaterial({ color: 0xffd45e, metalness: 0.4, roughness: 0.4 }));
          dot.position.copy(this.worldOf(g, TILE_Y + 0.07)); this.world.add(dot);
        }
      });
      const yc = this.yardCenter(seat);
      const yard = new THREE.Mesh(
        new THREE.CylinderGeometry(1.75, 1.85, 0.12, 36),
        new THREE.MeshStandardMaterial({ color: shade(SEAT_HEX[seat], 0.15), roughness: 0.7, flatShading: true }),
      );
      yard.position.copy(yc).setY(0.09); yard.receiveShadow = true; this.put('yard', yard);
      this.slot('yard', { pos: yc.clone().setY(0.03), owner: seat });
      // bốn góc bàn, mỗi góc cạnh chuồng của một ghế
      // sau đường vòng (mặc định) hoặc trong góc bãi cỏ, tùy khung bàn của giao diện
      const corner = (this.map.size - 1) / 2 * K + 1;
      // khung bàn đã có đuốc ở góc thì không đặt thêm trụ
      if (!this.arena.scene?.hideCorners) this.slot('corner', { pos: new THREE.Vector3(Math.sign(yc.x) * corner, 0, Math.sign(yc.z) * corner), owner: seat, turn: (seat * Math.PI) / 2 });
      const glow = new THREE.Mesh(
        new THREE.RingGeometry(1.85, 2.12, 48),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }),
      );
      glow.rotation.x = -Math.PI / 2; glow.position.copy(yc).setY(0.17);
      this.world.add(glow); this.yardGlow[seat] = glow;
      for (const g of pm.yardPos) {
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.42, 20), new THREE.MeshBasicMaterial({ color: shade(SEAT_HEX[seat], -0.35), side: THREE.DoubleSide }));
        ring.rotation.x = -Math.PI / 2; ring.position.copy(this.worldOf(g, 0.16)); this.world.add(ring);
      }
    }
    // Tâm bàn: 4 múi màu + vòng vàng
    for (let s = 0; s < 4; s++) {
      const wedge = new THREE.Mesh(
        new THREE.CylinderGeometry(0.85, 0.85, 0.12, 12, 1, false, (Math.PI / 2) * s + Math.PI / 4, Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: SEAT_HEX[s as Seat], roughness: 0.5, flatShading: true }),
      );
      wedge.position.y = 0.1; wedge.receiveShadow = true; this.put('center', wedge);
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.05, 6, 32), new THREE.MeshStandardMaterial({ color: 0xffd45e, metalness: 0.5, roughness: 0.4 }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.16; this.put('center', ring);
    this.slot('center', { pos: new THREE.Vector3(0, 0.04, 0) });
  }

  private worldOf(grid: [number, number], y = 0): THREE.Vector3 {
    const half = (this.map.size - 1) / 2;
    return new THREE.Vector3((grid[0] - half) * K, y, (grid[1] - half) * K);
  }

  private yardCenter(seat: Seat): THREE.Vector3 {
    const ys = this.map.players[seat].yardPos;
    const cx = ys.reduce((a, p) => a + p[0], 0) / ys.length, cy = ys.reduce((a, p) => a + p[1], 0) / ys.length;
    return this.worldOf([cx, cy]);
  }

  private pipTexture(n: number): THREE.CanvasTexture {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d')!;
    g.fillStyle = '#fbf7ec'; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = '#d8cfb8'; g.lineWidth = 6; g.strokeRect(3, 3, 122, 122);
    const pos: Record<number, [number, number][]> = {
      1: [[64, 64]], 2: [[34, 34], [94, 94]], 3: [[30, 30], [64, 64], [98, 98]],
      4: [[34, 34], [94, 34], [34, 94], [94, 94]], 5: [[32, 32], [96, 32], [64, 64], [32, 96], [96, 96]],
      6: [[36, 28], [92, 28], [36, 64], [92, 64], [36, 100], [92, 100]],
    };
    g.fillStyle = n === 1 ? '#d63a30' : '#222';
    for (const [x, y] of pos[n]) { g.beginPath(); g.arc(x, y, n === 1 ? 18 : 12, 0, Math.PI * 2); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  }

  private buildDice(): THREE.Mesh {
    // thứ tự mặt BoxGeometry: +x, -x, +y, -y, +z, -z
    const faces = [3, 4, 1, 6, 2, 5];
    const mats = faces.map((n) => { const t = this.pipTexture(n); this.diceTex.push(t); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.4 }); });
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), mats);
    m.castShadow = true;
    return m;
  }

  // ---------- điều khiển ----------
  resetCamera(seat: Seat) {
    const theta = [Math.PI, Math.PI / 2, 0, (3 * Math.PI) / 2][seat];
    const aspect = this.canvas.clientWidth / Math.max(1, this.canvas.clientHeight);
    // khung dọc thì nhìn gần từ trên xuống để bàn chiếm được nhiều chiều cao hơn
    const polar = aspect < 0.85 ? 0.55 : this.arena.scene ? 0.76 : 0.82;
    const dist = 24 * this.grow;
    this.camera.position.set(Math.sin(polar) * Math.sin(theta) * dist, Math.cos(polar) * dist, Math.sin(polar) * Math.cos(theta) * dist);
    this.controls.target.set(0, 0, 0);
    this.controls.update();
    this.homeAzimuth = this.controls.getAzimuthalAngle();
    this.autoFit = true;
    this.fitted = null;
    this.fit();
  }

  /**
   * Lùi camera vừa đủ để bốn góc mặt bàn (và quân đứng trên đó) nằm trong khung ở góc nhìn hiện tại,
   * rồi dịch khung hình cho hình chiếu nằm giữa. Người chơi tự phóng to/thu nhỏ thì thôi tự căn.
   */
  private fit() {
    const dist = this.camera.position.distanceTo(this.controls.target);
    const az = this.controls.getAzimuthalAngle(), polar = this.controls.getPolarAngle();
    const size = `${this.camera.aspect.toFixed(3)}`;
    const last = this.fitted;
    if (last && Math.abs(dist - last.dist) > 0.01) this.autoFit = false;
    if (!this.autoFit) return;
    if (last && last.size === size && Math.abs(az - last.az) < 0.002 && Math.abs(polar - last.polar) < 0.002) return;
    // có cảnh vẽ thì chừa cả khung đá và một dải cỏ, trời quanh bàn
    const framed = !!this.arena.scene;
    const half = (this.map.size * K) / 2 + (framed ? 1.35 : 0.5);
    const corners = [-half, half].flatMap((x) => [-half, half].flatMap((z) => [0, 0.9].map((y) => new THREE.Vector3(x, y, z))));
    const dir = this.camera.position.clone().sub(this.controls.target).normalize();
    const probe = this.camera.clone();
    probe.clearViewOffset();
    const bounds = (d: number) => {
      probe.position.copy(this.controls.target).addScaledVector(dir, d);
      probe.lookAt(this.controls.target);
      probe.updateMatrixWorld(true);
      const pts = corners.map((c) => c.clone().project(probe));
      const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
      return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
    };
    let near = 8, far = 80 * this.grow;
    for (let i = 0; i < 20; i++) {
      const mid = (near + far) / 2, b = bounds(mid);
      // 2 là cả bề rộng khung (NDC); chừa lề cho hiệu ứng và nút đè lên mép trên
      if (b.x1 - b.x0 <= 1.94 && b.y1 - b.y0 <= (framed ? 1.72 : 1.84)) far = mid; else near = mid;
    }
    const b = bounds(far);
    this.controls.maxDistance = Math.max(26 * this.grow, far);
    this.camera.position.copy(this.controls.target).addScaledVector(dir, far);
    const p = this.canvas.parentElement ?? this.canvas;
    const w = Math.max(1, p.clientWidth), h = Math.max(1, p.clientHeight);
    this.camera.setViewOffset(w, h, ((b.x0 + b.x1) / 4) * w, (-(b.y0 + b.y1) / 4) * h - (framed ? h * 0.04 : 0), w, h);
    this.fitted = { dist: this.camera.position.distanceTo(this.controls.target), az, polar, size };
  }

  private resize() {
    const p = this.canvas.parentElement ?? this.canvas;
    const w = Math.max(1, p.clientWidth), h = Math.max(1, p.clientHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    // khung bàn đổi kích thước thì căn lại, kể cả khi trước đó người chơi đã phóng to/thu nhỏ
    this.autoFit = true;
    this.fitted = null;
    this.fit();
  }

  /** Cổng chuồng của các ghế đang chơi; `open` là ghế đã mở. Đặt thẳng trạng thái, không hoạt cảnh. */
  setGates(seats: Seat[], open: Seat[]) { this.gates.set(seats, open); }
  /** Hoạt cảnh mở cổng; xong khi cửa đã mở hẳn. */
  async openGate(seat: Seat, speed: number, animate: boolean): Promise<void> {
    const seconds = await this.gates.open(seat, speed, animate, animate && !this.lowQ);
    if (seconds) await this.tween(seconds, () => {}, (k) => k);
  }

  setActiveSeat(seat: Seat | null) { this.activeSeat = seat; }
  setLegal(ids: number[]) {
    this.legal = new Set(ids);
    if (this.selected !== null && !this.legal.has(this.selected)) this.clearSelection();
    this.canvas.style.cursor = ids.length ? 'pointer' : 'grab';
  }
  clearSelection() { this.selected = null; this.ghost.visible = false; }

  /** hiện đích đến của quân đang chọn */
  showGhost(pieceId: number, targetProg: number) {
    const pv = this.pieces.get(pieceId); if (!pv) return;
    this.selected = pieceId;
    const g = progPosition(this.map, pv.seat, targetProg, pieceId % 4);
    this.ghost.position.copy(this.worldOf(g, 0.2));
    (this.ghostRing.material as THREE.MeshBasicMaterial).color.set(SEAT_HEX[pv.seat]);
    ((this.ghost.children[1] as THREE.Mesh).material as THREE.MeshBasicMaterial).color.set(SEAT_HEX[pv.seat]);
    this.ghost.visible = true;
  }
  get selectedPiece() { return this.selected; }

  // ---------- quân ----------
  private pieceWorld(seat: Seat, prog: number, k: number): THREE.Vector3 {
    return this.worldOf(progPosition(this.map, seat, prog, k), prog < 0 ? 0.16 : TILE_Y + 0.05);
  }

  /** Kết thúc ngay mọi hoạt ảnh để hàng đợi đang chờ chúng không bị treo. */
  private flushTweens() {
    const running = this.tweens;
    this.tweens = [];
    running.forEach((t) => t.done());
  }

  /** Vị trí và cỡ của mọi quân đứng yên: quân chung ô được xếp quanh tâm ô. */
  private arrange() {
    const loop = this.map.loopLength;
    const tiles = new Map<number, PieceView[]>();
    for (const pv of this.pieces.values()) {
      if (this.leaving.has(pv.id)) continue;
      pv.group.position.copy(this.pieceWorld(pv.seat, pv.prog, pv.id % 4));
      pv.group.scale.setScalar(1);
      if (pv.prog < 0 || pv.prog >= loop) continue;
      const tile = tileIndex(this.map, pv.seat, pv.prog);
      tiles.set(tile, [...(tiles.get(tile) ?? []), pv]);
    }
    for (const group of tiles.values()) {
      if (group.length < 2) continue;
      group.forEach((pv, i) => {
        const a = (Math.PI * 2 * i) / group.length + Math.PI / 4;
        pv.group.position.x += Math.cos(a) * 0.27;
        pv.group.position.z += Math.sin(a) * 0.27;
        pv.group.scale.setScalar(0.72);
      });
    }
  }

  setPieces(list: { id: number; seat: Seat; prog: number }[], activeSeats: Seat[]) {
    this.flushTweens();
    for (const pv of this.pieces.values()) this.world.remove(pv.group);
    this.pieces.clear();
    this.leaving.clear();
    for (const p of list) {
      if (!activeSeats.includes(p.seat)) continue;
      const { group, base } = buildPiece(p.seat);
      group.position.copy(this.pieceWorld(p.seat, p.prog, p.id % 4));
      const toC = Math.atan2(-group.position.x, -group.position.z);
      group.rotation.y = toC - Math.PI / 2;
      group.traverse((o) => { o.userData.pieceId = p.id; });
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.38, 0.5, 24),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }),
      );
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; ring.visible = false;
      ring.userData.pieceId = p.id;
      group.add(ring);
      const arrow = new THREE.Sprite(new THREE.SpriteMaterial({ map: arrowTexture(SEAT_HEX[p.seat]), depthTest: false, transparent: true }));
      arrow.scale.setScalar(0.5); arrow.renderOrder = 2; arrow.visible = false;
      arrow.userData.pieceId = p.id; arrow.userData.fx = true; // không bị ẩn khi thay bằng sprite quân
      group.add(arrow);
      if (this.opts.teams) this.addTeamLayers(group, p.id, p.seat);
      this.world.add(group);
      const pv: PieceView = { id: p.id, seat: p.seat, group, prog: p.prog, heading: group.rotation.y, base, ring, arrow };
      this.pieces.set(p.id, pv);
      this.useSprite(pv);
    }
    this.arrange();
    this.clearSelection();
    this.targetMarks.clear();
    if (this.opts.teams) this.addTeamFlags(activeSeats);
    this.shieldFx.clear();
    this.refreshShields();
    this.reversing.clear();
    this.sleepMarks.clear();
    this.refreshSleeping();
    this.refreshStatuses();
  }

  // ---------- nhận diện 2v2 ----------
  private teamFrame(atlasKey: keyof typeof TEAM_ASSETS, frame: string): Promise<THREE.Texture | null> {
    const id = TEAM_ASSETS[atlasKey];
    const key = `${id}/${frame}`;
    let p = this.teamTex.get(key);
    if (!p) { p = loadRawFrameTexture(id, frame).catch(() => null); this.teamTex.set(key, p); }
    return p;
  }

  /**
   * Các lớp của quân theo thứ tự từ dưới lên: bóng tiếp xúc (sẵn có) → vòng đội → đế màu người chơi (sẵn có)
   * → hình quân (nhuộm màu người chơi) → huy hiệu đội → ký hiệu người chơi. Thiếu asset thì bỏ lớp đó, quân vẫn nhận ra bằng đế màu.
   */
  private addTeamLayers(group: THREE.Group, pieceId: number, seat: Seat) {
    const team = teamArtOf(seat, this.opts.emblems);
    const layer = (map: Promise<THREE.Texture | null>, make: (t: THREE.Texture) => THREE.Object3D) => {
      void map.then((t) => {
        if (!t || this.disposed) return;
        const node = make(t);
        node.userData.pieceId = pieceId; node.userData.fx = true; node.userData.team = true;
        group.add(node);
      });
    };
    layer(this.teamFrame('rings', `ring_${team}_s`), (t) => {
      const w = 0.72 * 1.25; // rộng 1.25× đường kính đế
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.y = 0.025; m.renderOrder = 1;
      return m;
    });
    const crest = this.teamFrame('fourSymbols', teamIdentityOf(seat, this.opts.emblems)).then((t) => t ?? this.teamFrame('emblems', `${team}_s`));
    layer(crest, (t) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false }));
      s.scale.setScalar(0.3); s.position.set(-0.3, 0.32, 0.3); s.renderOrder = 3;
      return s;
    });
    layer(this.teamFrame('symbols', symbolOfSeat(seat)), (t) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color: SEAT_HEX[seat], transparent: true, depthTest: false }));
      s.scale.setScalar(0.26); s.position.set(0.3, 0.3, 0.3); s.renderOrder = 3;
      return s;
    });
  }

  /** Cờ đội cắm ngoài rìa chuồng của mỗi ghế (xa vùng thao tác), gốc cờ ở chân. Tọa độ lấy từ bản đồ nên mọi map đều dùng được. */
  private addTeamFlags(activeSeats: Seat[]) {
    this.teamFlags.removeFromParent();
    this.teamFlags = new THREE.Group();
    for (const seat of activeSeats) {
      const team = teamArtOf(seat, this.opts.emblems);
      const yc = this.yardCenter(seat);
      const out = yc.clone().setY(0).normalize();
      void this.teamFrame('banner', `banner_${team}`).then((t) => {
        if (!t || this.disposed) return;
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, alphaTest: 0.2 }));
        s.center.set(0.5, 0); s.scale.set(0.9, 1.8, 1);
        s.position.copy(yc).addScaledVector(out, 2.3).setY(0.1);
        s.userData.team = true;
        this.teamFlags.add(s);
      });
    }
    this.world.add(this.teamFlags);
  }

  /** Chỉ báo mục tiêu: đồng đội (khiên), đối thủ (tâm ngắm), không hợp lệ (cấm), đang chọn (sáng nhịp). */
  setTargetMarks(marks: { pieceId: number; kind: 'ally' | 'enemy' | 'invalid' | 'selected' }[]) {
    for (const s of this.targetMarks.values()) { s.removeFromParent(); s.material.dispose(); }
    this.targetMarks.clear();
    if (!this.opts.teams) return;
    for (const m of marks) {
      const pv = this.pieces.get(m.pieceId); if (!pv) continue;
      void this.teamFrame('targets', m.kind === 'selected' ? 'selected_pulse' : m.kind).then((t) => {
        if (!t || this.disposed || this.targetMarks.has(m.pieceId) || this.pieces.get(m.pieceId) !== pv) return;
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, opacity: m.kind === 'invalid' ? 0.6 : 1 }));
        s.scale.setScalar(0.95); s.position.set(0, 0.62, 0); s.renderOrder = 4;
        s.userData.fx = true; s.userData.pieceId = m.pieceId; s.userData.kind = m.kind;
        pv.group.add(s);
        this.targetMarks.set(m.pieceId, s);
      });
    }
  }

  // ---------- hộp vật phẩm và bẫy ----------
  setItemTiles(list: { tile: number; status: string }[]) {
    this.itemTiles = list;
    this.drawBoxes();
  }
  setTraps(list: { tile: number; owner: Seat }[]) {
    this.trapList = list;
    this.drawTraps();
  }
  /** Ô rễ cây: tấm phẳng phủ mặt ô; thiếu asset thì đánh dấu như bẫy. */
  setRoots(list: { tile: number; owner: Seat }[]) {
    const epoch = ++this.rootEpoch;
    void this.fxSheet('root_tile').then((sheet) => {
      if (epoch !== this.rootEpoch || this.disposed) return;
      this.clearLoops('roots');
      for (const node of this.roots.children) if (node instanceof THREE.Mesh && node.userData.group === 'roots') node.geometry.dispose();
      this.roots.clear();
      for (const { tile, owner } of list) {
        if (!sheet) { this.roots.add(this.onTile(placeholderTrap(SEAT_HEX[owner]), tile)); continue; }
        const map = sheet.texture.clone();
        map.repeat.set(1 / sheet.cols, 1 / sheet.rows);
        const node = new THREE.Mesh(new THREE.PlaneGeometry(K, K), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
        node.rotation.x = -Math.PI / 2;
        node.renderOrder = 1;
        node.userData = { group: 'roots' };
        this.roots.add(this.onTile(node, tile));
        Board3D.frame(map, sheet, 0);
        this.loops.add({ map, sheet, node });
      }
    });
  }
  /** Ô bẫy của đối thủ vừa bị phát hiện: đánh dấu đỏ nhấp nháy một lúc. */
  flashTraps(tiles: number[], ms: number) {
    const group = new THREE.Group();
    for (const tile of tiles) {
      const mark = placeholderTrap(0xff3b30);
      mark.scale.setScalar(1.6);
      const ring = new THREE.Mesh(new THREE.RingGeometry(K * 0.32, K * 0.42, 24), new THREE.MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03;
      const holder = new THREE.Group();
      holder.add(mark, ring);
      group.add(this.onTile(holder, tile));
    }
    this.world.add(group);
    const t0 = performance.now();
    const blink = () => {
      if (this.disposed || !group.parent) return;
      const t = performance.now() - t0;
      group.visible = Math.floor(t / 250) % 2 === 0 || t > ms - 600;
      if (t >= ms) { group.removeFromParent(); group.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }); return; }
      requestAnimationFrame(blink);
    };
    requestAnimationFrame(blink);
  }
  /** Tường chắn: tường thành 3D (`prop.barrier_wall`); thiếu model thì spritesheet `vfx.barrier_tile` dán lên ô, thiếu cả hai thì khối đá tạm. */
  setBarriers(list: { tile: number; owner: Seat }[]) {
    const epoch = ++this.barrierEpoch;
    this.wallModel ??= loadModel(this.assetIds.barrier).catch(() => null);
    void this.wallModel.then(async (wall) => {
      const sheet = wall ? null : await this.fxSheet('barrier_tile');
      if (epoch !== this.barrierEpoch || this.disposed) return;
      this.clearLoops('barriers');
      // bản sao của model dùng chung hình học với cache nên chỉ giải phóng phần tự dựng
      for (const n of this.barrierGroup.children) if (!n.userData.wall) n.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
      this.barrierGroup.clear();
      for (const { tile, owner } of list) {
        if (wall) {
          const node = tinted(wall, owner);
          node.userData.wall = true;
          this.barrierGroup.add(this.onTile(node, tile));
          continue;
        }
        if (sheet) {
          const map = sheet.texture.clone();
          map.repeat.set(1 / sheet.cols, 1 / sheet.rows);
          const node = new THREE.Mesh(new THREE.PlaneGeometry(K, K), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
          node.rotation.x = -Math.PI / 2;
          node.renderOrder = 1;
          node.userData = { group: 'barriers' };
          this.barrierGroup.add(this.onTile(node, tile));
          Board3D.frame(map, sheet, 0);
          this.loops.add({ map, sheet, node });
          continue;
        }
        const g = new THREE.Group();
        const stone = new THREE.Mesh(new THREE.BoxGeometry(K * 0.8, K * 0.55, K * 0.8), new THREE.MeshStandardMaterial({ color: 0x8a8478, roughness: 0.9 }));
        stone.position.y = K * 0.275;
        const cap = new THREE.Mesh(new THREE.BoxGeometry(K * 0.86, K * 0.1, K * 0.86), new THREE.MeshStandardMaterial({ color: SEAT_HEX[owner], roughness: 0.6 }));
        cap.position.y = K * 0.6;
        g.add(stone, cap);
        this.barrierGroup.add(this.onTile(g, tile));
      }
    });
  }
  private onTile(node: THREE.Object3D, tile: number): THREE.Object3D {
    node.position.copy(this.worldOf(this.map.tiles[tile].pos, TILE_Y + 0.05));
    return node;
  }
  private drawBoxes() {
    this.boxes.clear();
    this.crates = [];
    for (const { tile, status } of this.itemTiles) {
      if (status === 'DISABLED') continue;
      const holder = this.onTile(new THREE.Group(), tile);
      const model = this.boxModel.clone(true);
      model.scale.setScalar(0.9);
      holder.add(model);
      const crate = model.getObjectByName('crate') ?? model;
      const ready = status === 'AVAILABLE';
      if (crate !== model) crate.visible = ready;
      else model.visible = ready;
      if (ready) {
        this.crates.push(crate);
        if (this.shadowTex) {
          const shadow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.shadowTex, transparent: true, opacity: 0.55, depthWrite: false }));
          shadow.scale.setScalar(0.9); shadow.position.y = 0.02; shadow.renderOrder = 1;
          holder.add(shadow);
        }
      }
      this.boxes.add(holder);
    }
  }

  /** Hiệu ứng ô vật phẩm: `pickup` khi quân dừng trúng ô, `respawn` khi ô hồi lại. */
  playItemFx(kind: 'pickup' | 'respawn', tile: number, color: number, speed = 1) {
    const sheet = this.itemSheets[kind];
    if (!sheet) return;
    this.playEffect(sheet, this.worldOf(this.map.tiles[tile].pos, TILE_Y + 0.05), 0 as Seat, speed, color);
  }
  private drawTraps() {
    this.traps.clear();
    for (const { tile, owner } of this.trapList) this.traps.add(this.onTile(this.trapModel ? tinted(this.trapModel, owner) : placeholderTrap(SEAT_HEX[owner]), tile));
  }

  // ---------- quân ngủ ----------
  setSleeping(ids: number[]) {
    this.sleeping = new Set(ids);
    for (const id of this.frozen) if (!this.sleeping.has(id)) this.frozen.delete(id);
    this.refreshSleeping();
  }
  private refreshSleeping() {
    for (const mark of this.sleepMarks.values()) { mark.removeFromParent(); mark.material.dispose(); }
    this.sleepMarks.clear();
    for (const id of this.sleeping) {
      const pv = this.pieces.get(id); if (!pv) continue;
      if (!this.sleepTex) {
        const c = document.createElement('canvas'); c.width = c.height = 64;
        const g = c.getContext('2d')!;
        g.font = 'bold 34px sans-serif'; g.fillStyle = '#ffffff'; g.strokeStyle = '#1d2b3a'; g.lineWidth = 5; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeText('Zz', 32, 32); g.fillText('Zz', 32, 32);
        this.sleepTex = new THREE.CanvasTexture(c); this.sleepTex.colorSpace = THREE.SRGBColorSpace;
      }
      const ice = this.frozen.has(id);
      if (ice && THEME.fx.aura_sleep) continue; // khối băng đã có trong quầng ngủ
      const mark = new THREE.Sprite(new THREE.SpriteMaterial({ map: ice ? shapeTexture('flake') : this.sleepTex, color: ice ? 0xbfeaff : 0xffffff, transparent: true, depthTest: false }));
      mark.position.y = ice ? 0.6 : 1.15; mark.scale.setScalar(ice ? 1.2 : 0.45); mark.renderOrder = 2;
      if (ice) mark.material.opacity = 0.75;
      mark.userData = { fx: true, pieceId: id };
      pv.group.add(mark);
      this.sleepMarks.set(id, mark);
    }
  }

  // ---------- huy hiệu trạng thái ----------
  /** Huy hiệu nhỏ nổi trên đầu quân đang chịu hiệu ứng (khiên, ngủ), kèm số vòng còn lại nếu có. */
  setStatuses(list: { pieceId: number; kind: string; turns?: number; amount?: number }[]) {
    this.statuses = list;
    this.refreshStatuses();
  }
  private refreshStatuses() {
    for (const m of this.statusMarks) { m.removeFromParent(); m.material.map?.dispose(); m.material.dispose(); }
    this.statusMarks = [];
    for (const a of this.auras) a.dispose();
    this.auras = [];
    this.clearLoops('status');
    const epoch = ++this.statusEpoch;
    for (const s of this.statuses) {
      if (!this.pieces.has(s.pieceId)) continue;
      void this.fxSheet(`aura_${s.kind}`).then((sheet) => {
        const pv = this.pieces.get(s.pieceId);
        if (epoch !== this.statusEpoch || !pv) return;
        if (sheet) { this.addLoop(sheet, pv, 'status'); return; }
        const aura = createAura(s.kind);
        if (!aura) return;
        // `fx`: giữ nguyên khi quân được thay bằng sprite
        aura.node.userData.fx = true;
        aura.node.traverse((o) => { o.userData.fx = true; o.userData.pieceId = s.pieceId; });
        pv.group.add(aura.node);
        this.auras.push(aura);
      });
    }
    const byPiece = new Map<number, typeof this.statuses>();
    for (const s of this.statuses) byPiece.set(s.pieceId, [...(byPiece.get(s.pieceId) ?? []), s]);
    for (const [id, list] of byPiece) {
      const pv = this.pieces.get(id); if (!pv) continue;
      list.forEach((s, i) => {
        const mark = new THREE.Sprite(new THREE.SpriteMaterial({ map: statusTexture(s.kind, s.turns, s.amount), transparent: true, depthTest: false }));
        mark.scale.setScalar(0.55);
        mark.position.set((i - (list.length - 1) / 2) * 0.55, 2.05, 0);
        mark.renderOrder = 4;
        mark.userData = { fx: true, pieceId: id };
        pv.group.add(mark);
        this.statusMarks.push(mark);
      });
    }
  }

  /** Nhấn vào các quân vừa bị kỹ năng / vật phẩm tác động: sao nhấp nháy trên đầu và quân nảy lên. */
  highlight(ids: number[], ms: number) {
    for (const id of ids) {
      const pv = this.pieces.get(id); if (!pv) continue;
      const star = new THREE.Sprite(new THREE.SpriteMaterial({ map: shapeTexture('star'), color: 0xffd34a, transparent: true, depthTest: false }));
      star.position.y = 1.35; star.renderOrder = 5; star.userData = { fx: true, pieceId: id };
      pv.group.add(star);
      const start = performance.now();
      const tick = () => {
        const t = (performance.now() - start) / ms;
        if (t >= 1 || !star.parent) { star.removeFromParent(); star.material.dispose(); return; }
        star.scale.setScalar(0.5 + 0.18 * Math.sin(t * Math.PI * 8));
        star.material.opacity = 1 - t * t * 0.6;
        requestAnimationFrame(tick);
      };
      tick();
      void this.pop(id);
    }
  }

  // ---------- kỹ năng ----------
  markFrozen(pieceId: number) {
    this.frozen.add(pieceId);
    this.refreshSleeping();
  }

  setReversing(ids: number[]) {
    for (const node of this.reversing.values()) { node.removeFromParent(); node.traverse((o) => (o as THREE.Sprite).material?.dispose()); }
    this.reversing.clear();
    this.clearLoops('reverse');
    for (const id of ids) {
      const pv = this.pieces.get(id); if (!pv) continue;
      const node = new THREE.Group();
      node.userData = { fx: true };
      pv.group.add(node);
      this.reversing.set(id, node);
      if (THEME.fx.aura_reverse) {
        void this.fxSheet('aura_reverse').then((sheet) => { if (sheet && this.reversing.get(id) === node) this.addLoop(sheet, pv, 'reverse', node); });
        continue;
      }
      for (let i = 0; i < 6; i++) {
        const drop = new THREE.Sprite(new THREE.SpriteMaterial({ map: shapeTexture('drop'), color: 0x6fc0ff, transparent: true, depthWrite: false }));
        const a = (i / 6) * Math.PI * 2;
        drop.position.set(Math.cos(a) * 0.55, 0.15, Math.sin(a) * 0.55); drop.scale.setScalar(0.2);
        drop.userData = { fx: true };
        node.add(drop);
      }
    }
  }

  setShields(ids: number[]) {
    this.shielded = new Set(ids);
    this.refreshShields();
  }

  private refreshShields() {
    for (const [id, fx] of this.shieldFx) {
      // dựng lại khi spritesheet vừa nạp xong
      if (this.shielded.has(id) && !!fx.map === !!this.shieldSheet) continue;
      fx.node.removeFromParent(); fx.node.material.dispose(); fx.map?.dispose();
      this.shieldFx.delete(id);
    }
    for (const id of this.shielded) {
      const pv = this.pieces.get(id);
      if (!pv || this.shieldFx.has(id)) continue;
      const sheet = this.shieldSheet;
      const map = sheet ? sheet.texture.clone() : null;
      if (map && sheet) map.repeat.set(1 / sheet.cols, 1 / sheet.rows);
      const node = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: 0x9fe8ff, transparent: true, opacity: map ? 1 : 0.35, depthWrite: false }));
      node.position.y = 0.55;
      node.scale.setScalar(1.3);
      node.userData = { fx: true, pieceId: id };
      pv.group.add(node);
      this.shieldFx.set(id, { node, map });
    }
  }

  /** Tọa độ màn hình (px, theo cửa sổ) của một quân, hoặc null nếu chưa có / ngoài khung nhìn. */
  screenPoint(pieceId: number): { x: number; y: number } | null {
    const pv = this.pieces.get(pieceId);
    if (!pv) return null;
    const r = this.canvas.getBoundingClientRect();
    const p = pv.group.position.clone().setY(0.45).project(this.camera);
    if (p.z > 1) return null;
    return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height };
  }

  /** Hiệu ứng của kỹ năng / vật phẩm tại một quân, hoặc tại chuồng của ghế nếu không nhắm quân nào. */
  async playFx(name: string, seat: Seat, pieceId: number | undefined, speed = 1): Promise<void> {
    const pv = pieceId === undefined ? undefined : this.pieces.get(pieceId);
    const at = pv ? pv.group.position : this.yardCenter(seat);
    // có spritesheet riêng thì runFx dùng nó, không cần hiệu ứng tung chiêu chung
    if (!(await this.fxSheet(name))) this.playEffect(this.skillSheet, at, seat, speed);
    // không nhắm quân nào thì hiệu ứng phủ cả sân chuồng nên to hơn
    await this.runFx(name, at, speed, undefined, pv ? 2.6 : 4);
  }

  /** Băng/Mộc/Lôi rút năng lượng: một lần tại chân quân. */
  async playDrain(pieceId: number, speed = 1): Promise<void> {
    const pv = this.pieces.get(pieceId);
    const sheet = pv && await this.fxSheet('energy_drain');
    if (pv && sheet && !this.disposed) await this.playSheet(sheet, pv.group.position, speed, 1.9);
  }

  /** Hiệu ứng nối hai quân (đổi chỗ); không chờ để quân bay cùng lúc. */
  playLink(name: string, fromId: number, toId: number, speed = 1) {
    const a = this.pieces.get(fromId), b = this.pieces.get(toId);
    if (!a || !b) return;
    const d = b.group.position.clone().sub(a.group.position);
    void this.runFx('rope', a.group.position, speed, d);
    void this.runFx(name, a.group.position, speed);
    void this.runFx(name, b.group.position, speed);
  }

  /** Khung `i` của spritesheet lưới đều. */
  private static frame(map: THREE.Texture, sheet: Sheet, i: number) {
    map.offset.set((i % sheet.cols) / sheet.cols, 1 - (Math.floor(i / sheet.cols) + 1) / sheet.rows);
  }
  private addLoop(sheet: Sheet, pv: PieceView, group: 'status' | 'reverse', parent: THREE.Object3D = pv.group) {
    const map = sheet.texture.clone();
    map.repeat.set(1 / sheet.cols, 1 / sheet.rows);
    const node = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false }));
    node.center.set(0.5, 0.25); // anchor [0.5, 0.75]: chân quân
    node.position.y = 0.1; node.scale.setScalar(1.7); node.renderOrder = 3;
    node.userData = { fx: true, pieceId: pv.id, group };
    parent.add(node);
    Board3D.frame(map, sheet, 0);
    this.loops.add({ map, sheet, node });
  }
  private clearLoops(group: 'status' | 'reverse' | 'roots' | 'barriers') {
    for (const loop of this.loops) {
      if (loop.node.userData.group !== group) continue;
      loop.node.removeFromParent(); loop.node.material.dispose(); loop.map.dispose();
      this.loops.delete(loop);
    }
  }

  /** Dải tia sét phẳng kéo từ `a` tới `b`, luôn quay mặt về camera. */
  private boltStrip(sheet: Sheet, a: THREE.Vector3, b: THREE.Vector3): { mesh: THREE.Mesh; map: THREE.Texture } {
    const map = sheet.texture.clone();
    map.repeat.set(1 / sheet.cols, 1 / sheet.rows);
    const along = b.clone().sub(a);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const up = this.camera.position.clone().sub(mid).cross(along).normalize();
    const x = along.clone().normalize();
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(along.length(), 0.9), new THREE.MeshBasicMaterial({ map, transparent: true, depthTest: false, side: THREE.DoubleSide }));
    mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, up, x.clone().cross(up)));
    mesh.position.copy(mid);
    mesh.renderOrder = 6;
    return { mesh, map };
  }

  /** Tia sét nối lần lượt các quân bị lan; chỉ một quân thì đánh từ trên xuống. */
  async playChain(ids: number[], color: number, speed = 1): Promise<void> {
    const at = ids.flatMap((id) => { const pv = this.pieces.get(id); return pv ? [pv.group.position.clone().setY(pv.group.position.y + 0.7)] : []; });
    if (!at.length) return;
    if (at.length === 1) at.unshift(at[0].clone().setY(at[0].y + 3));
    const sheet = await this.fxSheet('chain');
    if (sheet) {
      const strips = at.slice(1).map((b, i) => this.boltStrip(sheet, at[i], b));
      for (const s of strips) { Board3D.frame(s.map, sheet, 0); this.world.add(s.mesh); }
      await this.tween(0.75 / speed, (k) => {
        for (const s of strips) {
          Board3D.frame(s.map, sheet, Math.floor(k * 0.75 * sheet.fps) % sheet.frames);
          (s.mesh.material as THREE.MeshBasicMaterial).opacity = k < 0.7 ? 1 : (1 - k) / 0.3;
        }
      }, (k) => k);
      for (const s of strips) { s.mesh.removeFromParent(); s.mesh.geometry.dispose(); (s.mesh.material as THREE.Material).dispose(); s.map.dispose(); }
      return;
    }
    const material = new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false, blending: THREE.AdditiveBlending });
    const group = new THREE.Group();
    this.world.add(group);
    const clear = () => { for (const m of group.children as THREE.Mesh[]) m.geometry.dispose(); group.clear(); };
    const bolt = () => {
      clear();
      for (let i = 1; i < at.length; i++) {
        const points = Array.from({ length: 9 }, (_, k) => {
          const p = at[i - 1].clone().lerp(at[i], k / 8);
          const amp = k === 0 || k === 8 ? 0 : 0.28;
          return p.add(new THREE.Vector3((Math.random() - 0.5) * amp, (Math.random() - 0.5) * amp, (Math.random() - 0.5) * amp));
        });
        const path = new THREE.CurvePath<THREE.Vector3>();
        for (let k = 1; k < points.length; k++) path.add(new THREE.LineCurve3(points[k - 1], points[k]));
        const mesh = new THREE.Mesh(new THREE.TubeGeometry(path, 32, 0.055, 5), material);
        mesh.renderOrder = 6;
        group.add(mesh);
      }
    };
    let step = -1;
    await this.tween(0.75 / speed, (k) => {
      const s = Math.floor(k * 9);
      if (s !== step) { step = s; bolt(); }
      material.opacity = 1 - k * k;
    }, (k) => k);
    clear(); material.dispose(); group.removeFromParent();
  }

  /** Vệt hiệu ứng bám theo quân trong lúc đi. */
  private dropTrail(name: string, at: THREE.Vector3, speed: number) {
    const spot = at.clone();
    void this.fxSheet(`trail_${name}`).then((sheet) => (sheet ? this.playSheet(sheet, spot, speed, 1.3) : this.dropTrailShape(name, spot, speed)));
  }
  private dropTrailShape(name: string, at: THREE.Vector3, speed: number) {
    const look = name === 'fire' ? { shape: 'flame' as const, color: 0xff7a2a } : { shape: 'streak' as const, color: 0x5ff0d0 };
    const material = new THREE.SpriteMaterial({ map: shapeTexture(look.shape), color: look.color, transparent: true, depthWrite: false });
    const sprite = new THREE.Sprite(material);
    sprite.position.copy(at);
    sprite.position.y += 0.35 + Math.random() * 0.5;
    sprite.position.x += (Math.random() - 0.5) * 0.3;
    this.world.add(sprite);
    void this.tween(0.55 / speed, (k) => {
      sprite.scale.setScalar(Math.max(0.001, (name === 'fire' ? 0.75 : 1.15) * (1 - k)));
      material.opacity = 1 - k;
    }, (k) => k).then(() => { sprite.removeFromParent(); material.dispose(); });
  }

  /** Spritesheet riêng của hiệu ứng, nạp khi dùng lần đầu; chưa có asset thì null. */
  private fxSheet(name: string): Promise<Sheet | null> {
    const id = THEME.fx[name];
    let sheet = this.fxSheets.get(name);
    if (!sheet) this.fxSheets.set(name, (sheet = id ? loadSheet(id).catch(() => null) : Promise.resolve(null)));
    return sheet;
  }

  private async runFx(name: string, at: THREE.Vector3, speed: number, to?: THREE.Vector3, size = 2.6): Promise<void> {
    const sheet = await this.fxSheet(name);
    if (sheet && !to) return this.playSheet(sheet, at, speed, size);
    const fx = createFx(name, to);
    if (!fx) return;
    fx.node.position.copy(at);
    this.world.add(fx.node);
    await this.tween(fx.seconds / speed, fx.update, (k) => k);
    fx.dispose();
  }

  private face(pv: PieceView, to: THREE.Vector3) {
    const d = to.clone().sub(pv.group.position);
    if (d.lengthSq() < 1e-4) return;
    pv.heading = Math.atan2(d.x, d.z) - Math.PI / 2; // đầu ngựa hướng +x cục bộ
  }

  private tween(dur: number, update: (k: number) => void, ease = easeInOut): Promise<void> {
    return new Promise((res) => {
      if (dur < 0.016 || this.disposed) { update(1); return res(); } // ngắn hơn một khung hình
      this.tweens.push({ t: 0, dur, update, done: res, ease });
    });
  }

  private hop(pv: PieceView, to: THREE.Vector3, dur: number, height = 0.45): Promise<void> {
    const from = pv.group.position.clone();
    this.face(pv, to);
    return this.tween(dur, (k) => {
      pv.group.position.lerpVectors(from, to, k);
      pv.group.position.y = from.y + (to.y - from.y) * k + Math.sin(k * Math.PI) * height;
    });
  }

  /** `victims`: quân sẽ bị đá ngay sau nước đi này. */
  async animateMove(pieceId: number, path: number[], speed = 1, victims: number[] = [], trail?: string): Promise<void> {
    const pv = this.pieces.get(pieceId); if (!pv) return;
    for (const id of victims) this.leaving.add(id);
    pv.group.scale.setScalar(1);
    const per = Math.min(0.14, 1.1 / Math.max(1, path.length)) / speed;
    this.trail = trail ? { pieceId, name: trail, next: 0 } : null;
    for (const prog of path) {
      const to = this.pieceWorld(pv.seat, prog, pieceId % 4);
      await this.hop(pv, to, pv.prog === -1 ? 0.45 / speed : per, pv.prog === -1 ? 1.1 : 0.4);
      pv.prog = prog;
    }
    this.trail = null;
    this.arrange();
  }

  private lastCaptureAt: THREE.Vector3 | null = null;
  /** Vụ nổ vàng của combo đá liên tiếp; `tier` 1 = Song Cước, 2 = Tam Cước, 3 = Liên Hoàn Cước. */
  /** Rung bàn theo lời bình; `strength` 0..1. */
  shake(strength: number) {
    this.shakeT = 0.2 + 0.25 * strength;
    this.shakeAmp = 0.08 + 0.22 * strength;
  }
  async playComboBurst(pieceId: number, tier: number, speed = 1): Promise<void> {
    const pv = this.pieces.get(pieceId); if (!pv) return;
    const sheet = await this.fxSheet('combo_burst');
    if (sheet) await this.playSheet(sheet, pv.group.position.clone(), speed, 2.6 + tier * 0.7, Math.min(sheet.rows - 1, tier - 1));
    else await this.runFx('streak', pv.group.position.clone(), speed);
  }
  /** Vụ nổ lên cấp trên từng quân của người chơi; hàng của spritesheet = cấp − 1. */
  async playLevelBurst(pieceIds: number[], level: number, speed = 1): Promise<void> {
    const sheet = await this.fxSheet('level_up_burst');
    if (!sheet) return;
    const row = Math.min(sheet.rows - 1, Math.max(0, level - 1));
    await Promise.all(pieceIds.map((id) => { const pv = this.pieces.get(id); return pv ? this.playSheet(sheet, pv.group.position.clone(), speed, 2.8, row) : Promise.resolve(); }));
  }
  /** Vệt năng lượng nối ô quân bị đá lần trước tới quân bị đá lần này. Gọi trước `animateCapture`. */
  async playComboTrail(pieceId: number, speed = 1): Promise<void> {
    const pv = this.pieces.get(pieceId), from = this.lastCaptureAt;
    const sheet = await this.fxSheet('combo_trail');
    if (!pv || !from || !sheet) return;
    const a = from.clone().setY(from.y + 0.6), b = pv.group.position.clone().setY(pv.group.position.y + 0.6);
    if (a.distanceTo(b) < 0.1) return;
    const strip = this.boltStrip(sheet, a, b);
    Board3D.frame(strip.map, sheet, 0);
    this.world.add(strip.mesh);
    await this.tween(0.6 / speed, (k) => {
      Board3D.frame(strip.map, sheet, Math.floor(k * 0.6 * sheet.fps) % sheet.frames);
      (strip.mesh.material as THREE.MeshBasicMaterial).opacity = k < 0.6 ? 1 : (1 - k) / 0.4;
    }, (k) => k);
    strip.mesh.removeFromParent(); strip.mesh.geometry.dispose(); (strip.mesh.material as THREE.Material).dispose(); strip.map.dispose();
  }

  async animateCapture(pieceId: number, speed = 1, attacker?: Seat): Promise<void> {
    const pv = this.pieces.get(pieceId); if (!pv) return;
    this.lastCaptureAt = pv.group.position.clone();
    this.shakeT = 0.28;
    this.shakeAmp = 0.14;
    void this.runFx('capture', pv.group.position.clone(), speed);
    this.playEffect(this.captureSheet, pv.group.position, attacker ?? pv.seat, speed);
    const to = this.pieceWorld(pv.seat, -1, pieceId % 4);
    const from = pv.group.position.clone();
    this.face(pv, to);
    await this.tween(0.7 / speed, (k) => {
      pv.group.position.lerpVectors(from, to, k);
      pv.group.position.y = from.y + Math.sin(k * Math.PI) * 2.2;
      pv.group.rotation.z = k * Math.PI * 4 * (1 - k);
      if (pv.sprite) pv.sprite.node.material.rotation = pv.group.rotation.z;
    });
    pv.group.rotation.z = 0;
    if (pv.sprite) pv.sprite.node.material.rotation = 0;
    pv.prog = -1;
    this.leaving.delete(pieceId);
    this.arrange();
  }

  async pop(pieceId: number): Promise<void> {
    const pv = this.pieces.get(pieceId); if (!pv) return;
    const base = pv.group.scale.x;
    await this.tween(0.3, (k) => pv.group.scale.setScalar(base * (1 + Math.sin(k * Math.PI) * 0.35)));
    pv.group.scale.setScalar(base);
  }

  /** Chạy một spritesheet hướng camera tại vị trí cho trước, tô theo màu ghế. */
  /** Spritesheet vẽ sẵn màu, chân quân ở 75% chiều cao khung. */
  /** `row`: chỉ chạy các khung trên một hàng của sheet nhiều hàng (vd 3 mức combo). */
  private async playSheet(sheet: Sheet, at: THREE.Vector3, speed: number, size: number, row?: number): Promise<void> {
    const map = sheet.texture.clone();
    map.repeat.set(1 / sheet.cols, 1 / sheet.rows);
    const fx = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false }));
    fx.center.set(0.5, 0.25); fx.position.copy(at); fx.scale.setScalar(size); fx.renderOrder = 4;
    this.world.add(fx);
    await this.tween(sheet.frames / sheet.fps / speed, (k) => {
      const i = Math.min(sheet.frames - 1, Math.floor(k * sheet.frames));
      map.offset.set((i % sheet.cols) / sheet.cols, 1 - ((row ?? Math.floor(i / sheet.cols)) + 1) / sheet.rows);
    }, (k) => k);
    this.world.remove(fx); fx.material.dispose(); map.dispose();
  }

  private playEffect(sheet: Sheet | null, at: THREE.Vector3, seat: Seat, speed: number, color?: number) {
    if (!sheet) return;
    const map = sheet.texture.clone();
    map.repeat.set(1 / sheet.cols, 1 / sheet.rows);
    const fx = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: color ?? SEAT_HEX[seat], transparent: true, depthTest: false }));
    fx.position.copy(at).add(new THREE.Vector3(0, 0.45, 0));
    fx.scale.setScalar(2);
    this.world.add(fx);
    void this.tween(sheet.frames / sheet.fps / speed, (k) => {
      const i = Math.min(sheet.frames - 1, Math.floor(k * sheet.frames));
      map.offset.set((i % sheet.cols) / sheet.cols, 1 - (Math.floor(i / sheet.cols) + 1) / sheet.rows);
    }, (k) => k).then(() => { this.world.remove(fx); fx.material.dispose(); map.dispose(); });
  }

  // ---------- xúc xắc ----------
  private static faceQuat(v: number): THREE.Quaternion {
    const q = new THREE.Quaternion(), e = new THREE.Euler();
    switch (v) {
      case 1: break;
      case 6: e.set(Math.PI, 0, 0); break;
      case 3: e.set(0, 0, Math.PI / 2); break;
      case 4: e.set(0, 0, -Math.PI / 2); break;
      case 2: e.set(-Math.PI / 2, 0, 0); break;
      default: e.set(Math.PI / 2, 0, 0); break; // 5
    }
    return q.setFromEuler(e);
  }

  async animateDice(values: number[], seat: Seat, speed = 1): Promise<void> {
    // đặt xúc xắc trước mặt người đang tung (phía ghế của họ), hai viên nằm cạnh nhau
    const side = this.yardCenter(seat).clone().multiplyScalar(0.35);
    const across = new THREE.Vector3(-side.z, 0, side.x).normalize().multiplyScalar(1.15);
    for (const die of this.dice) die.visible = false;
    await Promise.all(values.map((value, i) => {
      const die = this.dice[i];
      die.visible = true;
      const shift = across.clone().multiplyScalar(values.length > 1 ? i - 0.5 : 0);
      const start = this.diceHome.clone().add(shift).add(new THREE.Vector3(side.x, 3.2, side.z));
      const end = this.diceHome.clone().add(shift).add(new THREE.Vector3(side.x * 0.5, 0, side.z * 0.5));
      const spin = new THREE.Vector3(Math.random() * 6 + 6, Math.random() * 6 + 6, Math.random() * 6 + 6);
      const q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6));
      const yaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (Math.random() - 0.5) * 1.2);
      const qEnd = yaw.multiply(Board3D.faceQuat(value));
      return this.tween(0.75 / speed, (k) => {
        die.position.lerpVectors(start, end, k);
        die.position.y = end.y + (1 - k) * (start.y - end.y) + Math.abs(Math.sin(k * Math.PI * 3)) * (1 - k) * 0.9;
        const e = new THREE.Euler(spin.x * (1 - k), spin.y * (1 - k), spin.z * (1 - k));
        const qs = new THREE.Quaternion().setFromEuler(e).multiply(q0);
        die.quaternion.copy(qs).slerp(qEnd, k * k);
        if (k >= 1) { die.quaternion.copy(qEnd); die.position.copy(end); }
      }, (k) => k);
    }));
  }
  hideDice() { for (const die of this.dice) die.visible = false; }

  // ---------- vòng lặp ----------
  private loop = (now: number) => {
    this.raf = requestAnimationFrame(this.loop);
    // chế độ nhẹ: tối đa ~30 khung/giây, nửa tải GPU mà hoạt ảnh vẫn theo thời gian thực
    if (this.lowQ && now - this.last < 30) return;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.time += dt;
    for (let i = this.tweens.length - 1; i >= 0; i--) {
      const tw = this.tweens[i];
      tw.t += dt;
      const k = Math.min(1, tw.t / tw.dur);
      tw.update((tw.ease ?? easeInOut)(k));
      if (k >= 1) { this.tweens.splice(i, 1); tw.done(); }
    }
    if (this.shieldSheet) {
      const { frames, fps, cols, rows } = this.shieldSheet;
      const i = Math.floor(this.time * fps) % frames;
      for (const fx of this.shieldFx.values()) fx.map?.offset.set((i % cols) / cols, 1 - (Math.floor(i / cols) + 1) / rows);
    }
    for (const crate of this.crates) crate.rotation.y = this.time;
    this.gates.update(dt);
    this.torches?.update(this.time);
    for (const aura of this.auras) aura.update(this.time);
    for (const l of this.loops) Board3D.frame(l.map, l.sheet, Math.floor(this.time * l.sheet.fps) % l.sheet.frames);
    if (this.trail && this.time >= this.trail.next) {
      const pv = this.pieces.get(this.trail.pieceId);
      this.trail.next = this.time + (THEME.fx[`trail_${this.trail.name}`] ? 0.09 : 0.025);
      if (pv) this.dropTrail(this.trail.name, pv.group.position, 1);
    }
    // quân xoay về hướng đi, quân hợp lệ nhấp nhô
    for (const pv of this.pieces.values()) {
      const cur = pv.group.rotation.y;
      let d = pv.heading - cur;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      pv.group.rotation.y = cur + d * Math.min(1, dt * 12);
      const horse = pv.group.userData.horse as THREE.Object3D;
      const isLegal = this.legal.has(pv.id);
      const sel = this.selected === pv.id;
      const bob = isLegal && this.tweens.length === 0 ? Math.abs(Math.sin(this.time * 5 + pv.id)) * (sel ? 0.28 : 0.14) : 0;
      horse.position.y = 0.22 + bob;
      const m = pv.base.material as THREE.MeshStandardMaterial;
      m.emissive.set(isLegal ? 0xffffff : 0x000000);
      m.emissiveIntensity = isLegal ? 0.18 + Math.sin(this.time * 6) * 0.1 + (sel ? 0.25 : 0) : 0;
      pv.ring.visible = isLegal;
      const swirl = this.reversing.get(pv.id);
      if (swirl) swirl.rotation.y = -this.time * 3;
      pv.arrow.visible = isLegal && this.tweens.length === 0;
      if (pv.arrow.visible) pv.arrow.position.y = ARROW_Y + Math.sin(this.time * 6) * 0.08 + (sel ? 0.12 : 0);
      if (isLegal) pv.ring.scale.setScalar((sel ? 1.15 : 1) + Math.sin(this.time * 6) * 0.08);
      if (pv.mood && this.time >= pv.mood.until) {
        pv.mood = undefined;
        if (pv.sprite) pv.sprite.node.material.map = pv.sprite.textures[pv.sprite.flipped ? 1 : 0];
      }
      if (pv.sprite) {
        pv.sprite.node.position.y = 0.05 + bob;
        // lật ngang theo hướng đi nhìn từ camera; vùng đệm để không nhấp nháy khi đi thẳng về phía camera
        const right = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 0);
        const side = Math.cos(pv.heading) * right.x - Math.sin(pv.heading) * right.z;
        if (Math.abs(side) > 0.2 && side < 0 !== pv.sprite.flipped) {
          pv.sprite.flipped = side < 0;
          pv.sprite.node.material.map = (pv.mood?.textures ?? pv.sprite.textures)[pv.sprite.flipped ? 1 : 0];
        }
      }
    }
    this.yardGlow.forEach((g, s) => {
      const on = this.activeSeat === s;
      const mat = g.material as THREE.MeshBasicMaterial;
      mat.color.set(SEAT_HEX[s]);
      mat.opacity = on ? 0.55 + Math.sin(this.time * 4) * 0.25 : 0;
    });
    if (this.ghost.visible) {
      this.ghostRing.scale.setScalar(1 + Math.sin(this.time * 6) * 0.12);
    }
    if (this.shakeT > 0) {
      this.shakeT -= dt;
      this.world.position.set((Math.random() - 0.5) * this.shakeAmp, 0, (Math.random() - 0.5) * this.shakeAmp);
    } else this.world.position.set(0, 0, 0);
    this.controls.update();
    this.fit();
    this.scenery?.update(this.time, this.controls.getAzimuthalAngle() - this.homeAzimuth);
    this.renderer.render(this.scene, this.camera);

    // chất lượng thích ứng: tụt dưới ~40 fps kéo dài thì tắt bóng + giảm độ phân giải
    if (!this.lowQ) {
      this.slow = dt > 0.026 ? this.slow + dt : Math.max(0, this.slow - dt * 2);
      if (this.slow > 2.5) {
        this.lowQ = true;
        this.renderer.shadowMap.enabled = false;
        this.renderer.setPixelRatio(1);
        this.torches?.setTier('low'); // trước khi đánh dấu vẽ lại material: số đèn thay đổi
        this.scene.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) m.needsUpdate = true; });
        this.scenery?.setStill(true);
        this.opts.onQuality?.(true);
      }
    }
  };

  // ---------- chọn vị trí trên bàn ----------
  /** Các phương án đặt vùng (mỗi phương án là một dải ô). Chạm ô để xem trước, chạm lại để xác nhận. null = tắt. */
  setTileChoices(list: { value: number; tiles: number[]; center: number }[] | null) {
    this.tileChoices = list && list.length ? list : null;
    this.choicePreview = null;
    this.drawChoices();
  }
  private drawChoices() {
    for (const m of this.choiceMarks.children) (m as THREE.Mesh).geometry.dispose();
    this.choiceMarks.clear();
    if (!this.choiceMarks.parent) this.world.add(this.choiceMarks);
    if (!this.tileChoices) return;
    const preview = this.tileChoices.find((c) => c.value === this.choicePreview);
    const all = new Set(this.tileChoices.flatMap((c) => c.tiles));
    const geo = new THREE.PlaneGeometry(K * 0.9, K * 0.9);
    for (const t of all) {
      const on = !!preview?.tiles.includes(t);
      const mat = new THREE.MeshBasicMaterial({ color: on ? 0x6bdc5a : 0xffd45a, transparent: true, opacity: on ? 0.85 : 0.4, depthWrite: false });
      const m = new THREE.Mesh(geo.clone(), mat);
      m.rotation.x = -Math.PI / 2; m.renderOrder = 2;
      m.position.copy(this.worldOf(this.map.tiles[t].pos, TILE_Y + 0.1));
      this.choiceMarks.add(m);
    }
    geo.dispose();
  }
  private tileUnder(ev: PointerEvent): number | null {
    const r = this.canvas.getBoundingClientRect();
    this.ptr.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(this.ptr, this.camera);
    const hit = this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -(TILE_Y + 0.1)), new THREE.Vector3());
    if (!hit || !this.tileChoices) return null;
    let best: number | null = null, bestD = (K * 0.75) ** 2;
    for (const t of new Set(this.tileChoices.flatMap((c) => c.tiles))) {
      const p = this.worldOf(this.map.tiles[t].pos);
      const d = (p.x - hit.x) ** 2 + (p.z - hit.z) ** 2;
      if (d < bestD) { bestD = d; best = t; }
    }
    return best;
  }
  private chooseOnTile(tile: number) {
    if (!this.tileChoices) return;
    // trong các phương án chứa ô vừa chạm, lấy phương án có tâm gần ô nhất (ô nằm giữa vùng)
    const idx = (c: { tiles: number[] }) => c.tiles.indexOf(tile);
    const mine = this.tileChoices.filter((c) => idx(c) >= 0);
    if (!mine.length) return;
    const pick = mine.reduce((a, b) => Math.abs(idx(a) - (a.tiles.length - 1) / 2) <= Math.abs(idx(b) - (b.tiles.length - 1) / 2) ? a : b);
    if (this.choicePreview === pick.value) { this.opts.onTileChoice?.(pick.value); return; }
    this.choicePreview = pick.value;
    this.drawChoices();
  }

  // ---------- chọn quân ----------
  private pick(ev: PointerEvent): number | null {
    const r = this.canvas.getBoundingClientRect();
    this.ptr.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(this.ptr, this.camera);
    const objs: THREE.Object3D[] = [];
    for (const id of this.legal) { const pv = this.pieces.get(id); if (pv) objs.push(pv.group); }
    const hits = this.ray.intersectObjects(objs, true);
    if (hits.length) { const id = hits[0].object.userData.pieceId; if (typeof id === 'number') return id; }
    // chạm vào vòng đích cũng tính là xác nhận
    if (this.ghost.visible && this.selected !== null) {
      const h = this.ray.intersectObject(this.ghost, true);
      if (h.length) return this.selected;
    }
    // nới vùng chạm: quân hợp lệ gần nhất trong 0.7 đơn vị theo màn hình
    let best: number | null = null, bestD = 0.06;
    for (const id of this.legal) {
      const pv = this.pieces.get(id); if (!pv) continue;
      const p = pv.group.position.clone().setY(0.4).project(this.camera);
      const d = Math.hypot(p.x - this.ptr.x, p.y - this.ptr.y);
      if (d < bestD) { bestD = d; best = id; }
    }
    return best;
  }
  /** Quân bất kỳ dưới điểm chạm (để xem hiệu ứng), không cần là nước đi hợp lệ. */
  private pickAny(ev: PointerEvent): number | null {
    const r = this.canvas.getBoundingClientRect();
    this.ptr.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(this.ptr, this.camera);
    const hits = this.ray.intersectObjects([...this.pieces.values()].map((pv) => pv.group), true);
    for (const h of hits) { const id = h.object.userData.pieceId; if (typeof id === 'number') return id; }
    let best: number | null = null, bestD = 0.05;
    for (const [id, pv] of this.pieces) {
      const p = pv.group.position.clone().setY(0.4).project(this.camera);
      const d = Math.hypot(p.x - this.ptr.x, p.y - this.ptr.y);
      if (d < bestD) { bestD = d; best = id; }
    }
    return best;
  }
  private holdTimer: ReturnType<typeof setTimeout> | undefined;
  private held = false;
  private hoverId: number | null = null;
  private onDown = (e: PointerEvent) => {
    this.downAt = [e.clientX, e.clientY];
    this.held = false;
    this.opts.onInspect?.(null, 0, 0);
    // cảm ứng: nhấn giữ ~0,45 giây trên một quân để xem hiệu ứng (nhấn nhanh vẫn là chọn quân)
    if (e.pointerType !== 'mouse') {
      clearTimeout(this.holdTimer);
      const x = e.clientX, y = e.clientY;
      this.holdTimer = setTimeout(() => {
        if (!this.downAt) return;
        const id = this.pickAny(e);
        if (id !== null) { this.held = true; this.opts.onInspect?.(id, x, y); }
      }, 450);
    }
  };
  private onUp = (e: PointerEvent) => {
    if (!this.downAt) return;
    const moved = Math.hypot(e.clientX - this.downAt[0], e.clientY - this.downAt[1]);
    this.downAt = null;
    clearTimeout(this.holdTimer);
    if (this.held) { this.held = false; return; } // nhấn giữ để xem hiệu ứng, không phải chọn quân
    if (moved > 6) return; // kéo xoay camera, không phải chạm
    if (this.tileChoices) { const t = this.tileUnder(e); if (t !== null) this.chooseOnTile(t); return; }
    const id = this.legal.size ? this.pick(e) : null;
    if (id !== null) this.opts.onPick(id);
  };
  private onMove = (e: PointerEvent) => {
    if (this.downAt && Math.hypot(e.clientX - this.downAt[0], e.clientY - this.downAt[1]) > 6) clearTimeout(this.holdTimer);
    if (e.buttons) return;
    if (e.pointerType === 'mouse') {
      // rê chuột: tooltip hiệu ứng theo quân dưới con trỏ
      const hover = this.pickAny(e);
      if (hover !== this.hoverId) { this.hoverId = hover; this.opts.onInspect?.(hover, e.clientX, e.clientY); }
      else if (hover !== null) this.opts.onInspect?.(hover, e.clientX, e.clientY);
    }
    if (this.legal.size === 0) return;
    this.canvas.style.cursor = this.pick(e) !== null ? 'pointer' : 'grab';
  };
  private noMenu = (e: Event) => e.preventDefault(); // nhấn giữ trên điện thoại không hiện menu của trình duyệt
  private onLeave = () => { this.hoverId = null; this.opts.onInspect?.(null, 0, 0); };

  dispose() {
    this.disposed = true;
    this.flushTweens();
    cancelAnimationFrame(this.raf);
    this.resizeObs.disconnect();
    this.canvas.removeEventListener('pointerdown', this.onDown);
    this.canvas.removeEventListener('pointerup', this.onUp);
    this.canvas.removeEventListener('pointermove', this.onMove);
    this.canvas.removeEventListener('pointerleave', this.onLeave);
    this.canvas.removeEventListener('contextmenu', this.noMenu);
    clearTimeout(this.holdTimer);
    this.controls.dispose();
    this.scenery?.dispose();
    this.torches?.dispose();
    this.gates.dispose(); // trước khi duyệt cảnh, để không giải phóng hình học dùng chung
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if ((o as THREE.Sprite).isSprite) { (o as THREE.Sprite).material.dispose(); return; } // hình học sprite dùng chung
      if (m.geometry && m.geometry !== HORSE_GEO && m.geometry !== MANE_GEO) m.geometry.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => x.dispose());
    });
    this.diceTex.forEach((t) => t.dispose());
    this.sleepTex?.dispose();
    this.renderer.dispose();
  }
}
