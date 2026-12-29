import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { CHARACTERS, ENERGY, ITEM_CONFIG, ITEMS, SKILLS, STATUSES, getMap, itemEnergyCost, pieceSources, skillAtLevel, seatLooks, symbolOfSeat, tileIndex, type Seat } from '@ccn/engine';
import { rankRows } from '../standings';
import { trapPick, trapTiles } from '../trapAim';
import { emit } from '../net';
import { setBoard } from '../playback';
import { pauseLocal, rematchLocal } from '../local';
import { clearSaved } from '../localSave';
import { castSkill, chooseTarget, discardItem, leaveLocal, move, pass, pickDraft, pickFate, playItem, roll, targetOf } from '../session';
import { duckMusic, preloadSkillSounds, sfx } from '../sound';
import { activeDie, canAct, dieOf, movableNow, mySeatOf, useGame, type DieChoice } from '../store';
import { assets, assetsReady, preloadTheme, useAtlas, useImage } from '../assets';
import { Looks, useLooks } from '../looks';
import { installHudSkin } from '../hud';
import { THEME, SEAT_CSS } from '../theme';
import { Board3D } from '../three/Board3D';
import { applyGfx, getGfx, onGfxChange } from '../quality';
import { SYMBOL_GLYPH } from '../ColorPicker';
import { AudioPanel, GfxPanel, MotionPanel, EMOTES, Emote, Glyph, Icon, ItemIcon, Modal, Portrait, SeatBadge, SkillIcon, SoundButton, TeamBadge, useTeamNames, useNow, CinematicSettings, PHRASES } from '../ui';
import { Result } from './Result';
import { Announcer } from '../announcer/Announcer';
import { ItemBanner, preloadItemBanners } from '../announcer/ItemBanner';
import { preloadAnnouncer } from '../announcer/manager';
import { TurnCard } from './TurnCard';
import { SandboxPanel } from './Sandbox';
import { Guide } from '../Guide';
import { ShopPanel } from './Shop';
import { CinematicOverlay } from '../cinematic/CinematicOverlay';
import { Scoreboard, useTeamFinished } from '../team/Scoreboard';
import { PingBar, PingLayer } from '../team/pings';
import { TeamAnnouncer } from '../team/TeamAnnouncer';
import { TeamEmblem, TeamSprite, useArt, useTeamLook } from '../team/art';


/** Chạm một quân: lần đầu hiện đích, lần hai thì đi. */
function pickPiece(board: Board3D, id: number) {
  const { targeting } = useGame.getState();
  if (targeting !== null) { sfx.click(); chooseTarget(id); return; }
  if (board.selectedPiece === id) { board.clearSelection(); sfx.click(); void move(id); return; }
  const t = targetOf(id);
  if (t === null) return;
  sfx.click();
  board.showGhost(id, t);
}
/** phím tắt cho từng ô trong túi */
const ITEM_KEYS = ['KeyQ', 'KeyW', 'KeyE', 'KeyA', 'KeyS', 'KeyD']; // túi 6 ô, lưới 3×2, phím Q W E / A S D
/** lựa chọn hiện có khi đang dùng kỹ năng/vật phẩm có mục tiêu */
function targetsOf(turn: NonNullable<ReturnType<typeof useGame.getState>['turn']>, targeting: 'skill' | number, first: number | null): number[] {
  const option = targeting === 'skill' ? turn.skill : turn.itemOptions.find((o) => o.slot === targeting);
  return (first === null ? option?.targets : option?.targets2?.[first]) ?? [];
}
/** vật phẩm đang ngắm chọn mặt xúc xắc chứ không chọn quân */
const picksFace = (turn: NonNullable<ReturnType<typeof useGame.getState>['turn']>, targeting: 'skill' | number | null) =>
  typeof targeting === 'number' && ITEMS[turn.items[targeting]]?.target === 'face';
/** các nút lựa chọn (không phải chọn quân): mặt xúc xắc, mức chỉnh xúc xắc, vị trí vùng rễ */
function choiceButtons(turn: NonNullable<ReturnType<typeof useGame.getState>['turn']>, targeting: 'skill' | number | null, first: number | null, twoDice: boolean): { value: number; label: string }[] {
  if (targeting === null) return [];
  const def = targeting === 'skill' ? skillOfTurn(turn) : ITEMS[turn.items[targeting]];
  if (!def) return [];
  if (def.effects[0].op === 'energy_restore') {
    const st = useGame.getState();
    return targetsOf(turn, targeting, first).map((seat) => ({ value: seat, label: seat === turn.seat ? 'Cho mình' : `Cho ${st.match?.seats.find((x) => x.seat === seat)?.name ?? 'đồng đội'}` }));
  }
  if (def.target === 'face') return targetsOf(turn, targeting, first).map((f) => ({ value: f, label: String(f) }));
  if (def.target === 'delta') {
    return targetsOf(turn, targeting, first).map((v) => ({ value: v, label: first === null ? (v > 0 ? `+${v}` : `−${-v}`) : twoDice ? `Viên ${v + 1}` : String(v) }));
  }
  if (def.target === 'stride' && first !== null) return targetsOf(turn, targeting, first).map((e) => ({ value: e, label: `Thêm ${e} ô` }));
  if (def.target === 'zone' && first !== null) {
    return targetsOf(turn, targeting, first).map((v) => {
      const off = v - 4; // mã hóa: lệch + tầm đặt (4)
      return { value: v, label: off === 0 ? 'Vùng từ ô quân' : off < 0 ? `Vùng lùi ${-off} ô` : `Vùng tiến ${off} ô` };
    });
  }
  return [];
}
/** Các phương án đặt vùng cấm cho quân `pieceId` theo từng ô vòng, để chạm trực tiếp trên bàn. */
function zoneChoices(turn: NonNullable<ReturnType<typeof useGame.getState>['turn']>, pieceId: number) {
  const st = useGame.getState();
  const def = skillOfTurn(turn);
  const eff = def?.effects[0] as { size?: number; range?: number } | undefined;
  const piece = st.pieces.find((p) => p.id === pieceId);
  if (!st.match || def?.target !== 'zone' || !eff?.size || eff.range === undefined || !piece) return null;
  const map = getMap(st.match.mapId), L = map.loopLength, base = tileIndex(map, piece.seat, piece.prog);
  return targetsOf(turn, 'skill', pieceId).map((v) => {
    const off = v - eff.range!;
    return { value: v, center: off + (eff.size! - 1) / 2, tiles: Array.from({ length: eff.size! }, (_, i) => (((base + off + i) % L) + L) % L) };
  });
}
const skillOfTurn = (turn: NonNullable<ReturnType<typeof useGame.getState>['turn']>) => {
  const st = useGame.getState();
  const id = st.match?.seats.find((x) => x.seat === turn.seat)?.character;
  return id ? SKILLS[CHARACTERS[id].skill] : null;
};
/** đang ngắm đặt bẫy (kỹ năng hay vật phẩm): chọn thẳng ô trên bàn, không chọn quân */
const aimsTrap = (turn: NonNullable<ReturnType<typeof useGame.getState>['turn']>, targeting: 'skill' | number | null) =>
  (targeting === 'skill' ? skillOfTurn(turn)?.target : targeting === null ? undefined : ITEMS[turn.items[targeting]]?.target) === 'trap_spot';
function trapChoices(turn: NonNullable<ReturnType<typeof useGame.getState>['turn']>, targeting: 'skill' | number) {
  const st = useGame.getState();
  const option = targeting === 'skill' ? turn.skill : turn.itemOptions.find((o) => o.slot === targeting);
  if (!st.match || !option?.targets2) return null;
  const map = getMap(st.match.mapId);
  return trapTiles(option.targets2, (id, back) => {
    const p = st.pieces.find((x) => x.id === id)!;
    return tileIndex(map, p.seat, p.prog - back);
  });
}
const typing = (e: KeyboardEvent) => e.target instanceof HTMLInputElement;

