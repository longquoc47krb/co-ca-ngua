import { ITEMS, SKILLS } from '@ccn/content';
import { seedState } from './rng';
import type { GameEvent, MatchState, PlayerView, Seat } from './types';

type Viewer = Seat | 'spectator';

/** Che bẫy và túi đồ của người khác (vẫn giữ số món trong túi, là thông tin công khai). */
function conceal<T extends Pick<MatchState, 'inventory' | 'traps' | 'draft'>>(state: T, viewer: Viewer): T {
  return {
    ...state,
    inventory: Object.fromEntries(Object.entries(state.inventory).map(([seat, items]) => [seat, Number(seat) === viewer ? items : items.map(() => '')])),
    traps: state.traps.filter((t) => t.owner === viewer),
    // người khác chỉ biết có ai đó đang chọn, không thấy ba món
    draft: state.draft && state.draft.seat !== viewer ? { ...state.draft, choices: [] } : state.draft,
  };
}

export function viewFor(state: MatchState, viewer: Viewer): PlayerView {
  const { rng: _rng, loot: _loot, ...rest } = state;
  return { ...conceal(rest, viewer), viewer };
}

/** Trạng thái đưa cho bot: vẫn chạy thử được `apply`, nhưng không đoán được xúc xắc, hộp hay bẫy. */
export function redactFor(state: MatchState, seat: Seat): MatchState {
  return { ...conceal(state, seat), rng: seedState(0), loot: seedState(1) };
}

const isTrap = (def: { effects: { op: string }[] } | undefined) => !!def?.effects.some((e) => e.op === 'place_trap');

/** Lọc sự kiện theo người xem, giữ nguyên số lượng và thứ tự. */
export function filterEvents<E extends GameEvent>(events: E[], viewer: Viewer): E[] {
  return events.map((e) => {
    if (e.type === 'item_changed' && e.seat !== viewer && e.victim !== viewer) return { ...e, itemId: null, fromItemId: null };
    if (e.type === 'inventory_revealed' && e.seat !== viewer) return { ...e, items: [] };
    if (e.type === 'traps_revealed' && e.seat !== viewer) return { ...e, tiles: [] };
    if (e.type === 'item_gained' && e.seat !== viewer) return { ...e, itemId: null };
    if (e.type === 'item_draft_created' && e.seat !== viewer) return { ...e, choices: [] };
    if (e.type === 'item_draft_selected' && e.seat !== viewer) return { ...e, itemId: null, replaced: null };
    if (e.type === 'item_replaced' && e.seat !== viewer) return { ...e, oldItemId: null, newItemId: null };
    if (e.type === 'item_discarded' && e.seat !== viewer) return { ...e, itemId: null };
    // đối thủ biết đã gài bẫy, không biết gài ở đâu
    if (e.type === 'skill_used' && e.seat !== viewer && isTrap(SKILLS[e.skillId])) return { ...e, target: undefined };
    if (e.type === 'item_used' && e.seat !== viewer && e.itemId && isTrap(ITEMS[e.itemId])) return { ...e, itemId: null, target: undefined };
    if ((e.type === 'trap_placed' || e.type === 'trap_expired') && e.seat !== viewer) return { type: 'hidden', ...('seq' in e ? { seq: e.seq } : {}) } as unknown as E;
    return e;
  });
}
