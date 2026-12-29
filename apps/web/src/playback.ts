import { ANNOUNCER, comboId } from '@ccn/engine';
import { hasAnnouncerSfx, hooks, reset as resetAnnouncer, submit as announce } from './announcer/manager';
import { CHARACTERS, describeEffect, EFFECT_EVENTS, ITEMS, SKILLS, STATUSES, type Seat, type StampedEvent } from '@ccn/engine';
import type { Board3D } from './three/Board3D';
import { sfx } from './sound';
import { cinematicManager } from './cinematic/manager';
import { prefersReducedMotion } from './cinematic/settings';
import { SPEED } from './speed';
import { itemFloat } from './itemfx';
import { atlas } from './assets';
import { atlasCss } from '@ccn/assets';
import { mySeatOf, useGame, type LogLine } from './store';
import { observeTeamEvent } from './team/announce';
import { SEAT_NAME } from './theme';

let board: Board3D | null = null;
let lastMoved: number | null = null;
/** ghế vừa dùng vật phẩm cộng điểm: nước đi kế tiếp để lại vệt tốc độ */
let boosted: number | null = null;
/** hiệu ứng của kỹ năng / vật phẩm vừa dùng, cho các sự kiện đi sau nó */
let lastFx: string | null = null;
export const setBoard = (b: Board3D | null) => { board = b; };
hooks.shake = (strength) => board?.shake(strength);
hooks.confetti = () => { void confetti(); };

const queue: StampedEvent[] = [];
let running = false;
let bannerId = 0;
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Pháo giấy nhẹ bằng DOM (không tốn WebGL); bỏ qua khi người chơi bật giảm chuyển động. */
const CONFETTI_ART = ['gold', 'flame', 'jade', 'spark', 'curl', 'ruby'];
async function confetti() {
  if (typeof document === 'undefined' || prefersReducedMotion()) return;
  const art = await atlas('vfx.combo_confetti').catch(() => null);
  const box = document.createElement('div');
  box.className = 'confetti';
  const colors = ['#ffd45e', '#ff6b6b', '#5ec8ff', '#7be495', '#d18bff'];
  for (let i = 0; i < 36; i++) {
    const p = document.createElement('i');
    p.style.setProperty('--x', `${(Math.random() - 0.5) * 70}vw`);
    p.style.setProperty('--r', `${Math.round(Math.random() * 720 - 360)}deg`);
    p.style.setProperty('--d', `${0.9 + Math.random() * 0.9}s`);
    p.style.left = `${40 + Math.random() * 20}%`;
    const frame = art?.frames[CONFETTI_ART[i % CONFETTI_ART.length]];
    if (art && frame) {
      // hạt giấy kim tuyến do Codex vẽ (vfx.combo_confetti)
      const css = atlasCss(frame, art);
      p.className = 'art';
      p.style.setProperty('--s', `${22 + Math.round(Math.random() * 18)}px`);
      p.style.backgroundImage = `url(${art.url})`;
      p.style.backgroundSize = css.size;
      p.style.backgroundPosition = css.position;
    } else p.style.background = colors[i % colors.length];
    box.appendChild(p);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 2000);
}