function BoardCanvas({ mySeat }: { mySeat: Seat }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const boardRef = useRef<Board3D | null>(null);
  const match = useGame((s) => s.match)!;
  const snap = useGame((s) => s.snap);
  const turn = useGame((s) => s.turn);
  const busy = useGame((s) => s.busy);
  const targeting = useGame((s) => s.targeting);
  const dieChoice = useGame((s) => s.dieChoice);
  const firstTarget = useGame((s) => s.firstTarget);
  // biểu cảm người chơi gửi cũng hiện trên quân của họ
  const lastEmote = useGame((s) => s.emotes[s.emotes.length - 1]);
  useEffect(() => {
    if (lastEmote && lastEmote.emoteId < EMOTES.length) boardRef.current?.reactSeat(lastEmote.seat as Seat, EMOTES[lastEmote.emoteId][0]);
  }, [lastEmote]);
  const activeSeats = useMemo(() => match.seats.map((s) => s.seat), [match]);

  const looks = useLooks();

  useEffect(() => {
    const b = new Board3D(ref.current!, {
      mapId: match.mapId,
      arena: match.arena,
      winMinStep: match.ruleConfig.winMinStep,
      mySeat,
      looks,
      pieceSources: Object.fromEntries(match.seats.map((s) => [s.seat, pieceSources(THEME, looks[s.seat])])),
      items: match.items,
      teams: !!match.ruleConfig.teams,
      emblems: match.teamEmblems,
      onPick: (id) => pickPiece(boardRef.current!, id),
      onTileChoice: (v) => {
        const { turn: now, targeting: aim } = useGame.getState();
        if (!now || !aimsTrap(now, aim)) { chooseTarget(v); return; }
        const { piece, back } = trapPick(v);
        useGame.setState({ firstTarget: null });
        chooseTarget(piece);
        chooseTarget(back);
      },
      onInspect: (id, x, y) => useGame.setState({ inspect: id, inspectAt: id === null ? null : { x, y } }),
      onQuality: (low) => { useGame.setState({ lowQuality: low }); if (low) applyGfx(true); },
    });
    boardRef.current = b;
    setBoard(b);
    const reset = () => b.resetCamera(mySeat);
    window.addEventListener('ccn:reset-camera', reset);
    // khung bàn đổi cỡ (xoay máy, thu cửa sổ) thì đặt lại góc nhìn để vẫn thấy đủ bốn góc
    let frame = 0;
    // chỉ khi khung đổi đáng kể; chênh vài px (thanh địa chỉ, bàn phím) thì giữ nguyên góc nhìn
    let fitted = [0, 0];
    const fit = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (Math.abs(width - fitted[0]) < 24 && Math.abs(height - fitted[1]) < 24) return;
      fitted = [width, height];
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(reset);
    });
    fit.observe(ref.current!.parentElement!);
    const st = useGame.getState();
    b.setPieces(st.pieces, activeSeats);
    return () => { fit.disconnect(); cancelAnimationFrame(frame); window.removeEventListener('ccn:reset-camera', reset); setBoard(null); b.dispose(); boardRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [match.matchId]);

  useEffect(() => { boardRef.current?.setPieces(useGame.getState().pieces, activeSeats); }, [snap, activeSeats]);
  useEffect(() => { boardRef.current?.setShields(turn?.shields.map((x) => x.pieceId) ?? []); }, [turn, snap]);
  useEffect(() => { boardRef.current?.setSleeping(turn?.sleeping ?? []); }, [turn, snap]);
  useEffect(() => {
    boardRef.current?.setStatuses([
      ...(turn?.shields ?? []).map((x) => ({ pieceId: x.pieceId, kind: 'shield' as const, turns: x.turns })),
      ...(turn?.sleeping ?? []).map((pieceId) => ({ pieceId, kind: 'sleep' as const })),
      ...(turn?.statuses ?? []).map((x) => ({ pieceId: x.pieceId, kind: x.status, turns: x.turns, amount: x.amount })),
    ]);
  }, [turn, snap]);
  useEffect(() => {
    boardRef.current?.setReversing(turn?.reverse ? useGame.getState().pieces.filter((p) => p.seat === turn.seat && p.prog >= 0).map((p) => p.id) : []);
  }, [turn, snap]);
  // hộp và bẫy đổi sau khi hoạt ảnh chạy xong, để hộp không biến mất trước khi quân tới
  useEffect(() => {
    if (busy || !turn) return;
    boardRef.current?.setItemTiles(turn.itemTiles);
    boardRef.current?.setTraps(turn.traps);
    // vùng cấm của Mộc công khai: rễ phủ lên từng ô của vùng
    boardRef.current?.setBarriers(turn.barriers ?? []);
    boardRef.current?.setRoots((turn.zones ?? []).flatMap((z) => z.tiles.map((tile) => ({ tile, owner: z.owner }))));
    // đặt thẳng trạng thái: hoạt cảnh mở đã chạy theo sự kiện, còn kết nối lại thì không phát lại
    if (match.ruleConfig.homeGate) boardRef.current?.setGates(activeSeats, turn.gates ?? []);
  }, [turn, busy]);

  useEffect(() => {
    const b = boardRef.current; if (!b) return;
    b.setActiveSeat(turn?.seat ?? null);
    const mine = !busy && turn && canAct(useGame.getState(), turn.seat);
    const ids = !mine || aimsTrap(turn!, targeting) ? [] : targeting !== null ? (choiceButtons(turn!, targeting, firstTarget, false).length ? [] : targetsOf(turn!, targeting, firstTarget)) : turn!.phase === 'MOVE' ? movableNow(turn!, dieChoice) : [];
    b.setLegal(ids);
    if (targeting !== null || ids.length === 0) b.clearSelection();
  }, [turn, busy, mySeat, targeting, firstTarget]);
  // 2v2: chỉ báo mục tiêu hợp lệ (đồng đội = khiên, đối thủ = tâm ngắm); quân đang rê chuột vào mà không hợp lệ thì hiện dấu cấm
  const inspect = useGame((s) => s.inspect);
  useEffect(() => {
    const b = boardRef.current; if (!b || !match.ruleConfig.teams) return;
    const mine = !busy && turn && canAct(useGame.getState(), turn.seat);
    if (!mine || targeting === null || aimsTrap(turn!, targeting) || choiceButtons(turn!, targeting, firstTarget, false).length) { b.setTargetMarks([]); return; }
    const valid = targetsOf(turn!, targeting, firstTarget);
    const seatOf = new Map(useGame.getState().pieces.map((p) => [p.id, p.seat]));
    const marks: { pieceId: number; kind: 'ally' | 'enemy' | 'invalid' | 'selected' }[] = valid.map((id) => ({ pieceId: id, kind: (seatOf.get(id)! % 2 === turn!.seat % 2 ? 'ally' : 'enemy') as 'ally' | 'enemy' }));
    if (firstTarget !== null && seatOf.has(firstTarget)) marks.push({ pieceId: firstTarget, kind: 'selected' });
    if (inspect !== null && seatOf.has(inspect) && !valid.includes(inspect)) marks.push({ pieceId: inspect, kind: 'invalid' });
    b.setTargetMarks(marks);
  }, [turn, busy, targeting, firstTarget, inspect, snap]);
  // vùng cấm: chọn vị trí bằng cách chạm ô trên bàn thay vì một hàng nút
  useEffect(() => {
    const b = boardRef.current; if (!b) return;
    const mine = !busy && turn && canAct(useGame.getState(), turn.seat);
    b.setTileChoices(!mine || targeting === null ? null : aimsTrap(turn, targeting) ? trapChoices(turn, targeting) : targeting === 'skill' && firstTarget !== null ? zoneChoices(turn, firstTarget) : null);
  }, [turn, busy, targeting, firstTarget]);
  // đổi viên đang chọn thì quân đi được và vòng đích đổi theo
  useEffect(() => {
    const b = boardRef.current;
    if (!b || !turn || busy || targeting !== null || turn.phase !== 'MOVE' || !canAct(useGame.getState(), turn.seat)) return;
    b.clearSelection();
    b.setLegal(movableNow(turn, dieChoice));
  }, [dieChoice]);

  // phím 1–4 chọn quân đi được (nhấn lần nữa để đi)
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const st = useGame.getState();
      const t = st.turn;
      if (typing(e) || st.busy || !t || !canAct(st, t.seat)) return;
      const list = aimsTrap(t, st.targeting) ? [] : st.targeting !== null ? (choiceButtons(t, st.targeting, st.firstTarget, false).length ? [] : targetsOf(t, st.targeting, st.firstTarget)) : t.phase === 'MOVE' ? movableNow(t, st.dieChoice) : [];
      const id = list[Number(e.key) - 1];
      if (id !== undefined && boardRef.current) pickPiece(boardRef.current, id);
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);

  return <canvas ref={ref} className="board-canvas" aria-label="Bàn cờ 3D" />;
}

