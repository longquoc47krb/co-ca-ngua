// Đo sức mạnh vật phẩm: `tsx test/item-power.ts <số trận> <shard> <số shard> <out.json>`
// Mỗi vật phẩm: ghế A (đổi bên theo trận) bắt đầu với 2 bản của nó, hai ghế cùng có túi nền BASE, không có ô vật phẩm, chi phí năng lượng = 0
// để chỉ đo sức mạnh. Đối chứng là cùng các seed không ai có vật phẩm. Nhân vật xoay vòng (tắt bằng `nochars`), bot mức vừa.
import { writeFileSync } from 'node:fs';
import { CHARACTERS, ENERGY, ITEMS, ITEM_CONFIG } from '@ccn/content';
import { apply, chooseAction, createMatch, makeRng, ruleConfig, type Seat } from '../src';

const games = Number(process.argv[2] ?? 1000);
const shard = Number(process.argv[3] ?? 0);
const shards = Number(process.argv[4] ?? 1);
const out = process.argv[5];
// mặc định có nhân vật (để năng lượng, hồi chiêu, câm lặng có nghĩa); `nochars` ở tham số thứ 6 để đo như cũ
const flags = process.argv.slice(6);
const withChars = !flags.includes('nochars');
// `cost`: giữ chi phí năng lượng thật của vật phẩm (để đo vật phẩm năng lượng: hút, hồi, thưởng đá)
const realCost = flags.includes('cost');
// `only=a,b`: chỉ đo các món này (id không cần tiền tố `item.`)
const only = flags.find((f) => f.startsWith('only='))?.slice(5).split(',').map((x) => (x.startsWith('item.') ? x : `item.${x}`));
const CHARS = Object.keys(CHARACTERS).sort();
if (!realCost) for (const k of Object.keys(ENERGY.itemCost)) ENERGY.itemCost[k] = 0;
ITEM_CONFIG.pity.enabled = false; // không để vật phẩm bù ngẫu nhiên làm nhiễu phép đo

function play(g: number, item: string | null): { winA: boolean; uses: number; turns: number } {
  const A: Seat = (g % 2) as Seat;
  // cặp nhân vật xoay vòng theo trận, giống hệt nhau giữa đối chứng và thử nghiệm
  const characters = withChars ? { [A]: CHARS[g % CHARS.length], [1 - A]: CHARS[(g * 7 + 3) % CHARS.length] } : undefined;
  const s0 = createMatch({ seats: [0, 1], config: ruleConfig('chuan-viet', 1), seed: g + 1, items: true, characters });
  s0.itemTiles = [];
  const e0 = realCost ? ENERGY.start : 100; // có chi phí thật thì bắt đầu như trận thật
  s0.energy = { 0: e0, 1: e0, 2: 0, 3: 0 };
  // Túi nền giống nhau cho cả hai bên và cả đối chứng: vài món tấn công/khống chế mà bot dùng được, để món phòng thủ,
  // khóa túi, câm lặng, gương… có thứ để chặn, và món cướp/nhân đôi/nâng cấp có đối tượng. Món đo thêm 2 bản cho ghế A.
  // có cả bẫy và hàng rào để món dò bẫy, phá bẫy, đi xuyên chướng ngại có việc để làm
  const BASE = ['item.phu_hat_lui', 'item.phu_dong_bang', 'item.phu_re_cuon', 'item.thorn_clamp'];
  s0.inventory[A] = [...(item ? [item, item] : []), ...BASE];
  s0.inventory[(1 - A) as Seat] = [...BASE];
  let s = s0;
  const brain = makeRng(g * 7919 + 13);
  let uses = 0, guard = 0;
  while (s.status === 'playing' && guard++ < 20000) {
    const r = apply(s, chooseAction(s, 'medium', brain));
    for (const e of r.events) if (e.type === 'item_used' && e.seat === A && e.itemId === item) uses++;
    s = r.state;
  }
  return { winA: s.ranking[0] === A, uses, turns: s.turnCount };
}

const ids = only ?? Object.keys(ITEMS);
const result: Record<string, { games: number; winA: number; uses: number }> = {};
if (shard === 0) {
  let w = 0;
  for (let g = 0; g < games; g++) if (play(g, null).winA) w++;
  result.__control = { games, winA: w, uses: 0 };
}
ids.forEach((id, i) => {
  if (i % shards !== shard) return;
  let w = 0, uses = 0;
  for (let g = 0; g < games; g++) { const r = play(g, id); if (r.winA) w++; uses += r.uses; }
  result[id] = { games, winA: w, uses };
  console.log(id, (w / games * 100).toFixed(1), (uses / games).toFixed(2));
});
if (out) writeFileSync(out, JSON.stringify(result, null, 1));
