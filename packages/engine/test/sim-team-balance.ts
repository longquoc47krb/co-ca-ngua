// Phase 6: báo cáo cân bằng 2v2 bằng engine thật (không chạy trong vitest).
// npx tsx test/sim-team-balance.ts [số trận mỗi cấu hình] [easy|medium] [out.json]
// Không đổi cân bằng: chỉ đo. Bot "medium" chơi cả bốn ghế.
import { writeFileSync } from 'node:fs';
import { CHARACTERS } from '@ccn/content';
import { apply, chooseAction, chooseMove, createMatch, getMap, makeRng, redactFor, ruleConfig, tileIndex, type BotLevel, type MatchState, type RulePreset, type Seat } from '../src';

const N = Number(process.argv[2] ?? 150);
const level = (process.argv[3] ?? 'medium') as BotLevel;
const out = process.argv[4];
const chars = Object.keys(CHARACTERS);

interface Cfg { name: string; preset: RulePreset; dice: 1 | 2; items: boolean; characters: boolean; mapId?: string }
const CONFIGS: Cfg[] = [
  { name: 'Cổ điển 1 xúc xắc', preset: 'chuan-viet', dice: 1, items: false, characters: false },
  { name: 'Cổ điển 2 xúc xắc', preset: 'chuan-viet', dice: 2, items: false, characters: false },
  { name: 'Tốc chiến 1 xúc xắc', preset: 'nhanh', dice: 1, items: false, characters: false },
  { name: 'Tốc chiến 2 xúc xắc', preset: 'nhanh', dice: 2, items: false, characters: false },
  { name: 'Siêu cấp 1 xúc xắc', preset: 'chuan-viet', dice: 1, items: true, characters: true },
  { name: 'Siêu cấp 2 xúc xắc', preset: 'chuan-viet', dice: 2, items: true, characters: true },
  { name: 'Tốc chiến + vật phẩm + nhân vật', preset: 'nhanh', dice: 1, items: true, characters: true },
];

