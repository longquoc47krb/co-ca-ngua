import { useEffect, useMemo, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { CHARACTERS, ENERGY, ITEM_CONFIG, ITEMS, SKILLS, getMap, itemEnergyCost, pieceSources, seatLooks, type Seat } from '@ccn/engine';
import { emit } from '../net';
import { setBoard } from '../playback';
import { pauseLocal, rematchLocal } from '../local';
import { castSkill, chooseTarget, leaveLocal, move, pass, pickDraft, pickFate, playItem, roll, targetOf } from '../session';
import { sfx } from '../sound';
import { activeDie, canAct, dieOf, movableNow, mySeatOf, useGame, type DieChoice, type LogLine } from '../store';
import { preloadTheme, useImage } from '../assets';
import { Looks, useLooks } from '../looks';
import { installHudSkin } from '../hud';
import { THEME, SEAT_CSS } from '../theme';
import { Board3D } from '../three/Board3D';
import { EMOTES, Emote, Glyph, Icon, ItemIcon, Modal, Portrait, SeatBadge, SkillIcon, SoundButton, useNow } from '../ui';
import { Result } from './Result';
import { CinematicOverlay } from '../cinematic/CinematicOverlay';
import { useCinematicSettings, type CinematicMode } from '../cinematic/settings';

const PHRASES = ['Ngựa nhà ai mà chậm thế?', 'Đá nhẹ thôi mà!', 'Cho tôi xin số 6!', 'Hên xui thôi!', 'Tới công chuyện rồi!', 'Chơi hay lắm!', 'Đợi tôi với!', 'Hẹn trận sau nhé!'];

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
const ITEM_KEYS = ['KeyI', 'KeyO', 'KeyP', 'KeyL'];
/** lựa chọn hiện có khi đang dùng kỹ năng/vật phẩm có mục tiêu */
function targetsOf(turn: NonNullable<ReturnType<typeof useGame.getState>['turn']>, targeting: 'skill' | number, first: number | null): number[] {
  const option = targeting === 'skill' ? turn.skill : turn.itemOptions.find((o) => o.slot === targeting);
  return (first === null ? option?.targets : option?.targets2?.[first]) ?? [];
}
/** vật phẩm đang ngắm chọn mặt xúc xắc chứ không chọn quân */
const picksFace = (turn: NonNullable<ReturnType<typeof useGame.getState>['turn']>, targeting: 'skill' | number | null) =>
  typeof targeting === 'number' && ITEMS[turn.items[targeting]]?.target === 'face';
/** các nút lựa chọn (không phải chọn quân): mặt xúc xắc, ±1 của Phong, ô đặt bẫy của Mộc */
function choiceButtons(turn: NonNullable<ReturnType<typeof useGame.getState>['turn']>, targeting: 'skill' | number | null, first: number | null, twoDice: boolean): { value: number; label: string }[] {
  if (targeting === null) return [];
  const def = targeting === 'skill' ? skillOfTurn(turn) : ITEMS[turn.items[targeting]];
  if (!def) return [];
  if (def.target === 'face') return targetsOf(turn, targeting, first).map((f) => ({ value: f, label: String(f) }));
  if (def.target === 'delta') {
    return targetsOf(turn, targeting, first).map((v) => ({ value: v, label: first === null ? (v > 0 ? `+${v}` : `−${-v}`) : twoDice ? `Viên ${v + 1}` : String(v) }));
  }
  if (def.target === 'trap_spot' && first !== null) return targetsOf(turn, targeting, first).map((k) => ({ value: k, label: k === 0 ? 'Tại ô quân' : `Lùi ${k} ô` }));
  if (def.target === 'stride' && first !== null) return targetsOf(turn, targeting, first).map((e) => ({ value: e, label: `Thêm ${e} ô` }));
  if (def.target === 'zone' && first !== null) {
    return targetsOf(turn, targeting, first).map((v) => {
      const off = v - 4; // mã hóa: lệch + tầm đặt (4)
      return { value: v, label: off === 0 ? 'Vùng từ ô quân' : off < 0 ? `Vùng lùi ${-off} ô` : `Vùng tiến ${off} ô` };
    });
  }
  return [];
}
const skillOfTurn = (turn: NonNullable<ReturnType<typeof useGame.getState>['turn']>) => {
  const st = useGame.getState();
  const id = st.match?.seats.find((x) => x.seat === turn.seat)?.character;
  return id ? SKILLS[CHARACTERS[id].skill] : null;
};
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
      winMinStep: match.ruleConfig.winMinStep,
      mySeat,
      looks,
      pieceSources: Object.fromEntries(match.seats.map((s) => [s.seat, pieceSources(THEME, looks[s.seat])])),
      items: match.items,
      onPick: (id) => pickPiece(boardRef.current!, id),
      onQuality: (low) => { useGame.setState({ lowQuality: low }); },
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
    // vùng cấm của Mộc công khai: vẽ như bẫy trên từng ô của vùng
    boardRef.current?.setTraps([...turn.traps, ...(turn.zones ?? []).flatMap((z) => z.tiles.map((tile) => ({ tile, owner: z.owner })))]);
  }, [turn, busy]);

  useEffect(() => {
    const b = boardRef.current; if (!b) return;
    b.setActiveSeat(turn?.seat ?? null);
    const mine = !busy && turn && canAct(useGame.getState(), turn.seat);
    const ids = !mine ? [] : targeting !== null ? (choiceButtons(turn!, targeting, firstTarget, false).length ? [] : targetsOf(turn!, targeting, firstTarget)) : turn!.phase === 'MOVE' ? movableNow(turn!, dieChoice) : [];
    b.setLegal(ids);
    if (targeting !== null || ids.length === 0) b.clearSelection();
  }, [turn, busy, mySeat, targeting, firstTarget]);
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
      const list = st.targeting !== null ? (choiceButtons(t, st.targeting, st.firstTarget, false).length ? [] : targetsOf(t, st.targeting, st.firstTarget)) : t.phase === 'MOVE' ? movableNow(t, st.dieChoice) : [];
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
  return (
    <button type="button" title={character ? `Năng lượng ${energy}/${ENERGY.max}` : undefined} className={`pcard ${active ? 'active' : ''} ${seat === mySeat && !hotSeat ? 'me' : ''}`} style={{ ['--c' as any]: look.color }}
      onClick={onOpen} aria-label={`${info.name}, ${look.name}, ${home}/4 quân về đích${active ? ', đang tới lượt' : ''}. Xem chi tiết`}>
      <span className="ring" style={{ background: `conic-gradient(${look.color} ${frac * 360}deg, var(--cream-2) 0)` }}>
        <span className="ring-in">{character ? <Portrait id={character.id} size={40} /> : <SeatBadge seat={seat} size={32} />}</span>
        {/* có chân dung thì huy hiệu ghế thu nhỏ ở góc, vẫn nhận ra ghế bằng họa tiết */}
        {character && <span className="ring-badge"><SeatBadge seat={seat} size={18} /></span>}
      </span>
      <span className="pinfo">
        <b>{info.name}</b>
        {/* luôn đúng hai dòng để thẻ không đổi chiều cao khi đổi lượt */}
        <span className="sub">
          {away ? <small className="away">{away}</small> : (
            <>
              <span className="dots" aria-hidden>{[0, 1, 2, 3].map((i) => <i key={i} className={i < home ? 'on' : ''} />)}</span>
              {(bag > 0 || cooldown > 0) && <small>{[bag > 0 && `Túi ${bag}`, cooldown > 0 && `Chờ ${cooldown}`].filter(Boolean).join(' · ')}</small>}
            </>
          )}
        </span>
      </span>
      {character && (
        <span className="pbar" role="meter" aria-label="Năng lượng" aria-valuenow={energy} aria-valuemin={0} aria-valuemax={ENERGY.max}>
          <i style={{ width: `${Math.min(100, (energy / ENERGY.max) * 100)}%` }} /><em>{energy}</em>
        </span>
      )}
      {secs !== null && <span className={`secs ${secs <= 5 ? 'low' : ''}`}>{secs}</span>}
      {emotes.map((e) => <span className="bubble" key={e.id}>{e.emoteId < 8 ? <Emote id={e.emoteId} /> : PHRASES[e.emoteId - 8]}</span>)}
    </button>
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

/** Nhãn lượt và chân dung người đang đi (khung bên phải trên màn rộng). */
function TurnBadge({ mySeat }: { mySeat: Seat }) {
  const turn = useGame((s) => s.turn);
  const match = useGame((s) => s.match)!;
  const hotSeat = useGame((s) => (s.localSeats?.length ?? 0) > 1);
  const info = match.seats.find((s) => s.seat === turn?.seat);
  if (!info) return <div className="turnpanel" />;
  return (
    <div className="turnpanel">
      {info.character ? <Portrait id={info.character} size={150} /> : <SeatBadge seat={info.seat as Seat} size={72} />}
      <p className="title-pill" role="status">{info.seat === mySeat && !hotSeat ? 'Lượt của bạn' : `Lượt của ${info.name}`}</p>
    </div>
  );
}

function ActionBar() {
  const [tip, setTip] = useState<{ slot: number; x: number; y: number } | null>(null);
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
  // đang hồi chiêu: kỹ năng chưa dùng được nên `turn.skill` rỗng, vẫn hiện nút mờ kèm số lượt còn lại
  const mySkill = info?.character ? SKILLS[CHARACTERS[info.character].skill] : null;
  const energy = turn?.energy?.[turn.seat] ?? 0;
  const lacking = !!mySkill && energy < mySkill.activation.energyCost && (turn?.cooldowns[turn!.seat] ?? 0) === 0;
  const cooling = mine && !busy && !turn?.skill && mySkill && ((turn?.cooldowns[turn.seat] ?? 0) > 0 || lacking) ? mySkill : null;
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
  const choiceList = turn && mine && !busy ? choiceButtons(turn, targeting, firstTarget, match.ruleConfig.dice === 2) : [];
  const prompt = facing
    ? values.length === 0 && match.ruleConfig.dice === 2 ? `Chọn số cho viên thứ ${firstTarget === null ? 'nhất' : 'hai'}` : 'Chọn số muốn tung'
    : choiceList.length > 0 ? (skill && targeting === 'skill' && skill.target === 'trap_spot' ? 'Chọn ô đặt bẫy' : skill && targeting === 'skill' && skill.target === 'stride' ? 'Chọn số ô tiến thêm' : skill && targeting === 'skill' && skill.target === 'zone' ? 'Chọn vị trí vùng cấm' : 'Chọn cách chỉnh')
    : (targeting === 'skill' ? skill?.target : ITEMS[turn && typeof targeting === 'number' ? turn.items[targeting] : '']?.target) === 'swap'
      ? firstTarget === null ? 'Chạm quân của bạn muốn đổi chỗ' : 'Chạm quân đối thủ muốn đổi chỗ'
      : skill && targeting === 'skill' && skill.target === 'trap_spot' ? 'Chạm quân của bạn để đặt bẫy tại hoặc sau nó'
      : skill && targeting === 'skill' && skill.target === 'delta' ? 'Chọn +1 hoặc −1 cho xúc xắc'
      : skill && targeting === 'skill' && (skill.target === 'stride' || skill.target === 'zone') ? 'Chạm quân của bạn'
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
  useEffect(() => {
    const k = (e: KeyboardEvent) => { const slot = ITEM_KEYS.indexOf(e.code); if (slot >= 0 && !typing(e)) toggleItem(slot); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });
  const targetName = targeting === 'skill' ? skill?.name : targeting !== null ? ITEMS[bag[targeting]]?.name : '';
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.code === 'KeyK' && !typing(e)) toggleSkill(); };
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
          <SkillIcon skill={skill} /> {targeting === 'skill' ? 'Hủy chọn' : skill.name}
        </button>
      )}
      {mine && !busy && mySkill && (
        <div className="energy" title={`Năng lượng ${energy}/${ENERGY.max}. Chỉ tăng khi đá được quân đối thủ (+${ENERGY.gain.capture}).`}>
          <i className="energy-ghost" style={{ width: `${Math.min(100, (energy / ENERGY.max) * 100)}%` }} />
          <span style={{ width: `${Math.min(100, (energy / ENERGY.max) * 100)}%` }} />
          {Array.from({ length: Math.floor(ENERGY.max / (mySkill.activation.energyCost || ENERGY.max)) - 1 }, (_, k) => <u key={k} style={{ left: `${((k + 1) * (mySkill.activation.energyCost || ENERGY.max) / ENERGY.max) * 100}%` }} />)}
          <small><Icon from={THEME.assets.statusIcons} name="energy" fallback="⚡" /> {energy} / {ENERGY.max}</small>
        </div>
      )}
      {cooling && (
        <button className="btn skill cooling" style={lacking ? undefined : ({ ['--cd' as any]: Math.min(1, turn!.cooldowns[turn!.seat] / Math.max(1, cooling.activation.cooldownTurns)) } as React.CSSProperties)} aria-label={`${cooling.name}, hồi chiêu còn ${turn!.cooldowns[turn!.seat]} lượt`} disabled title={`${cooling.description} ${lacking ? `Cần ${cooling.activation.energyCost} năng lượng (đang có ${energy}).` : `Dùng lại sau ${turn!.cooldowns[turn!.seat]} lượt.`}`}>
          <SkillIcon skill={cooling} /> {cooling.name} · {lacking ? `thiếu năng lượng (${energy}/${cooling.activation.energyCost})` : `chờ ${turn!.cooldowns[turn!.seat]} lượt`}
        </button>
      )}
      <div className="bag-grid" role="group" aria-label="Túi vật phẩm">
        {Array.from({ length: ITEM_CONFIG.inventory.maxSlots }, (_, slot) => {
          const item = ITEMS[bag[slot]];
          if (!item) return <div key={slot} className="bag-slot empty" aria-hidden="true"><kbd>{ITEM_KEYS[slot].slice(3)}</kbd></div>;
          const cost = itemEnergyCost(item);
          const lacking = cost > energy;
          return (
            <div key={slot} className="bag-cell" onMouseEnter={(e) => { const r = e.currentTarget.getBoundingClientRect(); setTip({ slot, x: r.left + r.width / 2, y: r.top }); }} onMouseLeave={() => setTip(null)}>
            <button className={`bag-slot ${targeting === slot ? 'on' : ''}`} disabled={!itemOption(slot)} onClick={() => toggleItem(slot)}
              aria-label={`${item.name}${cost ? `, tốn ${cost} năng lượng` : ''}`}>
              <kbd>{ITEM_KEYS[slot].slice(3)}</kbd>
              <ItemIcon item={item} />
              <span className="bag-name">{targeting === slot ? 'Hủy' : item.name}</span>
              {cost > 0 && <em className={lacking ? 'low' : ''}>{cost}</em>}
            </button>
            {tip?.slot === slot && (
              <span className="bag-tip" role="tooltip" style={{ left: Math.min(Math.max(tip.x, 128), window.innerWidth - 128), top: tip.y }}>
                <span className="bag-tip-art"><ItemIcon item={item} size="256" /></span>
                <b>{item.name}</b>
                <small className={`rar r-${item.rarity}`}>{RARITY_LABEL[item.rarity] ?? item.rarity}</small>
                <span className="bag-tip-desc">{item.description}</span>
                <span className="bag-tip-meta">{cost ? `Tốn ${cost} năng lượng${lacking ? ` — đang có ${energy}` : ''}` : 'Miễn phí năng lượng'} · phím {ITEM_KEYS[slot].slice(3)}</span>
              </span>
            )}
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
          {choiceList.length > 0 && (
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
  const bag = useGame((s) => s.turn?.items) ?? NO_ITEMS; // không tạo mảng mới trong selector (vòng lặp vô hạn)
  const [chosen, setChosen] = useState<string | null>(null);
  const now = useNow(250);
  const frameUrl = useImage(THEME.assets.draftCardFrame);
  useEffect(() => setChosen(null), [draft?.id]);
  if (!draft) return null;
  if (!draft.choices.length) return <div className="hint-pill draft-wait">Đang chọn vật phẩm…</div>;
  const full = bag.length >= ITEM_CONFIG.inventory.maxSlots;
  const left = draft.deadline ? Math.max(0, Math.ceil((draft.deadline - now) / 1000)) : null;
  const pick = (id: string) => (full ? setChosen(id) : void pickDraft(draft.id, id));
  return (
    <Modal title={`Chọn 1 vật phẩm${left !== null ? ` · ${left}s` : ''}`} className="draft-modal" wide>
      <div className="draft-cards">
        {draft.choices.map((id) => {
          const it = ITEMS[id];
          return (
            <button key={id} className={`draft-card r-${it.rarity} ${chosen === id ? 'on' : ''}`} style={frameUrl ? { backgroundImage: `url(${frameUrl})` } : undefined} onClick={() => pick(id)}>
              <span className="draft-icon"><ItemIcon item={it} /></span>
              <b>{it.name}</b>
              <small className="rarity"><Icon from={THEME.assets.rarityAtlas} name={it.rarity} fallback="◆" /> {RARITY_LABEL[it.rarity]}</small>
              <span>{it.description}</span>
            </button>
          );
        })}
      </div>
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
  useEffect(() => { if (cutin) (cutin.kind === 'skill' ? sfx.cutin : sfx.cutinItem)(); }, [cutin?.id]);
  if (!cutin || !match) return null;
  const owner = match.seats.find((s) => s.seat === cutin.seat);
  const skill = cutin.kind === 'skill' ? SKILLS[cutin.defId!] : null;
  const item = cutin.kind === 'item' && cutin.defId ? ITEMS[cutin.defId] : null;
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
        : <span className="cutin-icon">{item ? <ItemIcon item={item} /> : <SeatBadge seat={cutin.seat as Seat} size={56} />}</span>}
      <span>
        <b>{skill?.name ?? item?.name ?? 'Vật phẩm bí mật'}</b>
        <span>{owner?.name}</span>
        {cutin.text && <span className="cutin-text">{cutin.text}</span>}
      </span>
    </div>
  );
}

/** 3 dòng thường gần nhất + 2 dòng kỹ năng/vật phẩm gần nhất (giữ lâu hơn), theo thứ tự thời gian. */
function visibleLog(log: LogLine[]) {
  const all = log.map((l, i) => ({ ...l, i }));
  const keep = new Set([...all.filter((l) => l.kind === 'normal').slice(-3), ...all.filter((l) => l.kind !== 'normal').slice(-2)].map((l) => l.i));
  return all.filter((l) => keep.has(l.i));
}

export function Match() {
  const profile = useGame((s) => s.profile);
  const localSeats = useGame((s) => s.localSeats);
  const local = !!localSeats;
  const match = useGame((s) => s.match);
  const room = useGame((s) => s.room);
  const result = useGame((s) => s.result);
  const banner = useGame((s) => s.banner);
  const log = useGame((s) => s.log);
  const chat = useGame((s) => s.chat);
  const ui = useGame((s) => s.ui);
  const connected = useGame((s) => s.connected);
  const low = useGame((s) => s.lowQuality);
  const [text, setText] = useState('');
  const [detail, setDetail] = useState<Seat | null>(null);
  const turnSeat = useGame((s) => s.turn?.seat);
  const mySeat = mySeatOf({ profile, match, room, localSeats });
  const looks = useMemo(() => seatLooks(THEME, match?.seats ?? []), [match]);
  const [hud, setHud] = useState(false);
  useEffect(() => { void preloadTheme(); void installHudSkin().then(setHud); }, []);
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
      <div className="self"><PlayerCard seat={self} mySeat={mySeat} onOpen={() => setDetail(self)} /></div>
      <div className="players">{order.filter((s) => s !== self).map((s) => <PlayerCard key={s} seat={s} mySeat={mySeat} onOpen={() => setDetail(s)} />)}</div>

      <div className="log" aria-live="polite">{visibleLog(log).map((l) => <div key={l.i} className={`log-${l.kind}`} style={l.seat !== undefined ? { '--c': SEAT_CSS[l.seat] } as React.CSSProperties : undefined}>{l.kind === 'skill' ? '✦ ' : l.kind === 'item' ? '◆ ' : ''}{l.text}</div>)}</div>
      <div className="board-area">
        <BoardCanvas key={match.matchId} mySeat={mySeat} />
        {banner && <div key={banner.id} className={`banner ${banner.kind}`}>{banner.text}</div>}
        {low && <div className="lowq">Đã giảm chất lượng đồ họa để mượt hơn</div>}
      </div>

      <div className="tools">
        <button className="icon-btn" aria-label="Về góc nhìn mặc định" title="Về góc nhìn mặc định" onClick={() => window.dispatchEvent(new Event('ccn:reset-camera'))}><Icon name="camera" fallback="Góc" /></button>
        <button className={`icon-btn ${ui.fast ? 'on' : ''}`} aria-label="Tua nhanh hoạt ảnh ×2" aria-pressed={ui.fast} title="Tua nhanh hoạt ảnh ×2" onClick={() => useGame.getState().setUi({ fast: !ui.fast })}><Icon name="fast_forward" fallback="x2" /></button>
        <SoundButton />
        {!local && <button className={`icon-btn ${ui.chatOpen ? 'on' : ''}`} aria-label="Trò chuyện & biểu cảm" aria-pressed={ui.chatOpen} title="Trò chuyện & biểu cảm" onClick={() => useGame.getState().setUi({ chatOpen: !ui.chatOpen })}><Icon name="chat" fallback="Chat" /></button>}
        <button className="icon-btn" aria-label="Menu" title="Menu" onClick={() => useGame.getState().setUi({ menuOpen: true })}><Icon name="menu" fallback="Menu" /></button>
      </div>

      <TurnBadge mySeat={mySeat} />
      <CutIn />
      <CinematicOverlay />
      <DraftPicker />
      {!result && <ActionBar />}
      {!local && !connected && <div className="offline">Mất kết nối — đang thử lại… (máy sẽ chơi thay bạn nếu bạn vắng quá lâu)</div>}

      {ui.chatOpen && (
        <aside className="chatdrawer">
          <div className="emotes">{EMOTES.map(([frame, label], i) => <button key={frame} title={label} onClick={() => emit('emote:send', { emoteId: i })}><Emote id={i} /></button>)}</div>
          <div className="phrases">{PHRASES.map((p, i) => <button key={i} onClick={() => emit('emote:send', { emoteId: 8 + i })}>{p}</button>)}</div>
          <div className="chatlog">{chat.map((m, i) => <div key={i}><b style={{ color: m.seat !== null ? looks[m.seat].color : undefined }}>{m.name}:</b> {m.text}</div>)}</div>
          <div className="row"><input value={text} maxLength={120} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} placeholder="Nhắn gì đó…" /><button className="btn" onClick={send}>Gửi</button></div>
        </aside>
      )}

      {ui.menuOpen && (
        <Modal title="Tạm dừng" onClose={() => useGame.getState().setUi({ menuOpen: false })}>
          <CinematicSettings />
          <p>{local ? 'Trận đang tạm dừng. Thoát sẽ mất trận này (trận offline không được lưu).' : 'Rời trận giữa chừng sẽ bị tính thua, quân của bạn bị loại khỏi bàn.'}</p>
          <div className="row">
            <button className="btn" onClick={() => useGame.getState().setUi({ menuOpen: false })}>Tiếp tục chơi</button>
            <button className="btn danger" onClick={() => { if (local) { leaveLocal(); return; } useGame.getState().setUi({ menuOpen: false }); void emit('room:leave'); }}>Rời trận</button>
          </div>
        </Modal>
      )}
      {detail !== null && <PlayerDetails seat={detail} onClose={() => setDetail(null)} />}
      {result && <Result mySeat={mySeat} />}
      {!local && room?.status === 'CLOSED' && !result && <div className="hint-pill endhint">Trận đã kết thúc…</div>}
    </div>
    </Looks.Provider>
  );
}

const MODES: [CinematicMode, string, string][] = [['full', 'Đầy đủ', 'Cảnh tuyệt chiêu khoảng 1,65 giây'], ['quick', 'Rút gọn', 'Khoảng 0,7 giây']];
/** Cài đặt cut-in kỹ năng: chỉ ảnh hưởng máy của bạn, không đổi tốc độ hay kết quả của người khác. */
function CinematicSettings() {
  const { mode, skillSfx, skillVolume, set } = useCinematicSettings();
  return (
    <fieldset className="cin-settings">
      <legend>Cảnh tuyệt chiêu</legend>
      <div className="row" role="radiogroup" aria-label="Chế độ cảnh tuyệt chiêu">
        {MODES.map(([id, name, hint]) => (
          <button key={id} type="button" role="radio" aria-checked={mode === id} title={hint} className={`btn ${mode === id ? 'primary' : 'ghost'}`} onClick={() => set({ mode: id })}>{name}</button>
        ))}
      </div>
      <label className="row"><input type="checkbox" checked={skillSfx} onChange={(e) => set({ skillSfx: e.target.checked })} /> Âm thanh tuyệt chiêu</label>
      <label className="row">Âm lượng <input type="range" min={0} max={1} step={0.1} value={skillVolume} disabled={!skillSfx} onChange={(e) => set({ skillVolume: Number(e.target.value) })} aria-label="Âm lượng tuyệt chiêu" /></label>
    </fieldset>
  );
}
