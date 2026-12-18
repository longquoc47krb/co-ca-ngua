// Định dạng content pack. Gói này chỉ chứa dữ liệu + kiểu, không phụ thuộc gói nào khác.

export type Seat = 0 | 1 | 2 | 3;
export type RulePreset = 'chuan-viet' | 'nhanh';

/** Mọi biến thể luật đi qua RuleConfig — không rẽ nhánh theo chế độ trong mã. */
export interface RuleConfig {
  preset: RulePreset;
  dice: 1 | 2; // số viên xúc xắc
  mapId: string;
  spawnRolls: number[]; // 1 viên: số cho phép ra quân
  extraRolls: number[]; // 1 viên: số được thêm lượt (2 viên: ra đôi)
  spawnPairs: [number, number][]; // 2 viên: cặp ra quân được, ngoài việc ra đôi
  pairs: boolean; // hai quân cùng màu được đứng chung ô và không bị đá
  homeBySum: boolean; // 2 viên: vào chuồng và leo bậc chỉ bằng tổng
  extraOnCapture: boolean; // đá được quân thì được tung thêm
  blocking: boolean; // luật chặn (không nhảy qua quân)
  exactHome: boolean; // lên chuồng đúng bậc n+1
  winMinStep: number; // bậc nhỏ nhất được tính khi thắng
  turnSeconds: number;
  maxMatchSeconds: number | null;
  stopOnFirstWinner: boolean;
}

export type TileType = 'normal' | 'spawn' | 'gate';

export interface TileDef {
  id: string;
  type: TileType;
  next: string[];
  pos: [number, number]; // toạ độ lưới để client dựng cảnh
  owner?: Seat; // chủ của ô xuất quân / cửa chuồng
}

export interface PlayerMapDef {
  spawnIndex: number; // chỉ số ô vòng của ô xuất quân (prog = 0)
  spawn: string;
  gate: string;
  home: string[]; // các bậc chuồng
  homePos: [number, number][];
  yardPos: [number, number][]; // 4 ô chuồng
}

export interface MapDef {
  id: string;
  name: string;
  size: number; // cạnh lưới
  tiles: TileDef[];
  players: Record<Seat, PlayerMapDef>;
  loopLength: number;
}

/** Áo khoác của ngựa cơ bản: chỉ đổi hình, không đổi luật. `color` tô vùng mask (thân áo + men đế). */
/** Đặt lớp nét mặt dùng chung lên sprite 512: điểm (px, py) rơi vào (x + px·scale, y + py·scale). */
export interface FaceFit { x: number; y: number; scale: number }

export interface OutfitDef {
  id: string;
  /** đầu ngựa lệch so với đầu chuẩn; bỏ trống = đúng chuẩn */
  face?: FaceFit;
  name: string;
  color: string;
  asset: string;
}

export interface ThemeDef {
  id: string;
  seats: { color: string; name: string; pattern: string; emblem: string; patternInk: string; coat: string }[];
  outfits: OutfitDef[];
  /** vị trí đầu của ngựa mặc định */
  baseFace: FaceFit;
  /** tên hiệu ứng (`presentation.fx`) → spritesheet; chưa có asset thì vẽ bằng code */
  fx: Record<string, string>;
  /** vai trò hiển thị → Asset ID */
  assets: Record<'board' | 'background' | 'dice' | 'piece' | 'captureVfx' | 'skillVfx' | 'shieldVfx' | 'skillIcons' | 'itemIcons' | 'emotes' | 'emoteOverlay' | 'itemBox' | 'trap' | 'tilePath' | 'tileSpawn' | 'tileGate' | 'tileHome' | 'yard' | 'centerEmblem' | 'cornerDecor' | 'logo' | 'icons' | 'emblems' | 'appIcon' | 'lobbyBackground' | 'navIcons' | 'lobbyArt' | 'victoryArt' | 'cutinFrame', string>;
}

export type SkillOp =
  | { op: 'modify_die'; amount: number }
  | { op: 'reroll_die' }
  | { op: 'shield'; turns: number }
  | { op: 'move_by'; steps: number }
  | { op: 'place_trap'; back: number }
  | { op: 'swap'; range: number } // chỉ đổi với quân đối thủ phía trước, cách tối đa `range` ô
  | { op: 'reverse' }
  | { op: 'sleep'; turns: number }
  | { op: 'choose_die' };

/** Kỹ năng chủ động: nhiều nhất một lần mỗi lượt, hồi theo số lượt của chính mình. */
export interface SkillDef extends AbilityDef {
  activation: { phase: 'pre_roll' | 'post_roll'; cooldownTurns: number };
}

/** Vật phẩm dùng một lần, nhiều nhất một cái mỗi lượt. */
export type ItemDef = AbilityDef;

export interface ItemRules {
  capacity: number; // số vật phẩm giữ tối đa
  boxes: number; // số hộp trên bàn cùng lúc
  respawnTurns: number; // số lượt trước khi hộp mới xuất hiện
}

/** Phần chung của kỹ năng và vật phẩm. */
export interface AbilityDef {
  id: string;
  name: string;
  description: string;
  activation: { phase: 'pre_roll' | 'post_roll' };
  /** `swap`: chọn quân mình rồi quân đối thủ; `face`: chọn mặt cho từng viên xúc xắc */
  target: 'self' | 'own_piece' | 'enemy_piece' | 'swap' | 'face';
  effects: SkillOp[];
  /** ngưỡng lợi ích để bot quyết định dùng */
  ai: { min: number };
  presentation: { fx: string; icon: string; fallback: string };
}

export interface CharacterDef {
  id: string;
  name: string;
  color: string; // màu nguyên tố, dùng khi chưa có chân dung
  skill: string;
  assets: { portrait: string; cutin: string };
}
