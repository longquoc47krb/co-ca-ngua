// Băng lời bình đội: vào mờ, nảy quá đà, vệt sáng quét, huy hiệu đập nhịp, hạt bung, giữ, mờ ra. Không nhận chuột.
import { TEAM_TITLES } from '@ccn/engine';
import { TeamEmblem, TeamSprite, useTeamLook, useTeamAtlas } from './art';
import { TEAM_ANNOUNCE_MS, useTeamAnnounce } from './announce';

const SPARKS = Array.from({ length: 10 }, (_, i) => i);

export function TeamAnnouncer() {
  const a = useTeamAnnounce((s) => s.current);
  const shared = useTeamAtlas('announcerBanners');
  const variants = useTeamAtlas('identityVariants');
  const { def, art } = useTeamLook(a?.team ?? 0);
  if (!a) return null;
  const frame = `${a.id}_${art}`;
  // Bạch Hổ/Huyền Vũ có đủ bảy mẫu riêng ở ui.team_identity_variants; còn lại dùng atlas chung
  const atlasKey = variants?.frames[frame] ? 'identityVariants' : 'announcerBanners';
  const hasArt = !!(variants?.frames[frame] ?? shared?.frames[frame]);
  const loss = a.id === 'team_defeat';
  return (
    <div className={`team-ann ${loss ? 'loss' : ''}`} role="status" aria-live="assertive" style={{ ['--team' as string]: def.color, ['--ms' as string]: `${TEAM_ANNOUNCE_MS}ms` }} data-event={a.id}>
      <div key={a.key} className={`team-ann-card ${hasArt ? 'art' : 'plain'}`}>
        <TeamSprite atlas={atlasKey} frame={frame} className="team-ann-plate" />
        {!loss && <span className="team-ann-sweep" aria-hidden />}
        <div className="team-ann-text">
          <b>{TEAM_TITLES[a.id]}</b>
          {a.sub && <small>{a.sub}</small>}
        </div>
        <TeamEmblem team={a.team} className="team-ann-emblem" width={44} />
        {!loss && <span className="team-ann-sparks" aria-hidden>{SPARKS.map((i) => <i key={i} style={{ ['--a' as string]: `${i * 36}deg`, ['--d' as string]: `${i % 2 ? 54 : 78}px` }} />)}</span>}
      </div>
    </div>
  );
}
