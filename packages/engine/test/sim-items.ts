// Mô phỏng cân bằng hệ vật phẩm công bằng bằng engine thật.
// `pnpm --filter @ccn/engine exec tsx test/sim-items.ts <số trận> <số người 2|3|4> [level easy|medium] [characters 0|1] [out.json]`
// Mỗi seed chạy hai lần: có vật phẩm và đối chứng không vật phẩm (cùng seed, cùng bot) để thấy tác động của vật phẩm.
import { writeFileSync } from 'node:fs';
import { CHARACTERS, ITEMS, ITEM_CONFIG } from '@ccn/content';
import { apply, chooseAction, chooseMove, createMatch, makeRng, redactFor, ruleConfig, standing, type BotLevel, type MatchState, type Seat } from '../src';

const games = Number(process.argv[2] ?? 500);
const players = Number(process.argv[3] ?? 4) as 2 | 3 | 4;
const level = (process.argv[4] ?? 'easy') as BotLevel;
const withChars = process.argv[5] === '1';
const out = process.argv[6];
const chars = Object.keys(CHARACTERS);
// thử đề xuất không sửa dữ liệu: `CFG=pity.guaranteedDraftAfterTurns=12,pity.compensationCooldownRounds=6` chỉ đổi trong tiến trình mô phỏng
for (const pair of (process.env.CFG ?? '').split(',').filter(Boolean)) {
  const [path, value] = pair.split('=');
  const keys = path.split('.');
  const last = keys.pop()!;
  const holder = keys.reduce((o: any, k) => o[k], ITEM_CONFIG as any);
  holder[last] = JSON.parse(value);
  console.log(`CFG ${path} = ${value}`);
}
const RAR = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
const SEAT_SETS: Record<number, Seat[]> = { 2: [0, 2], 3: [0, 1, 2], 4: [0, 1, 2, 3] };

let illegal = 0;
interface Res { winner: Seat; ranking: Seat[]; turns: number; stuck: boolean; midLeader: Seat | null; midLast: Seat | null; log: any }
function play(seed: number, items: boolean): Res {
  const seats = SEAT_SETS[players];
  const rng = makeRng(seed * 31 + 7);
  const characters = withChars ? Object.fromEntries(seats.map((s, i) => [s, chars[(seed + i * 3) % chars.length]])) : undefined;
  let s: MatchState = createMatch({ seats, config: ruleConfig('nhanh', 1), seed, items, characters } as never);
  const log = { drafts: [] as any[], picks: [] as any[], used: [] as any[], pity: 0, pityBonus: 0, replaced: 0, skipped: 0, tilesClaimed: [0, 0, 0, 0], itemTurns: 0 };
  let midLeader: Seat | null = null, midLast: Seat | null = null;
  let guard = 0, lastDraft = '';
  while (s.status === 'playing' && guard++ < 30000) {
    if (items && s.draft && s.draft.id !== lastDraft) {
      lastDraft = s.draft.id;
      const st = standing(s, s.draft.seat);
      log.drafts.push({ seat: s.draft.seat, rank: st.rank, players: st.players, level: st.level, source: s.draft.source, choices: s.draft.choices.map((id) => ITEMS[id].rarity), ids: s.draft.choices });
    }
    if (midLeader === null && s.turnCount >= 160 * (players / 4 + 0.5)) {
      const ranks = seats.map((x) => [x, standing(s, x).rank] as const);
      midLeader = ranks.find((r) => r[1] === 1)![0];
      midLast = [...ranks].sort((a, b) => b[1] - a[1])[0][0];
    }
    const seat = s.draft ? s.draft.seat : s.turn.seat;
    const a = chooseAction(redactFor(s, seat), level, rng);
    let r;
    try { r = apply(s, a); } catch {
      // bot thấy góc nhìn đã che nên có lúc chọn hành động mà trạng thái thật từ chối: đi nước an toàn như bộ điều phối
      illegal++;
      r = apply(s, s.draft ? { type: 'draft_timeout', draftId: s.draft.id } : s.turn.phase === 'ROLL' ? { type: 'roll' } : s.turn.moves.length ? chooseMove(redactFor(s, seat), 'easy', rng) : { type: 'pass' });
    }
    for (const e of r.events as any[]) {
      if (e.type === 'item_draft_selected' && e.itemId) log.picks.push({ seat: e.seat, id: e.itemId });
      else if (e.type === 'item_draft_selected') log.skipped++;
      else if (e.type === 'item_replaced') log.replaced++;
      else if (e.type === 'item_used') log.used.push({ seat: e.seat, id: e.itemId });
      else if (e.type === 'pity_reward') e.kind === 'draft' ? log.pity++ : log.pityBonus++;
      else if (e.type === 'item_tile_claimed') log.tilesClaimed[e.seat]++;
    }
    s = r.state;
  }
  return { winner: s.ranking[0], ranking: [...s.ranking], turns: s.turnCount, stuck: s.status === 'playing', midLeader, midLast, log };
}

