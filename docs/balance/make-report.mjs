// Dựng BALANCE_REPORT.md từ các tệp kết quả mô phỏng (không điền tay số liệu): node docs/balance/make-report.mjs
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
const dir = new URL('.', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const load = (n) => (existsSync(dir + n) ? JSON.parse(readFileSync(dir + n, 'utf8')) : null);
const pct = (x, d = 1) => (x * 100).toFixed(d) + '%';
const runs = [
  ['2 người, 1 xúc xắc, không vật phẩm', 'v2-2p.json'], ['3 người, 1 xúc xắc, không vật phẩm', 'v2-3p.json'],
  ['4 người, 1 xúc xắc, không vật phẩm', 'v2-4p.json'], ['4 người, 2 xúc xắc, không vật phẩm', 'v2-4p-2dice.json'],
  ['4 người, 1 xúc xắc, có vật phẩm', 'v2-4p-items.json'], ['2 người, bot dễ', 'v2-2p-easy.json'], ['2 người, bot khó', 'v2-2p-hard.json'],
  ['4 người, thử nghiệm điểm kìm hãm cho Băng và Lôi (1500 trận; sau đó chỉ giữ cho Băng)', 'v2-4p-botdeny-1500.json'], ['2 người, Phong hồi chiêu 5 (đề xuất V2.1)', 'v21-2p-phong5.json'], ['4 người, Phong hồi chiêu 5 (đề xuất V2.1)', 'v21-4p-phong5.json'],
];
let out = `# Báo cáo cân bằng V2\n\nSố liệu do \`packages/engine/test/sim-v2.ts\` sinh ra từ **engine thật** (bot cấp "vừa" trừ khi ghi khác), seed cố định, 8 nhân vật chia đều (mỗi cặp hai trận dùng đủ cả 8), ghế xáo đều, người đi đầu do engine bốc. Khoảng tin cậy 95% theo Wilson. Đây là kết quả của **bot**, không phải của người; bot không hiểu chiến thuật sâu nên chỉ dùng làm chỉ báo, không làm bằng chứng cuối cùng.\n\n`;
for (const [title, file] of runs) {
  const r = load(file); if (!r) continue;
  out += `## ${title}\n\n${r.config.played} trận (${r.config.seconds}s), trung bình ${r.avgTurns.toFixed(0)} lượt/trận, người đi đầu thắng ${pct(r.startSeatWinRate)} (lý tưởng ${pct(r.ideal)}). Bẫy đặt/kích hoạt: ${r.events.traps}/${r.events.trapHits}; khiên dựng/hết: ${r.events.shields}/${r.events.shieldEnded}; đóng băng: ${r.events.slept}; đổi chỗ: ${r.events.swaps}; đẩy lùi: ${r.events.pushes}.\n\n| Nhân vật | Thắng | KTC 95% | Hạng TB | Dùng KN/trận | Đá/trận | Bị đá/trận | Mẫu |\n|---|---:|---|---:|---:|---:|---:|---:|\n`;
  for (const c of Object.values(r.characters)) out += `| ${c.name} | ${pct(c.winRate)} | ${pct(c.ci95[0])}–${pct(c.ci95[1])} | ${c.avgPlace.toFixed(2)} | ${c.skillUsesPerGame.toFixed(1)} | ${c.captures.toFixed(1)} | ${c.captured.toFixed(1)} | ${c.games} |\n`;
  out += '\n';
}
// Chỉ số kỹ năng: cửa sổ 8 hành động của chủ kỹ năng sau khi dùng, so với cửa sổ nền (lúc không dùng kỹ năng)
for (const [title, file] of [['4 người (bot vừa, Hỏa hồi chiêu 4)', 'v22-4p.json'], ['2 người (bot vừa, Hỏa hồi chiêu 4)', 'v22-2p.json']]) {
  const r = load(file); if (!r) continue;
  out += `## Hiệu quả kỹ năng và khống chế — ${title}\n\n${r.config.played} trận. "Tỉ lệ thành công" = tỉ lệ cửa sổ có đá được quân; "Δ lợi thế" = thay đổi (tiến độ mình − trung bình đối thủ) trong cửa sổ; cột "nền" là cùng phép đo ở lúc không dùng kỹ năng. Khống chế = số lượt ngủ gây ra / phải chịu mỗi trận.\n\n| Nhân vật | Thành công (kỹ năng) | Thành công (nền) | Δ lợi thế (kỹ năng) | Δ lợi thế (nền) | Khống chế gây | Khống chế chịu |\n|---|---|---|---|---|---|---|\n`;
  for (const c of Object.values(r.characters)) { const k = c.windows.skill, b = c.windows.base; out += `| ${c.name} | ${pct(k.capt / Math.max(1, k.n))} | ${pct(b.capt / Math.max(1, b.n))} | ${(k.advSum / Math.max(1, k.n)).toFixed(1)} | ${(b.advSum / Math.max(1, b.n)).toFixed(1)} | ${c.cc.appliedPerGame.toFixed(2)} | ${c.cc.takenPerGame.toFixed(2)} |\n`; }
  out += '\n';
}
const m = load('v2-4p.json');
if (m) {
  const ids = Object.keys(m.characters);
  out += `## Ma trận đối đầu (4 người, 1 xúc xắc)\n\nÔ = tỉ lệ hàng **thắng** khi cùng trận với cột và cột không thắng (đếm theo từng cặp cùng bàn; ≈ 0,25–0,33 là hòa).\n\n| | ${ids.map((i) => m.characters[i].name).join(' | ')} |\n|---|${ids.map(() => '---:').join('|')}|\n`;
  for (const a of ids) out += `| ${m.characters[a].name} | ${ids.map((b) => (a === b ? '–' : m.matchup[a][b] == null ? '' : pct(m.matchup[a][b], 0))).join(' | ')} |\n`;
  out += '\n';
}
const v1 = existsSync(dir + 'v1-baseline.txt') ? readFileSync(dir + 'v1-baseline.txt', 'utf8') : '';
const v2 = existsSync(dir + 'v2-duel.txt') ? readFileSync(dir + 'v2-duel.txt', 'utf8') : '';
if (v1 && v2) out += `## V1 so với V2 (đấu 1–1, 150 trận/cặp, bot vừa, 1 xúc xắc)\n\nV1 là luật trước cập nhật (hồi chiêu cũ, tốn 20 năng lượng). V2 đo **trước** khi hạ ngưỡng bot của Hỏa nên Hỏa ở đây bị bot gần như không dùng.\n\n\`\`\`\nV1\n${v1.trim()}\n\nV2\n${v2.trim()}\n\`\`\`\n\n`;
writeFileSync(dir + 'BALANCE_REPORT.md', out + (existsSync(dir + 'analysis.md') ? readFileSync(dir + 'analysis.md', 'utf8') : ''));
console.log('đã ghi BALANCE_REPORT.md');
