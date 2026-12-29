import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { getGfx, setGfx, type Gfx } from './quality';
import { ARENAS, TEAMS, TEAM_ORDER, arenaId, teamIdentityOf, type ArenaDef } from '@ccn/engine';
import { atlasCss } from '@ccn/assets';
import { CHARACTERS } from '@ccn/engine';
import { useAtlas, useImage, useItemArt, useSkillArt, type Atlas } from './assets';
import { useAudioSettings } from './audioSettings';
import { useCinematicSettings, type CinematicMode, type Motion } from './cinematic/settings';
import { useLooks } from './looks';
import { useGame } from './store';
import { useTeamAtlas, useTeamLook } from './team/art';
import { SEAT_PATTERN, THEME } from './theme';

export function Modal({ title, children, onClose, wide, className = '' }: { title: string; children: ReactNode; onClose?: () => void; wide?: boolean; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    // Esc đóng hộp trên cùng
    const key = (e: KeyboardEvent) => {
      const all = document.querySelectorAll('.modal');
      if (e.key !== 'Escape' || all[all.length - 1] !== ref.current) return;
      e.preventDefault();
      close.current?.();
    };
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('keydown', key); back?.focus(); };
  }, []);
  return (
    <div className="modal-back" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}>
      <div ref={ref} tabIndex={-1} className={`modal ${wide ? 'wide' : ''} ${className}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head"><h2 className="title-pill">{title}</h2>{onClose && <button className="x icon-btn" onClick={onClose} aria-label="Đóng"><Glyph name="close" /></button>}</div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

// icon vẽ tạm cho tới khi có atlas điều hướng của Codex
const GLYPHS: Record<string, string> = {
  back: 'M19 12H6M11 6l-6 6 6 6', next: 'M5 12h13M13 6l6 6-6 6', plus: 'M12 5v14M5 12h14', check: 'M5 13l4 4 10-10',
  close: 'M6 6l12 12M18 6L6 18', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', shirt: 'M8 4L3 8l2 4 2-1v9h10v-9l2 1 2-4-5-4c-1 3-7 3-8 0z', palette: 'M12 3a9 9 0 1 0 0 18c1.6 0 2.2-1 1.6-2.1-.6-1.2.2-2.4 1.6-2.4H17a4 4 0 0 0 4-4c0-5-4-9.5-9-9.5zM7.5 11h.01M10 7.5h.01M14.5 7.5h.01M17 11h.01',
  edit: 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4', rules: 'M7 4h11v14a2 2 0 01-2 2H5a2 2 0 002-2zM10 9h5M10 13h5', history: 'M6 4h12v16H6zM9 9h6M9 13h6M9 17h4',
  profile: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c1-8 15-8 16 0', users: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2 20c0-7 14-7 14 0M16 4.5a3.5 3.5 0 010 6.5M18 14c3 1 4 3 4 6',
  lock: 'M6 11h12v9H6zM8 11V8a4 4 0 018 0v3', settings: 'M12 9a3 3 0 100 6 3 3 0 000-6zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
  chat: 'M4 5h16v11H10l-5 4v-4H4zM8 10.5h.01M12 10.5h.01M16 10.5h.01', info: 'M12 11v6M12 7h.01M12 3a9 9 0 100 18 9 9 0 000-18z', exit: 'M14 4h5v16h-5M4 12h11M11 8l4 4-4 4',
  refresh: 'M20 11a8 8 0 10-2 6M20 5v6h-6', dice: 'M5 5h14v14H5zM9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01', crown: 'M4 18h16M4 18L3 7l5 4 4-6 4 6 5-4-1 11',
  bolt: 'M13 3L5 14h6l-1 7 8-11h-6z', gift: 'M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7C7 7 7 2 12 7c5-5 5 0 0 0', flag: 'M5 21V4M5 5h13l-3 4 3 4H5',
  stats: 'M4 20h16M7 20v-7M12 20V6M17 20v-10', shop: 'M3 4h2l2 11h11l2-8H6M9 20h.01M17 20h.01', smile: 'M12 3a9 9 0 100 18 9 9 0 000-18zM8 14c2 3 6 3 8 0M9 9h.01M15 9h.01',
};
export function Glyph({ name }: { name: string }) {
  const sheet = useAtlas(THEME.assets.navIcons);
  if (sheet?.frames[name]) return <AtlasMask sheet={sheet} frame={name} size="1.3em" />;
  return (
    <svg className="glyph" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d={GLYPHS[name]} />
    </svg>
  );
}

/** Tranh trong một atlas; chưa có asset thì dùng `children` làm hình tạm. */
export function Art({ from, frame, className, children }: { from: string; frame: string; className?: string; children?: ReactNode }) {
  const sheet = useAtlas(from);
  const f = sheet?.frames[frame];
  if (!sheet || !f) return <>{children}</>;
  const css = atlasCss(f, sheet);
  return <span aria-hidden className={`art ${className ?? ''}`} style={{ aspectRatio: `${f.w} / ${f.h}`, backgroundImage: `url(${sheet.url})`, backgroundSize: css.size, backgroundPosition: css.position }} />;
}

/** Khung màn hình: thanh trên, nội dung cuộn được, thanh nút chính luôn hiện ở đáy. */
export function Screen({ title, onTitleTap, onBack, backLabel = 'Quay lại', action, footer, children, className = '' }: { title: string; onTitleTap?: () => void; onBack: () => void; backLabel?: string; action?: ReactNode; footer?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={`screen ${className}`}>
      <header className="screen-head">
        <button className="icon-btn" aria-label={backLabel} title={backLabel} onClick={onBack}><Glyph name="back" /></button>
        <h1 className={`title-pill ${onTitleTap ? 'tappable' : ''}`} onClick={onTitleTap}>{title}</h1>
        <span className="head-action">{action}</span>
      </header>
      <main className="screen-body">{children}</main>
      {footer && <footer className="screen-foot">{footer}</footer>}
    </div>
  );
}

const MODES: [CinematicMode, string, string][] = [['full', 'Đầy đủ', 'Cảnh tuyệt chiêu khoảng 2 giây'], ['quick', 'Rút gọn', 'Khoảng 1,2 giây']];
/** Cài đặt cut-in kỹ năng: chỉ ảnh hưởng máy của bạn, không đổi tốc độ hay kết quả của người khác. */
export function CinematicSettings() {
  const { mode, skillSfx, skillVolume, set } = useCinematicSettings();
  return (
    <fieldset className="cin-settings">
      <legend>Cảnh tuyệt chiêu</legend>
      <div className="row" role="radiogroup" aria-label="Chế độ cảnh tuyệt chiêu">
        {MODES.map(([id, name, hint]) => (
          <button key={id} type="button" role="radio" aria-checked={mode === id} title={hint} className={`btn ${mode === id ? 'primary' : 'ghost'}`} onClick={() => set({ mode: id })}>{name}</button>
        ))}
      </div>
      <label className="row"><input type="checkbox" checked={skillSfx} onChange={(e) => set({ skillSfx: e.target.checked })} /> Âm thanh tuyệt chiêu</label>
      <label className="row">Âm lượng <input type="range" min={0} max={1} step={0.1} value={skillVolume} disabled={!skillSfx} onChange={(e) => set({ skillVolume: Number(e.target.value) })} aria-label="Âm lượng tuyệt chiêu" /></label>
    </fieldset>
  );
}

/** Mọi cài đặt của người chơi; mở được từ màn chào, trang chủ và thanh công cụ. */
/** Ghi công nhạc nền theo giấy phép CC BY 4.0 của bài "Hyperfun" (audio.music v5). */
export const MUSIC_CREDIT = {
  title: 'Hyperfun',
  author: 'Kevin MacLeod',
  site: 'incompetech.com',
  siteUrl: 'https://incompetech.com/music/royalty-free/index.html?Search=Search&isrc=USUAN1400038',
  license: 'Creative Commons: Attribution 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  note: 'Edited and looped for Cờ Cá Ngựa.',
};

export function CreditsPanel() {
  const c = MUSIC_CREDIT;
  return (
    <fieldset className="cin-settings credits">
      <legend>Bản quyền nhạc nền</legend>
      <p>
        "{c.title}" — {c.author} (<a href={c.siteUrl} target="_blank" rel="noopener noreferrer">{c.site}</a>)<br />
        Licensed under {c.license}<br />
        <a href={c.licenseUrl} target="_blank" rel="noopener noreferrer">{c.licenseUrl}</a><br />
        {c.note}
      </p>
    </fieldset>
  );
}

export function SettingsModal({ onClose }: { onClose: () => void }) {
  return <Modal title="Cài đặt" onClose={onClose}><AudioPanel /><MotionPanel /><GfxPanel /><CinematicSettings /><CreditsPanel /></Modal>;
}

export function SoundButton() {
  const on = useGame((s) => s.ui.sound);
  const [open, setOpen] = useState(false);
  const label = on ? 'Tắt âm thanh' : 'Bật âm thanh';
  return (
    <>
      <button className="icon-btn" aria-label={label} title={label} onClick={() => useGame.getState().setUi({ sound: !on })} onContextMenu={(e) => { e.preventDefault(); setOpen(true); }} onDoubleClick={() => setOpen(true)}>
        <Icon key={String(on)} name={on ? 'sound_on' : 'sound_off'} fallback={on ? 'Âm' : 'Tắt'} />
      </button>
      <button className="icon-btn" aria-label="Chỉnh âm lượng" title="Chỉnh âm lượng" onClick={() => setOpen(true)}><Glyph name="settings" /></button>
      {open && <SettingsModal onClose={() => setOpen(false)} />}
    </>
  );
}

/** Giảm chuyển động: theo hệ điều hành, luôn giảm, hoặc luôn đầy đủ. Cut-in và băng rôn vẫn hiện, chỉ bớt hoạt ảnh. */
export function MotionPanel() {
  const { motion, screenShake, set } = useCinematicSettings();
  const opts: [Motion, string][] = [['auto', 'Theo thiết bị'], ['reduce', 'Giảm chuyển động'], ['full', 'Đầy đủ']];
  return (
    <fieldset className="cin-settings">
      <legend>Chuyển động</legend>
      <div className="row wrap" role="radiogroup" aria-label="Chế độ chuyển động">
        {opts.map(([id, name]) => <button key={id} type="button" role="radio" aria-checked={motion === id} className={`btn ${motion === id ? 'primary' : 'ghost'}`} onClick={() => set({ motion: id })}>{name}</button>)}
      </div>
      <label className="row"><input type="checkbox" checked={screenShake} onChange={(e) => set({ screenShake: e.target.checked })} /> Rung bàn cờ khi có combo lớn</label>
    </fieldset>
  );
}

/** Đồ họa: máy yếu chọn Thấp (tắt bóng đổ và khử răng cưa, 30 khung/giây, ít hạt). Áp dụng từ trận sau. */
export function GfxPanel() {
  const [g, setG] = useState(getGfx());
  const opts: [Gfx, string][] = [['auto', 'Tự động'], ['low', 'Thấp (máy yếu)'], ['high', 'Cao']];
  return (
    <fieldset className="cin-settings">
      <legend>Đồ họa</legend>
      <div className="row wrap" role="radiogroup" aria-label="Chất lượng đồ họa">
        {opts.map(([id, name]) => <button key={id} type="button" role="radio" aria-checked={g === id} className={`btn ${g === id ? 'primary' : 'ghost'}`} onClick={() => { setGfx(id); setG(id); }}>{name}</button>)}
      </div>
      <small>Có hiệu lực ngay. Tự động sẽ hạ chất lượng khi máy giật.</small>
    </fieldset>
  );
}

/** Âm lượng tổng, nhạc nền, hiệu ứng: lưu trên máy này. */
export function AudioPanel() {
  const a = useAudioSettings();
  const rows: [string, 'master' | 'music' | 'sfx' | 'voice', 'musicOn' | 'sfxOn' | 'voiceOn' | null][] = [['Âm lượng chung', 'master', null], ['Nhạc nền', 'music', 'musicOn'], ['Hiệu ứng', 'sfx', 'sfxOn'], ['Giọng thông báo', 'voice', 'voiceOn']];
  return (
    <fieldset className="cin-settings">
      <legend>Âm thanh</legend>
      {rows.map(([name, k, on]) => (
        <label className="row" key={k}>
          {on && <input type="checkbox" checked={a[on]} onChange={(e) => a.set({ [on]: e.target.checked })} aria-label={`Bật ${name.toLowerCase()}`} />}
          {name}
          <input type="range" min={0} max={1} step={0.05} value={a[k]} disabled={on ? !a[on] : false} onChange={(e) => a.set({ [k]: Number(e.target.value) })} aria-label={name} />
          <span>{Math.round(a[k] * 100)}%</span>
        </label>
      ))}
    </fieldset>
  );
}

/** Hàng bật/tắt: nhãn bên trái, công tắc bên phải. */
export function Toggle({ label, icon, checked, onChange, disabled }: { label: string; icon: string; checked: boolean; onChange: (on: boolean) => void; disabled?: boolean }) {
  return (
    <label className="setting">
      <Glyph name={icon} /><span className="grow">{label}</span>
      <input type="checkbox" className="switch" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

/** Hàng chọn một giá trị. */
export function Setting({ label, icon, value, onChange, disabled, children }: { label: string; icon: string; value: string | number; onChange: (v: string) => void; disabled?: boolean; children: ReactNode }) {
  return (
    <label className="setting">
      <Glyph name={icon} /><span className="grow">{label}</span>
      <select value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>{children}</select>
    </label>
  );
}

/** Ảnh xem trước ghép từ ba lớp nền của bản đồ; bản đồ không có nền thì dùng nền chung. */
function ArenaThumb({ arena }: { arena: ArenaDef }) {
  const layers = arena.scene?.layers;
  const far = useImage(layers?.far ?? THEME.assets.background), mid = useImage(layers?.mid ?? ''), fore = useImage(layers?.fore ?? '');
  return (
    <span className="arena-thumb" aria-hidden>
      {[far, mid, fore].map((url, i) => url && <img key={i} src={url} alt="" />)}
    </span>
  );
}

/** Chọn bản đồ (cảnh chơi) qua ảnh xem trước. */
export function ArenaSetting({ value, onChange, disabled }: { value: string; onChange: (id: string) => void; disabled?: boolean }) {
  const name = useId();
  return (
    <fieldset className="arena-picker" disabled={disabled}>
      <legend><Glyph name="rules" />Bản đồ</legend>
      <div className="arena-list">
        {Object.values(ARENAS).map((a) => (
          <label key={a.id} className="arena-card">
            <input type="radio" name={name} value={a.id} checked={a.id === arenaId(value)} onChange={() => onChange(a.id)} />
            <ArenaThumb arena={a} />
            <span className="arena-name">{a.name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function RuleSettings({ mode, dice, teams, onMode, onDice, onTeams, disabled }: { mode: GameMode; dice: 1 | 2; teams: boolean; onMode: (m: GameMode) => void; onDice: (d: 1 | 2) => void; onTeams: (t: boolean) => void; disabled?: boolean }) {
  return (
    <>
      <Choice label="Chế độ chơi" icon="rules" value={mode} disabled={disabled} onChange={(v) => onMode(v as GameMode)}
        options={(Object.keys(MODE_LABEL) as GameMode[]).map((k) => ({ value: k, label: MODE_LABEL[k], frame: k.replace('-', '_') }))} />
      <Setting label="Xúc xắc" icon="dice" value={dice} disabled={disabled} onChange={(v) => onDice(Number(v) as 1 | 2)}>
        <option value={1}>{DICE_LABEL[1]}</option>
        <option value={2}>{DICE_LABEL[2]}</option>
      </Setting>
      <Choice label="Hình thức" icon="users" value={teams ? 'team' : 'solo'} disabled={disabled} onChange={(v) => onTeams(v === 'team')}
        options={[{ value: 'solo', label: 'Cá nhân', frame: 'ca_nhan' }, { value: 'team', label: 'Đồng đội 2v2', frame: 'dong_doi' }]} />
      {teams && <p className="hint">{TEAM_HELP}</p>}
    </>
  );
}

export type PlayShape = '1v1' | 'ffa' | '2v2';
export const shapeOf = (teams: boolean, maxPlayers: number): PlayShape => (teams ? '2v2' : maxPlayers === 2 ? '1v1' : 'ffa');
/** Ba thẻ chế độ: 1v1 đấu đơn, 4 người đấu tự do, 2v2 đấu đồng đội. */
export function PlayModeCards({ teams, maxPlayers, disabled, onChange }: { teams: boolean; maxPlayers: number; disabled?: boolean; onChange: (v: { teams: boolean; maxPlayers: number }) => void }) {
  const value = shapeOf(teams, maxPlayers);
  const cards: { id: PlayShape; title: string; sub: string; next: { teams: boolean; maxPlayers: number } }[] = [
    { id: '1v1', title: '1v1', sub: 'Đấu đơn', next: { teams: false, maxPlayers: 2 } },
    { id: 'ffa', title: '4 người', sub: 'Đấu tự do', next: { teams: false, maxPlayers: maxPlayers > 2 && !teams ? maxPlayers : 4 } },
    { id: '2v2', title: '2v2', sub: 'Đấu đồng đội', next: { teams: true, maxPlayers: 4 } },
  ];
  return (
    <div className="mode-cards" role="radiogroup" aria-label="Hình thức trận">
      {cards.map((c) => (
        <button key={c.id} type="button" role="radio" aria-checked={value === c.id} disabled={disabled} className={`mode-card ${value === c.id ? 'on' : ''}`} onClick={() => onChange(c.next)}>
          <Glyph name="users" /><b>{c.title}</b><small>{c.sub}</small>
        </button>
      ))}
    </div>
  );
}

/** Chọn một trong vài giá trị bằng nút radio có ảnh; chưa có atlas thì dùng ô chọn thường. */
function Choice({ label, icon, value, options, onChange, disabled }: { label: string; icon: string; value: string; options: { value: string; label: string; frame: string }[]; onChange: (v: string) => void; disabled?: boolean }) {
  const sheet = useAtlas(THEME.assets.modeIcons);
  if (!sheet || !options.every((o) => sheet.frames[o.frame])) {
    return (
      <Setting label={label} icon={icon} value={value} disabled={disabled} onChange={onChange}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </Setting>
    );
  }
  // một nhóm radio chỉ có một điểm dừng Tab, mũi tên đổi lựa chọn
  const onKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!step || disabled) return;
    e.preventDefault();
    const next = (options.findIndex((o) => o.value === value) + step + options.length) % options.length;
    onChange(options[next].value);
    (e.currentTarget.children[next] as HTMLElement).focus();
  };
  return (
    <div className="choice">
      <span className="choice-label"><Glyph name={icon} /> {label}</span>
      <div className="choice-row" role="radiogroup" aria-label={label} onKeyDown={onKey}>
        {options.map((o) => (
          <button key={o.value} type="button" role="radio" aria-checked={o.value === value} tabIndex={o.value === value ? 0 : -1} disabled={disabled} onClick={() => onChange(o.value)}>
            <Art from={THEME.assets.modeIcons} frame={o.frame} className="choice-art" />
            <span>{o.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Huy hiệu đội (ghế đối diện cùng đội); thiếu asset thì là nhãn chữ. */
export function TeamBadge({ seat, size = 20 }: { seat: number; size?: number }) {
  const team = seat % 2;
  const name = useTeamNames()[team];
  const { id: identity } = useTeamLook(team);
  const four = useTeamAtlas('fourSymbols');
  const sheet = useAtlas(THEME.assets.teamBadges);
  const cf = four?.frames[identity];
  if (four && cf) {
    const c = atlasCss(cf, four);
    return <span className={`team-chip art t${team}`} role="img" aria-label={name} title={name} style={{ width: size, height: size, backgroundImage: `url(${four.url})`, backgroundSize: c.size, backgroundPosition: c.position }} />;
  }
  const f = sheet?.frames[team ? 'team_b' : 'team_a'];
  if (!sheet || !f) return <span className={`team-chip t${team}`}>{name}</span>;
  const css = atlasCss(f, sheet);
  return <span className={`team-chip art t${team}`} role="img" aria-label={name} title={name}
    style={{ width: size, height: size, backgroundImage: `url(${sheet.url})`, backgroundSize: css.size, backgroundPosition: css.position }} />;
}

/** Một khung atlas đơn sắc, tô bằng màu chữ hiện tại (hoặc color). */
function AtlasMask({ sheet, frame, size, color }: { sheet: Atlas; frame: string; size: string | number; color?: string }) {
  const css = atlasCss(sheet.frames[frame], sheet);
  const image = `url(${sheet.url})`;
  return (
    <span className="atlas-mask" aria-hidden style={{
      width: size, height: size, backgroundColor: color ?? 'currentColor',
      maskImage: image, WebkitMaskImage: image, maskSize: css.size, WebkitMaskSize: css.size, maskPosition: css.position, WebkitMaskPosition: css.position,
    }} />
  );
}

/** `alt`: atlas thứ hai tìm khi atlas chính không có frame (vd icon vật phẩm nằm ở hai atlas). */
export function Icon({ name, fallback, from = THEME.assets.icons, alt }: { name: string; fallback: string; from?: string; alt?: string }) {
  const sheet = useAtlas(from);
  const second = useAtlas(alt ?? '');
  const use = sheet?.frames[name] ? sheet : second?.frames[name] ? second : null;
  return use ? <AtlasMask sheet={use} frame={name} size="1.25em" /> : <span aria-hidden>{fallback}</span>;
}

/** Tranh vật phẩm màu đầy đủ; chưa có asset thì quay về icon mask cũ. */
export function ItemIcon({ item, size = '128' }: { item: { id: string; presentation: { icon: string; fallback: string } }; size?: '128' | '256' }) {
  const art = useItemArt();
  const url = art?.url(item.id, size);
  return url ? <img className="item-art" src={url} alt="" draggable={false} /> : <Icon from={THEME.assets.itemIcons} alt={THEME.assets.itemIconsB} name={item.presentation.icon} fallback={item.presentation.fallback} />;
}

/** Tranh kỹ năng màu; thiếu asset (vd. Lôi Kích thử nghiệm) thì dùng icon mask cũ. */
export function SkillIcon({ skill, size = '128' }: { skill: { id: string; presentation: { icon: string; fallback: string; art?: string } }; size?: '128' | '256' }) {
  const art = useSkillArt();
  // kỹ năng mới mượn tranh của kỹ năng cũ cùng nhân vật qua `presentation.art` cho tới khi có tranh riêng (A20)
  const url = art?.url(skill.presentation.art ?? skill.id, size);
  return url ? <img className="skill-art" src={url} alt="" draggable={false} /> : <Icon from={THEME.assets.skillIcons} name={skill.presentation.icon} fallback={skill.presentation.fallback} />;
}

/** Chấm màu + họa tiết riêng để người mù màu phân biệt */
/** Biểu cảm gửi trong phòng: hình màu từ atlas, chưa có asset thì hiện chữ. */
export const EMOTES = [
  ['laugh', 'Cười'], ['joy', 'Cười ra nước mắt'], ['cool', 'Ngầu'], ['angry', 'Giận'],
  ['cry', 'Khóc'], ['thumbs_up', 'Hay'], ['fire', 'Cháy'], ['horse', 'Ngựa'],
] as const;
/** Câu nói nhanh: emoteId 8 trở đi. */
export const PHRASES = ['Ngựa nhà ai mà chậm thế?', 'Đá nhẹ thôi mà!', 'Cho tôi xin số 6!', 'Hên xui thôi!', 'Tới công chuyện rồi!', 'Chơi hay lắm!', 'Đợi tôi với!', 'Hẹn trận sau nhé!'];

export function Emote({ id }: { id: number }) {
  const sheet = useAtlas(THEME.assets.emotes);
  const [frame, label] = EMOTES[id];
  if (!sheet?.frames[frame]) return <span>{label}</span>;
  const css = atlasCss(sheet.frames[frame], sheet);
  return <span className="emote-img" role="img" aria-label={label} style={{ backgroundImage: `url(${sheet.url})`, backgroundSize: css.size, backgroundPosition: css.position }} />;
}

/** Chân dung nhân vật; chưa có asset thì là vòng màu nguyên tố với chữ cái đầu. */
export function Portrait({ id, size = 36 }: { id: string; size?: number }) {
  const character = CHARACTERS[id];
  const url = useImage(character.assets.portrait);
  return url
    ? <img className="portrait" src={url} alt="" width={size} height={size} />
    : <span className="portrait" aria-hidden style={{ width: size, height: size, background: character.color, fontSize: size * 0.5 }}>{character.name[0]}</span>;
}

export function SeatBadge({ seat, size = 22 }: { seat: number; size?: number }) {
  const { color: c, ink: dark, name } = useLooks()[seat];
  const { emblem } = THEME.seats[seat];
  const emblems = useAtlas(THEME.assets.emblems);
  if (emblems?.frames[emblem]) {
    return (
      <span className="badge emblem" role="img" aria-label={`${name} (${SEAT_PATTERN[seat]})`} style={{ width: size, height: size, background: c }}>
        <AtlasMask sheet={emblems} frame={emblem} size={size * 0.68} color={dark} />
      </span>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-label={`${name} (${SEAT_PATTERN[seat]})`} className="badge">
      <circle cx="12" cy="12" r="11" fill={c} stroke="rgba(0,0,0,.35)" />
      {seat === 0 && <path d="M6 6 L18 18 M18 6 L6 18" stroke={dark} strokeWidth="2.4" strokeLinecap="round" />}
      {seat === 1 && <g fill={dark}><circle cx="8" cy="9" r="2" /><circle cx="16" cy="9" r="2" /><circle cx="12" cy="16" r="2" /></g>}
      {seat === 2 && <path d="M12 4l2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z" fill={dark} />}
      {seat === 3 && <path d="M5 17C5 9 11 5 19 5c0 8-4 14-12 14M6 18l7-7" stroke={dark} strokeWidth="2" fill="none" strokeLinecap="round" />}
    </svg>
  );
}

export function useNow(ms = 250) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}

export function useCopy() {
  const [done, setDone] = useState(false);
  return [done, async (text: string) => {
    try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1500); }
    catch {
      const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); setDone(true); setTimeout(() => setDone(false), 1500); } catch { /* bỏ qua */ }
      ta.remove();
    }
  }] as const;
}

export const PRESET_LABEL = { 'chuan-viet': 'Cổ điển', nhanh: 'Tốc chiến' } as const;

/** Chế độ chơi trên giao diện = luật di chuyển + vật phẩm/nhân vật. Tốc chiến để người chơi tự bật tắt. */
export type GameMode = 'co-dien' | 'toc-chien' | 'sieu-cap';
export const MODE_LABEL: Record<GameMode, string> = { 'co-dien': 'Cổ điển', 'toc-chien': 'Tốc chiến', 'sieu-cap': 'Siêu cấp' };
export const modeOf = (preset: keyof typeof PRESET_LABEL, items: boolean, characters: boolean): GameMode =>
  preset === 'nhanh' ? 'toc-chien' : items || characters ? 'sieu-cap' : 'co-dien';
/** Thiết lập đi kèm khi chọn chế độ; Tốc chiến giữ nguyên hai công tắc đang có. */
export const modeSettings = (mode: GameMode, items: boolean, characters: boolean) => ({
  rulePreset: (mode === 'toc-chien' ? 'nhanh' : 'chuan-viet') as keyof typeof PRESET_LABEL,
  items: mode === 'toc-chien' ? items : mode === 'sieu-cap',
  characters: mode === 'toc-chien' ? characters : mode === 'sieu-cap',
});
export const modeHelp = (mode: GameMode, dice: 1 | 2) => {
  const base = PRESET_HELP[mode === 'toc-chien' ? 'nhanh' : 'chuan-viet'][dice];
  return mode === 'sieu-cap' ? `${base}; có vật phẩm và nhân vật với kỹ năng riêng` : mode === 'co-dien' ? `${base}; không vật phẩm, không nhân vật` : base;
};
export const TEAM_NAME = TEAM_ORDER.map((id) => TEAMS[id].name) as readonly string[];
export const identityName = (team: number, chosen?: readonly (string | null | undefined)[] | null) => TEAMS[teamIdentityOf(team, chosen)].name;
/** Tên đội đang hiển thị: tên người chơi đặt (nếu có) hoặc tên mặc định. Dùng trong component để cập nhật khi đổi. */
export function useTeamNames(): [string, string] {
  const custom = useGame((s) => (s.match ? s.match.teamNames : s.room?.settings.teamNames));
  const chosen = useGame((s) => (s.match ? s.match.teamEmblems : s.room?.settings.teamEmblems));
  return [custom?.[0] || identityName(0, chosen), custom?.[1] || identityName(1, chosen)];
}
export const TEAM_HELP = 'Hai người ngồi đối diện là một đội, không đá và không chặn nhau. Quân không dừng chung ô với đồng đội. Ai về đủ 4 quân thì nghỉ lượt; đội đưa đủ 8 quân về trước thì thắng. Đá quân +10 điểm, quân về càng sớm càng nhiều điểm; Tốc chiến: đội có quân lên bậc chuồng 6 trước là thắng ngay.';
export const DICE_LABEL = { 1: '1 xúc xắc', 2: '2 xúc xắc' } as const;
export const PRESET_HELP = {
  'chuan-viet': {
    1: 'Ra quân bằng 1 hoặc 6 (được thêm lượt), không cản, hai quân mình đứng chung thì không bị đá, lên chuồng đúng bậc, ra mặt ra quân/thêm lượt mà không đi được thì tung lại (3 lần liền mới mất lượt), lên bậc chuồng cao nhất còn trống được thêm lượt, đá quân được tung tiếp, chơi online 12 giây mỗi quyết định',
    2: 'Đi từng viên hoặc cộng tổng, ra quân bằng đôi hoặc 1-6, ra đôi hoặc 1-6 được thêm lượt, lên chuồng bằng tổng hoặc từng viên, bàn 56 ô, ra mặt ra quân/thêm lượt mà không đi được thì tung lại (3 lần liền mới mất lượt), lên bậc chuồng cao nhất còn trống được thêm lượt, đá quân được tung tiếp, chơi online 12 giây mỗi quyết định',
  },
  nhanh: {
    1: 'Mở màn mỗi người có sẵn 1 quân ở ô xuất phát, ra quân bằng 1 hoặc 6 (được thêm lượt), không cản, hai quân mình đứng chung thì không bị đá, lên chuồng theo số bất kỳ (dư thì không đi), ra mặt ra quân/thêm lượt mà không đi được thì tung lại (3 lần liền mới mất lượt), lên bậc chuồng cao nhất còn trống được thêm lượt, đá quân được tung tiếp, quân đầu tiên lên bậc chuồng 6 là thắng ngay, còn lại xếp theo số quân đã đá, chơi online 12 giây mỗi quyết định',
    2: 'Mở màn mỗi người có sẵn 1 quân ở ô xuất phát, đi từng viên hoặc cộng tổng, ra quân bằng đôi hoặc 1-6, ra đôi hoặc 1-6 được thêm lượt, hai quân mình đứng chung thì không bị đá, lên chuồng theo số bất kỳ (dư thì không đi), bàn 56 ô, ra mặt ra quân/thêm lượt mà không đi được thì tung lại (3 lần liền mới mất lượt), lên bậc chuồng cao nhất còn trống được thêm lượt, đá quân được tung tiếp, quân đầu tiên lên bậc chuồng 6 là thắng ngay, còn lại xếp theo số quân đã đá, chơi online 12 giây mỗi quyết định',
  },
} as const;
