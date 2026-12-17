// Cân bằng nhân vật: đấu 1v1 vòng tròn, mỗi cặp đổi ghế đều. `pnpm --filter @ccn/engine balance [số trận/cặp] [luật]`
import { apply, CHARACTERS, chooseAction, createMatch, makeRng, RULE_PRESETS, type RulePreset, type Seat } from '../src';

const games = Number(process.argv[2] ?? 600);
const presets = (process.argv[3] ? [process.argv[3]] : ['chuan-viet', 'nhanh']) as RulePreset[];
const ids: (string | undefined)[] = Object.keys(CHARACTERS);

function duel(preset: RulePreset, a: string | undefined, b: string | undefined): number {
  let wins = 0;
  for (let g = 0; g < games; g++) {
    const seatA: Seat = g % 2 ? 2 : 0;
    const seatB: Seat = g % 2 ? 0 : 2;
    let s = createMatch({ seats: [0, 2], config: RULE_PRESETS[preset], seed: g + 1, characters: { [seatA]: a, [seatB]: b } });
    const rng = makeRng(g * 7919 + 13);
    while (s.status === 'playing') s = apply(s, chooseAction(s, 'medium', rng)).state;
    if (s.ranking[0] === seatA) wins++;
  }
  return (wins / games) * 100;
}

for (const preset of presets) {
  console.log(`\n== ${preset} (${games} trận/cặp, bot vừa)`);
  for (const a of ids) {
    const rates = ids.filter((b) => b !== a).map((b) => duel(preset, a, b));
    const none = duel(preset, a, undefined);
    console.log(`${a} ${CHARACTERS[a!].name.padEnd(6)} trung bình ${(rates.reduce((x, y) => x + y, 0) / rates.length).toFixed(1)}% | gặp người không kỹ năng ${none.toFixed(1)}%`);
  }
}
