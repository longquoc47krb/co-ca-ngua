// PvE và hot-seat không cần mạng: MatchController chạy ngay trong trình duyệt.
import { chooseAction, makeRng, type Action, type BotLevel, type MatchState, type RulePreset, type Seat } from '@ccn/engine';
import { MatchController, type MatchResult, type MatchSeat, type Viewer } from '@ccn/match';
import { onConnection, onEnded, onEvents, onMatchStarted, onTurn } from './feed';
import { resetPlayback } from './playback';
import { SPEED } from './speed';
import { useGame } from './store';

export type LocalPlayer = 'human' | BotLevel;
export interface LocalConfig {
  players: { seat: Seat; player: LocalPlayer; name: string; character?: string; outfit?: string }[];
  preset: RulePreset;
  dice?: 1 | 2;
  stopOnFirstWinner: boolean;
  items?: boolean;
  /** chế độ thử nghiệm: có bảng chỉnh năng lượng, túi, cấp độ để tự kiểm thử */
  sandbox?: boolean;
}

let controller: MatchController | null = null;
let lastConfig: LocalConfig | null = null;
let matchNo = 0;
let seq = 0;

// ---------- bot Khó chạy trong Web Worker để không giật hình ----------
let worker: Worker | null = null;
let requestNo = 0;
const pending = new Map<number, { resolve: (action: Action) => void; reject: (e: unknown) => void }>();

function botWorker(): Worker {
  if (worker) return worker;
  worker = new Worker(new URL('./bot.worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = (e: MessageEvent<{ id: number; action: Action }>) => {
    pending.get(e.data.id)?.resolve(e.data.action);
    pending.delete(e.data.id);
  };
  worker.onerror = (e) => {
    for (const p of pending.values()) p.reject(e); // MatchController sẽ tự tính trên luồng chính
    pending.clear();
    worker?.terminate();
    worker = null;
  };
  return worker;
}

const botRng = makeRng(Date.now() >>> 0);
function chooseBotAction(state: MatchState, level: BotLevel): Promise<Action> {
  if (level !== 'hard') return Promise.resolve(chooseAction(state, level, botRng));
  return new Promise((resolve, reject) => {
    const id = ++requestNo;
    pending.set(id, { resolve, reject });
    // `state` đã được MatchController che RNG, bẫy và túi đồ người khác
    botWorker().postMessage({ id, state, level, seed: (botRng() * 2 ** 31) | 0 });
  });
}

const randomHex = (bytes: number) => Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (b) => b.toString(16).padStart(2, '0')).join('');

function toResult(r: MatchResult) {
  return {
    matchId: r.matchId, ranking: r.ranking, seed: r.seed, reason: r.reason, closesAt: 0,
    scores: r.ranking.map((seat, i) => ({ seat, rank: i + 1, ...r.state.stats[seat] })),
  };
}

/**
 * Cả máy dùng chung một màn hình: một người chơi thì theo ghế của họ; hot-seat thì theo người
 * đang tới lượt, để bẫy và túi đồ của người khác không hiện ra.
 */
function localViewer(): Viewer {
  const humans = lastConfig!.players.filter((p) => p.player === 'human').map((p) => p.seat);
  if (humans.length === 1) return humans[0];
  const turn = controller!.state.turn.seat;
  return humans.includes(turn) ? turn : 'spectator';
}

function receive(event: string, shared: unknown, perViewer?: (viewer: Viewer) => unknown) {
  const payload = (perViewer ? perViewer(localViewer()) : shared) as any;
  if (event === 'match:started') onMatchStarted(payload);
  else if (event === 'game:turn') onTurn(payload);
  else if (event === 'game:events') onEvents(payload);
  else if (event === 'player:connection') onConnection(payload);
}

export function startLocal(cfg: LocalConfig) {
  controller?.destroy();
  resetPlayback();
  lastConfig = cfg;
  const seats: MatchSeat[] = cfg.players.map(({ seat, player, name, character, outfit }) => ({
    seat, name, character, outfit, kind: player === 'human' ? 'human' : 'bot', level: player === 'human' ? 'easy' : player,
    userId: player === 'human' ? `local-${seat}` : undefined, status: player === 'human' ? 'online' : 'bot', timeouts: 0, lastSeq: 0,
  }));
  useGame.setState({
    localSeats: cfg.players.filter((p) => p.player === 'human').map((p) => p.seat),
    localSetup: false, sandbox: !!cfg.sandbox, match: null, result: null, pieces: [], turn: null, chat: [], emotes: [],
    ui: { ...useGame.getState().ui, chatOpen: false, menuOpen: false },
  });
  controller = new MatchController({
    id: `local-${++matchNo}`, seats, preset: cfg.preset, stopOnFirstWinner: cfg.stopOnFirstWinner, items: cfg.items, dice: cfg.dice, sandbox: cfg.sandbox,
    seed: randomHex(32), seedHash: '', botSeed: (Math.random() * 2 ** 31) | 0,
    emit: receive, onEnd: (r) => onEnded(toResult(r)), delay: (ms) => ms / SPEED, turnTimer: false, chooseBotAction,
  });
  controller.start();
}

export function localAction(seat: Seat, expectedVersion: number, action: Action) {
  return controller?.humanAction(`local-${seat}`, ++seq, expectedVersion, action);
}

/** Chế độ thử nghiệm: sửa trạng thái trận đang chạy. */
export const sandboxEdit = (edit: (state: MatchState) => void) => controller?.sandboxEdit(edit);

export const rematchLocal = () => { if (lastConfig) startLocal(lastConfig); };
export const pauseLocal = (paused: boolean) => (paused ? controller?.pause() : controller?.resume());

export function stopLocal() {
  controller?.destroy();
  controller = null;
  resetPlayback();
  useGame.setState({
    localSeats: null, sandbox: false, match: null, result: null, pieces: [], turn: null,
    ui: { ...useGame.getState().ui, menuOpen: false },
  });
}