function banner(text: string, kind: 'info' | 'good' | 'bad' = 'info') {
  useGame.setState({ banner: { text, kind, id: ++bannerId } });
  const id = bannerId;
  setTimeout(() => { if (useGame.getState().banner?.id === id) useGame.setState({ banner: null }); }, 1500);
}
let cutinId = 0;
let levelUpId = 0;
let revealId = 0;
let gateId = 0;
/** Băng lớn giữa màn hình; trả về khi đã lướt xong. */
async function cutIn(kind: 'skill' | 'item', defId: string | null, seat: number, speed: number, text = '') {
  const id = ++cutinId;
  const ms = (text ? 1700 : 1100) / speed;
  useGame.setState({ cutin: { kind, defId, seat, id, text, ms } });
  await sleep(ms);
  if (useGame.getState().cutin?.id === id) useGame.setState({ cutin: null });
}
function pushLog(text: string, kind: LogLine['kind'] = 'normal', seat?: number) {
  useGame.setState((s) => ({ log: [...s.log.slice(-60), { text, kind, seat, at: Date.now() }] }));
}
/** "quân 2 của An": số thứ tự theo vị trí trong bộ quân của ghế */
function pieceLabel(pieceId: number): string {
  const pieces = useGame.getState().pieces;
  const p = pieces.find((x) => x.id === pieceId);
  if (!p) return 'một quân';
  return `quân ${pieces.filter((x) => x.seat === p.seat).findIndex((x) => x.id === pieceId) + 1} của ${nameOf(p.seat)}`;
}
/** Các sự kiện hệ quả đứng ngay sau lần dùng kỹ năng / vật phẩm (cùng một bước, đã nằm trong hàng đợi). */
function followUps(): StampedEvent[] {
  const out: StampedEvent[] = [];
  for (const e of queue) { if (!EFFECT_EVENTS.has(e.type)) break; out.push(e); }
  return out;
}
/** Sự kiện đã được câu mô tả của cut-in nêu rồi: không ghi nhật ký lần nữa. */
const summarized = new Set<number>();
const nameOf = (seat: number) => useGame.getState().match?.seats.find((x) => x.seat === seat)?.name ?? SEAT_NAME[seat];

function setPiece(id: number, prog: number) {
  useGame.setState((s) => ({ pieces: s.pieces.map((p) => (p.id === id ? { ...p, prog } : p)) }));
}

export function enqueue(events: StampedEvent[]) {
  queue.push(...events);
  useGame.setState({ busy: true });
  void run();
}
/** Tăng mỗi lần reset: hoạt ảnh dở dang của trạng thái cũ không được ghi đè trạng thái mới. */
let generation = 0;
export function resetPlayback() { generation++; cinematicManager.reset(); resetAnnouncer(); queue.length = 0; summarized.clear(); useGame.setState({ busy: running }); }

async function run() {
  if (running) return;
  running = true;
  try {
    while (queue.length) {
      const ev = queue.shift()!;
      const speed = (queue.length > 3 ? 3 : 1) * (useGame.getState().ui.fast ? 2 : 1) * SPEED;
      await handle(ev, speed);
      observeTeamEvent(ev);
    }
  } finally {
    running = false;
    useGame.setState({ busy: false });
  }
}

/** Quân bị nước đi đang phát đá: các sự kiện `captured` đứng trước nước đi hay lượt tung kế tiếp. */
function victimsOfMove(): number[] {
  const out: number[] = [];
  for (const e of queue) {
    if (e.type === 'moved' || e.type === 'rolled') break;
    if (e.type === 'captured') out.push(e.pieceId);
  }
  return out;
}

