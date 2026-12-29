// Âm thanh: clip Arcade 16-bit của Codex (qua AssetManager, ưu tiên OGG, dự phòng MP3) + WebAudio tổng hợp làm phương án cuối.
// Một AudioContext duy nhất, ba bus: master → (music | sfx). Clip chưa tải xong hoặc hỏng thì dùng tiếng tổng hợp, không bao giờ cả hai.
import { NEIGHS, neighGate, type Neigh } from './neigh';
import { assets, assetsReady } from './assets';
import { useAudioSettings } from './audioSettings';

let ctx: AudioContext | null = null;
let enabled = true;
let master: GainNode, musicBus: GainNode, sfxBus: GainNode, duckBus: GainNode, voiceBus: GainNode;

function context(): AudioContext | null {
  if (ctx) return ctx;
  try {
    ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    master = ctx.createGain(); musicBus = ctx.createGain(); sfxBus = ctx.createGain(); duckBus = ctx.createGain(); voiceBus = ctx.createGain();
    voiceBus.connect(master);
    duckBus.connect(musicBus); musicBus.connect(master); sfxBus.connect(master); master.connect(ctx.destination);
    applyVolumes();
    return ctx;
  } catch { return null; }
}
function applyVolumes() {
  if (!ctx) return;
  const a = useAudioSettings.getState(), t = ctx.currentTime;
  master.gain.setTargetAtTime(enabled ? a.master : 0, t, 0.03);
  musicBus.gain.setTargetAtTime(a.musicOn ? a.music : 0, t, 0.03);
  sfxBus.gain.setTargetAtTime(a.sfxOn ? a.sfx : 0, t, 0.03);
  voiceBus.gain.setTargetAtTime(a.voiceOn ? a.voice : 0, t, 0.03);
}
useAudioSettings.subscribe(applyVolumes);

export const setSoundEnabled = (on: boolean) => { enabled = on; applyVolumes(); };

/** Context đang chạy để phát âm tổng hợp; null nếu tắt tiếng. Đầu ra của bus sfx: dùng `sfxOut`. */
export function ac(): AudioContext | null {
  if (!enabled) return null;
  const c = context();
  if (c && c.state === 'suspended') void c.resume().catch(() => {});
  return c;
}
export const sfxOut = (): AudioNode => { context(); return sfxBus; };

// Trình duyệt chặn phát tiếng trước thao tác đầu tiên: mở khóa ở lần chạm/bấm đầu.
if (typeof document !== 'undefined') {
  const unlock = () => {
    const c = context();
    if (c && c.state !== 'running') void c.resume().then(() => { startPending(); }).catch(() => {});
    else startPending();
    if (c?.state === 'running') for (const e of ['pointerdown', 'keydown', 'touchend']) document.removeEventListener(e, unlock, true);
  };
  for (const e of ['pointerdown', 'keydown', 'touchend']) document.addEventListener(e, unlock, true);
}

function tone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.12, delay = 0, slideTo?: number) {
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(sfxOut()); o.start(t0); o.stop(t0 + dur + 0.02);
}
function noise(dur: number, vol = 0.1) {
  const c = ac(); if (!c) return;
  const buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
  f.type = 'bandpass'; f.frequency.value = 1800;
  g.gain.value = vol; s.buffer = buf; s.connect(f).connect(g).connect(sfxOut()); s.start();
}

// ── Clip ────────────────────────────────────────────────────────────────────────
export type Pack = 'sfx_board' | 'sfx_ui' | 'sfx_skills' | 'announcer_sfx' | 'announcer_voice' | 'item_banner_sfx' | 'team_announcer_sfx';
/** asset đã có trong manifest chưa (gói tùy chọn thì hỏi trước để khỏi cảnh báo) */
export const hasAsset = (id: string) => !!assets.get(id);
const buffers = new Map<string, AudioBuffer>();
const loading = new Map<string, Promise<AudioBuffer | null>>();
const failed = new Set<string>();

let ogg: boolean | undefined;
export const canOgg = () => (ogg ??= (() => { try { return !!document.createElement('audio').canPlayType('audio/ogg; codecs="vorbis"'); } catch { return false; } })());