function PlayerCard({ seat, mySeat, onOpen }: { seat: Seat; mySeat: Seat; onOpen: () => void }) {
  const look = useLooks()[seat];
  const match = useGame((s) => s.match)!;
  const turn = useGame((s) => s.turn);
  const pieces = useGame((s) => s.pieces);
  const conn = useGame((s) => s.conn[seat]);
  const emotes = useGame(useShallow((s) => s.emotes.filter((e) => e.seat === seat)));
  const busy = useGame((s) => s.busy);
  const hotSeat = useGame((s) => (s.localSeats?.length ?? 0) > 1);
  const now = useNow(250);
  const info = match.seats.find((s) => s.seat === seat)!;
  const active = turn?.seat === seat;
  const character = info.character ? CHARACTERS[info.character] : null;
  const home = pieces.filter((p) => p.seat === seat && p.prog >= getMap(match.mapId).loopLength).length;
  const total = match.ruleConfig.turnSeconds * 1000;
  const frac = active && turn?.deadline && !busy ? Math.max(0, Math.min(1, (turn.deadline - now) / total)) : 0;
  const secs = active && turn?.deadline && !busy ? Math.max(0, Math.ceil((turn.deadline - now) / 1000)) : null;
  const status = conn ?? info.status;
  const away = info.kind === 'bot' ? null : status === 'offline' ? 'Mất kết nối' : status === 'bot' ? 'Máy giữ chỗ' : null;
  const bag = match.items ? turn?.itemCounts[seat] ?? 0 : 0;
  const cooldown = turn?.cooldowns[seat] ?? 0;
  const energy = turn?.energy[seat] ?? 0;
  const level = turn?.levels?.[seat] ?? 0;
  const teams = !!match.ruleConfig.teams;
  const art = useArt(seat % 2);
  const rel = !teams ? null : seat === mySeat ? 'you' : seat % 2 === mySeat % 2 ? 'ally' : 'enemy';
  const REL_TEXT = { you: 'Bạn', ally: 'Đồng đội', enemy: 'Đối thủ' } as const;
  const cap = ENERGY.max + level * ENERGY.levels.capPerLevel;
  return (
    <button type="button" title={character ? `Năng lượng ${energy}/${cap}${level ? ` · Cấp ${level}` : ''}` : undefined} className={`pcard ${active ? 'active' : ''} ${seat === mySeat && !hotSeat ? 'me' : ''} ${rel ? `rel-${rel}` : ''}`} style={{ ['--c' as any]: look.color }}
      onClick={onOpen} aria-label={`${info.name}, ${look.name}, ${home}/4 quân về đích${active ? ', đang tới lượt' : ''}. Xem chi tiết`}>
      <span className="ring" style={{ background: `conic-gradient(${look.color} ${frac * 360}deg, var(--cream-2) 0)` }}>
        <span className="ring-in">{character ? <Portrait id={character.id} size={40} /> : <SeatBadge seat={seat} size={32} />}</span>
        {/* có chân dung thì huy hiệu ghế thu nhỏ ở góc, vẫn nhận ra ghế bằng họa tiết */}
        {character && <span className="ring-badge"><SeatBadge seat={seat} size={18} /></span>}
        {teams && <TeamSprite atlas="avatarFrame" frame={`frame_${art}`} className="pc-frame" />}
        {teams && (home >= 4 || away) && <TeamSprite atlas="avatarFrame" frame={home >= 4 ? 'badge_done' : 'badge_offline'} className="pc-badge" width={16} />}
      </span>
      <span className="pinfo">
        <b>{rel && <em className={`rel-tag ${rel}`}>{REL_TEXT[rel]}</em>}{match.ruleConfig.teams && <i className="psym" style={{ color: look.color }} aria-label={`Ký hiệu ${symbolOfSeat(seat)}`}>{SYMBOL_GLYPH[symbolOfSeat(seat)]}</i>}{info.name}</b>
        {/* luôn đúng hai dòng để thẻ không đổi chiều cao khi đổi lượt */}
        <span className="sub">
          {away ? <small className="away">{away}</small> : (
            <>
              {match.ruleConfig.teams && <TeamBadge seat={seat} size={18} />}
              {character && <span className={`lvchip ${level > 0 ? 'up' : ''}`} aria-label={`Cấp ${level}`}>Lv{level}</span>}
              <span className="dots" aria-hidden>{[0, 1, 2, 3].map((i) => <i key={i} className={i < home ? 'on' : ''} />)}</span>
              {(bag > 0 || cooldown > 0) && <small>{[bag > 0 && `Túi ${bag}`, cooldown > 0 && `Chờ ${cooldown}`].filter(Boolean).join(' · ')}</small>}
            </>
          )}
        </span>
      </span>
      {character && (
        <span className="pbar" role="meter" aria-label="Năng lượng" aria-valuenow={energy} aria-valuemin={0} aria-valuemax={cap}>
          <i style={{ width: `${Math.min(100, (energy / cap) * 100)}%` }} /><em>{energy}</em>
        </span>
      )}
      {secs !== null && <span className={`secs ${secs <= 5 ? 'low' : ''}`}>{secs}</span>}
      {emotes.map((e) => <span className="bubble" key={e.id}>{e.emoteId < 8 ? <Emote id={e.emoteId} /> : PHRASES[e.emoteId - 8]}</span>)}
    </button>
  );
}

/** Đồng hồ đếm giờ quyết định (chỉ khi lượt có hạn giờ, tức chơi online). */
function TurnClock({ mySeat }: { mySeat: Seat }) {
  const looks = useLooks();
  const match = useGame((s) => s.match)!;
  const turn = useGame((s) => s.turn);
  const busy = useGame((s) => s.busy);
  const hotSeat = useGame((s) => (s.localSeats?.length ?? 0) > 1);
  const now = useNow(200);
  if (!turn?.deadline || busy) return null;
  const seat = turn.draft?.seat ?? turn.seat;
  const total = turn.draft?.deadline ? turn.draft.seconds : match.ruleConfig.turnSeconds;
  // hạn giờ có cộng thêm khoảng nghỉ hoạt ảnh nên chặn ở tổng số giây
  const left = Math.max(0, Math.min(total, (turn.deadline - now) / 1000));
  const secs = Math.ceil(left);
  const who = seat === mySeat && !hotSeat ? 'Lượt của bạn' : match.seats.find((s) => s.seat === seat)?.name ?? '';
  return (
    <div className={`turnclock ${secs <= 5 ? 'low' : ''}`} style={{ ['--c' as any]: looks[seat].color }} role="timer" aria-label={`${who}: còn ${secs} giây`}>
      <span className="tc-dial" style={{ background: `conic-gradient(var(--tc) ${(left / total) * 360}deg, rgba(0, 0, 0, .18) 0)` }}><b>{secs}</b></span>
      <small>{who}</small>
    </div>
  );
}

function PlayerDetails({ seat, onClose }: { seat: Seat; onClose: () => void }) {
  const look = useLooks()[seat];
  const match = useGame((s) => s.match)!;
  const turn = useGame((s) => s.turn);
  const pieces = useGame((s) => s.pieces);
  const viewer = useGame((s) => mySeatOf(s));
  const info = match.seats.find((s) => s.seat === seat)!;
  const character = info.character ? CHARACTERS[info.character] : null;
  const skill = character ? SKILLS[character.skill] : null;
  const home = pieces.filter((p) => p.seat === seat && p.prog >= getMap(match.mapId).loopLength).length;
  const yard = pieces.filter((p) => p.seat === seat && p.prog === -1).length;
  return (
    <Modal title={info.name} onClose={onClose}>
      <p><SeatBadge seat={seat} /> {look.name} · {info.kind === 'bot' ? 'Máy' : 'Người chơi'}</p>
      {character && (
        <div className="info-card">
          <Portrait id={character.id} size={72} />
          <h3>{character.name}</h3>
          <span className="skill-chip">{skill!.name}{turn?.cooldowns[seat] ? ` · chờ ${turn.cooldowns[seat]} lượt` : ''}</span>
          <p>{skill!.description}</p>
        </div>
      )}
      <p>Trong chuồng: {yard} · Về đích: {home}/4{match.items ? ` · Túi: ${turn?.itemCounts[seat] ?? 0} vật phẩm` : ''}</p>
      {match.items && turn && (seat === viewer || (turn.seat === seat && (useGame.getState().localSeats?.length ?? 0) > 1)) && turn.items.length > 0 && (
        <ul className="item-list" aria-label="Vật phẩm đang có">
          {turn.items.map((id, slot) => { const it = ITEMS[id]; return it && (
            <li key={slot}>
              <ItemIcon item={it} />
              <span><b>{it.name}</b><small>{it.description}</small></span>
            </li>
          ); })}
        </ul>
      )}
    </Modal>
  );
}

function useMedia(query: string) {
  const [match, setMatch] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const on = () => setMatch(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, [query]);
  return match;
}

