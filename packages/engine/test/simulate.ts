// Mô phỏng bot-vs-bot (mục 16): tối thiểu kiểm tra mọi trận kết thúc, không bao giờ kẹt và không có nước đi "ma".
import { apply, chooseMove, createMatch, getMap, makeRng, ruleConfig, type BotLevel, type MatchState, type Seat } from '../src';

const games = Number(process.argv[2] ?? 2000);
const presetName = (process.argv[3] ?? 'chuan-viet') as 'chuan-viet' | 'nhanh';
// số xúc xắc: biến môi trường DICE=2
const dice = process.env.DICE === '2' ? 2 : 1;
// đối đầu: `pnpm sim 2000 chuan-viet hard medium` = một bot khó (đổi ghế luân phiên) gặp ba bot vừa
const challenger = process.argv[4] as BotLevel | undefined;
const field = (process.argv[5] ?? 'easy') as BotLevel;
let challengerWins = 0;

function invariant(s: MatchState) {
  for (const p of s.pieces) {
    if (p.prog < 0) continue;
    if (s.pieces.filter((o) => o.seat === p.seat && o.prog === p.prog).length > (s.config.pairs && p.prog < getMap(s.mapId).loopLength ? 3 : 1)) throw new Error(`quá nhiều quân cùng ô: ${p.id}`);
  }
}

let totalTurns = 0, maxTurns = 0, stuck = 0;
const wins = [0, 0, 0, 0];
for (let g = 0; g < games; g++) {
  const seats: Seat[] = [0, 1, 2, 3];
  let s = createMatch({ seats, config: ruleConfig(presetName, dice), seed: g + 1 });
  const rng = makeRng(g * 7919 + 13);
  const levels = seats.map((seat): BotLevel => (challenger && seat === g % 4 ? challenger : field));
  let guard = 0;
  while (s.status === 'playing' && guard++ < 20000) {
    const seat = s.turn.seat;
    const res = s.turn.phase === 'ROLL'
      ? apply(s, { type: 'roll' })
      : apply(s, s.turn.moves.length ? chooseMove(s, levels[seat], rng) : { type: 'pass' });
    s = res.state;
    invariant(s);
  }
  if (s.status === 'playing') { stuck++; continue; }
  wins[s.ranking[0]]++;
  if (challenger && s.ranking[0] === g % 4) challengerWins++;
  totalTurns += s.turnCount;
  maxTurns = Math.max(maxTurns, s.turnCount);
}
console.log(`preset=${presetName} dice=${dice} games=${games} stuck=${stuck} avgTurns=${(totalTurns / games).toFixed(0)} maxTurns=${maxTurns}`);
console.log('thắng theo ghế:', wins.map((w) => ((w / games) * 100).toFixed(1) + '%').join(' / '));
if (challenger) console.log(`bot ${challenger} thắng ${((challengerWins / games) * 100).toFixed(1)}% khi gặp ba bot ${field} (công bằng = 25%)`);
if (stuck > 0) process.exit(1);