function mateBlocked(s: MatchState): number {
  const map = getMap(s.mapId), L = map.loopLength;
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

const perChar: Record<string, { games: number; wins: number }> = {};
const perPair: Record<string, { games: number; wins: number }> = {};
const skillUse: Record<string, number> = {};
const itemUse: Record<string, number> = {};
const report: any[] = [];
let illegal = 0;

for (const cfg of CONFIGS.filter((c) => !process.env.ONLY_CHARS || c.characters)) {
  const wins = [0, 0], starterWins = [0, 0]; // starterWins[0] = số trận đội đi trước thắng, [1] = tổng
  let rounds = 0, stuck = 0, done = 0, firstWon = 0, withFirst = 0, longest = 0, moveTurns = 0, blocked = 0, skills = 0, items = 0, captures = 0;
  const t0 = Date.now();
  for (let seed = 1; seed <= N; seed++) {
    const seats: Seat[] = [0, 1, 2, 3];
    const shuf = makeRng(seed * 13 + 5);
    const order = [...chars];
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(shuf() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const characters = cfg.characters ? Object.fromEntries(seats.map((x, i) => [x, order[i % order.length]])) : undefined;
    let s: MatchState = createMatch({ seats, config: { ...ruleConfig(cfg.preset, cfg.dice), teams: true }, seed, items: cfg.items, characters } as never);
    const starter = s.turn.seat % 2;
    const rng = makeRng(seed * 7919);
    let first: number | null = null, n = 0;
    for (; n < 40_000 && s.status === 'playing'; n++) {
      const seat = s.draft ? s.draft.seat : s.turn.seat;
      if (!s.draft && s.turn.phase === 'MOVE') { moveTurns++; if (mateBlocked(s) > 0) blocked++; }
      const view = cfg.items || cfg.characters ? redactFor(s, seat) : s;
      let r;
      try { r = apply(s, chooseAction(view, level, rng)); } catch {
        illegal++;
        r = apply(s, s.draft ? { type: 'draft_timeout', draftId: s.draft.id } : s.turn.phase === 'ROLL' ? { type: 'roll' } : s.turn.moves.length ? chooseMove(redactFor(s, seat), 'easy', rng) : { type: 'pass' });
      }
      const before = s.turn.seat;
      s = r.state;
      for (const e of r.events as any[]) {
        if (e.type === 'player_completed' && first === null) first = before % 2;
        else if (e.type === 'skill_used') { skills++; skillUse[e.skillId] = (skillUse[e.skillId] ?? 0) + 1; }
        else if (e.type === 'item_used') { items++; if (e.itemId) itemUse[e.itemId] = (itemUse[e.itemId] ?? 0) + 1; }
        else if (e.type === 'captured') captures++;
      }
    }
    if (s.status !== 'finished') { stuck++; continue; }
    done++;
    wins[s.winnerTeam!]++; starterWins[1]++; if (s.winnerTeam === starter) starterWins[0]++;
    rounds += s.round; longest = Math.max(longest, s.round);
    if (first !== null) { withFirst++; if (first === s.winnerTeam) firstWon++; }
    if (characters) {
      for (const team of [0, 1] as const) {
        const members = seats.filter((x) => x % 2 === team).map((x) => characters[x]);
        const won = s.winnerTeam === team;
        for (const c of members) { (perChar[c] ??= { games: 0, wins: 0 }).games++; if (won) perChar[c].wins++; }
        const key = [...members].sort().join(' + ');
        (perPair[key] ??= { games: 0, wins: 0 }).games++; if (won) perPair[key].wins++;
      }
    }
  }
  const pct = (a: number, b: number) => (b ? Math.round((1000 * a) / b) / 10 : 0);
  const row = {
    config: cfg.name, matches: N, finished: done, stuck,
    teamA: pct(wins[0], done), teamB: pct(wins[1], done), starterTeam: pct(starterWins[0], starterWins[1]),
    margin95: Math.round(98 / Math.sqrt(Math.max(1, done)) * 10) / 10,
    meanRounds: Math.round(10 * rounds / Math.max(1, done)) / 10, longestRounds: longest,
    firstFinisherWins: pct(firstWon, withFirst), allyBlockedMoves: pct(blocked, moveTurns),
    skillPerMatch: Math.round(10 * skills / Math.max(1, done)) / 10, itemsPerMatch: Math.round(10 * items / Math.max(1, done)) / 10, capturesPerMatch: Math.round(10 * captures / Math.max(1, done)) / 10,
    seconds: Math.round((Date.now() - t0) / 1000),
  };
  report.push(row);
  console.log(JSON.stringify(row));
}
const charRows = Object.entries(perChar).map(([id, v]) => ({ id, games: v.games, winRate: Math.round(1000 * v.wins / v.games) / 10 })).sort((a, b) => b.winRate - a.winRate);
const pairRows = Object.entries(perPair).filter(([, v]) => v.games >= 12).map(([pair, v]) => ({ pair, games: v.games, winRate: Math.round(1000 * v.wins / v.games) / 10 })).sort((a, b) => b.winRate - a.winRate);
console.log('CHARACTERS', JSON.stringify(charRows));
console.log('PAIRS top', JSON.stringify(pairRows.slice(0, 5)), 'bottom', JSON.stringify(pairRows.slice(-5)), 'pairs>=12', pairRows.length);
console.log('SKILLS', JSON.stringify(skillUse));
console.log('ITEMS', JSON.stringify(Object.entries(itemUse).sort((a, b) => b[1] - a[1]).slice(0, 12)), 'distinct', Object.keys(itemUse).length);
console.log('illegal fallbacks', illegal);
if (out) writeFileSync(out, JSON.stringify({ level, N, report, characters: charRows, pairs: pairRows, skillUse, itemUse, illegal }, null, 1));
