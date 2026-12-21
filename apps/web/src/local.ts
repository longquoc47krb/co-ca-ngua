// PvE và hot-seat không cần mạng: MatchController chạy ngay trong trình duyệt.
import { chooseAction, makeRng, type Action, type BotLevel, type MatchState, type RulePreset, type Seat } from '@ccn/engine';
import { MatchController, type MatchResult, type MatchSeat, type Viewer } from '@ccn/match';
import { onConnection, onEnded, onEvents, onMatchStarted, onTurn } from './feed';
import { clearSaved, readSaved, stateSig, writeSaved, type SavedMatch } from './localSave';
import { resetPlayback } from './playback';
import { SPEED } from './speed';
import { useGame } from './store';

export type LocalPlayer = 'human' | BotLevel;
export interface LocalConfig {
  players: { seat: Seat; player: LocalPlayer; name: string; character?: string; outfit?: string }[];
  preset: RulePreset;
  /** bản đồ (cảnh chơi) */
  arena?: string;
  teams?: boolean;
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

/** Lưu trận đang chơi. Trận đã chỉnh bằng chế độ thử nghiệm thì không phát lại được nên không lưu. */
let save: (() => void) | null = null;
if (typeof window !== 'undefined') window.addEventListener('pagehide', () => save?.());

function launch(cfg: LocalConfig, saved?: SavedMatch): boolean {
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
  const seed = saved?.seed ?? randomHex(32);
  const botSeed = saved?.botSeed ?? (Math.random() * 2 ** 31) | 0;
  const make = () => new MatchController({
    restore: saved && { actions: saved.actions, limitLeftMs: saved.limitLeftMs ?? undefined },
    onProgress: () => save?.(),
    id: `local-${++matchNo}`, seats, preset: cfg.preset, stopOnFirstWinner: cfg.stopOnFirstWinner, teams: cfg.teams, items: cfg.items, dice: cfg.dice, sandbox: cfg.sandbox, arena: cfg.arena,
    seed, seedHash: '', botSeed,
    emit: receive, onEnd: (r) => { save = null; clearSaved(); onEnded(toResult(r)); }, delay: (ms) => ms / SPEED, turnTimer: false, chooseBotAction,
  });
  try { controller = make(); } catch { controller = null; }
  if (!controller || (saved && (controller.ended || stateSig(controller.state) !== saved.sig))) {
    clearSaved();
    stopLocal();
    return false;
  }
  const match = controller;
  save = () => {
    if (controller !== match || match.state.status === 'finished') return;
    writeSaved({ cfg, seed, botSeed, actions: match.actions, limitLeftMs: match.limitLeftMs(), round: match.state.round, sig: stateSig(match.state) });
  };
  if (!saved) {
    match.start();
    save();
  } else {
    onMatchStarted({ ...match.meta(), view: match.snapshot(localViewer()).view } as Parameters<typeof onMatchStarted>[0]);
    match.restart(1200);
  }
  return true;
}

export function startLocal(cfg: LocalConfig) { launch(cfg); }

export function resumeLocal(): boolean {
  const saved = readSaved();
  return !!saved && launch(saved.cfg, saved);
}

export function localAction(seat: Seat, expectedVersion: number, action: Action) {
  return controller?.humanAction(`local-${seat}`, ++seq, expectedVersion, action);
}

/** Chế độ thử nghiệm: sửa trạng thái trận đang chạy. */
export const sandboxEdit = (edit: (state: MatchState) => void) => {
  save = null;
  clearSaved();
  controller?.sandboxEdit(edit);
};

export const rematchLocal = () => { if (lastConfig) startLocal(lastConfig); };
export const pauseLocal = (paused: boolean) => (paused ? controller?.pause() : controller?.resume());

export function stopLocal() {
  save?.();
  save = null;
  controller?.destroy();
  controller = null;
  resetPlayback();
  useGame.setState({
    localSeats: null, sandbox: false, match: null, result: null, pieces: [], turn: null,
    ui: { ...useGame.getState().ui, menuOpen: false },
  });
}
