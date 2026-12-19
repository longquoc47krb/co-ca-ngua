// Cột phải trong trận (màn ngang): người đang đi là ai và họ làm được gì.
import { CHARACTERS, getMap, SKILLS, STATUSES, type Seat } from '@ccn/engine';
import { useGame } from '../store';
import { Glyph, Portrait, SeatBadge, SkillIcon } from '../ui';

export function TurnCard({ mySeat, statsOpen = false, onStats }: { mySeat: Seat; statsOpen?: boolean; onStats?: () => void }) {
  const turn = useGame((s) => s.turn);
  const match = useGame((s) => s.match)!;
  const hotSeat = useGame((s) => (s.localSeats?.length ?? 0) > 1);
  const pieces = useGame((s) => s.pieces);
  const info = match.seats.find((s) => s.seat === turn?.seat);
  const seat = info?.seat as Seat | undefined;
  const character = info?.character ? CHARACTERS[info.character] : null;
  const skill = character ? SKILLS[character.skill] : null;

  const own = pieces.filter((p) => p.seat === seat);
  const ids = new Set(own.map((p) => p.id));
  const home = own.filter((p) => p.prog >= getMap(match.mapId).loopLength).length;
  const yard = own.filter((p) => p.prog === -1).length;

  // trạng thái đang nằm trên quân của người này, gộp theo tên
  const names = turn ? [
    ...turn.shields.filter((x) => ids.has(x.pieceId)).map(() => 'Khiên'),
    ...turn.sleeping.filter((id) => ids.has(id)).map(() => 'Ngủ'),
    ...turn.statuses.filter((x) => ids.has(x.pieceId)).map((x) => STATUSES[x.status]?.name ?? x.status),
  ] : [];
  const effects = [...new Set(names)].map((n) => { const k = names.filter((x) => x === n).length; return k > 1 ? `${n} ×${k}` : n; });

  const cooldown = seat === undefined ? 0 : turn?.cooldowns[seat] ?? 0;
  const energy = seat === undefined ? 0 : turn?.energy[seat] ?? 0;
  const silenced = turn?.statuses.some((x) => x.status === 'silence' && ids.has(x.pieceId));
  const blocked = !skill ? null
    : silenced ? 'Đang bị câm lặng'
    : cooldown > 0 ? `Hồi chiêu: còn ${cooldown} lượt`
    : energy < skill.activation.energyCost ? `Thiếu năng lượng (${energy}/${skill.activation.energyCost})`
    : null;

  return (
    <div className="turnpanel">
      {onStats && (
        <button type="button" className={`stats-btn in-panel ${statsOpen ? 'on' : ''}`} aria-label="Thống kê trận (T)" aria-pressed={statsOpen} title="Thống kê trận (T)" aria-keyshortcuts="T" onClick={onStats}><Glyph name="stats" /></button>
      )}
      {info && seat !== undefined && (
        <>
          <div className="turn-head">
            {character ? <Portrait id={character.id} size={96} /> : <SeatBadge seat={seat} size={56} />}
            <p className="title-pill" role="status">{seat === mySeat && !hotSeat ? 'Lượt của bạn' : `Lượt của ${info.name}`}</p>
          </div>
          {skill && (
            <section className="turn-skill" aria-label="Kỹ năng của người đang đi">
              <h3><SkillIcon skill={skill} /> {skill.name}</h3>
              <p>{skill.description}</p>
              <small className={blocked ? 'turn-wait' : 'turn-ok'}>{blocked ?? 'Sẵn sàng'}</small>
            </section>
          )}
          <p className="turn-stats">
            Chuồng {yard} · Về đích {home}/4{match.items ? ` · Túi ${turn?.itemCounts[seat] ?? 0}` : ''}
            {effects.length > 0 && <span>Hiệu ứng: {effects.join(', ')}</span>}
          </p>
        </>
      )}
    </div>
  );
}
