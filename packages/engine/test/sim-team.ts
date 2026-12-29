// Mô phỏng 2v2 (Phase 2): npx tsx test/sim-team.ts [số trận] — không chạy trong vitest.
import { apply, chooseAction, createMatch, makeRng, ruleConfig, type BotLevel, type MatchState } from '../src';

const N = Number(process.argv[2] ?? 300);
const level = (process.argv[3] ?? 'medium') as BotLevel;
for (const [preset, dice] of [['chuan-viet', 1], ['chuan-viet', 2]] as const) {
  const wins = [0, 0];
  let actions = 0, rounds = 0, firstFinisherTeamWon = 0, withFirst = 0, longest = 0, timeouts = 0, idleTurns = 0, turns = 0;
  for (let seed = 1; seed <= N; seed++) {
    let s: MatchState = createMatch({ seats: [0, 1, 2, 3], config: { ...ruleConfig(preset, dice), teams: true }, seed });
    const rng = makeRng(seed * 7919);
    let first: number | null = null, n = 0;
    for (; n < 30_000 && s.status === 'playing'; n++) {
      const before = s.turn.seat;
      const r = apply(s, chooseAction(s, level, rng));
      s = r.state;
      if (r.events.some((e) => e.type === 'turn')) turns++;
      if (first === null && r.events.some((e) => e.type === 'player_completed')) first = before % 2;
    }
    if (s.status !== 'finished') { timeouts++; continue; }
    wins[s.winnerTeam!]++;
    actions += n; rounds += s.round; longest = Math.max(longest, s.round);
    if (first !== null) { withFirst++; if (first === s.winnerTeam) firstFinisherTeamWon++; }
  }
  const done = wins[0] + wins[1];
  console.log(`${preset} ${dice}xx: ${done}/${N} xong, đội A ${(100 * wins[0] / done).toFixed(1)}% · B ${(100 * wins[1] / done).toFixed(1)}% · vòng TB ${(rounds / done).toFixed(1)} (dài nhất ${longest}) · đội có người về đủ đầu tiên thắng ${(100 * firstFinisherTeamWon / withFirst).toFixed(1)}% (${withFirst} trận) · không kết thúc ${timeouts}`);
}