function ActionBar() {
  // ô vật phẩm đang xem mô tả; `confirmDrop`: đã bấm "Bỏ" một lần, chờ xác nhận
  const [picked, setPicked] = useState<number | null>(null);
  const [confirmDrop, setConfirmDrop] = useState(false);
  const compact = useMedia('(max-width: 1100px), (max-height: 520px)');
  const turn = useGame((s) => s.turn);
  const busy = useGame((s) => s.busy);
  const dice = useGame((s) => s.diceValue);
  const dieChoice = useGame((s) => s.dieChoice);
  const match = useGame((s) => s.match)!;
  const mine = useGame((s) => !!turn && canAct(s, turn.seat));
  const hotSeat = useGame((s) => (s.localSeats?.length ?? 0) > 1);
  const canRoll = mine && !busy && turn?.phase === 'ROLL' && !turn.fate;
  const info = match.seats.find((s) => s.seat === turn?.seat);
  const name = info?.name ?? '';
  const targeting = useGame((s) => s.targeting);
  const skill = mine && !busy && turn?.skill && info?.character ? SKILLS[CHARACTERS[info.character].skill] : null;
  // chưa dùng được thì vẫn hiện nút mờ kèm lý do (hồi chiêu, sai thời điểm, chưa có mục tiêu...)
  const mySkill = info?.character ? skillAtLevel(SKILLS[CHARACTERS[info.character].skill], turn?.levels?.[turn.seat] ?? 0) : null;
  const energy = turn?.energy?.[turn.seat] ?? 0;
  const myLevel = turn?.levels?.[turn.seat] ?? 0;
  const cap = ENERGY.max + myLevel * ENERGY.levels.capPerLevel;
  const why = turn?.skillWhy;
  const cooling = mine && !busy && !turn?.skill && why ? mySkill : null;
  const cooldown = turn?.cooldowns?.[turn.seat] ?? 0;
  const stuck = mine && !busy && turn?.phase === 'MOVE' && turn.moves.length === 0;
  // 2 xúc xắc: chọn đi bằng viên nào hoặc bằng tổng
  const values = turn?.dice ?? [];
  const choices: { die: DieChoice; label: string }[] = mine && !busy && turn?.phase === 'MOVE' && values.length === 2
    ? [
      { die: 0, label: `${values[0]}` },
      ...(values[0] === values[1] ? [] : [{ die: 1 as const, label: `${values[1]}` }]),
      { die: 'sum' as const, label: `Tổng ${values[0] + values[1]}` },
    ]
    : [];
  const firstTarget = useGame((s) => s.firstTarget);
  const happening = useGame((s) => s.log[s.log.length - 1]?.text);
  const facing = !!turn && picksFace(turn, targeting);
  // đặt bẫy: kỹ năng và vật phẩm cùng cách chọn ô
  const trapAim = (targeting === 'skill' ? skill?.target : typeof targeting === 'number' && turn ? ITEMS[turn.items[targeting]]?.target : undefined) === 'trap_spot';
  const choiceList = turn && mine && !busy ? choiceButtons(turn, targeting, firstTarget, match.ruleConfig.dice === 2) : [];
  const prompt = facing
    ? values.length === 0 && match.ruleConfig.dice === 2 ? `Chọn số cho viên thứ ${firstTarget === null ? 'nhất' : 'hai'}` : 'Chọn số muốn tung'
    : choiceList.length > 0 ? (skill && targeting === 'skill' && skill.target === 'stride' ? 'Chọn số ô tiến thêm' : skill && targeting === 'skill' && skill.target === 'zone' ? 'Chạm ô trên bàn để xem vùng cấm, chạm lại để đặt' : 'Chọn cách chỉnh')
    : (targeting === 'skill' ? skill?.target : ITEMS[turn && typeof targeting === 'number' ? turn.items[targeting] : '']?.target) === 'swap'
      ? firstTarget === null ? 'Chạm quân của bạn muốn đổi chỗ' : 'Chạm quân đối thủ muốn đổi chỗ'
      : trapAim ? 'Chạm ô sáng trên bàn, chạm lại để đặt bẫy'
      : skill && targeting === 'skill' && skill.target === 'delta' ? 'Chọn mức chỉnh xúc xắc'
      : skill && targeting === 'skill' && skill.target === 'any_piece' ? 'Chạm quân địch để đẩy lùi, hoặc quân mình để bảo vệ'
      : skill && targeting === 'skill' && (skill.target === 'own_piece' || skill.target === 'stride' || skill.target === 'zone') ? 'Chạm quân của bạn'
      : skill && targeting === 'skill' && (skill.target === 'chain' || skill.target === 'dash') ? (firstTarget === null ? 'Chạm quân của bạn' : 'Chạm quân đối thủ làm mục tiêu')
      : null;
  const toggleSkill = () => {
    if (!skill) return;
    if (turn!.skill!.targets) useGame.setState({ targeting: targeting === 'skill' ? null : 'skill', firstTarget: null });
    else void castSkill();
  };
  // túi của người đang cầm máy; ẩn khi hot-seat không phải lượt người trên máy
  const bag = turn && (mine || !hotSeat) ? turn.items : [];
  const itemOption = (slot: number) => (mine && !busy ? turn!.itemOptions.find((o) => o.slot === slot) : undefined);
  const toggleItem = (slot: number) => {
    const option = itemOption(slot);
    if (!option) return;
    if (option.targets) useGame.setState({ targeting: targeting === slot ? null : slot, firstTarget: null });
    else void playItem(slot);
  };
  const pickedItem = picked !== null ? ITEMS[bag[picked]] : undefined;
  const closePicked = () => { setPicked(null); setConfirmDrop(false); };
  // đổi lượt hoặc túi thay đổi thì đóng mô tả (ô có thể đã là vật phẩm khác)
  useEffect(closePicked, [turn?.seat, bag.join()]);
  const pickedCost = pickedItem ? itemEnergyCost(pickedItem) : 0;
  const itemCard = pickedItem && picked !== null && (
    <div className="item-card">
      <span className="item-card-art"><ItemIcon item={pickedItem} size="256" /></span>
      <div className="item-card-text">
        <b>{pickedItem.name}</b>
        <small className={`rar r-${pickedItem.rarity}`}>{RARITY_LABEL[pickedItem.rarity] ?? pickedItem.rarity} · {pickedCost ? `${pickedCost} năng lượng` : 'miễn phí'} · phím {ITEM_KEYS[picked].slice(3)}</small>
        <p>{pickedItem.description}</p>
        {!itemOption(picked) && <p className="item-card-why">{!mine || busy ? 'Chưa tới lúc dùng.' : pickedCost > energy ? `Thiếu năng lượng (đang có ${energy}).` : 'Lúc này chưa dùng được.'}</p>}
      </div>
      <div className="item-card-actions">
        <button type="button" className="btn primary" disabled={!itemOption(picked)} onClick={() => { const slot = picked; closePicked(); toggleItem(slot); }}>Dùng</button>
        <button type="button" className="btn" disabled={!mine || busy} onClick={() => { if (!confirmDrop) { setConfirmDrop(true); return; } const slot = picked; closePicked(); void discardItem(slot); }}>{confirmDrop ? 'Bỏ thật?' : 'Bỏ'}</button>
      </div>
    </div>
  );
  useEffect(() => {
    const k = (e: KeyboardEvent) => { const slot = ITEM_KEYS.indexOf(e.code); if (slot >= 0 && !e.ctrlKey && !e.metaKey && !e.altKey && !typing(e)) toggleItem(slot); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });
  const targetName = targeting === 'skill' ? skill?.name : targeting !== null ? ITEMS[bag[targeting]]?.name : '';
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.code === 'KeyK' && !e.ctrlKey && !e.metaKey && !e.altKey && !typing(e)) toggleSkill(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.code === 'Space' && canRoll && !typing(e)) { e.preventDefault(); void roll(); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [canRoll]);
  return (
    <div className="actionbar">
      {skill && (
        <button className={`btn skill ${targeting === 'skill' ? 'on' : 'ready'}`} title={`${skill.description} (phím K)`} onClick={toggleSkill}>
          <SkillIcon skill={skill} /> <span className="skill-txt"><b>{targeting === 'skill' ? 'Hủy chọn' : skill.name}</b></span>
        </button>
      )}
      {mine && !busy && mySkill && (
        <div className="energy" title={`Năng lượng ${energy}/${cap}${myLevel ? ` (cấp ${myLevel})` : ''}. Đá đủ ${ENERGY.levels.captures[Math.min(myLevel, ENERGY.levels.captures.length - 1)]} quân để lên cấp, mỗi cấp nâng trần +${ENERGY.levels.capPerLevel}.`}>
          <i className="energy-ghost" style={{ width: `${Math.min(100, (energy / cap) * 100)}%` }} />
          <span style={{ width: `${Math.min(100, (energy / cap) * 100)}%` }} />
          {Array.from({ length: Math.floor(cap / (mySkill.activation.energyCost || cap)) - 1 }, (_, k) => <u key={k} style={{ left: `${((k + 1) * (mySkill.activation.energyCost || cap) / cap) * 100}%` }} />)}
          <small><Icon from={THEME.assets.statusIcons} name="energy" fallback="⚡" /> {myLevel > 0 && <b className="lv">Lv{myLevel}</b>} {energy} / {cap}</small>
        </div>
      )}
      {cooling && (
        <button className="btn skill cooling" style={cooldown > 0 ? ({ ['--cd' as any]: Math.min(1, cooldown / Math.max(1, cooling.activation.cooldownTurns)) } as React.CSSProperties) : undefined} aria-label={`${cooling.name}, ${why}`} disabled title={cooling.description}>
          <SkillIcon skill={cooling} /> <span className="skill-txt"><b>{cooling.name}</b><small>{why}</small></span>
        </button>
      )}
      {pickedItem && targeting === null && (compact ? (
        <Modal title={pickedItem.name} onClose={closePicked}>{itemCard}</Modal>
      ) : (
        <div className="item-detail" role="group" aria-label={`Vật phẩm ${pickedItem.name}`}>
          <button type="button" className="x icon-btn" aria-label="Đóng mô tả" onClick={closePicked}><Glyph name="close" /></button>
          {itemCard}
        </div>
      ))}
      <div className="bag-grid" role="group" aria-label="Túi vật phẩm">
        {Array.from({ length: ITEM_CONFIG.inventory.maxSlots }, (_, slot) => {
          const item = ITEMS[bag[slot]];
          if (!item) return <div key={slot} className="bag-slot empty" aria-hidden="true"><kbd>{ITEM_KEYS[slot].slice(3)}</kbd></div>;
          const cost = itemEnergyCost(item);
          const lacking = cost > energy;
          return (
            <div key={slot} className="bag-cell">
              <button type="button" className={`bag-slot ${targeting === slot || picked === slot ? 'on' : ''} ${itemOption(slot) ? '' : 'unusable'}`} aria-pressed={picked === slot}
                onClick={() => { if (targeting === slot) { useGame.setState({ targeting: null, firstTarget: null }); return; } setConfirmDrop(false); setPicked(picked === slot ? null : slot); }}
                aria-label={`${item.name}${cost ? `, tốn ${cost} năng lượng` : ''}`}>
                <kbd>{ITEM_KEYS[slot].slice(3)}</kbd>
                <ItemIcon item={item} />
                <span className="bag-name">{targeting === slot ? 'Hủy' : item.name}</span>
                {cost > 0 && <em className={lacking ? 'low' : ''}>{cost}</em>}
              </button>
            </div>
          );
        })}
      </div>
      {targeting === null && choices.length > 0 && !stuck && (
        <div className="dice-choice" role="group" aria-label="Chọn số để đi">
          {choices.map(({ die, label }) => (
            <button key={die} className={`btn die ${activeDie(turn!, dieChoice) === die ? 'on' : ''}`} disabled={!turn!.moves.some((m) => dieOf(m) === die)}
              aria-pressed={activeDie(turn!, dieChoice) === die} onClick={() => useGame.setState({ dieChoice: die })}>{label}</button>
          ))}
        </div>
      )}
      {targeting !== null ? (
        <>
          {choiceList.length > 0 && !(skill && skill.target === 'zone') && (
            <div className="dice-choice" role="group" aria-label="Lựa chọn">
              {choiceList.map((c) => <button key={c.value} className="btn die" onClick={() => chooseTarget(c.value)}>{c.label}</button>)}
            </div>
          )}
          <div className="hint-pill">{prompt ?? `Chạm quân đang nhấp nhô để dùng ${targetName}`}</div>
        </>
      ) : mine && !busy && turn?.fate ? (
        <div className="dice-choice" role="group" aria-label="Song Mệnh: chọn một kết quả">
          {turn.fate.map((f, i) => <button key={i} className="btn die primary" onClick={() => void pickFate(i)}>{f.join(' + ')}</button>)}
          <div className="hint-pill">Song Mệnh: chọn một trong hai kết quả</div>
        </div>
      ) : stuck ? (
        <button className="btn" onClick={() => pass()}>Không có nước đi — bỏ lượt</button>
      ) : canRoll ? (
        <button className="btn primary huge roll pulse" onClick={() => roll()}><Glyph name="dice" /> {hotSeat ? `${name}: ` : ''}Tung xúc xắc</button>
      ) : mine && !busy && turn?.phase === 'MOVE' ? (
        <div className="hint-pill">{hotSeat ? `${name}: ` : ''}Chạm quân đang nhấp nhô để xem đích, chạm lần nữa để đi{turn.reverse ? ' · đi lùi' : ''}{values.length === 1 ? ` (${values[0]} ô)` : ''}</div>
      ) : (
        <div className="hint-pill">{busy ? happening ?? 'Quân đang đi' : turn ? `Đến lượt ${name}` : 'Đang chờ máy chủ…'}{dice && !busy ? ` · vừa tung ${dice.join(' + ')}` : ''}</div>
      )}
    </div>
  );
}