const pct = (n: number, d: number) => (d ? ((n / d) * 100).toFixed(1) : '–') + '%';
const t0 = Date.now();
const A = { wins: Array(4).fill(0), turns: 0, stuck: 0, n: 0, leadWins: 0, leadN: 0, lastWins: 0, lastN: 0 };
const B = JSON.parse(JSON.stringify(A));
const drafts: any[] = [], picks: any[] = [], used: any[] = [], claimed = [0, 0, 0, 0];
let pity = 0, pityBonus = 0, replaced = 0, skipped = 0;
const itemWin: Record<string, { picked: number; used: number; usedByWinner: number; pickedByWinner: number }> = {};
for (const id of Object.keys(ITEMS)) itemWin[id] = { picked: 0, used: 0, usedByWinner: 0, pickedByWinner: 0 };
const tally = (acc: typeof A, r: Res) => {
  acc.n++; acc.turns += r.turns; if (r.stuck) { acc.stuck++; return; }
  acc.wins[r.winner]++;
  if (r.midLeader !== null) { acc.leadN++; if (r.winner === r.midLeader) acc.leadWins++; }
  if (r.midLast !== null) { acc.lastN++; if (r.winner === r.midLast) acc.lastWins++; }
};
for (let g = 0; g < games; g++) {
  const seed = 1000 + g;
  const withItems = play(seed, true), control = play(seed, false);
  tally(A, withItems); tally(B, control);
  const L = withItems.log;
  drafts.push(...L.drafts); picks.push(...L.picks); used.push(...L.used);
  L.tilesClaimed.forEach((n: number, i: number) => (claimed[i] += n));
  pity += L.pity; pityBonus += L.pityBonus; replaced += L.replaced; skipped += L.skipped;
  for (const p of L.picks) { itemWin[p.id].picked++; if (p.seat === withItems.winner) itemWin[p.id].pickedByWinner++; }
  for (const u of L.used) if (u.id && itemWin[u.id]) { itemWin[u.id].used++; if (u.seat === withItems.winner) itemWin[u.id].usedByWinner++; }
  if (g % 50 === 49) process.stderr.write(`${g + 1}/${games} (${((Date.now() - t0) / 1000).toFixed(0)}s)\n`);
}

const lines: string[] = [];
const P = (s = '') => { lines.push(s); console.log(s); };
const seats = SEAT_SETS[players];
P(`# Mô phỏng vật phẩm: ${games} seed × (có / không vật phẩm), ${players} người, bot ${level}, ${withChars ? 'có nhân vật' : 'không nhân vật'}`);
P(`Hành động bot bị từ chối (đã thay bằng nước an toàn): ${illegal}`);
P(`Kẹt: có VP ${A.stuck}, đối chứng ${B.stuck}. Số lượt TB: có VP ${(A.turns / A.n).toFixed(0)}, đối chứng ${(B.turns / B.n).toFixed(0)}`);
P(`Thắng theo ghế (có VP):     ${seats.map((s) => `g${s} ${pct(A.wins[s], A.n)}`).join(' | ')}`);
P(`Thắng theo ghế (đối chứng): ${seats.map((s) => `g${s} ${pct(B.wins[s], B.n)}`).join(' | ')}`);
P(`Người dẫn đầu giữa trận thắng chung cuộc: có VP ${pct(A.leadWins, A.leadN)}, đối chứng ${pct(B.leadWins, B.leadN)} (công bằng ngẫu nhiên = ${pct(1, players)})`);
P(`Người đứng chót giữa trận thắng chung cuộc: có VP ${pct(A.lastWins, A.lastN)}, đối chứng ${pct(B.lastWins, B.lastN)}`);
P();
P(`Ô nhặt mỗi ghế mỗi trận: ${seats.map((s) => `g${s} ${(claimed[s] / games).toFixed(1)}`).join(' | ')}; tổng draft ${(drafts.length / games).toFixed(1)}/trận (pity ${(pity / games).toFixed(2)}, điểm bù ${(pityBonus / games).toFixed(2)}); thay đồ ${(replaced / games).toFixed(2)}, bỏ qua ${(skipped / games).toFixed(2)}`);
P();
P('## Độ hiếm của ba lựa chọn theo hạng lúc nhặt (draft từ ô, không tính pity)');
P('| hạng | draft | ' + RAR.join(' | ') + ' | hiếm+ (rare/epic/legend) |');
P('|---|---|' + RAR.map(() => '---').join('|') + '|---|');
for (let rank = 1; rank <= players; rank++) {
  const ds = drafts.filter((d) => d.source === 'pickup' && d.rank === rank);
  const c = RAR.map((r) => ds.reduce((a, d) => a + d.choices.filter((x: string) => x === r).length, 0));
  const tot = c.reduce((a, b) => a + b, 0) || 1;
  P(`| ${rank} | ${ds.length} | ${c.map((x) => pct(x, tot)).join(' | ')} | ${pct(c[2] + c[3] + c[4], tot)} |`);
}
P();
P('## Theo mức hỗ trợ (catch-up level 0–3)');
for (let lv = 0; lv <= 3; lv++) {
  const ds = drafts.filter((d) => d.source === 'pickup' && d.level === lv);
  const c = ds.reduce((a, d) => a + d.choices.filter((x: string) => ['rare', 'epic', 'legendary'].includes(x)).length, 0);
  P(`- mức ${lv}: ${ds.length} draft, hiếm+ ${pct(c, ds.length * 3)}`);
}
P();
P('## Vật phẩm: được chọn / được dùng / tỉ lệ người thắng có dùng (nhiễu: người thắng dùng nhiều đồ hơn một phần vì chơi lâu hơn)');
P('| vật phẩm | độ hiếm | chọn | dùng | % lần dùng thuộc người thắng |');
P('|---|---|---|---|---|');
for (const [id, w] of Object.entries(itemWin).sort((a, b) => b[1].picked - a[1].picked)) P(`| ${ITEMS[id].name} | ${ITEMS[id].rarity} | ${w.picked} | ${w.used} | ${pct(w.usedByWinner, w.used)} |`);
P();
P(`Thời gian chạy ${((Date.now() - t0) / 1000).toFixed(0)}s`);
if (out) writeFileSync(out, JSON.stringify({ games, players, level, A, B, claimed, pity, pityBonus, itemWin }, null, 1));
if (A.stuck + B.stuck > 0) process.exit(1);