function decode(c: AudioContext, data: ArrayBuffer): Promise<AudioBuffer | null> {
  // Safari cũ chỉ có bản callback
  return new Promise((resolve) => {
    try {
      const r = c.decodeAudioData(data, (b) => resolve(b), () => resolve(null));
      if (r && typeof r.then === 'function') r.then(resolve, () => resolve(null));
    } catch { resolve(null); }
  });
}

/** Chọn đúng một định dạng cho một tên âm thanh: OGG (role main) nếu chạy được, không thì MP3 (role fallback). */
export function pickFile(files: { role: string; path: string }[], name: string, preferOgg: boolean) {
  const mine = files.filter((f) => (f.path.split('/').pop() ?? '').replace(/\.[^.]+$/, '') === name);
  const main = mine.find((f) => f.role === 'main'), fb = mine.find((f) => f.role === 'fallback');
  return (preferOgg ? main ?? fb : fb ?? main) as any;
}

function loadBuffer(assetId: string, name: string): Promise<AudioBuffer | null> {
  const key = `${assetId}/${name}`;
  if (buffers.has(key)) return Promise.resolve(buffers.get(key)!);
  if (failed.has(key)) return Promise.resolve(null);
  let p = loading.get(key);
  if (!p) {
    p = (async () => {
      try {
        await assetsReady();
        const c = context(); if (!c) return null;
        const pref = canOgg();
        let data = await assets.loadFile(assetId, (files) => pickFile(files, name, pref));
        let buf = data ? await decode(c, data) : null;
        if (!buf && data) { // định dạng chính giải mã lỗi: thử bản dự phòng một lần
          data = await assets.loadFile(assetId, (files) => pickFile(files, name, !pref));
          buf = data ? await decode(c, data) : null;
        }
        if (buf) buffers.set(key, buf); else failed.add(key);
        return buf;
      } catch { failed.add(key); return null; } finally { loading.delete(key); }
    })();
    loading.set(key, p);
  }
  return p;
}

const namesOf = (assetId: string) => [...new Set((assets.get(assetId)?.files ?? []).filter((f) => f.role === 'main').map((f) => (f.path.split('/').pop() ?? '').replace(/\.[^.]+$/, '')))];
/** Tải nền cả gói (ví dụ gói hiệu ứng thường dùng lúc khởi động, gói kỹ năng khi vào trận). */
export async function preloadPack(pack: Pack) {
  await assetsReady();
  await Promise.all(namesOf(`audio.${pack}`).map((n) => loadBuffer(`audio.${pack}`, n)));
}
export const preloadSkillSounds = () => { void preloadPack('sfx_skills'); };

/** Phát một clip qua bus sfx. false nếu chưa sẵn sàng/hỏng/tắt → nơi gọi dùng tiếng tổng hợp. */
/** kênh độc chiếm: clip mới ngắt clip đang phát cùng kênh */
const channels = new Map<string, AudioBufferSourceNode>();
export function playClip(pack: Pack, name: string, o: { volume?: number; rate?: number; delay?: number; channel?: string } = {}): boolean {
  const assetId = `audio.${pack}`;
  const buf = buffers.get(`${assetId}/${name}`);
  if (!buf) { void loadBuffer(assetId, name); return false; }
  const c = ac(); if (!c || !useAudioSettings.getState().sfxOn) return true; // đã tắt: im lặng, không phát thêm tiếng tổng hợp
  try {
    const s = c.createBufferSource(), g = c.createGain();
    s.buffer = buf; if (o.rate) s.playbackRate.value = o.rate;
    g.gain.value = o.volume ?? 1;
    s.connect(g).connect(sfxOut());
    s.onended = () => { s.disconnect(); g.disconnect(); };
    if (o.channel) {
      try { channels.get(o.channel)?.stop(); } catch { /* đã dừng */ }
      channels.set(o.channel, s);
    }
    s.start(c.currentTime + (o.delay ?? 0));
    return true;
  } catch { return false; }
}
export const clipReady = (pack: Pack, name: string) => buffers.has(`audio.${pack}/${name}`);

