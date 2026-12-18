// Mô phỏng cân bằng nhân vật bằng engine thật: `pnpm --filter @ccn/engine exec tsx test/sim-v2.ts <số trận> <số người 2|3|4> [dice 1|2] [level] [items 0|1] [out.json]`
// Mỗi cặp hai trận dùng đủ 8 nhân vật đúng một lần (chia 4+4 ngẫu nhiên theo seed), ghế được xáo đều.
import { writeFileSync } from 'node:fs';
import { CHARACTERS, SKILLS } from '@ccn/content';
import { apply, chooseAction, createMatch, makeRng, ruleConfig, type BotLevel, type Seat } from '../src';

const games = Number(process.argv[2] ?? 10000);
const players = Number(process.argv[3] ?? 4) as 2 | 3 | 4;
const dice = (Number(process.argv[4] ?? 1) === 2 ? 2 : 1) as 1 | 2;
const level = (process.argv[5] ?? 'medium') as BotLevel;
const items = process.argv[6] === '1';
const out = process.argv[7];
const ids = Object.keys(CHARACTERS);
// thử đề xuất không sửa dữ liệu: `COOLDOWN=skill.thuc_ngua=5,skill.x=3` chỉ đổi hồi chiêu trong tiến trình mô phỏng
for (const pair of (process.env.COOLDOWN ?? '').split(',').filter(Boolean)) { const [id, n] = pair.split('='); SKILLS[id].activation.cooldownTurns = Number(n); }


const rng = makeRng(20240601);
const shuffle = <T,>(a: T[]): T[] => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };

interface Agg { games: number; wins: number; placeSum: number; skillUses: number; captures: number; captured: number; firstWins: number; firstGames: number }
const agg: Record<string, Agg> = Object.fromEntries(ids.map((id) => [id, { games: 0, wins: 0, placeSum: 0, skillUses: 0, captures: 0, captured: 0, firstWins: 0, firstGames: 0 }]));
const ev = { traps: 0, trapHits: 0, slept: 0, blocked: 0, shields: 0, shieldEnded: 0, swaps: 0, pushes: 0, rerolls: 0 };
let turns = 0, stuck = 0, played = 0, startWins = 0;
const matchup: Record<string, Record<string, { w: number; n: number }>> = {};

let pool: string[] = [];
const draw = (n: number): string[] => {
  const got: string[] = [];
  while (got.length < n) {
    if (!pool.length) pool = shuffle(ids);
    const next = pool.find((id) => !got.includes(id));
    if (!next) { pool = shuffle(ids); continue; }
    pool.splice(pool.indexOf(next), 1);
    got.push(next);
  }
  return got;
};

const t0 = Date.now();
for (let g = 0; g < games; g++) {
  const seatOrder = shuffle([0, 1, 2, 3] as Seat[]).slice(0, players).sort((a, b) => a - b);
  const chars = draw(players);
  const characters = Object.fromEntries(seatOrder.map((seat, i) => [seat, chars[i]]));
  let s = createMatch({ seats: seatOrder, config: ruleConfig('chuan-viet', dice), seed: g + 1, characters, items });
  const first = s.turn.seat;
  const brain = makeRng(g * 7919 + 13);
  let guard = 0;
  while (s.status === 'playing' && guard++ < 40000) {
    const r = apply(s, chooseAction(s, level, brain));
    for (const e of r.events) {
      if (e.type === 'skill_used') agg[characters[e.seat]!].skillUses++;
      else if (e.type === 'trap_placed') ev.traps++;
      else if (e.type === 'trap_triggered') ev.trapHits++;
      else if (e.type === 'slept') ev.slept++;
      else if (e.type === 'status_blocked') ev.blocked++;
      else if (e.type === 'shielded') ev.shields++;
      else if (e.type === 'shield_ended') ev.shieldEnded++;
      else if (e.type === 'swapped') ev.swaps++;
      else if (e.type === 'pushed') ev.pushes++;
    }
    s = r.state;
  }
  if (s.status === 'playing') { stuck++; continue; }
  played++;
  turns += s.turnCount;
  if (s.ranking[0] === first) startWins++;
  s.ranking.forEach((seat, place) => {
    const a = agg[characters[seat]!];
    a.games++; a.placeSum += place + 1;
    if (place === 0) a.wins++;
    a.captures += s.stats[seat].captures; a.captured += s.stats[seat].captured;
    if (seat === first) { a.firstGames++; if (place === 0) a.firstWins++; }
  });
  const winner = characters[s.ranking[0]]!;
  for (const seat of seatOrder) {
    if (seat === s.ranking[0]) continue;
    const loser = characters[seat]!;
    (matchup[winner] ??= {})[loser] ??= { w: 0, n: 0 };
    matchup[winner][loser].w++; matchup[winner][loser].n++;
    (matchup[loser] ??= {})[winner] ??= { w: 0, n: 0 };
    matchup[loser][winner].n++;
  }
}

const wilson = (w: number, n: number): [number, number] => {
  if (!n) return [0, 0];
  const p = w / n, z = 1.96, d = 1 + z * z / n, c = p + z * z / (2 * n), m = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n));
  return [(c - m) / d, (c + m) / d];
};
const result = {
  config: { games, players, dice, level, items, cooldownOverride: process.env.COOLDOWN ?? null, played, stuck, seconds: Math.round((Date.now() - t0) / 1000) },
  ideal: 1 / players,
  avgTurns: turns / Math.max(1, played),
  startSeatWinRate: startWins / Math.max(1, played),
  events: ev,
  characters: Object.fromEntries(ids.map((id) => {
    const a = agg[id]; const [lo, hi] = wilson(a.wins, a.games);
    return [id, { name: CHARACTERS[id].name, games: a.games, winRate: a.wins / a.games, ci95: [lo, hi], avgPlace: a.placeSum / a.games, skillUsesPerGame: a.skillUses / a.games, captures: a.captures / a.games, captured: a.captured / a.games, firstSeatWinRate: a.firstGames ? a.firstWins / a.firstGames : null }];
  })),
  matchup: Object.fromEntries(ids.map((a) => [a, Object.fromEntries(ids.filter((b) => b !== a).map((b) => [b, matchup[a]?.[b] ? matchup[a][b].w / matchup[a][b].n : null]))])),
};
const text = JSON.stringify(result, null, 2);
if (out) writeFileSync(out, text);
console.log(text.length < 6000 ? text : JSON.stringify({ ...result, matchup: '(xem tệp)' }, null, 2));
if (stuck) process.exit(1);
