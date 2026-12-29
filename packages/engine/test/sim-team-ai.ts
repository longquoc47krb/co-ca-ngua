// So sánh AI đội: đội A (ghế 0,2) dùng AI đội, đội B (ghế 1,3) dùng AI cũ; đổi bên để loại lợi thế vị trí.
// npx tsx test/sim-team-ai.ts [số trận mỗi chiều] [easy|medium]
import { apply, chooseAction, createMatch, makeRng, ruleConfig, setTeamAware, tileIndex, getMap, type BotLevel, type MatchState, type Seat } from '../src';

const N = Number(process.argv[2] ?? 100);
const level = (process.argv[3] ?? 'medium') as BotLevel;
const map = getMap('san-dinh');
const L = map.loopLength;
const cnt = { aware: [0, 0], old: [0, 0] };
/** Quân của người đi bị chính đồng đội chặn ô hạ cánh trong lần tung này. */
function mateBlockedMoves(s: MatchState): number {
  const seat = s.turn.seat as Seat;
  const d = s.turn.dice?.reduce((a, b) => a + b, 0) ?? 0;
  let n = 0;
  for (const p of s.pieces) {
    if (p.seat !== seat || p.prog < 0 || p.prog + d >= L) continue;
    const t = tileIndex(map, seat, p.prog + d);
    if (map.tiles[t].type === 'safe') continue;
    if (s.pieces.some((q) => q.seat !== seat && q.seat % 2 === seat % 2 && q.prog >= 0 && q.prog < L && tileIndex(map, q.seat, q.prog) === t)) n++;
  }
  return n;
}
for (const dice of [1, 2] as const) {
  let awareWins = 0, total = 0;
  for (const aware of [[0, 2], [1, 3]] as Seat[][]) {
    setTeamAware(aware);
    for (let seed = 1; seed <= N; seed++) {
      let s = createMatch({ seats: [0, 1, 2, 3], config: { ...ruleConfig('chuan-viet', dice), teams: true }, seed });
      const rng = makeRng(seed * 104729);
      for (let n = 0; n < 30_000 && s.status === 'playing'; n++) {
        if (s.turn.phase === 'MOVE') { const c = cnt[aware.includes(s.turn.seat as Seat) ? 'aware' : 'old']; c[1]++; if (mateBlockedMoves(s) > 0) c[0]++; }
        s = apply(s, chooseAction(s, level, rng)).state;
      }
      if (s.status !== 'finished') continue;
      total++;
      if (s.winnerTeam === aware[0] % 2) awareWins++;
    }
  }
  const pc = (c: number[]) => (100 * c[0] / c[1]).toFixed(2) + '%';
  console.log(`${dice} xúc xắc: AI đội thắng ${awareWins}/${total} = ${(100 * awareWins / total).toFixed(1)}% (±${(98 / Math.sqrt(total)).toFixed(1)}) · lượt đi bị đồng đội chặn ô: AI đội ${pc(cnt.aware)} so với AI cũ ${pc(cnt.old)}`);
  cnt.aware = [0, 0]; cnt.old = [0, 0];
}
setTeamAware(null);