async function handle(ev: StampedEvent, speed: number) {
  const st = useGame.getState();
  const gen = generation;
  switch (ev.type) {
    case 'rolled': {
      useGame.setState({ diceValue: null, dieChoice: null });
      sfx.roll();
      if (board) await board.animateDice(ev.values, ev.seat, speed); else await sleep(300 / speed);
      if (gen !== generation) break;
      useGame.setState({ diceValue: ev.values });
      pushLog(`${nameOf(ev.seat)} tung ${ev.values.join(' và ')}`);
      await sleep(180 / speed);
      break;
    }
    case 'moved': {
      lastMoved = ev.pieceId;
      if (ev.from === -1) pushLog(`${nameOf(ev.seat)} ra quân`);
      for (let i = 0; i < ev.path.length; i++) setTimeout(() => { if (i === 0 && ev.from === -1) { sfx.spawn(); sfx.neigh('spawn'); } else sfx.hop(); }, (i * 130) / speed);
      // lao tới / đi thêm bằng kỹ năng: để lại vệt theo hiệu ứng của kỹ năng nhân vật
      const character = ev.kind && ev.kind !== 'rewind' ? st.match?.seats.find((x) => x.seat === ev.seat)?.character : undefined;
      const trail = character ? SKILLS[CHARACTERS[character].skill]?.presentation.fx : boosted === ev.seat ? 'speed' : undefined;
      if (!ev.kind) boosted = null;
      if (board) await board.animateMove(ev.pieceId, ev.path, speed, victimsOfMove(), trail); else await sleep(200 / speed);
      if (gen === generation) setPiece(ev.pieceId, ev.to);
      break;
    }
    case 'captured': {
      const combo = comboId(ev.streak);
      // có gói âm thanh announcer thì chỉ giữ tiếng đá, không thì dùng tiếng combo sẵn có
      sfx.capture(hasAnnouncerSfx() ? 1 : ev.streak);
      sfx.neigh('capture');
      if (combo) {
        void board?.playComboTrail(ev.pieceId, speed);
        void board?.playComboBurst(ev.pieceId, Math.min(3, ev.streak), speed);
      }
      // có lời bình đi sau thì băng lời bình thay cho dòng chữ nhỏ
      if (queue[0]?.type !== 'announce') banner(`${nameOf(ev.seat)} đá ${nameOf(ev.victimSeat)}!`, 'bad');
      pushLog(`${nameOf(ev.seat)} đá quân của ${nameOf(ev.victimSeat)}${combo ? ` — ${ANNOUNCER.events[combo].title} ×${ev.streak}` : ''}`);
      // quân vừa đi tới là quân đá: nó cười, quân bị đá khóc
      if (board && lastMoved !== null) board.react(lastMoved, 'laugh');
      board?.react(ev.pieceId, 'cry');
      if (board) await board.animateCapture(ev.pieceId, speed, ev.seat); else await sleep(300 / speed);
      if (gen === generation) setPiece(ev.pieceId, -1);
      break;
    }
    case 'announce': {
      summarized.delete(ev.seq);
      announce({ key: `${st.match?.matchId}:${ev.seq}`, ids: ev.ids, seat: ev.seat, name: nameOf(ev.seat), streak: ev.streak });
      break;
    }
    case 'kick_blocked': summarized.delete(ev.seq); pushLog(`Khiên đỡ cú đá cho quân của ${nameOf(ev.seat)}`); break;
    case 'entered_home': {
      sfx.home();
      sfx.neigh('home');
      pushLog(`${nameOf(ev.seat)} lên chuồng bậc ${ev.step}`);
      board?.react(ev.pieceId, 'joy');
      if (board) await board.pop(ev.pieceId);
      break;
    }
    case 'skill_used': {
      const skill = SKILLS[ev.skillId];
      sfx.neigh('skill');
      const after = followUps();
      const eff = describeEffect(skill, after, pieceLabel);
      for (const e of after) summarized.add(e.seq);
      pushLog(`${nameOf(ev.seat)} dùng kỹ năng ${skill.name}`, 'skill', ev.seat); // chỉ tên kỹ năng, không kèm mô tả
      const onAlly = after.some((e) => e.type === 'status_applied' && e.seat === ev.seat);
      const fxName = (onAlly && skill.presentation.fxAlly) || skill.presentation.fx;
      lastFx = fxName;
      // Cinematic chỉ phản ánh sự kiện đã được máy chủ xác nhận. Bẫy ẩn: người khác không có vị trí (ev.target rỗng).
      const owner = useGame.getState().match?.seats.find((x) => x.seat === ev.seat);
      const changed = after.find((e) => e.type === 'die_changed') as Extract<StampedEvent, { type: 'die_changed' }> | undefined;
      const swapped = after.find((e) => e.type === 'swapped') as Extract<StampedEvent, { type: 'swapped' }> | undefined;
      const hit = after.find((e) => e.type === 'pushed' || e.type === 'slept' || e.type === 'shielded') as { pieceId: number } | undefined;
      const ids = swapped ? [swapped.pieceId, swapped.otherId] : hit ? [hit.pieceId] : ev.target !== undefined ? [ev.target] : [];
      let fx: Promise<void> | undefined;
      await cinematicManager.play({
        seat: ev.seat, skillId: ev.skillId, characterId: owner?.character, ownerName: nameOf(ev.seat), text: eff.text, speed,
        dice: changed ? { from: changed.from, to: changed.to } : skill.effects[0].op === 'reroll_die' ? { from: useGame.getState().diceValue ?? undefined } : undefined,
        points: () => ids.flatMap((id) => { const p = board?.screenPoint(id); return p ? [p] : []; }),
        // hiệu ứng lên quân cờ chạy đúng lúc cut-in vừa tắt
        onEnd: () => {
          if (gen !== generation) return;
          board?.highlight(eff.pieceIds, 1700 / speed);
          fx = board?.playFx(fxName, ev.seat, ev.target, speed);
        },
      });
      if (gen !== generation) break;
      await fx;
      break;
    }
    case 'die_changed': {
      useGame.setState({ diceValue: ev.to });
      if (!summarized.delete(ev.seq)) pushLog(`Xúc xắc ${ev.from.join(', ')} → ${ev.to.join(', ')}`);
      await sleep(400 / speed);
      break;
    }
    case 'pushed': {
      sfx.hit();
      if (!summarized.delete(ev.seq)) pushLog(`Quân của ${nameOf(ev.seat)} bị đẩy lùi ${ev.from - ev.to} ô`);
      board?.react(ev.pieceId, 'angry');
      if (board) await board.animateMove(ev.pieceId, ev.path, speed); else await sleep(400 / speed);
      if (gen === generation) setPiece(ev.pieceId, ev.to);
      break;
    }
    case 'shielded': summarized.delete(ev.seq); break;
    case 'shield_ended': summarized.delete(ev.seq); break; // khiên vẽ theo trạng thái lượt
    case 'no_moves': {
      const text = ev.partial ? `Bỏ số ${ev.values.join(', ')}` : 'Không có nước đi';
      banner(text, 'info');
      pushLog(`${nameOf(ev.seat)}: ${text.toLowerCase()}`);
      await sleep(1000 / speed);
      break;
    }
    case 'energy': {
      if (ev.drainPiece !== undefined) await board?.playDrain(ev.drainPiece, speed);
      break;
    }
    case 'item_gained': {
      const name = ev.itemId ? ITEMS[ev.itemId].name : 'một vật phẩm';
      if (ev.itemId) banner(`${nameOf(ev.seat)} nhặt được ${name}`, 'good');
      pushLog(`${nameOf(ev.seat)} nhặt được ${name}`);
      void itemFloat('pickup', ev.itemId, lastMoved !== null ? board?.screenPoint(lastMoved) ?? null : null);
      await sleep(500 / speed);
      break;
    }
    case 'item_used': {
      const name = ev.itemId ? ITEMS[ev.itemId].name : 'một vật phẩm';
      sfx.itemUse();
      const after = followUps();
      const eff = describeEffect(ev.itemId ? ITEMS[ev.itemId] : undefined, after, pieceLabel);
      for (const e of after) summarized.add(e.seq);
      pushLog(`${nameOf(ev.seat)} dùng vật phẩm ${name}: ${eff.text}`, 'item', ev.seat);
      board?.highlight(eff.pieceIds, 1700 / speed);
      // vật phẩm đặt bẫy là thông tin giấu: không có cảnh giới thiệu (cut-in) và không hiệu ứng nổi
      const hidden = !ev.itemId || ITEMS[ev.itemId].effects.some((e) => e.op === 'place_trap');
      if (!hidden) await cutIn('item', ev.itemId, ev.seat, speed, eff.text);
      if (gen !== generation) break;
      lastFx = ev.itemId ? ITEMS[ev.itemId].presentation.fx : null;
      // vật phẩm giấu (bẫy của người khác) không được lộ vị trí hay loại
      if (!hidden && ev.itemId) void itemFloat('active', ev.itemId, ev.target !== undefined ? board?.screenPoint(ev.target) ?? null : lastMoved !== null ? board?.screenPoint(lastMoved) ?? null : null);
      if (lastFx) await board?.playFx(lastFx, ev.seat, ev.target, speed);
      // cú tác động riêng theo loại hiệu ứng, và vệt tốc độ cho nước đi được cộng điểm
      const ops = hidden || !ev.itemId ? [] : ITEMS[ev.itemId].effects.map((e) => e.op);
      for (const op of ['cleanse', 'dispel'] as const) if (ops.includes(op)) await board?.playFx(`hit_${op}`, ev.seat, ev.target, speed);
      if (ops.includes('modify_die')) boosted = ev.seat;
      break;
    }
    case 'swapped': {
      sfx.hit();
      banner(`${nameOf(ev.seat)} đổi chỗ quân!`, 'bad');
      board?.playLink(lastFx ?? 'fire', ev.pieceId, ev.otherId, speed);
      if (board) await Promise.all([board.animateMove(ev.pieceId, [ev.to], speed), board.animateMove(ev.otherId, [ev.otherTo], speed)]);
      else await sleep(500 / speed);
      if (gen === generation) { setPiece(ev.pieceId, ev.to); setPiece(ev.otherId, ev.otherTo); }
      break;
    }
    case 'slept':
      if (lastFx === 'ice') board?.markFrozen(ev.pieceId);
      if (!summarized.delete(ev.seq)) pushLog(`Một quân của ${nameOf(ev.seat)} ngủ mất lượt tới`);
      break;
    case 'status_applied':
      if (!summarized.delete(ev.seq)) pushLog(`${pieceLabel(ev.pieceId)} bị ${STATUSES[ev.status]?.name.toLowerCase() ?? ev.status} ${ev.turns} lượt`);
      break;
    case 'status_blocked':
      if (!summarized.delete(ev.seq)) pushLog(`${pieceLabel(ev.pieceId)} không chịu ${STATUSES[ev.status]?.name.toLowerCase() ?? ev.status} (${{ immune: 'đang được bảo vệ', dr: 'vừa bị khống chế liên tiếp', cap: 'quá nhiều quân bị khống chế' }[ev.reason]})`);
      break;
    case 'status_ended': break;
    case 'woke': break; // dấu ngủ vẽ theo trạng thái lượt
    case 'trap_expired': pushLog('Bẫy của bạn đã hết hạn'); break;
    case 'trap_placed': if (!summarized.delete(ev.seq)) pushLog('Đã giấu bẫy'); break;
    case 'counter_strike': {
      sfx.hit();
      banner('Phản chấn!', 'info');
      pushLog(`Khiên đá của ${nameOf(ev.seat)} phản chấn: quân tấn công bật lùi ${ev.from - ev.to} ô`);
      board?.react(ev.attackerId, 'angry');
      board?.react(ev.shieldedId, 'cool');
      const path = ev.path.filter((q) => q >= 0);
      if (path.length && board) await board.animateMove(ev.attackerId, path, speed); else await sleep(500 / speed);
      if (gen === generation) setPiece(ev.attackerId, ev.to);
      break;
    }
    case 'phantom_relocated': {
      banner('Thủy Ảnh!', 'info');
      pushLog(`Quân của ${nameOf(ev.seat)} hóa thành dòng nước, tránh cú đá và ${ev.to > ev.from ? `trôi tới ${ev.to - ev.from}` : `lùi ${ev.from - ev.to}`} ô`);
      board?.react(ev.pieceId, 'cool');
      if (ev.path.length && board) await board.animateMove(ev.pieceId, ev.path, speed); else await sleep(500 / speed);
      if (gen === generation) setPiece(ev.pieceId, ev.to);
      break;
    }
    case 'home_gate_opened': {
      sfx.gate(speed);
      pushLog(`${nameOf(ev.seat)} mở cổng chuồng`);
      useGame.setState({ gateNotice: { seat: ev.seat, id: ++gateId } });
      const id = gateId;
      setTimeout(() => { if (useGame.getState().gateNotice?.id === id) useGame.setState({ gateNotice: null }); }, 1600);
      if (board) await board.openGate(ev.seat, speed, !prefersReducedMotion()); else await sleep(600 / speed);
      break;
    }
    case 'barrier_placed': pushLog(`${nameOf(ev.seat)} dựng tường chắn ${ev.tiles.length} ô`); sfx.hop(); break;
    case 'barrier_expired': break; // tường vẽ theo trạng thái lượt
    case 'item_changed': {
      const nm = (id?: string | null) => (id ? ITEMS[id]?.name ?? id : 'vật phẩm');
      if (ev.kind === 'steal') pushLog(`${nameOf(ev.seat)} cướp ${nm(ev.itemId)} của ${ev.victim !== undefined ? nameOf(ev.victim) : 'đối thủ'}`);
      else if (ev.kind === 'upgrade') pushLog(`${nameOf(ev.seat)} nâng cấp ${nm(ev.fromItemId)} thành ${nm(ev.itemId)}`);
      else if (ev.kind === 'discard') pushLog(`${nameOf(ev.seat)} bỏ ${nm(ev.itemId)}`);
      else pushLog(`${nameOf(ev.seat)} nhân bản ${nm(ev.itemId)}`);
      break;
    }
    case 'inventory_revealed': {
      pushLog(`Túi của ${nameOf(ev.target)}: ${ev.items.length ? ev.items.map((i) => ITEMS[i]?.name ?? i).join(', ') : 'trống'}`);
      // chỉ người dùng vật phẩm mới thấy nội dung (người khác nhận sự kiện đã bị che)
      const viewer = mySeatOf(st);
      if (ev.seat === viewer || (st.localSeats?.length ?? 0) > 1) useGame.setState({ reveal: { id: ++revealId, target: ev.target, items: ev.items } });
      break;
    }
    case 'traps_revealed': {
      pushLog(ev.tiles.length ? `Phát hiện ${ev.tiles.length} bẫy của đối thủ` : 'Không thấy bẫy nào');
      banner(ev.tiles.length ? `Phát hiện ${ev.tiles.length} bẫy!` : 'Không có bẫy nào', ev.tiles.length ? 'bad' : 'info');
      if (ev.tiles.length) board?.flashTraps(ev.tiles, 5000 / speed);
      break;
    }
    case 'zone_placed': pushLog(`${nameOf(ev.seat)} dựng vùng cấm ${ev.tiles.length} ô, kéo dài ${ev.turns} vòng`); break;
    case 'zone_expired': pushLog(`Vùng cấm của ${nameOf(ev.seat)} biến mất`); break;
    case 'fate_rolled': banner(`Song Mệnh: ${ev.options.map((o) => o.join('+')).join(' hoặc ')}`, 'info'); pushLog(`${nameOf(ev.seat)} tung hai kết quả: ${ev.options.map((o) => o.join('+')).join(' / ')}`); await sleep(600 / speed); break;
    case 'fate_picked': pushLog(`${nameOf(ev.seat)} chọn ${ev.values.join('+')}`); break;
    case 'lightning_chain': {
      pushLog(`Sét lan qua ${ev.targets.length} quân${ev.blockedBy !== undefined ? ', bị khiên cắt đứt' : ''}`);
      const chain = [...new Set([ev.source, ...ev.targets, ...(ev.blockedBy !== undefined ? [ev.blockedBy] : [])])];
      await board?.playChain(chain, 0xd9b8ff, speed);
      break;
    }
    case 'trap_triggered': {
      sfx.trap();
      const blocked = ev.from === ev.to;
      banner(blocked ? `${nameOf(ev.seat)} giẫm bẫy nhưng không sao` : `${nameOf(ev.seat)} giẫm bẫy!`, blocked ? 'info' : 'bad');
      pushLog(`Quân của ${nameOf(ev.seat)} giẫm bẫy của ${nameOf(ev.owner)}${blocked ? '' : `, lùi ${ev.from - ev.to} ô`}`);
      board?.playFx('trap', ev.owner, ev.pieceId, speed);
      board?.react(ev.pieceId, blocked ? 'cool' : 'angry');
      if (ev.path.length) { if (board) await board.animateMove(ev.pieceId, ev.path, speed); else await sleep(400 / speed); }
      else await sleep(500 / speed);
      if (gen === generation) setPiece(ev.pieceId, ev.to);
      break;
    }
    case 'item_tile_claimed': board?.playItemFx('pickup', ev.tile, 0xffd45a, speed); sfx.itemPickup(); break;
    case 'item_tile_spawned': board?.playItemFx('respawn', ev.tile, 0xbfffd0, speed); sfx.itemRespawn(); break;
    case 'item_tile_moved': case 'item_tile_respawning': case 'item_draft_timeout': case 'pity_reward': case 'hidden': break; // ô vẽ theo trạng thái lượt
    case 'item_draft_created': pushLog(ev.source === 'pity' ? `${nameOf(ev.seat)} nhận quà hỗ trợ (lâu chưa nhặt được vật phẩm)` : `${nameOf(ev.seat)} đang chọn 1 trong ${ev.choices.length || 3} vật phẩm`); await sleep(300 / speed); break;
    case 'item_draft_selected': if (ev.itemId) pushLog(`${nameOf(ev.seat)} chọn ${ITEMS[ev.itemId].name}`); break;
    case 'item_replaced': pushLog(`${nameOf(ev.seat)} thay vật phẩm trong túi`); break;
    case 'item_discarded': pushLog(`${nameOf(ev.seat)} bỏ qua vật phẩm`); break;
    case 'level_up': {
      // lên cấp: nâng trần năng lượng, hồi đúng phần trần mới
      sfx.levelUp();
      sfx.neigh('level_up');
      pushLog(`${nameOf(ev.seat)} lên cấp ${ev.level}: trần năng lượng ${ev.cap}${ev.gain?.length ? `; kỹ năng: ${ev.gain.join(', ')}` : ''}`);
      const id = ++levelUpId;
      useGame.setState({ levelUp: { id, seat: ev.seat, level: ev.level, cap: ev.cap, gain: ev.gain } });
      setTimeout(() => { if (useGame.getState().levelUp?.id === id) useGame.setState({ levelUp: null }); }, 2200);
      const mine = [0, 1, 2, 3].map((k) => ev.seat * 4 + k);
      board?.highlight(mine, 1600 / speed);
      void board?.playLevelBurst(mine, ev.level, speed);
      await sleep(900 / speed);
      break;
    }
    case 'home_bonus': {
      sfx.homeBonus();
      banner('VỀ ĐÍCH! +1 LƯỢT', 'good');
      pushLog(`${nameOf(ev.seat)} lên bậc chuồng ${ev.step} cao nhất: được thêm lượt`);
      confetti();
      await sleep(600 / speed);
      break;
    }
    case 'extra_turn': if (lastMoved !== null) board?.react(lastMoved, 'fire'); banner('Thêm lượt!', 'good'); pushLog(`${nameOf(ev.seat)} được tung tiếp`); await sleep(500 / speed); break;
    case 'triple_extra': banner('Thêm lượt lần thứ 3 — mất lượt', 'bad'); pushLog(`${nameOf(ev.seat)} được thêm lượt ba lần liên tiếp, mất lượt`); await sleep(900 / speed); break;
    case 'turn': {
      board?.setActiveSeat(ev.seat as Seat);
      if (ev.phase === 'ROLL' && ev.seat === st.turn?.seat) { /* giữ nguyên */ }
      break;
    }
    case 'finished': {
      sfx.win();
      banner(`${nameOf(ev.seat)} về đích hạng ${ev.rank}!`, 'good');
      pushLog(`${nameOf(ev.seat)} về đích hạng ${ev.rank}`);
      await sleep(1200 / speed);
      break;
    }
    case 'player_completed': {
      sfx.win();
      banner(`${nameOf(ev.seat)} đã đưa đủ 4 quân về đích!`, 'good');
      pushLog(`${nameOf(ev.seat)} hoàn thành 4/4 quân · đội ${ev.teamFinished}/8`);
      await sleep(900 / speed);
      break;
    }
    case 'match_ended': pushLog('Trận kết thúc'); break;
  }
}
