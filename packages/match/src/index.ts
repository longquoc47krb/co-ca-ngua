// Điều phối một trận: lượt, bot, timeout, reconnect. Thuần TypeScript (không Node, không DOM):
// server dùng cho PvP online, trình duyệt dùng cho PvE/hot-seat offline.
import {
  RULE_PRESETS, apply, chooseMove, createMatch, makeRng, validateAction, viewFor,
  IllegalActionError, DEFAULT_MAP_ID, type Action, type BotLevel, type GameEvent, type MatchState, type Rng, type Seat,
  type StampedEvent, type RulePreset, type RuleConfig,
} from '@ccn/engine';
import type { MatchMeta } from '@ccn/protocol';

export type ConnStatus = 'online' | 'offline' | 'bot';

export interface MatchSeat {
  seat: Seat;
  userId?: string;
  pid?: string;
  name: string;
  kind: 'human' | 'bot';
  level: BotLevel;
  status: ConnStatus;
  graceUntil?: number;
  timeouts: number;
  lastSeq: number;
  lastResult?: unknown;
}

export interface MatchResult {
  matchId: string;
  ranking: Seat[];
  seed: string;
  config: RuleConfig;
  reason: string;
  state: MatchState;
  seats: MatchSeat[];
  actions: { seat: Seat | null; action: Action }[];
  preset: RulePreset;
}

export type ActionResult = { ok: true; version: number } | { ok: false; code: string; message: string };

export interface MatchOptions {
  id: string;
  seats: MatchSeat[];
  preset: RulePreset;
  stopOnFirstWinner: boolean;
  mapId?: string;
  /** hex 64 ký tự, sinh bởi host bằng nguồn ngẫu nhiên an toàn */
  seed: string;
  /** cam kết SHA-256(seed) gửi đầu trận; rỗng khi host chính là người chơi (offline) */
  seedHash: string;
  botSeed: number;
  emit: (event: string, payload: unknown) => void;
  onEnd: (r: MatchResult) => void;
  /** co giãn độ trễ hoạt ảnh/bot */
  delay?: (ms: number) => number;
  graceMs?: number;
  /** đồng hồ lượt: tắt khi chơi offline */
  turnTimer?: boolean;
  /** giới hạn thời gian trận theo luật */
  timeLimit?: boolean;
  /** thay bộ chọn nước của bot (vd chạy trong Web Worker) */
  chooseBotMove?: (state: MatchState, level: BotLevel) => Promise<number>;
}

const ERROR_TEXT: Record<string, string> = {
  NOT_YOUR_TURN: 'Chưa đến lượt bạn',
  WRONG_PHASE: 'Sai pha của lượt',
  ILLEGAL_ACTION: 'Nước đi không hợp lệ',
  MATCH_FINISHED: 'Trận đã kết thúc',
  STALE_VERSION: 'Trạng thái đã cũ, đang đồng bộ lại',
};

type Timer = ReturnType<typeof setTimeout>;

/** Một trận đang chạy. Host giữ instance này là nguồn sự thật duy nhất. */
export class MatchController {
  readonly id: string;
  readonly seed: string;
  readonly seedHash: string;
  state: MatchState;
  seats: MatchSeat[];
  log: StampedEvent[] = [];
  actions: { seat: Seat | null; action: Action }[] = [];
  deadline: number | null = null;
  ended = false;
  private timer: Timer | null = null;
  private limitTimer: Timer | null = null;
  private limitLeft = 0;
  private limitSince = 0;
  private paused = false;
  private botRng: Rng;
  private preset: RulePreset;
  private delay: (ms: number) => number;
  private graceMs: number;
  private turnTimer: boolean;

  constructor(private opts: MatchOptions) {
    this.id = opts.id;
    this.seed = opts.seed;
    this.seedHash = opts.seedHash;
    this.seats = opts.seats;
    this.preset = opts.preset;
    this.delay = opts.delay ?? ((ms) => ms);
    this.graceMs = opts.graceMs ?? 60_000;
    this.turnTimer = opts.turnTimer ?? true;
    const cfg = { ...RULE_PRESETS[opts.preset], stopOnFirstWinner: opts.stopOnFirstWinner };
    this.state = createMatch({ seats: this.seats.map((s) => s.seat), config: cfg, seed: this.seed, mapId: opts.mapId ?? DEFAULT_MAP_ID });
    this.botRng = makeRng(opts.botSeed);
    if (cfg.maxMatchSeconds && (opts.timeLimit ?? true)) {
      this.limitLeft = cfg.maxMatchSeconds * 1000;
      this.startLimit();
    }
  }

