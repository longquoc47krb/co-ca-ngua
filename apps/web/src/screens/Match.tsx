import { useEffect, useMemo, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { CHARACTERS, ITEMS, SKILLS, getMap, pieceSources, seatLooks, type Seat } from '@ccn/engine';
import { emit } from '../net';
import { setBoard } from '../playback';
import { pauseLocal, rematchLocal } from '../local';
import { castSkill, chooseTarget, leaveLocal, move, pass, playItem, roll, targetOf } from '../session';
import { setSoundEnabled, sfx } from '../sound';
import { activeDie, canAct, dieOf, movableNow, mySeatOf, useGame, type DieChoice } from '../store';
import { preloadTheme } from '../assets';
import { Looks, useLooks } from '../looks';
import { THEME } from '../theme';
import { Board3D } from '../three/Board3D';
import { EMOTES, Emote, Icon, Modal, Portrait, SeatBadge, useNow } from '../ui';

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
    const st = useGame.getState();
    b.setPieces(st.pieces, activeSeats);
    return () => { window.removeEventListener('ccn:reset-camera', reset); setBoard(null); b.dispose(); boardRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [match.matchId]);

  useEffect(() => { boardRef.current?.setPieces(useGame.getState().pieces, activeSeats); }, [snap, activeSeats]);
  useEffect(() => { boardRef.current?.setShields(turn?.shields.map((x) => x.pieceId) ?? []); }, [turn, snap]);
  useEffect(() => { boardRef.current?.setSleeping(turn?.sleeping ?? []); }, [turn, snap]);
  useEffect(() => {
    boardRef.current?.setReversing(turn?.reverse ? useGame.getState().pieces.filter((p) => p.seat === turn.seat && p.prog >= 0).map((p) => p.id) : []);
  }, [turn, snap]);
  // hộp và bẫy đổi sau khi hoạt ảnh chạy xong, để hộp không biến mất trước khi quân tới
  useEffect(() => {
    if (busy || !turn) return;
    boardRef.current?.setBoxes(turn.boxes);
    boardRef.current?.setTraps(turn.traps);
  }, [turn, busy]);

  useEffect(() => {
    const b = boardRef.current; if (!b) return;
    b.setActiveSeat(turn?.seat ?? null);
    const mine = !busy && turn && canAct(useGame.getState(), turn.seat);
    const ids = !mine ? [] : targeting !== null ? (picksFace(turn!, targeting) ? [] : targetsOf(turn!, targeting, firstTarget)) : turn!.phase === 'MOVE' ? movableNow(turn!, dieChoice) : [];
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
      const list = st.targeting !== null ? (picksFace(t, st.targeting) ? [] : targetsOf(t, st.targeting, st.firstTarget)) : t.phase === 'MOVE' ? movableNow(t, st.dieChoice) : [];
      const id = list[Number(e.key) - 1];
      if (id !== undefined && boardRef.current) pickPiece(boardRef.current, id);
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);

  return <canvas ref={ref} className="board-canvas" aria-label="Bàn cờ 3D" />;
}

function PlayerCard({ seat, mySeat }: { seat: Seat; mySeat: Seat }) {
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
  const skill = character ? SKILLS[character.skill] : null;
  const cooldown = turn?.cooldowns[seat] ?? 0;
  const home = pieces.filter((p) => p.seat === seat && p.prog >= getMap(match.mapId).loopLength).length;
  const yard = pieces.filter((p) => p.seat === seat && p.prog === -1).length;
  const total = match.ruleConfig.turnSeconds * 1000;
  const frac = active && turn?.deadline && !busy ? Math.max(0, Math.min(1, (turn.deadline - now) / total)) : 0;
  const secs = active && turn?.deadline && !busy ? Math.max(0, Math.ceil((turn.deadline - now) / 1000)) : null;
  const status = conn ?? info.status;
  return (
    <div className={`pcard ${active ? 'active' : ''} ${seat === mySeat && !hotSeat ? 'me' : ''}`} style={{ ['--c' as any]: look.color }}>
      <div className="ring" style={{ background: `conic-gradient(${look.color} ${frac * 360}deg, rgba(255,255,255,.12) 0)` }}><div className="ring-in">{character ? <Portrait id={character.id} size={34} /> : <SeatBadge seat={seat} size={26} />}</div>
        {/* có chân dung thì huy hiệu ghế thu nhỏ ở góc, vẫn nhận ra ghế bằng họa tiết */}
        {character && <span className="ring-badge"><SeatBadge seat={seat} size={18} /></span>}
      </div>
      <div className="pinfo">
        <b>{info.name}{seat === mySeat && !hotSeat ? ' (bạn)' : ''}</b>
        {character && <span className="muted" title={skill!.description}>{character.name} · {skill!.name}{cooldown ? ` (chờ ${cooldown})` : ''}</span>}
        {match.items && !!turn?.itemCounts[seat] && <span className="muted">Túi: {turn.itemCounts[seat]} vật phẩm</span>}
        <span className="muted">{info.kind === 'bot' ? 'Máy' : status === 'offline' ? 'Mất kết nối' : status === 'bot' ? 'Máy giữ chỗ' : look.name} · chuồng {yard} · đích {home}/4</span>
      </div>
      {secs !== null && <span className={`secs ${secs <= 5 ? 'low' : ''}`}>{secs}</span>}
      {emotes.map((e) => <div className="bubble" key={e.id}>{e.emoteId < 8 ? <Emote id={e.emoteId} /> : PHRASES[e.emoteId - 8]}</div>)}
    </div>
  );
}

function ActionBar() {
  const turn = useGame((s) => s.turn);
  const busy = useGame((s) => s.busy);
  const dice = useGame((s) => s.diceValue);
  const dieChoice = useGame((s) => s.dieChoice);
  const match = useGame((s) => s.match)!;
  const mine = useGame((s) => !!turn && canAct(s, turn.seat));
  const hotSeat = useGame((s) => (s.localSeats?.length ?? 0) > 1);
  const canRoll = mine && !busy && turn?.phase === 'ROLL';
  const info = match.seats.find((s) => s.seat === turn?.seat);
  const name = info?.name ?? '';
  const targeting = useGame((s) => s.targeting);
  const skill = mine && !busy && turn?.skill && info?.character ? SKILLS[CHARACTERS[info.character].skill] : null;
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
  const facing = !!turn && picksFace(turn, targeting);
  const faces = facing && mine && !busy ? targetsOf(turn!, targeting!, firstTarget) : [];
  const prompt = facing
    ? values.length === 0 && match.ruleConfig.dice === 2 ? `Chọn số cho viên thứ ${firstTarget === null ? 'nhất' : 'hai'}` : 'Chọn số muốn tung'
    : (targeting === 'skill' ? skill?.target : ITEMS[turn && typeof targeting === 'number' ? turn.items[targeting] : '']?.target) === 'swap'
      ? firstTarget === null ? 'Chạm quân của bạn muốn đổi chỗ' : 'Chạm quân đối thủ muốn đổi chỗ'
      : null;
  const toggleSkill = () => {
    if (!skill) return;
    sfx.click();
    if (turn!.skill!.targets) useGame.setState({ targeting: targeting === 'skill' ? null : 'skill', firstTarget: null });
    else void castSkill();
  };
  // túi của người đang cầm máy; ẩn khi hot-seat không phải lượt người trên máy
  const bag = turn && (mine || !hotSeat) ? turn.items : [];
  const itemOption = (slot: number) => (mine && !busy ? turn!.itemOptions.find((o) => o.slot === slot) : undefined);
  const toggleItem = (slot: number) => {
    const option = itemOption(slot);
    if (!option) return;
    sfx.click();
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
        <button className={`btn skill ${targeting === 'skill' ? 'on' : ''}`} title={`${skill.description} (phím K)`} onClick={toggleSkill}>
          <Icon from={THEME.assets.skillIcons} name={skill.presentation.icon} fallback={skill.presentation.fallback} /> {targeting === 'skill' ? 'Hủy chọn' : skill.name}
        </button>
      )}
      {bag.map((id, slot) => {
        const item = ITEMS[id];
        return item && (
          <button key={slot} className={`btn item ${targeting === slot ? 'on' : ''}`} disabled={!itemOption(slot)} title={`${item.description} (phím ${ITEM_KEYS[slot].slice(3)})`} onClick={() => toggleItem(slot)}>
            <Icon from={THEME.assets.itemIcons} name={item.presentation.icon} fallback={item.presentation.fallback} /> {targeting === slot ? 'Hủy chọn' : item.name}
          </button>
        );
      })}
      {targeting === null && choices.length > 0 && !stuck && (
        <div className="dice-choice" role="group" aria-label="Chọn số để đi">
          {choices.map(({ die, label }) => (
            <button key={die} className={`btn die ${activeDie(turn!, dieChoice) === die ? 'on' : ''}`} disabled={!turn!.moves.some((m) => dieOf(m) === die)}
              aria-pressed={activeDie(turn!, dieChoice) === die} onClick={() => { sfx.click(); useGame.setState({ dieChoice: die }); }}>{label}</button>
          ))}
        </div>
      )}
      {targeting !== null ? (
        <>
          {faces.length > 0 && (
            <div className="dice-choice" role="group" aria-label="Chọn mặt xúc xắc">
              {faces.map((f) => <button key={f} className="btn die" onClick={() => { sfx.click(); chooseTarget(f); }}>{f}</button>)}
            </div>
          )}
          <div className="hint-pill">{prompt ?? `Chạm quân đang nhấp nhô để dùng ${targetName}`}</div>
        </>
      ) : stuck ? (
        <button className="btn" onClick={() => pass()}>Không có nước đi — bỏ lượt</button>
      ) : canRoll ? (
        <button className="btn primary huge pulse" onClick={() => roll()}><Icon name="dice" fallback="" /> {hotSeat ? `${name}: ` : ''}Tung xúc xắc</button>
      ) : mine && !busy && turn?.phase === 'MOVE' ? (
        <div className="hint-pill">{hotSeat ? `${name}: ` : ''}Chạm quân đang nhấp nhô để xem đích, chạm lần nữa để đi{turn.reverse ? ' · đi lùi' : ''}{values.length === 1 ? ` (${values[0]} ô)` : ''}</div>
      ) : (
        <div className="hint-pill">{busy ? 'Đang diễn…' : turn ? `Đến lượt ${name}` : 'Đang chờ…'}{dice && !busy ? ` · vừa tung ${dice.join(' + ')}` : ''}</div>
      )}
    </div>
  );
}

