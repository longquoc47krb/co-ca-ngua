// Hình của chế độ 2v2 lấy từ các atlas khai trong teams.json (không nằm trong theme nên không tải cho người chơi khác chế độ).
import { atlasCss } from '@ccn/assets';
import { TEAMS, TEAM_ASSETS, teamArtOf, teamIdentityOf, type TeamDef } from '@ccn/engine';
import type { CSSProperties, ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { assets, assetsReady, useAtlas } from '../assets';
import { useGame } from '../store';

export type TeamAtlas = keyof typeof TEAM_ASSETS;
/** Danh tính (Tứ Linh) đã chọn của hai đội: từ trận đang chơi, không thì từ phòng. */
export const useChosenIdentities = () => useGame((s) => (s.match ? s.match.teamEmblems : s.room?.settings.teamEmblems) ?? undefined);

/** Danh tính của đội ở ô `team`: id Tứ Linh, định nghĩa (tên, màu), và bộ hình đã có asset (`art`: rồng/phượng). */
export function teamLook(team: number, chosen?: readonly (string | null | undefined)[] | null): { id: string; def: TeamDef; art: string } {
  const id = teamIdentityOf(team, chosen);
  return { id, def: TEAMS[id], art: teamArtOf(team, chosen) };
}
export function useTeamLook(team: number) {
  const chosen = useChosenIdentities();
  return teamLook(team, chosen);
}
/** Giữ tên cũ: khóa bộ hình (rồng/phượng) của đội ở ô `team`, theo lựa chọn hiện tại. */
export const useArt = (team: number) => useTeamLook(team).art;

/** Atlas tùy chọn: chưa có trong manifest thì không tải và không cảnh báo, nơi dùng vẽ bằng CSS. */
export function useTeamAtlas(key: TeamAtlas) {
  const id = TEAM_ASSETS[key];
  return useAtlas(assets.get(id) ? id : '');
}

/** Một frame của atlas đội, kích thước theo `width` (chiều cao theo tỉ lệ frame). Không có frame thì vẽ `children`. */
export function TeamSprite({ atlas, frame, width, className = '', style, children }: { atlas: TeamAtlas; frame: string; width?: number | string; className?: string; style?: CSSProperties; children?: ReactNode }) {
  const sheet = useTeamAtlas(atlas);
  const f = sheet?.frames[frame];
  if (!sheet || !f) return <>{children}</>;
  const css = atlasCss(f, sheet);
  return <span aria-hidden className={`tsprite ${className}`} style={{ width, aspectRatio: `${f.w} / ${f.h}`, backgroundImage: `url(${sheet.url})`, backgroundSize: css.size, backgroundPosition: css.position, ...style }} />;
}

/** Biểu tượng đại diện của đội: hình Tứ Linh nếu asset có sẵn, không thì huy hiệu rồng/phượng mặc định, không thì chữ. */
export function TeamEmblem({ team, width, className = '' }: { team: number; width: number; className?: string }) {
  const { id, art } = useTeamLook(team);
  const base = <TeamSprite atlas="emblems" frame={`${art}_s`} width={width} className={className} />;
  return <TeamSprite atlas="fourSymbols" frame={id} width={width} className={className}>{base}</TeamSprite>;
}
/** Lựa chọn thô (null = mặc định), dùng cho ô chọn ở phòng chờ. */
export const useTeamEmblemId = (team: number): string | null => useGame((s) => (s.match ? s.match.teamEmblems : s.room?.settings.teamEmblems)?.[team % 2] ?? null);

/** Nền màn thắng của đội (ui.team_victory_bg, một ảnh cho mỗi bộ hình rồng/phượng). Chưa có asset thì null. */
export function useVictoryBg(art: string): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    const id = TEAM_ASSETS.victoryBg;
    void assetsReady().then(async () => {
      if (!assets.get(id)) return;
      const urls = await assets.load(id, (f) => {
        const m = new Map<string, string>();
        f.entry.files.forEach((file, i) => m.set((file.path.split('/').pop() ?? '').replace(/\.[^.]+$/, ''), URL.createObjectURL(new Blob([f.bytes('main', i)], { type: 'image/webp' }))));
        return m;
      }, 'team-victory-bg').catch(() => null);
      if (live) setUrl(urls?.get(`bg_${art}`) ?? null);
    });
    return () => { live = false; };
  }, [art]);
  return url;
}
