// Schema kiểm tra content pack. Chỉ dùng trong test/công cụ, không vào bundle game.
import { z } from 'zod';

const seat = z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]);
const point = z.tuple([z.number(), z.number()]);

export const ruleSchema = z.strictObject({
  preset: z.enum(['chuan-viet', 'nhanh']),
  dice: z.union([z.literal(1), z.literal(2)]),
  mapId: z.string(),
  extraRolls: z.array(z.number().int().min(1).max(6)).min(1),
  spawnPairs: z.array(z.tuple([z.number().int().min(1).max(6), z.number().int().min(1).max(6)])),
  pairs: z.boolean(),
  homeBySum: z.boolean(),
  extraOnCapture: z.boolean(),
  spawnRolls: z.array(z.number().int().min(1).max(6)).min(1),
  blocking: z.boolean(),
  exactHome: z.boolean(),
  winMinStep: z.number().int().min(1),
  turnSeconds: z.number().int().positive(),
  maxMatchSeconds: z.number().int().positive().nullable(),
  stopOnFirstWinner: z.boolean(),
});

const player = z.strictObject({
  spawnIndex: z.number().int().min(0),
  spawn: z.string(),
  gate: z.string(),
  home: z.array(z.string()).min(1),
  homePos: z.array(point).min(1),
  yardPos: z.array(point).length(4),
});

export const mapSchema = z
  .strictObject({
    id: z.string(),
    name: z.string(),
    size: z.number().int().positive(),
    tiles: z.array(z.strictObject({ id: z.string(), type: z.enum(['normal', 'spawn', 'gate']), next: z.array(z.string()), pos: point, owner: seat.optional() })),
    players: z.strictObject({ 0: player, 1: player, 2: player, 3: player }),
    loopLength: z.number().int().positive(),
  })
  .superRefine((m, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: 'custom', message });
    if (m.tiles.length !== m.loopLength) fail('loopLength phải bằng số ô');
    for (const p of Object.values(m.players)) {
      if (m.tiles[p.spawnIndex]?.id !== p.spawn) fail(`spawnIndex không khớp ô ${p.spawn}`);
      if (m.tiles[(p.spawnIndex + m.loopLength - 1) % m.loopLength]?.id !== p.gate) fail(`cửa chuồng ${p.gate} phải ngay trước ô xuất quân`);
      if (p.home.length !== p.homePos.length) fail('home và homePos lệch số bậc');
    }
  });

const hex = z.string().regex(/^#[0-9a-f]{6}$/i);
const assetId = z.string().regex(/^(board|piece|character|prop|ui|vfx|background|audio)(\.[a-z0-9_]+)+$/);

const faceFit = z.strictObject({ x: z.number(), y: z.number(), scale: z.number().positive() });

export const themeSchema = z.strictObject({
  id: z.string(),
  seats: z.array(z.strictObject({ color: hex, name: z.string(), pattern: z.string(), emblem: z.string(), patternInk: hex, coat: z.string() })).length(4),
  outfits: z.array(z.strictObject({ id: z.string().regex(/^[a-z0-9_]+$/).max(32), name: z.string(), color: hex, asset: assetId, face: faceFit.optional() })),
  baseFace: faceFit,
  fx: z.record(z.string(), assetId),
  assets: z.strictObject({
    board: assetId, background: assetId, dice: assetId, piece: assetId, captureVfx: assetId, skillVfx: assetId, shieldVfx: assetId, skillIcons: assetId,
    itemIcons: assetId, emotes: assetId, emoteOverlay: assetId, itemBox: assetId, trap: assetId,
    tilePath: assetId, tileSpawn: assetId, tileGate: assetId, tileHome: assetId, yard: assetId, centerEmblem: assetId, cornerDecor: assetId,
    logo: assetId, icons: assetId, emblems: assetId, appIcon: assetId,
    lobbyBackground: assetId, navIcons: assetId, lobbyArt: assetId, victoryArt: assetId, cutinFrame: assetId,
  }),
});

export const skillSchema = z.strictObject({
  id: z.string().regex(/^skill\.[a-z0-9_]+$/),
  name: z.string(),
  description: z.string(),
  activation: z.strictObject({ phase: z.enum(['pre_roll', 'post_roll']), cooldownTurns: z.number().int().min(1) }),
  target: z.enum(['self', 'own_piece', 'enemy_piece', 'swap', 'face']),
  effects: z.array(z.discriminatedUnion('op', [
    z.strictObject({ op: z.literal('modify_die'), amount: z.number().int().min(1).max(3) }),
    z.strictObject({ op: z.literal('reroll_die') }),
    z.strictObject({ op: z.literal('shield'), turns: z.number().int().min(1) }),
    z.strictObject({ op: z.literal('move_by'), steps: z.number().int().max(-1) }),
    z.strictObject({ op: z.literal('place_trap'), back: z.number().int().min(1) }),
    z.strictObject({ op: z.literal('swap'), range: z.number().int().min(1) }),
    z.strictObject({ op: z.literal('reverse') }),
    z.strictObject({ op: z.literal('sleep'), turns: z.number().int().min(1) }),
    z.strictObject({ op: z.literal('choose_die') }),
  ])).min(1),
  ai: z.strictObject({ min: z.number() }),
  presentation: z.strictObject({ fx: z.string(), icon: z.string(), fallback: z.string() }),
});

export const itemSchema = skillSchema.extend({
  id: z.string().regex(/^item\.[a-z0-9_]+$/),
  activation: z.strictObject({ phase: z.enum(['pre_roll', 'post_roll']) }),
});

export const itemRulesSchema = z.strictObject({
  capacity: z.number().int().min(1).max(4),
  boxes: z.number().int().min(1),
  respawnTurns: z.number().int().min(1),
});

export const characterSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  color: z.string().regex(/^#[0-9a-f]{6}$/),
  skill: z.string(),
  assets: z.strictObject({ portrait: assetId, cutin: assetId }),
});