function Result({ mySeat }: { mySeat: Seat }) {
  const looks = useLooks();
  const result = useGame((s) => s.result)!;
  const match = useGame((s) => s.match)!;
  const now = useNow(500);
  const [voted, setVoted] = useState(false);
  const local = useGame((s) => !!s.localSeats);
  const hotSeat = useGame((s) => (s.localSeats?.length ?? 0) > 1);
  const nameOf = (seat: number) => match.seats.find((s) => s.seat === seat)?.name ?? looks[seat].name;
  const myRank = result.ranking.indexOf(mySeat) + 1;
  useEffect(() => { if (myRank === 1 || hotSeat) sfx.win(); }, [myRank, hotSeat]);
  const secs = Math.max(0, Math.ceil((result.closesAt - now) / 1000));
  const reasons: Record<string, string> = { 'all-done': 'Mọi người đã về đích', 'first-winner': 'Có người thắng', time: 'Hết giờ', 'last-standing': 'Những người khác đã rời trận' };
  return (
    <Modal title={hotSeat ? `${nameOf(result.ranking[0])} thắng!` : myRank === 1 ? 'Bạn thắng!' : `Bạn về hạng ${myRank}`}>
      <p className="muted"><Icon name="trophy" fallback="" /> {reasons[result.reason] ?? ''}</p>
      <ol className="ranking">
        {result.ranking.map((seat, i) => {
          const sc = result.scores.find((x) => x.seat === seat);
          return (
            <li key={seat} className={seat === mySeat && !hotSeat ? 'me' : ''}>
              <span className="rk">{i + 1}</span><SeatBadge seat={seat} /> <b>{nameOf(seat)}</b>
              <span className="muted">đá {sc?.captures ?? 0} · bị đá {sc?.captured ?? 0} · {sc?.sixes ?? 0} lần 6</span>
            </li>
          );
        })}
      </ol>
      {!local && <p className="muted small">Seed trận (đối chiếu xúc xắc): <span style={{ wordBreak: 'break-all' }}>{result.seed}</span></p>}
      <div className="row">
        {local ? (
          <>
            <button className="btn primary" onClick={rematchLocal}>Đấu lại</button>
            <button className="btn" onClick={leaveLocal}>Thoát</button>
          </>
        ) : (
          <>
            <button className="btn primary" disabled={voted} onClick={() => { setVoted(true); void emit('room:rematch'); }}>{voted ? 'Đang chờ người khác…' : `Đấu lại (${secs}s)`}</button>
            <button className="btn" onClick={() => emit('room:leave')}>Về sảnh</button>
          </>
        )}
      </div>
    </Modal>
  );
}