// ── Giọng thông báo ─────────────────────────────────────────────────────────────
let voicing: { src: AudioBufferSourceNode; priority: number } | null = null;
let voiceWanted = 0;
export function stopVoice() {
  voiceWanted++;
  const v = voicing; voicing = null;
  if (v) try { v.src.stop(); } catch { /* đã dừng */ }
}
/** Chỉ một giọng tại một thời điểm: câu ưu tiên cao hơn hoặc bằng thì ngắt câu đang đọc, thấp hơn thì thôi. Thiếu tệp thì im lặng. */
export function playVoice(assetId: string, name: string, priority: number) {
  if (!useAudioSettings.getState().voiceOn || !hasAsset(assetId) || (voicing && voicing.priority > priority)) return;
  const wanted = ++voiceWanted;
  void loadBuffer(assetId, name).then((buf) => {
    const c = ac();
    if (!buf || !c || wanted !== voiceWanted) return;
    if (voicing) try { voicing.src.stop(); } catch { /* đã dừng */ }
    const src = c.createBufferSource();
    src.buffer = buf; src.connect(voiceBus);
    const me = { src, priority };
    voicing = me;
    src.onended = () => { if (voicing === me) voicing = null; src.disconnect(); };
    src.start();
  });
}

const last = new Map<string, string>();
/** Chọn ngẫu nhiên một biến thể, không lặp lại biến thể vừa dùng. */
function variant(group: string, names: string[]): string {
  const prev = last.get(group);
  const pool = names.length > 1 ? names.filter((n) => n !== prev) : names;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  last.set(group, pick);
  return pick;
}
export const pickVariant = variant;

// ── Nhạc nền ────────────────────────────────────────────────────────────────────
export type Track = 'menu' | 'match' | 'victory';
/** Bài đang chọn: tên bài + gói nhạc của bản đồ (asset `audio.music_<bản đồ>`); chưa có gói hoặc gói chưa giao thì dùng nhạc chung `audio.music`. */
interface Sel { track: Track; pack: string | null; key: string }
const COMMON = 'audio.music';
const sel = (track: Track, pack?: string | null): Sel => ({ track, pack: pack ?? null, key: `${pack ?? ''}|${track}` });
interface Playing { key: string; src: AudioBufferSourceNode; gain: GainNode }
let current: Playing | null = null;
let wanted: Sel | null = null;
let wantedStarted: string | null = null;
const FADE = 0.7;
const musicBuffers = new Map<string, { buf: AudioBuffer; asset: string }>();

async function loadTrack(s: Sel): Promise<{ buf: AudioBuffer; asset: string } | null> {
  const got = musicBuffers.get(s.key); if (got) return got;
  for (const asset of s.pack ? [s.pack, COMMON] : [COMMON]) {
    const buf = await loadBuffer(asset, s.track);
    if (buf) { const r = { buf, asset }; musicBuffers.set(s.key, r); return r; }
  }
  return null;
}

function stopTrack(p: Playing, c: AudioContext) {
  const now = c.currentTime;
  p.gain.gain.cancelScheduledValues(now);
  p.gain.gain.setValueAtTime(p.gain.gain.value, now);
  p.gain.gain.linearRampToValueAtTime(0, now + FADE);
  try { p.src.stop(now + FADE + 0.05); } catch { /* đã dừng */ }
  p.src.onended = () => { p.src.disconnect(); p.gain.disconnect(); };
}

async function startTrack(s: Sel) {
  const got = await loadTrack(s);
  if (wanted?.key !== s.key || !got) return; // đã đổi ý trong lúc tải
  const { buf, asset } = got;
  const c = context(); if (!c) return;
  if (current?.key === s.key) return;
  if (current) stopTrack(current, c);
  const meta = (assets.get(asset)?.meta ?? {}) as { loopStart?: Record<string, number>; loopEnd?: Record<string, number> };
  const src = c.createBufferSource(), gain = c.createGain();
  src.buffer = buf;
  if (s.track !== 'victory') {
    src.loop = true;
    src.loopStart = Math.max(0, meta.loopStart?.[s.track] ?? 0);
    const end = meta.loopEnd?.[s.track];
    src.loopEnd = end && end <= buf.duration ? end : buf.duration;
  }
  gain.gain.setValueAtTime(0, c.currentTime);
  gain.gain.linearRampToValueAtTime(1, c.currentTime + FADE);
  src.connect(gain).connect(duckBus);
  src.start();
  const me: Playing = { key: s.key, src, gain };
  current = me;
  wantedStarted = s.key;
  src.onended = () => { if (current === me) { current = null; } src.disconnect(); gain.disconnect(); };
}

