// Schema kiểm tra content pack. Chỉ dùng trong test/công cụ, không vào bundle game.
import { z } from 'zod';

const seat = z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]);
const point = z.tuple([z.number(), z.number()]);

export const ruleSchema = z.strictObject({
  preset: z.enum(['chuan-viet', 'nhanh']),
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

export const themeSchema = z.strictObject({
  id: z.string(),
  seats: z.array(z.strictObject({ color: hex, name: z.string(), pattern: z.string(), emblem: z.string(), patternInk: hex })).length(4),
  assets: z.strictObject({
    board: assetId, background: assetId, dice: assetId, piece: assetId, captureVfx: assetId,
    logo: assetId, icons: assetId, emblems: assetId, appIcon: assetId,
  }),
});