/** Băng giới thiệu kỹ năng / vật phẩm lướt ngang màn hình. */
function CutIn() {
  const cutin = useGame((s) => s.cutin);
  const match = useGame((s) => s.match);
  const looks = useLooks();
  if (!cutin || !match) return null;
  const owner = match.seats.find((s) => s.seat === cutin.seat);
  const skill = cutin.kind === 'skill' ? SKILLS[cutin.defId!] : null;
  const item = cutin.kind === 'item' && cutin.defId ? ITEMS[cutin.defId] : null;
  return (
    <div key={cutin.id} className="cutin" role="status" style={{ ['--c' as any]: looks[cutin.seat].color }}>
      {skill && owner?.character
        ? <Portrait id={owner.character} size={96} />
        : <span className="cutin-icon">{item ? <Icon from={THEME.assets.itemIcons} name={item.presentation.icon} fallback={item.presentation.fallback} /> : <SeatBadge seat={cutin.seat as Seat} size={56} />}</span>}
      <span>
        <b>{skill?.name ?? item?.name ?? 'Vật phẩm bí mật'}</b>
        <span>{owner?.name}</span>
      </span>
    </div>
  );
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
  const mySeat = mySeatOf({ profile, match, room, localSeats });
  const looks = useMemo(() => seatLooks(THEME, match?.seats ?? []), [match]);
  useEffect(() => setSoundEnabled(ui.sound), [ui.sound]);
  useEffect(() => { void preloadTheme(); }, []);
  // mở menu khi chơi offline thì trận dừng lại
  useEffect(() => { if (local) pauseLocal(ui.menuOpen); }, [local, ui.menuOpen]);
  if (!match || mySeat === null) return <div className="center">Đang vào trận…</div>;

  const send = async () => { const t = text.trim(); if (!t) return; setText(''); await emit('chat:send', { text: t }); };
  const order = [...match.seats.map((s) => s.seat)].sort((a, b) => ((a - mySeat + 4) % 4) - ((b - mySeat + 4) % 4));

  return (
    <Looks.Provider value={looks}>
    <div className="match">
      <BoardCanvas key={match.matchId} mySeat={mySeat} />
      <div className="players">{order.map((s) => <PlayerCard key={s} seat={s} mySeat={mySeat} />)}</div>

      <div className="tools">
        <button className="icon" title="Về góc nhìn mặc định" onClick={() => window.dispatchEvent(new Event('ccn:reset-camera'))}><Icon name="camera" fallback="Góc" /></button>
        <button className={`icon ${ui.fast ? 'on' : ''}`} title="Tua nhanh hoạt ảnh ×2" onClick={() => useGame.getState().setUi({ fast: !ui.fast })}><Icon name="fast_forward" fallback="x2" /></button>
        <button className="icon" title={ui.sound ? 'Tắt âm thanh' : 'Bật âm thanh'} onClick={() => useGame.getState().setUi({ sound: !ui.sound })}><Icon key={String(ui.sound)} name={ui.sound ? 'sound_on' : 'sound_off'} fallback={ui.sound ? 'Âm' : 'Tắt'} /></button>
        {!local && <button className={`icon ${ui.chatOpen ? 'on' : ''}`} title="Trò chuyện & biểu cảm" onClick={() => useGame.getState().setUi({ chatOpen: !ui.chatOpen })}><Icon name="chat" fallback="Chat" /></button>}
        <button className="icon" title="Menu" onClick={() => useGame.getState().setUi({ menuOpen: true })}><Icon name="menu" fallback="Menu" /></button>
      </div>

      <div className="log" aria-live="polite">{log.slice(-5).map((l, i) => <div key={i}>{l}</div>)}</div>
      <CutIn />
      {banner && <div key={banner.id} className={`banner ${banner.kind}`}>{banner.text}</div>}
      {!result && <ActionBar />}
      {!local && !connected && <div className="offline">Mất kết nối — đang thử lại… (máy sẽ chơi thay bạn nếu bạn vắng quá lâu)</div>}
      {low && <div className="lowq">Đã giảm chất lượng đồ họa để mượt hơn</div>}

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
          <p>{local ? 'Trận đang tạm dừng. Thoát sẽ mất trận này (trận offline không được lưu).' : 'Rời trận giữa chừng sẽ bị tính thua, quân của bạn bị loại khỏi bàn.'}</p>
          <div className="row">
            <button className="btn" onClick={() => useGame.getState().setUi({ menuOpen: false })}>Tiếp tục chơi</button>
            <button className="btn danger" onClick={() => { if (local) { leaveLocal(); return; } useGame.getState().setUi({ menuOpen: false }); void emit('room:leave'); }}>Rời trận</button>
          </div>
        </Modal>
      )}
      {result && <Result mySeat={mySeat} />}
      {!local && room?.status === 'CLOSED' && !result && <div className="hint-pill endhint">Trận đã kết thúc…</div>}
    </div>
    </Looks.Provider>
  );
}