  private startLimit() {
    if (this.limitLeft <= 0) return;
    this.limitSince = Date.now();
    this.limitTimer = setTimeout(() => this.step({ type: 'timeup' }, null), this.limitLeft);
  }

  seatInfo(seat: Seat) { return this.seats.find((s) => s.seat === seat)!; }
  seatOfUser(userId: string) { return this.seats.find((s) => s.userId === userId); }

  meta(): MatchMeta {
    return {
      matchId: this.id,
      seedHash: this.seedHash,
      mapId: this.state.mapId,
      ruleConfig: this.state.config,
      seats: this.seats.map((s) => ({ seat: s.seat, pid: s.pid, name: s.name, kind: s.kind, status: s.status, level: s.kind === 'bot' ? s.level : undefined })),
    };
  }

  snapshot() {
    return {
      matchId: this.id,
      version: this.state.version,
      eventSeq: this.state.eventSeq,
      view: viewFor(this.state, 'spectator'),
      deadline: this.deadline,
      seats: this.seats.map((s) => ({ seat: s.seat, status: s.status, graceUntil: s.graceUntil })),
    };
  }

  turnInfo() {
    const t = this.state.turn;
    return { matchId: this.id, seat: t.seat, phase: t.phase, dice: t.dice, legal: t.legal, round: this.state.round, deadline: this.deadline };
  }

  start() {
    this.opts.emit('match:started', { ...this.meta(), view: viewFor(this.state, 'spectator') });
    this.emitTurn();
    this.schedule(this.delay(1200));
  }

  /** Tạm dừng bot và đồng hồ (chỉ dùng khi chơi offline). */
  pause() {
    if (this.paused || this.ended) return;
    this.paused = true;
    if (this.timer) clearTimeout(this.timer);
    if (this.limitTimer) {
      clearTimeout(this.limitTimer);
      this.limitTimer = null;
      this.limitLeft -= Date.now() - this.limitSince;
    }
  }

  resume() {
    if (!this.paused || this.ended) return;
    this.paused = false;
    this.startLimit();
    this.schedule(this.delay(400));
  }

  // ---------- kết nối ----------
  setOnline(userId: string, online: boolean) {
    const s = this.seatOfUser(userId);
    if (!s || this.ended) return;
    if (online) {
      s.status = 'online';
      s.graceUntil = undefined;
      s.timeouts = 0;
    } else if (s.status === 'online') {
      s.status = 'offline';
      s.graceUntil = Date.now() + this.graceMs;
    }
    this.opts.emit('player:connection', { seat: s.seat, status: s.status, graceUntil: s.graceUntil });
    if (s.seat === this.state.turn.seat) this.schedule(this.delay(600));
  }

  private isAuto(s: MatchSeat): boolean {
    if (s.kind === 'bot' || s.status === 'bot') return true;
    if (s.status === 'offline') {
      if (s.graceUntil && Date.now() > s.graceUntil) { s.status = 'bot'; this.opts.emit('player:connection', { seat: s.seat, status: 'bot' }); }
      return true;
    }
    return false;
  }

  // ---------- hành động ----------
  humanAction(userId: string, seq: number, expectedVersion: number | undefined, action: Action): ActionResult {
    const s = this.seatOfUser(userId);
    if (!s) return { ok: false, code: 'UNAUTHORIZED', message: 'Bạn không ở trong trận này' };
    if (this.ended) return { ok: false, code: 'MATCH_FINISHED', message: ERROR_TEXT.MATCH_FINISHED };
    if (seq <= s.lastSeq) return (s.lastResult as ActionResult) ?? { ok: true, version: this.state.version }; // trùng lặp: trả lại kết quả cũ
    if (expectedVersion !== undefined && expectedVersion !== this.state.version) {
      return { ok: false, code: 'STALE_VERSION', message: ERROR_TEXT.STALE_VERSION };
    }
    s.lastSeq = seq;
    const res = this.step(action, s.seat);
    s.lastResult = res;
    if (res.ok) { s.timeouts = 0; if (s.status === 'bot' && s.kind === 'human') s.status = 'online'; }
    return res;
  }

  /** Người chơi chủ động rời trận → bị loại */
  forfeit(userId: string) {
    const s = this.seatOfUser(userId);
    if (!s || this.ended) return;
    this.step({ type: 'forfeit', seat: s.seat }, null);
  }