function startPending() { if (wanted && wanted.key !== wantedStarted) void startTrack(wanted); }

/** Chọn bài nền; cùng bài thì giữ nguyên (không phát lại từ đầu), đổi bài thì chuyển mờ dần. null = dừng nhạc. */
export function setMusic(t: Track | null, pack?: string | null) {
  const next = t === null ? null : sel(t, pack);
  if (next?.key === wanted?.key) return;
  wanted = next;
  const c = context(); if (!c) return;
  if (next === null) { if (current) { stopTrack(current, c); current = null; } wantedStarted = null; return; }
  wantedStarted = null;
  if (c.state === 'running') void startTrack(next); // chưa mở khóa autoplay thì chờ thao tác đầu tiên
}

let duckDepth = 0;
/** Hạ nhạc nền ~40% khi có cut-in, trả lại êm khi xong. Đếm lồng nhau để cut-in liên tiếp không kẹt. */
export function duckMusic(on: boolean) {
  duckDepth = Math.max(0, duckDepth + (on ? 1 : -1));
  const c = ctx; if (!c) return;
  const target = duckDepth > 0 ? 0.6 : 1;
  duckBus.gain.cancelScheduledValues(c.currentTime);
  duckBus.gain.setTargetAtTime(target, c.currentTime, on ? 0.08 : 0.35);
}

/** Nạp sớm các âm hay dùng sau khi manifest sẵn sàng (không chặn màn hình). */
export function preloadCommon() { void preloadPack('sfx_ui'); void preloadPack('sfx_board'); }

const clip = (pack: Pack, name: string, volume = 1) => playClip(pack, name, { volume });
const seq = (pack: Pack, names: string[], group: string, volume = 1) => clip(pack, variant(group, names), volume);

