// Kịch bản minh họa tuyệt chiêu trên một đường chạy thẳng. Chỉ để xem, không chạy trong trận.
// Dựng theo loại hiệu ứng (`op`) và số liệu cấp gốc trong skills.json: đổi cân bằng thì minh họa đổi theo, không gắn với nhân vật.
import type { SkillDef } from '@ccn/engine';

export interface DemoActor { id: string; side: 'me' | 'foe'; at: number }
export interface DemoStep {
  caption: string;
  /** vị trí mới của quân; -1 = bị đá về chuồng */
  moves?: Record<string, number>;
  /** hiệu ứng nổ tại các ô (tên trong theme.fx) */
  fx?: { name: string; at: number }[];
  zone?: { from: number; to: number; kind: 'root' | 'frost'; label?: string }[];
  /** nhãn trạng thái trên đầu quân */
  marks?: Record<string, string>;
  die?: string;
}
export interface Demo { actors: DemoActor[]; steps: DemoStep[] }

const me = (at: number, id = 'me'): DemoActor => ({ id, side: 'me', at });
const foe = (at: number, id = 'foe'): DemoActor => ({ id, side: 'foe', at });

export function skillDemo(skill: SkillDef): Demo | null {
  const e = skill.effects[0];
  const fx = skill.presentation.fx;
  switch (e.op) {
    case 'stride': {
      const extra = Math.max(...e.extra), die = 3, from = 1, mid = from + die;
      return {
        actors: [me(from), foe(mid + extra)],
        steps: [
          { caption: `Tung được ${die}: đi thường ${die} ô`, die: `${die}`, moves: { me: mid } },
          { caption: `${skill.name}: hóa gió tiến thêm ${extra} ô, đá quân ở ô đích`, fx: [{ name: fx, at: mid }], moves: { me: mid + extra, foe: -1 } },
        ],
      };
    }
    case 'quake': {
      const own = e.knockback + 2, near = own - 2, ahead = own + 2, far = own + e.range + 2;
      return {
        actors: [me(own), foe(near, 'a'), foe(ahead, 'b'), foe(far, 'c')],
        steps: [
          { caption: `Chọn một quân của bạn làm tâm chấn (tầm ${e.range} ô trước và sau)` },
          { caption: `Đối thủ trong tầm lùi ${e.knockback} ô, quân của bạn nhận khiên; quân ngoài tầm đứng yên`, fx: [{ name: fx, at: own }], moves: { a: near - e.knockback, b: ahead - e.knockback }, marks: { me: 'Khiên' } },
        ],
      };
    }
    case 'tune_die': {
      const die = 3, tuned = Math.min(6, die + e.max), from = 1;
      return {
        actors: [me(from), foe(from + tuned)],
        steps: [
          { caption: `Tung được ${die}: chưa với tới đối thủ`, die: `${die}` },
          { caption: `${skill.name}: chỉnh ${die} thành ${tuned}`, die: `${tuned}`, fx: [{ name: fx, at: from }] },
          { caption: `Đi ${tuned} ô theo số mới và đá quân`, moves: { me: from + tuned, foe: -1 } },
        ],
      };
    }
    case 'chain_lightning': {
      const own = 2, first = own + e.range;
      const spots = [first, first + e.chainRange, first + 2 * e.chainRange].slice(0, e.knockback.length);
      return {
        actors: [me(own), ...spots.map((at, i) => foe(at, `f${i}`))],
        steps: [
          { caption: `Chọn một đối thủ cách tối đa ${e.range} ô`, fx: [{ name: fx, at: first }] },
          {
            caption: `Sét lan: đẩy lùi ${spots.map((_, i) => e.knockback[i]).join(', ')} ô${e.silenceTurns ? ', chủ quân bị Câm lặng' : ''}`,
            fx: spots.map((at) => ({ name: fx, at })),
            moves: Object.fromEntries(spots.map((at, i) => [`f${i}`, at - e.knockback[i]])),
            marks: e.silenceTurns ? Object.fromEntries(spots.map((_, i) => [`f${i}`, 'Câm lặng'])) : undefined,
          },
        ],
      };
    }
    case 'root_zone': {
      const own = 3, from = own + 1, to = own + e.size, start = 1, die = 6;
      // mỗi ô rễ tốn `cost` điểm; dừng ở ô cuối cùng còn đủ điểm
      let at = start, left = die;
      for (;;) {
        const price = at + 1 >= from && at + 1 <= to ? e.cost : 1;
        if (left < price) break;
        left -= price; at++;
      }
      const zone: DemoStep['zone'] = [{ from, to, kind: 'root' }];
      return {
        actors: [me(own), foe(start)],
        steps: [
          { caption: `${skill.name}: phủ rễ ${e.size} ô trong ${e.turns} vòng`, zone, fx: [{ name: fx, at: from }, { name: fx, at: to }] },
          { caption: `Đối thủ tung ${die} nhưng mỗi ô rễ tốn ${e.cost} điểm: chỉ đi được ${at - start} ô${e.drainPercent ? `, mất ${e.drainPercent}% năng lượng` : ''}`, zone, die: `${die}`, moves: { foe: at }, marks: { foe: 'Mắc rễ' } },
        ],
      };
    }
    case 'frost_field': {
      const own = 0, die = 6;
      const zone: DemoStep['zone'] = e.bands.map((b, i) => ({ from: own + (i ? e.bands[i - 1].within : 0) + 1, to: own + b.within, kind: 'frost', label: `−${b.percent}%` }));
      const foes = e.bands.map((b, i) => foe(own + b.within - 2, `f${i}`));
      const moved = e.bands.map((b) => Math.max(1, Math.floor((die * (100 - b.percent)) / 100)));
      return {
        actors: [me(own), ...foes],
        steps: [
          { caption: `${skill.name}: luồng băng lan ${e.bands[e.bands.length - 1].within} ô phía trước`, zone, fx: foes.map((f) => ({ name: fx, at: f.at })), marks: Object.fromEntries(foes.map((f) => [f.id, 'Chậm'])) },
          { caption: `Cùng tung ${die}, đối thủ chỉ đi ${moved.join(', ')} ô: càng gần càng chậm`, zone, die: `${die}`, moves: Object.fromEntries(foes.map((f, i) => [f.id, f.at + moved[i]])), marks: Object.fromEntries(foes.map((f) => [f.id, 'Chậm'])) },
        ],
      };
    }
    case 'tide': {
      const own = 2, target = own + Math.min(6, e.range), ally = skill.presentation.fxAlly ?? fx;
      return {
        actors: [me(own), foe(target), foe(0, 'hunter')],
        steps: [
          { caption: `Nộ Hải: chọn đối thủ phía trước (tối đa ${e.range} ô)` },
          { caption: `Rồng nước đẩy lùi ${e.knockback} ô`, fx: [{ name: fx, at: target }], moves: { foe: target - e.knockback } },
          { caption: 'Hoặc Thủy Ảnh: chọn quân mình để bảo vệ', moves: { foe: target }, fx: [{ name: ally, at: own }], marks: { me: 'Thủy Ảnh' } },
          { caption: `Bị đá thì quân hóa nước, trôi tới ${e.reach} ô`, fx: [{ name: ally, at: own }], moves: { hunter: own, me: own + e.reach } },
        ],
      };
    }
    case 'dragon_dash': {
      const die = 6, from = 1, between = from + 2, target = from + 4, end = target + (die - 4);
      return {
        actors: [me(from), foe(between, 'a'), foe(target, 'b')],
        steps: [
          { caption: `Tung được ${die}: chọn đối thủ trong tầm ${die} ô`, die: `${die}` },
          { caption: `${skill.name}: lao tới, đá mọi quân trên đường`, fx: [{ name: fx, at: between }, { name: fx, at: target }], moves: { me: target, a: -1, b: -1 } },
          { caption: `Đi tiếp ${end - target} điểm còn lại và được tung tiếp`, moves: { me: end } },
        ],
      };
    }
    default: return null;
  }
}

export interface DemoState { at: Record<string, number>; step: DemoStep | null }
/** Trạng thái sau `n` bước (0 = thế cờ ban đầu). */
export function demoState(demo: Demo, n: number): DemoState {
  const at = Object.fromEntries(demo.actors.map((a) => [a.id, a.at]));
  const done = demo.steps.slice(0, n);
  for (const s of done) Object.assign(at, s.moves);
  return { at, step: done[done.length - 1] ?? null };
}
/** Số ô của đường chạy đủ chứa mọi vị trí trong kịch bản. */
export function demoLength(demo: Demo): number {
  const spots = [...demo.actors.map((a) => a.at), ...demo.steps.flatMap((s) => [...Object.values(s.moves ?? {}), ...(s.zone ?? []).map((z) => z.to)])];
  return Math.max(10, Math.max(...spots) + 2);
}