const NO_ITEMS: string[] = [];
const RARITY_LABEL: Record<string, string> = { common: 'Thường', uncommon: 'Khá', rare: 'Hiếm', epic: 'Sử thi', legendary: 'Huyền thoại' };

/** Nhặt ô vật phẩm: chọn 1 trong 3. Túi đầy thì chọn xong phải nêu ô để thay, hoặc bỏ qua. */
function DraftPicker() {
  const draft = useGame((s) => s.turn?.draft);
  const picker = useGame((s) => s.match?.seats.find((x) => x.seat === s.turn?.draft?.seat)?.name);
  const bag = useGame((s) => s.turn?.items) ?? NO_ITEMS; // không tạo mảng mới trong selector (vòng lặp vô hạn)
  const [chosen, setChosen] = useState<string | null>(null);
  const now = useNow(250);
  const frameUrl = useImage(THEME.assets.draftCardFrame);
  useEffect(() => setChosen(null), [draft?.id]);
  if (!draft) return null;
  if (!draft.choices.length) return <div className="hint-pill draft-wait">{picker ?? 'Đối thủ'} đang chọn {draft.source === 'pity' ? 'quà hỗ trợ' : 'vật phẩm'}…</div>;
  const full = bag.length >= ITEM_CONFIG.inventory.maxSlots;
  const left = draft.deadline ? Math.max(0, Math.ceil((draft.deadline - now) / 1000)) : null;
  const pick = (id: string) => (full ? setChosen(id) : void pickDraft(draft.id, id));
  return (
    <Modal title={`${draft.source === 'pity' ? 'Quà hỗ trợ: chọn 1' : 'Chọn 1 vật phẩm'}${left !== null ? ` · ${left}s` : ''}`} className="draft-modal" wide>
      {draft.source === 'pity' && <p className="draft-why">Đã {ITEM_CONFIG.pity.guaranteedDraftAfterTurns} lượt bạn chưa nhặt được vật phẩm nào nên được tặng một món, không cần dừng ở ô vật phẩm.</p>}
      <div className="draft-cards">
        {draft.choices.map((id) => {
          const it = ITEMS[id];
          return (
            <button key={id} className={`draft-card r-${it.rarity} ${chosen === id ? 'on' : ''}`} style={frameUrl ? { backgroundImage: `url(${frameUrl})` } : undefined} onClick={() => pick(id)}>
              <span className="draft-icon"><ItemIcon item={it} /></span>
              <b>{it.name}</b>
              <small className="rarity"><Icon from={THEME.assets.rarityAtlas} name={it.rarity} fallback="◆" /> {RARITY_LABEL[it.rarity]}</small>
              <span className="draft-desc">{it.description}</span>
            </button>
          );
        })}
      </div>
      {/* điện thoại dọc: thẻ quá hẹp để chứa mô tả, nên mô tả đầy đủ nằm ngay bên dưới */}
      <ul className="draft-notes">{draft.choices.map((id) => <li key={id}><b>{ITEMS[id].name}</b> {ITEMS[id].description}</li>)}</ul>
      {full && (
        <div className="draft-replace">
          <p>{chosen ? 'Túi đầy — chọn món để thay:' : 'Túi đầy — chọn một món rồi chọn ô thay, hoặc bỏ qua.'}</p>
          {chosen && bag.map((id, slot) => <button key={slot} className="btn" onClick={() => pickDraft(draft.id, chosen, slot)}>Thay {ITEMS[id]?.name ?? 'món này'}</button>)}
          <button className="btn ghost" onClick={() => pickDraft(draft.id, null)}>Bỏ qua</button>
        </div>
      )}
    </Modal>
  );
}