const mayNeigh = neighGate();
export const sfx = {
  /** ngựa hí, phát chồng lên tiếng của sự kiện; chưa có clip thì im lặng */
  neigh(kind: Neigh) { if (mayNeigh(kind, performance.now() / 1000)) playClip('sfx_board', NEIGHS[kind].clip, { channel: 'neigh' }); },
  roll() { if (!seq('sfx_board', ['dice_roll', 'dice_roll_2'], 'dice')) { noise(0.45, 0.14); tone(220, 0.1, 'square', 0.04, 0.35); } },
  hop() { if (!seq('sfx_board', ['hop_1', 'hop_2', 'hop_3'], 'hop', 0.8)) { tone(520 + Math.random() * 80, 0.07, 'triangle', 0.09); noise(0.04, 0.05); } }, // tiếng vó
  /** quân ra chuồng/xuất quân */
  spawn() { if (!clip('sfx_board', 'spawn')) this.hop(); },
  /** đá quân thật sự (không dùng cho đẩy lùi, bẫy, hoán đổi). n = số quân bị đá liên tiếp trong lượt: từ quân thứ 2 hạ tiếng đá để nhường tiếng combo */
  capture(n = 1) {
    const ok = seq('sfx_board', ['capture', 'capture_2'], 'capture', n >= 2 ? 0.55 : 1);
    if (!ok) this.hit();
    if (n >= 2 && !clip('sfx_board', `combo_${Math.min(n, 4)}`)) this.streak(n);
  },
  /** va chạm khác (đẩy lùi, hoán đổi, phản chấn): giữ tiếng tổng hợp cũ */
  hit() { tone(420, 0.35, 'sawtooth', 0.1, 0, 90); noise(0.25, 0.12); },
  /** đá liên tiếp: chuỗi nốt đi lên (dự phòng khi chưa có clip combo) */
  streak(n: number) { const k = Math.min(n, 4); [392, 523, 659, 784, 1047, 1319].slice(0, k + 2).forEach((f, i) => tone(f * (1 + (k - 2) * 0.12), 0.18, 'square', 0.07, 0.12 + i * 0.07)); },
  /** thêm lượt */
  bonus() { if (!clip('sfx_board', 'bonus_turn')) [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'triangle', 0.12, i * 0.08)); },
  home() { if (!clip('sfx_board', 'home')) { tone(660, 0.12, 'sine', 0.12); tone(880, 0.18, 'sine', 0.12, 0.1); } },
  /** lên bậc chuồng cao nhất */
  /** lên cấp: dùng clip `level_up` khi Codex bàn giao, tạm thời là hợp âm đi lên */
  levelUp() { if (!clip('sfx_ui', 'level_up')) [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, 'triangle', 0.13, i * 0.09)); },
  homeBonus() { if (!clip('sfx_board', 'home_bonus')) this.bonus(); },
  /** đến lượt mình */
  turn() { if (!clip('sfx_board', 'turn_start')) { tone(740, 0.12, 'sine', 0.1); tone(990, 0.16, 'sine', 0.1, 0.1); } },
  /** cổng chuồng: mở khóa (0 ms), cánh cửa chuyển động (400 ms), xác nhận (1000 ms), khớp clip Gate_Open */
  gate(speed = 1) {
    tone(1245, 0.07, 'square', 0.06, 0.2 / speed); tone(1865, 0.12, 'triangle', 0.09, 0.27 / speed);
    tone(95, 0.6 / speed, 'sawtooth', 0.07, 0.4 / speed, 150);
    [523, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.1, (1 + i * 0.08) / speed));
  },
  /** giẫm bẫy */
  trap() { if (!clip('sfx_board', 'trap_trigger')) tone(200, 0.3, 'square', 0.08, 0, 80); },
  win() { if (!clip('sfx_board', 'win')) [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, 'triangle', 0.13, i * 0.12)); },
  lose() { if (!clip('sfx_board', 'lose')) [392, 330, 262].forEach((f, i) => tone(f, 0.28, 'triangle', 0.1, i * 0.16)); },
  itemPickup() { if (!seq('sfx_board', ['item_pickup', 'item_pickup_2'], 'pickup')) this.home(); },
  itemUse() { if (!clip('sfx_board', 'item_use')) this.turn(); },
  itemRespawn() { clip('sfx_board', 'item_respawn'); },
  /** băng giới thiệu kỹ năng */
  cutin() { if (!clip('sfx_skills', 'cutin_swoosh')) { noise(0.35, 0.09); tone(330, 0.3, 'sawtooth', 0.07, 0, 990); tone(784, 0.35, 'triangle', 0.12, 0.22); tone(1175, 0.4, 'sine', 0.09, 0.3); } },
  cutinItem() { if (!clip('sfx_ui', 'cutin_item')) { tone(880, 0.12, 'triangle', 0.1); tone(1320, 0.22, 'sine', 0.1, 0.09); } },
  skillReady() { clip('sfx_skills', 'skill_ready'); },
  click() { if (!clip('sfx_ui', 'click')) tone(600, 0.05, 'sine', 0.06); },
  select() { if (!clip('sfx_ui', 'select')) { tone(520, 0.07, 'triangle', 0.08); tone(780, 0.1, 'triangle', 0.08, 0.06); } },
  error() { if (!clip('sfx_ui', 'error')) tone(160, 0.15, 'square', 0.07); },
  toast() { clip('sfx_ui', 'toast'); },
  ready() { clip('sfx_ui', 'ready'); },
  matchFound() { clip('sfx_ui', 'match_found'); },
  emote() { clip('sfx_ui', 'emote'); },
  /** âm kỹ năng của nhân vật: stage = charge | activate | impact. false nếu chưa có clip → dùng tiếng tổng hợp */
  skill(id: string, stage: 'charge' | 'activate' | 'impact', volume = 1) { return clip('sfx_skills', `${id}_${stage}`, volume); },
  skillClipReady(id: string, stage: 'charge' | 'activate' | 'impact') { return clipReady('sfx_skills', `${id}_${stage}`); },
};
