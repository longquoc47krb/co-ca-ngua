// Tiếng ngựa hí: mỗi lúc chỉ một tiếng. Tiếng quan trọng hơn ngắt tiếng đang vang, còn lại thì bỏ qua.
export const NEIGHS = {
  spawn: { clip: 'neigh_spawn', priority: 1, seconds: 0.9 },
  skill: { clip: 'neigh_skill', priority: 1, seconds: 0.7 },
  capture: { clip: 'neigh_capture', priority: 2, seconds: 0.8 },
  home: { clip: 'neigh_home', priority: 2, seconds: 1.1 },
  level_up: { clip: 'neigh_level_up', priority: 3, seconds: 1.4 },
} as const;
export type Neigh = keyof typeof NEIGHS;

export function neighGate() {
  let until = 0, priority = 0;
  /** `now` tính bằng giây. true = được hí. */
  return (kind: Neigh, now: number): boolean => {
    const n = NEIGHS[kind];
    if (now < until && n.priority <= priority) return false;
    until = now + n.seconds; priority = n.priority;
    return true;
  };
}
