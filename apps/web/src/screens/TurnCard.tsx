// Cột phải trong trận (màn ngang): người đang đi là ai và họ làm được gì.
import type { CSSProperties } from 'react';
import { CHARACTERS, getMap, SKILLS, skillAtLevel, STATUSES, type Seat } from '@ccn/engine';
import { useGame } from '../store';
import { Glyph, Portrait, SeatBadge, SkillIcon } from '../ui';

export function TurnCard({ mySeat, statsOpen = false, onStats, shopOpen = false, onShop }: { mySeat: Seat; statsOpen?: boolean; onStats?: () => void; shopOpen?: boolean; onShop?: () => void }) {
  const turn = useGame((s) => s.turn);
  const match = useGame((s) => s.match)!;
  const hotSeat = useGame((s) => (s.localSeats?.length ?? 0) > 1);
  const pieces = useGame((s) => s.pieces);
  const info = match.seats.find((s) => s.seat === turn?.seat);
  const seat = info?.seat as Seat | undefined;
  const character = info?.character ? CHARACTERS[info.character] : null;
  const skill = character ? skillAtLevel(SKILLS[character.skill], turn?.levels?.[seat as number] ?? 0) : null;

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

  // lý do do engine đưa ra, để bảng không ghi 'Sẵn sàng' khi nút kỹ năng đang khóa
  const why = skill && !turn?.skill ? turn?.skillWhy : null;
  const blocked = why ? why[0].toUpperCase() + why.slice(1) : null;

  return (
    <div className="turnpanel">
      {onStats && (
        <button type="button" className={`stats-btn in-panel ${statsOpen ? 'on' : ''}`} aria-label="Thống kê trận (T)" aria-pressed={statsOpen} title="Thống kê trận (T)" aria-keyshortcuts="T" onClick={onStats}><Glyph name="stats" /></button>
      )}
      {onShop && (
        <button type="button" className={`stats-btn shop-btn in-panel ${shopOpen ? 'on' : ''}`} aria-label="Cửa hàng (B)" aria-pressed={shopOpen} title="Cửa hàng (B)" aria-keyshortcuts="B" onClick={onShop}><Glyph name="shop" /></button>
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
              {blocked && (seat === mySeat || hotSeat) ? (
                // nút thu nhỏ của kỹ năng đang khóa: thay nút to ở khung hành động khi cột này hiện
                <button type="button" className="skill-lock" disabled aria-label={`${skill.name}, ${why}`} style={{ ['--cd' as any]: Math.min(1, (turn?.cooldowns[seat!] ?? 0) / Math.max(1, skill.activation.cooldownTurns)) } as CSSProperties}>{blocked}</button>
              ) : <small className={blocked ? 'turn-wait' : 'turn-ok'}>{blocked ?? 'Sẵn sàng'}</small>}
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