  private step(action: Action, by: Seat | null): ActionResult {
    if (this.ended) return { ok: false, code: 'MATCH_FINISHED', message: ERROR_TEXT.MATCH_FINISHED };
    try {
      if (by !== null && (action.type === 'roll' || action.type === 'move')) validateAction(this.state, by, action);
      const res = apply(this.state, action);
      this.state = res.state;
      this.actions.push({ seat: by, action });
      const fromSeq = this.state.eventSeq - res.events.length;
      const stamped: StampedEvent[] = res.events.map((e, i) => ({ ...e, seq: fromSeq + i + 1 }));
      this.log.push(...stamped);
      this.opts.emit('game:events', { matchId: this.id, version: this.state.version, fromSeq, events: stamped });
      if (this.state.status === 'finished') { this.end(); return { ok: true, version: this.state.version }; }
      this.emitTurn();
      this.schedule(this.gapFor(res.events));
      return { ok: true, version: this.state.version };
    } catch (e) {
      if (e instanceof IllegalActionError) return { ok: false, code: e.code, message: ERROR_TEXT[e.code] ?? e.message };
      throw e;
    }
  }

  /** thời gian để client chạy xong hoạt ảnh trước khi đồng hồ lượt kế tiếp bắt đầu */
  private gapFor(events: GameEvent[]): number {
    let ms = 250;
    for (const e of events) {
      if (e.type === 'rolled') ms += 800;
      else if (e.type === 'moved') ms += Math.min(1200, 120 * e.path.length) + 150;
      else if (e.type === 'captured') ms += 900;
      else if (e.type === 'no_moves') ms += 1000;
      else if (e.type === 'triple_six') ms += 900;
      else if (e.type === 'finished') ms += 1500;
    }
    return this.delay(Math.min(ms, 3500));
  }

  private emitTurn() {
    const t = this.state.turn;
    this.deadline = null;
    if (this.turnTimer && !this.isAuto(this.seatInfo(t.seat))) this.deadline = Date.now() + this.state.config.turnSeconds * 1000;
    this.opts.emit('game:turn', this.turnInfo());
  }

  private schedule(gapMs: number) {
    if (this.timer) clearTimeout(this.timer);
    if (this.ended || this.paused) return;
    const t = this.state.turn;
    const info = this.seatInfo(t.seat);
    const auto = this.isAuto(info);
    let delay: number;
    if (auto) delay = gapMs + this.delay(t.phase === 'ROLL' ? 700 : 900);
    else if (t.phase === 'MOVE' && t.legal.length === 1) delay = gapMs + this.delay(600); // chỉ có 1 nước: tự đi
    else if (!this.turnTimer) return; // chờ người chơi vô thời hạn
    else {
      // đồng hồ lượt chạy sau khoảng nghỉ hoạt ảnh
      this.deadline = Date.now() + gapMs + this.state.config.turnSeconds * 1000;
      delay = gapMs + this.state.config.turnSeconds * 1000;
    }
    const seatAtSchedule = t.seat, versionAtSchedule = this.state.version;
    this.timer = setTimeout(() => {
      if (this.ended || this.state.version !== versionAtSchedule || this.state.turn.seat !== seatAtSchedule) return;
      const forced = !auto && !(t.phase === 'MOVE' && t.legal.length === 1);
      if (forced) {
        info.timeouts += 1;
        if (info.timeouts >= 2 && info.kind === 'human') {
          info.status = 'bot';
          this.opts.emit('player:connection', { seat: info.seat, status: 'bot' });
        }
      }
      this.autoplay(info);
    }, delay);
  }

  private autoplay(info: MatchSeat) {
    const t = this.state.turn;
    if (t.phase === 'ROLL') { this.step({ type: 'roll' }, info.seat); return; }
    const level: BotLevel = info.kind === 'bot' ? info.level : 'easy';
    const sync = () => this.step({ type: 'move', pieceId: chooseMove(this.state, level, this.botRng) }, info.seat);
    // chỉ có một nước thì không cần hỏi bộ chọn bất đồng bộ
    if (!this.opts.chooseBotMove || t.legal.length === 1) { sync(); return; }
    const version = this.state.version;
    const stale = () => this.ended || this.paused || this.state.version !== version;
    this.opts.chooseBotMove(this.state, level).then(
      (pieceId) => { if (!stale()) this.step({ type: 'move', pieceId }, info.seat); },
      () => { if (!stale()) sync(); },
    );
  }

  private end() {
    if (this.ended) return;
    this.destroy();
    this.deadline = null;
    this.opts.onEnd({
      matchId: this.id, ranking: this.state.ranking, seed: this.seed,
      config: this.state.config, reason: this.state.endReason ?? 'all-done', state: this.state, seats: this.seats, actions: this.actions, preset: this.preset,
    });
  }

  destroy() {
    this.ended = true;
    if (this.timer) clearTimeout(this.timer);
    if (this.limitTimer) clearTimeout(this.limitTimer);
  }
}
