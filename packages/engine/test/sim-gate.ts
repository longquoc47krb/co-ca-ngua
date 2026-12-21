// So trận có và không có cổng chuồng (cùng seed). Chạy: npx tsx test/sim-gate.ts [số trận mỗi cấu hình]
import { apply, chooseAction, createMatch, getMap, makeRng, CHARACTERS, RULE_PRESETS, targetFor, type MatchState, type Seat } from '../src';

const N = Number(process.argv[2] ?? 300);
const ids = Object.keys(CHARACTERS);

function run(preset: 'chuan-viet' | 'nhanh', players: 2 | 4, gate: boolean) {
  const seats: Seat[] = players === 2 ? [0, 2] : [0, 1, 2, 3];
  const config = { ...RULE_PRESETS[preset], homeGate: gate };
  const wins: Record<string, number> = {}, played: Record<string, number> = {};
  let turns = 0, unfinished = 0, opens = 0, openTurn = 0, rolls = 0, stuck = 0;
  for (let seed = 0; seed < N; seed++) {
    // xoay nhân vật theo seed để mỗi nhân vật ngồi đều các ghế
    const characters = Object.fromEntries(seats.map((s, i) => [s, ids[(seed + i * (1 + (seed % 3))) % ids.length]]));
    let s: MatchState = createMatch({ seats, config, seed, items: true, characters });
    const rng = makeRng(seed), L = getMap(s.mapId).loopLength;
    for (let i = 0; i < 20000 && s.status === 'playing'; i++) {
      const action = chooseAction(s, 'medium', rng);
      const r = apply(s, action);
      for (const e of r.events) {
        if (e.type === 'home_gate_opened') { opens++; openTurn += e.turn / players; }
        if (e.type !== 'rolled' || r.state.turn.seat !== e.seat || r.state.turn.phase !== 'MOVE') continue;
        rolls++;
        // bị cổng giữ lại: có quân lẽ ra vào được chuồng với lượt tung này nhưng cổng còn khóa
        const roll = { dice: e.values, natural: e.values };
        const open = { ...r.state, config: { ...config, homeGate: false } };
        if (gate && r.state.pieces.some((p) => p.seat === e.seat && targetFor(open, p, roll) !== null && targetFor(r.state, p, roll) === null && p.prog < L)) stuck++;
      }
      s = r.state;
    }
    if (s.status !== 'finished') unfinished++;
    turns += s.turnCount;
    for (const seat of seats) played[characters[seat]] = (played[characters[seat]] ?? 0) + 1;
    const w = characters[s.ranking[0]];
    if (w) wins[w] = (wins[w] ?? 0) + 1;
  }
  return { turns: turns / N, unfinished, openTurn: opens ? openTurn / opens : 0, stuck: rolls ? (100 * stuck) / rolls : 0, rate: Object.fromEntries(ids.map((c) => [c, played[c] ? (100 * (wins[c] ?? 0)) / played[c] : 0])) };
}

for (const preset of ['chuan-viet', 'nhanh'] as const) for (const players of [2, 4] as const) {
  const a = run(preset, players, false), b = run(preset, players, true);
  console.log(`\n## ${preset}, ${players} người (${N} trận)`);
  console.log(`lượt trung bình: ${a.turns.toFixed(0)} → ${b.turns.toFixed(0)} (${(100 * (b.turns / a.turns - 1)).toFixed(1)}%) · chưa xong: ${a.unfinished} → ${b.unfinished}`);
  console.log(`cổng mở ở lượt riêng thứ ${b.openTurn.toFixed(1)} · lượt tung bị cổng giữ lại: ${b.stuck.toFixed(2)}%`);
  console.log('thắng % (không cổng → có cổng): ' + ids.map((c) => `${c} ${a.rate[c].toFixed(1)}→${b.rate[c].toFixed(1)}`).join(', '));
}
