import type { MatchState, PlayerView, Seat } from './types';

/** Góc nhìn công khai của một ghế. V1 không có thông tin ẩn nên chỉ bỏ trạng thái RNG. */
export function viewFor(state: MatchState, viewer: Seat | 'spectator'): PlayerView {
  const { rng: _rng, ...rest } = state;
  return { ...rest, viewer };
}