/** Băng giới thiệu kỹ năng / vật phẩm lướt ngang màn hình. */
function CutIn() {
  const cutin = useGame((s) => s.cutin);
  const match = useGame((s) => s.match);
  const looks = useLooks();
  const ownerChar = cutin && match ? match.seats.find((s) => s.seat === cutin.seat)?.character : undefined;
  const frameUrl = useImage(THEME.assets.cutinFrame);
  const artUrl = useImage(ownerChar ? CHARACTERS[ownerChar].assets.cutin : '');
  // đúng một lần khi băng hiện ra; hạ nhạc nền trong lúc cut-in rồi trả lại êm
  useEffect(() => {
    // băng vật phẩm tự lo tiếng và hạ nhạc
    if (!cutin || (cutin.kind === 'item' && cutin.defId)) return;
    (cutin.kind === 'skill' ? sfx.cutin : sfx.cutinItem)();
    duckMusic(true);
    return () => duckMusic(false);
  }, [cutin?.id]);
  useEffect(() => { void assetsReady().then(preloadItemBanners); }, []);
  if (!cutin || !match) return null;
  const owner = match.seats.find((s) => s.seat === cutin.seat);
  const skill = cutin.kind === 'skill' ? SKILLS[cutin.defId!] : null;
  const item = cutin.kind === 'item' && cutin.defId ? ITEMS[cutin.defId] : null;
  if (item) return <ItemBanner key={cutin.id} item={item} owner={owner?.name ?? ''} ownerColor={looks[cutin.seat].color} text={cutin.text} ms={cutin.ms} />;
  // Có khung Codex làm -> thẻ cut-in dân gian; chưa có -> dải màu cũ.
  if (skill && frameUrl) {
    return (
      <div key={cutin.id} className="cutin-card" role="status" style={{ ['--c' as any]: looks[cutin.seat].color, ['--d' as any]: cutin.text ? '1.7s' : '1.1s', backgroundImage: `url(${frameUrl})` }}>
        {artUrl && <img className="cutin-art" src={artUrl} alt="" />}
        <div className="cutin-body">
          <b>{skill.name}</b>
          <span className="cutin-owner">{owner?.name}</span>
          {cutin.text && <span className="cutin-text">{cutin.text}</span>}
        </div>
      </div>
    );
  }
  return (
    <div key={cutin.id} className="cutin" role="status" style={{ ['--c' as any]: looks[cutin.seat].color, ...(cutin.text ? { ['--d' as any]: '1.7s' } : {}) }}>
      {skill && owner?.character
        ? <Portrait id={owner.character} size={96} />
        : <span className="cutin-icon"><SeatBadge seat={cutin.seat as Seat} size={56} /></span>}
      <span>
        <b>{skill?.name ?? 'Vật phẩm bí mật'}</b>
        <span>{owner?.name}</span>
        {cutin.text && <span className="cutin-text">{cutin.text}</span>}
      </span>
    </div>
  );
}

/** Rê chuột vào (hoặc nhấn giữ trên cảm ứng) một quân: tooltip chủ quân và các hiệu ứng đang dính (tên, mô tả, số lượt còn lại). */
function PieceInfo({ looks }: { looks: ReturnType<typeof seatLooks> }) {
  const id = useGame((s) => s.inspect);
  const at = useGame((s) => s.inspectAt);
  const piece = useGame((s) => s.pieces.find((p) => p.id === id));
  const order = useGame((s) => (piece ? s.pieces.filter((p) => p.seat === piece.seat).findIndex((p) => p.id === id) + 1 : 0));
  const turn = useGame((s) => s.turn);
  const match = useGame((s) => s.match);
  if (id === null || !piece || !match || !at) return null;
  const effects: { key: string; name: string; text: string; turns?: number; amount?: number; buff: boolean }[] = [];
  const add = (status: string, turns?: number, amount?: number) => {
    const def = STATUSES[status];
    effects.push({ key: `${status}${effects.length}`, name: def?.name ?? status, text: def?.description ?? '', turns, amount, buff: def?.category === 'buff' });
  };
  for (const x of turn?.shields ?? []) if (x.pieceId === id) add('shield', x.turns);
  if (turn?.sleeping.includes(id)) add('sleep');
  for (const x of turn?.statuses ?? []) if (x.pieceId === id) add(x.status, x.turns, x.amount);
  const owner = match.seats.find((s) => s.seat === piece.seat);
  const where = piece.prog < 0 ? 'đang ở chuồng' : piece.prog >= getMap(match.mapId).loopLength ? 'đã vào chuồng đích' : 'đang trên đường đua';
  return (
    <div className="piece-info" role="tooltip" aria-label="Hiệu ứng của quân" style={{ left: Math.min(at.x + 14, window.innerWidth - 300), top: Math.max(8, Math.min(at.y - 12, window.innerHeight - 220)) }}>
      <header><b style={{ color: looks[piece.seat].color }}>Quân {order} của {owner?.name ?? looks[piece.seat].name}</b> <small>{where}</small></header>
      {match.ruleConfig.homeGate && turn && !(turn.gates ?? []).includes(piece.seat) && piece.prog >= 0 && piece.prog < getMap(match.mapId).loopLength && <p className="gate-hint">Đưa quân đến đúng ô trước cổng để mở đường vào chuồng.</p>}
      {effects.length === 0 ? <p className="none">Không có hiệu ứng nào.</p> : (
        <ul>{effects.map((e) => (
          <li key={e.key} className={e.buff ? 'buff' : 'debuff'}>
            <b>{e.name}{e.amount && e.amount > 1 ? ` ×${e.amount}` : ''}{e.turns !== undefined ? ` · còn ${e.turns} lượt` : ''}</b>
            {e.text && <span>{e.text}</span>}
          </li>
        ))}</ul>
      )}
    </div>
  );
}

/** Khung chung kiểu Liên Minh: diễn biến trận và tin nhắn nằm cùng một dòng thời gian, ô nhập ở đáy. */
function MatchFeed({ looks, text, setText, send, canChat }: { looks: ReturnType<typeof seatLooks>; text: string; setText: (t: string) => void; send: () => void; canChat: boolean }) {
  const log = useGame((s) => s.log);
  const chat = useGame((s) => s.chat);
  const open = useGame((s) => s.ui.chatOpen);
  const lines = useMemo(() => [
    ...log.map((l, i) => ({ t: l.at ?? 0, k: `l${i}`, l, m: null as null | (typeof chat)[number] })),
    ...chat.map((m, i) => ({ t: m.at, k: `c${i}`, l: null as null | (typeof log)[number], m })),
  ].sort((a, b) => a.t - b.t).slice(-FEED_LINES), [log, chat]);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [lines.length, open]);
  const [picking, setPicking] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const pick = (emoteId: number) => { setPicking(false); void emit('emote:send', { emoteId }).then((r) => { if (r && !r.ok) useGame.getState().say(r.message ?? 'Không gửi được'); }); };
  const setOpen = (on: boolean) => useGame.getState().setUi({ chatOpen: on });
  // màn nhỏ: khung đang mở rộng thì chạm ra ngoài là thu lại
  useEffect(() => {
    const away = (e: PointerEvent) => {
      if (panel.current?.contains(e.target as Node)) return;
      setPicking(false);
      if (useGame.getState().ui.chatOpen) setOpen(false);
    };
    window.addEventListener('pointerdown', away);
    return () => window.removeEventListener('pointerdown', away);
  }, []);
  return (
    <aside ref={panel} className={`feedpanel ${open ? 'open' : ''}`} aria-label="Diễn biến và trò chuyện" tabIndex={0}
      onClick={() => !open && setOpen(true)} onKeyDown={(e) => { if (e.key === 'Enter' && e.target === e.currentTarget) setOpen(!open); }}>
      {picking && canChat && (
        <div className="chat-pick">
          <div className="emotes">{EMOTES.map(([frame, label], i) => <button key={frame} title={label} onClick={() => pick(i)}><Emote id={i} /></button>)}</div>
          <div className="phrases">{PHRASES.map((p, i) => <button key={i} onClick={() => pick(8 + i)}>{p}</button>)}</div>
        </div>
      )}
      <div className="feed" aria-live="polite">
        {lines.map(({ k, l, m }) => m
          ? <div key={k} className="feed-chat"><b style={{ color: m.seat !== null ? looks[m.seat].color : undefined }}>{m.name}:</b> {m.text}</div>
          : <div key={k} className={`feed-log log-${l!.kind}`} style={l!.seat !== undefined ? { '--c': SEAT_CSS[l!.seat] } as React.CSSProperties : undefined}>{l!.kind === 'skill' ? '✦ ' : l!.kind === 'item' ? '◆ ' : ''}{l!.text}</div>)}
        {canChat && lines.length === 0 && <div className="feed-empty">Chạm để nhắn tin</div>}
        <div ref={end} />
      </div>
      {canChat && <div className="row feed-input"><button type="button" className={`feed-emote ${picking ? 'on' : ''}`} aria-label="Biểu cảm và câu nhắn nhanh" aria-pressed={picking} title="Biểu cảm" onClick={() => setPicking((v) => !v)}><Glyph name="smile" /></button><input value={text} maxLength={120} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} placeholder="Nhắn gì đó…" aria-label="Tin nhắn" /><button className="btn" onClick={send}>Gửi</button></div>}
    </aside>
  );
}
const FEED_LINES = 60;

