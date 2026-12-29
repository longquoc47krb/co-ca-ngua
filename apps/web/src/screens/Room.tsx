import { FriendsButton } from '../Friends';
import { friendAction, inviteLink, useFriends } from '../friendsStore';
import { useEffect, useRef, useState } from 'react';
import { CHARACTERS, TEAMS, TEAM_ORDER, seatLooks, seatSlot, teamLayoutProblem } from '@ccn/engine';
import type { RoomSeat } from '@ccn/protocol';
import { CharacterPicker } from '../CharacterPicker';
import { HorseArt } from '../HorseArt';
import { Looks } from '../looks';
import { emit } from '../net';
import { setMyOutfit } from '../outfit';
import { sfx } from '../sound';
import { useGame } from '../store';
import { THEME } from '../theme';
import { PlayModeCards, Glyph, Modal, Portrait, modeHelp, modeOf, modeSettings, RuleSettings, ArenaSetting, TeamBadge, Screen, SeatBadge, Setting, SoundButton, Toggle, useCopy, useNow } from '../ui';
import { Wardrobe } from '../Wardrobe';
import { ColorPicker } from '../ColorPicker';

type Sheet = 'character' | 'chat' | { wardrobe: number } | { color: number } | null;

export function Room() {
  const friends = useFriends((st) => st.list);
  const room = useGame((s) => s.room)!;
  const profile = useGame((s) => s.profile)!;
  const chat = useGame((s) => s.chat);
  const say = useGame((s) => s.say);
  const isHost = room.hostPid === profile.publicId;
  const [copied, copy] = useCopy();
  const [sheet, setSheet] = useState<Sheet>(null);
  const [seen, setSeen] = useState(chat.length);
  // màn rộng thì bảng luật mở sẵn
  const [rulesOpen, setRulesOpen] = useState(() => window.matchMedia('(min-width: 900px)').matches);
  useEffect(() => {
    const wide = window.matchMedia('(min-width: 900px)');
    const change = () => setRulesOpen(wide.matches);
    wide.addEventListener('change', change);
    return () => wide.removeEventListener('change', change);
  }, []);
  const now = useNow(500);
  const call = async (ev: string, data: object = {}) => { const r = await emit(ev, data); if (!r.ok) say(r.message ?? 'Không thực hiện được'); return r; };
  const mine = room.seats.find((s) => s.pid === profile.publicId);
  const myReady = mine?.ready ?? false;
  const humans = room.seats.filter((s) => s.kind === 'human').length;
  const filled = room.seats.filter((s) => s.kind).length;
  const checking = room.status === 'READY_CHECK';
  const left = room.readyDeadline ? Math.max(0, Math.ceil((room.readyDeadline - now) / 1000)) : 0;
  const { settings } = room;
  const friendPids = [...friends.friends, ...friends.outgoing].map((f) => f.pid);
  const locked = !isHost || checking;
  const looks = seatLooks(THEME, room.seats.filter((s) => s.kind));
  const wardrobe = typeof sheet === 'object' && sheet && 'wardrobe' in sheet ? room.seats.find((s) => s.seat === sheet.wardrobe) : undefined;
  const colorSeat = typeof sheet === 'object' && sheet && 'color' in sheet ? room.seats.find((s) => s.seat === sheet.color) : undefined;
  useEffect(() => { if (sheet === 'chat') setSeen(chat.length); }, [sheet, chat.length]);
  const unread = chat.length - seen;

  function cardClass(s: RoomSeat) {
    if (!s.kind) return `seat-card ${s.empty === 'closed' ? 'closed' : 'open'}`;
    return `seat-card ${s.pid === profile.publicId ? 'mine' : ''}`;
  }

  /** Đổi chỗ được khi là chủ phòng, hoặc mình với ghế máy/ghế trống (server kiểm tra lại). */
  const canSwap = (s: RoomSeat, to: number) => {
    const other = room.seats[to];
    return !!other && (isHost || (s.pid === profile.publicId && (!other.kind || other.kind === 'bot')));
  };
  const teamProblem = settings.teams ? teamLayoutProblem(room.seats.filter((x) => x.kind).map((x) => x.seat)) : null;

  // hàm thường (không phải component) để thẻ không bị dựng lại mỗi nhịp đồng hồ
  function seatCard(s: RoomSeat) {
    if (!s.kind) {
      if (s.empty === 'closed') return <span className="muted">Ghế đóng</span>;
      return (
        <>
          <span className="avatar big"><Glyph name="plus" /></span>
          <span className="who"><SeatBadge seat={s.seat} /> <b>Ghế trống</b>{settings.teams && <b className="slot-chip">{seatSlot(s.seat).label}</b>}</span>
          <span className="card-actions">
            {mine && !checking && <button className="btn small" onClick={() => call('room:seat', { seat: s.seat })}>Ngồi đây</button>}
            <button className="btn small" onClick={() => useFriends.setState({ open: true, chat: null })}>Mời bạn</button>
            {isHost && !checking && (
              <>
                <button className="btn small" onClick={() => call('room:addBot', { difficulty: 'easy', seat: s.seat })}>+ Máy Dễ</button>
                <button className="btn small" onClick={() => call('room:addBot', { difficulty: 'medium', seat: s.seat })}>+ Máy Vừa</button>
              </>
            )}
          </span>
        </>
      );
    }
    const host = s.pid !== undefined && s.pid === room.hostPid;
    return (
      <>
        <span className="avatar big" style={{ ['--c' as any]: looks[s.seat].color }}>
          {s.character ? <Portrait id={s.character} size={56} /> : <SeatBadge seat={s.seat} size={38} />}
          {host && <span className="crown" title="Chủ phòng"><Glyph name="crown" /></span>}
        </span>
        <span className="who"><SeatBadge seat={s.seat} /> <b>{s.name}</b>{settings.teams && <b className="slot-chip">{seatSlot(s.seat).label}</b>}</span>
        <HorseArt seat={s.seat} value={s.outfit ?? ''} />
        <span className="card-tags">
          {host && <span className="tag">Chủ phòng</span>}
          {s.pid === profile.publicId && <span className="tag">Bạn</span>}
          <span className="tag">{s.kind === 'bot' ? `Máy · ${s.level === 'medium' ? 'Vừa' : 'Dễ'}` : s.online ? 'Trực tuyến' : 'Mất kết nối'}</span>
          {settings.characters && <span className="tag">{s.character ? CHARACTERS[s.character].name : 'Ngẫu nhiên'}</span>}
          <span className={`ready ${s.ready ? 'on' : ''}`}>{s.ready ? 'Sẵn sàng' : 'Chờ'}</span>
        </span>
        <span className="card-actions">
          {s.kind === 'human' && s.pid && s.pid !== profile.publicId && !friendPids.includes(s.pid) && <button className="btn small" onClick={async () => { const r = await friendAction('friends:add', { pid: s.pid }); if (r.ok) say(r.relation === 'friend' ? `Đã kết bạn với ${s.name}` : `Đã gửi lời mời tới ${s.name}`); }}>Kết bạn</button>}
          {settings.teams && !checking && canSwap(s, s.seat ^ 1) && <button className="btn small" aria-label={`Đổi ${s.name} sang đội kia`} onClick={() => call('room:swap', { a: s.seat, b: s.seat ^ 1 })}>⇄ Đổi đội</button>}
          {settings.teams && !checking && canSwap(s, (s.seat + 2) % 4) && <button className="btn small" aria-label={`Đổi chỗ ${s.name} với đồng đội`} onClick={() => call('room:swap', { a: s.seat, b: (s.seat + 2) % 4 })}>⇅ Đổi vị trí</button>}
          {isHost && s.kind === 'bot' && !checking && <button className="btn small" aria-label={`Đổi áo ${s.name}`} onClick={() => setSheet({ wardrobe: s.seat })}><Glyph name="shirt" /> Đổi áo</button>}
          {isHost && s.kind === 'bot' && !checking && <button className="btn small" aria-label={`Đổi màu quân ${s.name}`} onClick={() => setSheet({ color: s.seat })}><Glyph name="palette" /> Màu</button>}
          {isHost && s.pid !== profile.publicId && !checking && <button className="btn small" onClick={() => call('room:kick', { seat: s.seat })}>Mời ra</button>}
        </span>
      </>
    );
  }

  return (
    <Looks.Provider value={looks}>
    <Screen title="Phòng chờ" className="room" backLabel="Rời phòng" onBack={() => call('room:leave')} action={<SoundButton />}
      footer={<>
        {checking && <p className="countdown" role="status">Mọi người bấm <b>Sẵn sàng</b> trong {left} giây, ai không bấm sẽ bị mời ra.</p>}
        <div className="foot-row">
          {mine && !checking && !myReady && <button className="btn" onClick={() => setSheet({ color: mine.seat })}><Glyph name="palette" /> Màu quân</button>}
          {mine && !checking && <button className="btn" onClick={() => setSheet({ wardrobe: mine.seat })}><Glyph name="shirt" /> Đổi áo</button>}
          {mine && !checking && settings.characters && <button className="btn" onClick={() => setSheet('character')}><Glyph name="profile" /> Nhân vật</button>}
          <button className="btn" onClick={() => setSheet('chat')}><Glyph name="chat" /> Trò chuyện{unread > 0 && <span className="count">{unread}</span>}</button>
          {checking || !isHost ? (
            <button className={`btn huge ${myReady ? '' : 'primary'}`} data-sfx="none" onClick={() => { if (myReady) sfx.click(); else sfx.ready(); call('room:ready', { ready: !myReady }); }}>{myReady ? 'Hủy sẵn sàng' : 'Sẵn sàng'}</button>
          ) : (
            <button className="btn primary huge" disabled={filled < (settings.teams ? 4 : 2)} onClick={() => call('room:start')}>{filled < (settings.teams ? 4 : 2) ? (settings.teams ? 'Đồng đội cần đủ 4 người' : 'Cần ít nhất 2 người chơi') : humans > 1 ? 'Bắt đầu (kiểm tra sẵn sàng)' : 'Bắt đầu trận'}</button>
          )}
        </div>
      </>}>
      <div className="invite">
        <span className="muted">{room.name} · Mã mời</span>
        <span className="code-chip" title="Mã mời">{room.inviteCode}</span>
        <button className="icon-btn" aria-label={copied ? 'Đã chép' : 'Chép mã'} title={copied ? 'Đã chép' : 'Chép mã'} onClick={() => copy(room.inviteCode)}><Glyph name={copied ? 'check' : 'copy'} /></button>
        <button className="btn small" onClick={() => { void copy(inviteLink(room.inviteCode)); say('Đã chép link mời'); }}>Chép link</button>
        <FriendsButton />
      </div>

      <div className="room-cols">
        {settings.teams ? (
          <div className="team-board" aria-label="Hai đội">
            {([0, 1] as const).map((t) => {
              const def = TEAMS[TEAM_ORDER[t]];
              const members = [t, t + 2].map((n) => room.seats[n]);
              const youHere = members.some((m) => m.pid === profile.publicId);
              return (
                <section key={def.name} className={`team-card t${t}`} style={{ ['--team' as string]: def.color, ['--teambg' as string]: def.uiBackground }} aria-label={def.name}>
                  <header><TeamBadge seat={t} size={30} /><b>{def.name}</b>{youHere && <span className="tag">Đội của bạn</span>}<small>{members.filter((m) => m.kind).length}/2</small></header>
                  <ul className="seat-cards">{members.map((s) => <li key={s.seat} className={cardClass(s)}>{seatCard(s)}</li>)}</ul>
                </section>
              );
            })}
            {isHost && !checking && (
              <div className="team-tools">
                <button className="btn small" onClick={() => call('room:shuffle')}>🔀 Xáo đội</button>
                <button className="btn small" disabled={filled >= 4} onClick={() => call('room:fillBots', { difficulty: 'easy' })}>+ Điền máy vào chỗ trống</button>
              </div>
            )}
            {teamProblem && <p className="hint center-text">{teamProblem}</p>}
          </div>
        ) : (
          <ul className="seat-cards" aria-label={`Người chơi (${filled}/${settings.maxPlayers})`}>
            {room.seats.map((s) => <li key={s.seat} className={cardClass(s)}>{seatCard(s)}</li>)}
          </ul>
        )}
        <details className="card settings rules" open={rulesOpen}>
          <summary><Glyph name="rules" /> Luật chơi</summary>
          <ArenaSetting value={settings.arena} disabled={locked} onChange={(arena) => call('room:settings', { arena })} />
          <PlayModeCards teams={settings.teams} maxPlayers={settings.maxPlayers} disabled={locked} onChange={(v) => call('room:settings', v)} />
          <RuleSettings mode={modeOf(settings.rulePreset, settings.items, settings.characters)} dice={settings.dice} disabled={locked} teams={settings.teams} onTeams={(teams) => call('room:settings', { teams })}
            onMode={(mode) => call('room:settings', modeSettings(mode, settings.items, settings.characters))} onDice={(dice) => call('room:settings', { dice })} />
          <Setting label="Số người tối đa" icon="users" value={settings.maxPlayers} disabled={locked || settings.teams} onChange={(v) => call('room:settings', { maxPlayers: Number(v) })}>
            <option value={2}>2</option><option value={3}>3</option><option value={4}>4</option>
          </Setting>
          {settings.rulePreset === 'nhanh' && <Toggle label="Nhân vật & kỹ năng" icon="bolt" disabled={locked} checked={settings.characters} onChange={(characters) => call('room:settings', { characters })} />}
          {settings.rulePreset === 'nhanh' && <Toggle label="Vật phẩm" icon="gift" disabled={locked} checked={settings.items} onChange={(items) => call('room:settings', { items })} />}
          {!settings.teams && settings.rulePreset !== 'nhanh' && <Toggle label="Dừng khi có người thắng" icon="flag" disabled={locked} checked={settings.stopOnFirstWinner} onChange={(stopOnFirstWinner) => call('room:settings', { stopOnFirstWinner })} />}
          <Toggle label="Phòng riêng" icon="lock" disabled={locked} checked={settings.isPrivate} onChange={(isPrivate) => call('room:settings', { isPrivate })} />
          <p className="hint">{modeHelp(modeOf(settings.rulePreset, settings.items, settings.characters), settings.dice)}</p>
          {!isHost && <p className="hint">Chỉ chủ phòng đổi được thiết lập.</p>}
        </details>
      </div>
      {!mine && <p className="muted">Bạn chưa có ghế.</p>}

      {sheet === 'chat' && <Chat onClose={() => setSheet(null)} send={(text) => void call('chat:send', { text })} />}
      {sheet === 'character' && mine && (
        <CharacterPicker value={mine.character ?? ''} allowRandom={!mine.character} onClose={() => setSheet(null)}
          onConfirm={(characterId) => { if (characterId) void call('room:character', { characterId }); }} />
      )}
      {colorSeat && !checking && (
        <ColorPicker title={colorSeat === mine ? 'Quân của bạn' : colorSeat.name ?? 'Máy'} seat={colorSeat.seat} value={colorSeat.color} teams={settings.teams}
          others={room.seats.filter((s) => s.kind && s.seat !== colorSeat.seat).map((s) => ({ seat: s.seat, color: looks[s.seat].color, name: s.name }))}
          onClose={() => setSheet(null)}
          onConfirm={(color) => void call('room:color', colorSeat === mine ? { color } : { color, seat: colorSeat.seat })} />
      )}
      {wardrobe && !checking && (
        <Wardrobe title={wardrobe === mine ? 'Ngựa của bạn' : wardrobe.name ?? 'Máy'} seat={wardrobe.seat} value={wardrobe.outfit ?? ''}
          taken={room.seats.filter((s) => s.seat !== wardrobe.seat).map((s) => s.outfit)} onClose={() => setSheet(null)}
          onConfirm={(outfitId) => {
            if (wardrobe === mine) { setMyOutfit(outfitId); void call('room:outfit', { outfitId }); }
            else void call('room:outfit', { outfitId, seat: wardrobe.seat });
          }} />
      )}
    </Screen>
    </Looks.Provider>
  );
}

function Chat({ send, onClose }: { send: (text: string) => void; onClose: () => void }) {
  const chat = useGame((s) => s.chat);
  const [text, setText] = useState('');
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => { log.current?.scrollTo(0, log.current.scrollHeight); }, [chat.length]);
  const submit = () => { const t = text.trim(); if (!t) return; setText(''); send(t); };
  return (
    <Modal title="Trò chuyện" onClose={onClose}>
      <div className="chatlog" ref={log}>
        {chat.length === 0 && <span className="muted">Chưa có tin nhắn.</span>}
        {chat.map((m, i) => <div key={i}><b>{m.name}:</b> {m.text}</div>)}
      </div>
      <div className="row">
        <input value={text} maxLength={120} aria-label="Tin nhắn" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} placeholder="Nhắn gì đó…" />
        <button className="btn primary" onClick={submit}>Gửi</button>
      </div>
    </Modal>
  );
}
