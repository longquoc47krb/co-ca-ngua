import { ITEMS, SKILLS, type Seat, type StampedEvent } from '@ccn/engine';
import type { Board3D } from './three/Board3D';
import { sfx } from './sound';
import { SPEED } from './speed';
import { useGame } from './store';
import { SEAT_NAME } from './theme';

let board: Board3D | null = null;
let lastMoved: number | null = null;
export const setBoard = (b: Board3D | null) => { board = b; };

const queue: StampedEvent[] = [];
let running = false;
let bannerId = 0;
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function banner(text: string, kind: 'info' | 'good' | 'bad' = 'info') {
  useGame.setState({ banner: { text, kind, id: ++bannerId } });
  const id = bannerId;
  setTimeout(() => { if (useGame.getState().banner?.id === id) useGame.setState({ banner: null }); }, 1500);
}
function pushLog(text: string) {
  useGame.setState((s) => ({ log: [...s.log.slice(-60), text] }));
}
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
export function resetPlayback() { generation++; queue.length = 0; useGame.setState({ busy: running }); }

async function run() {
  if (running) return;
  running = true;
  try {
    while (queue.length) {
      const ev = queue.shift()!;
      const speed = (queue.length > 3 ? 3 : 1) * (useGame.getState().ui.fast ? 2 : 1) * SPEED;
      await handle(ev, speed);
    }
  } finally {
    running = false;
    useGame.setState({ busy: false });
  }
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
      for (let i = 0; i < ev.path.length; i++) setTimeout(() => sfx.hop(), (i * 130) / speed);
      if (board) await board.animateMove(ev.pieceId, ev.path, speed); else await sleep(200 / speed);
      if (gen === generation) setPiece(ev.pieceId, ev.to);
      break;
    }
    case 'captured': {
      sfx.capture();
      banner(`${nameOf(ev.seat)} đá ${nameOf(ev.victimSeat)}!`, 'bad');
      pushLog(`${nameOf(ev.seat)} đá quân của ${nameOf(ev.victimSeat)}`);
      // quân vừa đi tới là quân đá: nó cười, quân bị đá khóc
      if (board && lastMoved !== null) board.react(lastMoved, 'laugh');
      board?.react(ev.pieceId, 'cry');
      if (board) await board.animateCapture(ev.pieceId, speed, ev.seat); else await sleep(300 / speed);
      if (gen === generation) setPiece(ev.pieceId, -1);
      break;
    }
    case 'entered_home': {
      sfx.home();
      pushLog(`${nameOf(ev.seat)} lên chuồng bậc ${ev.step}`);
      board?.react(ev.pieceId, 'joy');
      if (board) await board.pop(ev.pieceId);
      break;
    }
    case 'skill_used': {
      const skill = SKILLS[ev.skillId];
      sfx.turn();
      banner(`${nameOf(ev.seat)}: ${skill.name}!`, 'good');
      pushLog(`${nameOf(ev.seat)} dùng ${skill.name}`);
      board?.playSkill(ev.seat, ev.target, speed);
      await sleep(700 / speed);
      break;
    }
    case 'die_changed': {
      useGame.setState({ diceValue: ev.to });
      pushLog(`Xúc xắc ${ev.from.join(', ')} → ${ev.to.join(', ')}`);
      await sleep(400 / speed);
      break;
    }
    case 'pushed': {
      sfx.capture();
      pushLog(`Quân của ${nameOf(ev.seat)} bị đẩy lùi ${ev.from - ev.to} ô`);
      board?.react(ev.pieceId, 'angry');
      if (board) await board.animateMove(ev.pieceId, ev.path, speed); else await sleep(400 / speed);
      if (gen === generation) setPiece(ev.pieceId, ev.to);
      break;
    }
    case 'shielded': case 'shield_ended': break; // khiên vẽ theo trạng thái lượt
    case 'no_moves': {
      const text = ev.partial ? `Bỏ số ${ev.values.join(', ')}` : 'Không có nước đi';
      banner(text, 'info');
      pushLog(`${nameOf(ev.seat)}: ${text.toLowerCase()}`);
      await sleep(1000 / speed);
      break;
    }
    case 'item_gained': {
      sfx.home();
      const name = ev.itemId ? ITEMS[ev.itemId].name : 'một vật phẩm';
      if (ev.itemId) banner(`${nameOf(ev.seat)} nhặt được ${name}`, 'good');
      pushLog(`${nameOf(ev.seat)} nhặt được ${name}`);
      await sleep(500 / speed);
      break;
    }
    case 'item_used': {
      const name = ev.itemId ? ITEMS[ev.itemId].name : 'một vật phẩm';
      sfx.turn();
      banner(`${nameOf(ev.seat)}: ${name}!`, 'good');
      pushLog(`${nameOf(ev.seat)} dùng ${name}`);
      board?.playSkill(ev.seat, ev.target, speed);
      await sleep(600 / speed);
      break;
    }
    case 'swapped': {
      sfx.capture();
      banner(`${nameOf(ev.seat)} đổi chỗ quân!`, 'bad');
      if (board) await Promise.all([board.animateMove(ev.pieceId, [ev.to], speed), board.animateMove(ev.otherId, [ev.otherTo], speed)]);
      else await sleep(500 / speed);
      if (gen === generation) { setPiece(ev.pieceId, ev.to); setPiece(ev.otherId, ev.otherTo); }
      break;
    }
    case 'slept': pushLog(`Một quân của ${nameOf(ev.seat)} ngủ mất lượt tới`); break;
    case 'woke': break; // dấu ngủ vẽ theo trạng thái lượt
    case 'trap_placed': pushLog('Đã giấu bẫy'); break;
    case 'trap_triggered': {
      sfx.capture();
      const blocked = ev.from === ev.to;
      banner(blocked ? `${nameOf(ev.seat)} giẫm bẫy nhưng không sao` : `${nameOf(ev.seat)} giẫm bẫy!`, blocked ? 'info' : 'bad');
      pushLog(`Quân của ${nameOf(ev.seat)} giẫm bẫy của ${nameOf(ev.owner)}${blocked ? '' : `, lùi ${ev.from - ev.to} ô`}`);
      board?.playSkill(ev.owner, ev.pieceId, speed);
      board?.react(ev.pieceId, blocked ? 'cool' : 'angry');
      if (ev.path.length) { if (board) await board.animateMove(ev.pieceId, ev.path, speed); else await sleep(400 / speed); }
      else await sleep(500 / speed);
      if (gen === generation) setPiece(ev.pieceId, ev.to);
      break;
    }
    case 'box_spawned': case 'hidden': break; // hộp vẽ theo trạng thái lượt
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
    case 'match_ended': pushLog('Trận kết thúc'); break;
  }
}
