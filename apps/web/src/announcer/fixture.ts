// CHỈ DEV (chỉ DebugPanel nhập tệp này): đọc thẳng lớp nguồn A27 để xem bố cục trước khi Codex đóng gói runtime.
import type { Fixture, LayerName } from './art';

const files = import.meta.glob('../../../../assets/source/A27/v2/{combo,special}/*/{aura,particles,wing_left,wing_right,emblem,backplate,gemstone}.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const NAMES: Record<LayerName, string> = { aura: 'aura', particles: 'particles', wingLeft: 'wing_left', wingRight: 'wing_right', emblem: 'emblem', backplate: 'backplate', gemstone: 'gemstone' };

export const sourceFixture: Fixture = (id) => {
  const entries = Object.entries(NAMES).map(([layer, file]) => [layer, Object.entries(files).find(([path]) => path.endsWith(`/${id}/${file}.webp`))?.[1]] as const);
  return entries.every(([, url]) => url) ? (Object.fromEntries(entries) as Record<LayerName, string>) : null;
};