/** Bảng thống kê trận đang chơi: số lần đá, bị đá, tung 6, quãng đường, quân về đích, cấp độ. */
function StatsPanel({ onClose }: { onClose: () => void }) {
  const match = useGame((s) => s.match)!;
  const turn = useGame((s) => s.turn);
  const pieces = useGame((s) => s.pieces);
  const looks = useLooks();
  const mySeat = useGame((s) => mySeatOf(s));
  const L = getMap(match.mapId).loopLength;
  const rows = match.seats.map((info) => {
    const st = turn?.stats?.[info.seat] ?? { captures: 0, captured: 0, sixes: 0, distance: 0 };
    return { info, ...st, home: pieces.filter((p) => p.seat === info.seat && p.prog >= L).length, level: turn?.levels?.[info.seat] ?? 0, energy: turn?.energy[info.seat] ?? 0, points: turn?.standings?.[info.seat] ?? 0 };
  });
  // bảng xếp hạng hiện tại: hàng sắp theo điểm dẫn đầu, người dẫn đầu rõ ràng có vương miện
  const ranked = rankRows(rows, (r) => r.points);
  const best = (key: 'captures' | 'captured' | 'sixes' | 'distance') => Math.max(...rows.map((r) => r[key]));
  const cols: { key: 'captures' | 'captured' | 'sixes' | 'distance'; label: string }[] = [
    { key: 'captures', label: 'Đá quân' }, { key: 'captured', label: 'Bị đá' }, { key: 'sixes', label: 'Tung 6' }, { key: 'distance', label: 'Quãng đường' },
  ];
  return (
    <Modal title="Thống kê trận" onClose={onClose} wide>
      <div className="stats-table-wrap">
        <table className="stats-table">
          <thead><tr><th scope="col">Hạng</th><th scope="col">Người chơi</th><th scope="col">Điểm</th>{cols.map((c) => <th key={c.key} scope="col">{c.label}</th>)}<th scope="col">Về đích</th><th scope="col">Cấp</th>{match.ruleConfig.teams && <th scope="col">Đội · Điểm</th>}</tr></thead>
          <tbody>
            {ranked.map(({ row: r, rank }) => (
              <tr key={r.info.seat} className={r.info.seat === mySeat ? 'me' : ''}>
                <td className="rank">{turn?.leader === r.info.seat ? <span className="rank-crown" title="Đang dẫn đầu: đá quân của người này được thưởng thêm năng lượng"><Glyph name="crown" /></span> : null}{rank}</td>
                <th scope="row"><SeatBadge seat={r.info.seat} size={18} /> {r.info.name}{r.info.character ? <small> · {CHARACTERS[r.info.character].name}</small> : null}</th>
                <td className={turn?.leader === r.info.seat ? 'top' : ''}>{r.points}</td>
                {cols.map((c) => <td key={c.key} className={r[c.key] > 0 && r[c.key] === best(c.key) ? 'top' : ''}>{r[c.key]}</td>)}
                <td>{r.home}/4</td><td>{r.level}</td>
                {match.ruleConfig.teams && <td><TeamBadge seat={r.info.seat} size={18} /> {r.score ?? 0}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="hint">Hạng theo điểm: +{ENERGY.leader.home} mỗi quân về đích, +{ENERGY.leader.distance} mỗi ô đã đi, +{ENERGY.leader.capture} mỗi quân đã đá, −{ENERGY.leader.captured} mỗi lần bị đá. Hơn người nhì từ {ENERGY.leader.margin} điểm là người dẫn đầu; đá quân của họ được thưởng thêm {ENERGY.gain.leaderCapture} năng lượng.</p>
      <p className="hint">Phím tắt: T mở hoặc đóng bảng này · Esc đóng.</p>
    </Modal>
  );
}

/** Bảng "túi của đối thủ" sau khi dùng Ống Nhòm Gián Điệp hoặc Mắt Tiên Tri. */
function RevealPanel() {
  const reveal = useGame((s) => s.reveal);
  const match = useGame((s) => s.match);
  if (!reveal || !match) return null;
  const name = match.seats.find((s) => s.seat === reveal.target)?.name ?? `Ghế ${reveal.target + 1}`;
  const close = () => useGame.setState({ reveal: null });
  return (
    <Modal title={`Túi của ${name}`} onClose={close}>
      {reveal.items.length ? (
        <ul className="reveal-list">
          {reveal.items.map((id, i) => ITEMS[id] && (
            <li key={`${id}-${i}`}><span className="reveal-art"><ItemIcon item={ITEMS[id]} size="128" /></span><span><b>{ITEMS[id].name}</b><small>{ITEMS[id].description}</small></span></li>
          ))}
        </ul>
      ) : <p className="hint">Túi trống.</p>}
      <button className="btn primary" onClick={close}>Đã xem</button>
    </Modal>
  );
}

export function Match() {
  useEffect(() => { preloadSkillSounds(); }, []);
  const profile = useGame((s) => s.profile);
  const localSeats = useGame((s) => s.localSeats);
  const local = !!localSeats;
  const match = useGame((s) => s.match);
  const room = useGame((s) => s.room);
  const result = useGame((s) => s.result);
  const banner = useGame((s) => s.banner);
  const gateNotice = useGame((s) => s.gateNotice);
  const levelUp = useGame((s) => s.levelUp);
  const badge = useAtlas('ui.level_badge_atlas');
  const levelName = (seat: number) => match?.seats.find((x) => x.seat === seat)?.name ?? '';
  const ui = useGame((s) => s.ui);
  const connected = useGame((s) => s.connected);
  const low = useGame((s) => s.lowQuality);
  const [text, setText] = useState('');
  const [detail, setDetail] = useState<Seat | null>(null);
  const turnSeat = useGame((s) => s.turn?.seat);
  // đổi mức đồ họa giữa trận: dựng lại bàn cờ để có hiệu lực ngay
  const gfx = useSyncExternalStore(onGfxChange, getGfx);
  useEffect(() => { useGame.setState({ lowQuality: false }); }, [gfx]);
  const mySeat = mySeatOf({ profile, match, room, localSeats });
  const looks = useMemo(() => seatLooks(THEME, match?.seats ?? []), [match]);
  const [hud, setHud] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const shopOn = !!match?.items;
  const sandbox = useGame((s) => s.sandbox);
  const [sandboxOpen, setSandboxOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  useEffect(() => {
    if (!sandbox) return;
    const k = (e: KeyboardEvent) => { if (e.code === 'F2') { e.preventDefault(); setSandboxOpen((v) => !v); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [sandbox]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.code === 'KeyT' && !e.ctrlKey && !e.metaKey && !e.altKey && !typing(e)) setStatsOpen((v) => !v); if (e.code === 'KeyB' && !e.ctrlKey && !e.metaKey && !e.altKey && !typing(e)) setShopOpen((v) => !v); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);
  useEffect(() => { void preloadTheme(); void preloadAnnouncer(); void installHudSkin().then(setHud); }, []);
  // tư thế tung chiêu: chỉ tải cho nhân vật có trong trận
  const poses = (match?.seats ?? []).flatMap((s) => (s.character ? [CHARACTERS[s.character].assets.cutinPose] : [])).join(',');
  useEffect(() => { if (poses) void assetsReady().then(() => assets.preload(poses.split(','))); }, [poses]);
  // mở menu khi chơi offline thì trận dừng lại
  useEffect(() => { if (local) pauseLocal(ui.menuOpen); }, [local, ui.menuOpen]);
  if (!match || mySeat === null) return <div className="center">Đang vào trận…</div>;

  const send = async () => { const t = text.trim(); if (!t) return; setText(''); await emit('chat:send', { text: t }); };
  const order = [...match.seats.map((s) => s.seat)].sort((a, b) => ((a - mySeat + 4) % 4) - ((b - mySeat + 4) % 4));
  // người đang cầm máy nằm cạnh nút chính; chơi chung máy thì theo lượt
  const self = (localSeats?.length ?? 0) > 1 && turnSeat !== undefined && localSeats!.includes(turnSeat) ? turnSeat : mySeat;

  return (
    <Looks.Provider value={looks}>
    <div className={`match ${hud ? 'hud' : ''}`}>
      <div className="self"><PlayerCard seat={self} mySeat={mySeat} onOpen={() => setDetail(self)} />
        <button type="button" className={`stats-btn ${statsOpen ? 'on' : ''}`} aria-label="Thống kê trận (T)" aria-pressed={statsOpen} title="Thống kê trận (T)" aria-keyshortcuts="T" onClick={() => setStatsOpen((v) => !v)}><Glyph name="stats" /></button>
        {shopOn && <button type="button" className={`stats-btn shop-btn ${shopOpen ? 'on' : ''}`} aria-label="Cửa hàng (B)" aria-pressed={shopOpen} title="Cửa hàng (B)" aria-keyshortcuts="B" onClick={() => setShopOpen((v) => !v)}><Glyph name="shop" /></button>}
      </div>
      {match.ruleConfig.teams ? (
        <div className="players teamed">
          {([mySeat % 2, 1 - (mySeat % 2)] as const).map((t) => {
            const cards = order.filter((s) => s !== self && s % 2 === t);
            return cards.length ? (
              <TeamGroup key={t} team={t as 0 | 1} mine={t === mySeat % 2}>
                {cards.map((s) => <PlayerCard key={s} seat={s} mySeat={mySeat} onOpen={() => setDetail(s)} />)}
              </TeamGroup>
            ) : null;
          })}
        </div>
      ) : (
        <div className="players">{order.filter((s) => s !== self).map((s) => <PlayerCard key={s} seat={s} mySeat={mySeat} onOpen={() => setDetail(s)} />)}</div>
      )}

      <PieceInfo looks={looks} />
      <MatchFeed looks={looks} text={text} setText={setText} send={send} canChat={!local} />
      <div className="board-area">
        <BoardCanvas key={`${match.matchId}:${gfx}`} mySeat={mySeat} />
        {match.ruleConfig.teams && <Scoreboard />}
        {match.ruleConfig.teams && <PingLayer />}
        {!result && <TurnClock mySeat={mySeat} />}
        {levelUp && <div key={levelUp.id} className="levelup" role="status" aria-label={`${levelName(levelUp.seat)} lên cấp ${levelUp.level}`}><i className="lu-rays" /><i className="lu-ring" />{badge && <span className="lu-badge" style={{ backgroundImage: `url(${badge.url})`, backgroundPosition: `${(levelUp.level - 1) * 100 / 3}% 0`, backgroundSize: '400% 100%' }} />}<b>LÊN CẤP {levelUp.level}</b><small>Trần năng lượng {levelUp.cap}</small>{levelUp.gain?.map((g) => <small key={g} className="lu-gain">Kỹ năng: {g}</small>)}</div>}
        {banner && <div key={banner.id} className={`banner ${banner.kind}`}><span>{banner.text}</span></div>}
        {gateNotice && <div key={gateNotice.id} className="gate-notice" role="status" style={{ borderColor: looks[gateNotice.seat].color }}>
          <svg viewBox="0 0 24 24" aria-hidden="true" style={{ color: looks[gateNotice.seat].color }}><path fill="currentColor" d="M3 3h3v18H3zm15 0h3v18h-3zM6 4l4 3v10l-4 3zm12 0l-4 3v10l4 3z" /></svg>
          <b>CỔNG CHUỒNG ĐÃ MỞ</b><small>Đường về đích đã được khai thông!</small>
        </div>}
        {low && <div className="lowq">Đã giảm chất lượng đồ họa để mượt hơn</div>}
      </div>

      <div className="tools">
        <button className="icon-btn" aria-label="Về góc nhìn mặc định" title="Về góc nhìn mặc định" onClick={() => window.dispatchEvent(new Event('ccn:reset-camera'))}><Icon name="camera" fallback="Góc" /></button>
        <button className={`icon-btn ${ui.fast ? 'on' : ''}`} aria-label="Tua nhanh hoạt ảnh ×2" aria-pressed={ui.fast} title="Tua nhanh hoạt ảnh ×2" onClick={() => useGame.getState().setUi({ fast: !ui.fast })}><Icon name="fast_forward" fallback="x2" /></button>
        {sandbox && <button className={`icon-btn ${sandboxOpen ? 'on' : ''}`} aria-label="Chế độ thử nghiệm (F2)" aria-pressed={sandboxOpen} title="Chế độ thử nghiệm (F2)" aria-keyshortcuts="F2" onClick={() => setSandboxOpen((v) => !v)}><Glyph name="bolt" /></button>}
        <button className={`icon-btn ${guideOpen ? 'on' : ''}`} aria-label="Hướng dẫn (nhân vật, vật phẩm, luật chơi)" aria-pressed={guideOpen} title="Hướng dẫn" onClick={() => setGuideOpen((v) => !v)}><Glyph name="info" /></button>
        <PingBar />
        <SoundButton />
        <button className="icon-btn" aria-label="Menu" title="Menu" onClick={() => useGame.getState().setUi({ menuOpen: true })}><Icon name="menu" fallback="Menu" /></button>
      </div>

      <TurnCard mySeat={mySeat} statsOpen={statsOpen} onStats={() => setStatsOpen((v) => !v)} shopOpen={shopOpen} onShop={shopOn ? () => setShopOpen((v) => !v) : undefined} />
      <CutIn />
      <CinematicOverlay />
      <DraftPicker />
      {!result && <ActionBar />}
      {!local && !connected && <div className="offline">Mất kết nối — đang thử lại… (máy sẽ chơi thay bạn nếu bạn vắng quá lâu)</div>}


      <RevealPanel />
      {sandbox && sandboxOpen && <SandboxPanel onClose={() => setSandboxOpen(false)} />}
      {guideOpen && <Guide onClose={() => setGuideOpen(false)} />}
      {statsOpen && <StatsPanel onClose={() => setStatsOpen(false)} />}
      {shopOpen && shopOn && <ShopPanel onClose={() => setShopOpen(false)} />}
      {ui.menuOpen && (
        <Modal title="Tạm dừng" onClose={() => useGame.getState().setUi({ menuOpen: false })}>
          <AudioPanel />
          <MotionPanel />
          <GfxPanel />
          <CinematicSettings />
          <p>{local ? 'Trận đang tạm dừng và được lưu trên máy này. Thoát rồi vẫn chơi tiếp được.' : 'Rời trận giữa chừng sẽ bị tính thua, quân của bạn bị loại khỏi bàn.'}</p>
          <div className="row">
            <button className="btn" onClick={() => useGame.getState().setUi({ menuOpen: false })}>Tiếp tục chơi</button>
            <button className="btn danger" onClick={() => { if (local) { leaveLocal(); return; } useGame.getState().setUi({ menuOpen: false }); void emit('room:leave'); }}>{local ? 'Thoát, chơi tiếp sau' : 'Rời trận'}</button>
            {local && <button className="btn ghost" onClick={() => { leaveLocal(); clearSaved(); }}>Bỏ trận</button>}
          </div>
        </Modal>
      )}
      {detail !== null && <PlayerDetails seat={detail} onClose={() => setDetail(null)} />}
      {result && <Result mySeat={mySeat} />}
      <Announcer />
      <TeamAnnouncer />
      {!local && room?.status === 'CLOSED' && !result && <div className="hint-pill endhint">Trận đã kết thúc…</div>}
    </div>
    </Looks.Provider>
  );
}


/** Nhóm thẻ người chơi theo đội: viền và huy hiệu màu đội, số quân về đích của đội. */
function TeamGroup({ team, mine, children }: { team: 0 | 1; mine: boolean; children: React.ReactNode }) {
  const names = useTeamNames();
  const n = useTeamFinished()[team];
  const { def } = useTeamLook(team);
  return (
    <section className={`team-group t${team} ${mine ? 'mine' : 'foe'}`} style={{ ['--team' as string]: def.color }} aria-label={`${names[team]}, ${n} trên 8 quân về đích`}>
      <header><TeamEmblem team={team} width={16} /><b>{names[team]}</b><small>{n}/8</small></header>
      <div className="team-cards">{children}</div>
    </section>
  );
}
